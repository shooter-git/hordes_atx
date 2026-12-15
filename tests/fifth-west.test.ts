import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { scarbroughId, coloradoSixthId, fifthWestPlates, isFifthWest } from '../src/fifthWestPlan'
import { fifthWestExterior, fifthWestDisplays } from '../src/fifthWest'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const shops = w.buildings.find((b) => b.id === scarbroughId)!,
  garage = w.buildings.find((b) => b.id === coloradoSixthId)!
function area(p: Point[]) {
  return p.reduce((s, [x, z], j) => {
    const [a, b] = p[(j + 1) % p.length]
    return s + (x * b - z * a) / 2
  }, 0)
}
test('Fifth West retains each City corner including the raised canopy tab', () => {
  assert.deepEqual(
    w.buildings
      .filter((b) => isFifthWest(b.id))
      .map((b) => b.id)
      .sort(),
    [scarbroughId, coloradoSixthId]
  )
  for (const b of [shops, garage]) {
    const q = fifthWestPlates(b)
    const perimeter = q.filter(([, base], i) => base === null || (i === 7 && b === shops))
    const total = perimeter.reduce((sum, [p]) => sum + area(p), 0)
    assert.ok(Math.abs(total - area(b.p)) < 1e-5)
    for (const a of b.p) assert.ok(perimeter.some(([p]) => p.includes(a)))
    for (const [p, base, h] of q) {
      assert.ok(area(p) < 0)
      assert.ok(base === null || h > base)
    }
  }
  assert.equal(fifthWestPlates(w.buildings.find((b) => b.id === '466764')!).length, 0)
})
const up = new Vector3(0, 1, 0),
  down = new Vector3(0, -1, 0),
  west = new Vector3(-Math.cos(0.306), 0, -Math.sin(0.306))
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
for (const near of [false, true])
  for (const b of [shops, garage]) {
    test(b.id + ' roof breaks, street frontage, arcade and probes ' + (near ? 'near' : 'far'), () => {
      const g = new Batch()
      fifthWestExterior(b, g, city.ground, near, 726 / 65536)
      assert.ok(
        g.idx.length / 3 < (b === shops ? (near ? 10800 : 3700) : near ? 3600 : 1500),
        String(g.idx.length / 3)
      )
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.uv.length, (g.pos.length * 2) / 3)
      const floors = new Set<number>()
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          const level = g.uv[i + 1]
          assert.equal(Math.floor(level / 128), 727)
          if (g.pos[i * 1.5 + 1] > 30.28 && g.pos[i * 1.5 + 1] < 50) floors.add(level % 128)
        }
      if (b === shops) for (let i = 2; i <= 7; i++) assert.ok(floors.has(i))
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      const checks =
        b === shops
          ? [
              [-64, 800, 51.58],
              [-100, 806, 57.04],
              [-76, 806, 55.38],
              [-69, 815, 33.09],
              [-65, 829, 34.44],
              [-84, 837, 37.92],
              [-65, 852, 28.44],
              [-95, 851, 32.17],
              [-60, 861, 28.31],
              [-61, 873, 28.78],
              [-53, 851, 22.61],
            ]
          : [
              [-141, 801, 39.15],
              [-153, 805, 42.18],
              [-142, 850, 42.3],
              [-131, 844, 47.98],
              [-118, 829, 33.86],
              [-117, 844, 40.18],
              [-143, 874, 27.95],
              [-141, 868, 19.58],
              [-131, 874, 24.16],
              [-118, 856, 23.46],
            ]
      for (const [u, v, y] of checks) {
        ray.set(point(u, v, 75), down)
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.02, [u, v, y, hit?.point.y].join())
      }
      if (b === shops) {
        ray.set(point(-53.23, 851, 19), up)
        const y = ray.intersectObject(mesh)[0].point.y
        assert.ok(y >= 22.18 && y <= 22.32)
        ray.set(point(-51, 815.83, 21.04), west)
        assert.ok(ray.intersectObject(mesh)[0].distance > 5.25)
        for (let v = 796; v < 879; v += 1.84) {
          const [x, z] = avenue(-51, v)
          ray.set(point(-51, v, city.ground(x, z) + 1.6), west)
          const hit = ray.intersectObject(mesh)[0]
          assert.ok(hit && hit.distance < 5.99, String(v))
        }
      } else {
        ray.set(point(-167, 843.44, 21), west.clone().negate())
        const d = ray.intersectObject(mesh)[0].distance
        assert.ok(d > 8 && d < 10.5, 'garage relief ' + d)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
  }
test('recessed displays use the same sills and stay behind the exterior returns', () => {
  for (const b of [shops, garage]) {
    const g = new Batch()
    fifthWestDisplays(b, g, city.ground)
    assert.equal(g.idx.length / 6, b === shops ? 31 : 12)
    for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] < -483 && g.uv[i] >= -512)
    for (let j = 0; j < g.pos.length; j += 12) {
      const x = (g.pos[j] + g.pos[j + 3]) / 2,
        z = (g.pos[j + 2] + g.pos[j + 5]) / 2
      assert.ok(g.pos[j + 1] - city.ground(x, z) > -0.11)
      assert.ok(g.pos[j + 7] - g.pos[j + 1] > 2.77)
    }
  }
})
