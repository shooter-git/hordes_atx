import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import {
  lavacaApartments,
  lavacaOffices,
  lavacaEnclosure,
  lavacaEastPlates,
  isLavacaEast,
  lavacaCanopy,
  lavacaFixtures,
} from '../src/lavacaEastPlan'
import { lavacaEastExterior, lavacaEastDisplays } from '../src/lavacaEast'
import type { World, Point } from '../src/world'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const selected = w.buildings.filter((b) => isLavacaEast(b.id))
function area(p: Point[]) {
  return p.reduce((n, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return n + (x * Z - z * X) / 2
  }, 0)
}
test('0386 and 0402 retain the municipal ground rings, including the entrance court', () => {
  assert.deepEqual(selected.map((b) => b.id).sort(), [lavacaApartments, lavacaEnclosure, lavacaOffices])
  assert.deepEqual(lavacaEastPlates(w.buildings.find((b) => !isLavacaEast(b.id))!), [])
  for (const b of selected) {
    const q = lavacaEastPlates(b),
      low = q.filter(([, h]) => h === null)
    const office = b.id === lavacaOffices
    assert.equal(low.length, office ? 2 : 1)
    for (const [p, y, Y] of q) {
      assert.ok(area(p) < 0)
      if (y !== null) assert.ok(Y > y)
    }
    assert.ok(Math.abs(low.reduce((n, [p]) => n + area(p), 0) - area(b.p)) < 1e-6)
    for (const pt of b.p) assert.ok(low.some(([r]) => r.includes(pt)))
    if (office) {
      assert.equal(q[0][0][2], q[1][0][1])
      assert.equal(q[0][0][3], q[1][0][0])
    }
    const beds = lavacaFixtures(b.id)
    assert.equal(beds.length, office ? 4 : 0)
    for (const [i, bed] of beds.entries()) {
      const [x, z, h, r, kind] = lavacaCanopy[i]
      assert.ok(Math.abs((bed.p[0][0] + bed.p[2][0]) / 2 - x) < 0.001)
      assert.ok(Math.abs((bed.p[0][1] + bed.p[2][1]) / 2 - z) < 0.001)
      assert.ok(area(bed.p) < -8 && r > 4 && h > 13 && kind === 0)
      assert.equal(bed.h, 0.48)
    }
  }
})

const checks: Record<string, number[][]> = {
  [lavacaApartments]: [
    [-227, 1164, 19.241],
    [-250, 1138, 44.95],
    [-201, 1188, 44.68],
    [-190, 1202, 19.01],
    [-224, 1140, 38.7],
    [-225, 1189, 38.7],
  ],
  [lavacaOffices]: [
    [-236, 1239, 35.22],
    [-245, 1250, 37.89],
    [-215, 1256, 36.53],
    [-217, 1271, 42.38],
    [-225, 1291, 37.91],
    [-239, 1306, 33.31],
    [-227, 1297, 33.31],
  ],
  [lavacaEnclosure]: [[-273, 1199.32, 13.68]],
}
const limits: Record<string, number[]> = {
  [lavacaApartments]: [3900, 15900, 76],
  [lavacaOffices]: [1700, 6600, 22],
  [lavacaEnclosure]: [12, 30, 0],
}
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
const down = new Vector3(0, -1, 0),
  east = point(1, 0, 0),
  west = point(-1, 0, 0)
for (const near of [true, false])
  for (const b of selected)
    test(b.id + ' measured roofs, walk clearances and probe rows ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        light = new Batch(),
        d = new Batch()
      lavacaEastExterior(b, g, city.ground, near, 673 / 65536, light)
      lavacaEastDisplays(b, d, city.ground)
      assert.ok(g.idx.length / 3 <= limits[b.id][+near], 'triangles ' + g.idx.length / 3)
      assert.equal(d.idx.length / 3, limits[b.id][2])
      for (let i = 0; i < d.uv.length; i += 2) assert.ok(d.uv[i] >= -512 && d.uv[i] < -486)
      assert.ok(light.idx.length / 3 <= (near ? 78 : 0))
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
      let count = 0
      for (let j = 0; j < g.uv.length; j += 2)
        if (g.uv[j] < -5000) {
          assert.equal(Math.floor(g.uv[j + 1] / 128), 674)
          count++
        }
      assert.equal(count === 0, b.id === lavacaEnclosure)
      const m = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      function hit(u: number, v: number, y = 90, dir = down) {
        ray.set(point(u, v, y), dir)
        return ray.intersectObject(m)[0]
      }
      for (const [u, v, h] of checks[b.id]) {
        const y = hit(u, v)?.point.y
        assert.ok(Math.abs(h - y) < 0.002, [u, v, h, y].join())
      }
      if (b.id === lavacaOffices) {
        for (let v = 1296; v < 1313.683; v += 0.743)
          for (const u of [-229, -227, -225]) {
            const g = city.ground(...avenue(u, v))
            const y = hit(u, v, g + 2.84)?.point.y
            assert.ok(Math.abs(g + 0.065 - y) < 0.081, [u, v, g, y].join())
          }
        assert.ok(Math.abs(hit(-227, 1297, 21).point.y - 15.64) < 0.001)
        for (const u of [-233, -227, -221]) assert.equal(hit(u, 1316), undefined)
        for (const v of [1253, 1260.2]) assert.ok(hit(-182.75, v, 14.3, west).distance > 2.49)
        assert.ok(hit(-272, 1253, 13.1, east).distance > 3.06)
      } else if (b.id === lavacaApartments) {
        for (const v of [1155.75, 1170.83]) assert.ok(hit(-273.41, v, 14.6, east).distance > 3)
      }
      m.geometry.dispose()
      m.material.dispose()
    })
