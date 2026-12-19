import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoTenthExterior, jacintoTenthDisplays } from '../src/jacintoTenth'
import { jacintoTenthPlates, isJacintoTenth } from '../src/jacintoTenthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoTenth(b.id))
const ground = (x: number, z: number) => 34.8 - (inAvenue(x, z)[0] - 220) * 0.049

test('Eleventh court and Ninth plaza records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [
    '506699',
    '527558',
    '566828',
    '570103',
    '590584',
    '625176',
  ])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoTenthPlates(other), [])
  jacintoTenthExterior(other, g, ground, true)
  jacintoTenthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoTenthPlates)
  assert.equal(plates.length, 20)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 219 && u < 307 && v > 251 && v < 477)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test('Eleventh court and Ninth plaza finishes and clearances, near=' + near, () => {
    const all = new Batch(),
      lights = new Batch(),
      shops = new Batch()
    for (const b of buildings) {
      const first = all.uv.length
      jacintoTenthExterior(b, all, ground, near, 0.471, lights)
      const uv = all.uv.slice(first)
      assert.ok(
        uv.some((x, i) => i % 2 === 0 && x < -5000),
        b.id
      )
      for (let j = 0; j < uv.length; j += 2)
        if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
      jacintoTenthDisplays(b, shops, ground)
    }
    assert.ok(all.idx.length / 3 < (near ? 8900 : 3600))
    assert.ok(lights.idx.length / 3 < (near ? 156 : 1))
    assert.ok(shops.idx.length / 3 > 40 && shops.idx.length / 3 < 50)
    assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
    for (const g of [all, lights, shops]) {
      assert.ok(g.uv.every(Number.isFinite))
      assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
      for (let i = 0; i < g.pos.length; i += 3) {
        const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
        assert.ok(u > 217 && u < 309 && v > 249 && v < 479, [u, v].join())
        assert.ok(g.pos[i + 1] >= 9.99 && g.pos[i + 1] < 200)
      }
    }
    const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const cast = (u: number, v: number, y = 210, sign = -1) => {
      const [x, z] = avenue(u, v)
      return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]?.point
        .y
    }
    for (const [u, v, h] of [
      [227, 262, 54.62],
      [233, 289, 55.71],
      [246, 259, 49.14],
      [257, 260, 53.16],
      [286, 259, 45.92],
      [297, 269, 45.92],
      [285, 278, 49.14],
      [250, 269, 36.17],
      [277, 326, 40.31],
      [294, 310, 35.16],
      [249, 335, 37.44],
      [299, 459, 33.24],
      [242, 384, 46.65],
      [266, 472, 46.65],
      [230, 426, 51.31],
      [298, 370, 37.67],
      [266, 269, 39.41],
      [282, 395, 42.12],
      [276, 424, 49.23],
    ])
      assert.ok(Math.abs(cast(u, v) - h) < 0.071, [u, v, h, cast(u, v)].join())
    for (let u = 219; u < 307; u += 1.28)
      for (const v of [294.31, 295.84, 297.92]) assert.equal(cast(u, v), undefined, [u, v].join())
    for (let v = 361; v <= 376; v += 1.27)
      for (const u of [221, 229, 236]) assert.equal(cast(u, v), undefined, [u, v].join())
    for (let v = 441; v <= 471; v += 1.38)
      for (const u of [282, 288, 293, 304]) assert.equal(cast(u, v), undefined, [u, v].join())
    for (let u = 219; u < 307; u += 0.91) assert.equal(cast(u, 478.16), undefined, [u].join())
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
}
