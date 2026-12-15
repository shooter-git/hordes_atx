import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { creekCrossings, isCreekSpan } from '../src/creekSpans'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { riverBridge } from '../src/riverBridges'
import { riverPiers } from '../src/riverSites'
import { riverPlans, riverFor, riverAt, riverLocal, type RiverPlan } from '../src/riverPlan'
import { createSim } from '../src/sim'
import type { World, Point } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

// The City road segments extend beyond the physical structures.
// Length, overall width and curb spacing below are in TxDOT feet.
const measures = {
  lamar: { length: 659, width: 51, road: 41.2, ids: [1298] },
  congress: { length: 954, width: 81.2, road: 60, ids: [124, 70] },
}
test('Lamar and Congress match the surveyed structure lengths and road widths', () => {
  assert.deepEqual(riverPlans.map((p) => p.id).sort(), ['congress', 'lamar'])
  for (const p of riverPlans) {
    const ref = measures[p.id]
    assert.ok(Math.abs(p.deckEnd - p.deckStart - ref.length * 0.3048) < 0.06)
    assert.ok(Math.abs(p.width - ref.width * 0.3048) < 0.06)
    assert.ok(Math.abs(2 * p.half - ref.road * 0.3048) < 0.06)
    assert.ok(p.start <= p.deckStart && p.end >= p.deckEnd)
    assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-5)
    const mid = (p.deckStart + p.deckEnd) / 2
    for (const sign of [-1, 1]) {
      const gutter = p.grade(mid, p.half * sign)
      const walk = p.grade(mid, (p.width / 2 + p.half) * sign * 0.5)
      assert.ok(walk > gutter + 0.15 && walk < gutter + 0.4)
      assert.ok(p.grade(mid, 0) > gutter)
    }
    for (const i of ref.ids) {
      const road = world.roads[i]
      assert.equal(riverFor(road)?.id, p.id)
      for (const [x, z] of road.p) {
        const { d } = riverLocal(p, x, z)
        assert.ok(Math.abs(d) < p.half, [p.id, x, z, d].join())
      }
    }
  }
})

// Clip western approaches at the playable boundary. Keep the actual
// City trail bends beneath the deck, including LAB under the first arch.

const roads = world.roads
const trails: { river: RiverPlan['id']; name: string; s: number; y: number; path: Point[] }[] = [
  { river: 'lamar', name: 'W Cesar Chavez', s: 0, y: 1.32, path: roads[1283].p.slice(2, 5) },
  {
    river: 'lamar',
    name: 'LAB',
    s: -8.18,
    y: 1.58,
    path: [[-1547, 902.71], ...roads[1555].p, roads[1491].p[1]],
  },
  {
    river: 'lamar',
    name: 'Butler north',
    s: 9.87,
    y: 1.42,
    path: [...roads[1375].p.slice(-3), ...roads[1367].p.slice(1)],
  },
  {
    river: 'lamar',
    name: 'Butler south',
    s: 179.6,
    y: 0.81,
    path: [...roads[1443].p.slice(-5), [-1637, 1071.7], [-1640, 1070.5]],
  },
  {
    river: 'congress',
    name: 'Butler north',
    s: 99.31,
    y: 3.38,
    path: [roads[1400].p[1], ...roads[1454].p, roads[1455].p.at(-2)!],
  },
  { river: 'congress', name: 'Butler south', s: 309.49, y: 2.08, path: roads[1421].p },
]

async function crossing() {
  const sim = await createSim(world, ['visitor'])
  sim.state.zombies = []
  sim.state.infiltration = false
  return sim
}
function sprint(
  sim: Awaited<ReturnType<typeof crossing>>,
  name: string,
  path: Point[],
  y: number,
  valid: (h: number) => boolean
) {
  const actor = sim.state.players.visitor
  for (const points of [path, path.slice().reverse()]) {
    const [[x, z]] = points
    Object.assign(actor, { x, z, y: city.ground(x, z, y), vy: 0 })
    for (let j = 1; j < points.length; j++) {
      const [u, v] = points[j]
      const distance = () => Math.hypot(actor.x - u, actor.z - v)
      const limit = distance() * 10 + 4
      for (let i = 0; distance() > 0.08; i++) {
        const prev = actor.y
        assert.ok(i < limit, [name, 'stuck', actor.x, actor.z, u, v].join())
        sim.step({ visitor: { yaw: Math.atan2(u - actor.x, actor.z - v), sprint: true, forward: 1 } })
        assert.ok(
          valid(actor.y) && Math.abs(actor.y - prev) < 0.16,
          [name, actor.x, actor.z, prev, actor.y].join()
        )
      }
    }
  }
}
for (const p of riverPlans) {
  const routes = trails.filter((t) => t.river === p.id)
  const walk = (p.width / 2 + p.half) * 0.5
  test(p.id + ' keeps feet on both raised walks and vehicles on the crown through each approach', () => {
    for (const sign of [-1, 1])
      for (const d of [-walk, -p.half * 0.7, 0, p.half * 0.7, walk]) {
        let prev: number | undefined
        const n = Math.ceil((p.end - p.start) / 0.18)
        for (let i = 0; i <= n; i++) {
          const s = p.start + (p.end - p.start) * (sign > 0 ? i / n : 1 - i / n)
          const { x, z, y } = riverAt(p, s, d)
          const h = city.ground(x, z, prev ?? y)
          const label = [s, d, x, z, h, y, prev].join()
          assert.ok(!city.blocked(x, z) && !city.wet(x, z), label)
          assert.ok(Math.abs(h - y) < 0.04, label)
          if (prev !== undefined) assert.ok(Math.abs(h - prev) < 0.1, label)
          prev = h
        }
      }
  })

  test(p.id + ' keeps paths beneath the deck passable at a sprint in both directions', async () => {
    const sim = await crossing()
    for (const { name, path, s, y } of routes) {
      const q = riverAt(p, s)
      const low = city.ground(q.x, q.z, y)
      assert.ok(Math.abs(low - y) < 0.32, [name, low, y].join())
      assert.ok(city.ground(q.x, q.z) - low > 3.5)
      sprint(sim, name, path, y, (h) => h > 0 && h < 4)
    }
  })

  test(p.id + ' walk meshes support the player and leave the paths below clear', () => {
    const g = new Batch()
    riverBridge(g, new Batch(), p)
    const mesh = g.mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const sign of [-1, 1])
      for (const fraction of [0.08, 0.23, 0.43, 0.63, 0.83, 0.93]) {
        const s = p.deckStart + fraction * (p.deckEnd - p.deckStart)
        const { x, z, y } = riverAt(p, s, sign * walk)
        ray.ray.origin.set(x, 25, z)
        const hits = ray.intersectObject(mesh).map((hit) => hit.point.y)
        assert.ok(
          hits.some((h) => Math.abs(h - y) < 0.1),
          [s, sign, y, ...hits].join()
        )
        assert.ok(
          hits.every((h) => h < y + 0.19 || h > y + 1.9),
          [s, sign, y, ...hits].join()
        )
      }
    for (const { name, path, y } of routes) {
      for (let i = 1; i < path.length; i++) {
        const [x, z] = path[i - 1],
          [u, v] = path[i]
        const l = Math.hypot(u - x, v - z)
        ray.far = l
        ray.ray.direction.set(u - x, 0, v - z).normalize()
        for (const d of [-0.6, 0, 0.6]) {
          const X = x + (d * (v - z)) / l,
            Z = z - (d * (u - x)) / l
          ray.ray.origin.set(X, city.ground(X, Z, y) + 1.45, Z)
          const hit = ray.intersectObject(mesh)[0]
          assert.ok(!hit, [name, i, d, hit?.point.x, hit?.point.z].join())
        }
      }
    }
    mesh.geometry.dispose()
  })

  test(p.id + ' supports driving the full crossing in both directions', async () => {
    const sim = await crossing()
    const driver = sim.state.players.visitor
    const car = sim.state.vehicles.find((v) => v.name === 'Sedan')!
    sim.state.vehicles = [car]
    for (const sign of [-1, 1]) {
      const s = sign > 0 ? p.start + 1 : p.end - 1
      const d = -sign * p.half * 0.5
      const start = riverAt(p, s, d)
      const hp = car.hp
      Object.assign(car, start, {
        yaw: Math.atan2(sign * p.dx, -sign * p.dz),
        speed: 0,
        driver: driver.id,
      })
      Object.assign(driver, start, { vehicle: car.id })
      const remaining = () => sign * ((sign > 0 ? p.end : p.start) - riverLocal(p, car.x, car.z).s)
      for (let i = 0; i < 1300 && remaining() > 1; i++) {
        sim.step({ visitor: { forward: 1 } })
        const q = riverLocal(p, car.x, car.z)
        assert.ok(
          Math.abs(q.d - d) < 0.04 && Math.abs(car.y - p.grade(q.s, q.d)) < 0.05,
          [q.s, q.d, car.y].join()
        )
        assert.equal(driver.y, car.y)
      }
      assert.equal(car.hp, hp)
      assert.ok(remaining() < 1.01, [sign, car.x, car.z].join())
    }
  })

  test(p.id + ' keeps a boat and swimmer below the road across a save and reload', async () => {
    const sim = await crossing()
    const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
    sim.state.vehicles = [boat]
    const piers = riverPiers(p)
    const span = p.deckEnd - p.deckStart
    let s = p.deckStart + span * 0.34
    for (; s < p.deckStart + span * 0.66; s += 1) {
      if (piers.every((t) => Math.abs(t.s - s) > t.l / 2 + 3)) break
    }
    assert.ok(s < p.deckStart + span * 0.66)
    const edge = p.width / 2 + 2
    const { x, z } = riverAt(p, s, -edge)
    const yaw = Math.atan2(p.dz, p.dx)
    Object.assign(boat, { x, z, y: 0, yaw, speed: 0, driver: 'visitor' })
    Object.assign(sim.state.players.visitor, { x, z, y: 0, vehicle: boat.id })
    for (let i = 0; i < 360 && riverLocal(p, boat.x, boat.z).d < 0; i++)
      sim.step({ visitor: { forward: 1 } })
    assert.ok(Math.abs(riverLocal(p, boat.x, boat.z).d) < 0.2)
    sim.step({ visitor: { use: true } })
    const swimmer = sim.state.players.visitor
    assert.equal(swimmer.vehicle, '')
    assert.ok(swimmer.y < 0 && city.water(swimmer.x, swimmer.z))
    sim.load(sim.save())
    sim.step()
    assert.ok(sim.state.players.visitor.y < 0)
    sim.step({ visitor: { use: true } })
    const kayak = sim.state.vehicles[0]
    assert.equal(sim.state.players.visitor.vehicle, kayak.id)
    for (let i = 0; i < 360 && riverLocal(p, kayak.x, kayak.z).d < edge; i++) {
      sim.step({ visitor: { forward: 1 } })
      assert.equal(kayak.y, 0)
    }
    assert.ok(riverLocal(p, kayak.x, kayak.z).d >= edge)
  })
}

test('West Cesar Chavez carries traffic through the north arch without climbing onto Lamar', async () => {
  const p = riverFor(roads[1298])!
  assert.equal(roads[1283].name, 'W CESAR CHAVEZ ST')
  const sim = await crossing()
  const actor = sim.state.players.visitor
  const car = sim.state.vehicles.find((v) => v.name === 'Sedan')!
  sim.state.vehicles = [car]
  for (const sign of [-1, 1]) {
    const { x, z } = riverAt(p, sign * 2, -sign * 13)
    const y = city.ground(x, z, 1.32)
    Object.assign(car, { x, y, z, yaw: Math.atan2(p.dz * sign, p.dx * sign), speed: 0, driver: actor.id })
    Object.assign(actor, { x, y, z, vehicle: car.id })
    const hp = car.hp
    for (let i = 0; i < 260 && sign * riverLocal(p, car.x, car.z).d < 13; i++) {
      sim.step({ visitor: { forward: 1 } })
      assert.ok(car.y > 0 && car.y < 3, [car.x, car.y, car.z].join())
      assert.equal(actor.y, car.y)
    }
    assert.equal(car.hp, hp)
    assert.ok(sign * riverLocal(p, car.x, car.z).d >= 13)
  }
})

// USGS class 13 medians at City trail stations 15.6, 20.2, 13.1,
// 15.3 and 21.5 m. The western half of 1536 lies outside the map.
const creeks = [
  [1428, 331.71, 1170.1, 11.24],
  [1447, -998.02, 835.24, 12.89],
  [1475, -1001.24, 739.48, 10.61],
  [1531, -1427.82, 1209.68, 4.21],
  [1536, -1037.99, -696.08, 16.71],
] as const

test('the five City trail bridges have measured decks, separate low ground and clear headroom', () => {
  const meshes = creekCrossings()
  assert.equal(meshes.length, creeks.length)
  assert.ok(meshes.every(m => m.geometry.boundingSphere!.radius < 100))
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const [index, x, z, high] of creeks) {
    assert.ok(isCreekSpan(roads[index]))
    const upper = city.ground(x, z)
    const lower = city.ground(x, z, 1)
    const label = [index, x, z, high, upper, lower].join()
    assert.ok(Math.abs(upper - high) < 0.18, label)
    assert.ok(Math.abs(city.ground(x, z, high) - upper) < 0.03, label)
    assert.ok(upper - lower > 1.3, label)
    ray.ray.origin.set(x, 30, z)
    const hits = ray.intersectObjects(meshes).map((hit) => hit.point.y)
    assert.ok(
      hits.some((h) => Math.abs(h - upper) < 0.08),
      [label, ...hits].join()
    )
    assert.ok(
      hits.every((h) => h < upper + 0.2 || h > upper + 1.9),
      [label, ...hits].join()
    )
  }
  meshes.forEach(mesh => mesh.geometry.dispose())
})

test('travel across every in-bounds creek span without falling through the deck', async () => {
  const sim = await crossing()
  for (const [index, , , high] of creeks) {
    const path = roads[index].p
    const route: Point[] = index === 1536 ? [[-1037.99, -696.08], ...path.slice(-2)] : path
    sprint(sim, String(index), route, high, (h) => Math.abs(h - high) < 1.3)
  }
})
