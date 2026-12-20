import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { earle } from '../src/earle'
import { isEarle, earlePlates } from '../src/earlePlan'
import { city, pos, down } from './lavacaChecks'
import { Batch } from '../src/mesh'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { openParking, parkingMouth } from '../src/parkingCuts'
import type { Point } from '../src/world'

const b = city.world.buildings.find((row) => isEarle(row.id))!
const site = parkingSites.find((p) => p.id === b.id)!
const area = (p: Point[]) =>
  p.reduce((sum, [x, z], i) => {
    const [a, d] = p[(i + 1) % p.length]
    return sum + (x * d - z * a) / 2
  }, 0)
test('Earle keeps the original City setback and crest', () => {
  const q = earlePlates(b)
  const low = q.filter(([, y]) => y === null)
  assert.equal(low.length, 2)
  assert.ok(Math.abs(low.reduce((s, [p]) => s + area(p), 0) - area(b.p)) < 0.0001)
  for (const v of b.p) assert.ok(low.some(([p]) => p.includes(v)))
  for (const [p, y, h] of q) {
    assert.ok(area(p) < -0.25)
    if (y !== null) assert.ok(y < h)
  }
  assert.ok(Math.abs(Math.max(...q.map((p) => p[2])) - (627.45934 * 0.3048 - 130.420395)) < 0.001)
  assert.deepEqual(earlePlates({ ...b, id: 'other' }), [])
})
for (const near of [false, true])
  test('Earle street glass, roof and open San Antonio drive ' + (near ? 'near' : 'far'), () => {
    const g = new Batch(),
      l = new Batch()
    earle(b, g, city.ground, near, 73 / 65536, l)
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
    assert.ok(g.idx.length / 3 < (near ? 4900 : 2100))
    if (near) assert.equal(l.idx.length / 3, 14)
    let sills = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      if (g.uv[i] > -5000) continue
      assert.equal(Math.floor(g.uv[i + 1] / 128), 74)
      const [x, y, z] = g.pos.slice(i * 1.5, i * 1.5 + 3)
      if (y >= 38) continue
      assert.ok(y - city.ground(x, z) > 0.14, 'buried glass at ' + [x, y, z])
      sills++
    }
    assert.ok(sills >= 100)
    if (near) {
      openParking(g, [site], city.ground)
      parkingMouth(g, site, city.ground)
    }
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    for (const [u, v, y] of [
      [-466, 203, 60.04],
      [-451, 214, 56.06],
      [-476, 222.63, 60.829],
    ]) {
      ray.set(pos(u, v, 95), down)
      const h = ray.intersectObject(mesh)[0].point.y
      assert.ok(Math.abs(h - y) < 0.025, [u, v, y, h].join())
    }
    const direction = new Vector3(site.dx, 0, site.dz)
    const grade = city.ground(...parkingPoint(site, site.gate, 0))
    for (const [s, dy, open] of [
      [0, 1.5, true],
      [-3.91, 2.62, true],
      [3.91, 2.62, true],
      [-4.18, 1.6, false],
      [4.18, 1.6, false],
      [0, 3.14, false],
    ] as const) {
      const [x, z] = parkingPoint(site, site.gate + s, -1)
      ray.set(new Vector3(x, grade + dy, z), direction)
      const hit = ray.intersectObject(mesh)[0]
      assert.equal(!hit || hit.distance > 2, open, [s, dy, hit?.distance].join())
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
