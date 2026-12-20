import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'
import { westSeventhHillSouth } from '../src/westSeventhHillSouth'
import {
  isWestSeventhHillSouth,
  westSeventhHillSouthPlates,
  westSeventhHillSouthWalk,
  westSeventhHillSouthPosts,
  plans,
  stages,
  stagePoint,
  stageY,
  groundPoint,
  align,
  prairie,
  macken,
  craft,
  mcneal,
} from '../src/westSeventhHillSouthPlan'
import { within } from '../src/city'
import { Batch } from '../src/mesh'
import { avenueGrade } from '../src/avenueGrade'
import { city, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isWestSeventhHillSouth(b.id))
const samples: Record<string, number[][]> = {
  [prairie]: [
    [-742, 646.24, 26.78],
    [-739.66, 649.55, 26.77],
  ],
  [macken]: [
    [-740.11, 625, 29.51],
    [-747, 624.1, 29.27],
    [-733.34, 620.68, 29.42],
    [-735.32, 628.201, 26.731],
  ],
  [craft]: [
    [-745, 608.02, 25.53],
    [-737.09, 611.64, 25.83],
  ],
  [mcneal]: [
    [-743, 594.22, 23.65],
    [-759, 595.19, 20.31],
  ],
}
test('Rio Grande 700–706 and six exterior stairways', () => {
  assert.equal(stages.length, 6)
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.deepEqual(westSeventhHillSouthPlates(buildings.find((b) => !isWestSeventhHillSouth(b.id))!), [])
  for (const b of group) {
    const plates = westSeventhHillSouthPlates(b)
    assert.ok(plates.length >= 2)
    for (const [p, h, H] of plates) {
      const area = p.reduce(
        (s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2,
        0
      )
      assert.ok(area < -0.004 && H > (h ?? 11), [b.id, area, h, H].join())
    }
    for (const [u, v] of samples[b.id]) {
      const [x, z] = align(b.id, ...align(b.id, u, v), true)
      assert.ok(Math.hypot(x - u, z - v) < 1e-9)
    }
  }
})
for (const b of group)
  for (const near of [false, true])
    test('South ' + b.id + ' ' + (near ? 'near' : 'far') + ' mesh, roofs and pedestrian contact', () => {
      const g = new Batch(),
        l = new Batch(),
        id = b.id
      const grade = (x: number, z: number) => avenueGrade(x, z, city.ground(x, z))
      westSeventhHillSouth(b, g, grade, near, 43 / 65536, l)
      assert.ok(g.idx.length / 3 < (near ? 22000 : 3900), String(g.idx.length / 3))
      for (const m of [g, l]) {
        assert.equal(m.pos.length, m.rgb.length)
        assert.equal(m.uv.length * 3, m.pos.length * 2)
        assert.ok(
          m.pos.every(Number.isFinite) && m.rgb.every(Number.isFinite) && m.uv.every(Number.isFinite)
        )
        const vertex = (j: number) => new Vector3().fromArray(m.pos, m.idx[j] * 3)
        for (let j = 0; j < m.idx.length; j += 3) {
          const p = vertex(j)
          assert.ok(
            vertex(j + 1)
              .sub(p)
              .cross(vertex(j + 2).sub(p))
              .lengthSq() > 1e-14,
            'degenerate ' + j
          )
        }
      }
      let panes = 0
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          panes++
          const j = (i / 2) * 3
          assert.ok(
            g.pos[j + 1] > grade(g.pos[j], g.pos[j + 2]) + 0.03,
            'buried pane ' + id + ' ' + g.pos.slice(j, j + 3)
          )
          assert.equal(Math.floor(g.uv[i + 1] / 128), 44)
        }
      assert.ok(panes >= 8)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const hit = (x: number, z: number, y = 60) =>
        new Raycaster(new Vector3(x, y, z), down).intersectObject(mesh)[0]?.point.y
      for (const [u, v, y] of samples[id]) {
        const h = hit(...groundPoint(id, u, v))
        assert.ok(Math.abs(y - h) < 0.052, [id, u, v, y, h].join())
      }

      // Check gallery entrances from the eave through to the closed door.
      const plates = westSeventhHillSouthPlates(b)
      for (const q of stages.filter((s) => s.id === id)) {
        for (const d of [0.11, 0.49, 0.88]) {
          const [x, z] = stagePoint(q, 0, -d)
          const overhead = plates.filter(([p]) => within(x, z, p))
          assert.ok(overhead.every(([, low]) => low !== null && low - plans[id].floor > 2.17))
          assert.ok(Math.abs(hit(x, z, plans[id].floor + 2.16) - plans[id].floor) < 0.005)
        }
      }
      if (id === mcneal) {
        // The lower roof remains visible immediately past the narrow
        // vertical end of the fascia on the upper rear shed.
        for (const u of [-754.698, -754.60438, -754.517, -754.509]) {
          for (const v of [591.937, 591.95905, 591.999, 592.013]) {
            const [x, z] = groundPoint(id, u, v)
            const y = Math.max(...plates.filter(([p]) => within(x, z, p)).map(([, , h]) => h))
            assert.equal(y > 22, v < 592.0075)
            assert.ok(Math.abs(hit(x, z) - y) < 0.16, [id, u, v, y, hit(x, z)].join())
          }
        }
      }
      // The front door and both recessed lower windows at 700 share a
      // wall plane behind the upper strip of lights. Preserve its recess.
      if (id === prairie)
        for (const v of [644.85, 646.352, 647.453]) {
          const [x, z] = groundPoint(id, -732.09, v),
            [X, Z] = groundPoint(id, -734.09, v)
          const direction = new Vector3(X - x, 0, Z - z).normalize()
          const ray = new Raycaster(new Vector3(x, 19.858, z), direction)
          const first = ray.intersectObject(mesh)[0]
          assert.ok(first.distance > 1.81 && first.distance < 1.99, String(first.distance))
        }
      if (id === macken) {
        for (const [u, v] of [
          [-736.014, 626.077],
          [-740.522, 633.462],
          [-740.22, 632.71],
          [-733.13, 620.68],
        ]) {
          const [x, z] = groundPoint(id, u, v)
          const y = Math.max(...plates.filter(([p]) => within(x, z, p)).map(([, , h]) => h))
          assert.ok(Math.abs(hit(x, z) - y) < 0.294, [id, u, v, y, hit(x, z)].join())
        }
      }
      const posts = westSeventhHillSouthPosts(b)
      for (const s of stages.filter((q) => q.id === id)) {
        for (const t of [-1, 0, 1].map((k) => k * (s.w / 2 - 0.472))) {
          for (let i = -1; i < s.n; i++) {
            const d = i === -1 ? -0.565 : (s.d * (i + 0.51)) / s.n
            const [x, z] = stagePoint(s, t, d)
            const y = stageY(s, Math.max(0, i))
            assert.ok(Math.abs(westSeventhHillSouthWalk(x, z, s.y) - y) < 0.001)
            const h = hit(x, z, y + 0.172)
            assert.ok(Math.abs(y - h) < 0.007, [id, i, t, y, h].join())
            assert.ok(
              posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.36),
              [id, i, t].join()
            )
          }
        }
        const [x, z] = stagePoint(s, 0, s.d + 0.09)
        assert.equal(westSeventhHillSouthWalk(x, z, s.y), s.y)
        const toe = stageY(s, s.n - 1) - grade(x, z)
        assert.ok(toe >= 0.062 && toe < 0.286, [id, s.side, toe].join())
      }
      for (const [w, n, e, s] of plans[id].porches) {
        const [x, z] = groundPoint(id, (w + e) / 2, (n + s) / 2)
        assert.equal(westSeventhHillSouthWalk(x, z, grade(x, z)), plans[id].floor)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
