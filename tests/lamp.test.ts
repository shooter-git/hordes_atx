// The headlamp the infected see after dark, the switch that puts it out, and
// the goggles for doing without it (src/lamp.ts).
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { held, packCommand, unpackCommand } from '../src/ats/wire'
import { countyGarage } from '../src/garagePlan'
import { outageHour } from '../src/gridPower'
import { worn } from '../src/headlamp'
import { dull } from '../src/instinct'
import { asked, beacon, goggles, lampOn, offered, seenFrom } from '../src/lamp'
import { beginAt, easeIn } from '../src/opening'
import { newPace } from '../src/pace'
import { createSim, type Command, type Player, type Sfx, type Vehicle, type Zombie } from '../src/sim'
import type { World } from '../src/world'
import { party, Room, run as go } from './room'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[20, -15], [40, -15], [40, 5], [20, 5]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const evening = 20,
  blackout = 46
type Try = { hour?: number; d?: number; at?: number; me?: Partial<Player>; them?: Partial<Zombie>; seconds?: number; car?: string; paced?: boolean; c?: Command }
/** One infected in an open street that faces somebody and is kept where it stands: is it roused, and what is told of it? */
async function trial({ hour = evening, d = 50, at = 0, me = {}, them = {}, seconds = 20, car, paced = false, c = {} }: Try) {
  const sim = await createSim(field, ['p'], 'runner'),
    s = sim.state,
    p = s.players.p
  beginAt(s, hour)
  s.secondsPerHour = 1e9
  // Come to by playing from the start, a minute of game time in four seconds.
  if (paced) {
    s.pace = newPace(7)
    easeIn(sim)
    s.tick = Math.round((hour - 17 - 2 / 3) * 240 * 60)
  } else {
    delete s.pace
    delete s.truce
  }
  Object.assign(s, { vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, hp: 100, ...me })
  if (car) {
    const v = { id: 'v', x: p.x, y: 4, z: p.z, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, name: car, driver: 'p' } as Vehicle
    s.vehicles.push(v)
    p.vehicle = 'v'
  }
  const m = { id: 'm1', kind: 'shambler', x: p.x + d * Math.sin(at), y: 4, z: p.z - d * Math.cos(at), yaw: at + Math.PI, hp: 100, dead: 0, attack: 0, alert: 0, speed: 0, hit: 0, climb: 0, phase: 0.4, inside: '', roof: '', tx: 0, tz: 0, ...them } as Zombie
  for (let n = 2; dull(m) && !them.id; n++) m.id = 'm' + n
  s.zombies = [m]
  sim['stale'] = true
  const place = { x: m.x, y: m.y, z: m.z, yaw: m.yaw },
    told: Sfx[] = []
  let after = Infinity
  for (let t = 0; t < seconds * 60 && after === Infinity; t++) {
    Object.assign(m, place)
    told.push(...sim.step({ p: car ? c : { yaw: 0, ...c } }).filter((e) => e.type === 'saw'))
    if (m.alert > 0) after = t / 60
  }
  return { sim, s, p, m, told, after, roused: after < Infinity }
}
const roused = async (o: Try) => (await trial(o)).roused

// ---- Who sees it ----

test('a lit lamp is seen from 55 m while the street lights work and from 78 m without, by those it points at', async () => {
  assert.equal(await roused({ d: 50 }), true)
  assert.equal(await roused({ d: 60 }), false)
  assert.equal(await roused({ hour: blackout, d: 70 }), true)
  assert.equal(await roused({ hour: blackout, d: 85 }), false)
  // To the side from less far, and from behind it gives nothing away.
  assert.equal(await roused({ hour: blackout, d: 44, at: Math.PI / 2 }), true)
  assert.equal(await roused({ hour: blackout, d: 52, at: Math.PI / 2 }), false)
  assert.equal(await roused({ hour: blackout, d: 36, at: Math.PI }), false)
  // Nor to one with its back to it.
  assert.equal(await roused({ hour: blackout, d: 40, them: { yaw: 0 } }), false)
  const { lit, out, plain } = beacon
  for (let c = -1; c <= 1; c += 0.05) {
    assert.ok(seenFrom(plain, out, c) >= seenFrom(plain, lit, c) && seenFrom(plain, out, c) <= out && seenFrom(plain, lit, c) >= plain)
    assert.equal(seenFrom(89, out, c), 89)
  }
})

test('the first evening of a first run begins gently', async () => {
  // The director may send one after them as well, so it goes by what is told of the lamp.
  for (const [d, times] of [[36, 1], [45, 0], [54, 0]]) assert.equal((await trial({ hour: 18.6, d, paced: true })).told.length, times, String(d))
})

test('nobody is seen from further than ever with the lamp out, the goggles down, by day, or where no street looks in', async () => {
  const d = 40
  assert.equal(await roused({ hour: blackout, d }), true)
  for (const [what, o] of Object.entries<Try>({
    out: { me: { unlit: true } },
    goggles: { me: { goggles: 'down' } },
    day: { hour: 37 },
    dead: { me: { hp: 0 } },
    wall: { me: { x: 30, z: 20 }, d },
  }))
    assert.equal(await roused({ hour: blackout, d, ...o }), false, what)
  // Raised, they are no lamp put out.
  assert.equal(await roused({ hour: blackout, d, me: { goggles: 'up' } }), true)
  const { sim, p } = await trial({ seconds: 0 }),
    lampOf = (o: Partial<Player>) => (sim as unknown as { lampOf(p: Player): object | undefined }).lampOf({ ...p, ...o })
  assert.ok(lampOf({}))
  assert.equal(lampOf({ inside: 'hall' }), undefined)
  assert.equal(lampOf({ seat: 'v' }), undefined)
  assert.equal(lampOf({ roof: countyGarage }), undefined)
  assert.equal(lampOf({ rig: { phase: 'open' } as unknown as Player['rig'] }), undefined)
  assert.ok(lampOf({ rig: { phase: 'spent' } as unknown as Player['rig'] }))
})

test('a quiet car is given away by its lights, from ahead of it, until they are put out', async () => {
  const quiet = 'Waymo'
  assert.equal(await roused({ hour: blackout, d: 70, car: quiet }), true)
  assert.equal(await roused({ hour: blackout, d: 60, at: Math.PI, car: quiet }), false)
  assert.equal(await roused({ hour: blackout, d: 70, car: quiet, me: { unlit: true } }), false)
  // A motor is heard from further than its lights are seen, and that is as it was.
  const { sim, p } = await trial({ hour: blackout, seconds: 0.1, d: 200, car: 'Sedan' })
  assert.equal((sim as unknown as { lampOf(p: Player): unknown }).lampOf(p), undefined)
})

test('the rare ones, the dull, those already on their way and those spared stay as they are', async () => {
  const at = { hour: blackout, d: 45 }
  assert.equal(await roused(at), true)
  for (const kind of ['gorger', 'howler', 'spire'] as const) assert.equal((await trial({ ...at, seconds: 6, them: { kind } })).told.length, 0, kind)
  let n = 0
  while (!dull({ id: 'd' + n, kind: 'shambler' })) n++
  assert.equal(await roused({ ...at, them: { id: 'd' + n } }), false)
  assert.equal((await trial({ ...at, seconds: 6, them: { trek: { x: 300, z: 300 } } })).told.length, 0)
  assert.equal((await trial({ ...at, seconds: 6, them: { drawn: 9 } })).told.length, 0)
})

test('what holds their senses back or sharpens them does so for the lamp', async () => {
  const sim = await createSim(field, ['p'], 'runner'),
    s = sim.state,
    { p } = s.players,
    inner = sim as unknown as { lampsSeen(p: Player[]): void; awake: Zombie[]; visible: () => boolean; director(): { ease: number } }
  beginAt(s, blackout)
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0 })
  inner.visible = () => true
  // How far off one is that sees it within ten seconds.
  const far = (set: () => void, them: Partial<Zombie> = {}) => {
    let most = 0
    for (let d = 20; d < 100; d++) {
      const m = { id: 'm1', kind: 'runner', x: 0, y: 4, z: 100 - d, yaw: Math.PI, hp: 100, alert: 0, inside: '', roof: '', ...them } as unknown as Zombie
      inner.awake = [m]
      s.pace = newPace(7)
      delete s.crew
      delete s.truce
      const from = 1e6
      s.tick = from
      set()
      for (; s.tick < from + 600; s.tick++) inner.lampsSeen([p])
      if (m.alert > 0) most = d
    }
    return most
  }
  const plain = far(() => {})
  assert.ok(plain >= 74 && plain <= 78, String(plain))
  // The city is wider awake to a company, by a share for each friend.
  const three = far(() => (s.crew = 3))
  assert.ok(Math.abs(three / plain - 1.24) < 0.03, String(three))
  // While somebody gets their breath back it is the root of how much they notice.
  const lull = far(() => (s.pace!.lull = 0.25))
  assert.ok(Math.abs(lull / plain - 0.5) < 0.03, String(lull))
  // On a first run it comes in bit by bit.
  const first = far(() => (s.truce = s.tick))
  assert.ok(first > 20 && first < 0.45 * plain, String(first))
  // A herd going by goes by, and one on a roof has nothing to come along.
  assert.equal(far(() => (s.pace!.herd = { ids: ['m1'] } as unknown as NonNullable<typeof s.pace>['herd'])), 0)
  assert.equal(far(() => {}, { roof: 'hall' }), 0)
})

test('one long look a tick at most, whoever is about', async () => {
  const sim = await createSim(field, ['a', 'b', 'c', 'd'], 'runner'),
    s = sim.state,
    inner = sim as unknown as { lampsSeen(p: Player[]): void; awake: Zombie[]; visible: () => boolean },
    players = Object.values(s.players)
  delete s.pace
  beginAt(s, blackout)
  for (const [i, p] of players.entries()) Object.assign(p, { x: i * 3, y: 4, z: 100, yaw: 0 })
  inner.awake = Array.from({ length: 240 }, (_, i) => ({ id: 'z' + i, kind: 'shambler', x: (i % 20) * 2 - 20, y: 4, z: 65 - i / 8, yaw: Math.PI, hp: 100, alert: 0, inside: '', roof: '' }) as unknown as Zombie)
  let looks = 0,
    most = 0,
    all = 0
  inner.visible = () => (looks++, true)
  for (s.tick = 1000; s.tick < 1120; s.tick++) {
    looks = 0
    inner.lampsSeen(players)
    most = Math.max(most, looks)
    all += looks
  }
  assert.equal(most, 1)
  assert.ok(all > 60, String(all))
})

test('nobody is overlooked because somebody nearer stands behind a wall', async () => {
  // Two lit lamps the same one could see; only the further has nothing in its way.
  for (const lead of [0, 1]) {
    const { sim, s, a, b } = await party('a', 'b'),
      inner = sim as unknown as { lampsSeen(p: Player[]): void; awake: Zombie[]; visible(from: { x: number }): boolean },
      m = { id: 'm1', kind: 'runner', x: 0, y: 4, z: 65, yaw: Math.PI, hp: 100, alert: 0, inside: '', roof: '' } as unknown as Zombie
    delete s.pace
    beginAt(s, blackout)
    Object.assign(a, { x: 0, y: 4, z: 100, yaw: 0, inside: '', roof: '' })
    Object.assign(b, { x: 2, y: 4, z: 110, yaw: 0, inside: '', roof: '' })
    inner.awake = Array.from({ length: 2 }, (_, i) => (i === lead ? m : ({ ...m, id: 'n' + i, hp: 0 } as Zombie)))
    inner.visible = (from) => from.x === 2
    let after = Infinity
    for (s.tick = 0; s.tick < 1800 && after === Infinity; s.tick++) {
      inner.lampsSeen([a, b])
      if (m.alert > 0) after = s.tick
    }
    assert.ok(after < 1200, String(after))
  }
})

test('it is told once of each that was calm, by its own id and for the one it saw', async () => {
  const { told, m, p, sim } = await trial({ hour: blackout, d: 70 })
  assert.deepEqual(told.map((e) => [e.type, e.id, e.name]), [['saw', m.id, 'p']])
  assert.deepEqual([m.alert > beacon.again, m.tx, m.tz], [true, p.x, p.z])
  // It is drawn for again once that wears off, and not told of twice.
  const again: Sfx[] = []
  let least = 9
  const place = { x: m.x, z: m.z }
  for (let t = 0; t < 600; t++) {
    Object.assign(m, place)
    again.push(...sim.step({ p: { yaw: 0 } }).filter((e) => e.type === 'saw'))
    least = Math.min(least, m.alert)
  }
  assert.equal(again.length, 0)
  assert.ok(least > 0, 'it goes on coming while the lamp is on it')
})

test('put out, it leaves them the place where it was; whoever runs is followed', async () => {
  const flee = async (sprint: boolean) => {
    const { sim, p, m } = await trial({ hour: blackout, d: 70 }),
      from = { x: p.x, z: p.z }
    sim.step({ p: { yaw: 0, head: 'out' } })
    // Off to the side.
    for (let t = 0; t < 150; t++) sim.step({ p: { yaw: 0, right: 1, forward: sprint ? 0.4 : 0, sprint } })
    assert.ok(Math.hypot(p.x - from.x, p.z - from.z) > 8 && Math.hypot(m.x - p.x, m.z - p.z) > beacon.plain && m.alert > 0)
    return Math.hypot(m.tx - from.x, m.tz - from.z)
  }
  assert.ok((await flee(false)) < 0.01)
  assert.ok((await flee(true)) > 8)
})

test('with the lamp out, and by day, a run is step for step the run without any of this', async () => {
  const play = async (hour: number, unlit: boolean, off: boolean) => {
    const sim = await createSim(field, ['p'], 'runner'),
      s = sim.state,
      p = s.players.p
    beginAt(s, hour)
    Object.assign(p, { x: 0, y: 4, z: 100, ...(unlit && { unlit }) })
    s.zombies = s.zombies.slice(0, 120)
    for (const [i, m] of s.zombies.entries()) Object.assign(m, { x: 88 * Math.sin(i), y: 4, z: 100 - (32 + i / 2) * Math.cos(i), yaw: i, inside: '', roof: '', trek: undefined })
    sim['stale'] = true
    if (off) (sim as unknown as { lampsSeen(): void }).lampsSeen = () => {}
    let saw = 0
    for (let t = 0; t < 1200; t++) saw += sim.step({ p: { forward: 1, yaw: p.yaw + 0.01, fire: t > 900 && t % 50 === 0 } }).filter((e) => e.type === 'saw').length
    return { text: sim.save(), saw }
  }
  for (const [hour, unlit] of [[blackout, true], [12, false]] as const) assert.equal((await play(hour, unlit, false)).text, (await play(hour, unlit, true)).text)
  // And lit it does rouse some.
  const lit = await play(blackout, false, false)
  assert.ok(lit.saw > 0)
  assert.notEqual(lit.text, (await play(blackout, false, true)).text)
})

// ---- The switch ----

const states: Partial<Player>[] = [undefined, 'up', 'down'].flatMap((g) => [false, true].flatMap((unlit) => ['', 'hall'].map((inside) => ({ ...(g && { goggles: g as 'up' }), ...(unlit && { unlit }), inside }))))

test('from every state some press brings light, by key and by the one button', async () => {
  const { sim, p } = await trial({ seconds: 0 })
  sim.state.zombies = []
  for (const state of states)
    for (const press of ['lamp', 'offered'] as const) {
      delete p.unlit
      delete p.goggles
      Object.assign(p, state)
      let lit = lampOn(p)
      for (let i = 0; i < 3 && !lit; i++) {
        const head = press === 'lamp' ? asked(p, 'lamp') : offered(p)
        sim.step({ p: { head } })
        // What was asked for is what they get, whatever it was before.
        lit = lampOn(p)
      }
      assert.ok(lit, press + ' ' + JSON.stringify(state))
      p.inside = ''
    }
})

test('a press does what it says, and the goggles leave the lamp as it was', async () => {
  const { sim, p } = await trial({ seconds: 0 })
  sim.state.zombies = []
  const say = (press: 'lamp' | 'goggles' | 'offered') => {
      const head = press === 'offered' ? offered(p) : asked(p, press)
      return { head, told: sim.step({ p: { head } }).filter((e) => e.type === 'reload').map((e) => e.name) }
    },
    is = () => [!!p.unlit, p.goggles, lampOn(p)]
  // Without goggles nothing asks for them, and asking does nothing.
  assert.equal(asked(p, 'goggles'), undefined)
  sim.step({ p: { head: 'down' } })
  assert.deepEqual(is(), [false, undefined, true])
  assert.deepEqual([say('lamp'), is()], [{ head: 'out', told: ['Lamp out'] }, [true, undefined, false]])
  assert.deepEqual([say('lamp'), is()], [{ head: 'lit', told: ['Lamp on'] }, [false, undefined, true]])
  p.goggles = 'up'
  assert.deepEqual([say('goggles'), is()], [{ head: 'down', told: ['Goggles down'] }, [false, 'down', false]])
  assert.deepEqual([say('goggles'), is()], [{ head: 'up', told: ['Goggles up'] }, [false, 'up', true]])
  say('lamp')
  say('goggles')
  assert.deepEqual([say('goggles'), is()], [{ head: 'up', told: ['Goggles up'] }, [true, 'up', false]])
  say('goggles')
  // The lamp key means light, whatever was in its way.
  assert.deepEqual([say('lamp'), is()], [{ head: 'lit', told: ['Goggles up'] }, [false, 'up', true]])
  // One button: out, goggles, light again.
  assert.deepEqual([say('offered').head, say('offered').head, say('offered').head, is()], ['out', 'down', 'lit', [false, 'up', true]])
  // In a room it burns, and the key has nothing to ask for.
  p.unlit = true
  p.inside = 'hall'
  assert.deepEqual([asked(p, 'lamp'), offered(p), lampOn(p)], [undefined, 'down', true])
  p.inside = ''
  assert.equal(lampOn(p), false)
})

test('said twice, folded, sent and held on, it comes to the same as said once', async () => {
  for (const head of ['lit', 'out', 'down', 'up'] as const) {
    const c: Command = { forward: 1, fire: true, horn: true, shove: true, cycle: -1, slot: 3, arm: 1, head }
    assert.deepEqual(unpackCommand(packCommand(c)), c)
    assert.equal(held(unpackCommand(packCommand(c))).head, undefined)
    const states = await Promise.all(
      [1, 3].map(async (n) => {
        const { sim, p } = await trial({ seconds: 0 })
        sim.state.zombies = []
        Object.assign(p, { goggles: head === 'down' ? 'up' : 'down', unlit: head === 'lit' || undefined })
        const told = sim.step({ p: Array.from({ length: n }, () => ({ head })) }).filter((e) => e.type === 'reload').length
        return [p.unlit, p.goggles, told]
      })
    )
    assert.deepEqual(states[0], states[1], head)
  }
  assert.equal(packCommand({ fire: true }).length, packCommand({ fire: true, head: 'up' }).length)
})

test('knocked down they come off the eyes, and at half past seven every lamp is as it was', async () => {
  const { sim, s, p } = await trial({ seconds: 0 })
  s.zombies = []
  Object.assign(p, { goggles: 'down', hp: 0, down: 40 })
  sim.step({})
  assert.equal(p.goggles, 'up')
  Object.assign(p, { hp: 100, unlit: true })
  delete p.down
  s.secondsPerHour = 240
  beginAt(s, 31.49)
  sim.step({})
  assert.equal(p.unlit, true)
  go(sim, 5)
  assert.ok(s.hours > 31.5)
  assert.deepEqual([p.unlit, p.goggles], [undefined, 'up'])
  // Only then: who puts it out later in the day has put it out.
  sim.step({ p: { head: 'out' } })
  go(sim, 5)
  assert.equal(p.unlit, true)
  const next = await createSim(field, ['p'])
  next.load(sim.save())
  assert.deepEqual([next.state.players.p.unlit, next.state.players.p.goggles], [true, 'up'])
})

// ---- With friends ----

test('a friend\u2019s lamp and goggles reach the page that keeps the run, and what stays different is taken over', async (t) => {
  const room = await Room.of('Ann', 'Ben'),
    { sim, s } = room.at('p1'),
    mine = () => room.at('p2').p,
    theirs = () => s.players.p2,
    now = performance.now
  // By the clock of the room, which runs faster than ours.
  performance.now = () => (room.now * 1000) / 60
  t.after(() => (performance.now = now))
  await room.go(3, { p2: { head: 'out' } })
  await room.go(30)
  assert.deepEqual([mine().unlit, theirs().unlit], [true, true])
  // A difference that is gone within the second is never taken.
  theirs().goggles = 'up'
  await room.go(30)
  delete theirs().goggles
  await room.go(120)
  assert.deepEqual([mine().goggles, mine().unlit], [undefined, true])
  // One that stays is, and after that their own presses count again.
  theirs().goggles = 'up'
  await room.go(30)
  assert.equal(mine().goggles, undefined)
  await room.go(90)
  assert.equal(mine().goggles, 'up')
  let changes = 0,
    was = mine().goggles
  await room.go(1, { p2: { head: 'down' } })
  for (let i = 0; i < 150; i++) {
    await room.go(1)
    if (mine().goggles !== was) changes++
    was = mine().goggles
  }
  assert.ok(changes <= 1)
  assert.deepEqual([mine().goggles, theirs().goggles], ['down', 'down'])
  // That the infected saw their lamp is told of on the friend's own page.
  const heard: Sfx[] = [],
    { together } = room.pages.get('p2')!,
    frame = together.frame.bind(together),
    step = sim.step.bind(sim),
    { x, y, z } = theirs()
  together.frame = (a, id, events, dt) => {
    frame(a, id, events, dt)
    heard.push(...events.filter((e) => e.type === 'saw'))
  }
  sim.step = (c) => {
    sim.step = step
    return [...step(c), { type: 'saw', id: 'z9', name: 'p2', x, y, z }]
  }
  await room.go(60)
  assert.deepEqual(heard.map((e) => [e.id, e.name]), [['z9', 'p2']])
})

test('of the presses in a stretch that was missed the last one counts', async () => {
  const room = await Room.of('Ann', 'Ben'),
    { sim, s } = room.at('p1'),
    { together } = room.pages.get('p1')!,
    owner = together as unknown as { receive(from: string, body: { s: number; c: unknown[] }): void; queues: Map<string, { list: { c: Command }[]; seq: number }> }
  s.players.p2.goggles = 'up'
  // Two seconds in one go: more than is caught up on.
  const send = (heads: { [i: number]: Command['head'] }) => {
    const q = owner.queues.get('p2')!
    q.list.length = 0
    owner.receive('p2', { s: q.seq + 1, c: Array.from({ length: 120 }, (_, i) => packCommand({ head: heads[i] })) })
    assert.ok(q.list.length < 30, 'the rest was folded')
    // The first of them, and no more than that.
    sim.step({ p2: q.list[0].c })
    return [!!s.players.p2.unlit, s.players.p2.goggles]
  }
  assert.deepEqual(send({ 10: 'out' }), [true, 'up'])
  assert.deepEqual(send({ 10: 'down', 30: 'lit' }), [false, 'up'])
  assert.deepEqual(send({ 10: 'lit', 30: 'down' }), [false, 'down'])
})

test('what was taken over from the page that keeps the run is not taken over again', async (t) => {
  const room = await Room.of('Ann', 'Ben'),
    { s } = room.at('p1'),
    together = room.pages.get('p2')!.together as unknown as { history: Map<number, { head: string }>; head: { since: number } },
    now = performance.now
  performance.now = () => (room.now * 1000) / 60
  t.after(() => (performance.now = now))
  s.players.p2.goggles = 'up'
  let taken = 0
  while (!room.at('p2').p.goggles && taken++ < 200) await room.go(1)
  assert.ok(taken > 60 && taken < 200, String(taken))
  // What they had after each command still under way is what it is now, or the
  // next word from there would look like another difference.
  assert.ok(together.history.size > 0)
  assert.deepEqual([...new Set([...together.history.values()].map((h) => h.head))], [JSON.stringify([undefined, 'up'])])
  for (let i = 0; i < 30; i++) {
    await room.go(1)
    assert.equal(together.head.since, 0)
  }
})

test('who leaves comes back with both', async () => {
  const room = await Room.of('Ann', 'Ben'),
    { s } = room.at('p1')
  Object.assign(s.players.p2, { goggles: 'up', unlit: true })
  await room.go(120)
  await room.quit('p2')
  await room.enter('p3', 'Ben')
  await room.go(120)
  assert.deepEqual([s.players.p3.goggles, s.players.p3.unlit], ['up', true])
})

// ---- Where they are ----

test('there is a pair for everybody at the hospital, and one each', async () => {
  const sim = await createSim(world, ['a', 'b'], 'runner'),
    s = sim.state,
    { a, b } = s.players,
    pair = sim.crewCase!,
    room = sim.access.find((r) => r.id === pair.inside)!
  assert.equal(pair.inside, '652137')
  s.zombies = []
  s.infiltration = false
  assert.ok(!s.pickups.some((q) => q.name === goggles) && !sim.save().includes(goggles))
  // Clear of the way out and the way up, which run down the middle of the room.
  assert.ok(Math.abs(pair.x - room.x) > 3)
  for (const p of [a, b]) {
    Object.assign(p, { x: room.x, y: pair.y, z: room.z + room.d / 2 - 2, inside: pair.inside, roof: '' })
    // On foot from the door.
    for (let t = 0; t < 600 && Math.hypot(p.x - pair.x, p.z - pair.z) > 1.5; t++)
      sim.step({ [p.id]: { yaw: Math.atan2(pair.x - p.x, p.z - pair.z), forward: 1 } })
    assert.equal(sim.prompt(p.id), 'Take night vision goggles')
    const events = sim.step({ [p.id]: { use: true } })
    assert.equal(p.goggles, 'up')
    assert.ok(events.some((e) => e.type === 'pickup' && e.name === 'Note:Night vision goggles, worn on the head'))
    assert.equal(sim.prompt(p.id), 'You have a pair')
    sim.step({ [p.id]: {} })
    sim.step({ [p.id]: { use: true } })
    assert.deepEqual([p.goggles, p.inside], ['up', pair.inside])
  }
  // They take no place among the weapons.
  assert.ok(![...a.gear, ...b.gear].some((g) => g.name === goggles))
  const again = await createSim(world, ['a'], 'runner')
  again.load(sim.save())
  assert.deepEqual([again.crewCase, again.state.players.a.goggles], [pair, 'up'])
})

test('the guide gives the numbers the game has', () => {
  const guide = readFileSync('docs/players-guide.md', 'utf8')
  assert.ok(guide.includes('from up to ' + beacon.lit + ' m while the street lights work, from up to ' + beacon.out + ' m once the power is gone'))
  assert.ok(guide.includes('comes on by itself and reaches ' + worn.reach + ' m'))
  assert.ok(outageHour > 24 + 6.5, 'the lights work through the first night, as the guide has it')
})

test('friends beside each other: the lamp of one gives away only where that one is', async () => {
  const { sim, s, a, b } = await party('a', 'b')
  beginAt(s, blackout)
  s.secondsPerHour = 1e9
  b.unlit = true
  assert.ok(sim)
  const lampOf = (p: Player) => (sim as unknown as { lampOf(p: Player): { x: number } | undefined }).lampOf(p)
  assert.equal(lampOf(a)?.x, a.x)
  assert.equal(lampOf(b), undefined)
})
