import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { greerExterior } from '../src/greer'
import { greer, greerPlates, isGreer } from '../src/greerPlan'
import { Batch } from '../src/mesh'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const block = w.buildings.find((b) => b.id === greer)!
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - X * z) * 0.5
  }, 0)
test('the two Greer foundations exactly partition the original ring', () => {
  assert.deepEqual(
    w.buildings
      .filter((b) => isGreer(b.id))
      .map((b) => b.id)
      .sort(),
    ['593895', '613025']
  )
  const q = greerPlates(block)
  const bottom = q.filter(([, base]) => base === null)
  assert.equal(bottom.length, 2)
  assert.ok(Math.abs(area(block.p) - area(bottom[0][0]) - area(bottom[1][0])) < 1e-5)
  for (const corner of block.p) assert.ok(bottom.some(([p]) => p.includes(corner)))
  assert.equal(q.length, 5)
  assert.deepEqual(
    q.map(([, base]) => base),
    [null, null, 41.4, 58.25, 62.23]
  )
})

test('both LODs agree with measured planes, including the seam and raised volumes', () => {
  for (const near of [false, true]) {
    const g = new Batch()
    const row = 2345 / 65536
    greerExterior(block, g, city.ground, near, row)
    assert.ok(g.idx.length / 3 < (near ? 4000 : 1700))
    const obj = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = new Raycaster()
    for (const [u, v, y] of [
      [49, 261, 41.4],
      [78, 287, 41.4],
      [84, 272, 35.24],
      [48, 274, 58.25],
      [81, 274, 58.25],
      [54, 273, 62.23],
      [73, 274, 62.23],
      [60, 274, 67.45],
    ]) {
      const [x, z] = avenue(u, v)
      ray.set(new Vector3(x, 95, z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(obj)[0]
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.01, [u, v, y, hit?.point.y].join())
    }
    // Project one row onto the west tower wall and measure centre spacing.
    const [ring] = greerPlates(block)[2]
    const [x0, z0] = ring[1],
      [x1, z1] = ring[2]
    const len = Math.hypot(x1 - x0, z1 - z0)
    const centres: number[] = []
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] >= -5000) continue
      const j = i * 1.5
      i += 6
      if (g.pos[j + 1] < 41.4 || g.pos[j + 1] >= 44.7) continue
      const x = (g.pos[j] + g.pos[j + 3]) * 0.5 - x0,
        z = (g.pos[j + 2] + g.pos[j + 5]) * 0.5 - z0
      if (Math.abs(x * (z1 - z0) - z * (x1 - x0)) / len < 0.1)
        centres.push((x * (x1 - x0) + z * (z1 - z0)) / len)
    }
    assert.equal(centres.length, 7)
    for (let i = 1; i < 7; i++) assert.ok(Math.abs(centres[i] - centres[i - 1] - 2.43) < 0.01)
    let panes = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] >= -5000) continue
      assert.equal(Math.floor(g.uv[i + 1] / 128), 2346)
      panes++
    }
    assert.ok(panes >= 384 * 4)
    const peak = Math.max(...g.pos.filter((_, i) => i % 3 === 1))
    assert.ok(peak > 77.7 && peak < 78)
    obj.geometry.dispose()
    obj.material.dispose()
  }
})

test('the small western structure retains its own ring and has no speculative windows', () => {
  const b = w.buildings.find((b) => b.id === '593895')!
  const [[p, base, top]] = greerPlates(b)
  assert.equal(p, b.p)
  assert.equal(base, null)
  assert.equal(top, 32.25)
  const g = new Batch()
  greerExterior(b, g, city.ground, true)
  const ys = g.pos.filter((_, i) => i % 3 === 1)
  assert.ok(Math.abs(Math.max(...ys) - top) < 0.001)
  assert.ok(!g.uv.some((v) => v < -5000))
})
