import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { hallId, hotelId, henryPlates, isHenry } from '../src/henryPlan'
import { henryExterior } from '../src/henry'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const hall = w.buildings.find((b) => b.id === hallId)!,
  hotel = w.buildings.find((b) => b.id === hotelId)!
function area(p: Point[]) {
  return p.reduce((total, [x, z], j) => {
    const [a, b] = p[(j + 1) % p.length]
    return total + (x * b - z * a) / 2
  }, 0)
}
test('Colorado plates cover both City outlines plus the raised west loggia', () => {
  assert.deepEqual(
    w.buildings
      .filter((b) => isHenry(b.id))
      .map((b) => b.id)
      .sort(),
    [hallId, hotelId]
  )
  for (const b of [hall, hotel]) {
    const q = henryPlates(b),
      foundations = q.filter(([, base]) => base === null)
    const delta = foundations.reduce((s, [p]) => s + area(p), 0) - area(b.p)
    assert.ok(Math.abs(delta + (b === hall ? 34.264 : 0)) < 0.001)
    for (const a of b.p) assert.ok(foundations.some(([p]) => p.includes(a)))
    for (const [p, base, h] of q) {
      assert.ok(area(p) < 0)
      assert.ok(h > (base ?? 0))
    }
  }
  assert.equal(henryPlates(w.buildings.find((b) => b.id === '466764')!).length, 0)
})
for (const near of [true, false])
  for (const b of [hall, hotel]) {
    test(b.id + ' roofs and passage relief ' + (near ? 'near' : 'far'), () => {
      const g = new Batch()
      henryExterior(b, g, city.ground, near, 1024 / 65536)
      const tris = g.idx.length / 3
      assert.ok(tris < (b === hall ? (near ? 8500 : 2600) : near ? 3000 : 800), String(tris))
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.uv.length, (g.pos.length * 2) / 3)
      let ribbons = 0
      for (let j = 0; j < g.uv.length; j += 2) {
        if (g.uv[j] >= -5000) continue
        assert.equal(Math.floor(g.uv[j + 1] / 128), 1025)
        if (g.uv[j + 2] - g.uv[j] === 11) ribbons++
      }
      if (b === hotel) assert.equal(ribbons, 13)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      const checks =
        b === hall
          ? [
              [-150, 738, 37.36],
              [-150, 764, 37.32],
              [-159, 752, 32.91],
              [-154, 769, 32.87],
              [-148.45, 750.7, 44.43],
              [-144, 756.5, 43.28],
            ]
          : [
              [-156, 688.2, 78.7],
              [-145, 689.1, 85.41],
              [-127, 694, 85.41],
              [-133, 708, 37.1],
              [-131, 713, 34.2],
            ]
      for (const [u, v, y] of checks) {
        const [x, z] = avenue(u, v)
        ray.set(new Vector3(x, 95, z), new Vector3(0, -1, 0))
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.086, [u, v, y, hit?.point.y].join())
      }
      if (b === hall) {
        const [x, z] = avenue(-165, 750.7)
        const distances = [22.9, 25.3, 29.8].map((y) => {
          ray.set(new Vector3(x, y, z), new Vector3(Math.cos(0.306), 0, Math.sin(0.306)))
          return ray.intersectObject(mesh)[0].distance
        })
        for (const d of distances.slice(1)) assert.ok(d - distances[0] > 2, distances.join())
      }
      mesh.material.dispose()
      mesh.geometry.dispose()
    })
  }
