import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoFourthExterior, jacintoFourthDisplays } from '../src/jacintoFourth'
import { jacintoFourthPlates, isJacintoFourth } from '../src/jacintoFourthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoFourth(b.id))
const ground = (x: number, z: number) => 17.42 - (inAvenue(x, z)[1] - 900) * 0.02

test('Hotel Trinity, Fourth Street arrival and rail warehouses records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [
    '502206',
    '503420',
    '622435',
    '633631',
    '651813',
    '699715',
    '732908',
  ])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoFourthPlates(other), [])
  jacintoFourthExterior(other, g, ground, true)
  jacintoFourthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoFourthPlates)
  assert.equal(plates.length, 58)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 214 && u < 304 && v > 905 && v < 1100)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Hotel Trinity, Fourth Street arrival and rail warehouses finishes and clearances, near=' + near,
    () => {
      const all = new Batch(),
        lights = new Batch(),
        shops = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        jacintoFourthExterior(b, all, ground, near, 0.471, lights)
        const uv = all.uv.slice(first)
        if (!['732908', '651813'].includes(b.id))
          assert.ok(
            uv.some((x, i) => i % 2 === 0 && x < -5000),
            b.id
          )
        for (let j = 0; j < uv.length; j += 2)
          if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
        jacintoFourthDisplays(b, shops, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 11400 : 3950))
      assert.ok(lights.idx.length / 3 < (near ? 530 : 1))
      assert.ok(shops.idx.length / 3 > 180 && shops.idx.length / 3 < 200)
      assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
      for (const g of [all, lights, shops]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 212 && u < 306 && v > 903 && v < 1102, [u, v].join())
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
        [221, 912, 22.29],
        [253, 921, 24.98],
        [269, 931, 64.78],
        [289, 915, 60.83],
        [298, 939, 60.58],
        [224, 963, 52.52],
        [234, 968, 58.36],
        [278, 963, 49.23],
        [298, 983, 49.23],
        [285, 968, 54.24],
        [274, 988, 23.94],
        [222.015, 1020, 26.61],
        [247, 1021.72, 26.98],
        [275, 1021.89, 27.12],
        [285, 1036.29, 27.38],
        [229, 1051.2, 17.19],
        [264, 1052, 16.69],
        [260, 1049.82, 16.44],
        [260, 1051.06, 16.61],
        [236.45, 1062.84, 17.26],
        [236.45, 1063.89, 14.5],
        [235.89, 1064.48, 18.67],
        [237.01, 1064.31, 17.72],
        [223, 1077, 19.92],
        [253, 1085, 19.86],
        [270, 1067, 17.97],
        [294, 1088, 17.98],
        [289, 1070, 15.73],
      ])
        assert.ok(Math.abs(cast(u, v) - h) < 0.061, [u, v, h, cast(u, v)].join())
      assert.ok(Math.abs(cast(260, 1051, 15, 1) - 16.02) < 0.01)
      assert.ok(Math.abs(cast(236.52, 1062.92, 15, 1) - 16.24) < 0.01)
      assert.equal(cast(260, 1053), undefined)
      assert.equal(cast(236.5, 1061.5), undefined)
      for (let u = 215; u <= 303; u += 1.05)
        for (const v of [945.87, 947.52, 950.69, 1040.66, 1044.03, 1047.84, 1055.31, 1057.14, 1058.94])
          assert.ok((cast(u, v, 15, 1) ?? 30) > 17.89, [u, v].join())
      for (const u of [237, 241.6, 260.3, 264.66])
        for (let v = 987.96; v <= 993; v += 0.43)
          assert.equal(cast(u, v, 16, 1), undefined, [u, v].join())
      for (let u = 218.32; u < 226.52; u += 0.82)
        for (const v of [920.42, 922.45, 924.67]) assert.ok(cast(u, v, 17.41, 1) > 21.15)
      for (let u = 218; u < 301; u += 1.77)
        for (const v of [1050.2, 1053.1]) assert.ok((cast(u, v, 14.19, 1) ?? 17) > 15.84)
      // Check the actual surface below every crossbeam and its centre post.
      const city = new City(world)
      for (const [u, v, soffit] of [
        [218.59, 1051.53, 16.62],
        [263.57, 1051.74, 16.12],
      ]) {
        for (let i = 0; i < 8; i++) {
          const x = u + 5.27 * i
          assert.ok(city.blocked(...avenue(x, v), 0.06))
          for (const dz of [-2.55, -1.13, 1.13, 2.55]) {
            const point = avenue(x, v + dz)
            const base = city.ground(...point)
            const h = cast(x, v + dz, base + 0.21, 1)
            assert.ok(!city.blocked(...point, 0.35))
            assert.ok(Math.abs(h - (soffit - (near ? 0.1625 : 0))) < 0.005, [x, v + dz, base, h].join())
            assert.ok(h - base > 2.2, [x, v + dz, base, h].join())
          }
        }
      }
      for (let v = 1059.5; v < 1099; v += 1.71) assert.equal(cast(280, v), undefined)
      assert.equal(cast(236.82, 1021), undefined)
      assert.equal(cast(282.08, 1021), undefined)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
