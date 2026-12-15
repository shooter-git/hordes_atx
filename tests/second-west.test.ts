import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import {
  austonian,
  austonianDoor,
  austonianLanding,
  austonianDeckY,
  colorado201,
  secondWestPlates,
  isSecondWest,
} from '../src/secondWestPlan'
import { secondWestExterior, secondWestDisplays } from '../src/secondWest'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const buildings = w.buildings.filter((b) => isSecondWest(b.id))
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - z * X) / 2
  }, 0)
}

test('0392 keeps the alley and parking lot open and gives neighboring ground shells one shared edge', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [austonian, colorado201])
  for (const b of buildings) {
    const q = secondWestPlates(b),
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
    assert.equal(shares, b.id === austonian ? 0 : 2)
    assert.ok(Math.abs(area(b.p) - low.reduce((m, [p]) => m + area(p), 0)) < 1e-6)
    for (const v of b.p) assert.ok(low.some(([p]) => p.includes(v)))
  }
  assert.deepEqual(secondWestPlates(w.buildings.find((b) => !isSecondWest(b.id))!), [])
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
  [-150, 1155, 22.02],
  [-130, 1164, 24.13],
  [-140, 1176, 22.02],
  [-130, 1188, 21.04],
  [-143, 1192, 23.42],
  [-152, 1204, 21.04],
]
const towerRoofs = [
  [-82, 1151, 41.25],
  [-89, 1162, 203.14],
  // The eastern flight samples step down between the two adjacent strips.
  [-76, 1178, 203.14],
  [-75, 1178, 151.76],
  [-80, 1178, 217.86],
  [-86, 1178, 221.22],
]
for (const near of [false, true])
  for (const b of buildings) {
    const row = b.id === colorado201
    test(b.id + ' elevations, clearance, sight lines, and relief ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        lights = new Batch()
      secondWestExterior(b, g, city.ground, near, 675 / 65536, lights)
      const limit = row ? (near ? 4600 : 1000) : near ? 14800 : 4900
      assert.equal(lights.idx.length / 3, row ? 0 : near ? 204 : 60)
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
      assert.equal(floor, row ? 3 : 56)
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

      for (let v = 1150.89; v < 1202; v += 0.853) {
        assert.equal(hit(-108, v, 260, down), undefined)
        const side = hit(row ? -166 : -48, v, 15.219, row ? east : west)?.distance
        assert.ok(side > (row ? 5.58 : 8.61) && side < (row ? 6.39 : 10.39), v + ' ' + side)
      }
      for (let u = row ? -159 : -104.04; u < (row ? -112 : -62); u += 0.816) {
        assert.equal(hit(u, 1131, 244, down), undefined)
        const n = hit(u, 1144, 15.419, south)?.distance
        const s = hit(u, 1214, 15.419, north)?.distance
        assert.ok(n > 4.224 && n < 7.67, u + ' ' + n)
        assert.ok(s > 7.03 && s < 9.37, u + ' ' + s)
      }
      if (row) {
        assert.ok(Math.abs(hit(-146, 1208, 15, new Vector3(0, 1, 0)).point.y - 17.791) < 0.125)
      } else {
        const [x, z] = austonianLanding
        // Full radius at the edge of the game roof and eight intermediate
        // spokes stay on the slab without hitting rails or an upper screen.
        for (const radius of [0, 1.8, 4.02])
          for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6
            ray.set(new Vector3(x + radius * Math.cos(a), 254, z + radius * Math.sin(a)), down)
            const first = ray.intersectObject(mesh)[0]
            assert.ok(Math.abs(first.point.y - austonianDeckY) < 0.003)
          }
        const [X, Z] = austonianDoor
        ray.set(new Vector3(X, 15.4, Z), north)
        const reveal = ray.intersectObject(mesh)[0].distance
        assert.ok(reveal > 2.41 && reveal < 2.77)
        assert.equal(hit(-59, 1205, 15.5, down), undefined)
        assert.ok(Math.abs(hit(-65, 1179, 250, down).point.y - 41.3965) < 0.013)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
  }
test('original shop glazing sits above grade on both streets and uses supported tiles', () => {
  for (const b of buildings) {
    const g = new Batch()
    secondWestDisplays(b, g, city.ground)
    assert.equal(g.idx.length / 6, b.id === austonian ? 24 : 0)
    for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] >= -512 && g.uv[i] < -460)
    for (let j = 0; j < g.pos.length; j += 12) {
      const x = (g.pos[j] + g.pos[j + 3]) / 2,
        z = (g.pos[j + 2] + g.pos[j + 5]) / 2
      assert.ok(g.pos[j + 1] >= city.ground(x, z) - 0.08)
      assert.ok(g.pos[j + 7] - g.pos[j + 1] > 1.4)
    }
  }
})
