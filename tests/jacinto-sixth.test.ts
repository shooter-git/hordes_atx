import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoSixthExterior, jacintoSixthDisplays } from '../src/jacintoSixth'
import { jacintoSixthPlates, isJacintoSixth } from '../src/jacintoSixthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoSixth(b.id))
const ground = (x: number, z: number) => 17.91 - (inAvenue(x, z)[1] - 744) * 0.005

test('Platt arches, Sixth theater and east-facing pool deck records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['466030', '549629', '617611', '677163'])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoSixthPlates(other), [])
  jacintoSixthExterior(other, g, ground, true)
  jacintoSixthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoSixthPlates)
  assert.equal(plates.length, 44)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 218 && u < 307 && v > 733 && v < 885)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Platt arches, Sixth theater and east-facing pool deck finishes and clearances, near=' + near,
    () => {
      const all = new Batch(),
        lights = new Batch(),
        shops = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        jacintoSixthExterior(b, all, ground, near, 0.471, lights)
        const uv = all.uv.slice(first)
        assert.ok(
          uv.some((x, i) => i % 2 === 0 && x < -5000),
          b.id
        )
        for (let j = 0; j < uv.length; j += 2)
          if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
        jacintoSixthDisplays(b, shops, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 11500 : 5350))
      assert.ok(lights.idx.length / 3 < (near ? 1050 : 1))
      assert.ok(shops.idx.length / 3 > 190 && shops.idx.length / 3 < 230)
      assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
      for (const g of [all, lights, shops]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 216 && u < 309 && v > 731 && v < 887, [u, v].join())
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
        [222, 751, 26.86],
        [229, 751, 26.52],
        [241, 751, 26.3],
        [254, 751, 27.43],
        [265, 751, 23.24],
        [270, 751, 28.4],
        [270.16, 737.3, 24.49],
        [275.11, 737.3, 25.52],
        [232.8, 829, 23.95],
        [233.89, 829, 21.43],
        [235.92, 829, 20.8],
        [279, 751, 28.43],
        [297, 751, 26.31],
        [228, 811, 27.03],
        [235, 811, 25.47],
        [250, 811, 22.86],
        [260, 811, 22.91],
        [272, 811, 24.56],
        [280, 811, 25.66],
        [300, 811, 26.57],
        [248, 851, 35.33],
        [223, 853, 86.71],
        [232, 859, 82.87],
        [244, 875, 79.13],
        [253, 870, 82.86],
        [286, 861, 21.99],
        [270, 851, 21.19],
      ])
        assert.ok(Math.abs(cast(u, v) - h) < 0.041, [u, v, h, cast(u, v)].join())
      for (let u = 218; u <= 304; u += 1.01)
        for (const v of [731.87, 776.22, 793.1, 836.53, 839.09, 842.05])
          assert.equal(cast(u, v, 17, 1), undefined, [u, v].join())
      for (const [u, v, h] of [
        [222, 795, 21.84],
        [243, 796, 20.66],
        [262, 796, 20.98],
        [284, 774, 22.71],
        [243, 882, 21.38],
      ])
        assert.ok(Math.abs(cast(u, v, 18, 1) - h) < 0.04)
      for (let v = 846; v < 881; v += 1.56) assert.equal(cast(263.04, v), undefined)
      for (let u = 221; u < 303; u += 3.7) assert.equal(cast(u, 707), undefined)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
