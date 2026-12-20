import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'
import { westNinthSouth } from '../src/westNinthSouth'
import {
  isWestNinthSouth,
  westNinthSouthPlates,
  westNinthSouthWalk,
  westNinthSouthPosts,
  plans,
  stages,
  stagePoint,
  stageY,
  groundPoint,
  align,
  tudor,
  garden,
  green,
  craftsman,
  miller,
  store,
} from '../src/westNinthSouthPlan'
import { within } from '../src/city'
import { Batch } from '../src/mesh'
import { avenueGrade } from '../src/avenueGrade'
import { city, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isWestNinthSouth(b.id))
const samples: Record<string, number[][]> = {
  [tudor]: [
    [-805.22, 404.14, 28.66],
    [-794.92, 411.7, 30.06],
  ],
  [garden]: [
    [-796.01, 422.83, 29.57],
    [-792.44, 434.1, 24.12],
    [-792.49, 435.47, 25.22],
  ],
  [green]: [
    [-777.33, 425.84, 31.08],
    [-779.33, 426.1, 31.36],
  ],
  [craftsman]: [
    [-741.1, 408.2, 30.66],
    [-736.11, 405.72, 31.66],
  ],
  [miller]: [
    [-731.07, 429.92, 31.98],
    [-725.7, 425.86, 29.99],
    [-732.94, 431.57, 32.4],
  ],
  [store]: [[-743.1, 422.8, 27.61]],
}
test('Six West Ninth houses and auxiliary structures with independent bearings and six approaches', () => {
  assert.equal(stages.length, 6)
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.deepEqual(westNinthSouthPlates(buildings.find((b) => !isWestNinthSouth(b.id))!), [])
  for (const b of group) {
    const plates = westNinthSouthPlates(b)
    assert.ok(plates.length > 2)
    for (const [p, h, H] of plates) {
      const area = p.reduce(
        (s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2,
        0
      )
      assert.ok(area < -0.004 && H > (h ?? 17), [b.id, area, h, H].join())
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
      westNinthSouth(b, g, grade, near, 43 / 65536, l)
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
      assert.ok(panes > 8)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const hit = (x: number, z: number, y = 60) =>
        new Raycaster(new Vector3(x, y, z), down).intersectObject(mesh)[0]?.point.y
      for (const [u, v, y] of samples[id]) {
        const h = hit(...groundPoint(id, u, v))
        assert.ok(Math.abs(y - h) < 0.052, [id, u, v, y, h].join())
      }
      for (const [[w, n, e, s], , h] of plans[id].stacks) {
        const plates = westNinthSouthPlates(b)
        for (const u of [w - 0.04, e + 0.04])
          for (const v of [n - 0.04, s + 0.04]) {
            const [x, z] = groundPoint(id, u, v)
            const top = Math.max(...plates.filter(([p]) => within(x, z, p)).map(([, , y]) => y))
            assert.ok(Math.abs(hit(x, z) - h) < 0.005 && Math.abs(top - h) < 0.005)
            assert.ok(!plates.some(([p, y, Y]) => within(x, z, p) && (y ?? 0) < h - 0.16 && Y >= h - 0.16))
          }
      }
      if (id === garden) {
        const q = westNinthSouthPlates(b)
        for (const u of [-796.16, -796.01, -795.91]) {
          const [x, z] = groundPoint(garden, u, 428.87)
          const y = hit(x, z)
          const top = Math.max(...q.filter(([p]) => within(x, z, p)).map(([, , h]) => h))
          assert.ok(Math.abs(y - top) < 0.28, [u, y, top].join())
        }
      }
      const posts = westNinthSouthPosts(b)
      for (const s of stages.filter((q) => q.id === id)) {
        for (const t of [-1, 0, 1].map((k) => k * (s.w / 2 - 0.472))) {
          for (let i = -1; i < s.n; i++) {
            const d = i === -1 ? -0.565 : (s.d * (i + 0.51)) / s.n
            const [x, z] = stagePoint(s, t, d)
            const y = stageY(s, Math.max(0, i))
            assert.ok(Math.abs(westNinthSouthWalk(x, z, s.y) - y) < 0.001)
            const h = hit(x, z, y + 0.172)
            assert.ok(Math.abs(y - h) < 0.007, [id, i, t, y, h].join())
            assert.ok(
              posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.36),
              [id, i, t].join()
            )
          }
        }
        const [x, z] = stagePoint(s, 0, s.d + 0.09)
        assert.equal(westNinthSouthWalk(x, z, s.y), s.y)
        const toe = stageY(s, s.n - 1) - grade(x, z)
        assert.ok(toe >= 0.062 && toe < 0.286, [id, s.side, toe].join())
      }
      for (const [w, n, e, s] of plans[id].porches) {
        const [x, z] = groundPoint(id, (w + e) / 2, (n + s) / 2)
        assert.equal(westNinthSouthWalk(x, z, 18), plans[id].floor)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
