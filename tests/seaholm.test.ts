import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { seaholm } from '../src/seaholm'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const lot = world.buildings.find((a) => a.id === '125542')!
const [nw, sw, se, ne] = lot.p
const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]),
  c = Math.cos(angle),
  s = Math.sin(angle)
const x = (nw[0] + se[0]) / 2,
  z = (nw[1] + se[1]) / 2
const w = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]) / 2,
  d = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]) / 2

test('Seaholm profile follows the City parcel and supplied peak height', () => {
  for (const h of [103.94, 108]) {
    const g = new Batch(),
      y = 11.62
    const base = seaholm({ ...lot, h }, y, g)
    assert.equal(base, 21.5)
    assert.ok(g.idx.length / 3 < 3200)
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.every((i) => i >= 0 && i < g.pos.length / 3))
    let peak = -Infinity
    for (let i = 0; i < g.pos.length; i += 3) {
      const u = g.pos[i] - x,
        v = g.pos[i + 2] - z,
        t = g.pos[i + 1] - y
      const margin = t > base + 0.1 ? -1.5 : 0.45
      assert.ok(Math.abs(c * u + s * v) < w + margin)
      assert.ok(Math.abs(c * v - s * u) < d + margin)
      assert.ok(t > 3)
      peak = Math.max(peak, t)
    }
    assert.ok(Math.abs(peak - h) < 1e-6)
  }
})

test('Seaholm crown steps inward and the west balconies project beyond the glazing', () => {
  const g = new Batch(),
    h = 103.94,
    base = seaholm({ ...lot, h }, 0, g)
  const mesh = g.mesh(),
    ray = new Raycaster()
  const cast = (u: number, y: number, direction: Vector3) => {
    ray.set(new Vector3(x + c * u, y, z + s * u), direction)
    const hit = ray.intersectObject(mesh, false)[0]
    assert.ok(hit)
    return hit
  }
  const down = new Vector3(0, -1, 0)
  const levels = [0, 12.5, 17.3, 19].map((u) => cast(u, 130, down).point.y)
  assert.ok(Math.abs(levels[0] - h) < 0.01)
  for (let j = 1; j < levels.length; j++) assert.ok(levels[j - 1] - levels[j] > 2)
  assert.ok(Math.abs(levels[3] - base) < 0.06)
  const east = new Vector3(c, 0, s)
  const floor = base + (7 * (h - base - 4.3)) / 24
  const guard = cast(-25, floor + 0.81, east).distance
  const glazing = cast(-25, floor + 2.27, east).distance
  assert.ok(glazing - guard > 1.8 && glazing - guard < 2.2)
  mesh.geometry.dispose()
})

test('west glazing is separated from the backing and the white piers remain the brightest feature', () => {
  const g = new Batch(),
    base = seaholm(lot, 0, g),
    mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(c, 0, s))
  const level = base + (7 * (lot.h - base - 4.3)) / 24
  const color = mesh.geometry.attributes.color
  const sample = (v: number, y: number) => {
    ray.ray.origin.set(x - 25 * c - v * s, level + y, z - 25 * s + v * c)
    const hits = ray.intersectObject(mesh, false)
    const face = hits[0]?.face
    assert.ok(face)
    const brightness = Math.max(...[face.a, face.b, face.c].map((i) => color.getY(i)))
    const separation = hits[1].distance - hits[0].distance
    return { brightness, separation }
  }
  // At the 430 m bridge view, the old 27 mm offset could map both panes
  // to a single depth value. Check multiple positions along the broad bay.
  const pier = sample(-10.3, 1.94)
  assert.ok(pier.brightness > 0.75)
  for (let i = 0; i < 14; i++) {
    const v = -7.3 + 2.72 * i
    const pane = sample(v, 2.17)
    const edge = sample(v, 0.27)
    assert.ok(pane.separation > 0.5)
    assert.ok(pane.brightness < edge.brightness)
    assert.ok(edge.brightness < pier.brightness * 0.75)
  }
  mesh.geometry.dispose()
})

test('the 68 glass strips have distinct stable window coordinates across 22 levels', () => {
  const g = new Batch()
  seaholm(lot, 0, g)
  const tags = new Set<number>()
  for (let i = 0; i < g.uv.length; i += 8) {
    const u = g.uv[i]
    if (u >= 0) continue
    assert.ok(Number.isInteger(u) && u >= -10000 && u + 1 < -9000)
    assert.deepEqual(g.uv.slice(i, i + 8), [u, 0, u + 1, 0, u + 1, 22, u, 22])
    assert.ok(!tags.has(u))
    tags.add(u)
  }
  assert.equal(tags.size, 68)
})
