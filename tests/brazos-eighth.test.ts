import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosEighthExterior, brazosEighthDisplays } from '../src/brazosEighth'
import { brazosEighthPlates, isBrazosEighth } from '../src/brazosEighthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isBrazosEighth(b.id))
const ground = (x: number, z: number) => 24 + (677 - inAvenue(x, z)[1]) * 0.021

test('Austin Centre, stone church, overhead crossing and office pair records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['512794', '590770', '612995', '677777', '716578'])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(brazosEighthPlates(other), [])
  brazosEighthExterior(other, g, ground, true)
  brazosEighthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(brazosEighthPlates)
  assert.equal(plates.length, 26)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 111 && u < 197 && v > 469 && v < 663)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Austin Centre, stone church, overhead crossing and office pair finishes and clearances, near=' +
      near,
    () => {
      const all = new Batch(),
        lights = new Batch(),
        shops = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        brazosEighthExterior(b, all, ground, near, 0.471, lights)
        const uv = all.uv.slice(first)
        assert.ok(
          uv.some((x, i) => i % 2 === 0 && x < -5000),
          b.id
        )
        for (let j = 0; j < uv.length; j += 2)
          if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
        brazosEighthDisplays(b, shops, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 9300 : 3450))
      assert.ok(lights.idx.length / 3 < (near ? 420 : 1))
      assert.ok(shops.idx.length / 3 > 200 && shops.idx.length / 3 < 240)
      assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
      for (const g of [all, lights, shops]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 109 && u < 199 && v > 467 && v < 665, [u, v].join())
          assert.ok(g.pos[i + 1] >= 9.99 && g.pos[i + 1] < 200)
        }
      }
      const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const cast = (u: number, v: number, y = 210, sign = -1) => {
        const [x, z] = avenue(u, v)
        return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]
          ?.point.y
      }
      for (const [u, v, h] of [
        [115, 614, 88.11],
        [151, 612, 91.31],
        [141, 629, 94.82],
        [143, 641, 93.81],
        [180, 611, 96.52],
        [183, 631, 91.77],
        [122, 475, 63.77],
        [124, 498, 63.61],
        [120, 482, 69.49],
        [120, 488, 68.35],
        [145, 503, 35.66],
        [139.3, 506, 66.07],
        [190, 472, 48.38],
        [174, 494, 46.66],
        [181, 512, 42.59],
        [184, 519, 52.15],
        [174, 523, 49.58],
        [186, 541, 51.11],
        [121.58, 552, 44.78],
        [158.26, 531, 44.62],
        [137, 520.68, 44.16],
        [132, 549, 37.28],
      ])
        assert.ok(Math.abs(cast(u, v) - h) < 0.05, [u, v, h, cast(u, v)].join())
      for (let u = 110; u < 198; u += 0.94)
        for (const d of [-1.98, 0, 1.98]) {
          const h = cast(u, 512.07 + d, 28, 1)
          if (u > 180.27 && u < 182.64) assert.ok(Math.abs(h - 33.91) < 0.08)
          else assert.equal(h, undefined, [u, d, h].join())
        }
      for (let v = 544; v < 554; v += 0.61)
        for (const u of [171, 175.8, 181.8]) {
          const h = cast(u, v, 28, 1)
          assert.ok(h > 31.8 && h < 32.21, [u, v, h].join())
        }
      for (let u = 138; u <= 151; u += 1.4) assert.equal(cast(u, 539, 28, 1), undefined)
      for (let u = 119; u <= 134; u += 1.4) assert.equal(cast(u, u + 523, 25, 1), undefined)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
