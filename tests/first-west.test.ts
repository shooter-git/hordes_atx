import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { ashton, congress100, isFirstWest, firstWestPlates, rampPortal } from '../src/firstWestPlan'
import { firstWestExterior, firstWestDisplays } from '../src/firstWest'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const selected = w.buildings.filter((b) => isFirstWest(b.id))
function area(p: Point[]) {
  return p.reduce((n, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return n + (x * Z - z * X) / 2
  }, 0)
}

test('0407 keeps the stepped public plaza, inset Colorado walls and both alleys clear', () => {
  assert.deepEqual(selected.map((b) => b.id).sort(), [congress100, ashton])
  assert.deepEqual(firstWestPlates(w.buildings.find((b) => !isFirstWest(b.id))!), [])
  for (const b of selected) {
    const plates = firstWestPlates(b)
    for (const [p, y, Y] of plates) {
      assert.ok(area(p) < 0)
      if (y !== null) assert.ok(Y > y)
    }
    const low = plates.filter(([, y]) => y === null)
    assert.equal(low.length, 4)
    let shared = 0
    for (const [p] of low) {
      for (const [i, a] of p.entries()) {
        const b = p[(i + 1) % p.length]
        if (
          low.some(([r]) => {
            const j = r.indexOf(b)
            return j >= 0 && r[(j + 1) % r.length] === a
          })
        )
          shared++
      }
    }
    assert.equal(shared, 6)
    const diff = low.reduce((s, [p]) => s + area(p), 0) - area(b.p)
    if (b.id === congress100) {
      assert.ok(Math.abs(diff) < 1e-6)
      for (const pt of b.p) assert.ok(low.some(([r]) => r.includes(pt)))
    } else assert.ok(diff > 154 && diff < 156)
  }
})
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
const down = new Vector3(0, -1, 0),
  north = point(0, -1, 0),
  west = point(-1, 0, 0),
  east = point(1, 0, 0)
const office = [
  [-65, 1241, 26.75],
  [-66, 1234, 22.96],
  [-80, 1231, 18.31],
  [-83, 1311, 18.25],
  [-104.35, 1265, 77.23],
  [-101, 1265, 88.65],
  [-98, 1265, 99.97],
  [-90, 1265, 111.64],
  [-82, 1265, 99.97],
  [-79, 1265, 88.65],
  [-76, 1265, 77.23],
  [-97, 1304, 99.97],
  [-101, 1304, 26.75],
]
const home = [
  [-141, 1312, 24.38],
  [-141, 1307, 27.38],
  [-141, 1296, 30.41],
  [-141, 1289, 34.62],
  [-141, 1234, 136],
  [-149, 1244, 139.5],
  [-128, 1243, 135.55],
  [-129, 1253, 132.42],
]
for (const near of [false, true])
  for (const b of selected) {
    const plaza = b.id === congress100
    test(b.id + ' measured roofs, setbacks and passages ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        light = new Batch()
      firstWestExterior(b, g, city.ground, near, 673 / 65536, light)
      assert.ok(
        g.idx.length / 3 < (plaza ? (near ? 6800 : 2750) : near ? 11900 : 3750),
        'triangles ' + g.idx.length / 3
      )
      assert.ok(light.idx.length / 3 <= 92)
      assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      const vertex = (i: number) => new Vector3().fromArray(g.pos, g.idx[i] * 3)
      for (let i = 0; i < g.idx.length; i += 3) {
        const a = vertex(i),
          b = vertex(i + 1).sub(a),
          c = vertex(i + 2).sub(a)
        assert.ok(b.cross(c).lengthSq() > 1e-9, 'collapsed triangle ' + i / 3)
      }
      let floors = 0
      for (let j = 0; j < g.uv.length; j += 2)
        if (g.uv[j] < -5000) {
          assert.equal(Math.floor(g.uv[j + 1] / 128), 674)
          floors = Math.max(floors, g.uv[j + 1] % 128)
        }
      assert.equal(floors, plaza ? 22 : 36)
      const m = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      function hit(x: number, z: number, y: number, d: Vector3) {
        ray.set(point(x, z, y), d)
        return ray.intersectObject(m)[0]
      }
      for (const [x, z, h] of plaza ? office : home) {
        const y = hit(x, z, 210, down)?.point.y
        assert.ok(Math.abs(h - y) < 0.018, [x, z, h, y].join())
      }
      for (let v = 1229; v < 1319; v += 0.837) {
        assert.equal(hit(-108.15, v, 230, down), undefined)
        assert.equal(hit(-54.3, v, 230, down), undefined)
      }
      if (plaza) {
        for (const [v, d] of [
          [1242, 2.94],
          [1248, 7.55],
          [1253, 12.46],
          [1257, 17.16],
          [1264, 21.24],
          [1272.71, 20.43],
          [1289, 17.39],
          [1293, 12.71],
          [1297, 8.19],
          [1304, 3.74],
        ]) {
          const x = hit(-54, v, 15.414, west).distance
          assert.ok(Math.abs(x - d) < 0.35, [v, x, d].join())
        }
      } else {
        for (const [v, y] of [
          [1309, 12.4],
          [1302, 12.2],
          [1297, 11.9],
          [1292, 11.3],
          [1286, 10.7],
          [1282.5, 10.3],
        ]) {
          for (const u of [-121, -118, -113]) {
            assert.equal(hit(u, v, 24, down), undefined)
            const d = hit(u, v, y + 1.6, north)?.distance
            assert.ok(
              Math.abs(d - (v - rampPortal.v - (y + 1.6 > rampPortal.soffit ? 0.23 : 0))) < 0.001,
              [u, v, y, d].join()
            )
          }
        }
        const top = hit(-117, 1282.17, 20, down)?.point.y
        assert.ok(Math.abs(top - rampPortal.top) < 0.001)
        const x = hit(-167, 1263.4, 14.7, east).distance
        assert.ok(Math.abs(x - 8.7) < 0.07)
        assert.ok(Math.abs(hit(-167, 1263.4, 16.66, east).distance - 6.76) < 0.07)
        for (let v = 1235; v <= 1291; v += 0.657) assert.equal(hit(-163, v, 23, down), undefined)
      }
      m.geometry.dispose()
      m.material.dispose()
    })
  }
test('lobby glass uses shared interior draw', () => {
  for (const b of selected) {
    const g = new Batch()
    firstWestDisplays(b, g, city.ground)
    assert.equal(g.idx.length, b.id === ashton ? 6 : 12)
    for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] >= -512 && g.uv[i] < -460)
  }
})
