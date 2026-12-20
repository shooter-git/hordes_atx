import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import type { World } from '../src/world'
import { ninthSouth } from '../src/ninthSouth'
import {
  isNinthSouth,
  ninthSouthPlates,
  ninthSouthWalk,
  ninthSouthPosts,
  plans,
  stages,
  stagePoint,
  stageY,
  groundPoint,
  align,
  moore,
  boardman,
  bungalow,
  flat,
  duplex,
} from '../src/ninthSouthPlan'
import { Batch } from '../src/mesh'
import { avenueGrade } from '../src/avenueGrade'
import { city, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isNinthSouth(b.id))
const samples: Record<string, number[][]> = {
  [moore]: [
    [-687.43, 433.55, 33.16],
    [-680.85, 428.3, 31.55],
    [-693.95, 434.63, 29.218],
  ],
  [boardman]: [
    [-645.23, 423.36, 27.28],
    [-641.74, 431.23, 31.56],
    [-640.2, 430.8, 33.05],
  ],
  [bungalow]: [
    [-626.1, 427.83, 28.02],
    [-622.52, 435.08, 26.82],
  ],
  [flat]: [[-616.35, 403.82, 27.09]],
  [duplex]: [
    [-665, 432.59, 27.61],
    [-662.73, 425.86, 30.47],
    [-659.28, 436.84, 26.63],
  ],
}
test('Five independently rotated Ninth Street plans, six surveyed approaches', () => {
  assert.equal(stages.length, 6)
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.deepEqual(ninthSouthPlates(buildings.find((b) => !isNinthSouth(b.id))!), [])
  for (const b of group) {
    const plates = ninthSouthPlates(b)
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
      ninthSouth(b, g, grade, near, 43 / 65536, l)
      assert.ok(g.idx.length / 3 < (near ? 22000 : 3750))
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
      const posts = ninthSouthPosts(b)
      for (const s of stages.filter((q) => q.id === id)) {
        for (const t of [-1, 0, 1].map((k) => k * (s.w / 2 - 0.472))) {
          for (let i = -1; i < s.n; i++) {
            const d = i === -1 ? -0.565 : (s.d * (i + 0.51)) / s.n
            const [x, z] = stagePoint(s, t, d)
            const y = stageY(s, Math.max(0, i))
            assert.ok(Math.abs(ninthSouthWalk(x, z, s.y) - y) < 0.001)
            const h = hit(x, z, y + 0.172)
            assert.ok(Math.abs(y - h) < 0.007, [id, i, t, y, h].join())
            assert.ok(
              posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.36),
              [id, i, t].join()
            )
          }
        }
        const [x, z] = stagePoint(s, 0, s.d + 0.09)
        assert.equal(ninthSouthWalk(x, z, s.y), s.y)
      }
      for (const [w, n, e, s] of plans[id].porches) {
        const [x, z] = groundPoint(id, (w + e) / 2, (n + s) / 2)
        assert.equal(ninthSouthWalk(x, z, 18), plans[id].floor)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
test('The alley stair returns stop approaches from both street and upper landing', () => {
  const stage = stages.find((s) => s.id === flat)!
  const posts = ninthSouthPosts(group.find((b) => b.id === flat)!)
  for (const [t, d] of [
    [0.6, 0.19],
    [0.6, -0.44],
    [0.6, -1.11],
    [0, -1.23],
    [-0.35, -1.23],
    [0.33, -1.23],
  ]) {
    const [x, z] = stagePoint(stage, t, d)
    for (const level of [stage.y, plans[flat].floor]) {
      assert.ok(
        posts.some(
          (p) =>
            Math.abs(ninthSouthWalk(p.x, p.z, stage.y) - level) < 0.24 &&
            Math.hypot(p.x - x, p.z - z) < 0.22
        ),
        [t, d, level].join()
      )
    }
  }
})
