// Up to four copies of a run joined by a slow line that says who is present
// and keeps the run, as the relay does: what must survive a change of owner,
// a victory, a stall and a delay.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, type Command, type Kind, type Setup, type Simulation, type Zombie } from '../src/sim'
import { joinStart } from '../src/opening'
import { hunting, reachOf } from '../src/hunting'
import { newPace } from '../src/pace'
import { herdOf } from '../src/placeWords'
import { begin, makeBeast } from '../src/creatures/beast'
import { drownedMoves, lake } from '../src/creatures/drownedMind'
import type { World } from '../src/world'
import { Together, type Company } from '../src/ats/together'
import { isMessage, plain, sizes, type Json } from '../src/friends/protocol'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
;(globalThis as { document?: unknown }).document = { documentElement: { classList: { toggle() {}, remove() {} } } }

type Hear = (body: unknown, from: string) => void
type Mates = { id: string; away?: boolean }[]
class Room {
  now = 0
  present: Mates
  sent: { kind: string; text: string }[] = []
  readonly players = new Map<string, { together: Together; sim: Simulation }>()
  private readonly ears = new Map<string, Hear>()
  private readonly lists: ((a: Mates) => void)[] = []
  private readonly values = new Map<string, unknown>()
  private wire: { at: number; go: () => void }[] = []
  private readonly last = new Map<string, number>()
  /** `delay`: ticks a message takes, one way. */
  constructor(readonly ids: string[], private readonly delay: () => number) {
    this.present = ids.map((id) => ({ id }))
    // How the line does is judged by the clock, which goes with the ticks here.
    performance.now = () => (this.now * 1000) / 60
  }
  private post(from: string, to: string, kind: string, body: unknown) {
    const text = JSON.stringify(body ?? null),
      line = from + to,
      at = Math.max(this.last.get(line) ?? 0, this.now + this.delay())
    this.last.set(line, at)
    this.wire.push({ at, go: () => this.ears.get(to + kind)?.(JSON.parse(text), from) })
  }
  private company(id: string) {
    const present = () => this.present
    return {
      me: { id },
      session: {
        get players() {
          return present()
        },
        get: (key: string) => this.values.get(key) ?? null,
        set: async (key: string, value: unknown) => {
          this.values.set(key, value)
          for (const to of this.ids) this.post(id, to, 'set ' + key, value)
        },
        onChange: (key: string, f: Hear) => this.ears.set(id + 'set ' + key, f),
        on: (kind: string, f: Hear) => this.ears.set(id + kind, f),
        onPlayers: (f: (a: Mates) => void) => this.lists.push(f),
        send: (kind: string, body: unknown, to: string) => {
          const text = JSON.stringify(body ?? null)
          // The relay throws away the whole of a message with any markup in it.
          assert.ok(plain(text), text.match(/.{0,60}[<>\\&].{0,60}/)?.[0])
          this.sent.push({ kind, text })
          this.post(id, to, kind, body)
        },
      },
    } as unknown as Company
  }
  /** What each of them has heard and read, as [type, name, id]. */
  readonly heard = new Map<string, string[][]>()
  static async open(ids: string[], delay: () => number = () => 3, setup?: Setup) {
    const room = new Room(ids, delay)
    for (const id of ids) room.players.set(id, { together: new Together(room.company(id), () => 'runner'), sim: await createSim(world, [id], 'runner', setup) })
    const [host, ...rest] = [...room.players.values()]
    host.together.own(host.sim)
    for (const { together, sim } of rest) {
      together.run = host.together.run
      together.follow(sim, host.together.run!)
    }
    await room.go(40)
    return room
  }
  at(id: string) {
    const { together, sim } = this.players.get(id)!
    return { together, sim, s: sim.state }
  }
  only(...present: Mates) {
    this.present = present
    for (const f of this.lists) f(present)
  }
  /** Those `out` have a page that is hidden or gone: nothing of it runs. */
  async go(ticks: number, command: (id: string, i: number) => Command = () => ({}), each?: (i: number) => void, out: string[] = []) {
    for (let i = 0; i < ticks; i++) {
      this.now++
      const due = this.wire.filter((m) => m.at <= this.now)
      this.wire = this.wire.filter((m) => m.at > this.now)
      for (const m of due) m.go()
      await null
      for (const [id, { together, sim }] of this.players) {
        if (out.includes(id)) continue
        const events = sim.step(together.commands(sim, id, command(id, i)))
        together.frame(sim, id, events, 1 / 60)
        const heard = this.heard.get(id) ?? []
        for (const e of events) heard.push([e.type, e.name, e.id])
        this.heard.set(id, heard)
      }
      each?.(i)
    }
  }
}
const quiet = (room: Room) => {
  for (const { sim } of room.players.values()) {
    sim.state.infiltration = false
    sim.state.zombies = []
  }
}
/** A stretch of Congress Avenue: a spot so far along it and to its right. */
const street = (sim: Simulation) => {
  const c = sim.state.sectors.find((a) => a.name === 'Congress')! as unknown as { x: number; z: number; yaw: number }
  const from = sim.free(c.x, c.z)
  return (along: number, aside = 0) =>
    sim.free(from.x + Math.sin(c.yaw) * along + Math.cos(c.yaw) * aside, from.z - Math.cos(c.yaw) * along + Math.sin(c.yaw) * aside)
}

// The host has cleared all but what is near, moved a car and fitted it.
async function cleared() {
  const room = await Room.open(['p1', 'p2'])
  const { sim, s } = room.at('p1'),
    { p1 } = s.players
  s.infiltration = false
  s.zombies = s.zombies.filter((m) => Math.hypot(m.x - p1.x, m.z - p1.z) < 200)
  const car = s.vehicles.find((v) => v.name === 'Sedan' && Math.hypot(v.x - p1.x, v.z - p1.z) > 400)!
  car.x += 60
  car.hp = 37
  for (let i = 0; i < 25; i++) sim.spawn(sim.free(p1.x + 30 + i, p1.z + 20))
  const spent = s.caches.find((c) => Math.hypot(c.x - p1.x, c.z - p1.z) > 400)!
  spent.ready = 99
  const check = () => {
    const next = room.at('p2')
    assert.ok(next.together.owns() && !next.sim.puppet)
    assert.ok(Math.abs(next.s.remaining - s.remaining) <= 2, `${s.remaining} were left, now ${next.s.remaining}`)
    const twin = next.s.vehicles.find((v) => v.id === car.id)!
    assert.ok(Math.hypot(twin.x - car.x, twin.z - car.z) < 0.01 && twin.hp === 37, 'the car is where it was left')
    assert.equal(next.s.vehicles.length, s.vehicles.length)
    assert.equal(next.s.caches.find((c) => c.id === spent.id)!.ready, 99)
    assert.equal(next.s.pickups.length, s.pickups.length)
    for (let i = 0; i < 40; i++) next.sim.spawn(next.sim.free(p1.x + 40 + i, p1.z))
    const ids = next.s.zombies.map((m) => m.id)
    assert.equal(new Set(ids).size, ids.length, 'no two with one number')
  }
  return { room, check }
}

test('an owner whose page is hidden hands on the whole city at once, and comes back to where they stood', async () => {
  const { room, check } = await cleared()
  await room.go(10)
  const { p1 } = room.at('p1').s.players
  Object.assign(p1, { kills: 12, hp: 80 })
  await room.go(20)
  room.at('p1').together.hidden(true)
  await room.go(8, undefined, undefined, ['p1'])
  check()
  // Well inside the eight seconds the relay waits: nobody has missed them.
  const stood = { ...room.at('p2').s.players.p1 }
  assert.equal(stood.kills, 12)
  room.at('p1').together.hidden(false)
  await room.go(60)
  const back = room.at('p2').s.players.p1
  assert.ok(Math.hypot(back.x - stood.x, back.z - stood.z) < 1 && back.kills === 12)
  assert.ok(room.at('p1').sim.puppet && !room.at('p1').together.owns())
  const from = { x: back.x, z: back.z }
  await room.go(60, (id) => (id === 'p1' ? { forward: 1 } : {}))
  const { p1: there } = room.at('p2').s.players,
    { p1: here } = room.at('p1').s.players
  assert.ok(Math.hypot(there.x - from.x, there.z - from.z) > 1.5, 'they walk on')
  assert.ok(Math.hypot(there.x - here.x, there.z - here.z) < 1)
})

test('an owner whose connection dies leaves the city as it was a few seconds before', async () => {
  const { room, check } = await cleared()
  await room.go(720)
  room.only({ id: 'p2' })
  await room.go(8, undefined, undefined, ['p1'])
  check()
})

test('an owner who quits to the menu leaves nobody standing in the street', async () => {
  const { room, check } = await cleared()
  await room.go(10)
  room.at('p1').together.leave()
  await room.go(12, undefined, undefined, ['p1'])
  check()
  assert.deepEqual(Object.keys(room.at('p2').s.players), ['p2'])
})

for (const driven of [false, true]) test(`after a fight a friend is told of whoever comes next, and those who fell stay down when the owner is gone${driven ? ', also streets away' : ''}`, async () => {
  const room = await Room.open(['p1', 'p2'])
  quiet(room)
  const { sim, s } = room.at('p1'),
    friend = room.at('p2')
  const at = street(sim)
  Object.assign(s.players.p2, at(0))
  await room.go(20)
  const fell = (list: Zombie[]) => {
    for (const m of list) Object.assign(m, { hp: 0, dead: 0.01, alert: 0 })
  }
  // One crowd after another goes down round them.
  const crowd: Zombie[] = []
  for (let k = 0; k < 3; k++) {
    const some = Array.from({ length: 60 }, (_, i) => sim.spawn(at((i % 20) * 0.9 - 9, Math.floor(i / 20) + k * 0.3 - 1), '', 'shambler'))
    crowd.push(...some)
    await room.go(20)
    fell(some)
    await room.go(60 * 4)
  }
  // The next of them, further off.
  const next = Array.from({ length: 24 }, (_, i) => sim.spawn(at(26 + i, (i % 5) - 2), '', 'shambler'))
  await room.go(20)
  const seen = (list: Zombie[], up: boolean) => list.filter((m) => friend.s.zombies.some((o) => o.id === m.id && o.hp > 0 === up)).length
  assert.equal(seen(next, true), 24)
  assert.equal(seen(crowd, false), 180, 'and the bodies lie on there')
  assert.equal(friend.together.everyone(friend.sim).filter((m) => m.hp > 0).length, 24)
  // Long enough for a whole copy in which ten more are up, who go down in the last second.
  await room.go(60 * 12)
  fell(next.slice(0, 10))
  await room.go(20)
  if (driven) Object.assign(s.players.p2, at(-300))
  await room.go(20)
  room.only({ id: 'p2' })
  await room.go(8, undefined, undefined, ['p1'])
  assert.ok(friend.together.owns())
  assert.equal(seen(next.slice(0, 10), false), 10, 'nobody gets up again')
  assert.equal(seen(next.slice(10), true), 14)
  assert.equal(seen(crowd, false), 180)
  const ids = friend.s.zombies.map((m) => m.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.ok(room.sent.every((m) => m.kind !== 'snap' || m.text.length < sizes.snap))
})

test('the run goes to someone who is looking at it', async () => {
  const room = await Room.open(['p1', 'p2', 'p3'])
  room.only({ id: 'p1' }, { id: 'p2', away: true }, { id: 'p3' })
  room.at('p1').together.hidden(true)
  await room.go(8, undefined, undefined, ['p1', 'p2'])
  assert.ok(room.at('p3').together.owns() && !room.at('p2').together.owns())
  // With nobody looking, it waits where it is.
  room.only({ id: 'p3' })
  await room.go(8)
  room.at('p3').together.hidden(true)
  assert.ok(room.at('p3').together.owns())
})

test('a whole run crosses within the relay’s rules', async () => {
  const room = await Room.open(['p1', 'p2'])
  room.sent.length = 0
  await room.go(30)
  room.at('p1').together.hidden(true)
  const snaps = room.sent.filter((m) => m.kind === 'snap')
  assert.ok(snaps.length > 8)
  for (const { kind, text } of snaps) {
    assert.ok(plain(text), 'no markup or escapes')
    assert.ok(text.length < sizes.snap, 'of ' + text.length)
    assert.ok(isMessage(kind, JSON.parse(text) as Json))
  }
})

test('friends are told of a crowd that sets off at dusk, and the relay lets the word through', async () => {
  const room = await Room.open(['p1', 'p2']),
    { s } = room.at('p1')
  s.hours = 23.9
  delete s.migrated
  room.heard.clear()
  await room.go(20)
  assert.ok(room.heard.get('p2')!.some(([type, name, id]) => type === 'pickup' && id === 'herd' && herdOf(name).length === 2), 'told')
})

test('everyone sees the victory, and only then is the run over', async () => {
  const room = await Room.open(['p1', 'p2', 'p3'])
  quiet(room)
  const { s, together } = room.at('p1')
  s.waves = 0
  s.streak = 24 - 1e-5
  await room.go(30)
  for (const id of ['p1', 'p2', 'p3']) assert.ok(room.at(id).s.won, id)
  await room.go(90)
  assert.ok(together.run!.ended && room.at('p2').together.run!.ended)
})

test('a friend hits people running past nearly as well as the owner does', async () => {
  // The same shots from the same place, by the owner and by a guest 100 ms away.
  const damage = async (who: string, other: string, delay: number) => {
    const room = await Room.open(['p1', 'p2'], () => delay)
    quiet(room)
    const { sim, s } = room.at('p1'),
      me = room.at(who),
      at = street(sim),
      spot = at(0, 9),
      bait = at(0, -9)
    for (const [id, q] of [[who, spot], [other, bait]] as const) Object.assign(s.players[id], { ...q, inside: '', roof: '' })
    await room.go(40)
    let lost = 0
    // A round lands a hit or two, so it takes many before luck evens out.
    for (let round = 0; round < 18; round++) {
      s.zombies = []
      for (let i = 0; i < 6; i++) Object.assign(sim.spawn(at(round % 2 ? 24 : -24, -9 + i), '', 'runner'), { hp: 5000, alert: 60, tx: bait.x, tz: bait.z })
      Object.assign(s.players[who], { gear: [{ name: 'Rifle', ammo: 30, reserve: 90 }], slot: 0 })
      await room.go(
        150,
        (id) => {
          const p = me.s.players[who],
            e = me.sim.eyes(p)
          const [t] = me.s.zombies.filter((m) => m.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))
          if (id !== who || !t) return {}
          const dx = t.x - e.x,
            dz = t.z - e.z
          return { aim: true, fire: true, yaw: Math.atan2(dx, -dz), pitch: Math.atan2(t.y + 1.1 - e.y, Math.hypot(dx, dz)) }
        },
        () => {
          for (const p of Object.values(s.players)) p.hp = 100
        },
      )
      for (const m of s.zombies) lost += 5000 - m.hp
    }
    return lost
  }
  const [owner, guest] = await Promise.all([damage('p1', 'p2', 0), damage('p2', 'p1', 3)])
  // Shown where they were when the owner last spoke of them, it was a quarter.
  assert.ok(guest > owner * 0.65, `${guest} against ${owner}`)
})

test('a line that stalls for a third of a second throws nobody about', async () => {
  let r = 7
  const chance = () => (r = (r * 16807) % 2147483647) / 2147483647
  const room = await Room.open(['p1', 'p2'], () => 3 + (chance() < 0.04 ? 20 : Math.floor(chance() * 2)))
  quiet(room)
  const { sim, s } = room.at('p1'),
    at = street(sim)
  for (const p of Object.values(s.players)) Object.assign(p, { ...at(0), inside: '', roof: '' })
  await room.go(120)
  const guest = room.at('p2')
  let last = { ...guest.s.players.p2 },
    leap = 0,
    walked = 0
  await room.go(
    900,
    (id, i) => (id === 'p2' ? { forward: 1, yaw: Math.floor(i / 120) * Math.PI } : {}),
    () => {
      const p = guest.s.players.p2
      const d = Math.hypot(p.x - last.x, p.z - last.z)
      last = { ...p }
      walked += d
      leap = Math.max(leap, d)
    },
  )
  assert.ok(walked > 40, 'walked ' + walked)
  assert.ok(leap < 0.2, `leapt ${leap} m`)
  await room.go(40)
  const p = s.players.p2
  assert.ok(Math.hypot(p.x - last.x, p.z - last.z) < 0.3, 'and the owner has them in the same place')
})

// Someone stands on Congress, or swims in the lake, and shoots the one thing
// that comes for them. Returns what a second of that costs it.
const high: Partial<Record<Kind, number>> = { crawler: 0.35, gorger: 1.6, howler: 1.5, spire: 1, brood: 1, drowned: 0.5, heavy: 1.2 }
async function fight(kind: Kind, who: string, other: string, delay: number) {
  const room = await Room.open(['p1', 'p2'], () => delay)
  quiet(room)
  const { sim, s } = room.at('p1'),
    me = room.at(who),
    at = street(sim),
    wet = kind === 'drowned'
  Object.assign(s.players[other], { ...at(300), inside: '', roof: '' })
  Object.assign(s.players[who], { ...(wet ? water(sim) : at(0)), inside: '', roof: '' })
  await room.go(60)
  let lost = 0,
    ticks = 0,
    unseen = 0
  for (let round = 0; round < 3; round++) {
    const p = s.players[who]
    s.zombies = []
    const m = sim.spawn(wet ? { x: p.x + 7, y: lake.up, z: p.z } : at(-16), '', kind)
    const full = 30000
    Object.assign(m, { hp: full, alert: 60, tx: p.x, tz: p.z })
    await room.go(
      300,
      (id, i) => {
        const q = me.s.players[who],
          e = me.sim.eyes(q),
          t = me.s.zombies.find((z) => z.id === m.id)
        if (id !== who || !t) return {}
        if (q.held) return { use: i % 7 === 0, jump: i % 7 === 0 }
        const dx = t.x - e.x,
          dz = t.z - e.z
        return { aim: true, fire: true, yaw: Math.atan2(dx, -dz), pitch: Math.atan2(t.y + (high[kind] ?? 1.1) - e.y, Math.hypot(dx, dz)) }
      },
      (i) => {
        s.players[who].hp = 100
        if (i % 30 === 0) for (const one of room.players.values()) Object.assign(one.sim.state.players[who], { gear: [{ name: 'Rifle', ammo: 30, reserve: 90 }], slot: 0 })
        if (i > 12 && !me.s.zombies.some((z) => z.id === m.id)) unseen++
      },
    )
    lost += full - m.hp
    ticks += 300
  }
  assert.equal(unseen, 0, kind + ' is there to be shot at')
  return (lost / ticks) * 60
}
// Open water, with some all round it.
function water(sim: Simulation) {
  const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  for (let r = 5; r < 150; r += 5)
    for (let a = 0; a < 6.28; a += 0.3) {
      const x = boat.x + Math.cos(a) * r,
        z = boat.z + Math.sin(a) * r
      if ([[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].every(([i, j]) => sim.wet(x + i, z + j))) return { x, y: -0.7, z }
    }
  throw new Error('no open water')
}

for (const kind of ['shambler', 'runner', 'crawler', 'heavy', 'gorger', 'howler', 'spire', 'brood', 'drowned'] as Kind[])
  test(`a friend can fight a ${kind} as the owner can`, async () => {
    const owner = await fight(kind, 'p1', 'p2', 0),
      guest = await fight(kind, 'p2', 'p1', 3)
    assert.ok(owner > 20 && guest > owner * 0.6, `${guest.toFixed(0)} a second against ${owner.toFixed(0)}`)
  })

test('a friend who is grabbed is held on their own screen too, and can tear free', async () => {
  const room = await Room.open(['p1', 'p2'])
  quiet(room)
  const { sim, s } = room.at('p1'),
    me = room.at('p2')
  Object.assign(s.players.p2, { ...water(sim), inside: '', roof: '' })
  // An owner who has been at it for longer: the two count their ticks apart.
  s.tick += 5000
  await room.go(60)
  const { p2 } = s.players,
    m = sim.spawn({ x: p2.x + 1, y: lake.up, z: p2.z }, '', 'drowned')
  m.yaw = -Math.PI / 2
  m.beast = makeBeast(m.id)
  begin(m.beast, drownedMoves, 'drag', 'p2', { x: p2.x, y: 0, z: p2.z })
  let held = 0,
    knew = 0,
    off = 0
  await room.go(
    420,
    (id, i) => (id === 'p2' && me.s.players.p2.held ? { jump: i % 7 === 0 } : {}),
    () => {
      p2.hp = 100
      if (me.s.players.p2.held) knew++
      if (!s.players.p2.held) return
      held++
      const q = me.s.players.p2,
        o = s.players.p2
      off = Math.max(off, Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z))
    },
  )
  assert.ok(held > 20 && held < 60 * (lake.hold - 0.5), `held ${held} ticks`)
  assert.ok(knew > held * 0.8 && !s.players.p2.held && !me.s.players.p2.held, `knew of ${knew} of ${held}`)
  assert.ok(off < 1.2, `${off} m from where they are held`)
})

test('a friend sees an attack coming, is told when it lands, and can step out of its way', async () => {
  const strike = async (dodge: boolean) => {
    const room = await Room.open(['p1', 'p2'])
    quiet(room)
    const { sim, s } = room.at('p1'),
      me = room.at('p2'),
      at = street(sim)
    Object.assign(s.players.p1, { ...at(300), inside: '', roof: '' })
    Object.assign(s.players.p2, { ...at(0), inside: '', roof: '' })
    await room.go(60)
    const m = sim.spawn(at(-6), '', 'shambler'),
      { p2 } = s.players
    Object.assign(m, { alert: 60, tx: p2.x, tz: p2.z })
    const told: string[] = [],
      frame = me.together.frame.bind(me.together)
    me.together.frame = (a, b, events, dt) => {
      const heard = frame(a, b, events, dt)
      for (const e of [...events, ...((heard as unknown as typeof events) ?? [])]) if (e.type === 'hurt' && e.id === 'p2') told.push(e.type)
      return heard
    }
    let began = -1,
      shown = -1,
      landed = -1,
      step = 0,
      jump = 0,
      was = 0
    await room.go(
      420,
      (id) => {
        if (id !== 'p2' || !dodge || shown < 0) return {}
        const z = me.s.zombies.find((o) => o.id === m.id)
        // A quarter of a second to see it, then straight away from it.
        return z && step - shown > 15 ? { forward: 1, sprint: true, yaw: Math.atan2(p2.x - m.x, m.z - p2.z) } : {}
      },
      (i) => {
        step = i
        const z = me.s.zombies.find((o) => o.id === m.id)
        if (began < 0 && m.attack) began = i
        if (shown < 0 && z?.attack) shown = i
        // On the friend's screen it runs down evenly, not ten times a second.
        if (z && landed < 0 && was && z.attack && z.attack < was) jump = Math.max(jump, was - z.attack)
        was = z?.attack ?? 0
        if (landed < 0 && p2.hp < 100) {
          landed = i
          s.zombies = []
        }
        if (dodge && began >= 0 && i - began > 70) s.zombies = []
      },
    )
    return { began, shown, landed, told: told.length, hp: p2.hp, jump }
  }
  const [still, away] = await Promise.all([strike(false), strike(true)])
  assert.ok(still.landed - still.shown > 12, `shown ${still.shown}, landed ${still.landed}`)
  assert.equal(still.told, 1, 'the flash and the cry come once')
  assert.ok(still.jump < 0.1, `${still.jump} s at once`)
  assert.ok(away.shown >= 0 && away.landed < 0 && away.hp === 100, `hurt at ${away.landed} after it was shown at ${away.shown}`)
})

test('friends share the pacing: one city, the same warnings, nobody moved before their eyes, and it goes on without the host', { timeout: 600000 }, async () => {
  const room = await Room.open(['p1', 'p2'], () => 3, { start: joinStart('congress', 5), horde: 'heavy' })
  const { s } = room.at('p1'),
    friend = room.at('p2')
  assert.equal(room.at('p1').together.run!.setup.start, joinStart('congress', 5))
  assert.ok(friend.s.pace && friend.sim.puppet)
  // A quiet street, and a crowd nearly due.
  const { p1 } = s.players
  for (const m of s.zombies) if (!m.inside && Math.hypot(m.x - p1.x, m.z - p1.z) < 75) Object.assign(m, { hp: 0, dead: 20, flesh: 0 })
  s.lures = []
  await room.go(60 * 20)
  Object.assign(s.pace!, { phase: 'build', since: s.tick, until: s.tick + 60 * 14, plan: 'breach', due: s.tick, rare: 1e9 })
  s.pace!.did = Object.fromEntries(['doors', 'false', 'alarm', 'herd', 'bells', 'behind'].map((k) => [k, s.tick]))
  room.heard.clear()
  const was = new Map<string, { x: number; z: number }>()
  let moved = 0,
    near = 0
  await room.go(60 * 45, undefined, (i) => {
    for (const p of Object.values(s.players)) p.hp = 100
    const eye = friend.s.players.p2
    if (!eye || i % 2) return
    for (const m of friend.s.zombies) {
      const o = was.get(m.id)
      was.set(m.id, { x: m.x, z: m.z })
      const look = (a: { x: number; z: number }) => friend.sim.visible({ x: eye.x, y: eye.y + 1.6, z: eye.z }, { x: a.x, y: friend.sim.ground(a.x, a.z) + 1.4, z: a.z })
      if (m.hp > 0 && o && Math.hypot(o.x - m.x, o.z - m.z) > 3 && Math.hypot(m.x - eye.x, m.z - eye.z) < 200 && (look(m) || look(o))) moved++
    }
    near = Math.max(near, friend.s.zombies.filter((m) => m.hp > 0 && m.alert && Math.hypot(m.x - eye.x, m.z - eye.z) < 15).length)
  })
  const p2 = room.heard.get('p2')!
  assert.ok(p2.some(([, name]) => name === 'crowd-cry'), 'heard coming')
  assert.ok(p2.some(([type, name, id]) => type === 'pickup' && id === 'news' && /^More of them/.test(name)), 'and told of')
  assert.ok(near >= 5, `${near} came to them`)
  assert.equal(moved, 0, 'none of them jumped in plain view')
  // Whoever carries the run on carries on with this as well.
  const { peaks, did } = structuredClone(s.pace!)
  assert.ok(peaks > 0)
  room.at('p1').together.hidden(true)
  await room.go(8, undefined, undefined, ['p1'])
  assert.ok(friend.together.owns())
  assert.equal(friend.s.pace!.peaks, peaks)
  assert.equal(friend.s.pace!.did.herd, did.herd)
  await room.go(120, undefined, undefined, ['p1'])
  assert.ok(friend.s.pace!.until > friend.s.tick - 60 * 60)
})

test('a friend is told who is after nobody, so a herd going by is no fight on their page either', async () => {
  // As from an old save: the friend's own copy of the city has no pace.
  const room = await Room.open(['p1', 'p2'])
  quiet(room)
  const { sim, s } = room.at('p1'),
    friend = room.at('p2')
  assert.equal(friend.s.pace, undefined)
  const at = street(sim)
  Object.assign(s.players.p2, at(0))
  await room.go(20)
  const some = [18, 20, 22].map((d) => sim.spawn(at(d), '', 'runner'))
  s.pace = { ...newPace(1), herd: { ids: some.slice(0, 2).map((m) => m.id), to: at(200), until: s.tick + 6000 } }
  await room.go(20)
  const p = friend.s.players.p2,
    after = () => some.map((m) => hunting(friend.s.zombies.find((o) => o.id === m.id)!, p, reachOf(p, friend.s), friend.s))
  assert.deepEqual(after(), [false, false, true])
  delete s.pace.herd
  s.pace.lull = 0.25
  for (const m of some) m.alert = 0
  await room.go(20)
  for (const m of friend.s.zombies) m.alert = 0
  assert.deepEqual(after(), [false, false, false])
  delete s.pace.lull
  await room.go(20)
  assert.deepEqual(after(), [true, true, true])
  assert.ok(room.sent.every((m) => m.kind !== 'snap' || m.text.length < 16000))
})
