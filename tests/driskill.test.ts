import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City, within } from '../src/city'
import { driskillId, driskillPlates, porchPosts, porches } from '../src/driskillPlan'
import { driskillExterior } from '../src/driskill'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const hotel = world.buildings.find((b) => b.id === driskillId)!
const plates = driskillPlates(hotel)
function solid(u: number, v: number, y: number) {
  return plates.some(
    ([ring, low, high]) => (low === null || y >= low) && y <= high && within(...avenue(u, v), ring, 0)
  )
}

test('Driskill volumes separate the tall annex, low wing, recess and street balconies', () => {
  assert.deepEqual(driskillPlates({ ...hotel, id: 'other' }), [])
  assert.equal(plates.filter(([, base]) => base === null).length, 14)
  assert.ok(solid(46, 693, 68) && !solid(46, 703, 68))
  assert.ok(solid(69, 698, 28) && !solid(69, 698, 30))
  assert.ok(solid(63, 727, 31) && !solid(63, 727, 34))
  assert.ok(!solid(80, 719, 22))
  for (const { south, u, v, shaft, depth, first, second } of porches) {
    const at = (s: number, d: number, h: number) =>
      south ? solid(u + s, v + d, h) : solid(u + d, v + s, h)
    for (const p of porchPosts) assert.ok(at(p, shaft, 23))
    for (let i = 0; i <= 30; i++) {
      const s = (i / 30) * 10.94 - 5.47
      // Leads to each side of the entrance without crossing a post.
      assert.ok(!at(s, 1.65, 22) && !at(s, shaft + 1.08, 22))
      assert.ok(at(s, depth - 0.05, first - 0.17) && at(s, depth - 0.05, second - 0.17))
      assert.ok(!at(s, depth + 0.1, first - 0.17))
    }
  }
})

test('both distances retain the arched elevations, sloping roofs and open colonnades', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    driskillExterior(hotel, g, city.ground, near, 0.375)
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.length / 3 < (near ? 15000 : 4500))
    let windows = 0,
      brick = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] >= 1000 && g.uv[i] < 2000) brick++
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 24577)
        windows++
      }
    }
    assert.ok(windows > 1000 && brick > 60)
    const mesh = g.mesh(),
      ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    function from(u: number, v: number, y: number) {
      const [x, z] = avenue(u, v)
      ray.ray.origin.set(x, y, z)
      return ray.intersectObject(mesh)[0]?.distance ?? Infinity
    }
    for (const [u, v, h] of [
      [44, 693, 69.8],
      [44, 710, 64.15],
      [44, 716, 68.62],
      [80, 700, 28.73],
      [78, 714, 40.45],
      [61, 727, 32.61],
      [49, 767, 39.9],
      [63.76, 769, 45.83],
      [83, 743.64, 45.83],
      [46, 743.64, 45.83],
      [63.6, 775.17, 30.68],
      [90, 741, 30.55],
    ]) {
      const y = 80 - from(u, v, 80)
      assert.ok(Math.abs(y - h) < 0.025, [u, v, h, y].join())
    }
    assert.ok(Math.abs(from(65.76, 769, 80) - from(63.76, 769, 80) - 2.11) < 0.03)
    for (const { south, u, v, depth, shaft, first } of porches) {
      const [dx, dz] = south ? avenue(0, -1) : avenue(-1, 0)
      ray.ray.direction.set(dx, 0, dz)
      const toward = (t: number, h: number) => (south ? from(u + t, v + 7, h) : from(u + 7, v + t, h))
      assert.ok(toward(0, 21.82) > 6.5)
      assert.ok(Math.abs(toward(0, first - 0.29) - (7 - depth)) < 0.035)
      for (const t of porchPosts) assert.ok(Math.abs(toward(t, 22) - (7 - shaft - 0.228)) < 0.06)
    }
    mesh.geometry.dispose()
  }
})
