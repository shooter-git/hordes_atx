import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoEighthExterior, jacintoEighthDisplays } from '../src/jacintoEighth'
import { jacintoEighthPlates, isJacintoEighth } from '../src/jacintoEighthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoEighth(b.id))
const ground = (x: number, z: number) => 26 - (inAvenue(x, z)[0] - 230) * 0.05

test('Seventh stone church and Eighth office grid records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['656414', '697107'])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoEighthPlates(other), [])
  jacintoEighthExterior(other, g, ground, true)
  jacintoEighthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoEighthPlates)
  assert.equal(plates.length, 29)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 219 && u < 306 && v > 516 && v < 667)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test('Seventh stone church and Eighth office grid finishes and clearances, near=' + near, () => {
    const all = new Batch(),
      lights = new Batch(),
      shops = new Batch()
    for (const b of buildings) {
      const first = all.uv.length
      jacintoEighthExterior(b, all, ground, near, 0.471, lights)
      const uv = all.uv.slice(first)
      assert.ok(
        uv.some((x, i) => i % 2 === 0 && x < -5000),
        b.id
      )
      for (let j = 0; j < uv.length; j += 2)
        if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
      jacintoEighthDisplays(b, shops, ground)
    }
    assert.ok(all.idx.length / 3 < (near ? 14500 : 4500))
    assert.ok(lights.idx.length / 3 < (near ? 130 : 1))
    assert.ok(shops.idx.length / 3 > 7 && shops.idx.length / 3 < 18)
    assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
    for (const g of [all, lights, shops]) {
      assert.ok(g.uv.every(Number.isFinite))
      assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
      for (let i = 0; i < g.pos.length; i += 3) {
        const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
        assert.ok(u > 217 && u < 308 && v > 514 && v < 669, [u, v].join())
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
      [238, 542, 74.31],
      [276, 532, 68.65],
      [222, 537, 31.24],
      [256, 528, 75.77],
      [227.9, 642, 43.43],
      [229, 660, 45.14],
      [254, 634.545, 43.16],
      [282.04, 648, 43.67],
      [296, 658.01, 43.16],
      [299, 635, 33.31],
      [256, 616, 54.86],
      [268, 591, 52.61],
      [277, 606, 51.85],
      [250, 591, 47.14],
      [250, 613.6, 47.36],
      [248.89, 613.64, 48.85],
    ])
      assert.ok(Math.abs(cast(u, v) - h) < 0.071, [u, v, h, cast(u, v)].join())
    assert.ok(Math.abs(cast(250, 613.6, 30, 1) - 46.73) < 0.04)
    for (let u = 295; u < 304; u += 0.43)
      for (const v of [602.1, 605.88, 608.86])
        assert.ok(Math.abs(cast(u, v, 23, 1) - 28.39) < 0.32, [u, v].join())
    for (let u = 220; u <= 303; u += 1.15) assert.equal(cast(u, 566.12, 28, 1), undefined)
    for (const u of [242.22, 244.38, 247.1]) assert.equal(cast(u, 652, 27, 1), undefined)
    for (let u = 220; u < 247; u += 1.87) assert.equal(cast(u, 621, 26, 1), undefined)
    for (let u = 252; u < 290; u += 1.3) assert.ok((cast(u, 620, 26, 1) ?? 34) > 32)
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
}
