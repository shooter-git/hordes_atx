import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { sampsonHouse } from '../src/sampsonHouse'
import {
  manor,
  lodge,
  coach,
  steps,
  stepDistance,
  stepLevel,
  stepPoint,
  isSampsonHouse,
  sampsonHousePlates,
  sampsonHouseWalk,
  sampsonHousePosts,
} from '../src/sampsonHousePlan'
import { avenueGrade } from '../src/avenueGrade'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'
import { city, pos, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isSampsonHouse(b.id))
const samples: Record<string, number[][]> = {
  [manor]: [
    [-684.65, 312.52, 36.57],
    [-682.57, 314.98, 38.343],
    [-695.23, 310.49, 36.14],
    [-679, 319.37, 34.58],
    [-679.4, 305.73, 33.88],
  ],
  [lodge]: [
    [-667.48, 292.37, 29.83],
    [-666.13, 296.04, 28.16],
  ],
  [coach]: [
    [-658.69, 318.8, 29.34],
    [-658.94, 310.11, 26.49],
  ],
}
test('Three Sampson buildings, four approaches and finite solid plates', () => {
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.equal(steps.length, 4)
  assert.deepEqual(sampsonHousePlates(buildings.find((b) => !isSampsonHouse(b.id))!), [])
  for (const b of group) {
    const plates = sampsonHousePlates(b)
    assert.ok(plates.length)
    for (const [p, floor, H] of plates) {
      assert.ok(p.length >= 3 && H > (floor ?? 22))
      const area = p.reduce(
        (s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2,
        0
      )
      assert.ok(area < -0.01, b.id + ' area ' + area)
    }
  }
})
for (const b of group)
  for (const near of [false, true]) {
    test(
      'Sampson ' + b.id + ' ' + (near ? 'near' : 'far') + ' roofs, stone openings and landings',
      () => {
        const g = new Batch(),
          l = new Batch()
        // Resample the street grade beneath the stair and deck supports.
        function grade(x: number, z: number) {
          return avenueGrade(x, z, city.ground(x, z))
        }
        sampsonHouse(b, g, grade, near, 0.5, l)
        const scale = b.id === manor ? 1 : 0.16
        assert.ok(g.idx.length / 3 < scale * (near ? 27500 : 6100))
        for (const m of [g, l]) {
          assert.equal(m.pos.length, m.rgb.length)
          assert.equal(m.uv.length * 3, m.pos.length * 2)
          assert.ok(m.pos.every(Number.isFinite))
          assert.ok(m.uv.every(Number.isFinite))
          const vertex = (i: number) => new Vector3().fromArray(m.pos, m.idx[i] * 3)
          for (let j = 0; j < m.idx.length; j += 3) {
            const p = vertex(j)
            assert.ok(
              vertex(j + 1)
                .sub(p)
                .cross(vertex(j + 2).sub(p))
                .lengthSq() > 1e-13,
              'degenerate ' + j
            )
          }
        }
        const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
        const hit = (q: Vector3, d = down) => new Raycaster(q, d).intersectObject(mesh)[0]
        for (const [u, v, y] of samples[b.id]) {
          const Y = hit(pos(u, v, 60))?.point.y
          assert.ok(Math.abs(Y - y) < 0.05, [b.id, u, v, y, Y].join())
        }
        const margins: Record<string, number[][]> = {
          [manor]: [
            [-697.72, 309.89],
            [-694.74, 314.08],
            [-695.02, 307.04],
            [-692.55, 315.88],
            [-682.5, 320.2],
            [-672.38, 315.97],
            [-682.54, 303.62],
          ],
          [lodge]: [
            [-671.44, 292.39],
            [-667.4, 289.12],
            [-660.31, 290.18],
          ],
          [coach]: [
            [-658.73, 322.51],
            [-661.29, 317.21],
            [-656.28, 320.11],
          ],
        }
        for (const [u, v] of margins[b.id]) {
          const p = pos(u, v, 0)
          const h = grade(p.x, p.z)
          p.y = h + 0.22
          const y = hit(p)?.point.y
          assert.ok(Math.abs(y - h) < 0.05, [b.id, u, v, h, y].join())
        }
        const posts = sampsonHousePosts(b)
        for (const s of steps.filter((s) => s.id === b.id)) {
          for (let i = s.dx === -1 ? 0 : -1; i < s.n; i++) {
            const d = i < 0 ? -0.55 : (stepDistance(s, i) + stepDistance(s, i + 1)) / 2
            const [x, z] = stepPoint(s, 0, d)
            const y = stepLevel(s, Math.max(i, 0))
            assert.ok(Math.abs(y - sampsonHouseWalk(x, z, s.bottom)) < 0.002)
            const Y = hit(new Vector3(x, y + 0.28, z))?.point.y
            assert.ok(Math.abs(y - Y) < 0.005, [b.id, s.u, i, y, Y].join())
            assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 0.36))
          }
        }
        if (b.id === manor) {
          for (const u of [-695.61, -694.98, -694.35]) {
            const south = hit(pos(u, 306, 27.78), pos(0, 1, 0))
            assert.ok(!south || south.distance > 8.5)
          }
          const entry = hit(pos(-699, 310.13, 27.71), pos(1, 0, 0))
          assert.ok(entry.distance > 6.31 && entry.distance < 6.8, 'west door ' + entry.distance)
          const pier = hit(pos(-699, 308.02, 27.71), pos(1, 0, 0))
          assert.ok(Math.abs(pier.distance - 1.55) < 0.13)
          const crown = hit(pos(-696.98, 310.13, 27.5), new Vector3(0, 1, 0))
          assert.ok(Math.abs(crown.point.y - 29.77) < 0.035)
        }
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    )
  }

test('At each toe the first riser clears paving across the full playable width', () => {
  // Block 0223 two-metre grade field, 5 cm beyond the riser at centre and
  // 40 cm in from each edge. The visible drive sits above the walk surface.
  const toes = [
    [25.685, 25.639, 25.593],
    [25.992, 25.951, 25.931],
    [25.204, 25.196, 25.189],
    [25.101, 25.092, 25.083],
  ]
  for (const [i, s] of steps.entries()) {
    for (const [j, h] of toes[i].entries()) {
      const t = (j - 1) * (s.width / 2 - 0.4)
      const [x, z] = stepPoint(s, t, s.run - 0.05)
      const rise = sampsonHouseWalk(x, z, h) - h
      assert.ok(rise > 0.059 && rise < 0.23, [s.id, t, rise].join())
    }
  }
})
