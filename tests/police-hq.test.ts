import { strict as assert } from 'node:assert'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { signedArea, inside } from '../src/siteFrame'
import { policeHq } from '../src/policeHq'
import { guardedStreets } from '../src/guardedStreets'
import { hasGuarded, guardedGround } from '../src/guardedGround'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { courtsPoint, floor } from '../src/civilCourtsPlan'
import {
  annexRoof,
  courtRoof,
  deckLevels,
  deckRise,
  eastSteps,
  fence,
  garageEast,
  garageWest,
  gate,
  inPolice,
  northSteps,
  patrolRoof,
  policeGarage,
  policeHqPlates,
  policeId,
  policeLamps,
  policePoint,
  policePosts,
  policeRings,
  terrace,
  towerRoof,
} from '../src/policeHqPlan'
import { parkingInterior } from '../src/parkingInterior'
import { policeYard, stalls } from '../src/policeYard'
import { floodBrick, floodPool, floodWall } from '../src/windowGrid'
import type { Point } from '../src/world'
import { building, check, put, visit, walk, world } from './guardedWalk'

const city = new City(world),
  frame = { point: policePoint, local: inPolice },
  down = new Vector3(0, -1, 0)
const model = (id: string, near: boolean) => {
  const g = new Batch(),
    light = new Batch()
  policeHq(building(id), g, city.ground, near, 0.4, light)
  return { g, light }
}
test('Headquarters and both garages are sound, bounded meshes at both distances', () => {
  for (const [id, near, most] of [
    [policeId, true, 12200],
    [policeId, false, 3800],
    [policeGarage, true, 3900],
    [policeGarage, false, 800],
  ] as const) {
    const { g, light } = model(id, near)
    check(g, most, id + near)
    check(light, 180, id + near + ' lamps')
  }
})
test('The named volumes tile the City outline without gaps', () => {
  const b = building(policeId),
    { inset, join, canopy, towerFoot, ...rings } = policeRings(b)
  const area = Object.values(rings).reduce((sum, ring) => sum + Math.abs(signedArea(ring)), 0),
    whole = Math.abs(signedArea(b.p))
  assert.ok(Math.abs(area - whole) < whole * 0.002, [area, whole].join())
  const foot = Math.abs(signedArea(canopy)) + Math.abs(signedArea(towerFoot))
  assert.ok(Math.abs(foot - Math.abs(signedArea(rings.tower))) < 0.05)
  assert.ok(inset(join, 0)[0] === join[0])
  for (const id of [policeId, policeGarage])
    for (const [ring, low, top] of policeHqPlates(building(id))) {
      assert.ok(signedArea(ring) < 0)
      assert.ok(top > (low ?? 11))
    }
})
test('Roofs stand at the flight heights in the model and underfoot', () => {
  for (const near of [true, false]) {
    const bvh = new MeshBVH(model(policeId, near).g.geo())
    for (const [u, v, y] of [
      [10, 20, towerRoof],
      [-16, 7, annexRoof],
      [-14, 50, courtRoof],
      [-76, 32, garageWest],
      [-56, 32, garageEast],
      [-92, 20, patrolRoof],
    ]) {
      const [x, z] = policePoint(u, v),
        hit = bvh.raycastFirst(new Ray(new Vector3(x, 60, z), down), DoubleSide)!
      assert.ok(Math.abs(hit.point.y - y) < 0.05, [u, v, hit.point.y, y].join())
      assert.ok(Math.abs(city.roofTop(x, z, 60)!.y - y) < 0.01, [u, v].join())
    }
  }
})
test('The entrance court and its steps are drawn where feet stand', () => {
  const bvh = new MeshBVH(model(policeId, true).g.geo())
  for (const [u, v] of [
    [7, 4],
    [12, 9],
    [6, 0.2],
    [6, -1.4],
    [10.6, -0.6],
    [20.6, 8.8],
    [21.7, 9.6],
  ]) {
    const [x, z] = policePoint(u, v),
      y = city.ground(x, z)
    assert.ok(!city.blocked(x, z, 0.3), 'blocked at ' + [u, v])
    const hit = bvh.raycastFirst(new Ray(new Vector3(x, y + 1.3, z), down), DoubleSide)
    assert.ok(hit && Math.abs(hit.point.y - y) < 0.17, [u, v, y, hit?.point.y].join())
  }
  assert.equal(city.ground(...policePoint(8, 5)), terrace)
})
test('A visitor can climb both flights to the doors and circle the block', async () => {
  const sim = await visit(policePosts())
  const doors: Point = [7.6, 9.4]
  put(sim, frame, [7.2, -4.4])
  assert.equal(walk(sim, frame, [[7.2, northSteps.foot], [7, 2], doors]), undefined)
  assert.ok(Math.abs(sim.state.players.visitor.y - terrace) < 0.05)
  assert.equal(walk(sim, frame, [[12.6, 9.4], [19, 9.4], [eastSteps.foot + 0.4, 9.4], [26, 10]]), undefined)
  // South along the frontage road, west on Seventh and back beside the creek.
  assert.equal(walk(sim, frame, [[26.4, 40], [26.4, 80], [20, 85], [0, 85], [-40, 85], [-75, 85]]), undefined)
  put(sim, frame, [26, -3.6])
  assert.equal(walk(sim, frame, [[14, -4.9], [-20, -4], [-38, -4], [-46, -4], [-80, -4]]), undefined)
})
test('The rolling gate leaves a way into the yard and the fence does not', async () => {
  const sim = await visit(policePosts())
  const u = (gate.u + gate.U - gate.open) / 2
  put(sim, frame, [u, 66])
  assert.equal(walk(sim, frame, [[u, gate.v], [u, 50]]), undefined)
  for (const [from, to] of [
    [[9.5, 66], [9.5, 50]],
    [[18, 66], [18, 50]],
    [[27, 40], [18, 40]],
  ] as [Point, Point][]) {
    put(sim, frame, from)
    assert.ok(walk(sim, frame, [to]), 'walked through the fence towards ' + to)
  }
  assert.ok(fence.flat().length > 8)
})
test('The fitted garage opens through its own wall on Eighth', () => {
  const site = parkingSites.find((p) => p.id === policeId)!
  const outline = building(policeId).p
  const at = (u: number, v: number) => parkingPoint(site, u, v)
  // The mouth is at the wall; just inside is garage, just outside is not.
  assert.ok(inside(...at(site.gate, 1.5), outline))
  assert.ok(!inside(...at(site.gate, -1.5), outline))
  for (const v of [0.6, site.length - 0.6]) for (const u of [-site.width / 2 + 0.6, site.width / 2 - 0.6]) assert.ok(inside(...at(u, v), outline), [u, v].join())
  assert.ok(Math.abs(site.base - city.ground(...at(site.gate, -1))) < 0.7)
})
test('Street fits keep their junction ends and leave the simulation alone', () => {
  const before = JSON.stringify(world.roads),
    after = guardedStreets(world)
  assert.equal(JSON.stringify(world.roads), before)
  const changed = after.roads.filter((r, i) => r !== world.roads[i])
  assert.deepEqual(changed.map((r) => r.name).sort(), ['N IH 35 SVRD SB', 'W 17TH ST'])
  for (const road of changed) {
    const old = world.roads[after.roads.indexOf(road)]
    assert.deepEqual([road.p[0], road.p.at(-1)], [old.p[0], old.p.at(-1)])
    assert.equal(road.p.length, 4)
  }
  assert.ok(hasGuarded(world))
  assert.equal(guardedGround(0, 0, 12.34), 12.34)
})
test('Older saves stand on the new steps and plaza; ids and order do not change', async () => {
  const sim = await createSim(world, ['court', 'police', 'garage', 'bystander'])
  const ids = sim.state.zombies.map((z) => z.id),
    { seed, serial } = sim.state
  const old = JSON.parse(sim.save())
  delete old.guardedRevision
  const place = (name: string, [x, z]: Point, y: number, roof = '') =>
    Object.assign(old.state.players[name], { x, z, y, vy: 0, roof, inside: '' })
  place('court', courtsPoint(-12, 0), 35.3)
  place('police', policePoint(8, 5), 12.7)
  const site = parkingSites.find((p) => p.id === policeId)!
  place('garage', policePoint(-14, 50), 13, 'parking:' + policeId)
  const other = JSON.stringify(old.state.players.bystander)
  sim.load(JSON.stringify(old))
  const p = sim.state.players
  assert.equal(p.court.y, floor)
  assert.equal(p.police.y, terrace)
  const seat = parkingPoint(site, site.gate, 3.8)
  assert.ok(Math.hypot(p.garage.x - seat[0], p.garage.z - seat[1]) < 0.01)
  assert.ok(p.garage.y >= site.base - 0.5 && p.garage.y < site.base + 1)
  assert.equal(JSON.stringify(p.bystander), other)
  assert.deepEqual(sim.state.zombies.map((z) => z.id), ids)
  assert.deepEqual([sim.state.seed, sim.state.serial], [seed, serial])
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
})

test('The garage openings line up with the decks players can enter, and show them', () => {
  const site = parkingSites.find((p) => p.id === policeId)!
  assert.deepEqual(deckLevels, Array.from({ length: site.levels }, (_, k) => +(site.base + k * site.rise).toFixed(2)))
  assert.equal(deckRise, site.rise)
  const { g } = model(policeId, true)
  parkingInterior(site, g, new Batch(), city.ground, true)
  const tree = new MeshBVH(g.geo())
  // Level sight lines from outside the west wall, at eye height on each deck.
  for (const deck of deckLevels) {
    let open = 0
    for (let v = 20; v < 60; v += 0.5) {
      const [x, z] = policePoint(-84, v),
        [X, Z] = policePoint(-74, v)
      const ray = new Ray(new Vector3(x, deck + 1.5, z), new Vector3(X - x, 0, Z - z).normalize())
      if ((tree.raycastFirst(ray, DoubleSide)?.distance ?? 99) > 5) open++
    }
    assert.ok(open > 40, 'only ' + open + ' of 80 sight lines enter the deck at ' + deck)
  }
})
test('The yard is street asphalt just above the grade, with its stops and lamps clear of the drive', () => {
  for (const near of [true, false]) {
    const road = new Batch()
    policeYard(road, city.ground, near)
    check(road, near ? 1500 : 60, 'yard')
    for (let i = 0; i < road.pos.length; i += 3) {
      const lift = road.pos[i + 1] - city.ground(road.pos[i], road.pos[i + 2])
      assert.ok(lift > 0.04 && lift < 0.07, 'paving floats by ' + lift)
      // Above 900 the asphalt would read a coordinate as a traffic lane.
      assert.ok(road.uv[(i / 3) * 2] < 900)
    }
  }
  const inDrive = (u: number, v: number) => u > gate.u - 0.4 && u < gate.U + 0.4 && v > 40 && v < 88
  for (const [u, v] of stalls) assert.ok(!inDrive(u, v) && !inDrive(u + 0.9, v) && !inDrive(u - 0.9, v))
  // A pole adds no obstacle of its own, so it has to stand in the fence.
  for (const { at: [u, v], pole } of policeLamps) {
    assert.ok(!inDrive(u, v))
    if (!pole) continue
    const gap = Math.min(...fence.flatMap((line) => line.slice(1).map(([U, V], i) => {
      const [a, b] = line[i],
        t = Math.max(0, Math.min(1, ((u - a) * (U - a) + (v - b) * (V - b)) / ((U - a) ** 2 + (V - b) ** 2)))
      return Math.hypot(u - a - (U - a) * t, v - b - (V - b) * t)
    })))
    assert.ok(gap < 0.15, 'a lamp pole stands ' + gap + ' m from the fence')
  }
})
test('Walls and floors lit at night stay inside the ranges the shader reserves', () => {
  for (const near of [true, false]) {
    const { g } = model(policeId, near)
    let brick = 0,
      pool = 0
    for (let i = 0; i < g.uv.length; i += 2) {
      const u = g.uv[i]
      if (u < 14000) continue
      assert.ok(u < 18000)
      if (u >= floodBrick && u < 16000) brick++
      else if (u >= floodPool - 40) pool++
      else assert.ok(u >= floodWall - 0.01 && u < 17000, 'stray ' + u)
    }
    assert.ok(brick > 20 && pool > 20)
  }
})
