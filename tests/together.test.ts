// Playing together inside All the Spaces (src/ats): the simulation's side of
// it (players arriving and leaving mid-run, a puppet copy) and the compact
// forms the run's owner and the others exchange.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, known, type Zombie } from '../src/sim'
import type { World } from '../src/world'
import type { Portal } from '@allthespaces/portal'
import { Together } from '../src/ats/together'
import { held, packCommand, packZombies, unpackCommand, unpackZombies } from '../src/ats/wire'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('a player joins a run beside another, and leaves it out of any seat', async () => {
  const sim = await createSim(world, ['owner'], 'runner')
  const owner = sim.state.players.owner
  const guest = sim.join('guest', 'marksman', 'owner')
  assert.equal(sim.state.players.guest, guest)
  assert.equal(guest.role, 'marksman')
  assert.equal(guest.hp, 100)
  assert.ok(Math.hypot(guest.x - owner.x, guest.z - owner.z) < 5)
  const car = sim.state.vehicles[0]
  car.driver = 'guest'
  guest.vehicle = car.id
  sim.leave('guest')
  assert.equal(sim.state.players.guest, undefined)
  assert.equal(car.driver, '')
  // Coming back after a death: a fresh player in the same place in the list.
  sim.join('guest', 'runner').hp = 0
  assert.equal(sim.join('guest', 'runner').hp, 100)
})

test('a puppet copy moves only the players it is given', async () => {
  const sim = await createSim(world, ['owner', 'guest'], 'runner')
  sim.puppet = true
  const zombies = JSON.stringify(sim.state.zombies.slice(0, 50))
  const { hours, waves } = sim.state
  const guest = { ...sim.state.players.guest }
  const start = { ...sim.state.players.owner }
  for (let i = 0; i < 120; i++) sim.step({ owner: { forward: 1 } })
  const owner = sim.state.players.owner
  assert.ok(Math.hypot(owner.x - start.x, owner.z - start.z) > 3)
  assert.equal(sim.state.players.guest.x, guest.x)
  assert.equal(sim.state.players.guest.z, guest.z)
  assert.equal(JSON.stringify(sim.state.zombies.slice(0, 50)), zombies)
  assert.equal(sim.state.waves, waves)
  assert.ok(sim.state.hours > hours, 'the clock still advances between the owner’s snapshots')
})

test('commands survive their compact form; a held command presses nothing again', () => {
  const c = { forward: 0.5, right: -1, yaw: 1.23456, pitch: -0.2, fire: true, use: true, jump: true, cycle: 1, slot: 2 }
  const back = unpackCommand(packCommand(c))
  assert.deepEqual(back, { ...c, yaw: 1.2346 })
  assert.deepEqual(unpackCommand(packCommand({})), {})
  const again = held(back)
  assert.equal(again.fire, true)
  assert.equal(again.use, undefined)
  assert.equal(again.jump, undefined)
  assert.equal(again.cycle, undefined)
})

test('the infected survive their compact form closely enough to draw', async () => {
  const sim = await createSim(world, ['owner'], 'runner')
  const list: Zombie[] = sim.state.zombies.slice(0, 200)
  Object.assign(list[0], { hp: -5, dead: 3.25, attack: 1.26, climb: 2.2, alert: 30, hit: 0.22, speed: 7.5, yaw: -1 })
  const text = packZombies(list)
  assert.ok(text.length < 200 * 44, 'about 43 characters each')
  const back = unpackZombies(text)
  assert.equal(back.length, list.length)
  for (const [i, r] of back.entries()) {
    const m = list[i]
    assert.equal(r.id, m.id)
    assert.equal(r.kind, m.kind)
    assert.equal(r.hp, Math.round(m.hp))
    assert.ok(Math.abs(r.x - m.x) < 1e-3 && Math.abs(r.y - m.y) < 1e-3 && Math.abs(r.z - m.z) < 1e-3)
    assert.ok(Math.abs(Math.atan2(Math.sin(r.yaw - m.yaw), Math.cos(r.yaw - m.yaw))) < 1e-3)
  }
  const first = back[0]
  assert.ok(Math.abs(first.dead - 3.25) <= 0.05)
  assert.ok(Math.abs(first.attack - 1.26) < 0.01 && Math.abs(first.climb - 2.2) < 0.02 && first.alert === 30)
  assert.ok(Math.abs(first.hit - 0.22) < 0.002 && first.speed === 7.5)
})

test('a vehicle this build has never heard of becomes one it knows', async () => {
  const sim = await createSim(world, ['owner'], 'runner')
  const [car, second] = sim.state.vehicles
  car.name = 'Hovercraft of 2031'
  // Not a name to find on every object's prototype either.
  second.name = 'constructor'
  const flying = sim.state.vehicles.find((v) => v.air)!
  flying.name = 'Osprey'
  const wing = sim.state.vehicles.find((v) => v.wing)!
  wing.name = 'Hang glider'
  const next = await createSim(world, ['owner'], 'runner')
  next.load(sim.save())
  const name = (id: string) => next.state.vehicles.find((v) => v.id === id)!.name
  assert.deepEqual([car, second, flying, wing].map((v) => name(v.id)), ['Sedan', 'Sedan', 'Grackle', 'Paramotor'])
  for (let i = 0; i < 30; i++) next.step({})
  // One already known is left alone.
  assert.equal(known({ name: 'Waymo' }).name, 'Waymo')
})

test("another player's unknown vehicle neither throws nor stays unknown", async () => {
  // Two sessions joined by nothing but their messages.
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  const portal = (id: string) => {
    ears.set(id, new Map())
    return {
      me: { id },
      session: {
        players: [{ id: 'owner' }, { id: 'guest' }],
        get: () => null,
        set: async () => {},
        onChange: () => {},
        onPlayers: () => {},
        on: (type: string, f: Hear) => ears.get(id)!.set(type, f),
        send: (type: string, body: unknown, to: string) => ears.get(to)?.get(type)?.(JSON.parse(JSON.stringify(body)), id),
      },
    } as unknown as Portal
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const mine = new Together(portal('owner'), () => 'runner')
    const theirs = new Together(portal('guest'), () => 'runner')
    const sim = await createSim(world, ['owner'], 'runner')
    const copy = await createSim(world, ['guest'], 'runner')
    const parked = sim.state.vehicles[0]
    // Close enough to be sent.
    const { x, z } = sim.state.players.owner
    Object.assign(parked, { name: 'Hovercraft of 2031', x: x + 6, z })
    const flying = sim.state.vehicles.find((v) => v.air)!
    sim.state.vehicles.push({ ...structuredClone(flying), id: 'new-1', name: 'Osprey', x: x - 6, z })
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    for (let i = 0; i < 40; i++) {
      mine.frame(sim, 'owner', [], 0.05)
      theirs.frame(copy, 'guest', [], 0.05)
      copy.step(theirs.commands(copy, 'guest', {}))
    }
    const name = (id: string) => copy.state.vehicles.find((v) => v.id === id)?.name
    assert.equal(name('new-1'), 'Grackle')
    assert.equal(name(parked.id), 'Sedan')
  } finally {
    delete page.document
  }
})

test('a guest flies the balloon: their copy stays with the owner, who says what it has left', async () => {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  const portal = (id: string) => {
    ears.set(id, new Map())
    return {
      me: { id },
      session: {
        players: [{ id: 'owner' }, { id: 'guest' }],
        get: () => null,
        set: async () => {},
        onChange: () => {},
        onPlayers: () => {},
        on: (type: string, f: Hear) => ears.get(id)!.set(type, f),
        send: (type: string, body: unknown, to: string) => ears.get(to)?.get(type)?.(JSON.parse(JSON.stringify(body)), id),
      },
    } as unknown as Portal
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const mine = new Together(portal('owner'), () => 'runner')
    const theirs = new Together(portal('guest'), () => 'runner')
    const sim = await createSim(world, ['owner', 'guest'], 'runner')
    const copy = await createSim(world, ['owner', 'guest'], 'runner')
    const [bag, twin] = [sim, copy].map((s) => {
      s.state.infiltration = false
      s.state.zombies = []
      const v = s.state.vehicles.find((v) => v.bag)!
      for (const p of Object.values(s.state.players)) Object.assign(p, { x: v.x, y: v.y, z: v.z + 1.4, roof: '', inside: '' })
      return () => s.state.vehicles.find((v) => v.bag)!
    })
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    let worst = 0
    for (let i = 0; i < 60 * 14; i++) {
      const command = i === 40 ? { use: true } : i > 60 && i < 460 ? { power: true, yaw: 0.4 } : { yaw: 0.4 }
      copy.step(theirs.commands(copy, 'guest', command))
      theirs.frame(copy, 'guest', [], 1 / 60)
      sim.step(mine.commands(sim, 'owner', {}))
      mine.frame(sim, 'owner', [], 1 / 60)
      if (i === 500) bag().bag!.leak = 0.3
      if (i > 120) worst = Math.max(worst, Math.hypot(bag().x - twin().x, bag().y - twin().y, bag().z - twin().z))
    }
    assert.equal(bag().driver, 'guest')
    assert.equal(copy.state.players.guest.vehicle, 'balloon')
    assert.ok(bag().y - sim.ground(bag().x, bag().z) > 20, 'it flew')
    assert.ok(worst < 1.5, 'apart by ' + worst)
    assert.ok(Math.abs(twin().bag!.leak - 0.3) < 0.01 && Math.abs(twin().bag!.fuel - bag().bag!.fuel) < 0.6)
  } finally {
    delete page.document
  }
})
