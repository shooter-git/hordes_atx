import { riverAt, riverFor, riverLocal } from '../src/riverPlan'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { City, within } from '../src/city'
import { Batch } from '../src/mesh'
import { docks, confluence } from '../src/landings'
import { crossing, landings, congressDeck } from '../src/landingPlan'
import { eastStand } from '../src/banks'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const view = profileStreets(clearRoads(world), world)
function surface(g: Batch) {
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  return (x: number, z: number) => {
    ray.ray.origin.set(x, 30, z)
    return ray.intersectObject(mesh).map((a) => a.point.y)
  }
}
test('six City dock outlines support feet across the water and exclude watercraft', async () => {
  const g = new Batch()
  docks(g)
  const levels = surface(g)
  assert.equal(landings.docks.length, 6)
  for (const { id, p } of landings.docks) {
    const X = p.map((q) => q[0]),
      Z = p.map((q) => q[1])
    let n = 0
    for (let x = Math.min(...X); x < Math.max(...X); x += 0.73)
      for (let z = Math.min(...Z); z < Math.max(...Z); z += 0.73) {
        if (!within(x, z, p)) continue
        n++
        assert.equal(city.water(x, z), false)
        assert.equal(city.wet(x, z), false)
        assert.ok(!city.blocked(x, z))
        const y = city.ground(x, z)
        assert.ok(
          levels(x, z).some((h) => Math.abs(h - y) < 0.036),
          [id, x, z, y, levels(x, z)].join(' ')
        )
      }
    assert.ok(n > 150)
  }
  const sim = await createSim(world, ['visitor'])
  const kayak = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  Object.assign(kayak, { x: -230, z: 1610, driver: 'visitor' })
  assert.ok(sim.dock(kayak.x, kayak.z))
  Object.assign(sim.state.players.visitor, { vehicle: kayak.id })
  sim.load(sim.save())
  const back = sim.state.vehicles.find((v) => v.id === kayak.id)!
  assert.ok(!sim.dock(back.x, back.z, 1) && sim.wet(back.x, back.z))
  assert.equal(sim.state.players.visitor.x, back.x)
  assert.equal(sim.state.players.visitor.z, back.z)
})
test('walk the Waller Creek bridge from both approaches without losing the lower route', () => {
  const g = new Batch()
  confluence(g, city.ground)
  const levels = surface(g)
  let prev = 7.87
  for (const r of crossing)
    for (let i = 0; i <= 100; i++) {
      const t = (i * r.l) / 100
      const x = r.x + t * r.u,
        z = r.z + t * r.v
      const y = city.ground(x, z, prev)
      assert.ok(!city.blocked(x, z))
      assert.ok(Math.abs(y - prev) < 0.03)
      assert.ok(
        levels(x, z).some((h) => Math.abs(h - y) < 0.01),
        [x, z, y].join()
      )
      prev = y
    }
  const r = crossing[1]
  const x = (r.x + r.a) / 2,
    z = (r.z + r.b) / 2
  assert.ok(city.ground(x, z, 2) + 3 < city.ground(x, z, 6))
})
test('Congress deck width is shared across the two directions and the lake remains open below', () => {
  const roads = view.roads.filter(congressDeck)
  assert.equal(roads.length, 2)
  for (const road of roads) {
    const plan = riverFor(road)!
    assert.equal(plan.id, 'congress')
    assert.ok(Math.abs(road.w - plan.width) < 0.02)
    const { s: a } = riverLocal(plan, ...road.p[0]),
      { s: b } = riverLocal(plan, ...road.p[1])
    for (const side of [-1, 1]) {
      const { x, z, y } = riverAt(plan, (a + b) / 2, side * (plan.width / 2 - 0.38))
      assert.ok(Math.abs(city.ground(x, z) - y) < 0.04)
      assert.ok(city.water(x, z))
      assert.equal(city.wet(x, z), false)
    }
  }
})
test('woodland infill respects the survey polygons, shore, footbridge and public docks', () => {
  const trees = eastStand(view, city.ground)
  assert.ok(trees.length > 120, trees.length.toString())
  const w = {
    ...view,
    roads: [
      ...view.roads,
      ...(view.sidewalks ?? []),
      ...Object.values(landings.walks).map((p) => ({ p, w: 3.1 })),
    ].map((r) => ({ ...r, foot: false })),
  }
  for (const p of trees) {
    assert.ok(landings.woods.some((r) => within(p.x, p.z, r)))
    assert.ok(!city.water(p.x, p.z) && !city.dock(p.x, p.z, p.width / 2))
    assert.ok(!inLane(w, p.x, p.z))
  }
})

test('the Butler trail stays on the low bank under the Congress deck', () => {
  const path = world.roads.find(
    (r) => r.name?.includes('Butler') && r.p.some(([x, z]) => x === -543.5 && z === 1547.3)
  )!.p
  const end = path.findIndex(([x, z]) => x === -543.5 && z === 1547.3)
  const [u, v] = path[end - 1],
    [a, b] = path[end]
  for (const reverse of [false, true]) {
    let y = 2
    for (let i = 0; i <= 300; i++) {
      const t = reverse ? 1 - i / 300 : i / 300
      const x = u + t * (a - u),
        z = v + t * (b - v)
      const h = city.ground(x, z, y)
      assert.ok(h < 5 && (!i || Math.abs(h - y) < 0.12), [x, z, y, h].join())
      y = h
    }
  }
  const plan = riverFor(world.roads.find(congressDeck)!)!
  const { s, d } = riverLocal(plan, -534.319, 1550.289)
  assert.ok(Math.abs(city.ground(-534.319, 1550.289, 13) - plan.grade(s, d)) < 0.02)
})

test('both parking lots retain usable drive aisles and separate the new cars from entries', async () => {
  const sim = await createSim(world, ['driver'])
  // Numbered by the spawner: cars with fixed IDs of their own come after.
  const cars = sim.state.vehicles.filter((v) => /^e\d+$/.test(v.id) && !v.air && !v.wing).slice(-10)
  assert.equal(cars.filter((v) => v.x < -1000).length, 4)
  assert.equal(cars.filter((v) => v.z > 1600).length, 6)
  for (const car of cars) {
    assert.ok(!city.blocked(car.x, car.z, 2.6) && !city.wet(car.x, car.z))
    assert.ok(!inLane(view, car.x, car.z))
    for (const other of sim.state.vehicles)
      if (car.id !== other.id) assert.ok(Math.hypot(car.x - other.x, car.z - other.z) > 9)
    for (const { door } of sim.access) assert.ok(Math.hypot(car.x - door.x, car.z - door.z) > 35)
  }
})
test('the apron fills only the dry bank between the lake ring and survey landings', () => {
  const g = new Batch()
  docks(g)
  const levels = surface(g)
  for (const [x, z] of [
    [-240.19, 1579.047],
    [-206.44, 1595.35],
    [-197.51, 1604.05],
  ]) {
    assert.equal(city.water(x, z), false)
    const y = city.ground(x, z)
    assert.ok(y >= 0.28 && levels(x, z).some((v) => Math.abs(y - v) < 0.02), [x, z, y].join())
  }
  assert.equal(city.water(-245, 1611), true)
  assert.equal(levels(-245, 1611).length, 0)
})

test('the reversed City centerline joint preserves both walks and the road crown', () => {
  const [a, b] = world.roads.filter(congressDeck)
  const p = riverFor(a)!
  assert.deepEqual(a.p[0], b.p[0])
  const { s } = riverLocal(p, ...a.p[0])
  assert.ok(riverLocal(p, ...a.p[1]).s > s && riverLocal(p, ...b.p[1]).s < s)
  const walk = (p.half + p.width / 2) / 2
  for (const d of [-walk, -p.half * 0.75, 0, p.half * 0.75, walk]) {
    const left = riverAt(p, s - 0.05, d),
      right = riverAt(p, s + 0.05, d)
    const from = city.ground(left.x, left.z),
      to = city.ground(right.x, right.z, from)
    assert.ok(Math.abs(from - left.y) < 0.02 && Math.abs(to - right.y) < 0.02)
    assert.ok(Math.abs(from - to) < 0.015, [d, from, to].join())
  }
})
