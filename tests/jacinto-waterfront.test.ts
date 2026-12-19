import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { jacintoWaterfrontExterior, jacintoWaterfrontDisplays } from '../src/jacintoWaterfront'
import { jacintoPool, poolRing, jacintoPoolContains, poolSoil, topDeck } from '../src/hotelDeckPlan'
import { jacintoWaterfrontPlates, isJacintoWaterfront } from '../src/jacintoWaterfrontPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isJacintoWaterfront(b.id))
const ground = (x: number, z: number) => (inAvenue(x, z)[1] < 1435 ? 12.86 : 9.03)

test('Lakefront skyline and pool records and roof plates', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [
    '568078',
    '587277',
    '624402',
    '655236',
    '697971',
    '715185',
  ])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(jacintoWaterfrontPlates(other), [])
  jacintoWaterfrontExterior(other, g, ground, true)
  jacintoWaterfrontDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(jacintoWaterfrontPlates)
  assert.equal(plates.length, 99)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 114 && u < 300 && v > 1341 && v < 1486)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test('Lakefront skyline and pool finishes and clearances, near=' + near, () => {
    const all = new Batch(),
      lights = new Batch(),
      shops = new Batch()
    for (const b of buildings) {
      const first = all.uv.length
      jacintoWaterfrontExterior(b, all, ground, near, 0.471, lights)
      const uv = all.uv.slice(first)
      assert.ok(
        uv.some((x, i) => i % 2 === 0 && x < -5000),
        b.id
      )
      for (let j = 0; j < uv.length; j += 2)
        if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
      jacintoWaterfrontDisplays(b, shops, ground)
    }
    assert.ok(all.idx.length / 3 < (near ? 24000 : 11300))
    assert.ok(lights.idx.length / 3 < (near ? 172 : 1))
    assert.ok(shops.idx.length / 3 > 108 && shops.idx.length / 3 < 124)
    assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
    for (const g of [all, lights, shops]) {
      assert.ok(g.uv.every(Number.isFinite))
      assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
      for (let i = 0; i < g.pos.length; i += 3) {
        const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
        assert.ok(u > 112 && u < 302 && v > 1339 && v < 1502, [u, v].join())
        assert.ok(g.pos[i + 1] >= 1.99 && g.pos[i + 1] < 200)
      }
    }
    const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const cast = (u: number, v: number, y = 210, sign = -1) => {
      const [x, z] = avenue(u, v)
      return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]?.point
        .y
    }
    for (const [u, v, h] of [
      [126, 1444, 18.07],
      [127, 1435, 20.15],
      [146, 1380.56, 110.06],
      [145, 1350, 91.02],
      [147, 1359, 95.04],
      [145, 1367, 98.94],
      [137, 1423, 16.86],
      [268, 1360, 134.1],
      [282, 1360, 132.84],
      [277, 1369, 127.25],
      [245, 1349, 122.09],
      [243, 1359, 57.7],
      [250, 1395, 23.73],
      [260, 1403, 26.96],
      [277, 1378, 29.87],
      [203.28, 1439.58, 52.55],
      [166.9, 1439.575, 48.4],
      [240.21, 1439.79, 48.4],
      [183, 1433, 42.96],
      [268, 1446, 19.97],
      [280, 1461, 19.97],
      [264, 1484, 11.97],
      [253, 1422, 27.15],
      [277.59, 1493.21, 9.09],
      [286.23, 1493.21, 9.237],
      [281, 1481.64, topDeck],
      [275, 1485.9, 9.16],
      [269, 1493, 9.15],
    ])
      assert.ok(Math.abs(cast(u, v) - h) < 0.071, [u, v, h, cast(u, v)].join())
    for (let v = 1375; v < 1379.7; v += 0.91)
      for (let u = 241; u <= 298.15; u += 1.23)
        assert.ok((cast(u, v, 12.51, 1) ?? 0) > 16.24, [u, v].join())
    for (const v of [1414, 1417.78, 1421.7])
      for (let u = 196.11; u < 210.26; u += 0.76)
        assert.ok((cast(u, v, 14.32, 1) ?? 0) > 18.82, [u, v].join())
    for (let u = 295; u <= 299.28; u += 0.86) assert.ok((cast(u, 1366.21, 12.2, 1) ?? 0) > 16.24)
    for (let v = 1392; v < 1420.94; v += 0.71) assert.ok((cast(163.8, v, 13.5, 1) ?? 19) > 16.42)
    for (let u = 163; u < 190; u += 1.29) assert.ok((cast(u, 1424.43, 14.0, 1) ?? 19) > 16.99)
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
}
test('The patio and water opening follow City 555153 and 555873', () => {
  const { ring, u, v } = jacintoPool
  const area =
    ring.reduce((s, [x, z], i) => {
      const [a, b] = ring[(i + 1) % ring.length]
      return s + x * b - z * a
    }, 0) / 2
  assert.ok(Math.abs(area - 135.146) < 0.35)
  for (const [x, z] of ring) {
    assert.ok(jacintoPoolContains(x, z, 0.001))
    assert.ok(!jacintoPoolContains(x, z, -0.001))
  }
  assert.ok(jacintoPoolContains(...avenue(u, v)))
  assert.ok(!jacintoPoolContains(...avenue(278, 1486.97)))
})
test('The coping stops walkers, soil clears the water and both terrace paths stay open', () => {
  const city = new City(world)
  const { u, v, water } = jacintoPool
  for (const [x, z] of [avenue(u, v), ...poolRing(), ...poolRing(0.46)]) {
    assert.ok(poolSoil(x, z, 15) < water)
    assert.ok(city.blocked(x, z))
    assert.ok(!city.wet(x, z))
  }
  for (const x of [268.1, 288]) {
    let last = topDeck
    for (let z = 1482; z < 1484.6; z += 0.08) {
      const p = avenue(x, z),
        y = city.ground(...p)
      assert.ok(!city.blocked(...p))
      assert.ok(Math.abs(y - last) < 0.06)
      last = y
    }
    assert.ok(last < 9.2)
  }
  assert.ok(city.blocked(...avenue(273.4, 1479.5)))
  assert.ok(!city.blocked(...avenue(276.8, 1499)))
})
