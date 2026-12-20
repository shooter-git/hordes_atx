import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { countyPoint, inCounty } from '../src/civicGrade'
import { plazaFixtures } from '../src/justicePlan'
import { justicePlaza } from '../src/justicePlaza'
import { Batch } from '../src/mesh'

const grade = (x: number, z: number) => {
  const [u, v] = inCounty(x, z)
  return 29.32 + 0.008 * (u + 6) + 0.004 * (v - 7)
}
const ray = new Raycaster()
function model(near: boolean) {
  const g = new Batch(),
    light = new Batch()
  justicePlaza(g, light, grade, near)
  for (const b of [g, light]) {
    assert.ok([b.pos, b.uv, b.rgb].every((a) => a.every(Number.isFinite)))
    assert.equal(b.uv.length * 3, b.pos.length * 2)
    assert.ok(b.idx.every((i) => i >= 0 && i * 3 < b.pos.length))
    for (let i = 0; i < b.pos.length; i += 3) {
      const [u, v] = inCounty(b.pos[i], b.pos[i + 2])
      assert.ok(u < 4 && u >= -19.05 && v >= 1.819 && v <= 12.681, `outside plaza ${u},${v}`)
    }
  }
  assert.ok((g.idx.length + light.idx.length) / 3 < (near ? 6800 : 500))
  if (near) assert.ok(light.idx.length > 0)
  return g.mesh()
}
test('677392 follows the surveyed glass roof profile and remains below the transverse bridge', () => {
  for (const near of [false, true]) {
    const mesh = model(near)
    const top = (u: number, v: number) => {
      const [x, z] = countyPoint(u, v)
      ray.set(new Vector3(x, 42, z), new Vector3(0, -1, 0))
      return ray.intersectObject(mesh)[0]?.point.y
    }
    for (const u of [-16, -11.51, -4.14, 0, 3.54])
      for (const v of [3.66, 4.87, 6.4, 7.08, 8.78, 10.5]) {
        const expected = 34.49 - (1.09 * Math.abs(v - 7.08)) / 3.425
        assert.ok(Math.abs(top(u, v) - expected) < 0.075, `roof ${u} ${v}`)
      }
    for (const v of [2.3, 6.71, 11.67]) assert.ok(Math.abs(top(-17.8, v) - 38.34) < 0.015)
    assert.equal(top(3.74, 7), undefined)
    mesh.geometry.dispose()
  }
})
test('public paving remains clear up to the glazed end wall at both detail levels', () => {
  const [x, z] = countyPoint(3.94, 7.08),
    [X, Z] = countyPoint(-17.35, 7.08)
  const west = new Vector3(X - x, 0, Z - z).normalize()
  for (const near of [true, false]) {
    const mesh = model(near)
    for (const v of [4.38, 5.5, 6.32, 7.08, 8.6, 9.8]) {
      const [a, b] = countyPoint(3.94, v)
      for (const y of [29.8, 30.97, 31.8, 32.3]) {
        ray.set(new Vector3(a, y, b), west)
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && hit.distance > 21 && hit.distance < 21.3, `walking corridor v${v} y${y}`)
      }
    }
    mesh.geometry.dispose()
  }
})
test('plaza obstacles correspond to grounded features and leave the walk open', () => {
  const mesh = model(true)
  const ids = new Set<string>()
  for (const { p, id, h } of plazaFixtures) {
    assert.ok(id.startsWith('civic-plaza-') && !ids.has(id))
    ids.add(id)
    const [x, z] = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2]
    for (const [X, Z] of p) {
      const [u, v] = inCounty(X, Z)
      assert.ok(u < 4 && (u < -17.16 || v < 4.05 || v > 10.12), id)
    }
    const y = grade(x, z) + 0.054
    // A mesh in the obstacle's vertical envelope must be visible below the roof.
    ray.set(new Vector3(x, y + Math.min(3.4, h + 0.32), z), new Vector3(0, -1, 0))
    const hit = ray.intersectObject(mesh)[0]
    assert.ok(hit && hit.point.y > y + 0.026 && hit.point.y < y + h + 0.15, id)
  }
  assert.equal(plazaFixtures.filter((o) => o.id.includes('column')).length, 10)
  mesh.geometry.dispose()
})
