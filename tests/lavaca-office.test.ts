import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { lavacaOffice } from '../src/lavacaOffice'
import { isLavacaOffice, localOffice, lavacaOfficePlates } from '../src/lavacaOfficePlan'
import { city, down, pos } from './lavacaChecks'
import type { Point } from '../src/world'

const b = city.world.buildings.find((row) => isLavacaOffice(row.id))!
const { point } = localOffice(b)
const area = (p: Point[]) =>
  p.reduce((sum, [x, z], i) => {
    const [a, d] = p[(i + 1) % p.length]
    return sum + (x * d - z * a) / 2
  }, 0)

test('TADA office and Granger garage share the complete surveyed footprint', () => {
  const plates = lavacaOfficePlates(b)
  const low = plates.filter((p) => p[1] === null)
  assert.equal(low.length, 2)
  assert.ok(Math.abs(low.reduce((s, [p]) => s + area(p), 0) - area(b.p)) < 0.0001)
  for (const v of b.p) assert.ok(low.some(([p]) => p.includes(v)))
  for (const [p, y, h] of plates) {
    assert.ok(area(p) < -0.1)
    if (y !== null) assert.ok(y < h)
  }
  assert.deepEqual(lavacaOfficePlates({ ...b, id: 'other' }), [])
})

for (const near of [false, true])
  test('Lavaca terrace, garage fall and open driveways ' + (near ? 'near' : 'far'), () => {
    const g = new Batch(),
      l = new Batch()
    lavacaOffice(b, g, city.ground, near, 73 / 65536, l)
    for (const batch of [g, l]) {
      assert.equal(batch.pos.length, batch.rgb.length)
      assert.equal(batch.pos.length * 2, batch.uv.length * 3)
      assert.ok(batch.pos.every(Number.isFinite) && batch.uv.every(Number.isFinite))
      const vertex = (i: number) => new Vector3().fromArray(batch.pos, batch.idx[i] * 3)
      for (let i = 0; i < batch.idx.length; i += 3) {
        const a = vertex(i),
          d = vertex(i + 1),
          c = vertex(i + 2)
        assert.ok(d.sub(a).cross(c.sub(a)).lengthSq() > 1e-9, 'collapsed triangle ' + i / 3)
      }
    }
    assert.ok(g.idx.length / 3 < (near ? 11500 : 6000), 'triangles ' + g.idx.length / 3)
    assert.ok(l.idx.length > 0 && l.idx.length / 3 <= 225, 'lights ' + l.idx.length / 3)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    for (const [a, d, y] of [
      [59, 14, 62.49],
      [61, 43, 71.04],
      [67, 46, 75.94],
      [45, 46, 64.55],
      [23, 18.9, 58.41],
      [23, 20.5, 55.88],
      [34, 42, 56.69],
    ]) {
      const [x, z] = point(a, d)
      ray.set(new Vector3(x, 90, z), down)
      const h = ray.intersectObject(mesh)[0].point.y
      assert.ok(Math.abs(h - y) < 0.11, [a, d, y, h].join())
    }
    // Cast from the City driveway centerlines towards the garage walls.
    // Verify both jambs and lintels, including the opening at eye level.
    for (const [u, v, h, x, z] of [
      [-329.535, 121.7, 38.15, -0.01053, 0.99994],
      [-287.43, 160.31, 35.67, -0.99994, -0.01053],
    ]) {
      const direction = pos(x, z, 0).normalize()
      for (const [s, dy, open] of [
        [0, 1.5, true],
        [-2.94, 2.18, true],
        [2.94, 2.18, true],
        [-3.24, 1.6, false],
        [3.24, 1.6, false],
        [0, 3.22, false],
      ] as const) {
        const from = pos(u + s * z - x, v - s * x - z, h + dy)
        ray.set(from, direction)
        const hit = ray.intersectObject(mesh)[0]
        assert.equal(!hit || hit.distance > 2, open, [u, s, dy, hit?.distance].join())
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  })

for (const near of [false, true])
  test('Granger concrete bands meet around the northwest corner ' + (near ? 'near' : 'far'), () => {
    const g = new Batch()
    lavacaOffice(b, g, city.ground, near)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial()),
      ray = new Raycaster()
    const [x, z] = point(0, 0)
    for (const angle of [15, 38, 45, 75]) {
      const t = (angle * Math.PI) / 180
      const [X, Z] = point(Math.cos(t), Math.sin(t))
      const dir = new Vector3(X - x, 0, Z - z).normalize()
      for (let k = 0; k < 7; k++) {
        const top = 39.37 + 2.72 * k
        // Sweep across both the recess and the ledge just above it.
        for (const dy of [-0.15, 0.06, 0.51, 1.22, 1.34]) {
          for (let j = -15; j <= 15; j += 3) {
            const origin = new Vector3(x - dir.z * j * 0.04, top + dy, z + dir.x * j * 0.04)
            ray.set(origin.addScaledVector(dir, -3), dir)
            const d = ray.intersectObject(mesh)[0]?.distance
            assert.ok(d > 1.4 && d < 5.9, [angle, k, dy, j, d].join())
            if (j === 0)
              assert.equal(
                d < 2.86,
                dy < 0 || dy > 1.26,
                'corner band height ' + [angle, k, dy, d].join()
              )
          }
        }
      }
    }
    // Shoot through the ledge and recess at the same height offsets
    // before, during and after the measured west ramp.
    const [X, Z] = point(1, 0)
    const east = new Vector3(X - x, 0, Z - z).normalize()
    for (const [v, drop] of [
      [2, 0],
      [15.45, 0],
      [15.55, 0.004],
      [20.25, 0.335],
      [24.95, 0.666],
      [25.05, 0.67],
      [30, 0.67],
    ]) {
      const [a, c] = point(-2, v)
      for (let k = 0; k < 7; k++) {
        for (const dy of [-0.04, 0.04, 1.22, 1.3]) {
          ray.set(new Vector3(a, 39.37 + 2.72 * k - drop + dy, c), east)
          const hit = ray.intersectObject(mesh)[0]
          assert.ok(
            hit && hit.distance > 1.73 && hit.distance < 2.06,
            [v, drop, k, dy, hit?.distance].join()
          )
          assert.equal(hit.distance < 1.89, dy < 0 || dy > 1.26, [v, drop, k, dy, hit.distance].join())
        }
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
