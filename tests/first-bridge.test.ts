import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import {
  firstAt,
  firstStart,
  firstEnd,
  firstLength,
  firstLocal,
  firstRoadHalf,
  firstRoadY,
  firstWalk,
  firstWalkY,
} from '../src/firstPlan'
import { firstBridge } from '../src/firstBridge'
import { firstPiers } from '../src/firstSites'
import { firstStairD, firstStairs } from '../src/firstStairs'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
function across(s: number, d: number) {
  const { x, z, dx, dz } = firstAt(s)
  return { x: x + d * dz, z: z - d * dx }
}

test('Drake Bridge follows the South First alignment and locates road spawns on the crown', () => {
  const road = world.roads[1216]
  assert.equal(road.name, 'S 1ST ST')
  let s = 0
  for (const [i, [x, z]] of road.p.entries()) {
    if (i) s += Math.hypot(x - road.p[i - 1][0], z - road.p[i - 1][1])
    const p = firstAt(s)
    assert.ok(Math.hypot(p.x - x, p.z - z) < road.w / 2, [s, x, z, p.x, p.z].join())
    const spawn = city.road(p.x, p.z, road.name)
    assert.ok(Math.abs(spawn.y - p.y) < 0.25, [s, p.y, spawn.y].join())
  }
  assert.ok(Math.abs(s - firstLength) < 1)
  const mid = firstAt(125)
  assert.ok(Math.abs(mid.w - 29.6) < 0.8 && Math.abs(mid.y - 9.54) < 0.2)
  for (const side of [-1, 1] as const) {
    assert.ok(Math.abs(firstWalkY(125, side) - 7.4) < 0.2)
  }
  assert.ok(Math.abs(mid.w / 2 - firstRoadHalf(125) - firstWalk) < 0.2)
})

test('traffic lanes and both lower walks stay continuous in either direction', () => {
  for (const side of [-1, 1] as const)
    for (const reverse of [false, true])
      for (const lane of [1.53, 4.59, 7.65, 10.5, 0]) {
        let previous: number | undefined
        const n = Math.ceil((firstEnd - firstStart) / 0.2)
        for (let i = 0; i <= n; i++) {
          const s = firstStart + (firstEnd - firstStart) * (reverse ? 1 - i / n : i / n)
          const d = side * (lane || firstRoadHalf(s) + firstWalk / 2)
          const { x, z } = across(s, d)
          const expected = lane ? firstRoadY(s, d) : firstWalkY(s, side)
          const y = city.ground(x, z, previous ?? expected)
          const label = [s, d, x, z, expected, y, previous].join()
          assert.ok(!city.wet(x, z) && !city.blocked(x, z), label)
          assert.ok(Math.abs(y - expected) < 0.1, label)
          if (previous !== undefined) assert.ok(Math.abs(previous - y) < 0.14, label)
          previous = y
        }
      }
})

// Intersections of the City trail centerlines with the two end chords.
// The northern crossing is behind station zero, in the Lavaca and Guadalupe fork.
const trails = [
  [1383, 5, 13, -738.082, 1214.361],
  [1521, 3, 12, -803.14, 1413.959],
] as const

test('the north and south Butler Trail crossings remain below traffic from both approaches', () => {
  for (const [index, start, end, x, z] of trails) {
    const route = world.roads[index]
    assert.ok(route.name?.includes('Butler'))
    const path = route.p.slice(start, end + 1)
    for (const points of [path, path.slice().reverse()]) {
      let y = 2
      for (let i = 1; i < points.length; i++) {
        const [a, b] = points[i - 1],
          [u, v] = points[i]
        const n = Math.ceil(Math.hypot(u - a, v - b) / 0.14)
        for (let j = 0; j <= n; j++) {
          const X = a + ((u - a) * j) / n,
            Z = b + ((v - b) * j) / n
          const floor = city.ground(X, Z, y)
          assert.ok(
            !city.blocked(X, Z) && !city.wet(X, Z) && floor > 0 && floor < 4,
            [index, X, Z, floor].join()
          )
          if (i > 1 || j > 0) assert.ok(Math.abs(floor - y) < 0.13, [index, X, Z, floor, y].join())
          y = floor
        }
      }
    }
    assert.ok(city.ground(x, z, 9) > city.ground(x, z, 2) + 4)
  }
})

test('walkway surfaces support feet and the bridge supports leave both trails clear', () => {
  const g = new Batch()
  firstBridge(g, new Batch())
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  function foot(s: number, d: number, expected: number) {
    const { x, z } = across(s, d)
    const y = city.ground(x, z, expected)
    ray.ray.origin.set(x, 20, z)
    const hits = ray.intersectObject(mesh).map((hit) => hit.point.y)
    assert.ok(
      hits.some((h) => Math.abs(h - y) < 0.1),
      [s, d, y, ...hits].join()
    )
    assert.ok(
      hits.every((h) => h < y + 0.2 || h > y + 1.9),
      [s, d, y, ...hits].join()
    )
  }
  for (const s of [54, 96, 125, 150])
    for (const side of [-1, 1] as const)
      for (const fraction of [0.33, 0.5, 0.67]) {
        foot(s, side * (firstRoadHalf(s) + fraction * firstWalk), firstWalkY(s, side))
      }
  for (const { side, profile, join } of firstStairs) {
    for (let i = 1; i < profile.length; i++) {
      const [a, y] = profile[i - 1],
        [b, h] = profile[i]
      // Sample between tread edges where the inclined collision surface
      // and the visible steps can differ by up to half a riser.
      const s = a + (b - a) * 0.43
      foot(s, firstStairD(s, side), y + (h - y) * 0.43)
    }
    const s = (join[0] + join[1]) / 2
    foot(s, side * (firstAt(s).w / 2 + 0.58), firstWalkY(s, side))
  }
  // Horizontal rays catch support columns which leave the simulated height unchanged.
  for (const [index, start, end] of trails) {
    const p = world.roads[index].p
    for (let i = start + 1; i <= end; i++) {
      const [x, z] = p[i - 1],
        [a, b] = p[i]
      const len = Math.hypot(a - x, b - z)
      ray.far = len
      ray.ray.direction.set(a - x, 0, b - z).normalize()
      for (const d of [-0.8, 0, 0.8]) {
        const X = x + (d * (b - z)) / len,
          Z = z - (d * (a - x)) / len
        ray.ray.origin.set(X, city.ground(X, Z, 2) + 1.25, Z)
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(!hit, [index, i, d, hit?.point.x, hit?.point.z].join())
      }
    }
  }
  mesh.geometry.dispose()
})

async function crossing() {
  const sim = await createSim(world, ['driver', 'walker'])
  sim.state.zombies = []
  sim.state.infiltration = false
  return sim
}

test('both south stairways connect the trail, bridge walks and outer ramps at a sprint', async () => {
  const sim = await crossing()
  const p = sim.state.players.walker
  function travel(path: { x: number; z: number; y: number }[]) {
    Object.assign(p, path[0], { vy: 0 })
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const length = Math.hypot(b.x - a.x, b.z - a.z)
      const distance = () => Math.hypot(b.x - p.x, b.z - p.z)
      // A runner can advance just over 15 cm per tick.
      for (let tick = 0; distance() > 0.08; tick++) {
        assert.ok(tick < length * 10 + 3, ['stuck', p.x, p.z, b.x, b.z].join())
        sim.step({ walker: { yaw: Math.atan2(b.x - p.x, p.z - b.z), forward: 1, sprint: true } })
        const expected = b.y + ((a.y - b.y) * distance()) / length
        assert.ok(Math.abs(p.y - expected) < 0.13, [p.x, p.z, p.y, expected].join())
      }
    }
  }
  assert.deepEqual(
    firstStairs.map((t) => t.side),
    [-1, 1]
  )
  for (const { side, profile, d, join } of firstStairs) {
    const path = profile.map(([s, y]) => ({ ...across(s, firstStairD(s, side)), y }))
    const s = (join[0] + join[1]) / 2
    const link = [
      { ...across(s, d), y: 7.11 },
      { ...across(s, side * (firstRoadHalf(s) + firstWalk / 2)), y: firstWalkY(s, side) },
    ]
    for (const route of [path, link]) {
      travel(route)
      travel(route.slice().reverse())
    }
  }
})

test('a sedan can drive the full span in both traffic directions', async () => {
  const sim = await crossing()
  const car = sim.state.vehicles.find((v) => v.name === 'Sedan')!
  const p = sim.state.players.driver
  sim.state.vehicles = [car]
  for (const sign of [-1, 1] as const) {
    const start = sign === 1 ? firstStart + 2 : firstEnd - 2
    const d = -sign * 4.59
    const { x, z } = across(start, d),
      { dx, dz, y } = firstAt(start)
    Object.assign(car, {
      x,
      z,
      y: city.ground(x, z, y),
      yaw: Math.atan2(dx * sign, -dz * sign),
      speed: 0,
      driver: p.id,
    })
    Object.assign(p, { x, z, y: car.y, vehicle: car.id })
    const hp = car.hp
    for (let i = 0; i < 1000; i++) {
      const { s } = firstLocal(car.x, car.z)
      if (sign === 1 ? s > firstEnd - 3 : s < firstStart + 3) break
      sim.step({ driver: { forward: 1 } })
      assert.ok(Math.abs(car.y - firstRoadY(s, d)) < 0.1, [s, car.y].join())
      assert.equal(p.y, car.y)
    }
    assert.equal(car.hp, hp)
    const end = firstLocal(car.x, car.z)
    assert.ok(sign === 1 ? end.s > firstEnd - 3 : end.s < firstStart + 3, [sign, end.s].join())
    assert.ok(Math.abs(end.d - d) < 0.05)
  }
})

test('a kayaker can dismount below bridge traffic, reload and continue across the lake', async () => {
  const sim = await crossing()
  const s = 103
  const { dx, dz, x, z, y, w } = firstAt(s)
  const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  sim.state.vehicles = [boat]
  const { walker, driver } = sim.state.players
  Object.assign(walker, { x, z, y })
  const start = across(s, -w / 2 - 4)
  Object.assign(boat, start, { y: 0, yaw: Math.atan2(dz, dx), speed: 0, driver: driver.id })
  Object.assign(driver, start, { y: 0, vehicle: boat.id })
  for (let i = 0; i < 360 && firstLocal(boat.x, boat.z).d < 0; i++) {
    sim.step({ driver: { forward: 1 } })
    assert.equal(boat.y, 0)
    assert.equal(driver.y, 0)
  }
  assert.ok(Math.hypot(boat.x - x, boat.z - z) < 0.15)
  assert.ok(city.water(x, z) && !city.wet(x, z))
  sim.step({ driver: { use: true } })
  assert.equal(driver.vehicle, '')
  assert.ok(driver.y < 0 && city.water(driver.x, driver.z))
  assert.ok(!sim.prompt(walker.id).includes('Kayak'))
  const save = sim.save()
  sim.load(save)
  sim.step()
  assert.ok(sim.state.players.driver.y < 0)
  assert.ok(Math.abs(sim.state.players.walker.y - y) < 0.15)
  const kayak = sim.state.vehicles[0]
  sim.step({ driver: { use: true } })
  assert.equal(sim.state.players.driver.vehicle, kayak.id)
  for (let i = 0; i < 360 && firstLocal(kayak.x, kayak.z).d < w / 2 + 3; i++) {
    sim.step({ driver: { forward: 1 } })
    assert.equal(kayak.y, 0)
  }
  assert.ok(firstLocal(kayak.x, kayak.z).d > w / 2 + 2)
})

test('the final railings separate the roadway, walks and outer ramps beyond the stair openings', async () => {
  const sim = await crossing()
  const p = sim.state.players.walker
  for (const { side, w } of firstStairs) {
    for (const ramp of [false, true])
      for (const direction of [-1, 1]) {
        const s = ramp ? 280 : firstEnd - 1
        const d = ramp ? firstStairD(s, side) : side * (firstRoadHalf(s) + firstWalk / 2)
        const radius = (ramp ? w : firstWalk) / 2
        const { x, z } = across(s, d)
        const { dx, dz } = firstAt(s)
        Object.assign(p, { x, z, y: city.ground(x, z), vy: 0 })
        const yaw = Math.atan2(dz * direction, dx * direction)
        for (let tick = 0; tick < 26; tick++) sim.step({ walker: { yaw, forward: 1, sprint: true } })
        const end = firstLocal(p.x, p.z)
        const distance = (end.d - d) * direction
        assert.ok(distance > 0.6 && distance < radius, [s, d, direction, end.s, end.d].join())
      }
  }
})

test('legacy swimmers and occupied kayaks clear new bridge piers and resume on water', async () => {
  const sim = await crossing()
  const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  sim.state.vehicles = [boat]
  const [a, b] = firstPiers.filter((s) => s > 20 && s < 150)
  const { dx, dz } = firstAt(a)
  const yaw = Math.atan2(dz, dx)
  // In the prior save format the lake was unobstructed at both positions.
  Object.assign(boat, across(a, 0), { y: 0, yaw, speed: 0, driver: 'driver' })
  Object.assign(sim.state.players.driver, across(a, 0), { y: 0, vehicle: boat.id })
  Object.assign(sim.state.players.walker, across(b, 0), { y: -0.7 })
  const legacy = JSON.parse(sim.save())
  delete legacy.firstRevision
  sim.load(JSON.stringify(legacy))
  const { walker, driver } = sim.state.players
  const kayak = sim.state.vehicles[0]
  assert.equal(driver.vehicle, kayak.id)
  assert.equal(driver.x, kayak.x)
  assert.equal(driver.z, kayak.z)
  for (const [body, s] of [
    [kayak, a],
    [walker, b],
  ] as const) {
    const { x, z } = firstAt(s)
    assert.ok(city.water(body.x, body.z) && Math.hypot(body.x - x, body.z - z) < 5)
  }
  const startBoat = firstLocal(kayak.x, kayak.z)
  const startSwim = firstLocal(walker.x, walker.z)
  for (let i = 0; i < 60; i++) {
    sim.step({ driver: { forward: 1 }, walker: { forward: 1, yaw } })
    assert.equal(driver.y, 0)
    assert.equal(kayak.y, 0)
    assert.ok(walker.y < 0)
  }
  assert.ok(firstLocal(kayak.x, kayak.z).d > startBoat.d + 1)
  assert.ok(firstLocal(walker.x, walker.z).d > startSwim.d + 1)
})
