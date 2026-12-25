import { strict as assert } from 'node:assert'
import test from 'node:test'
import { beaten, mostDents, press, type Blow, type Dent } from '../src/dents'
import { createSim, hulls, vehicles, weapons, type Pos, type Simulation, type Vehicle } from '../src/sim'
import { crashed, impact, share, toughness, type Cause } from '../src/toughness'
import { gear } from '../src/upgrades'
import type { World } from '../src/world'

const causes = ['crash', 'ram', 'blow', 'beast', 'shot', 'blast'] as const
const mph = 1 / 2.23694
const flying = ['Grackle', 'Paramotor', 'Hot air balloon']
const wall = (name: string, v: number, square = 1) => crashed(name, v * mph, square) * share(name, 'crash')

test('every vehicle on the ground or water has its own toughness, and none is beyond harm', () => {
  for (const name of Object.keys(vehicles).filter((n) => !flying.includes(n))) {
    assert.ok(toughness[name], name)
    for (const c of causes) assert.ok(share(name, c) >= 0.05 && share(name, c) <= 4, name + ' ' + c)
    // Sixty into a wall is felt in anything, and a crowd's hands bring any of them down.
    assert.ok(wall(name, 60) > 20, name)
    assert.ok(100 / (4 * share(name, 'blow')) < 300, name)
  }
  for (const name of flying) for (const c of causes) assert.equal(share(name, c), 1, name + ' is as it was')
  assert.equal(share('City bus', 'other'), 1)
})

test('heavier is tougher: scooter, sedan, pickup, bus', () => {
  for (const c of causes) {
    const list = ['E-scooter', 'Golf cart', 'Sedan', 'Pickup', 'City bus'].map((n) => share(n, c))
    assert.deepEqual([...list].sort((a, b) => b - a), list, c)
    assert.ok(list[0] > list[4] * 1.9, c)
  }
})

test('a crash costs as the square of the speed, little along a wall, and least the heavier of two', () => {
  assert.ok(wall('Sedan', 10) < 2, 'a bump is nothing')
  assert.ok(Math.abs(wall('Sedan', 40) - 4 * wall('Sedan', 20)) < 1e-9)
  assert.ok(wall('Sedan', 40) > 15 && wall('Sedan', 40) < 25)
  assert.ok(wall('Sedan', 60) > 35 && wall('Sedan', 60) < 55, 'three such crashes end it')
  // A scrape at ten degrees against the same speed square on.
  assert.ok(wall('Sedan', 40, Math.sin(Math.PI / 18)) < wall('Sedan', 40) / 20)
  const bike = crashed('Bike', 10, 1, 'City bus'),
    bus = crashed('City bus', 10, 1, 'Bike')
  assert.ok(bike > crashed('Bike', 10) * 0.95 && bus < 0.01)
  assert.ok(Math.abs(crashed('Sedan', 10, 1, 'Sedan') - crashed('Sedan', 5)) < 1e-9, 'two alike each lose half')
})

// Two cars on a dry plain.
const plain: World = {
  buildings: [{ id: 'wall', h: 5, p: [[50, -1900], [50.1, -1900], [50.1, 1900], [50, 1900]] }],
  terrain: { x: -2200, z: -2200, step: 5200, cols: 2, rows: 2, heights: [3, 3, 3, 3] },
  roads: [{ name: 'Congress', p: [[-400, 1900], [-400, -1900]], w: 18 }],
  water: [],
} as unknown as World
type Inner = {
  wreck: (v: Vehicle, p: unknown, n: number, cause?: Cause, blow?: Blow) => void
  mendTo: (v: Vehicle, hp: number) => number
}
async function street(name: string) {
  const sim = (await createSim(plain, ['p'])) as Simulation
  const s = sim.state
  s.infiltration = false
  s.zombies = []
  s.pickups = []
  s.gas = []
  const v = { ...s.vehicles[0], name, kits: undefined, alarmed: true, hp: 100, speed: 0, driver: '', riders: [] } as Vehicle
  s.vehicles = [v]
  return { sim, s, v, p: s.players.p, inner: sim as unknown as Inner }
}
/** Drives it at the wall x = 50 so many degrees off square. */
async function drive(name: string, speed: number, degrees: number, kit?: 'bumper' | 'plow') {
  const { sim, s, v, p } = await street(name)
  if (kit) v.kits = { [kit]: true }
  const front = hulls[name][1]
  Object.assign(p, { x: 0, z: 0, inside: '', roof: '' })
  Object.assign(v, { x: 50 - front - 3, z: 0, yaw: ((90 - degrees) * Math.PI) / 180, y: (sim as unknown as { ground: (x: number, z: number) => number }).ground(40, 0) })
  p.vehicle = v.id
  v.driver = 'p'
  v.speed = speed * mph
  for (let i = 0; i < 240 && v.hp === 100; i++) {
    const was = v.speed
    p.hp = 100
    sim.step({ p: { forward: 1 } })
    if (v.hp === 100 && v.speed < was) v.speed = was
    s.zombies = []
  }
  return v
}

test('the wall takes what the numbers say, less for a glance, and the body is bent where it struck', async () => {
  const head = await drive('Sedan', 40, 0),
    glance = await drive('Sedan', 40, 75),
    bus = await drive('City bus', 40, 0),
    guarded = await drive('Pickup', 40, 0, 'bumper'),
    bare = await drive('Pickup', 40, 0)
  assert.ok(100 - head.hp > 14 && 100 - head.hp < 26, 'head on ' + head.hp)
  assert.ok(100 - glance.hp > 0 && 100 - glance.hp < (100 - head.hp) / 3, 'glancing ' + glance.hp)
  assert.ok(bus.hp > head.hp)
  assert.ok(Math.abs((100 - guarded.hp) / (100 - bare.hp) - gear.bumper.crash) < 0.1, 'a steel bumper is worth fitting')
  const [d] = head.dents!
  assert.equal(d[4], 'wall')
  assert.ok(d[1] < -15 && Math.abs(d[0]) < 6, 'on the nose')
  assert.ok(Math.abs(d[5] - 18) <= 1, 'driven back')
  assert.ok(Math.abs(d[3] / 10 - (100 - head.hp)) < 0.2)
})

test('a vehicle stops at its nose, not once it is in the wall, and can always leave', async () => {
  for (const name of ['Sedan', 'City bus', 'Fire truck', 'Bike']) {
    const v = await drive(name, 20, 0),
      [, front] = hulls[name]
    assert.ok(v.hp < 100, name + ' struck it')
    assert.ok(v.x + front < 50.6 && v.x + front > 48.5, `${name}: its nose is at ${v.x + front}, the wall at 50`)
    // Swung into it, as a turn beside a wall can: it still backs out.
    if (front - 0.7 < vehicles[name].r + 0.1) continue
    const { sim, s, v: stuck, p } = await street(name)
    Object.assign(stuck, { x: 50 - front + 0.7, z: 0, y: v.y, yaw: Math.PI / 2, driver: 'p' })
    Object.assign(p, { x: stuck.x, z: 0, y: v.y, vehicle: stuck.id, inside: '', roof: '' })
    for (let i = 0; i < 240; i++) {
      p.hp = 100
      sim.step({ p: { forward: -1 } })
      s.zombies = []
    }
    assert.ok(stuck.x < 50 - front - 3, name + ' backs out')
  }
})

test('two cars meet nose to nose', async () => {
  const { sim, s, v, p } = await street('Sedan')
  const front = hulls.Sedan[1],
    other = { ...structuredClone(v), id: 'other', x: 20, z: 0, yaw: -Math.PI / 2, y: 3 }
  Object.assign(v, { x: 20 - 2 * front - 4, z: 0, y: 3, yaw: Math.PI / 2, driver: 'p', speed: 9 })
  Object.assign(p, { x: v.x, z: 0, y: 3, vehicle: v.id, inside: '', roof: '' })
  s.vehicles.push(other)
  for (let i = 0; i < 120 && v.hp === 100; i++) {
    p.hp = 100
    sim.step({ p: { forward: 1 } })
    s.zombies = []
  }
  assert.ok(v.hp < 100 && Math.abs(v.hp - other.hp) < 0.5, 'alike, they fare alike')
  const gap = other.x - v.x - 2 * front
  assert.ok(gap > -0.6 && gap < 0.6, 'bumpers ' + gap + ' m apart')
  assert.ok(v.dents![0][1] < -15 && other.dents![0][1] < -15, 'both on the nose')
})

test('it takes a crowd, not a few bodies, to stop a car, and guns, bombs and big ones still count', async () => {
  for (const [name, fewest, most] of [['Sedan', 60, 110], ['City bus', 130, 260], ['Bike', 30, 80]] as const) {
    const bodies = 100 / (impact.ram * share(name, 'ram'))
    assert.ok(bodies > fewest && bodies < most, name + ' ' + bodies)
  }
  const { v, p, inner } = await street('Sedan')
  const rounds = (name: string) => {
    v.hp = 100
    v.dents = undefined
    let n = 0
    for (; v.hp > 0 && n < 999; n++) inner.wreck(v, p, weapons[name].damage * 0.42, 'shot')
    return n
  }
  const pistol = rounds(Object.keys(weapons).find((n) => /pistol/i.test(n))!)
  assert.ok(pistol >= 15 && pistol <= 40, 'pistol rounds ' + pistol)
})

test('a mechanic at the wheel and plating still take their share off', async () => {
  const { v, p, inner } = await street('City bus')
  inner.wreck(v, p, 50, 'crash')
  const plainly = 100 - v.hp
  Object.assign(v, { hp: 100, driver: 'p' })
  p.role = 'mechanic'
  inner.wreck(v, p, 50, 'crash')
  assert.ok(Math.abs((100 - v.hp) / plainly - 0.65) < 1e-9)
  Object.assign(v, { hp: 100, driver: '', kits: { armor: true } })
  inner.wreck(v, p, 50, 'crash')
  assert.ok(Math.abs((100 - v.hp) / plainly - gear.armor.damage) < 1e-9)
})

const at = (x: number, z: number): Pos => ({ x, z, y: 0 })
const hull = hulls.Sedan
test('blows near each other deepen one dent, others start new ones, up to a few', () => {
  const v: { dents?: Dent[]; x: number; z: number; yaw: number } = { x: 100, z: 100, yaw: 0 }
  press(v, { at: at(100, 90), by: 'body' }, 0.02, hull)
  assert.equal(v.dents, undefined, 'too light to mark it')
  press(v, { at: at(100, 90), by: 'body' }, 2, hull)
  press(v, { at: at(100.2, 90), by: 'body' }, 3, hull)
  assert.equal(v.dents!.length, 1)
  assert.equal(v.dents![0][3], 50)
  assert.ok(Math.abs(v.dents![0][5] - 18) <= 1, 'toward the tail')
  press(v, { at: at(110, 100.5), by: 'body' }, 2, hull)
  assert.equal(v.dents!.length, 2)
  assert.equal(v.dents![1][5], 27, 'in from the right')
  for (let i = 0; i < 100; i++) press(v, { at: at(100 + 9 * Math.cos(i), 100 + 9 * Math.sin(i)), by: i % 2 ? 'body' : 'blast' }, 1, hull)
  assert.equal(v.dents!.length, mostDents)
  assert.ok(JSON.stringify(v.dents).length < 200, 'small enough to go in every snapshot')
  const total = v.dents!.reduce((n, d) => n + d[3], 0)
  assert.ok(Math.abs(total - 1070) < 5, 'nothing lost: ' + total)
})

test('dents turn with the vehicle', () => {
  const v: { dents?: Dent[]; x: number; z: number; yaw: number } = { x: 0, z: 0, yaw: Math.PI / 2 }
  // Facing along +x, struck in front.
  press(v, { at: at(9, 0), by: 'wall' }, 20, hull)
  assert.deepEqual(v.dents![0], [0, -23, 6, 200, 'wall', 18])
})

test('mending beats the dents out as far as it mends, and they last through a save', async () => {
  const { v, p, inner } = await street('Sedan')
  inner.wreck(v, p, 40, 'crash', { at: at(v.x, v.z - 9), by: 'wall' })
  const harm = v.dents![0][3]
  assert.equal(harm, 400)
  assert.deepEqual((JSON.parse(JSON.stringify(v)) as Vehicle).dents, v.dents)
  inner.mendTo(v, 80)
  assert.equal(v.dents![0][3], 200)
  inner.mendTo(v, 100)
  assert.equal(v.dents!.length, 0)
  beaten({ dents: undefined }, 10, 20)
})

test('aircraft and a balloon are not dented', async () => {
  const { v, p, inner } = await street('Sedan')
  Object.assign(v, { air: {} })
  inner.wreck(v, p, 10, 'crash', { at: at(v.x, v.z - 9), by: 'wall' })
  assert.equal(v.dents, undefined)
})
