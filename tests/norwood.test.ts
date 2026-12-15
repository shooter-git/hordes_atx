import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { norwoodId, norwoodPlates } from '../src/norwoodPlan'
import { norwoodExterior } from '../src/norwood'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const b = w.buildings.find((b) => b.id === norwoodId)!
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - X * z) * 0.5
  }, 0)

test('four foundations partition the Norwood block and retain its City corners', () => {
  const q = norwoodPlates(b)
  const floor = q.filter(([, base]) => base === null)
  assert.equal(floor.length, 4)
  assert.ok(Math.abs(floor.reduce((s, [p]) => s + area(p), 0) - area(b.p)) < 1e-5)
  for (const corner of b.p) assert.ok(floor.some(([p]) => p.includes(corner)))
  for (const [p, bottom, top] of q) {
    assert.ok(area(p) < 0)
    if (bottom !== null) assert.ok(top > bottom)
  }
})

test('both detail levels leave the low roofs visible and raise just the cruciform crown', () => {
  const origin = b.p[4]
  const a = Math.atan2(b.p[3][1] - origin[1], b.p[3][0] - origin[0])
  const c = Math.cos(a),
    s = Math.sin(a)
  for (const near of [false, true]) {
    const g = new Batch()
    norwoodExterior(b, g, city.ground, near, 2301 / 65536)
    assert.ok(g.idx.length / 3 < (near ? 9000 : 4000))
    assert.ok(g.pos.every(Number.isFinite))
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const ray = new Raycaster()
    for (const [u, v, y] of [
      [14, 10, 37.55],
      [8, 26.4, 37.55],
      [8, 27.5, 39.61],
      [21, 35, 39.61],
      [38, 40, 43.31],
      [10, 55, 45.41],
      [2, 57, 39.15],
      [29, 50, 39.15],
      [24, 77, 39.15],
      [27, 62, 68.35],
      [45, 81, 68.35],
      [28, 74, 73.73],
      [34, 60, 73.73],
      [37, 71, 81.07],
      [34.3, 69, 79.64],
      [37, 83, 74.72],
    ]) {
      ray.set(
        new Vector3(origin[0] + u * c - v * s, 97, origin[1] + u * s + v * c),
        new Vector3(0, -1, 0)
      )
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(hit && Math.abs(hit.point.y - y) < 0.02, [u, v, y, hit?.point.y].join())
    }
    let trios = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] >= -5000) continue
      const j = i * 1.5
      assert.equal(Math.floor(g.uv[i + 1] / 128), 2302)
      if (g.pos[j + 1] > 41 && g.pos[j + 1] < 44 && g.uv[i + 2] - g.uv[i] === 3) trios++
      i += 6
    }
    assert.equal(trios, 30)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
