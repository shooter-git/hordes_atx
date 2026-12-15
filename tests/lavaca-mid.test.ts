import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import {
  thirdTower,
  thirdCorner,
  fourthSouth,
  fourthNorth,
  fifthSite,
  fifthTower,
  isLavacaMid,
  lavacaMidPlates,
  cedarGround,
  cedarWalk,
} from '../src/lavacaMidPlan'
import { lavacaMidExterior, lavacaMidDisplays, cedarTerrain, refineCedar } from '../src/lavacaMid'
import type { World, Point } from '../src/world'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const selected = w.buildings.filter((b) => isLavacaMid(b.id))
function area(p: Point[]) {
  return p.reduce((n, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return n + (x * Z - z * X) / 2
  }, 0)
}

const ground = (x: number, z: number) => cedarGround(x, z, city.ground(x, z))
test('0350 and 0369 retain the six City outlines and separately register the stage', () => {
  assert.deepEqual(selected.map((b) => b.id).sort(), [
    thirdTower,
    thirdCorner,
    fifthTower,
    fifthSite,
    fourthSouth,
    fourthNorth,
  ])
  assert.deepEqual(lavacaMidPlates(w.buildings.find((b) => !isLavacaMid(b.id))!), [])
  for (const b of selected) {
    const q = lavacaMidPlates(b),
      low = q.filter(([, h]) => h === null)
    for (const [p, y, Y] of q) {
      assert.ok(area(p) < 0)
      if (y !== null) assert.ok(Y > y)
    }
    if (b.id === fourthNorth) {
      const stage = low.pop()!
      assert.ok(Math.abs(area(stage[0]) + 94.47) < 0.009)
    }
    assert.ok(Math.abs(low.reduce((n, [p]) => n + area(p), 0) - area(b.p)) < 1e-6)
    for (const pt of b.p) assert.ok(low.some(([r]) => r.includes(pt)))
  }
})
const checks: Record<string, number[][]> = {
  [thirdTower]: [
    [-210, 1062, 13.87 + 446 * 0.3048],
    [-221, 1094, 145.52],
  ],
  [thirdCorner]: [
    [-252, 1080, 18.2],
    [-259, 1093, 22.13],
    [-248, 1092, 22.01],
  ],
  [fifthSite]: [],
  [fifthTower]: [
    [-221, 913, 87.31],
    [-238, 933, 48.77],
    [-206, 920, 90.32],
    [-211, 922, 92.79],
  ],
  [fourthSouth]: [
    [-259, 1019, 24.02],
    [-263, 1031, 27.57],
    [-265, 1045, 26.51],
    [-247, 1021, 20.91],
    [-233, 1039, 21.72],
    [-220, 1022, 20.67],
    [-202, 1021, 21.49],
    [-188, 1021, 22.63],
    [-193, 1021, 26.08],
    [-187, 1048, 19.68],
  ],
  [fourthNorth]: [
    [-258, 981, 21.29],
    [-241, 978, 21.87],
    [-233, 983, 21.74],
    [-223, 958, 22.52],
    [-217, 983, 26.22],
    [-201, 977, 27.47],
    [-193, 952, 24.39],
  ],
}
const limits: Record<string, number[]> = {
  [thirdTower]: [1750, 6250, 34],
  [thirdCorner]: [320, 1200, 26],
  [fifthSite]: [240, 1200, 0],
  [fifthTower]: [1190, 3350, 32],
  [fourthSouth]: [1050, 3400, 62],
  [fourthNorth]: [1275, 2950, 60],
}
function point(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
const down = new Vector3(0, -1, 0),
  west = point(-1, 0, 0)
for (const near of [true, false])
  for (const b of selected)
    test(b.id + ' measured roofs, walk clearances and probe rows ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        light = new Batch(),
        d = new Batch()
      lavacaMidExterior(b, g, ground, near, 673 / 65536, light)
      lavacaMidDisplays(b, d, ground)
      assert.ok(g.idx.length / 3 <= limits[b.id][+near], 'triangles ' + g.idx.length / 3)
      assert.equal(d.idx.length / 3, limits[b.id][2])
      for (let i = 0; i < d.uv.length; i += 2) assert.ok(d.uv[i] >= -512 && d.uv[i] < -486)
      assert.ok(light.idx.length / 3 <= (near ? 125 : 0))
      assert.ok(
        g.pos.every((x) => Number.isFinite(x) && Math.abs(x) < 1200) && g.uv.every(Number.isFinite)
      )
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
      assert.equal(count === 0, b.id === fifthSite)
      const m = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      function hit(u: number, v: number, y = 190, dir = down) {
        ray.set(point(u, v, y), dir)
        return ray.intersectObject(m)[0]
      }
      for (const [u, v, h] of checks[b.id]) {
        const y = hit(u, v)?.point.y
        assert.ok(Math.abs(h - y) < 0.002, [u, v, h, y].join())
      }

      if (b.id === fourthNorth) {
        for (let v = 965.39; v < 988.37; v += 0.201)
          for (const u of [-225.7, -223.4, -220.2]) {
            const [x, z] = avenue(u, v)
            const expected = cedarWalk(x, z, ground(x, z) + 0.085),
              y = hit(u, v, expected + 2.4)?.point.y
            assert.ok(Math.abs(expected - y) < 0.098, [u, v, expected, y].join())
          }
        for (const v of [969, 972, 981.01]) assert.ok(Math.abs(hit(-223, v, 17).point.y - 14.165) < 0.001)
      } else if (b.id === fifthSite) assert.ok(g.pos.every((p, i) => i % 3 !== 1 || p <= 20.161))
      else if (b.id === thirdTower) {
        assert.ok(Math.abs(hit(-181.2, 1067.37, 15.471, west).distance - 2.5) < 0.18)
        assert.ok(Math.abs(Math.max(...g.pos.filter((_, i) => i % 3 === 1)) - 13.87 - 135.94) < 0.001)
      }
      if (b.id === thirdTower || b.id === thirdCorner || b.id === fourthSouth)
        for (let u = -267; u < -185; u += 2.36) assert.equal(hit(u, 1054.61), undefined)
      m.geometry.dispose()
      m.material.dispose()
    })
test('both terrain grids stay beneath the sunken floor and both short flights', () => {
  const g = new PlaneGeometry(50, 80, 5, 8).rotateX(-Math.PI / 2).translate(-505, 16.6, 860)
  const coarse = cedarTerrain(g, Array.from(g.index!.array), ground)
  assert.ok(refineCedar(-510, 860))
  assert.ok(!refineCedar(-390, 880))
  assert.equal(cedarGround(0, 0, 42), 42)
  for (const indices of [g.index!, coarse]) {
    g.setIndex(indices)
    const mesh = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    for (let v = 965.57; v < 988.22; v += 0.314)
      for (const u of [-225.93, -222.23, -220]) {
        const [x, z] = avenue(u, v)
        ray.set(point(u, v, 22), down)
        const y = ray.intersectObject(mesh)[0]?.point.y
        const target = cedarWalk(x, z, ground(x, z) + 0.085)
        assert.ok(y < target - 0.035, [u, v, y, target].join())
      }
    mesh.material.dispose()
  }
  g.dispose()
})
