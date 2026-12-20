import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'
import { westEighthSouth } from '../src/westEighthSouth'
import {
  isWestEighthSouth,
  westEighthSouthPlates,
  westEighthSouthWalk,
  westEighthSouthPosts,
  plans,
  stages,
  stagePoint,
  stageY,
  groundPoint,
  align,
  casa,
  brick,
  bungalow,
  half,
  office,
  annex,
  garage,
  shed,
  studio,
  court,
} from '../src/westEighthSouthPlan'
import { within } from '../src/city'
import { Batch } from '../src/mesh'
import { avenueGrade } from '../src/avenueGrade'
import { city, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isWestEighthSouth(b.id))
const samples: Record<string, number[][]> = {
  [casa]: [
    [-733, 532, 31.5],
    [-740, 537.64, 30.64],
  ],
  [brick]: [
    [-742.4, 517.96, 28.28],
    [-732.4, 511.97, 28.89],
    [-728.5, 519.24, 26.93],
  ],
  [bungalow]: [[-799.14, 527.69, 22.2]],
  [half]: [[-798, 517.39, 22.41]],
  [office]: [
    [-799, 538, 21.69],
    [-779, 532.04, 18.98],
  ],
  [annex]: [[-773.44, 540.86, 23.79]],
  [garage]: [[-781.85, 521.97, 19.32]],
  [shed]: [[-770.14, 531.82, 19.36]],
  [studio]: [
    [-757.53, 512.84, 26.42],
    [-757.43, 518.83, 24.11],
  ],
  [court]: [[-749, 530.87, 23.86]],
}
test('Ten West Eighth structures with eight approaches along the hillside', () => {
  assert.equal(stages.length, 8)
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.deepEqual(westEighthSouthPlates(buildings.find((b) => !isWestEighthSouth(b.id))!), [])
  for (const b of group) {
    const plates = westEighthSouthPlates(b)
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
      westEighthSouth(b, g, grade, near, 43 / 65536, l)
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

      if (id === office || id === annex || id === brick) {
        const [u, v, expected] =
          id === office
            ? [-801.82, 540.32, 18.36]
            : id === annex
              ? [-771.57, 545.7, 18.79]
              : [-736.84, 509.55, 24.37]
        const [x, z] = groundPoint(id, u, v)
        const q = westEighthSouthPlates(b).filter(([p]) => within(x, z, p))
        assert.ok(q.length >= 1 && q.every(([, low]) => low !== null && low >= expected))
        assert.equal(q[0][1], expected)
        assert.ok(expected - grade(x, z) > 2.3)
        assert.ok(Math.abs(hit(x, z, expected - 0.25) - grade(x, z) - 0.048) < 0.047)
        assert.ok(Math.abs(hit(x, z) - Math.max(...q.map(([, , h]) => h))) < 0.2)
      }
      if (id === casa || id === brick) {
        const plates = westEighthSouthPlates(b)
        const check = (u: number, v: number) => {
          const [x, z] = groundPoint(id, u, v)
          const h = Math.max(...plates.filter(([p]) => within(x, z, p)).map(([, , y]) => y))
          assert.ok(Math.abs(h - hit(x, z)) < 0.193, [id, u, v, h, hit(x, z)].join())
        }
        if (id === casa) {
          check(-733.149, 532.2)
          for (let v = 537.2; v < 539.54; v += 0.049) check(-729.43, v)
        } else check(-732.011, 511.84)
      }
      const posts = westEighthSouthPosts(b)
      for (const s of stages.filter((q) => q.id === id)) {
        for (const t of [-1, 0, 1].map((k) => k * (s.w / 2 - 0.472))) {
          for (let i = -1; i < s.n; i++) {
            const d = i === -1 ? -0.565 : (s.d * (i + 0.51)) / s.n
            const [x, z] = stagePoint(s, t, d)
            const y = stageY(s, Math.max(0, i))
            assert.ok(Math.abs(westEighthSouthWalk(x, z, s.y) - y) < 0.001)
            const h = hit(x, z, y + 0.172)
            assert.ok(Math.abs(y - h) < 0.007, [id, i, t, y, h].join())
            assert.ok(
              posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.36),
              [id, i, t].join()
            )
          }
        }
        const [x, z] = stagePoint(s, 0, s.d + 0.09)
        assert.equal(westEighthSouthWalk(x, z, s.y), s.y)
        const toe = stageY(s, s.n - 1) - grade(x, z)
        assert.ok(toe >= 0.062 && toe < 0.286, [id, s.side, toe].join())
      }
      for (const [w, n, e, s] of plans[id].porches) {
        const [x, z] = groundPoint(id, (w + e) / 2, (n + s) / 2)
        assert.equal(westEighthSouthWalk(x, z, grade(x, z)), plans[id].floor)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
