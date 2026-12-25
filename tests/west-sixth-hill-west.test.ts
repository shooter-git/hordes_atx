import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { westSixthHillWest } from '../src/westSixthHillWest'
import { westSixthHillWestPlates, office, venues, approaches } from '../src/westSixthHillWestPlan'
import { height } from '../src/ninthNorthPlan'
import type { Point } from '../src/world'
import { city, down, pos } from './lavacaChecks'

const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return s + (u * z - x * v) / 2
  }, 0)
const checks: Record<string, number[][]> = {
  [office]: [
    [-801, 685, 21.08],
    [-800, 698, 20.69],
    [-797, 702, 18.45],
  ],
  [venues]: [
    [-807, 747, 16.45],
    [-805, 758, 20.98],
    [-798, 749, 23.02],
    [-794, 763, 21.23],
    [-785, 761, 22.21],
    [-779, 730.6, 20.14],
    [-779, 761, 24.82],
    [-772, 762, 23.97],
    [-762, 737, 23.657],
    [-757, 756, 22.31],
    [-757, 763, 18.66],
  ],
}
for (const id of [office, venues]) {
  const b = city.world.buildings.find((q) => q.id === id)!
  test(id + ' partitions the full survey footprint and leaves air under the canopies', () => {
    let sum = 0
    for (const [ring, y, Y] of westSixthHillWestPlates(b)) {
      const size = area(ring)
      assert.ok(size > 1)
      if (y === null) sum += size
      else assert.ok(Y > y)
    }
    assert.ok(Math.abs(sum - area(b.p)) < 1e-6)
    if (id === venues) {
      const [x, z] = avenue(-805, 758)
      for (const [y, Y] of [
        [18.4, 16.45],
        [24, 20.98],
      ]) {
        const hit = city.roofTop(x, z, y)!
        assert.ok(!hit.inside && Math.abs(hit.y - Y) < 0.002)
      }
    }
  })
  for (const near of [false, true])
    test(id + ' roofs and foot contact ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        l = new Batch()
      westSixthHillWest(b, g, city.ground, near, 0.5, l)
      const count = (g.idx.length + l.idx.length) / 3
      assert.ok(count < (near ? 13000 : 5200), String(count))
      for (const m of [g, l]) {
        assert.ok(
          m.pos.every(Number.isFinite) && m.rgb.every(Number.isFinite) && m.uv.every(Number.isFinite)
        )
        const point = (i: number) => new Vector3().fromArray(m.pos, m.idx[i] * 3)
        for (let i = 0; i < m.idx.length; i += 3) {
          const p = point(i)
          assert.ok(
            point(i + 1)
              .sub(p)
              .cross(point(i + 2).sub(p))
              .lengthSq() > 1e-14,
            'collapsed triangle ' + i
          )
        }
      }
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      function surface(u: number, v: number, y = 50) {
        return new Raycaster(pos(u, v, y), down).intersectObject(mesh)[0]?.point.y
      }
      for (const [u, v, y] of checks[id]) {
        const got = surface(u, v),
          q = city.roofTop(...avenue(u, v), 50)
        assert.ok(
          Math.abs(got - y) < 0.002 && q?.id === id && Math.abs(q.y - y) < 0.002,
          [id, u, v, y, got, q?.y].join()
        )
      }
      if (id === office) {
        const s = approaches[0]
        for (let j = -1; j < s.n; j++)
          for (const t of [-1, 0, 1]) {
            const u = s.u + t,
              v = s.v - ((j + 0.5) * s.run) / s.n,
              y = height(s, Math.max(0, j))
            assert.ok(
              Math.abs(surface(u, v) - y) < 0.002 && Math.abs(city.ground(...avenue(u, v)) - y) < 0.002
            )
          }
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })
}
