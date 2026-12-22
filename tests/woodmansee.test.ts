import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Vector3, DoubleSide } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { countyPoint as p } from '../src/civicGrade'
import { Batch } from '../src/mesh'
import { city, down } from './lavacaChecks'
import { woodmansee } from '../src/woodmansee'
import { oaks } from '../src/woodmanseePlan'

test('The memorial forecourt steps down to San Antonio and stays open to West Tenth', () => {
  for (const [u, v, h] of [
    [7, 24, 29.28],
    [7, 37, 29.53],
    [13, 33.5, 29.68],
    [15, 30, 29.81],
    [17, 37, 29.77],
    [11, 44, 29.79],
    [19, 46, 30.38],
  ]) {
    assert.ok(Math.abs(city.ground(...p(u, v)) - h) < 0.055, [u, v].join())
  }
  for (let v = -35; v <= 54; v += 0.25)
    // The walk narrows past the bank's block edging.
    for (const u of v > -11 && v < 1.4 ? [3.6, 5, 6.5] : [6.5, 7.5, 8.5])
      assert.equal(city.blocked(...p(u, v), 0.36), false, [u, v].join())
  for (const [x, z] of oaks) assert.equal(city.blocked(x, z, 0.24), true)
  for (const [u, v] of [
    [14.7, 43.9],
    [19, 45.52],
    [12.14, 42.61],
    [18.55, 28.83],
    [18.6, 32.16],
  ])
    assert.equal(city.blocked(...p(u, v), 0.18), true, [u, v].join())
})
for (const near of [true, false]) {
  test('Surveyed circular paving, seat heights and the Woodmansee wall, near=' + near, () => {
    const g = new Batch()
    woodmansee(g, city.ground, near)
    const geo = g.geo()
    const tree = new MeshBVH(geo)
    const top = (u: number, v: number) => {
      const [x, z] = p(u, v)
      return tree.raycastFirst(new Ray(new Vector3(x, 38, z), down), DoubleSide)?.point.y ?? 0
    }
    for (const [u, v, h] of [
      [14.7, 30.18, 29.94],
      [18.6, 28.8, 30.34],
      [18.61, 31.49, 30.34],
      [18.68, 45.54, 31.46],
      [14.67, 43.86, 31.31],
    ]) {
      assert.ok(Math.abs(top(u, v) - h) < 0.06, [u, v, h, top(u, v)].join())
    }
    for (let v = 21; v < 49; v += 0.27) {
      const walk = top(7.35, v)
      if (walk) assert.ok(Math.abs(walk - city.ground(...p(7.35, v))) < 0.13)
    }
    geo.dispose()
  })
}
