import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosSixthExterior, brazosSixthDisplays } from '../src/brazosSixth'
import { brazosSixthPlates, isBrazosSixth } from '../src/brazosSixthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isBrazosSixth(b.id))
const ground = (x: number, z: number) => 17.2 + (885 - inAvenue(x, z)[1]) * 0.015

test('Eighteen Sixth Street fronts, hotel, firehouse and tower records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['527903', '566651', '588427', '654878', '697223'])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(brazosSixthPlates(other), [])
  brazosSixthExterior(other, g, ground, true)
  brazosSixthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(brazosSixthPlates)
  assert.equal(plates.length, 37)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 110 && u < 196 && v > 686 && v < 881)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Eighteen Sixth Street fronts, hotel, firehouse and tower finishes and clearances, near=' + near,
    () => {
      const all = new Batch(),
        lights = new Batch(),
        shops = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        brazosSixthExterior(b, all, ground, near, 0.471, lights)
        const uv = all.uv.slice(first)
        if (b.id !== '654878')
          assert.ok(
            uv.some((x, i) => i % 2 === 0 && x < -5000),
            b.id
          )
        for (let j = 0; j < uv.length; j += 2)
          if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
        brazosSixthDisplays(b, shops, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 17000 : 9700))
      assert.ok(lights.idx.length / 3 < (near ? 960 : 120))
      assert.ok(shops.idx.length / 3 > 192 && shops.idx.length / 3 < 240)
      assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
      for (const g of [all, lights, shops]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 108 && u < 198 && v > 684 && v < 883, [u, v].join())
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
        [117, 759, 27.46],
        [129, 757, 33.27],
        [145, 741, 33.24],
        [152, 753, 27.55],
        [161, 742, 28.29],
        [177, 762, 28.44],
        [186, 751, 25.89],
        [191, 752, 29.23],
        [119, 811, 25.98],
        [126, 812, 29.14],
        [141, 808, 33.57],
        [148, 814, 26.74],
        [155, 812, 26.48],
        [162, 808, 27.74],
        [172, 808, 27.82],
        [176, 818, 27.79],
        [184, 822, 23.87],
        [192, 815, 23.29],
        [132, 851, 126.3],
        [168, 873, 66.18],
        [185, 849, 38.21],
        [120, 720, 31.42],
        [120, 699, 72.82],
        [140, 696, 79.5],
        [180, 701, 34.86],
        [185, 718, 36.22],
      ])
        assert.ok(Math.abs(cast(u, v) - h) < 0.05, [u, v, h, cast(u, v)].join())
      for (let u = 107; u < 196; u += 1.77)
        for (const [v, edge] of [
          [731.05, 1.54],
          [839.18, 1.94],
        ])
          for (const d of [-edge, 0, edge])
            assert.equal(cast(u, v + d, 19, 1), undefined, [u, v, d].join())
      for (const [u, v, y, top, direction] of [
        [110.8, 850.56, 17, 23.05, 1],
        [194.8, 699.56, 24, 29.11, -1],
      ])
        for (let j = 0; j < 8.8; j += 0.61)
          for (const d of [-1.61, 0, 1.61]) {
            const h = cast(u + j * direction, v + d, y, 1)
            assert.ok(h > top - 0.36 && h < top + 0.05, [u, j, d, h].join())
          }
      assert.ok(Math.abs(cast(166, 774, 18, 1) - 22.25) < 0.02)
      assert.equal(cast(121, 711.1, 22, 1), undefined)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
