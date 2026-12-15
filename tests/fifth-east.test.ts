import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { fifthEastPlates, isFifthEast, loftsId, officesId } from '../src/fifthEastPlan'
import { fifthEastExterior } from '../src/fifthEast'
import { setbacks } from '../src/roofPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const buildings = world.buildings.filter((b) => isFifthEast(b.id))
const offices = buildings.find((b) => b.id === officesId)!

test('The two municipal outlines split into four street bases and retain the four registered tower rings', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), [loftsId, officesId])
  assert.deepEqual(fifthEastPlates(world.buildings.find((b) => b.id === '548940')!), [])
  for (const b of buildings) {
    const parts = fifthEastPlates(b)
    assert.equal(parts.filter(([, y]) => y === null).length, 2)
    for (const [p, base, top] of parts) {
      const twiceArea = p.reduce((s, [x, z], i) => {
        const [X, Z] = p[(i + 1) % p.length]
        return s + x * Z - z * X
      }, 0)
      assert.ok(twiceArea < 0)
      assert.ok(top > (base ?? 0))
    }
  }
  const q = fifthEastPlates(offices)
  for (const { p, top } of setbacks[officesId].slice(1)) {
    assert.ok(q.some(([ring, , h]) => ring === p && h === top))
  }
})

for (const b of buildings)
  for (const near of [true, false]) {
    test(
      b.id + (near ? ' near' : ' distant') + ' roof survey, facade depth and sidewalk headroom',
      () => {
        const g = new Batch()
        // The city batch can already contain window tags from a different probe.
        g.vertex(0, 0, 0, 0, -9199, 187)
        fifthEastExterior(b, g, city.ground, near, 1024 / 65536)
        assert.equal(g.uv[1], 187)
        assert.equal(g.pos.length, g.rgb.length)
        assert.equal(g.pos.length / 3, g.uv.length / 2)
        assert.ok(g.pos.every(Number.isFinite))
        assert.ok(g.idx.every((i) => i > 0 && i < g.pos.length / 3))
        const tris = g.idx.length / 3
        assert.ok(tris < (near ? 8100 : 3500), String(tris))
        let panes = 0
        for (let i = 2; i < g.uv.length; i += 2)
          if (g.uv[i] < -5000) {
            assert.equal(Math.floor(g.uv[i + 1] / 128), 1025)
            panes++
          }
        assert.ok(panes >= 4 * (b === offices ? 170 : 80))
        const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
          ray = new Raycaster()
        function hit(u: number, v: number, y: number, du = 0, dv = 0) {
          const [x, z] = avenue(u, v),
            [dx, dz] = avenue(du, dv)
          ray.set(new Vector3(x, y, z), new Vector3(dx, du || dv ? 0 : -1, dz))
          const point = ray.intersectObject(mesh)[0]
          assert.ok(point, [u, v, y, du, dv].join())
          return point
        }
        const checks =
          b === offices
            ? [
                [-10, 810, 115.95],
                [0, 818, 120.1],
                [-1, 825, 119.22],
                [24, 815, 46.84],
                [-11, 870, 38.78],
                [10, 845, near ? 35.42 : 34.57],
                [10, 848, 34.57],
                [18, 855, 34.57],
                [12, 857, 41.47],
                [28, 871, 41.51],
              ]
            : [
                [40, 877, 49.9],
                [85, 876, 46.82],
                [53, 870, 43.99],
                [77, 870, 42.92],
                [80, 808, 42.51],
                [48, 810, 41.4],
                [48, 830, 40.06],
                [59, 823, 40.21],
                [70, 849, 41.79],
                [50, 796.6, 42.95],
              ]
        for (const [u, v, y] of checks) {
          const actual = hit(u, v, 130).point.y
          assert.ok(Math.abs(actual - y) < 0.058, [u, v, y, actual].join())
        }
        if (b === offices) {
          for (const v of [806, 818, 852, 872]) {
            const y = city.ground(...avenue(-20, v))
            assert.ok(hit(-27, v, y + 1.7, 1, 0).distance > 8)
            assert.ok(hit(-27, v, 23.69, 1, 0).distance < 9.5)
          }
        } else {
          for (const n of [2, 6])
            for (let i = 0; i < n; i++) {
              const t = (i + 0.5) / n
              const front = (y: number) =>
                n === 2
                  ? hit(86.2 - 10.18 * t, 793, y, 0, 1).distance
                  : hit(91, 834.06 - 36.26 * t, y, -1, 0).distance
              assert.ok(front(20) > 3.65)
              for (const y of [26.5, 32.6, 38.7]) {
                const glazing = front(y - 1.3)
                assert.ok(Math.abs(glazing - (n === 2 ? 2.75 : 3.25)) < 0.05)
                assert.ok(front(y + 1.64) - glazing > 1.4)
                assert.ok(front(y + 0.56) - glazing < 0.1)
              }
            }
        }
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    )
  }
