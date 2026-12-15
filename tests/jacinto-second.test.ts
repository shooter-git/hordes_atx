import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoSecondExterior, jacintoSecondDisplays } from '../src/jacintoSecond'
import {
  jacintoSecondPlates,
  isJacintoSecond,
  jacintoSecondStatus,
  jacintoSecondHeight,
  jacintoSecondLanding,
} from '../src/jacintoSecondPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoSecond(b.id))
const ground = (x: number, z: number) => 12.48 - (inAvenue(x, z)[1] - 1200) * 0.005

test('Second Street, seventh-level pool and cleared restaurant records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [
    '504868',
    '548918',
    '551482',
    '596899',
    '611992',
    '612352',
  ])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoSecondPlates(other), [])
  jacintoSecondExterior(other, g, ground, true)
  jacintoSecondDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoSecondPlates)
  assert.equal(plates.length, 32)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 214 && u < 304 && v > 1123 && v < 1318)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Second Street, seventh-level pool and cleared restaurant finishes and clearances, near=' + near,
    () => {
      const all = new Batch(),
        lights = new Batch(),
        shops = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        jacintoSecondExterior(b, all, ground, near, 0.471, lights)
        const uv = all.uv.slice(first)
        if (b.id !== '596899')
          assert.ok(
            uv.some((x, i) => i % 2 === 0 && x < -5000),
            b.id
          )
        for (let j = 0; j < uv.length; j += 2)
          if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
        jacintoSecondDisplays(b, shops, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 8450 : 3100))
      assert.ok(lights.idx.length / 3 < (near ? 560 : 1))
      assert.ok(shops.idx.length / 3 > 230 && shops.idx.length / 3 < 255)
      assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
      for (const g of [all, lights, shops]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 212 && u < 306 && v > 1121 && v < 1320, [u, v].join())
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
        [278, 1299, 129.64],
        [247, 1302, 56.91],
        [234, 1282, 61.02],
        [219, 1288, 56.54],
        [238, 1256, 17.27],
        [222, 1170, undefined],
        [231, 1198, 18.86],
        [273, 1193, 18.97],
        [220, 1143, 20.99],
        [236, 1149, 23.25],
        [269, 1151, 19.02],
        [291, 1157, 18.3],
        [291, 1125, 16.22],
        [282, 1134, 23.62],
      ] as [number, number, number | undefined][])
        assert.ok(
          h === undefined ? !cast(u, v) : Math.abs(cast(u, v) - h) < 0.04,
          [u, v, h, cast(u, v)].join()
        )
      for (let u = 215; u < 302; u += 1.3)
        for (const v of [1163.06, 1165.37, 1167.49, 1272.33, 1274.79, 1276.16])
          assert.equal(cast(u, v, 13, 1), undefined, [u, v].join())
      for (let u = 216.38; u < 226; u += 0.53)
        for (const v of [1302.24, 1303.69, 1305.11]) {
          const h = cast(u, v, 13, 1)
          assert.ok(h > 17.97 && h < 18.34, [u, v, h].join())
        }
      for (let v = 1232; v < 1272; v += 2.23)
        for (let u = 248; u < 301; u += 2.89) assert.equal(cast(u, v), undefined)
      for (let v = 1124; v < 1167; v += 1.21) assert.equal(cast(251.27, v, 13, 1), undefined)
      const [ru, rv] = inAvenue(...jacintoSecondLanding.point)
      for (const d of [-3.1, 0, 3.1])
        assert.ok(Math.abs(cast(ru + d, rv) - jacintoSecondLanding.y) < 0.02)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
test('Only one hotel occupies the César Chávez site and retired records emit no geometry or display', () => {
  const hotels = world.buildings.filter((b) =>
    b.p.some(([x, z]) => {
      const [u, v] = inAvenue(x, z)
      return u > 215.5 && u < 304 && v > 1276.2 && v < 1318
    })
  )
  assert.deepEqual(
    hotels.map((b) => b.id),
    ['612352']
  )
  assert.equal(jacintoSecondHeight(hotels[0].id), 117.7)
  const old = buildings.find((b) => b.id === '596899')!
  assert.equal(jacintoSecondStatus(old.id), 'demolished')
  assert.equal(jacintoSecondHeight(old.id), 0)
  assert.deepEqual(jacintoSecondPlates(old), [])
  const g = new Batch()
  for (const near of [true, false]) jacintoSecondExterior(old, g, ground, near, 0.5, g)
  jacintoSecondDisplays(old, g, ground)
  assert.equal(g.pos.length, 0)
})
