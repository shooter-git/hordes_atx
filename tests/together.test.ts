// Playing together inside All the Spaces (src/ats): the simulation's side of
// it (players arriving and leaving mid-run, a puppet copy) and the compact
// forms the run's owner and the others exchange.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, known, type Kind, type Setup, type Sfx, type Simulation, type Zombie } from '../src/sim'
import type { World } from '../src/world'
import type { Portal } from '@allthespaces/portal'
import { Together, type Company } from '../src/ats/together'
import { held, packCommand, packZombies, unpackCommand, unpackZombies } from '../src/ats/wire'
import { isMessage, sizes } from '../src/friends/protocol'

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

// ---- What the line between them carries ------------------------------------------
// A host and friends with the clock made up. Nothing is stepped but the time:
// what counts is what leaves, when it comes and what is made of it.
type Told = { t: number; c: number[]; z: string; e: unknown[][]; b?: [number, number, number, string] }
class Lines {
  tick = 0
  readonly at = new Map<string, { together: Together; sim: Simulation }>()
  /** Snapshots, to whom: the ticks they left and came. */
  readonly left: { to: string; tick: number; size: number; body: Told; came?: number }[] = []
  /** Megabits a second to each friend; none: as fast as they come. */
  readonly rate: { [id: string]: number } = {}
  /** Until this tick nothing gets through. */
  silent = 0
  /** Pages that are hidden: what comes in is heard, and nothing else runs. */
  readonly hidden = new Set<string>()
  /** Pages at work on a long picture at this tick: they hear nothing, and then all of it at once. */
  readonly busy: { [id: string]: (tick: number) => boolean } = {}
  /** And at the ticks at which the next picture comes before what has come in. */
  readonly deaf: { [id: string]: (tick: number) => boolean } = {}
  /** What happens on a friend's own page with their next picture. */
  readonly own: { [id: string]: Sfx[] } = {}
  /** Ticks under way, for each message anew. */
  way = () => 1.5
  readonly said: { from: string; body: { s: number; c: unknown[]; k?: number }; to: string }[] = []
  private readonly free = new Map<string, number>()
  private readonly last = new Map<string, number>()
  private wire: { to: string; at: number; go: () => void }[] = []
  readonly ears = new Map<string, (body: unknown, from: string) => void>()
  private readonly values = new Map<string, unknown>()
  /** Everyone in the room, as each of them hears of it. */
  readonly players: { id: string; name: string; away?: boolean }[]
  constructor(
    readonly ids: string[],
    private readonly answers?: boolean,
  ) {
    this.players = ids.map((id) => ({ id, name: 'The one called ' + id }))
  }
  private post(from: string, to: string, kind: string, body: unknown) {
    const text = JSON.stringify(body ?? null),
      line = from + to,
      start = Math.max(this.tick, this.silent, this.free.get(line) ?? 0),
      done = start + (this.rate[to] ? (text.length * 8 * 60) / (this.rate[to] * 1e6) : 0)
    this.free.set(line, done)
    const snap = kind === 'snap' ? (JSON.parse(text) as Told & { hd: { t: number; b?: Told['b'] } }) : undefined,
      one = snap?.z === undefined ? undefined : { to, tick: this.tick, size: text.length, body: { t: snap.hd.t, c: snap.c, z: snap.z, e: snap.e, b: snap.hd.b }, came: undefined as number | undefined }
    if (one) this.left.push(one)
    if (kind === 'in') this.said.push({ from, to, body: JSON.parse(text) })
    // None overtakes another.
    const at = Math.max(this.tick + 1, done + this.way(), this.last.get(line) ?? 0)
    this.last.set(line, at)
    this.wire.push({
      to,
      at,
      go: () => {
        if (one) one.came = this.tick
        this.ears.get(to + kind)?.(JSON.parse(text), from)
      },
    })
  }
  private company(id: string) {
    return {
      me: { id },
      session: {
        players: this.players,
        ...(this.answers === undefined ? {} : { answers: this.answers }),
        get: (key: string) => this.values.get(key) ?? null,
        set: async (key: string, value: unknown) => {
          this.values.set(key, value)
          for (const to of this.ids) this.post(id, to, 'set ' + key, value)
        },
        onChange: (key: string, f: (body: unknown, from: string) => void) => this.ears.set(id + 'set ' + key, f),
        on: (kind: string, f: (body: unknown, from: string) => void) => this.ears.set(id + kind, f),
        onPlayers: () => {},
        send: (kind: string, body: unknown, to: string) => this.post(id, to, kind, body),
      },
    } as unknown as Company
  }
  static async open(ids: string[], rate: { [id: string]: number } = {}, answers?: boolean, setup?: Setup) {
    const lines = new Lines(ids, answers)
    Object.assign(lines.rate, rate)
    performance.now = () => (lines.tick * 1000) / 60
    for (const id of ids) lines.at.set(id, { together: new Together(lines.company(id), () => 'runner'), sim: await createSim(world, [id], 'runner', setup) })
    const [host, ...rest] = [...lines.at.values()]
    host.together.own(host.sim)
    for (const { together, sim } of rest) {
      together.run = host.together.run
      together.follow(sim, host.together.run!)
    }
    return lines
  }
  /** `each` gives what happens in the host's run with every tick; `every`: ticks to a picture, where it isn't one. */
  async go(ticks: number, each?: (i: number) => Sfx[] | void, heard?: (id: string, events: Sfx[]) => void, every: { [id: string]: number } = {}) {
    let events: Sfx[] = []
    const owed: { [id: string]: number } = {}
    for (let i = 0; i < ticks; i++) {
      this.tick++
      const due = this.wire.filter((m) => m.at <= this.tick && !this.busy[m.to]?.(this.tick) && !this.deaf[m.to]?.(this.tick))
      this.wire = this.wire.filter((m) => !due.includes(m))
      for (const m of due) m.go()
      await null
      for (const [id, { together, sim }] of this.at) {
        if (this.hidden.has(id)) continue
        const mine: Sfx[] = together.owns() ? (events = [...events, ...(each?.(i) ?? [])]) : (this.own[id]?.splice(0) ?? []),
          n = every[id] ?? 1
        owed[id] = (owed[id] ?? 0) + 1
        if (this.busy[id]?.(this.tick)) continue
        // As src/main.ts does it: every step that is owed, up to half a second of them, and a picture of a tenth of a second at most.
        const steps = Math.min(30, owed[id])
        owed[id] = 0
        for (let k = 0; k < steps; k++) {
          sim.state.tick++
          sim.state.hours += 1 / 60 / sim.state.secondsPerHour
          together.commands(sim, id, {})
        }
        if (i % n) continue
        together.frame(sim, id, mine, this.busy[id] ? Math.min(0.1, steps / 60) : n / 60, this.busy[id] && steps / 60)
        if (together.owns()) events = []
        else heard?.(id, mine)
      }
    }
  }
  /** Of the snapshots to this friend that left since this tick. */
  to(id: string, since: number) {
    const list = this.left.filter((s) => s.to === id && s.tick >= since),
      ages = list.filter((s) => s.came).map((s) => (s.came! - s.tick) / 60).sort((a, b) => a - b),
      gaps = list.slice(1).map((s, i) => (s.tick - list[i].tick) / 60)
    return { list, rate: list.length / ((this.tick - since) / 60), age: ages[Math.floor(ages.length * 0.95)] ?? Infinity, gap: Math.max(...gaps), under: list.filter((s) => !s.came).length }
  }
}
const clock = performance.now
const made = (name: string, options: { timeout?: number }, f: () => Promise<void>) =>
  test(name, options, async () => {
    const page = globalThis as { document?: unknown }
    page.document = { documentElement: { classList: { toggle() {}, remove() {} } } }
    try {
      await f()
    } finally {
      delete page.document
      performance.now = clock
    }
  })
const thin = 0.5

made('a friend on a thin line gets fewer snapshots, evenly, and sees the run as it is', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], { p2: thin })
  await lines.go(60 * 40)
  const { rate, age, gap, under } = lines.to('p2', 60 * 10)
  assert.ok(age < 0.7, `the world on their screen was ${age} s old`)
  assert.ok(under < 4, under + ' still on their way')
  assert.ok(rate > 2.5 && rate < 6, rate + ' a second')
  // Not a second of nothing and then several at once.
  assert.ok(gap < 0.55, `${gap} s between two of them`)
})

made('for minutes on end a thin line gets no slower', { timeout: 120_000 }, async () => {
  const lines = await Lines.open(['p1', 'p2'], { p2: thin })
  await lines.go(60 * 180)
  const early = lines.to('p2', 60 * 10).list.filter((s) => s.tick < 60 * 60),
    late = lines.to('p2', 60 * 130)
  const mean = (l: typeof early) => l.filter((s) => s.came).reduce((n, s, _, a) => n + (s.came! - s.tick) / 60 / a.length, 0)
  assert.ok(mean(late.list) < mean(early) + 0.1, `${mean(late.list)} s old in the third minute, ${mean(early)} in the first`)
  assert.ok(late.age < 0.7, `${late.age}`)
})

made('on a line that carries less than two a second the world is a little old, and gets no older', { timeout: 120_000 }, async () => {
  const lines = await Lines.open(['p1', 'p2'], { p2: 0.2 })
  await lines.go(60 * 100)
  const { list, age, under } = lines.to('p2', 60 * 40)
  assert.ok(age < 3, `after forty seconds it was ${age} s old`)
  assert.ok(under < 4, under + ' still on their way')
  const late = list.filter((s) => s.came && s.tick > 60 * 80).map((s) => (s.came! - s.tick) / 60)
  assert.ok(late.length > 15 && Math.max(...late) < 3, `and at the end ${Math.max(...late)}, ${late.length} of them`)
})

made('on a good line ten a second leave, and to a page that never says what came as well', {}, async () => {
  for (const [answers, rate] of [[undefined, {}], [undefined, { p2: 1.6 }], [false, { p2: thin }]] as const) {
    const lines = await Lines.open(['p1', 'p2'], rate, answers)
    await lines.go(60 * 20)
    assert.equal(lines.to('p2', 60 * 5 + 1).list.length, 150)
    assert.equal(lines.said.some((m) => m.body.k !== undefined), answers !== false)
    // Every message has just what the relay lets through.
    for (const { body } of lines.said) assert.ok(isMessage('in', body as never) && Object.keys(body).length === (body.k === undefined ? 2 : 3))
  }
})

made('what happens and the whole of the run come once each, though snapshots are held back', {}, async () => {
  // The third has a good line, and a page that makes five pictures a second.
  const lines = await Lines.open(['p1', 'p2', 'p3'], { p2: thin })
  const { sim } = lines.at.get('p1')!,
    friend = lines.at.get('p2')!.together as unknown as { stored: string },
    { x, y, z } = sim.state.players.p1
  const heard: { [id: string]: string[] } = { p2: [], p3: [] },
    copies = new Set<string>()
  await lines.go(
    60 * 60,
    (i) => (i % 7 === 0 && i < 60 * 58 ? [{ type: 'shot', id: 'someone', name: 'n' + i, x, y, z }] : []),
    (id, events) => {
      for (const e of events) if (e.id === 'someone') heard[id].push(e.name)
      if (friend.stored) copies.add(friend.stored)
    },
    { p3: 12 },
  )
  const all = Array.from({ length: Math.ceil((60 * 58) / 7) }, (_, i) => 'n' + i * 7),
    first = (id: string) => all.indexOf(heard[id][0])
  for (const id of ['p2', 'p3']) {
    assert.ok(first(id) >= 0 && first(id) < 12, 'from when they came in')
    assert.deepEqual(heard[id], all.slice(first(id)), id)
  }
  // Every piece of the copy they have, in its place, and each sent once.
  const parts = lines.to('p2', 0).list.map((s) => s.body.b!),
    [copy] = parts[0],
    one = parts.filter((b) => b[0] === copy)
  assert.deepEqual(one.map((b) => b[1]), one.map((_, i) => i))
  assert.equal(one.at(-1)![1], one.at(-1)![2] - 1)
  assert.ok(copies.has(one.map((b) => b[3]).join('')) && copies.size >= 1)
  assert.ok((JSON.parse(one.map((b) => b[3]).join('').replaceAll('~', '"')) as { caches: unknown[] }).caches.length > 0)
})

// The same numbers each time.
const dice = (seed: number) => () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff

made('a host whose page stands still for a moment does not take a long way for a thin line', {}, async () => {
  for (const [rate, least] of [[undefined, 9.3], [0.6, 3.6]] as const) {
    const lines = await Lines.open(['p1', 'p2'], rate ? { p2: rate } : {}),
      roll = dice(7)
    // 40 to 120 ms each way. Every five seconds the picture a snapshot has left with takes 0.4 s.
    lines.way = () => 5 + (roll() - 0.5) * 4.8
    let from = -Infinity
    lines.busy.p1 = (t) => {
      if (t > from + 324 && lines.left.at(-1)?.tick === t - 1) from = t
      return t < from + 24
    }
    await lines.go(60 * 50)
    const { rate: sent, age } = lines.to('p2', 60 * 10)
    assert.ok(sent > least, `${sent} a second at ${rate}`)
    assert.ok(age < 0.7, `${age} s old`)
    while (lines.busy.p1(lines.tick + 1)) await lines.go(1)
    await lines.go(12)
    if (!rate) assert.equal(lines.at.get('p1')!.together.connection, 'Connection: good')
  }
})

made('a line that turns longer all at once is soon sent as much as before', {}, async () => {
  for (const ticks of [6, 15]) {
    const lines = await Lines.open(['p1', 'p2']),
      roll = dice(7)
    // From the house's network to the street's: 100 or 250 ms more each way.
    lines.way = () => (lines.tick < 600 ? 2 : 2 + ticks + roll() * 4.8)
    await lines.go(60 * 35)
    const { rate, age } = lines.to('p2', 60 * 20)
    assert.ok(rate > 8, `${rate} a second with ${ticks} ticks more`)
    assert.ok(age < 0.5, `${age} s old`)
  }
})

made('over the thinnest line they go one at a time', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], { p2: 0.2 })
  await lines.go(60 * 40)
  const ages = lines.to('p2', 60 * 10).list.filter((s) => s.came).map((s) => (s.came! - s.tick) / 60).sort((a, b) => a - b)
  assert.ok(ages[ages.length >> 1] < 1, `${ages[ages.length >> 1]} s old`)
  assert.ok(ages.length > 40, ages.length + ' in half a minute')
})

made('a slow host sends a snapshot with every picture, or as many as the line carries', {}, async () => {
  // At every other picture or so the next one is begun before anything that came in is heard.
  for (const [rate, from, to, late, share] of [
    [undefined, 7, 15, 0, 0.98], [undefined, 7, 15, 0.5, 0.98], [undefined, 20, 40, 0.5, 0.98], [0.4, 10, 30, 0, 0.85], [0.4, 7, 15, 0, 0.48], [0.6, 10, 30, 0.5, 0.85],
  ] as const) {
    const lines = await Lines.open(['p1', 'p2'], rate ? { p2: rate } : {}),
      roll = dice(7),
      drawn = new Set<number>()
    for (let t = 1; t < 60 * 60; t += Math.floor(from + roll() * (to - from))) drawn.add(t)
    lines.way = () => 5 + (roll() - 0.5) * 4.8
    const deaf = new Set([...drawn].filter(() => roll() < late))
    lines.busy.p1 = (t) => !drawn.has(t)
    lines.deaf.p1 = (t) => deaf.has(t)
    await lines.go(60 * 50)
    const { list, age } = lines.to('p2', 60 * 10),
      pictures = [...drawn].filter((t) => t >= 60 * 10 && t <= lines.tick).length
    assert.ok(list.length >= pictures * share, `${list.length} snapshots with ${pictures} pictures, at ${rate}`)
    assert.ok(age < 1, `${age} s old`)
  }
})

made('one friend on a thin line costs the others nothing, and gets the whole run all the same', {}, async () => {
  const lines = await Lines.open(['p1', 'p2', 'p3', 'p4'], { p3: 0.3 })
  await lines.go(60 * 60)
  for (const id of ['p2', 'p4']) assert.equal(lines.to(id, 60 * 5 + 1).list.length, 550)
  // Ten a second leave until the first answers tell: what has piled up by then is gone in twenty seconds.
  const slow = lines.to('p3', 60 * 20),
    worst = Math.max(...lines.to('p3', 0).list.filter((s) => s.came).map((s) => (s.came! - s.tick) / 60))
  assert.ok(slow.age < 0.8, `${slow.age} s old`)
  assert.ok(worst < 4.5, `${worst} s old at the start`)
  // The others are given a new copy long before this one has the last.
  const quick = lines.to('p2', 0).list.map((s) => s.body.b!),
    mine = lines.to('p3', 0).list.map((s) => s.body.b!)
  const took = (l: typeof mine, list: { tick: number }[]) => {
    const last = l.findIndex((b) => b[1] === b[2] - 1)
    return last < 0 ? Infinity : (list[last].tick - list[l.findIndex((b) => b[0] === l[last][0])].tick) / 60
  }
  const all = took(mine, lines.to('p3', 0).list)
  assert.ok(all < 3.2 * took(quick, lines.to('p2', 0).list), `a copy took ${all} s`)
  assert.ok((lines.at.get('p3')!.together as unknown as { stored: string }).stored)
})

made('a hidden page is sent little, and is back in the run at once', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'])
  await lines.go(60 * 5)
  lines.hidden.add('p2')
  await lines.go(60 * 6)
  // One now and then all the same, in case it is the line that has lost them.
  assert.ok(lines.to('p2', 60 * 7).rate <= 0.6 && lines.to('p2', 60 * 7).rate > 0.2, lines.to('p2', 60 * 7).rate + ' a second to nobody')
  lines.hidden.delete('p2')
  const back = lines.tick
  await lines.go(60 * 4)
  assert.ok(lines.to('p2', back).rate > 9, 'then ' + lines.to('p2', back).rate)
  // One that is still getting ready gives no commands. It says that the first has come all the same.
  const early = await Lines.open(['p1', 'p2'], { p2: thin })
  early.hidden.add('p2')
  await early.go(60 * 5)
  assert.ok(early.to('p2', 60 * 2).rate <= 0.7, early.to('p2', 60 * 2).rate + ' a second before it could look')
})

made('whoever takes the run over finds out for themselves what each line carries', {}, async () => {
  const lines = await Lines.open(['p1', 'p2', 'p3'], { p2: thin, p3: thin })
  await lines.go(60 * 20)
  const every = (id: string, to: string) => (lines.at.get(id)!.together as unknown as { lines: Map<string, { every: number; tells: boolean }> }).lines.get(to)
  assert.ok(every('p1', 'p2')!.every > 0.15 && every('p1', 'p3')!.every > 0.15)
  // Just as one copy of the run is through and the next would begin: that one is not mixed up with the last.
  const given = (lines.at.get('p1')!.together as unknown as { given: Map<string, { from: number; text: string }> }).given
  while (given.get('p2')!.from < given.get('p2')!.text.length) await lines.go(1)
  // Its last words leave at once, whatever the line is like, and then all of the run.
  const before = lines.left.length
  lines.at.get('p1')!.together.hidden(true)
  lines.hidden.add('p1')
  assert.equal(lines.left.length, before + 2)
  const at = lines.tick
  // The host's own way out was wide. What comes now is from the second's page.
  delete lines.rate.p3
  await lines.go(60 * 12)
  const { together } = lines.at.get('p2')!
  assert.ok(together.owns())
  const now = lines.to('p3', at).list.filter((s) => s.tick > at + 60 * 9)
  assert.ok(now.length > 25, now.length + ' in three seconds')
  // What the first one's snapshots were is nothing to the second.
  const word = lines.said.filter((m) => m.from === 'p3' && m.to === 'p2')
  assert.equal(word[0].body.k, undefined)
  assert.ok(word.at(-1)!.body.k)
  assert.equal(every('p1', 'p3'), undefined)
})

made('the pause menu says in plain words how the line is, and whose computer holds things up', {}, async () => {
  const words = async (rate: { [id: string]: number }, every = {}, answers?: boolean) => {
    const lines = await Lines.open(['p1', 'p2'], rate, answers)
    assert.equal(lines.at.get('p1')!.together.connection, '', 'alone there is nothing to say')
    await lines.go(60 * 12, undefined, undefined, every)
    return ['p1', 'p2'].map((id) => lines.at.get(id)!.together)
  }
  const [host, friend] = await words({})
  assert.deepEqual([host.connection, friend.connection], ['Connection: good', 'Connection: good'])
  const thinly = await words({ p2: 0.4 })
  assert.match(thinly[0].connection, /^Connection: slow, The one called p2 sees the run 0\.\d s late$/)
  assert.match(thinly[1].connection, /^Connection: slow, the picture is 0\.\d s behind$/)
  assert.match(thinly[1].figures.line!, /^friend, 0\.\d\d s behind, [2-5]\.\d snapshots\/s, host 60 pictures\/s, 60 pictures\/s here$/)
  const labours = await words({}, { p1: 10 })
  assert.match(labours[0].connection, /^This device is struggling/)
  assert.match(labours[1].connection, /^The one called p1’s device is struggling/)
  // Through a relay that lets no word of it through, the friend still knows.
  const mute = await words({ p2: 0.5 }, {}, false)
  assert.equal(mute[0].connection, '')
  assert.match(mute[1].connection, /^Connection: slow, the picture is [2-9]\.\d s behind$/)
  mute[1].part()
  assert.equal(mute[1].connection, '')
  assert.deepEqual(mute[1].figures, { line: undefined })
  for (const t of [...thinly, ...labours, ...mute]) assert.doesNotMatch(t.connection, /[!\u2014<>&]/)
})

// One of them on Congress, and a friend in the middle of the street.
async function chased(kind: Kind, from: number) {
  const lines = await Lines.open(['p1', 'p2'])
  const { sim } = lines.at.get('p1')!,
    copy = lines.at.get('p2')!.sim,
    c = sim.state.sectors.find((a) => a.name === 'Congress')! as unknown as { x: number; z: number; yaw: number },
    at = (along: number) => {
      const x = c.x + Math.sin(c.yaw) * along,
        z = c.z - Math.cos(c.yaw) * along
      return { x, z, y: sim.ground(x, z) }
    }
  for (const s of [sim, copy]) {
    s.state.zombies = []
    s.state.vehicles = []
  }
  await lines.go(20)
  for (const s of [sim, copy]) Object.assign(s.state.players.p2, { ...at(0), inside: '', roof: '' })
  Object.assign(sim.state.players.p1, { ...at(-60), inside: '', roof: '' })
  const m = sim.spawn(at(from), '', kind)
  // The rules take note of it, and stand still from then on.
  sim.step({})
  const along = (a: { x: number; z: number }) => (a.x - c.x) * Math.sin(c.yaw) - (a.z - c.z) * Math.cos(c.yaw)
  const shown = () => {
    const z = copy.state.zombies.find((a) => a.id === m.id)
    return z ? along(z) : NaN
  }
  // The friend shoots it, and for the host that shot goes past it.
  const fell = (z: Zombie) => {
    Object.assign(z, { hp: 0, dead: 1 / 60 })
    ;(lines.own.p2 ??= []).push({ type: 'hit', id: z.id, name: 'torso', by: 'p2', kill: true, x: z.x, y: z.y, z: z.z })
  }
  return { lines, sim, copy, m, at, shown, fell }
}

// They fire it, as their own page says.
const fired = (name: string): Sfx => ({ type: 'shot', id: 'p2', name, x: 0, y: 0, z: 0 })

made('through a silence of the line a runner runs on, and stops at arm’s reach', {}, async () => {
  for (const [from, still] of [[16, 0], [7, 0], [16, 1]]) {
    const { lines, m, at, shown } = await chased('runner', from + 9)
    let d = from + 9,
      last = NaN,
      step = 0,
      least = Infinity
    const seen: number[] = []
    const go = (ticks: number) =>
      lines.go(
        ticks,
        () => {
          d = Math.max(1.45, d - 4.5 / 60)
          // One that stands is not made to run.
          Object.assign(m, still ? {} : at(d))
        },
        () => {
          const now = shown()
          step = Math.max(step, Math.abs(now - last) || 0)
          last = now
          if (now) least = Math.min(least, now)
          seen.push(now)
        },
      )
    await go(120)
    const before = last
    step = 0
    lines.silent = lines.tick + 90
    seen.length = 0
    await go(150)
    if (still) {
      assert.ok(Math.abs(last - before) < 0.05, 'it stands')
      continue
    }
    assert.ok(seen[84] < before - 4 || seen[84] < 1.6, `after 1.4 s of silence at ${seen[84]} m, from ${before}`)
    assert.ok(step < 0.6, `moved ${step} m from one picture to the next`)
    assert.ok(least > 1.3, `drawn as near as ${least} m`)
    // They are always shown a little ahead, so that a shot meets them.
    assert.ok(last <= d + 0.05 && last > d - 0.8, `${last} m, and really ${d}`)
  }
})

made('whoever comes back in the middle of a copy of the run is given it from the beginning', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], { p2: thin })
  const host = lines.at.get('p1')!.together as unknown as { given: Map<string, { from: number; text: string }> },
    { together } = lines.at.get('p2')!
  while (!((host.given.get('p2')?.from ?? 0) > 12_000)) await lines.go(6)
  // As when their line broke for a moment: what they had of it is forgotten.
  together['back']()
  await lines.go(60 * 8)
  const { copy, count } = together['arriving'],
    parts = together['arriving'].parts
  assert.ok(copy && count > 5, `${count} pieces`)
  for (let i = 0; i < count; i++) assert.ok(parts[i], `the piece ${i} is missing`)
})

made('while a friend’s line is dead the host reads so, but not of one who has put the page away', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'])
  const host = lines.at.get('p1')!.together
  await lines.go(60 * 10)
  assert.equal(host.connection, 'Connection: good')
  lines.silent = lines.tick + 60 * 8
  await lines.go(60 * 5)
  assert.match(host.connection, /^Connection: slow, The one called p2 sees the run (4\.[89]|5\.[01]) s late$/)
  assert.match(host.figures.line!, /, friend [45]\.\d\d s behind, /)
  lines.players[1].away = true
  assert.equal(host.connection, '')
  delete lines.players[1].away
  await lines.go(60 * 8)
  assert.equal(host.connection, 'Connection: good')
  // And on a long way there and back, where nothing waits, it is as good as ever.
  assert.ok(host['lines'].get('p2')!.behind(host['now']) < 0.2)
})

made('after the run has changed hands it is whoever runs it now whose device is named', {}, async () => {
  const lines = await Lines.open(['p1', 'p2', 'p3'])
  await lines.go(60 * 4)
  lines.at.get('p1')!.together.hidden(true)
  await lines.go(60 * 2)
  lines.at.get('p1')!.together.hidden(false)
  await lines.go(60 * 8, undefined, undefined, { p2: 10 })
  assert.ok(lines.at.get('p2')!.together.owns())
  for (const id of ['p1', 'p3']) assert.match(lines.at.get(id)!.together.connection, /^The one called p2’s device is struggling/)
  // One without a name is not made one of.
  lines.players[1].name = ''
  assert.match(lines.at.get('p3')!.together.connection, /^The device that runs the game is struggling/)
})

made('two clocks that run apart do not make a good line look slow after an hour', {}, async () => {
  for (const fast of [1e-4, -1e-4]) {
    const lines = await Lines.open(['p1', 'p2'])
    await lines.go(60 * 5)
    const { together } = lines.at.get('p2')!,
      hear = lines.ears.get('p2snap')!,
      body = { hd: {}, z: '', c: [], p: [], e: [], v: [] },
      from = lines.tick
    // An hour of snapshots, without the pictures in between.
    while (lines.tick < from + 60 * 3600) {
      lines.tick += 6
      hear({ ...body, hd: { t: lines.tick, at: Math.round(((lines.tick - 2) * 1000 * (1 - fast)) / 60) } }, 'p1')
    }
    assert.equal(together.connection, 'Connection: good', String(together.figures.line))
  }
})

made('as the line falls silent they are looked at a few at a time, the near ones only', {}, async () => {
  const { lines, sim, copy, at } = await chased('runner', 9)
  const { together } = lines.at.get('p2')!,
    p = copy.state.players.p2,
    first = sim.state.zombies[0]
  copy.state.zombies = Array.from({ length: 120 }, (_, i) => Object.assign(structuredClone(first), { id: 'e' + (70_000 + i), ...at(6 + i * 0.6) }))
  const run = (m: Zombie) => {
    const d = Math.hypot(p.x - m.x, p.z - m.z)
    return { x: m.x, y: m.y, z: m.z, yaw: 0, vx: ((p.x - m.x) / d) * 4.7, vy: 0, vz: ((p.z - m.z) / d) * 4.7, spin: 0, age: 0.3, lead: 0, still: false, gap: 0.1, lasts: 0.25, gone: { x: 0, y: 0, z: 0 } }
  }
  const courses = (together as unknown as { targets: Map<string, ReturnType<typeof run> & { after?: string }> }).targets
  for (const m of copy.state.zombies) courses.set(m.id, run(m))
  const far = new Map(copy.state.zombies.map((m) => [m.id, Math.hypot(p.x - m.x, p.z - m.z)])),
    { visible } = copy
  let looks = 0,
    most = 0
  copy.visible = (...a) => (looks++, visible.apply(copy, a))
  for (let i = 0; i < 12; i++) {
    looks = 0
    together['smooth'](copy, 1 / 60)
    most = Math.max(most, looks)
  }
  assert.ok(most <= 8, `${most} in one picture`)
  const after = [...far].filter(([id]) => courses.get(id)!.after === 'p2').map(([, d]) => d)
  assert.ok(after.length > 50 && Math.max(...after) < 45, `${after.length} run on, from as far as ${Math.max(...after)} m`)
})

made('nobody runs on through a wall after a friend who has gone round a corner', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], {}, undefined, { start: 'congress', horde: 'outbreak' })
  const { sim, together } = lines.at.get('p2')!,
    p = sim.state.players.p2,
    c = sim.state.sectors.find((a) => a.name === 'Congress')! as unknown as { x: number; z: number },
    runner = sim.state.zombies.find((m) => m.kind === 'runner' && m.hp > 0)!,
    eye = (a: { x: number; z: number }) => ({ x: a.x, y: sim.ground(a.x, a.z) + 1, z: a.z })
  const roll = dice(11)
  let corners = 0,
    inside = 0,
    ran = 0
  while (corners < 60) {
    const x = c.x + (roll() - 0.5) * 500,
      z = c.z + (roll() - 0.5) * 500,
      w = roll() * 6.283,
      r = 6 + roll() * 12,
      from = { x: x + Math.cos(w) * r, z: z + Math.sin(w) * r },
      go = roll() * 6.283,
      on = (i: number) => ({ x: x + (Math.cos(go) * i * 5) / 60, z: z + (Math.sin(go) * i * 5) / 60 })
    // In plain sight of each other, and two seconds later round a corner.
    if (sim.blocked(x, z, 0.5) || sim.blocked(from.x, from.z, 0.5) || Math.abs(sim.ground(x, z) - sim.ground(from.x, from.z)) > 1 || !sim.visible(eye(from), eye({ x, z }))) continue
    if (Array.from({ length: 24 }, (_, i) => on(5 * i + 5)).some((q) => sim.blocked(q.x, q.z, 0.4)) || sim.visible(eye(from), eye(on(120)))) continue
    corners++
    const y = sim.ground(from.x, from.z),
      m = Object.assign(structuredClone(runner), { ...from, y, inside: '', roof: '', hp: 50, climb: 0 })
    Object.assign(p, { x, z, y: sim.ground(x, z), hp: 100, inside: '', roof: '', vehicle: '' })
    sim.state.zombies = [m]
    const courses = (together as unknown as { targets: Map<string, unknown> }).targets
    courses.clear()
    courses.set(m.id, { ...from, y, yaw: 0, vx: ((x - from.x) / r) * 4.7, vy: 0, vz: ((z - from.z) / r) * 4.7, spin: 0, age: 0, lead: 0, still: false, gap: 0.1, lasts: 0.25, gone: { x: 0, y: 0, z: 0 } })
    for (let i = 1; i <= 120; i++) {
      Object.assign(p, on(i), { y: sim.ground(on(i).x, on(i).z) })
      together['smooth'](sim, 1 / 60)
      if (sim.solid(m.x, m.y + 1, m.z)) inside++
    }
    if (Math.hypot(m.x - from.x, m.z - from.z) > 2.5) ran++
  }
  // A few pictures at most, where one is eased in from a corner it cut.
  assert.ok(inside < 6, `${inside} pictures of one inside a house`)
  assert.ok(ran > 30, `${ran} of ${corners} ran on`)
})

made('whoever is given the run again after a break leaves everybody where the others had them', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], {}, undefined, { start: 'congress-1x9f2k', horde: 'outbreak' })
  await lines.go(30)
  const { sim, together } = lines.at.get('p1')!,
    p = sim.state.players.p1
  for (let i = 0; i < 5; i++) sim.step({})
  const director = sim['director'](),
    front = [...director['fronts']].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0],
    at = { x: front.x + front.to.x * 1.4, z: front.z + front.to.z * 1.4 },
    y = sim.ground(at.x, at.z),
    out = sim.state.zombies.filter((m) => m.hp > 0 && !m.inside && m.kind === 'shambler' && Math.hypot(m.x - p.x, m.z - p.z) < 150).slice(0, 5)
  // Some are on their way out of a window as the page is put away.
  for (const m of out) {
    Object.assign(m, { x: at.x - front.to.x * 2.5, z: at.z - front.to.z * 2.5, y })
    director['comeOut'](m, { at: { ...at, y }, to: front.to, wall: 1.4, sill: 0.6 })
  }
  assert.equal(director['through'].length, 5)
  together.hidden(true)
  // It is given back while the page still sleeps, or after some steps as a friend's.
  for (const steps of [0, 3]) {
    sim.puppet = true
    for (let i = 0; i < steps; i++) sim.step({})
    for (const [i, m] of out.entries()) Object.assign(m, sim.free(p.x + 26 + i, p.z + 5), { climb: 0 })
    together['takeOver'](sim)
    const was = out.map((m) => ({ x: m.x, z: m.z }))
    sim.step({})
    out.forEach((m, i) => assert.ok(m.hp <= 0 || Math.hypot(m.x - was[i].x, m.z - was[i].z) < 0.5, `${m.id} went ${Math.hypot(m.x - was[i].x, m.z - was[i].z).toFixed(1)} m in one step`))
  }
})

made('those there is no room for in a snapshot go on far off, and are no nearer all at once', {}, async () => {
  for (const rate of [undefined, 0.5]) {
    const { lines, sim, copy, m: runner, at } = await chased('runner', 150),
      p = sim.state.players.p2
    if (rate) lines.rate.p2 = rate
    // A crowd nearer than eighty metres that fills what is sent, and others beyond.
    const extra = (d: number, i: number) => {
      const m = sim.spawn(at(d), '', 'shambler')
      Object.assign(m, { x: m.x + ((i % 9) - 4) * 1.2 })
      return m
    }
    for (let i = 0; i < 200; i++) extra(8 + i * 0.36, i)
    const far = Array.from({ length: 60 }, (_, i) => extra(90 + i, i))
    sim.step({})
    let d = 150,
      off = 0,
      step = 0,
      last: { x: number; z: number } | undefined
    const shown = (id: string) => copy.state.zombies.find((a) => a.id === id)
    const go = (ticks: number, count: boolean) =>
      lines.go(
        ticks,
        () => void Object.assign(runner, at((d -= 4.5 / 60))),
        () => {
          const z = shown(runner.id)
          // The page has never heard of it at first.
          if (!z) return void (step = count ? Infinity : 0)
          if (count) off = Math.max(off, Math.hypot(z.x - runner.x, z.z - runner.z))
          if (count && last) step = Math.max(step, Math.hypot(z.x - last.x, z.z - last.z))
          last = { x: z.x, z: z.z }
        },
      )
    await go(60 * 3, false)
    const [gone, dies] = far
    // One is taken elsewhere, out of sight; one falls to somebody else.
    Object.assign(gone, at(200))
    Object.assign(dies, { hp: 0, dead: 0.1 })
    await go(60 * 11, true)
    const told = unpackZombies(lines.left.at(-1)!.body.z)
    assert.ok(told.length < 200 && !told.some((r) => r.id === runner.id), `${told.length} told of`)
    assert.ok(d < 90 && Math.hypot(runner.x - p.x, runner.z - p.z) > lines.left.at(-1)!.body.c[2], 'it is still one there is no room for')
    assert.ok(off < (rate ? 9 : 5), `it was shown ${off} m from where it was, at ${rate}`)
    assert.ok(step < 0.5, `it leapt ${step} m`)
    assert.ok(Math.hypot(shown(gone.id)!.x - gone.x, shown(gone.id)!.z - gone.z) < 0.5)
    assert.ok(shown(dies.id)!.hp <= 0 && shown(dies.id)!.dead > 5, 'it lies there')
    assert.ok(shown(far[2].id)!.hp > 0)
    for (const { size } of lines.left) assert.ok(size <= sizes.snap)
    // Whoever carries the run on has them there too, though their copy of it is older.
    const { together } = lines.at.get('p2')!
    while (!together['stored']) await go(6, false)
    d = 150
    await go(60 * 6, false)
    together['takeOver'](copy)
    const mine = shown(runner.id)!
    assert.ok(Math.hypot(mine.x - runner.x, mine.z - runner.z) < (rate ? 9 : 5), `it is ${Math.hypot(mine.x - runner.x, mine.z - runner.z)} m from there`)
  }
})

made('one that gets up again after a shot that missed for the host runs to where it is, and does not leap', {}, async () => {
  for (const [way, rate] of [[3, undefined], [9, undefined], [6, 0.4]] as const) {
    const { lines, copy, m, at, shown, fell } = await chased('runner', 20)
    lines.way = () => way
    if (rate) lines.rate.p2 = rate
    let d = 20
    const seen: number[] = [],
      up: boolean[] = [],
      off: number[] = [],
      mine = () => copy.state.zombies.find((a) => a.id === m.id)
    const go = (ticks: number) =>
      lines.go(
        ticks,
        () => void Object.assign(m, at((d += 6 / 60)), { speed: 6 }),
        () => void (seen.push(shown()), up.push(!!mine() && mine()!.hp > 0), off.push(shown() - d)),
      )
    await go(180)
    const usual = Math.max(...off.slice(90))
    seen.length = up.length = off.length = 0
    fell(mine()!)
    await go(120)
    const rose = up.indexOf(true)
    assert.ok(rose > 10 && !up.slice(0, rose).some(Boolean) && up.slice(rose).every(Boolean), 'it fell, and got up once')
    assert.ok(Math.abs(seen[rose - 1] - seen[0]) < 0.05, 'and lay still')
    // What it ran meanwhile it makes up in half a second, faster than it runs but no more than that.
    const most = Math.max(...seen.slice(rose + 5).map((v, i) => v - seen[rose + i - 1]))
    assert.ok(most < 1.7, `it went ${most} m in a tenth of a second, ${way} ticks each way`)
    assert.ok(Math.max(...off.slice(rose)) < usual + 0.3, `it was shown ${Math.max(...off.slice(rose))} m ahead, and is ${usual} on the whole`)
    assert.ok(Math.abs(off[rose + 36] - off[119]) < 0.6, `after 0.6 s it is ${off[rose + 36]} m from there`)
  }
})

made('whoever falls to a bolt falls once, though the commands reach the host in a heap', {}, async () => {
  for (const [gun, flight, stall, hits, next] of [['Crossbow', 14, 31, true], ['Crossbow', 18, 34, true], ['Compound bow', 20, 31, true], ['Crossbow', 14, 31, true, 'Pistol'], ['Crossbow', 14, 31, false], ['Pistol', 0, 31, true]] as const) {
    const { lines, sim, copy, m, fell } = await chased('shambler', 24),
      host = lines.at.get('p1')!.together as unknown as { queues: Map<string, { seq: number }> },
      friend = lines.at.get('p2')!.together as unknown as { seq: number }
    lines.way = () => 6
    for (const s of [sim, copy]) Object.assign(s.state.players.p2, { gear: [{ name: gun, ammo: 5, reserve: 5 }], slot: 0 })
    await lines.go(120)
    // The line stands still for a moment just as the friend shoots, and the host works it off two and three commands a tick.
    const from = lines.tick,
      shot = friend.seq + 1,
      up = [true]
    lines.deaf.p1 = (t) => t < from + stall
    ;(lines.own.p2 ??= []).push(fired(gun))
    let used = Infinity
    await lines.go(
      150,
      () => {
        if (used === Infinity && host.queues.get('p2')!.seq >= shot) used = lines.tick
        if (hits && lines.tick >= used + flight) Object.assign(m, { hp: 0, dead: (lines.tick - used - flight + 1) / 60 })
      },
      () => {
        const z = copy.state.zombies.find((a) => a.id === m.id)!
        // Someone quick has the next weapon up before the bolt is there.
        if (next) for (const s of [sim, copy]) s.state.players.p2.gear[0].name = next
        if (lines.tick === from + flight + 1) {
          fell(z)
          // And they shoot at somebody else.
          lines.own.p2!.push(fired(gun))
        }
        up.push(z.hp > 0)
      },
    )
    assert.ok(used > from + 25 && used < from + stall + 9, `the host used it after ${used - from} ticks`)
    const changes = up.filter((v, i) => i && v !== up[i - 1]).length
    assert.equal(changes, hits ? 1 : 2, `with a ${gun} it fell and got up ${changes} times`)
    // One that was missed does not lie there for long.
    if (!hits) assert.ok(up.lastIndexOf(false) - up.indexOf(false) < 60, `for ${up.lastIndexOf(false) - up.indexOf(false)} ticks`)
  }
})

made('whoever a bolt missed is soon up again, also where the host draws fewer than two pictures a second', {}, async () => {
  // The bolt is there after 14 ticks. After ten seconds it is no longer that one that kills.
  for (const flight of [14, 600]) {
    const times = 5
    let lay = 0
    for (let i = 0; i < times; i++) {
      const { lines, sim, copy, m, fell } = await chased('shambler', 24)
      lines.way = () => 3
      for (const s of [sim, copy]) Object.assign(s.state.players.p2, { gear: [{ name: 'Crossbow', ammo: 5, reserve: 5 }], slot: 0 })
      // Of each picture's time such a page makes up half a second, and is farther behind with every one.
      lines.busy.p1 = (t) => t % 40 > 0
      await lines.go(60 * 12 + i * 8)
      const from = lines.tick
      ;(lines.own.p2 ??= []).push(fired('Crossbow'))
      await lines.go(flight + 240, undefined, () => {
        const z = copy.state.zombies.find((a) => a.id === m.id)!
        if (lines.tick === from + flight + 1) fell(z)
        else if (z.hp <= 0) lay++
      })
      assert.ok(copy.state.zombies.find((a) => a.id === m.id)!.hp > 0, 'it is up again')
    }
    assert.ok(lay / times < 50, `it lay for ${lay / times} ticks on the whole`)
  }
})

made('whoever a bolt missed is soon up again, also when the friend had only just come back into the run', {}, async () => {
  for (const [way, wait, phase] of [[3, 1, 2], [3, 3, 2], [9, 1, 2], [9, 3, 2], [6, 1, 0]]) {
    const { lines, copy, m, fell } = await chased('shambler', 24)
    lines.way = () => way
    await lines.go(60 * 20 + phase)
    // Until the host has the first command, it says it has none.
    ;(lines.at.get('p2')!.together as unknown as { back(): void }).back()
    await lines.go(wait)
    const from = lines.tick
    let lay = 0
    ;(lines.own.p2 ??= []).push(fired('Crossbow'))
    await lines.go(240, undefined, () => {
      const z = copy.state.zombies.find((a) => a.id === m.id)!
      if (lines.tick === from + 15) fell(z)
      else if (z.hp <= 0) lay++
    })
    assert.ok(lay > 5 && lay < 60, `it lay for ${lay} ticks, with ${way} each way and the shot ${wait} after coming back`)
  }
})

made('one first told of from far off takes as much and wears the same as for the host', {}, async () => {
  const { lines, sim, copy, m, at, fell } = await chased('heavy', 240),
    { together } = lines.at.get('p2')!,
    shown = (a: Zombie) => copy.state.zombies.find((z) => z.id === a.id)!
  // A trooper's clothes.
  m.look = 24
  const all = [m, ...(['shambler', 'runner', 'crawler'] as const).map((kind, i) => sim.spawn(at(230 + i * 3), '', kind))]
  sim.step({})
  await lines.go(60)
  assert.ok(!unpackZombies(lines.left.at(-1)!.body.z).length, 'none of them is near enough to be told of in full')
  assert.deepEqual(all.map((a) => shown(a).hp), all.map((a) => a.hp))
  // Shot at from there, and missed for the host: up again it takes as much as before. So does one that was near once.
  const beast = sim.spawn(at(100), '', 'gorger')
  sim.step({})
  await lines.go(30)
  Object.assign(beast, at(238))
  await lines.go(30)
  for (const a of [m, beast]) fell(shown(a))
  await lines.go(6)
  assert.ok(shown(m).hp <= 0 && shown(beast).hp <= 0)
  await lines.go(60)
  assert.deepEqual([m, beast].map((a) => shown(a).hp), [m.hp, beast.hp])
  // Nearer, all of it is told.
  Object.assign(m, at(40))
  await lines.go(30)
  assert.equal(shown(m).look, 24)
  assert.ok(Math.abs(shown(m).phase - m.phase) < 0.03)
  // And so it is for everyone once that friend carries the run on, with one that has come since the last copy of it.
  while (!together['stored']) await lines.go(6)
  const late = sim.spawn(at(236), '', 'heavy')
  sim.step({})
  while (!shown(late)) await lines.go(1)
  assert.ok(!together['stored'].includes(late.id))
  together['takeOver'](copy)
  assert.equal(shown(m).look, 24)
  assert.equal(shown(late)?.hp, late.hp, 'nobody is gone')
})

made('nobody blinks out at the edge of what there is room for', {}, async () => {
  const { lines, sim, copy, at } = await chased('shambler', 30),
    { together } = lines.at.get('p2')!,
    p = sim.state.players.p2
  lines.way = () => 7
  // A street full of them on their way to the friend, who walks to meet them. Runners go through the others both ways.
  const crowd = Array.from({ length: 400 }, (_, i) => {
      const pace = i % 4 ? 1.2 : i % 8 ? 4.7 : -4.7
      return { pace, d: 40 + i * 0.36 + pace * 5, side: ((i * 7) % 11) - 5, m: sim.spawn(at(40), '', i % 4 ? 'shambler' : 'runner') }
    }),
    ids = new Set(crowd.map((a) => a.m.id)),
    away = (m: { x: number; z: number }) => Math.hypot(m.x - p.x, m.z - p.z)
  // Taken out of the run, wherever it is.
  const take = (one: (typeof crowd)[number]) => {
    ids.delete(one.m.id)
    for (const [list, a] of [[crowd, one], [sim.state.zombies, one.m], [sim.active, one.m]] as [unknown[], unknown][]) list.splice(list.indexOf(a), 1)
  }
  let walked = 0
  const place = () => {
    walked += 3 / 60
    Object.assign(p, at(Math.min(30, walked)))
    for (const a of crowd) {
      a.d = Math.max(34, a.d - a.pace / 60)
      Object.assign(a.m, at(a.d), { speed: Math.abs(a.pace) })
      a.m.x += a.side
    }
    // Now and then there is room for some more.
    if (lines.tick % 50 === 0) for (const a of [...crowd].sort((a, b) => away(a.m) - away(b.m)).slice(0, 6)) take(a)
  }
  place()
  sim.step({})
  while (!together['stored']) await lines.go(6)
  // Whoever puts the run away or carries it on at that moment has all of them, in their places.
  const whole = () => {
    const mine = new Map(together.entire(copy)!.zombies.map((m) => [m.id, m]))
    for (const { m } of crowd) {
      const one = mine.get(m.id)
      assert.ok(one, `${m.id} is missing, ${away(m)} m off`)
      assert.ok(Math.hypot(one.x - m.x, one.z - m.z) < 6, `${m.id} is ${Math.hypot(one.x - m.x, one.z - m.z)} m from its place`)
    }
  }
  let shown = new Set<string>(),
    gone = 0,
    dropped = 0,
    looked = 0
  const here = new Set<string>()
  await lines.go(60 * 12, place, () => {
    const now = new Set(copy.state.zombies.map((m) => m.id))
    for (const id of shown) if (ids.has(id) && !now.has(id)) gone++
    shown = now
    // Those told of in full, and then not.
    for (const id of ids)
      if (together['targets'].has(id)) here.add(id)
      else if (here.delete(id)) {
        dropped++
        if (dropped % 3 === 0) looked = lines.tick
      }
    if (looked === lines.tick) whole()
  })
  assert.ok(dropped > 20, `${dropped} dropped out of ${unpackZombies(lines.left.at(-1)!.body.z).length}`)
  assert.equal(gone, 0, `${gone} blinked out, of ${dropped} that dropped out`)
  // One that is taken away for good near there does not stand there for long.
  await lines.go(30)
  const rim = lines.left.at(-1)!.body.c[2],
    last = crowd.find(({ m }) => Math.abs(rim - 4 - away(m)) < 1)!
  take(last)
  await lines.go(60 * 5)
  assert.ok(!copy.state.zombies.some((m) => m.id === last.m.id))
})

made('an older host is told nothing of what has come, as its page would refuse the commands with it', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'])
  const hear = lines.ears.get('p2snap')!
  // Such a one says no time of its own.
  lines.ears.set('p2snap', (body, from) => {
    delete (body as { hd: { at?: number } }).hd.at
    hear(body, from)
  })
  await lines.go(60 * 5)
  assert.ok(lines.said.length > 50 && lines.said.every((m) => m.body.k === undefined))
  assert.ok(lines.to('p2', 60).rate > 9.8)
})

made('one that was put elsewhere is not drawn running on past the place, and a fast car is drawn on', {}, async () => {
  const { lines, m, at, shown, sim, copy } = await chased('shambler', 40)
  await lines.go(60)
  Object.assign(m, at(35.5))
  let far = 0
  await lines.go(60, undefined, () => (far = Math.max(far, 35.5 - shown())))
  assert.ok(Math.abs(shown() - 35.5) < 0.05)
  assert.ok(far < 0.1, `it ran ${far} m too far`)
  // 40 m/s down the street, also where it is told of only twice a second.
  for (const rate of [undefined, 0.1]) {
    if (rate) lines.rate.p2 = rate
    const car = structuredClone((await createSim(world, ['p1'], 'runner')).state.vehicles.find((v) => v.name === 'Sedan')!)
    sim.state.vehicles = [Object.assign(car, { ...at(-150), driver: 'p1' })]
    copy.state.vehicles = []
    if (rate) await lines.go(60 * 15)
    let along = -150,
      last: { x: number; z: number } | undefined
    const steps: number[] = []
    await lines.go(
      60 * 6,
      () => void Object.assign(car, at((along += 40 / 60))),
      () => {
        const v = copy.state.vehicles[0]
        if (v && last) steps.push(Math.hypot(v.x - last.x, v.z - last.z))
        if (v) last = { x: v.x, z: v.z }
      },
    )
    const under = steps.slice(150)
    assert.ok(under.every((d) => d > 0.3), `it stood still ${under.filter((d) => d < 0.3).length} pictures of ${under.length}, at ${rate}`)
    assert.ok(under.every((d) => d < 1.6), `it leapt ${Math.max(...under)} m`)
  }
})

made('with a hundred and sixty bodies about a friend they are still told of the living, near and far', {}, async () => {
  const lines = await Lines.open(['p1', 'p2'], {}, undefined, { start: 'congress', horde: 'outbreak' })
  const { sim } = lines.at.get('p1')!
  await lines.go(20)
  const p = sim.state.players.p2,
    away = (m: { x: number; z: number }) => Math.hypot(m.x - p.x, m.z - p.z)
  sim.state.zombies
    .filter((m) => m.hp > 0 && !m.inside && !m.beast && away(m) > 400)
    .slice(0, 160)
    .forEach((m, i) => {
      const r = 4 + 41 * Math.sqrt((i + 0.5) / 160),
        x = p.x + Math.cos(i * 2.399963) * r,
        z = p.z + Math.sin(i * 2.399963) * r
      Object.assign(m, { x, z, y: sim.ground(x, z), tx: x, tz: z, hp: 0, dead: 20, alert: 0, speed: 0 })
    })
  // The rules count them again.
  sim.step({})
  const near = sim.active.filter((m) => m.hp > 0 && away(m) < 220).length
  assert.ok(near > 150, `there are ${near}`)
  await lines.go(30)
  const { body } = lines.left.at(-1)!,
    told = unpackZombies(body.z)
  assert.ok(told.filter((m) => m.hp > 0).length >= 100, `told of ${told.filter((m) => m.hp > 0).length} living and ${told.filter((m) => m.hp <= 0).length} bodies`)
  assert.ok(body.c[2] >= 80, `as far as ${body.c[2]} m`)
  // On a thin line a larger piece of the run goes with one as full as this. Longer than so many
  // characters, the relay would drop it, and nobody would know.
  lines.rate.p2 = 0.4
  await lines.go(60 * 10)
  const full = lines.left.filter((s) => s.body.b![3].length === 3600)
  assert.ok(full.length > 5, full.length + ' with a larger piece')
  assert.ok(Math.max(...full.map((s) => s.size)) > 14_000, 'as full as they get')
  assert.ok(Math.max(...lines.left.map((s) => s.size)) <= sizes.snap, Math.max(...lines.left.map((s) => s.size)) + ' characters')
})
