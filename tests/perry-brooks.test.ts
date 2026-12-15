import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { perryBrooksId, perryBrooksPlates } from '../src/perryBrooksPlan'
import { perryBrooksExterior } from '../src/perryBrooks'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const b = w.buildings.find((b) => b.id === perryBrooksId)!
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - X * z) * 0.5
  }, 0)

test('Perry-Brooks preserves the municipal outline at both ends of the skewed deck seam', () => {
  const q = perryBrooksPlates(b)
  const foundations = q.filter(([, base]) => base === null)
  assert.equal(foundations.length, 4)
  assert.ok(Math.abs(foundations.reduce((s, [p]) => s + area(p), 0) - area(b.p)) < 1e-5)
  for (const corner of b.p) assert.ok(foundations.some(([p]) => p.includes(corner)))
  for (const p of q[2][0].slice(2)) assert.ok(q[3][0].includes(p))
  for (const [p, bottom, top] of q) {
    assert.ok(area(p) < 0)
    if (bottom !== null) assert.ok(top > bottom)
  }
})

test('the Eighth Street tower steps down to unequal decks and a short return on Seventh', () => {
  for (const near of [false, true]) {
    const g = new Batch()
    perryBrooksExterior(b, g, city.ground, near, 2017 / 65536)
    assert.ok(g.idx.length / 3 < (near ? 6500 : 2400))
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.rgb.every(Number.isFinite))
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = new Raycaster()
    for (const [u, v, y] of [
      [49, 585, 29.99],
      [52, 585, 64.82],
      [70, 580, 64.82],
      [65, 593, 64.82],
      [60, 586, 68.79],
      [77, 591, 70.58],
      [84, 591, 67.86],
      [61, 598, 64.32],
      [61, 601, 39.73],
      [62, 608, 39.73],
      [64, 608, 50.59],
      [75, 611, 53.18],
      [72, 631, 54.78],
      [80, 632, 53.2],
      [61, 653, 39.73],
      [61, 656, 50.59],
      [58, 659, 39.73],
      [68, 657, 53.04],
      [84, 657, 50.59],
    ]) {
      const [x, z] = avenue(u, v)
      ray.set(new Vector3(x, 94, z), new Vector3(0, -1, 0))
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.02, [u, v, y, hit?.point.y].join())
    }
    const floors = new Set<number>()
    for (let i = 0; i < g.uv.length; i += 2)
      if (g.uv[i] < -5000) {
        assert.equal(Math.floor(g.uv[i + 1] / 128), 2018)
        floors.add(g.uv[i + 1] % 128)
      }
    assert.equal(floors.size, 13)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
