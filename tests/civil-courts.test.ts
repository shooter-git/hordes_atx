import { strict as assert } from 'node:assert'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { signedArea } from '../src/siteFrame'
import { civilCourts } from '../src/civilCourts'
import {
  civilCourtsPlates,
  coreDeck,
  bumpTop,
  courtsId,
  courtsPlaza,
  courtsPoint,
  courtsPosts,
  courtsTrees,
  floor,
  inCourts,
  peak,
  plantTop,
  soffit,
  stair,
  steps,
  wings,
} from '../src/civilCourtsPlan'
import { building, check, put, visit, walk, world } from './guardedWalk'

const city = new City(world),
  frame = { point: courtsPoint, local: inCourts },
  down = new Vector3(0, -1, 0)
const model = (id: string, near: boolean) => {
  const g = new Batch(),
    light = new Batch()
  civilCourts(building(id), g, city.ground, near, 0.4, light)
  return { g, light }
}
test('The courts and their plaza are sound, bounded meshes at both distances', () => {
  for (const [id, near, most] of [
    [courtsId, true, 11600],
    [courtsId, false, 4000],
    [courtsPlaza, true, 6000],
    [courtsPlaza, false, 1400],
  ] as const) {
    const { g, light } = model(id, near)
    check(g, most, id + near)
    check(light, 600, id + near + ' lamps')
  }
})
test('The parking sign stands in front of the wall over the garage mouth', () => {
  const bvh = new MeshBVH(model(courtsPlaza, true).g.geo()),
    [x, z] = courtsPoint(-90, -9.1),
    [X, Z] = courtsPoint(-80, -9.1)
  const at = (y: number) => {
    const hit = bvh.raycastFirst(new Ray(new Vector3(x, y, z), new Vector3(X - x, 0, Z - z).normalize()), DoubleSide)!
    return inCourts(hit.point.x, hit.point.z)[0]
  }
  assert.ok(at(36.9) < at(35.9) - 0.05)
})
test('Every solid turns outwards and has thickness', () => {
  for (const id of [courtsId, courtsPlaza])
    for (const [ring, low, top] of civilCourtsPlates(building(id))) {
      assert.ok(signedArea(ring) < 0)
      assert.ok(top > (low ?? 30), JSON.stringify({ low, top }))
    }
})
test('Roofs meet the City and flight heights in the model and underfoot', () => {
  for (const near of [true, false]) {
    const bvh = new MeshBVH(model(courtsId, near).g.geo())
    for (const [u, v, y] of [
      [-15, -30, plantTop],
      [-28, -20, peak],
      [-41, -30, coreDeck],
      [-34, 5, wings],
      [-41, -56, bumpTop - 0.05],
    ]) {
      const [x, z] = courtsPoint(u, v),
        hit = bvh.raycastFirst(new Ray(new Vector3(x, 140, z), down), DoubleSide)!
      assert.ok(Math.abs(hit.point.y - y) < 0.25, [u, v, hit.point.y, y].join())
      assert.ok(Math.abs(city.roofTop(x, z, 140)!.y - y) < 0.01)
    }
  }
  assert.ok(Math.abs(peak - (271.62 * 0.3048 + 26.05)) < 0.02)
})
test('The porch is open under the overhang, and paving lies where feet do', () => {
  const meshes = [courtsId, courtsPlaza].map((id) => new MeshBVH(model(id, true).g.geo()))
  for (const [u, v] of [
    [-12, 0],
    [-30, 1.5],
    [-12, -4],
    [-3.6, -6],
    [-11, 6.4],
    [-11, 9.1],
    [-3.6, -14],
    [-3.6, -30],
    [-81, -22],
    [-66, -45],
    [-47, -40],
    [-75, 3],
    [-58, -33],
  ]) {
    const [x, z] = courtsPoint(u, v),
      y = city.ground(x, z)
    assert.ok(!city.blocked(x, z, 0.36), 'blocked at ' + [u, v])
    assert.ok(!city.solid(x, y + 1.7, z), 'no headroom at ' + [u, v])
    const hits = meshes.map((m) => m.raycastFirst(new Ray(new Vector3(x, y + 1.2, z), down), DoubleSide)?.point.y ?? -1)
    assert.ok(Math.abs(Math.max(...hits) - y) < 0.2, [u, v, y, ...hits].join())
  }
  const [x, z] = courtsPoint(-12, 0)
  assert.equal(city.ground(x, z), floor)
  assert.ok(city.solid(x, soffit + 1, z))
})
test('Paving at the foot of the plaza walls lies on the street, with no spikes', () => {
  const bvh = new MeshBVH(model(courtsId, true).g.geo())
  let seen = 0
  for (const [u, v, U, V] of [
    [-91, -78, -84.2, 10],
    [-78, 8.6, -44.2, 14.6],
    [-50.8, 4.9, -44.2, 11],
    [-82, -78, -2, -75],
  ])
    for (let a = u; a <= U; a += 0.9)
      for (let b = v; b <= V; b += 0.9) {
        const [x, z] = courtsPoint(a, b),
          y = city.ground(x, z),
          hit = bvh.raycastFirst(new Ray(new Vector3(x, 50, z), down), DoubleSide)
        // Beds and benches stand within their own height of the walk.
        if (hit && ++seen) assert.ok(hit.point.y > y - 0.1 && hit.point.y < y + 1.15, [a, b, y, hit.point.y].join())
      }
  assert.ok(seen > 700)
})
test('A visitor can climb to the doors, take the ramp and circle the block', async () => {
  const sim = await visit(courtsPosts())
  put(sim, frame, [-10.5, 13])
  assert.equal(walk(sim, frame, [[-11, steps.foot], [-11, steps.v], [-12, -3], [-12.6, -5.6]]), undefined)
  const p = sim.state.players.visitor
  assert.ok(Math.abs(p.y - floor) < 0.05)
  // From the doors down the walk beside the lobby, then once round.
  assert.equal(walk(sim, frame, [[-7.6, -4], [-7, -6.8], [-3.6, -6.8], [-3.6, -9], [-3.6, -38.6], [0.9, -38.6], [0.9, -40]]), undefined)
  assert.equal(
    walk(sim, frame, [[0.8, -74.8], [-40, -74.8], [-85, -75], [-86.5, -60], [-86.5, -20], [-86.5, 9.4], [-60, 10.2], [-30, 12.6], [-1, 12.9], [1.7, 12.9], [1.7, -3], [0.9, -40]]),
    undefined
  )
})
test('The street stair and the porch both reach the plaza', async () => {
  const sim = await visit(courtsPosts())
  put(sim, frame, [-81, -14.5])
  assert.equal(walk(sim, frame, [[-81, stair.v], [-81, -30.2], [-77.8, -30.2], [-67, -41], [-46, -40]]), undefined)
  assert.ok(Math.abs(sim.state.players.visitor.y - floor) < 0.05)
  assert.equal(walk(sim, frame, [[-46.4, 1.5], [-42, 1.5], [-12, 0]]), undefined)
})
test('Railings and the glass still stop a walker', async () => {
  const sim = await visit(courtsPosts())
  for (const [from, to] of [
    [[-12, 0], [-12, -14]],
    [[-3.6, -20], [1, -20]],
    [[-81, -20], [-77, -20]],
    [[-60, 6], [-60, 12]],
    [[-77, -10], [-86, -10]],
  ] as [[number, number], [number, number]][]) {
    put(sim, frame, from)
    assert.ok(walk(sim, frame, [to]), 'walked through a wall towards ' + to)
  }
})
test('New trees stand in soil or paving, clear of walls and doors', () => {
  for (const [u, v] of courtsTrees) {
    const [x, z] = courtsPoint(u, v)
    assert.ok(!(u > -44 && u < -0.5 && v > -74 && v < 11.6), 'inside the building ' + [u, v])
    assert.ok(Number.isFinite(city.ground(x, z)))
    assert.ok(Math.hypot(u + 12, v - 8) > 5)
  }
})
