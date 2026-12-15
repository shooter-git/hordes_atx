import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import {
  fourthRow,
  colorado405,
  colorado415,
  fourthWestPlates,
  isFourthWest,
} from '../src/fourthWestPlan'
import { fourthWestExterior, fourthWestDisplays } from '../src/fourthWest'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const buildings = w.buildings.filter((b) => isFourthWest(b.id))
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return s + (x * Z - z * X) / 2
  }, 0)
}

test('0359 keeps the source perimeter and open parking lot while splitting the five Congress addresses', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [colorado405, fourthRow, colorado415])
  for (const b of buildings) {
    const q = fourthWestPlates(b),
      low = q.filter(([, base]) => base === null)
    for (const [p, base, top] of q) {
      assert.ok(area(p) < 0)
      assert.ok(base === null || base < top)
    }
    assert.ok(Math.abs(area(b.p) - low.reduce((s, [p]) => s + area(p), 0)) < 1e-6)
    for (const vertex of b.p) assert.ok(low.some(([p]) => p.includes(vertex)))
    if (b.id === fourthRow) {
      assert.equal(low.length, 11)
      assert.equal(Math.max(...q.map(([, , top]) => top)), 34.74)
      let exterior = 0
      for (const [p] of low)
        for (const [i, a] of p.entries()) {
          const b = p[(i + 1) % p.length]
          if (
            !low.some(([r]) => {
              const j = r.indexOf(b)
              return j >= 0 && r[(j + 1) % r.length] === a
            })
          )
            exterior += Math.hypot(b[0] - a[0], b[1] - a[1])
        }
      const source = b.p.reduce((s, [x, z], i) => {
        const [X, Z] = b.p[(i + 1) % b.p.length]
        return s + Math.hypot(X - x, Z - z)
      }, 0)
      assert.ok(Math.abs(source - exterior) < 1e-6)
    }
  }
  assert.deepEqual(fourthWestPlates(w.buildings.find((b) => !isFourthWest(b.id))!), [])
})
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
const down = new Vector3(0, -1, 0),
  east = point(1, 0, 0),
  west = point(-1, 0, 0),
  north = point(0, -1, 0)

const rowRoofs = [
  [-63, 912, 28.79],
  [-92, 914, 27.22],
  [-91, 907, 23.8],
  [-62, 924, 32.11],
  [-80, 926, 34.74],
  [-67, 939, 28.23],
  [-63, 936, 33.61],
  [-94, 945, 31.75],
  [-56, 950, 26.84],
  [-72, 949, 26.26],
  [-86, 951, 22.3],
  [-74, 956, 22.28],
  [-83, 956, 20.95],
  [-101, 956, 23.73],
]
const terraceRoofs = [
  [-138, 947, 89.85],
  [-156, 916, 195.22],
  [-126, 938, 201.54],
  [-138, 922, 213.09],
]

for (const near of [false, true])
  for (const b of buildings) {
    const row = b.id === fourthRow,
      office = b.id === colorado405
    test(
      b.id + ' exterior elevation, probes, roofs, access and relief ' + (near ? 'near' : 'far'),
      () => {
        const g = new Batch()
        fourthWestExterior(b, g, city.ground, near, 675 / 65536)
        const limit = row ? (near ? 8200 : 3100) : office ? (near ? 4500 : 1650) : near ? 8100 : 2050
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
        assert.equal(floor, row ? 3 : office ? 25 : 47)
        const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
          ray = new Raycaster()
        const hit = (u: number, v: number, y: number, direction: Vector3) => {
          ray.set(point(u, v, y), direction)
          return ray.intersectObject(mesh)[0]
        }
        for (const [u, v, h] of row
          ? rowRoofs
          : office
            ? [
                [-152, 959, 124.78],
                [-131, 961, 124.78],
              ]
            : terraceRoofs) {
          const y = hit(u, v, 250, down)?.point.y
          assert.ok(Math.abs(y - h) < 0.02, [u, v, h, y].join())
        }
        const v0 = office ? 954.4 : 904,
          v1 = row ? 960.47 : office ? 989.77 : 953.02
        for (let v = v0; v < v1; v += 0.851) {
          const u = row ? -51 : -165
          assert.ok(
            hit(u, v, city.ground(...avenue(u, v)) + 1.67, row ? west : east)?.distance < 7.5,
            'missing wall at ' + v
          )
          assert.equal(hit(-106, v, 250, down), undefined, 'alley blocked at ' + v)
        }
        if (row) {
          for (let u = -102.8; u < -55; u += 2.53) {
            assert.equal(hit(u, 975, 250, down), undefined)
            assert.ok(Math.abs(hit(u, 975, 18.144, north).distance - 14.6) < 0.72)
          }
          assert.ok(Math.abs(hit(-62, 912, 26, down).point.y - 25.17) < 0.02)
          assert.ok(Math.abs(hit(-62, 912, 26, down.clone().negate()).point.y - 28.51) < 0.02)
        }
        if (office) {
          const garage = hit(-170, 977.33, 18.59, east).distance
          assert.ok(garage > 11.1 && garage < 11.47)
          const terrace = hit(-170, 963, 64.8, east).distance
          assert.ok(terrace > 13.85 && terrace < 14.52)
          const bottom = hit(-170, 972.2, 80, east),
            top = hit(-170, 972.2, 121, east)
          assert.ok(top.distance - bottom.distance > 2.38)
          const normals = new Set(
            [963, 972.2, 977.3].map((v) => hit(-170, v, 121, east).face!.normal.x.toFixed(2))
          )
          assert.equal(normals.size, 3)
        }
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    )
  }

test('display pass excludes boarded fronts, covers both lobbies and keeps all panes above adjacent grade', () => {
  for (const b of buildings) {
    const g = new Batch()
    fourthWestDisplays(b, g, city.ground)
    assert.equal(g.idx.length / 6, b.id === fourthRow ? 11 : b.id === colorado405 ? 15 : 18)
    for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] >= -512 && g.uv[i] < -483)
    for (let j = 0; j < g.pos.length; j += 12) {
      const x = (g.pos[j] + g.pos[j + 3]) / 2,
        z = (g.pos[j + 2] + g.pos[j + 5]) / 2
      assert.ok(g.pos[j + 1] >= city.ground(x, z) - 0.08)
      assert.ok(g.pos[j + 7] - g.pos[j + 1] > 1.4)
    }
  }
})
