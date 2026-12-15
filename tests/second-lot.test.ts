import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { secondLot, secondLotRoad } from '../src/secondLot'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(world),
  asphalt = new Batch(),
  detail = new Batch(),
  light = new Batch()
secondLotRoad(asphalt, city.ground)
secondLot(detail, light, city.ground)
function heights(g: Batch) {
  const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
    ray = new Raycaster()
  const down = new Vector3(0, -1, 0)
  return (u: number, v: number, y = 20) => {
    const [x, z] = avenue(u, v)
    ray.set(new Vector3(x, y, z), down)
    return ray.intersectObject(mesh)[0]?.point.y - city.ground(x, z)
  }
}
const surface = heights(asphalt),
  object = heights(detail)
test('0392 shares the existing paving, painted city and light batches', () => {
  for (const [g, max] of [
    [asphalt, 1900],
    [detail, 2460],
    [light, 20],
  ] as const) {
    assert.ok(g.idx.length / 3 <= max && g.idx.length > 0)
    assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
    assert.equal(g.rgb.length, g.pos.length)
    assert.equal(g.uv.length * 3, g.pos.length * 2)
    const vertex = (i: number) => new Vector3().fromArray(g.pos, g.idx[i] * 3)
    for (let i = 0; i < g.idx.length; i += 3) {
      const a = vertex(i),
        b = vertex(i + 1).sub(a),
        c = vertex(i + 2).sub(a)
      assert.ok(b.cross(c).lengthSq() > 1e-9, 'collapsed triangle ' + i / 3)
    }
  }
})
function roadAt(u: number, v: number) {
  const h = surface(u, v)
  assert.ok(h > 0.034 && h < 0.093, [u, v, h].join())
  const d = object(u, v, 16)
  assert.ok(Number.isNaN(d) || d < 0.12, [u, v, d].join())
}
test('690609 follows Third, Colorado and both east-west aisle connections', () => {
  for (const offset of [-1.19, 0, 1.19]) {
    for (let v = 1119.05; v < 1131.96; v += 0.452) roadAt(-99.65 + offset, v)
    for (let u = -158.37; u < -58.24; u += 0.758) roadAt(u, 1131.95 + offset)
    for (let v = 1132; v <= 1144; v += 0.518) roadAt(-145.93 + offset, v)
    for (let u = -161.92; u < -62; u += 0.754)
      roadAt(u, 1144.19 + Math.max(0, u + 145.7) * 0.011 + offset)
  }
  for (const v of [1123, 1126.5, 1135.2, 1139.82, 1146.11])
    for (let u = -158.93; u < -56.54; u += 0.72) assert.ok(surface(u, v) > 0.036, [u, v].join())
})
test('521437 follows the taper to the southbound flare, without closing either adjacent walk', () => {
  for (let v = 1147.23; v < 1211.35; v += 0.468) {
    const u = -107.13 + (v - 1147.2) * 0.0062
    for (const d of [-1.46, 0, 1.46]) roadAt(u + d, v)
    if (v > 1150 && v < 1205) assert.ok(surface(-110.22, v) > 0.04, v + ' west apron')
  }
  assert.ok(Number.isNaN(surface(-107, 1215.4)))
})
test('wheel stops and paint sit on asphalt and leave the northern entry open', () => {
  for (const [u, pitch, n] of [
    [-159.02, 2.75, 20],
    [-95.31, 2.739, 14],
  ]) {
    for (let i = 0; i < n; i++) {
      const t = u + pitch * i,
        v = 1122.31 + 0.0059 * (t + 159),
        x = t + pitch * 0.5
      const top = object(x, v + 0.451)
      assert.ok(Math.abs(top - surface(x, v + 0.451) - 0.136) < 0.025)
      assert.ok(object(t, v + 3) > surface(t, v + 3))
    }
  }
  for (let u = -101.1; u < -96.16; u += 0.31) roadAt(u, 1123.02)
})
test('two café settings leave the doorway and the middle promenade free', () => {
  for (const [a, b] of [
    [-160, -111.7],
    [-104.57, -61.76],
  ])
    for (let u = a; u < b; u += 0.678) {
      for (const d of [0.04, 1.1, 2.19]) {
        const v = 1209.93 + 0.0089 * (u + 151) + d,
          h = object(u, v, 16.18)
        assert.ok(h > 0.109 && h < 0.18, [u, v, h].join())
      }
    }
  for (const u of [-102.19, -94.26]) assert.ok(object(u, 1207.424) > 0.86)
  for (let v = 1206.26; v < 1211; v += 0.32) assert.ok(object(-98.21, v) < 0.16)
})
