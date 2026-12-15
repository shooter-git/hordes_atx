import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { koppelRow, colorado303, thirdWestPlates, isThirdWest } from '../src/thirdWestPlan'
import { thirdWestExterior, thirdWestDisplays } from '../src/thirdWest'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const buildings = w.buildings.filter((b) => isThirdWest(b.id))
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - z * X) / 2
  }, 0)
}

test('0377 keeps the alley and parking lot open and gives neighboring ground shells one shared edge', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [colorado303, koppelRow])
  for (const b of buildings) {
    const q = thirdWestPlates(b),
      low = q.filter(([, base]) => base === null)
    for (const [p, base, top] of q) {
      assert.ok(area(p) < 0)
      assert.ok(base === null || base < top)
    }
    let shares = 0
    for (const [p] of low)
      for (const [i, a] of p.entries()) {
        const b = p[(i + 1) % p.length]
        if (
          low.some(([r]) => {
            const j = r.indexOf(b)
            return j >= 0 && r[(j + 1) % r.length] === a
          })
        )
          shares++
      }
    assert.equal(shares, b.id === koppelRow ? 20 : 2)
    if (b.id === koppelRow) for (const v of b.p.slice(2, 11)) assert.ok(low.some(([p]) => p.includes(v)))
  }
  assert.deepEqual(thirdWestPlates(w.buildings.find((b) => !isThirdWest(b.id))!), [])
})
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
const down = new Vector3(0, -1, 0),
  east = point(1, 0, 0),
  west = point(-1, 0, 0),
  north = point(0, -1, 0),
  south = point(0, 1, 0)
const rowRoofs = [
  [-74, 1021, 26.17],
  [-56.26, 1015.56, 32.54],
  [-62, 1037, 25.86],
  [-92, 1032, 25.4],
  [-67, 1044, 23.97],
  [-63, 1050, 23.9],
  [-60, 1059, 24],
  [-71, 1065, 23.96],
  [-81, 1057, 18.68],
]
const towerRoofs = [
  [-155, 1017, 23.48],
  [-121, 1029, 27.77],
  [-155, 1037, 25.38],
  [-157, 1065, 61.21],
  [-120, 1059, 123.48],
  [-158, 1088, 123.48],
  [-140, 1054, 134.72],
  [-135, 1063, 129.7],
  [-153, 1071, 134.72],
  [-149, 1087, 123.48],
]
for (const near of [false, true])
  for (const b of buildings) {
    const row = b.id === koppelRow
    test(b.id + ' elevations, clearance, sight lines, and relief ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        lights = new Batch()
      thirdWestExterior(b, g, city.ground, near, 675 / 65536, lights)
      const limit = row ? (near ? 8700 : 2650) : near ? 11000 : 3300
      assert.equal(lights.idx.length / 3, near && !row ? 24 : 0)
      assert.ok(g.idx.length / 3 < limit, 'triangles ' + g.idx.length / 3)
      assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.pos.length * 2, g.uv.length * 3)
      const vertex = (i: number) => new Vector3().fromArray(g.pos, 3 * g.idx[i])
      for (let i = 0; i < g.idx.length; i += 3) {
        const a = vertex(i),
          ab = vertex(i + 1).sub(a),
          ac = vertex(i + 2).sub(a)
        assert.ok(ab.cross(ac).lengthSq() > 1e-9, 'collapsed triangle ' + i / 3)
      }
      let floor = -1
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          const y = g.uv[i + 1]
          assert.equal(Math.floor(y / 128), 676)
          floor = Math.max(floor, y % 128)
        }
      assert.equal(floor, row ? 2 : 32)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      const hit = (u: number, v: number, y: number, direction: Vector3) => {
        ray.set(point(u, v, y), direction)
        return ray.intersectObject(mesh)[0]
      }

      for (const [u, v, h] of row ? rowRoofs : towerRoofs) {
        const y = hit(u, v, 250, down)?.point.y
        assert.ok(Math.abs(y - h) < 0.02, [u, v, h, y].join())
      }
      for (let v = 1016.5; v < (row ? 1069.2 : 1090); v += 0.73) {
        const u = row ? -50 : -167,
          d = hit(u, v, city.ground(...avenue(u, v)) + 1.67, row ? west : east)?.distance
        assert.ok(d > (row ? 4.38 : 7.36) && d < (row ? 6.4 : 11), [u, v, d].join())
        assert.equal(hit(-108, v, 250, down), undefined, 'alley ' + v)
      }
      for (let u = row ? -103 : -158; u < (row ? -57.5 : -112.1); u += 0.727) {
        const d = hit(u, 1006, 17.62, south)?.distance
        assert.ok(d > 6.61 && d < 8.44, [u, d].join())
      }
      if (row) {
        for (const u of [-101, -92, -81, -61]) assert.equal(hit(u, 1074, 250, down), undefined)
        assert.equal(hit(-97, 1046, 250, down), undefined)
        const band = [-67, -76, -91].map((u) => hit(u, 1008, 17, south).distance)
        assert.ok(Math.min(...band) > 5.41)
      } else {
        for (const u of [-149, -136, -119]) {
          assert.ok(hit(u, 1101, 15.57, north).distance > 4.37)
          assert.ok(Math.abs(hit(u, 1098, 18, new Vector3(0, 1, 0)).point.y - 21.42) < 0.021)
        }
        assert.ok(hit(-161, 1043.86, 16.48, east).distance > 3.01)
        assert.ok(hit(-161, 1049.65, 16.48, east).distance > 3.01)
        const arc = [1046, 1054, 1066, 1077].map((v) => hit(-167, v, 108, east).distance)
        for (let i = 1; i < arc.length; i++) assert.ok(arc[i] < arc[i - 1])
        assert.ok(hit(-167, 1086, 105, east).distance < 7.05)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
  }
test('original shop glazing sits above grade on both streets and uses supported tiles', () => {
  for (const b of buildings) {
    const g = new Batch()
    thirdWestDisplays(b, g, city.ground)
    assert.equal(g.idx.length / 6, b.id === koppelRow ? 20 : 59)
    for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] >= -512 && g.uv[i] < -460)
    for (let j = 0; j < g.pos.length; j += 12) {
      const x = (g.pos[j] + g.pos[j + 3]) / 2,
        z = (g.pos[j + 2] + g.pos[j + 5]) / 2
      assert.ok(g.pos[j + 1] >= city.ground(x, z) - 0.08)
      assert.ok(g.pos[j + 7] - g.pos[j + 1] > 1.4)
    }
  }
})
