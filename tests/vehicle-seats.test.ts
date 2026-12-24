import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { berths } from '../src/seating'
import { createSim, hullGap, seats, struck, vehicles, type Command, type Player } from '../src/sim'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World

async function pair(name: string) {
  const sim = await createSim(world, ['a', 'b'], 'runner'),
    s = sim.state
  s.infiltration = false
  s.zombies = []
  const v = s.vehicles.find((o) => o.name === name)!
  const { a, b } = s.players
  const beside = (p: typeof a, d: number) =>
    Object.assign(p, { x: v.x + Math.cos(v.yaw) * d, z: v.z + Math.sin(v.yaw) * d, y: v.y, inside: '', roof: '', vehicle: '' })
  const step = (c: Record<string, Command> = {}) => sim.step(c)
  return { sim, s, v, a, b, beside, step }
}

test('both reaching for one car: one drives, the other rides', async () => {
  const { v, a, b, beside, step } = await pair('Sedan')
  beside(a, 2)
  beside(b, -2)
  step({ a: { use: true }, b: { use: true } })
  assert.equal(v.driver, 'a')
  assert.equal(a.vehicle, v.id)
  assert.equal(b.vehicle, '')
  assert.equal(b.seat, v.id)
})

test('a car whose driver died can be taken by someone else', async () => {
  const { v, a, b, beside, step } = await pair('Sedan')
  beside(a, 2)
  step({ a: { use: true } })
  assert.equal(v.driver, 'a')
  a.hp = 0
  step()
  assert.equal(v.driver, '')
  assert.equal(a.vehicle, '')
  beside(b, -2)
  step({ b: { use: true } })
  assert.equal(v.driver, 'b')
})

test('a Grackle whose pilot died comes down by itself, whole', async () => {
  const { v, a, step } = await pair('Grackle')
  Object.assign(a, { x: v.x, y: v.y, z: v.z, vehicle: v.id, inside: '', roof: '' })
  v.driver = 'a'
  for (let i = 0; i < 60 * 8; i++) step({ a: { brake: true } })
  const top = v.y
  assert.ok(!v.air!.landed, 'in the air')
  a.hp = 0
  for (let i = 0; i < 60 * 40 && !v.air!.landed; i++) step()
  assert.equal(v.driver, '')
  assert.ok(v.air!.landed && v.y < top && v.hp > 0)
})

test('alone, a run ends in the seat it ended in', async () => {
  const { s, v, a, beside, step } = await pair('Sedan')
  delete s.players.b
  beside(a, 2)
  step({ a: { use: true } })
  a.hp = 0
  step()
  assert.equal(v.driver, 'a')
})

test('a crash sounds as hard as it was', () => {
  assert.ok(struck(3) < struck(9) && struck(9) < struck(17))
  assert.equal(struck(60), 1)
})

// ---- Passengers ----
async function crew(name: string) {
  const sim = await createSim(world, ['d', 'x', 'y', 'z'], 'runner'),
    s = sim.state
  s.infiltration = false
  s.zombies = []
  // An open stretch of Congress Avenue, or the lake for a boat.
  const v = s.vehicles.find((o) => o.name === name)!
  s.vehicles = [v]
  const c = s.sectors.find((a) => a.name === 'Congress')! as unknown as { x: number; z: number; yaw: number }
  if (!vehicles[name].water) Object.assign(v, { x: c.x, z: c.z, y: sim.ground(c.x, c.z), yaw: c.yaw })
  const { d, x, y, z } = s.players
  const beside = (p: Player, side: number, ahead = 0) =>
    Object.assign(p, {
      x: v.x + Math.cos(v.yaw) * side + Math.sin(v.yaw) * ahead,
      z: v.z + Math.sin(v.yaw) * side - Math.cos(v.yaw) * ahead,
      y: v.y, inside: '', roof: '', vehicle: '', hp: 100,
    })
  Object.assign(d, { x: v.x, y: v.y, z: v.z, vehicle: v.id, yaw: v.yaw, inside: '', roof: '' })
  v.driver = 'd'
  for (const p of [x, y, z]) beside(p, 60)
  const board = (p: Player, side: number, ahead = 0) => {
    beside(p, side, ahead)
    assert.match(sim.prompt(p.id) ?? '', /^Ride in/, name)
    sim.step({ [p.id]: { use: true } })
  }
  return { sim, s, v, d, x, y, z, beside, board }
}
const taking: Record<string, number> = {
  Sedan: 3, 'Police cruiser': 3, 'State trooper SUV': 3, 'Tesla Model 3': 3, 'Tesla Model Y': 3, Cybertruck: 3, Waymo: 3, Zoox: 3,
  Pickup: 3, 'Fire truck': 3, 'City bus': 4, 'Pontoon boat': 3, Pedicab: 2, Cybercab: 1, 'Golf cart': 1,
  Bike: 0, 'E-scooter': 0, Kayak: 0, Paramotor: 0, Grackle: 0, 'Hot air balloon': 3,
}

test('every vehicle takes the passengers it has seats for', async () => {
  const sim = await createSim(world, ['a'], 'runner')
  assert.deepEqual(Object.keys(taking).sort(), Object.keys(vehicles).sort())
  for (const [name, n] of Object.entries(taking)) assert.equal(seats(sim.state.vehicles.find((v) => v.name === name)!), n, name)
})

test('passengers board every vehicle and shoot from each of its seats, all the way round', async () => {
  for (const [name, n] of Object.entries(taking)) {
    if (!n || name === 'Hot air balloon') continue
    const { sim, s, v, x, y, z, board } = await crew(name)
    const riders = [x, y, z].slice(0, n)
    riders.forEach((p, i) => board(p, i % 2 ? -vehicles[name].r - 0.6 : vehicles[name].r + 0.6))
    assert.equal(v.riders?.length, riders.length, name)
    assert.equal(new Set(riders.map((p) => p.berth)).size, riders.length, name + ': a seat each')
    for (const p of riders) {
      p.gear = [{ name: 'Rifle', ammo: 30, reserve: 90 }]
      p.slot = 0
      for (const turn of [0, 0.8, 1.6, 2.4, 3.1, -0.8, -1.6, -2.4]) {
        s.shots = []
        p.cooldown = 0
        p.gear[0].ammo = 30
        const was = v.hp,
          events = sim.step({ [p.id]: { fire: true, yaw: v.yaw + turn, pitch: 0 } })
        assert.ok(events.some((e) => e.type === 'shot' && e.id === p.id), `${name}, seat ${p.berth}: fires at ${turn}`)
        const eye = sim.eyes(p)
        assert.ok(hullGap(v, eye.x, eye.z) < 0.35, `${name}, seat ${p.berth}: in or at the window`)
        assert.ok(eye.y - v.y > 1.2 && eye.y - v.y < 2.6, `${name}, seat ${p.berth}: at a seated height`)
        for (let i = 0; i < 6; i++) sim.step()
        assert.equal(v.hp, was, `${name}, seat ${p.berth}: does not hit their own vehicle`)
      }
    }
  }
})

test('a passenger hits what they aim at out of the window, at speed', async () => {
  const { sim, v, x, board } = await crew('Sedan')
  board(x, 2, 0.2)
  assert.equal(x.berth, 0, 'the front seat is the one by that door')
  x.gear = [{ name: 'Rifle', ammo: 30, reserve: 90 }]
  x.slot = 0
  v.speed = 14
  const m = sim.spawn({ x: v.x + Math.sin(v.yaw) * 8 + Math.cos(v.yaw) * 5, z: v.z - Math.cos(v.yaw) * 8 + Math.sin(v.yaw) * 5, y: v.y })
  const hp = m.hp
  for (let i = 0; i < 45 && m.hp === hp; i++) {
    const e = sim.eyes(x),
      dx = m.x - e.x,
      dz = m.z - e.z
    sim.step({ d: { forward: 1 }, x: { fire: true, aim: true, yaw: Math.atan2(dx, -dz), pitch: Math.atan2(m.y + 1.1 - e.y, Math.hypot(dx, dz)) } })
  }
  assert.ok(m.hp < hp)
  assert.ok(Math.hypot(x.x - v.x, x.z - v.z) < 1.2, 'still in the car')
})

test('one passenger getting out leaves the others where they sit, and leaves by their own door', async () => {
  const { sim, v, x, y, z, board } = await crew('Sedan')
  board(x, 2, 0.4)
  board(y, 2, -1)
  board(z, -2, -1)
  assert.deepEqual([x.berth, y.berth, z.berth], [0, 2, 1])
  assert.equal(sim.prompt('x'), 'Get out of the Sedan')
  sim.step({ x: { use: true } })
  assert.equal(x.seat, undefined)
  const side = (x.x - v.x) * Math.cos(v.yaw) + (x.z - v.z) * Math.sin(v.yaw)
  assert.ok(side > 1, 'on the right')
  assert.deepEqual([y.berth, z.berth], [2, 1])
  sim.step()
  const aside = (p: Player) => (p.x - v.x) * Math.cos(v.yaw) + (p.z - v.z) * Math.sin(v.yaw)
  assert.ok(aside(y) > 0.2 && aside(z) < -0.2)
  // Full again, and no further.
  board(x, 2, 0.4)
  assert.equal(x.berth, 0)
})

test('with the driver gone a passenger takes the wheel by driving off', async () => {
  for (const how of ['out', 'dead'] as const) {
    const { sim, v, d, x, y, board } = await crew('Sedan')
    board(x, 2, 0.4)
    board(y, -2, -1)
    // Not while somebody is driving.
    for (let i = 0; i < 5; i++) sim.step({ x: { forward: 1 } })
    assert.equal(v.driver, 'd')
    if (how === 'dead') d.hp = 0
    sim.step({ d: how === 'out' ? { use: true } : {} })
    assert.equal(v.driver, '')
    assert.equal(sim.prompt('x'), 'Get out / move to drive')
    assert.equal(v.riders?.length, 2, 'both stay in')
    sim.step({ x: { forward: 1 } })
    assert.equal(v.driver, 'x')
    assert.equal(x.vehicle, v.id)
    assert.equal(x.seat, undefined)
    const from = { x: v.x, z: v.z }
    for (let i = 0; i < 90; i++) sim.step({ x: { forward: 1 } })
    assert.ok(Math.hypot(v.x - from.x, v.z - from.z) > 2, 'and drives')
    assert.ok(Math.hypot(y.x - v.x, y.z - v.z) < 2, 'with the other still aboard')
  }
})

test('a wreck puts everybody out, hurt but alive', async () => {
  const { sim, s, v, d, x, y, z, board } = await crew('State trooper SUV')
  board(x, 2)
  board(y, -2, -1)
  board(z, 2, -1)
  ;(sim as unknown as { wreck: (v: unknown, p: Player, n: number) => void }).wreck(v, d, 999)
  for (const p of [d, x, y, z]) {
    assert.ok(p.hp > 0 && p.hp < 100, p.id)
    assert.ok(!p.seat && !p.vehicle, p.id)
    assert.ok(p.y >= v.y - 0.1, p.id + ' stands on the ground')
  }
  assert.equal(s.vehicles.find((o) => o.id === v.id)!.riders?.length ?? 0, 0)
})

test('the infected break the car, not the people in its seats', async () => {
  const { sim, v, x, board } = await crew('Sedan')
  board(x, 2)
  const m = sim.spawn({ x: v.x + Math.cos(v.yaw) * 1.6, z: v.z + Math.sin(v.yaw) * 1.6, y: v.y })
  m.alert = 30
  for (let i = 0; i < 300; i++) {
    sim.step()
    assert.equal(x.hurt, 0)
  }
  assert.ok(v.hp < 100)
})

test('kits only ever add places after the ordinary ones', async () => {
  const sim = await createSim(world, ['a'], 'runner')
  const bus = sim.state.vehicles.find((v) => v.name === 'City bus')!,
    before = [...berths(bus)]
  bus.kits = { fortress: true }
  assert.deepEqual(berths(bus).slice(0, before.length), before)
  assert.equal(seats(bus), 8)
})
