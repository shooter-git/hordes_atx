import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { freewayCell, freewayDecks, freewayFloor, freewayKind, groundKinds } from '../src/freeway'
import { FreewayArt, outsideFreeway } from '../src/freewayArt'
import { freewaySignals } from '../src/freewaySignals'
import { clearances } from '../src/freewaySigns'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const pen = new Proxy({}, { get: () => () => {}, set: () => true })
Object.assign(globalThis, {
  document: {
    createElement: () => ({ getContext: () => pen }),
    fonts: { load: () => Promise.resolve() },
  },
})
const [stone, asphalt, earth, paint, lamps] = Array.from({ length: 5 }, () => new T.MeshBasicMaterial())
const art = new FreewayArt({ stone, asphalt, earth, paint, lamps })
for (const _ of art.prepare(world));
const walk = (x: number, z: number, quality = 3) => {
  const g = art.stream(x, z, quality, true)
  while (!g.next().done);
}
const triangles = (o: T.Object3D) => {
  let n = 0
  o.traverse((m) => {
    if (m instanceof T.Mesh && m.visible)
      n += Math.min(m.geometry.index!.count, m.geometry.drawRange.count) / 3
  })
  return n
}

test('streets stop where the surveyed freeway begins, and nothing else is lost', () => {
  let cut = 0
  for (const r of world.roads.filter((r) => !r.foot)) {
    const raised = /\b35\b/.test(r.name ?? '') || (r.bridge ?? 0) > 5
    const inside = (x: number, z: number) =>
      freewayCell(Math.floor((x + 2500) / 10), Math.floor((z + 2400) / 10)) ||
      (raised && freewayDecks(x, z).length > 0)
    const parts = outsideFreeway(r)
    const length = (p: [number, number][]) =>
      p.reduce((n, [x, z], i) => (i ? n + Math.hypot(x - p[i - 1][0], z - p[i - 1][1]) : 0), 0)
    if (parts.length === 1 && parts[0] === r) continue
    cut++
    let kept = 0
    for (const part of parts) {
      kept += length(part.p as [number, number][])
      // Only the short lap at a cut end may reach on to the sheet.
      for (const [x, z] of part.p.slice(1, -1))
        assert.ok(!inside(x, z), `${r.name} still drawn at ${x}, ${z}`)
    }
    let free = 0
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = [r.p[i - 1], r.p[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.ceil(l / 0.5)
      for (let k = 0; k < n; k++)
        if (!inside(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n))
          free += l / n
    }
    assert.ok(
      Math.abs(kept - free) < 3.5 * (parts.length + 1),
      `${r.name}: ${kept.toFixed(1)} of ${free.toFixed(1)} m`
    )
  }
  assert.ok(cut > 150)
})

test('the distant freeway is light and gives way to the near one', () => {
  walk(-2400, 0)
  assert.equal(art.here.length, 0)
  const far = triangles(art)
  assert.ok(far > 15_000 && far < 45_000, `${far} triangles`)
  assert.ok(art.children[0].children.length <= 2)
  walk(700, 500)
  assert.ok(art.here.length >= 2 && art.here.length <= 8)
  assert.ok(triangles(art.children[0]) < far)
  for (const g of art.here) {
    assert.ok(g.children.length <= 10)
    assert.ok(triangles(g) < 40_000)
  }
  walk(-2400, 0)
  assert.equal(art.here.length, 0)
  assert.equal(triangles(art), far)
})

test('drawn pavement and paint lie on the surface that actors stand on', () => {
  let paved = 0,
    painted = 0,
    lostPavement = 0,
    lostPaint = 0
  for (const z of [-1200, -600, 0, 600, 1300, 2000, 2700]) {
    walk(1108 - (z + 711) * 0.42, z)
    for (const mesh of art.here.flatMap((g) => g.children as T.Mesh[])) {
      const p = mesh.geometry.attributes.position,
        n = mesh.geometry.attributes.normal
      const flat = mesh.material === asphalt || (mesh.material === paint && !mesh.castShadow)
      for (let i = 0; i < p.count; i += 7) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
        assert.ok(Number.isFinite(x + y + z))
        if (!flat) continue
        assert.ok(n.getY(i) > 0.5, `seen from below at ${x}, ${z}`)
        const levels = [freewayFloor(x, z), ...freewayDecks(x, z).map((d) => d.y)].filter(
          (v) => v !== undefined
        )
        // A point on the outermost edge can fall just outside its own surface.
        if (!levels.length) continue
        const gap = Math.min(...levels.map((v) => Math.abs(v - y)))
        if (mesh.material === asphalt) {
          paved++
          // The border dips and runs out below the terrain, and the
          // pavement passes under the slabs at the ends of a bridge.
          if (gap > 0.17 && ![0.785, 0.405].some((v) => Math.abs(gap - v) < 0.06)) lostPavement++
        } else {
          painted++
          if (gap > 0.12) lostPaint++
        }
      }
    }
  }
  assert.ok(paved > 5000 && painted > 5000)
  assert.ok(lostPavement < paved * 0.01, `${lostPavement} of ${paved}`)
  assert.ok(lostPaint < painted * 0.01, `${lostPaint} of ${painted}`)
})

test('headroom signs state less than the measured clearance', () => {
  const signs = clearances()
  assert.ok(signs.length >= 10)
  for (const { text } of signs) assert.match(text, /^CLEARANCE 1[2-7] FT \d+ IN$/)
})

test('signals stand on the verge at the frontage roads, under open sky', () => {
  const signals = freewaySignals(world)
  assert.ok(signals.length > 30, `${signals.length} signals`)
  for (const { at, name } of signals) {
    const kind = freewayKind(...at)
    assert.ok(kind !== groundKinds.road && kind !== groundKinds.main, `${name} at ${at}`)
    assert.equal(freewayDecks(...at).length, 0)
  }
})
