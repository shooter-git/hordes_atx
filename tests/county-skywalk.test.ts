import test from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { countyPoint } from '../src/civicGrade'
import { corridor } from '../src/corridor'
import { Batch } from '../src/mesh'
import { city, down } from './lavacaChecks'

const point = (u: number, v: number, h: number) => {
  const [x, z] = countyPoint(u, v)
  return new Vector3(x, h, z)
}
const west = point(-1, 0, 0)
  .sub(point(0, 0, 0))
  .normalize()
const up = down.clone().negate()
city.addAccess()
const block = city.world.buildings.find((b) => b.id === '677681')!
const base = city.access.find((b) => b.id === block.id)!.y

for (const near of [true, false]) {
  const g = new Batch()
  corridor(block, g, new Batch(), base, city.ground, near)
  const surface = new MeshBVH(g.geo())
  const hit = (u: number, v: number, h: number, direction: Vector3) =>
    surface.raycastFirst(new Ray(point(u, v, h), direction), DoubleSide)
  const top = (u: number, v: number) => hit(u, v, 49, down)?.point.y ?? -Infinity

  test('Western wall closes above and below the skywalk, near=' + near, () => {
    // The old cut in the facade reached from ground to parapet, exposing
    // the far side of the block through the space below the span.
    for (const v of [-17.05, -16.32, -15.61])
      for (const h of [31.8, 33.05, 40.52]) {
        const wall = hit(6, v, h, west)
        assert.ok(wall && wall.distance > 2.5 && wall.distance < 5.25, 'missing abutment at ' + [v, h])
      }
  })
  test('The raised walk follows both surveyed edges and clears the plaza, near=' + near, () => {
    // Historical class-6 returns on 3097433c1. Sample both sides of
    // the central roof, clear of the higher narrow edge trim.
    for (const [u, north, south, h] of [
      [4, -17.52, -14.35, 38.58],
      [14, -17.39, -14.21, 38.51],
      [24, -17.22, -14.03, 38.37],
    ]) {
      for (const v of [north + 0.48, (north + south) / 2, south - 0.48]) {
        assert.ok(Math.abs(top(u, v) - h) < 0.16, 'roof at ' + [u, v])
        const bottom = hit(u, v, 33.5, up)
        assert.ok(bottom && Math.abs(bottom.point.y - 35) < 0.48, 'underside at ' + [u, v])
        const [x, z] = countyPoint(u, v)
        assert.ok(city.solid(x, 36.6, z))
        assert.ok(!city.solid(x, 33.9, z))
      }
      for (const v of [north - 0.65, south + 0.65]) {
        const [x, z] = countyPoint(u, v)
        assert.ok(!city.solid(x, 36.6, z), 'overwide collision at ' + [u, v])
      }
    }
  })
  test('Skywalk roof turns and steps down at the courthouse end, near=' + near, () => {
    for (const [u, v, h] of [
      [28, -15.5, 39.8],
      [29, -13, 39.8],
      [29, -7, 37.65],
      [34, -8, 37.65],
      [37, -8, 42.25],
    ]) {
      const y = top(u, v)
      assert.ok(Math.abs(y - h) < 0.34, 'east return at ' + [u, v, y])
    }
    // Continuous roof coverage from the midspan around the bend.
    for (let i = 0; i <= 40; i++) {
      assert.ok(top(23 + i * 0.15, -15.7) > 37.4)
      assert.ok(top(29, -15.7 + i * 0.19) > 37.1)
      assert.ok(top(29 + i * 0.2, -8.1) > 37.1)
    }
  })
}
