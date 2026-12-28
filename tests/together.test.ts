// Playing together inside All the Spaces (src/ats): the simulation's side of
// it (players arriving and leaving mid-run, a puppet copy) and the compact
// forms the run's owner and the others exchange.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, known, type Zombie } from '../src/sim'
import type { World } from '../src/world'
import type { Portal } from '@allthespaces/portal'
import { Together, type Company } from '../src/ats/together'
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
  Object.assign(list[1], { roused: true })
  Object.assign(list[2], { roused: true, knelt: true })
  const text = packZombies(list)
  assert.ok(text.length < 200 * 44, 'about 43 characters each')
  const back = unpackZombies(text)
  assert.equal(back.length, list.length)
  for (const [i, r] of back.entries()) {
    const m = list[i]
    assert.equal(r.id, m.id)
    assert.equal(r.kind, m.kind)
    assert.equal(r.hp, Math.round(m.hp))
    assert.equal(r.roused, m.roused)
    assert.equal(r.knelt, m.knelt)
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

test("a guest rides in the owner's car: a smooth ride, and shots leave from where they see", async () => {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  // Six ticks each way: about 200 ms there and back.
  const wire: { at: number; go: () => void }[] = []
  let now = 0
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
        send: (type: string, body: unknown, to: string) => {
          const text = JSON.stringify(body)
          wire.push({ at: now + 6, go: () => ears.get(to)?.get(type)?.(JSON.parse(text), id) })
        },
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
    const [car, twin] = [sim, copy].map((s) => {
      s.state.infiltration = false
      s.state.zombies = []
      const v = s.state.vehicles.find((v) => v.name === 'Sedan')!,
        c = s.state.sectors.find((a) => a.name === 'Congress')! as unknown as { x: number; z: number; yaw: number }
      s.state.vehicles = [v]
      Object.assign(v, { x: c.x, z: c.z, y: s.ground(c.x, c.z), yaw: c.yaw, driver: 'owner' })
      Object.assign(s.state.players.owner, { x: v.x, y: v.y, z: v.z, vehicle: v.id, roof: '', inside: '' })
      Object.assign(s.state.players.guest, { x: v.x + 2 * Math.cos(v.yaw), y: v.y, z: v.z + 2 * Math.sin(v.yaw), roof: '', inside: '' })
      return () => s.state.vehicles[0]
    })
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    const hit = (s: typeof sim, v: typeof sim.state.vehicles[0], harm: number) =>
      (s as unknown as { wreck: (...a: unknown[]) => void }).wreck(v, s.state.players.owner, harm, 'crash', { at: { x: v.x + 9 * Math.sin(v.yaw), z: v.z - 9 * Math.cos(v.yaw) }, by: 'wall' })
    // Where the guest saw the car as they gave each command, and where it was when that was used.
    const saw = new Map<number, { x: number; z: number }>()
    let last = { x: twin().x, z: twin().z },
      jolt = 0,
      off = 0,
      fast = 0,
      was = 0
    for (let i = 0; i < 60 * 8; i++, now++) {
      for (const m of wire.splice(0).filter((m) => (m.at <= now ? (m.go(), false) : true))) wire.push(m)
      copy.step(theirs.commands(copy, 'guest', i === 20 ? { use: true } : { yaw: 1 }))
      // Struck on the owner's page, it is bent on the guest's; what the guest's
      // own copy makes of a crash bends nothing.
      if (i === 60 * 7) hit(sim, car(), 10)
      if (i === 60 * 7 - 20) hit(copy, twin(), 30)
      if (i === 60 * 7 - 1) assert.ok(!twin().dents?.some((d) => d[3] === 300))
      const seq = (theirs as unknown as { seq: number }).seq
      theirs.frame(copy, 'guest', [], 1 / 60)
      saw.set(seq + 1, { x: twin().x, z: twin().z })
      sim.step(mine.commands(sim, 'owner', i > 60 ? { forward: 1, right: 0.12 * Math.sin(i / 40) } : {}))
      mine.frame(sim, 'owner', [], 1 / 60)
      const speed = Math.hypot(twin().x - last.x, twin().z - last.z) * 60
      last = { x: twin().x, z: twin().z }
      if (i > 150 && car().speed > 5) {
        jolt = Math.max(jolt, Math.abs(speed - was))
        const used = (mine as unknown as { queues: Map<string, { seq: number }> }).queues.get('guest')!.seq,
          then = saw.get(used)
        if (then) off = Math.max(off, Math.hypot(then.x - car().x, then.z - car().z))
        fast = Math.max(fast, car().speed)
        const p = copy.state.players.guest
        assert.ok(Math.hypot(p.x - twin().x, p.z - twin().z) < 1.3, 'in their seat')
      }
      was = speed
    }
    assert.equal(sim.state.players.guest.seat, car().id)
    assert.equal(copy.state.players.guest.seat, car().id)
    assert.ok(car().dents!.some((d) => d[4] === 'wall' && d[3] >= 100))
    assert.deepEqual(twin().dents, car().dents, 'both see the same damage')
    assert.ok(fast > 12, 'it went ' + fast)
    // Drawn as it came, ten times a second, the car would stand still and leap 1.2 m.
    assert.ok(jolt < fast * 0.35, `from one frame to the next its pace changed by ${jolt} at ${fast} m/s`)
    assert.ok(off < 0.8, 'their view of the car was off by ' + off)
  } finally {
    delete page.document
  }
})

test('an owner who steps away finds the run carried on, and comes back into it as they were', async () => {
  // A session that says who is present and keeps the run, as the relay does.
  type Hear = (body: unknown, from: string) => void
  const people = new Map<string, { ears: Map<string, Hear>; changes: Map<string, (v: unknown) => void>; list?: (a: { id: string }[]) => void }>()
  let present = ['p1', 'p2']
  const values = new Map<string, unknown>()
  const company = (id: string): Company => {
    const me = { ears: new Map<string, Hear>(), changes: new Map<string, (v: unknown) => void>(), list: undefined as ((a: { id: string }[]) => void) | undefined }
    people.set(id, me)
    return {
      me: { id },
      session: {
        get players() {
          return present.map((id) => ({ id }))
        },
        get: (key) => (values.get(key) as never) ?? null,
        set: async (key, value) => {
          values.set(key, value)
          for (const p of people.values()) p.changes.get(key)?.(structuredClone(value))
        },
        onChange: (key, listener) => me.changes.set(key, listener as unknown as (v: unknown) => void),
        on: (kind, listener) => me.ears.set(kind, listener as unknown as Hear),
        onPlayers: (listener) => (me.list = listener),
        send: (kind, body, to) => people.get(to!)?.ears.get(kind)?.(structuredClone(body), id),
      },
    }
  }
  const only = (...ids: string[]) => {
    present = ids
    for (const p of people.values()) p.list?.(ids.map((id) => ({ id })))
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {}, remove() {} } } }
  try {
    const first = new Together(company('p1'), () => 'runner')
    const second = new Together(company('p2'), () => 'marksman')
    const sim = await createSim(world, ['p1'], 'runner')
    const copy = await createSim(world, ['p2'], 'marksman')
    for (const s of [sim, copy]) {
      s.state.infiltration = false
      s.state.zombies = []
    }
    const go = (ticks: number, who: [Together, typeof sim, string][] = [[first, sim, 'p1'], [second, copy, 'p2']]) => {
      for (let i = 0; i < ticks; i++)
        for (const [t, s, id] of who) {
          s.step(t.commands(s, id, {}))
          t.frame(s, id, [], 1 / 60)
        }
    }
    sim.state.skies = 7
    first.own(sim)
    second.follow(copy, first.run!)
    go(30)
    assert.deepEqual(Object.keys(copy.state.players).sort(), ['p1', 'p2'])
    assert.equal(copy.state.skies, 7, 'friends stand under the same sky')
    Object.assign(sim.state.players.p1, { kills: 7, hp: 61 })
    // Two up the street: one that has seen them, and a Heavy that has been on its knee.
    const { x, y, z } = sim.state.players.p1
    const after = sim.spawn({ x, y, z: z - 24 }, '', 'shambler'),
      big = sim.spawn({ x: x + 3, y, z: z - 28 }, '', 'heavy')
    after.roused = big.roused = big.knelt = true
    go(30)
    // The owner's phone is put away: the other carries the run on.
    only('p2')
    go(30, [[second, copy, 'p2']])
    assert.ok(second.owns() && !copy.puppet && sim.puppet)
    const theirs = (id: string) => copy.state.zombies.find((m) => m.id === id)!
    assert.ok(theirs(after.id).roused && theirs(after.id).act !== 'notice', 'it does not stop to take them in again')
    assert.ok(theirs(big.id).knelt)
    copy.state.zombies = []
    assert.equal(copy.state.skies, 7, 'and it stays over the run they carry on')
    assert.deepEqual(Object.keys(copy.state.players), ['p2'])
    // Back: in the other's run now, with what they had.
    only('p1', 'p2')
    go(60)
    assert.ok(!first.owns() && second.owns())
    assert.equal(copy.state.players.p1.kills, 7)
    // Not the 100 of a fresh start, though a quiet second or two heals a little.
    assert.ok(sim.state.players.p1.hp >= 61 && sim.state.players.p1.hp < 80)
    assert.ok(Math.hypot(copy.state.players.p1.x - copy.state.players.p2.x, copy.state.players.p1.z - copy.state.players.p2.z) < 6)
    // The other way round: a guest who drops out and returns.
    copy.state.players.p1.kills = 9
    only('p2')
    go(30, [[second, copy, 'p2']])
    only('p1', 'p2')
    go(60)
    assert.equal(copy.state.players.p1.kills, 9)
    assert.ok(second.owns())
    // The room is gone: what is here goes on alone.
    first.part()
    assert.ok(!sim.puppet)
    assert.deepEqual(Object.keys(sim.state.players), ['p1'])
  } finally {
    delete page.document
  }
})
