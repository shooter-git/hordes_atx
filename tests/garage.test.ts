import { squareTrees } from '../src/wooldridge'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { corridor } from '../src/corridor'
import {
  garagePoint,
  deckHeight,
  driveCuts,
  garageWalk,
  garageTop,
  inGarage,
  slab,
  countyGarage,
  westY,
} from '../src/garagePlan'
import { createSim } from '../src/sim'
import type { World } from '../src/world'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
city.addAccess()
const b = w.buildings.find((b) => b.id === countyGarage)!
const room = city.access.find((r) => r.id === countyGarage)!
function place(u: number, v: number, y: number) {
  const [x, z] = garagePoint(u, v)
  return { x, z, y }
}
test('county garage ramps, walls and stair roofs agree with the survey at both distances', () => {
  for (const near of [true, false]) {
    const batch = new Batch()
    assert.ok(corridor(b, batch, new Batch(), room.y, city.ground, near))
    const mesh = batch.mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const [u, v, y] of [
      [-24, -8, 41.29],
      [-24, 8, 41.29],
      [-11, -8, 41.066],
      [-11, 8, 41.64],
      [12, -8, 40.071],
      [12, 8, 42.585],
      [23, -8, 39.77],
      [23, 8, 42.77],
      [0, 0, 44.81],
      [3, 0, 43.96],
      [29, -14, 45.46],
      [29, -5, 42.77],
      [23, 1.28, 43.82],
    ]) {
      const [x, z] = garagePoint(u, v)
      ray.ray.origin.set(x, 60, z)
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(
        hit && Math.abs(hit.point.y - y) < 0.035,
        JSON.stringify({ u, v, y, near, hit: hit?.point.y })
      )
      assert.ok(Math.abs(garageTop(x, z) - y) < 0.015)
    }
  }
  assert.ok(Math.abs(room.roofY - westY) < 0.001)
  assert.ok(city.visible(place(-12, -8, 42.9), place(17, -8, 42.2), countyGarage))
  assert.ok(!city.visible(place(-10, 0, 43), place(12, 0, 43), countyGarage))
  assert.ok(!city.visible(place(22, -8, 41.5), place(22, 9, 44.25), countyGarage))
  for (const [u, v] of [
    [1, 1],
    [19, 1.2],
    [-17.89, 18.59],
    [9.4, 1.7],
    [0, -19.6],
  ])
    assert.equal(garageWalk(...garagePoint(u, v)), undefined)
  // The northeast stair's top flights, the raised pad they reach and the north
  // roof running on beneath it.
  assert.ok(Math.abs(garageWalk(...garagePoint(30.5, -15))! - 41.695) < 0.002)
  assert.ok(Math.abs(garageWalk(...garagePoint(29.2, -15), 34.6)! - 34.716) < 0.002)
  assert.equal(garageWalk(...garagePoint(29.5, -5)), 42.77)
  assert.equal(garageWalk(...garagePoint(29.5, -5), 39.8), 39.77)
})
test('county garage access returns to the street and both directions of each ramp retain foot contact', async () => {
  const sim = await createSim(w, ['visitor'])
  const p = sim.state.players.visitor
  sim.state.zombies = []
  Object.assign(p, room.door)
  assert.ok(!sim.prompt(p.id).includes('Enter'))
  for (let i = 0; i < 95; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: Math.PI + 0.312 } })
  assert.equal(p.inside, '')
  assert.equal(p.roof, b.id)
  assert.ok(Math.abs(p.y - deckHeight(-4.695, false, 5)) < 0.001)
  for (let i = 0; i < 95; i++) sim.step({ visitor: { forward: 1, sprint: true, yaw: 0.312 } })
  assert.equal(p.roof, '')
  assert.ok(Math.hypot(p.x - room.door.x, p.z - room.door.z) < 0.001)
  Object.assign(p, { x: room.roofX, z: room.roofZ, y: room.roofY, roof: b.id })
  assert.ok(!sim.prompt(p.id).includes('lobby'))
  for (const side of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const start = dir < 0 ? 24 : -24
      Object.assign(p, place(start, 8 * side, slab(start, side > 0)))
      for (let i = 0; i < 316; i++) {
        sim.step({ visitor: { forward: 1, sprint: true, yaw: 0.312 + (dir * Math.PI) / 2 } })
        assert.equal(p.vy, 0)
        assert.equal(p.y, garageWalk(p.x, p.z))
      }
      const [u, v] = inGarage(p.x, p.z)
      assert.ok(u * dir > 23.8 && Math.abs(v - side * 8) < 0.01)
    }
    Object.assign(p, place(16, side * 4, slab(16, side > 0)))
    for (let i = 0; i < 70; i++) sim.step({ visitor: { forward: side, sprint: true, yaw: 0.312 } })
    assert.ok((inGarage(p.x, p.z)[1] - 1.18) * side > 0.57)
  }
})
test('garage saves preserve reachable occupants and loot on the physical ramp', async () => {
  const sim = await createSim(w, ['visitor'])
  assert.ok(sim.state.zombies.some((z) => z.roof === countyGarage))
  assert.ok(!sim.state.zombies.some((z) => z.inside === countyGarage))
  sim.state.zombies = []
  Object.assign(sim.state.players.visitor, { x: room.x, y: room.y, z: room.z, inside: countyGarage })
  const pick = sim.state.pickups.find((a) => a.name === 'Pistol') ?? sim.state.pickups[0]
  Object.assign(pick, { x: room.x, y: room.y, z: room.z, inside: countyGarage, name: 'Pistol' })
  sim.load(sim.save())
  const p = sim.state.players.visitor
  assert.equal(p.inside, '')
  assert.equal(p.roof, countyGarage)
  assert.equal(p.y, deckHeight(-5, false, 5))
  assert.equal(sim.prompt(p.id), 'Take Pistol')
  sim.step({ visitor: { use: true } })
  assert.ok(!sim.state.pickups.some((a) => a.id === pick.id))
  sim.load(sim.save())
  assert.deepEqual(sim.state.players.visitor, p)
})

test('prior garage saves move to the landing once and retain jump velocity and the second player', async () => {
  const sim = await createSim(w, ['visitor', 'friend'])
  const friend = { ...sim.state.players.friend }
  for (const jump of [0, 0.54, 1.04]) {
    Object.assign(sim.state.players.visitor, {
      x: room.x + 3.5,
      z: room.z - 3.8,
      y: room.y + 27.3 + jump,
      roof: b.id,
      vy: jump ? -0.4 : 0,
    })
    sim.load(sim.save())
    const p = sim.state.players.visitor
    assert.equal(p.x, room.roofX + 3.5)
    assert.equal(p.z, room.roofZ - 3.8)
    assert.ok(Math.abs(p.y - westY - jump) < 1e-8)
    assert.equal(p.vy, jump ? -0.4 : 0)
    sim.load(sim.save())
    assert.deepEqual(sim.state.players.visitor, p)
    assert.deepEqual(sim.state.players.friend, friend)
  }
})

test('four unobstructed driveway cuts continue into the garage from surveyed pavement', () => {
  const [u, v] = inGarage(room.door.x, room.door.z)
  assert.ok(Math.abs(u + 4.695) < 0.01 && Math.abs(v + 21.4) < 0.01)
  assert.equal(city.blocked(room.door.x, room.door.z, 0.5), false)
  for (const near of [true, false]) {
    const batch = new Batch()
    corridor(b, batch, new Batch(), room.y, city.ground, near)
    const mesh = batch.mesh()
    for (const { id, a, b, north } of driveCuts) {
      const t = (a + b) / 2
      const [x, z] = north ? garagePoint(t, -21.75) : garagePoint(33.44, t)
      const [X, Z] = north ? garagePoint(t, -19.75) : garagePoint(31.44, t)
      const ray = new Raycaster(
        new Vector3(x, city.ground(X, Z) + 1.48, z),
        new Vector3(X - x, 0, Z - z).normalize()
      )
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(hit && hit.distance > 12, JSON.stringify({ near, id, d: hit?.distance }))
    }
  }
})

test('San Antonio shows four continuous bands and an open stair at the northeast corner', () => {
  for (const near of [true, false]) {
    const batch = new Batch()
    corridor(b, batch, new Batch(), room.y, city.ground, near)
    const mesh = batch.mesh()
    for (const v of [-14.6, -4.5, 5.4, 14.72]) {
      const [x, z] = garagePoint(33.44, v)
      const [X, Z] = garagePoint(31.44, v)
      const probe = (y: number) => {
        const ray = new Raycaster(new Vector3(x, y, z), new Vector3(X - x, 0, Z - z).normalize())
        return ray.intersectObject(mesh)[0]?.distance ?? Infinity
      }
      for (const h of [33.3, 36.3, 39.44, 42.66]) {
        assert.ok(Math.abs(probe(h) - 2) < 0.1, JSON.stringify({ near, v, h, d: probe(h) }))
      }
      for (const h of [31.8, 35, 38.21, 41.37]) {
        assert.ok(probe(h) > 2.3, JSON.stringify({ near, v, h, d: probe(h) }))
      }
    }
  }
  assert.ok(Math.abs(city.ground(...garagePoint(32.5, -1.5)) - 30.57) < 0.02)
  assert.ok(Math.abs(city.ground(...garagePoint(37.62, 7)) - 30.31) < 0.02)
})
test('San Antonio keeps both garage trees off the road and clears the four surveyed curb ends', () => {
  const display = profileStreets(clearRoads(w), w)
  const street = display.roads[262]
  assert.equal(street.name, 'SAN ANTONIO ST')
  assert.equal(street.w, 12.16)
  assert.equal(w.roads[262].w, 11)
  assert.deepEqual(street.p, w.roads[262].p)
  for (const drive of driveCuts.slice(2))
    for (const v of drive.mouth) {
      assert.ok(!inLane(display, ...garagePoint(37.32, v)))
      assert.ok(inLane(display, ...garagePoint(37.68, v)))
    }
  for (const [i, height] of [
    [4732, 12],
    [4733, 8.5],
  ]) {
    const [x, z] = w.trees![i]
    // The big tree by the stair stands back in its raised bed, still within
    // the spread of its own returns. The other keeps the City point.
    const reach = i === 4732 ? 3.7 : 0.08
    const matching = squareTrees.filter(([a, b]) => Math.hypot(a - x, b - z) < reach)
    assert.equal(matching.length, 1)
    assert.equal(matching[0][2], height)
    const [X, Z] = matching[0]
    assert.ok(!inLane(display, X, Z))
    assert.ok(city.blocked(X, Z))
  }
})

test('garage combat respects the sloping floors, bay jambs and divider at the lower levels', async () => {
  const sim = await createSim(w, ['walker'])
  const p = sim.state.players.walker
  const x = -4.695
  const onAisle = place(x, -8, deckHeight(x, false, 5))
  Object.assign(p, onAisle, { roof: countyGarage })
  sim.state.zombies = []
  const close = sim.spawn(place(x, -7, onAisle.y))
  close.roof = countyGarage
  for (let i = 0; i < 45; i++) sim.step({ walker: {} })
  assert.ok(p.hp < 100)
  assert.ok(sim.visible(place(x, -8, onAisle.y + 1), place(x, -2, onAisle.y + 1)))
  assert.ok(!sim.visible(place(x, -8, onAisle.y + 1), place(x, -8, onAisle.y + 4)))
  assert.ok(!sim.visible(place(x, -8, onAisle.y + 1), place(x, 8, onAisle.y + 1)))
  const [a, b] = garagePoint(-7.84, -17)
  assert.ok(sim.solid(a, onAisle.y + 1, b))
  assert.equal(garageWalk(a, b, onAisle.y, sim.ground), undefined)
  // A parked vehicle still cannot use a pedestrian-only collision override.
  assert.ok(sim.blocked(p.x, p.z, 1.8))
})
