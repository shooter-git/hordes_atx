import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster } from 'three'
import { avenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { peaseCampus } from '../src/peaseCampus'
import {
  school,
  gym,
  peaseCampusPlates,
  isPeaseCampus,
  escapes,
  peaseWalk,
  peasePosts,
} from '../src/peaseCampusPlan'
import type { World, Point } from '../src/world'
import { city, pos, down } from './lavacaChecks'

const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const selected = buildings.filter((b) => isPeaseCampus(b.id))
const samples: Record<string, number[][]> = {
  [school]: [
    [-761.4, 170.67, 44.63],
    [-756.4, 170.71, 44.16],
    [-740.25, 164.22, 41.32],
    [-778.6, 183.5, 30.73],
    [-772, 157, 30.52],
    [-734.4, 169, 32.6],
  ],
  [gym]: [
    [-793.86, 135, 35.1],
    [-802, 133.67, 34.61],
    [-781.56, 137.2, 30.4],
    [-793.2, 145.16, 30.25],
    [-779, 147.5, 29.44],
  ],
  '506126': [[-806.6, 150.1, 28.21]],
  '590374': [[-807.7, 214, 27.97]],
}
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return s + (x * v - z * u) / 2
  }, 0)
}

test('School roof partitions preserve the City perimeter. Removed shed has no solid or geometry.', () => {
  assert.deepEqual(selected.map((b) => b.id).sort(), [...Object.keys(samples), '677951'].sort())
  for (const b of selected) {
    const plan = peaseCampusPlates(b)
    if (b.id === '677951') {
      assert.deepEqual(plan, [])
      const g = new Batch()
      peaseCampus(b, g, city.ground, true)
      assert.equal(g.idx.length, 0)
      continue
    }
    let A = 0
    for (const [p, h, H] of plan) {
      assert.ok(h === null || H > h)
      assert.ok(area(p) < -1, b.id + ' ' + area(p))
      if (h === null || b.id === gym) A += area(p)
    }
    assert.ok(Math.abs(A - area(b.p)) < 0.002, b.id + ' ' + A + ' ' + area(b.p))
  }
})
for (const near of [false, true])
  for (const b of selected.filter((b) => b.id in samples))
    test(b.id + ' roof heights, geometry and clearances ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        l = new Batch()
      peaseCampus(b, g, city.ground, near, 0.5, l)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const hit = (u: number, v: number, y = 80) =>
        new Raycaster(pos(u, v, y), down).intersectObject(mesh)[0]?.point.y
      assert.ok(g.idx.length / 3 < (near ? 28000 : 12000))
      for (const m of [g, l]) {
        assert.equal(m.pos.length, m.rgb.length)
        assert.equal(m.uv.length * 3, m.pos.length * 2)
        assert.ok(m.pos.every(Number.isFinite))
        assert.ok(m.uv.every(Number.isFinite))
      }
      for (const [u, v, h] of samples[b.id])
        assert.ok(Math.abs(hit(u, v) - h) < 0.135, [b.id, u, v, h, hit(u, v)].join())
      if (b.id === gym) {
        // A horizontal ray just below the lean-to hip must hit the wall
        // itself, without going through the roof gap to a rear surface.
        const [x, z] = b.p[5],
          [X, Z] = b.p[8]
        const outward = pos(0, 0, 0)
          .set(z - Z, 0, X - x)
          .normalize()
        for (const t of [0.47, 0.51, 0.55, 0.58, 0.62]) {
          const p = pos(0, 0, 0).set(x + (X - x) * t, 29.99, z + (Z - z) * t)
          const ray = new Raycaster(
            p.addScaledVector(outward, 0.2),
            outward.clone().negate(),
            0.195,
            0.205
          )
          assert.ok(ray.intersectObject(mesh).length, 'gap at gym hip ' + t)
        }
      }
      if (b.id === school) {
        const posts = peasePosts(b)
        function check(u: number, v: number, y: number) {
          const [x, z] = avenue(u, v)
          assert.ok(Math.abs(hit(u, v, y + 0.32) - y) < 0.006, [u, v, y, hit(u, v, y + 0.32)].join())
          assert.ok(Math.abs(peaseWalk(x, z, 24) - y) < 0.006)
          assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 0.36))
        }
        for (const s of escapes) {
          check((s.west + s.top) / 2, s.v, s.y)
          check((s.west + s.inside) / 2, (s.v + s.end) / 2, s.y)
          for (let i = 0; i < s.n; i++)
            check(s.top + ((s.east - s.top) * (i + 0.5)) / s.n, s.v, s.y - ((s.y - s.base) * i) / s.n)
        }
        check(-734.6, 169.35, 28.645)
        check(-733.4, 169.35, 28.521)
        check(-732.8, 169.35, 28.431)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
