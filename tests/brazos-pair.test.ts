import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosPairExterior, brazosPairDisplays } from '../src/brazosPair'
import { brazosPairPlates, isBrazosPair } from '../src/brazosPairPlan'
import type { Building, World } from '../src/world'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const ids = ['osm-55932516', 'osm-231125471', 'osm-1032979883', '718665', '652515', '612572']
// Keep isolated model tests usable while the two appended records are
// being baked. The integrated branch exercises the live records.
const buildings: Building[] = ids.map(
  (id) => world.buildings.find((b) => b.id === id) ?? { id, p: [], h: 0 }
)
const ground = (x: number, z: number) => 13.86 - (inAvenue(x, z)[1] - 1111) * 0.007
const portals = [
  [108.6, 117.4, 1153.675, 18.82],
  [191.27, 182.12, 1153.4, 18.22],
  [106.16, 117.53, 1258.55, 16.67],
  [191.38, 180.35, 1258.48, 16.67],
  [106.06, 117.71, 1288.865, 16.73],
  [191.42, 179.91, 1288.24, 16.73],
]
test('Six distinct buildings preserve both public alleys and road setbacks', () => {
  const other = world.buildings.find((b) => b.id === '527480')!
  const g = new Batch()
  assert.equal(isBrazosPair(other.id), false)
  assert.deepEqual(brazosPairPlates(other), [])
  brazosPairExterior(other, g, ground, true)
  brazosPairDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(brazosPairPlates)
  assert.equal(plates.length, 35)
  for (const [p, base, top] of plates) {
    assert.ok(top > (base ?? 12))
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(u > 106 && u < 195.6 && v > 1125 && v < 1313)
      if (v >= 1162.3 && v <= 1168.6) {
        assert.ok(Math.abs(v - 1163.05) < 0.001 && u >= 173.87 && u <= 191.28)
        assert.equal(base, 32.39)
        assert.equal(top, 67.16)
      }
      assert.ok(v < 1271.5 || v > 1277.3)
    }
    assert.ok(area < 0)
  }
})
for (const near of [false, true]) {
  test(
    'Both Brazos hotels, the tower and parking blocks match the measured roof breaks, near=' + near,
    () => {
      const all = new Batch(),
        lit = new Batch(),
        shop = new Batch()
      for (const b of buildings) {
        const first = all.uv.length
        brazosPairExterior(b, all, ground, near, 0.371, lit)
        const uv = all.uv.slice(first)
        const panes = uv.filter((x, i) => i % 2 === 0 && x < -5000)
        assert.ok(panes.length >= 4, b.id)
        for (let i = 0; i < uv.length; i += 2)
          if (uv[i] < -5000) assert.equal(Math.floor(uv[i + 1] / 128), 1 + Math.floor(0.371 * 65536))
        brazosPairDisplays(b, shop, ground)
      }
      assert.ok(all.idx.length / 3 < (near ? 19000 : 7100))
      assert.ok(lit.idx.length / 3 < (near ? 860 : 1))
      assert.ok(shop.idx.length / 3 > 120 && shop.idx.length / 3 < 265)
      assert.ok(shop.uv.every((q, i) => i % 2 === 1 || (q >= -512 && q < -480)))
      for (const g of [all, lit, shop]) {
        assert.ok(g.uv.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
        for (let i = 0; i < g.pos.length; i += 3) {
          const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
          assert.ok(u > 104.3 && u < 196.6 && v > 1123 && v < 1314.3, [u, v].join())
          assert.ok(g.pos[i + 1] >= 9.99 && g.pos[i + 1] < 170.1)
        }
      }
      const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const cast = (u: number, v: number, y: number, sign: number) => {
        const [x, z] = avenue(u, v)
        return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]
          ?.point.y
      }
      for (const [u, v, h] of [
        [121, 1142, 169.99],
        [113, 1140, 162.44],
        [162, 1133, 67.16],
        [186, 1150, 67.16],
        [156, 1150, 35.93],
        [163, 1158, 32.39],
        [189, 1132, 74.16],
        [119, 1175, 21.85],
        [116, 1199, 18.35],
        [131, 1199, 19.11],
        [185, 1199, 58.28],
        [178, 1187, 63.53],
        [158, 1181, 24.36],
        [164, 1180, 24.17],
        [144, 1200, 21.93],
        [193, 1181, 19.61],
        [119, 1244, 44.57],
        [111, 1268, 50.01],
        [190, 1267, 47.47],
        [124, 1283, 44.64],
        [128, 1304, 39.91],
        [112, 1310, 44.28],
      ]) {
        const h0 = cast(u, v, 185, -1)
        assert.ok(Math.abs(h0 - h) < 0.045, [u, v, h, h0].join())
      }
      for (const [u, U, v, ceiling] of portals) {
        const sign = Math.sign(U - u)
        for (let x = u + sign * 0.42; Math.abs(x - u) < Math.abs(U - u) - 0.45; x += sign * 0.48)
          for (const d of [-1.84, 0, 1.84]) {
            const h = cast(x, v + d, 12.98, 1)
            assert.ok(h >= ceiling - 0.28 && h <= ceiling + 0.01, [x, v + d, h].join())
          }
      }
      for (let u = 103; u < 196; u += 0.53)
        for (const v of [1164.52, 1274.73])
          for (const offset of [-1.66, 0, 1.66]) {
            const h = cast(u, v + offset, 12.88, 1)
            if (v === 1164.52 && u > 173.88 && u < 191.27 && offset < 0)
              assert.ok(h !== undefined && Math.abs(h - 32.39) < 0.005, [u, v, h].join())
            else if (near && v === 1164.52 && u > 173.48 && u < 191.67 && offset < 0)
              assert.ok(h === undefined || Math.abs(h - 32.415) < 0.005, [u, v, h].join())
            else assert.equal(h, undefined)
          }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  )
}
