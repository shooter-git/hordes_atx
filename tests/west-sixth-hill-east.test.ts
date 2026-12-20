import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FrontSide, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { within } from '../src/city'
import type { World, Point } from '../src/world'
import { Batch } from '../src/mesh'
import { avenueGrade } from '../src/avenueGrade'
import { avenue } from '../src/avenuePlan'
import { city, down } from './lavacaChecks'
import { westSixthHillEast } from '../src/westSixthHillEast'
import {
  isWestSixthHillEast,
  westSixthHillEastWalk,
  westSixthHillEastPosts,
  westSixthHillEastPlates,
  row,
  corner,
  stages,
  stagePoint,
  stageY,
  officePoint,
  cornerPoint,
} from '../src/westSixthHillEastPlan'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isWestSixthHillEast(b.id))
const grade = (x: number, z: number) => avenueGrade(x, z, city.ground(x, z))
test('East end of the West Sixth block covers two outlines and six entrances', () => {
  assert.deepEqual(group.map((b) => b.id).sort(), [row, corner])
  assert.equal(stages.length, 6)
  assert.deepEqual(westSixthHillEastPlates(buildings.find((b) => !isWestSixthHillEast(b.id))!), [])
  for (const b of group)
    for (const [p, h, H] of westSixthHillEastPlates(b)) {
      const area = p.reduce(
        (s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2,
        0
      )
      assert.ok(area < -0.004 && H > (h ?? 11), [b.id, area, h, H].join())
    }
})
for (const b of group)
  for (const near of [false, true])
    test(b.id + ' ' + (near ? 'near' : 'far') + ' entrance rises, deck, awning and ridge', () => {
      const g = new Batch(),
        l = new Batch(),
        id = b.id
      westSixthHillEast(b, g, grade, near, 43 / 65536, l)
      assert.ok((g.idx.length + l.idx.length) / 3 < (near ? 13600 : 3900))
      for (const m of [g, l]) {
        assert.equal(m.pos.length, m.rgb.length)
        assert.equal(m.pos.length * 2, m.uv.length * 3)
        assert.ok(
          m.pos.every(Number.isFinite) && m.uv.every(Number.isFinite) && m.rgb.every(Number.isFinite)
        )
        const vertex = (j: number) => new Vector3().fromArray(m.pos, m.idx[j] * 3)
        for (let i = 0; i < m.idx.length; i += 3) {
          const p = vertex(i)
          assert.ok(
            vertex(i + 1)
              .sub(p)
              .cross(vertex(i + 2).sub(p))
              .lengthSq() > 1e-14,
            'zero-area triangle ' + i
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
            [id, 'buried pane', g.pos.slice(j, j + 3)].join()
          )
          assert.equal(Math.floor(g.uv[i + 1] / 128), 44)
        }
      assert.ok(panes > 32)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const hit = ([x, z]: Point, y = 39) =>
        new Raycaster(new Vector3(x, y, z), down).intersectObject(mesh)[0]?.point.y
      const plates = westSixthHillEastPlates(b),
        posts = westSixthHillEastPosts(b)
      const check = (pt: Point, expected: number) => {
        const y = Math.max(...plates.filter(([p]) => within(...pt, p)).map(([, , h]) => h))
        assert.ok(
          Math.abs(hit(pt) - expected) < 0.061 && Math.abs(y - expected) < 0.146,
          [id, pt, y, hit(pt), expected].join()
        )
      }
      if (id === row) {
        check(officePoint(-742.15, 692.61), 19.978)
        check(officePoint(-738.49, 696.74), 21.204)
        check(officePoint(-750.91, 689.11), 20.214)
      } else {
        check(avenue(-748.2, 732), 22.596)
        check(avenue(-732.54, 752.49), 23.658)
        check(avenue(-748.17, 752.49), 23.658)
        check(avenue(-738.58, 761.498), 22.342)
        check(cornerPoint(0, 2.301), 20.488)
        check(cornerPoint(0.515, 1.821), 18.774)
        // The canopy needs an underside even with backface culling.
        const eye = cornerPoint(0.59, 1.809)
        mesh.material.side = FrontSide
        const underside = new Raycaster(
          new Vector3(eye[0], 16.702, eye[1]),
          new Vector3(0, 1, 0)
        ).intersectObject(mesh)[0]
        assert.ok(underside && Math.abs(underside.point.y - 18.369) < 0.01)
        mesh.material.side = DoubleSide
        const pt = cornerPoint(0.45, 2.358)
        assert.ok(Math.abs(hit(pt, 16.9) - grade(...pt) - 0.051) < 0.045)
        const [x, z] = avenue(-737, 763.71)
        assert.equal(westSixthHillEastWalk(x, z, grade(x, z)), 15.08)
        assert.ok(Math.abs(hit([x, z], 16.8) - 15.08) < 0.004)
      }
      for (const s of stages.filter((q) => q.id === id)) {
        for (const side of [-1, 0, 1]) {
          const t = side * (s.w / 2 - 0.482)
          for (let i = -2; i < s.n; i++) {
            const d = i < 0 ? s.landing * i * 0.281 : (s.d * (i + 0.5)) / s.n
            const [x, z] = stagePoint(s, t, d),
              y = stageY(s, Math.max(0, i))
            assert.ok(
              Math.abs(westSixthHillEastWalk(x, z, grade(x, z)) - y) < 0.002,
              [id, s.u, t, i, y, grade(x, z)].join()
            )
            assert.ok(
              Math.abs(hit([x, z], y + 0.119) - y) < 0.006,
              [id, s.u, t, i, y, hit([x, z], y + 0.119)].join()
            )
            assert.ok(posts.every((p) => Math.hypot(x - p.x, z - p.z) > p.r + 0.36))
            assert.ok(
              plates.filter(([p]) => within(x, z, p)).every(([, h]) => h !== null && h > y + 2.01)
            )
          }
          const toe = stagePoint(s, t, s.d + 0.09),
            rise = stageY(s, s.n - 1) - grade(...toe)
          assert.ok(rise > 0.06 && rise < 0.235, [id, s.u, t, rise].join())
        }
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
