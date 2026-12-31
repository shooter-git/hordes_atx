import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import config from '../src/data/districts.json'
import zilker from '../src/data/zilker.json'
import { goal, Goals, left, outside, supply, wayTo, wording, type Goal } from '../src/goals'
import { help, how, kitNote } from '../src/help'
import { along, lines, type Stage } from '../src/loading'
import { breaches, breachWords, crowdWords, herdOf, herdWords, lastRounds, noMore, noRounds, nothingLeft, side } from '../src/placeWords'
import { Quiet } from '../src/quiet'
import { createSim, outbreaks, type Sfx } from '../src/sim'
import { mendGround } from '../src/shoalSpans'
import { joinZilker, unpackZilker } from '../src/zilker'
import type { World } from '../src/world'
import { standing, tag } from '../src/tags'
import { patches, byDistrict } from '../src/stains'
import { Room } from './room'

// Flat ground with a room off the street, its door 40 m north of the middle.
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(hour = 10) {
  const sim = await createSim(field, ['one']),
    s = sim.state,
    p = s.players.one
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], gas: [], infiltration: false, hours: hour })
  const congress = s.sectors.find((a) => a.name === 'Congress')!
  Object.assign(p, { x: congress.x, y: 4, z: congress.z, yaw: 0, pitch: 0, vehicle: '', inside: '', roof: '' })
  return { sim, s, p, congress }
}
const plain = (text: string) => assert.ok(text && !/[\u2014!]/.test(text) && text[0] === text[0].toUpperCase(), text)

test('every place new infected come in has a sentence of its own', () => {
  const points = [...Object.values(config.waves).flat(), ...zilker.waves]
  assert.equal(breaches.length, points.length)
  for (const b of breaches) plain(b.says)
  assert.equal(new Set(breaches.map((b) => b.says)).size, breaches.length)
})

test('a breach is told of only near enough to matter, with how far and which way', () => {
  const at = breaches.find((b) => b.says.includes('East 10th'))!,
    p = { x: at.x, z: at.z + 300, yaw: 0 }
  assert.equal(breachWords(at, p), 'They are coming in under I-35, at East 10th Street. 300 m ahead.')
  assert.equal(breachWords(at, { ...p, z: at.z + 900 }), '')
  assert.match(breachWords({ x: 5000, z: 4800 }, { x: 5000, z: 5000, yaw: Math.PI }), /from the north\. 200 m behind you\.$/)
  assert.equal(side({ x: 0, z: 0, yaw: 0 }, { x: 9, z: 0 }), 'to your right')
  assert.equal(side({ x: 0, z: 0, yaw: Math.PI }, { x: 9, z: 0 }), 'to your left')
})

test('a crowd on the move is told of where it leaves and where it is going', () => {
  assert.deepEqual(herdOf('Herd Zilker / South First'), ['Zilker', 'South First'])
  assert.deepEqual(herdOf('Herd Zilker > South First'), ['Zilker', 'South First'], 'from a host on the page before')
  assert.equal(herdWords('Congress', 'Warehouse', 'Warehouse'), 'A crowd is on its way here from Congress.')
  assert.equal(herdWords('Congress', 'Warehouse', 'Congress'), 'A crowd here is moving off toward the Warehouse District.')
  assert.equal(herdWords('Congress', 'Warehouse', 'Zilker'), '')
})

test('running dry says what else there is to shoot with, or the way to more, indoors as well', async () => {
  assert.equal(noRounds('Pistol', 'Rifle', '140 m ahead'), 'The pistol is empty. You still have the rifle.')
  assert.equal(noRounds('Pistol', undefined, '140 m ahead'), 'The pistol is empty. The nearest cache is 140 m ahead.')
  assert.equal(noRounds('Crossbow'), 'The crossbow is empty. Every cache is empty for now.')
  assert.equal(noMore('Bazooka'), 'The bazooka is empty, and there are no more rockets for it.')
  assert.deepEqual([1, 4].map(lastRounds), ['Only 1 round left.', 'Only 4 rounds left.'])
  // With nothing at all, the search of the pockets is told of, and the way to more in the same breath.
  assert.equal(nothingLeft('140 m ahead'), 'Nothing left. Get clear and stand still to search your pockets. The nearest cache is 140 m ahead.')
  assert.equal(nothingLeft(), 'Nothing left. Get clear and stand still to search your pockets.')
  // Every cache stands in the street: whoever is in a lobby goes by its door.
  const { sim, s, p } = await setup(),
    hall = sim.access.find((a) => a.id === 'hall')!
  s.caches = [{ id: 'far', x: hall.door.x, y: 4, z: hall.door.z + 400, inside: '', ready: 0 }, { id: 'near', x: hall.door.x + 100, y: 4, z: hall.door.z, inside: '', ready: 0 }] as typeof s.caches
  Object.assign(p, { x: hall.x, z: hall.z, inside: 'hall' })
  const at = supply(s, outside(sim, p))!
  assert.equal(at.id, 'near')
  assert.equal(wayTo(sim, p, at), '100 m east of the door')
  Object.assign(p, { ...hall.door, inside: '' })
  assert.equal(wayTo(sim, p, at), '100 m to your right')
})

test('crowds are words until a district is down to its last fifty', () => {
  assert.deepEqual([0, 1, 50, 51, 121, 300].map(crowdWords), ['Clear', '1 left', '50 left', 'Scattered', 'Crowded', 'Packed'])
})

test('goals come one after another: a count of kills, a cache, the dark, the district', async () => {
  const { s, p, congress } = await setup()
  congress.count = 200
  s.remaining = 900
  const now = (stocked = false): Goal => goal(s, p, congress, stocked)
  assert.equal(now(), 'kill')
  p.kills = 15
  assert.equal(now(), 'restock')
  assert.equal(now(true), 'clear')
  s.hours = 18.4
  assert.equal(now(true), 'dusk')
  s.hours = 19
  assert.equal(now(true), 'night')
  // The last few come before the dark does.
  congress.count = 30
  assert.equal(now(true), 'clear')
  // The second night is no news.
  congress.count = 200
  s.hours = 24 + 19
  assert.equal(now(true), 'clear')
  s.remaining = 0
  assert.equal(now(true), 'hold')
})

test('a district cleared in a fight gets its moment, and the next one is named', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    look = () => { for (let i = 0; i < 12; i++) goals.step(sim, p, [], 0.02) },
    moment = () => goals.moment
  p.kills = 90
  s.remaining = 60
  for (const a of s.sectors) a.count = 5
  congress.count = 60
  look()
  assert.equal(moment(), undefined)
  congress.count = 8
  look()
  assert.deepEqual(goals.line(sim), { title: 'Congress', text: '8 left. They are on the map' })
  congress.count = 0
  look()
  assert.equal(moment()?.title, 'Congress is clear')
  assert.match(moment()!.text, new RegExp('^' + (s.sectors.length - 1) + ' districts left\\. .+ is closest\\.$'))
  assert.equal(goals.line(sim), undefined)
  for (let i = 0; i < 300; i++) goals.step(sim, p, [], 0.02)
  assert.equal(moment(), undefined)
})

test('after a fight there is a word on what to do with the rest, and none while it lasts', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    pass = (seconds: number) => { for (let i = 0; i < seconds * 50; i++) goals.step(sim, p, [], 0.02) },
    crowd = () => Array.from({ length: 10 }, (_, i) => Object.assign(sim.spawn({ x: p.x + 6 + i, y: p.y, z: p.z }, '', 'shambler', true), { alert: 9 }))
  p.kills = 90
  s.zombies = s.zombies.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) > 120)
  p.gear = [{ name: 'Pistol', ammo: 4, reserve: 10 }]
  goals.step(sim, p, [], 0.2)
  for (const c of s.caches!) c.ready = s.hours + (c === s.caches![0] ? -1 : 9)
  pass(100)
  const them = crowd()
  sim['stale'] = true
  s.zombies = [...s.zombies]
  const seen = () => goals.line(sim)?.title
  Object.defineProperty(sim, 'active', { value: them, configurable: true })
  pass(10)
  assert.notEqual(seen(), 'Fill up at an ammo cache')
  for (const m of them) m.hp = 0
  pass(4)
  assert.notEqual(seen(), 'Fill up at an ammo cache')
  pass(3)
  assert.deepEqual([seen(), /^\d+ m /.test(goals.line(sim)!.text)], ['Fill up at an ammo cache', true])
  pass(10)
  assert.notEqual(seen(), 'Fill up at an ammo cache')
  // With enough on them it is what comes next instead, and not every few seconds.
  p.gear = [{ name: 'Pistol', ammo: 16, reserve: 90 }]
  for (const m of them) m.hp = 40
  pass(95)
  for (const m of them) m.hp = 0
  pass(7)
  assert.match(seen() ?? '', /^(Clear|Last until|Dark in)/)
  pass(8)
  for (const m of them) m.hp = 40
  pass(3)
  for (const m of them) m.hp = 0
  pass(8)
  assert.equal(goals.fresh, undefined)
})

test('one thing is said at a time: the goal waits for a lesson, and both for word of what is coming', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals()
  goals.teacher.begin(true)
  s.zombies = s.zombies.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) > 60)
  let together = 0,
    goal = 0,
    lesson = 0
  for (let i = 0; i < 100 * 50; i++) {
    const telling = i > 1500 && i < 1800
    if (i % 4 === 0) p.x += Math.sin(i / 90) * 0.12
    const words = telling ? undefined : goals.teacher.words,
      line = telling ? undefined : goals.line(sim)
    if (words && line) together++
    if (words) lesson++
    if (line) goal++
    goals.step(sim, p, i === 900 ? [{ type: 'shot', id: p.id, x: 0, y: 0, z: 0, name: 'Pistol' } as Sfx] : [], 0.02, telling, telling)
  }
  assert.equal(together, 0)
  // Each gets its turn, and the goal is up for as long as it ever was.
  assert.ok(lesson > 200, String(lesson))
  assert.ok(goal * 0.02 > 5, `${(goal * 0.02).toFixed(1)} s`)
})

test('a big district is cleared however far off its middle is, and the last of all wherever it was', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    look = () => { for (let i = 0; i < 12; i++) goals.step(sim, p, [], 0.02) },
    other = s.sectors.find((a) => a.name === 'Warehouse')!,
    moment = () => goals.moment?.title
  p.kills = 90
  s.remaining = 60
  for (const a of s.sectors) a.count = a === congress ? 30 : a === other ? 1 : 0
  // Out at the edge of Congress, far beyond what the music calls near.
  Object.assign(congress, { x: p.x + 420, z: p.z })
  for (const a of s.sectors) if (a !== congress) a.x += 4000
  look()
  congress.count = 0
  look()
  assert.equal(moment(), 'Congress is clear')
  for (let i = 0; i < 300; i++) goals.step(sim, p, [], 0.02)
  // Someone else has the last one, in a district nobody here was in.
  other.count = s.remaining = 0
  look()
  assert.equal(moment(), 'Austin is empty')
})

test('a friend\'s goals go on through a small step back of the clock', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    pass = (seconds: number) => { for (let i = 0; i < seconds * 50; i++) goals.step(sim, p, [], 0.02) },
    fresh = () => goals.fresh?.title
  s.tick = 5000
  pass(1)
  assert.equal(fresh(), 'Thin the crowd')
  pass(10)
  assert.equal(fresh(), undefined)
  s.tick -= 40
  pass(1)
  assert.equal(fresh(), undefined)
  // Another run, and it is told again.
  s.tick = 10
  pass(1)
  assert.equal(fresh(), 'Thin the crowd')
})

test('the last few are said to be indoors only for as long as they are, and one is one', async () => {
  const { sim, s } = await setup(),
    hall = sim.access.find((a) => a.id === 'hall')!
  s.zombies = []
  const m = sim.spawn({ x: hall.x, y: 4, z: hall.z }, 'hall', 'shambler', true)
  for (const a of s.sectors) a.count = 0
  const own = s.sectors.reduce((best, a) => (Math.hypot(a.x - hall.door.x, a.z - hall.door.z) < Math.hypot(best.x - hall.door.x, best.z - hall.door.z) ? a : best))
  own.count = 1
  assert.equal(left(sim, s.sectors.indexOf(own)), '1 left, indoors. It is on the map')
  Object.assign(m, { ...hall.door, inside: '' })
  s.tick += 60
  assert.equal(left(sim, s.sectors.indexOf(own)), '1 left. It is on the map')
})

test('the map is stained where they stand, in as many patches as it takes', () => {
  const street = Array.from({ length: 80 }, (_, i) => ({ x: i * 12, z: (i % 5) * 9 })),
    all = patches(street)
  assert.ok(all.length > 1)
  const under = street.filter((m) => all.some((a) => Math.hypot(a.x - m.x, a.z - m.z) < Math.max(150, a.reach * 1.15)))
  assert.ok(under.length > street.length * 0.9, String(under.length))
  assert.equal(patches(street.slice(0, 20)).length, 1)
  assert.deepEqual(patches([]), [])
  const at = (x: number, more = {}) => ({ x, z: 0, hp: 40, kind: 'shambler', inside: '', ...more }),
    doors = new Map([['hall', { x: 900, z: 0 }]])
  // Who is indoors stands at the door; the dead and the drowned count for none.
  assert.deepEqual(
    byDistrict([{ x: 0, z: 0 }, { x: 1000, z: 0 }], [at(10), at(20, { hp: 0 }), at(30, { kind: 'drowned' }), at(5000, { inside: 'hall' })], doors).map((a) => a.length),
    [1, 1]
  )
})

test('the last district but one names the last', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    look = () => { for (let i = 0; i < 12; i++) goals.step(sim, p, [], 0.02) }
  p.kills = 90
  for (const a of s.sectors) a.count = a.name === 'Warehouse' ? 40 : 0
  s.remaining = 48
  congress.count = 8
  look()
  congress.count = 0
  look()
  assert.equal(goals.moment?.text, 'Only the Warehouse District is left.')
})

test('a friend hears of a breach and a crowd setting off however far away, and their map has the city as it is', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter'),
    host = room.at('p1'),
    guest = room.at('p2'),
    heard: Sfx[] = [],
    { together } = room.pages.get('p2')!,
    frame = together.frame.bind(together)
  together.frame = (sim, local, events, dt) => {
    frame(sim, local, events, dt)
    heard.push(...events)
  }
  const { x, z } = guest.p,
    live = host.sim.spawn({ x: x + 900, y: 0, z }, '', 'shambler', true),
    dead = host.sim.spawn({ x: x - 900, y: 0, z }, '', 'shambler', true)
  Object.assign(dead, { hp: 0, dead: 5 })
  await room.go(60 * 9)
  // Their own page still has beyond its reach whoever was there when they came.
  assert.ok(guest.s.zombies.length > 100)
  assert.deepEqual(together.everyone(guest.sim).filter((m) => m.hp > 0).map((m) => m.id), [live.id])
  // And so it doesn't say who is indoors.
  guest.s.sectors[0].count = 9
  assert.equal(left(guest.sim, 0), '9 left. They are on the map')
  // Evening: the crowd sets off. Then a breach, as far off.
  host.s.hours = 19.6
  await room.go(30)
  assert.equal(heard.filter((e) => e.id === 'herd').length, 1)
  const was = host.s.waves
  Object.assign(host.s, { infiltration: true, nextWave: 0 })
  await room.go(30)
  assert.equal(host.s.waves, was - 1)
  assert.equal(heard.filter((e) => e.type === 'spawn').length, 1)
})

test('the controls are taught once, one at a time, each until it is done', async () => {
  const { sim, p } = await setup(),
    { teacher } = new Goals()
  let known = 0
  teacher.taught = () => known++
  const pass = (seconds: number, events: Sfx[] = [], move = 0) => {
      for (let i = 0; i < seconds * 60; i++) {
        p.x += move / 60
        p.speed = move
        teacher.step(p, i ? [] : events, 1 / 60)
      }
    },
    said = () => teacher.words?.keys ?? ''
  const learnt: string[] = []
  teacher.learnt = (id) => learnt.push(id)
  teacher.begin(false)
  pass(5)
  assert.equal(said(), '')
  teacher.begin(true)
  pass(2)
  assert.match(said(), /to move/)
  // How to get away is told before how to shoot, which wakes the street.
  pass(2, [], 4)
  assert.match(said(), /to run/)
  pass(2, [], 7)
  assert.match(said(), /to fire/)
  assert.deepEqual(learnt, ['move', 'run'])
  // They fell, and began again: what they have done is behind them.
  teacher.begin(true, learnt)
  pass(2)
  assert.match(said(), /to fire/)
  pass(2, [{ type: 'shot', id: p.id, x: 0, y: 0, z: 0, name: 'Pistol' }])
  // Reloading waits for something to reload.
  assert.equal(said(), '')
  p.gear[p.slot].ammo = 3
  pass(2)
  assert.match(said(), /to reload/)
  p.reload = 1
  pass(1)
  p.reload = 0
  pass(30)
  assert.match(said(), /for the map/)
  teacher.charted = true
  pass(1)
  // Nobody has come close yet, so the way to shove them is still to come.
  assert.equal(said(), '')
  assert.equal(known, 0)
  pass(1, [{ type: 'shove', id: p.id, x: 0, y: 0, z: 0, name: 'body' }])
  assert.equal(teacher.on, false)
  assert.equal(known, 1)
  assert.ok(sim)
})

test('with one of them at arm\'s length the lesson is how to shove, whatever else is left to learn', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    said = () => goals.teacher.words?.keys ?? '',
    pass = (seconds: number, events: Sfx[] = []) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, i ? [] : events, 1 / 60)
    }
  s.zombies = []
  goals.teacher.begin(true)
  pass(2)
  assert.match(said(), /to move/)
  const m = sim.spawn({ x: p.x + Math.sin(p.yaw) * 1.2, y: p.y, z: p.z - Math.cos(p.yaw) * 1.2 })!
  pass(1)
  assert.match(said(), /to shove/)
  // It stays for a moment when they step back, and then the other goes on.
  m.z += 40
  pass(1)
  assert.match(said(), /to shove/)
  pass(3)
  assert.match(said(), /to move/)
  m.z -= 40
  pass(1)
  assert.match(said(), /to shove/)
  pass(1, [{ type: 'shove', id: p.id, x: p.x, y: p.y, z: p.z, name: 'body' }])
  assert.match(said(), /to move/)
})

test('nobody is told how to shoot in the quiet a first run opens with, unless one of them is near', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    said = () => goals.teacher.words?.keys ?? '',
    pass = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, [], 1 / 60)
    },
    begin = (near: number) => {
      s.zombies = []
      sim.spawn({ x: p.x, y: p.y, z: p.z - near })
      goals.teacher.begin(true, ['shove', 'move', 'run'])
      pass(2)
    }
  s.truce = s.tick + 1200
  begin(20)
  assert.match(said(), /for the map/)
  begin(6)
  assert.match(said(), /to fire/)
  s.truce = 0
  begin(20)
  assert.match(said(), /to fire/)
})

test('held fast, nobody is told to shove: that does nothing there, and the word waits', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    learnt: string[] = [],
    pass = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, [], 1 / 60)
    }
  goals.teacher.learnt = (id) => learnt.push(id)
  s.zombies = []
  sim.spawn({ x: p.x, y: p.y, z: p.z - 1 })
  goals.teacher.begin(true)
  p.held = { by: 'g', at: { x: p.x, y: p.y, z: p.z }, grip: 0, until: s.tick + 3 }
  pass(20)
  assert.equal(goals.teacher.words, undefined)
  delete p.held
  pass(2)
  assert.match(goals.teacher.words!.keys, /to shove them back/)
  // Seized while it is up, they are told of it again once they are free.
  p.held = { by: 'g', at: { x: p.x, y: p.y, z: p.z }, grip: 0, until: s.tick + 3 }
  pass(20)
  delete p.held
  pass(1)
  assert.match(goals.teacher.words!.keys, /to shove them back/)
  assert.deepEqual(learnt, [])
})

test('someone who knew the old screen is told once where everything went', async () => {
  const { p } = await setup(),
    { teacher } = new Goals(),
    learnt: string[] = [],
    pass = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) teacher.step(p, [], 1 / 60)
    }
  teacher.learnt = (id) => learnt.push(id)
  teacher.begin(false, [])
  pass(2)
  for (const text of Object.values(teacher.words!)) plain(text)
  assert.match(teacher.words!.keys, /\[status\]/)
  // Read, it goes by itself; held up to see, at once.
  pass(13)
  assert.equal(teacher.words, undefined)
  assert.deepEqual(learnt, ['quiet'])
  teacher.begin(false, [])
  pass(2)
  teacher.looked = true
  pass(1)
  assert.equal(teacher.on, false)
  assert.deepEqual(learnt, ['quiet', 'quiet'])
})

test('the horn and the turn-around are pointed out once, in their moment, to whoever has not found them', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    { teacher } = goals,
    learnt: string[] = [],
    said = () => teacher.words?.keys ?? '',
    pass = (seconds: number, events: Partial<Sfx>[] = [], busy = false) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, i ? [] : (events as Sfx[]), 1 / 60, busy)
    },
    ride = (name: string) => {
      s.vehicles = [{ id: 'car', name, hp: 100, x: p.x, y: p.y, z: p.z, yaw: 0, speed: 0, driver: p.id, inside: '', roof: '' }]
      p.vehicle = 'car'
    },
    bite = { type: 'hurt', id: p.id } as const
  teacher.learnt = (id) => learnt.push(id)
  congress.count = 200
  s.remaining = 900
  // Someone who has played before, and knows of the quiet screen.
  teacher.begin(false, ['quiet'])
  assert.equal(teacher.on, false)
  // The goal comes first.
  ride('Sedan')
  pass(2)
  assert.ok(goals.fresh)
  assert.equal(said(), '')
  // And whatever else is being said.
  pass(10, [], true)
  assert.equal(goals.fresh, undefined)
  assert.equal(said(), '')
  // Only what has a horn has one to tell of.
  ride('Bike')
  pass(3)
  assert.equal(said(), '')
  ride('Sedan')
  pass(2)
  assert.match(said(), /\[horn\] for the horn/)
  for (const text of Object.values(teacher.words!)) plain(text.replace(/^\[(\w)/, (_, c: string) => c.toUpperCase()))
  // News that comes up meanwhile does not cut it short, and it goes by itself.
  pass(4, [], true)
  assert.match(said(), /for the horn/)
  pass(5)
  assert.equal(said(), '')
  assert.deepEqual(learnt, ['horn'])
  pass(10)
  assert.equal(said(), '')
  // Bitten at the wheel is nothing to turn round from.
  pass(3, [bite])
  assert.equal(said(), '')
  p.vehicle = ''
  pass(12)
  assert.equal(said(), '')
  pass(2, [bite])
  assert.match(said(), /\[turn\] to turn right around/)
  for (const text of Object.values(teacher.words!)) plain(text.replace(/^\[(\w)/, (_, c: string) => c.toUpperCase()))
  teacher.turned = true
  pass(1)
  assert.equal(said(), '')
  assert.deepEqual(learnt, ['horn', 'turn'])
  // Next time there is nothing left to say.
  teacher.begin(false, ['quiet', ...learnt])
  ride('Sedan')
  pass(12)
  p.vehicle = ''
  pass(5, [bite])
  assert.equal(said(), '')
})

test('what comes out of the back of a shoulder tube is told of before the first shot, on foot', async () => {
  const { sim, p } = await setup(),
    goals = new Goals(),
    { teacher } = goals,
    learnt: string[] = [],
    pass = (seconds: number, events: Partial<Sfx>[] = []) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, i ? [] : (events as Sfx[]), 1 / 60)
    }
  teacher.learnt = (id) => learnt.push(id)
  teacher.begin(false, ['quiet', 'horn', 'turn'])
  pass(12)
  assert.equal(teacher.words, undefined)
  p.gear = [...p.gear, { name: 'Bazooka', ammo: 1, reserve: 4 }]
  p.slot = p.gear.length - 1
  p.seat = 'car'
  pass(2)
  assert.equal(teacher.words, undefined)
  p.seat = ''
  pass(2)
  for (const text of Object.values(teacher.words!)) plain(text)
  assert.match(teacher.words!.keys, /behind you/)
  pass(1, [{ type: 'shot', id: p.id, name: 'Bazooka' }])
  assert.equal(teacher.words, undefined)
  assert.deepEqual(learnt, ['tube'])
})

test('the lamp is told of when it has been seen, and the goggles once they are found', async () => {
  const { sim, s, p, congress } = await setup(20),
    goals = new Goals(),
    { teacher } = goals,
    learnt: string[] = [],
    can = { out: true, down: true },
    pass = (seconds: number, events: Partial<Sfx>[] = []) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, i ? [] : (events as Sfx[]), 1 / 60, false, false, can)
    },
    saw = (name: string) => ({ type: 'saw', id: 'z1', name }) as const,
    awake = sim as unknown as { awake: typeof s.zombies }
  awake.awake = []
  teacher.learnt = (id) => learnt.push(id)
  congress.count = 200
  s.remaining = 900
  teacher.begin(false, ['quiet', 'horn', 'turn'])
  pass(12)
  // A friend's lamp is no news of theirs.
  pass(2, [saw('another')])
  assert.equal(teacher.showing, undefined)
  // Nor is it said while the one button of a phone would do something else.
  can.out = false
  pass(11, [saw(p.id)])
  assert.equal(teacher.showing, undefined)
  // And by then it is old.
  can.out = true
  pass(2)
  assert.equal(teacher.showing, undefined)
  // Nor in the thick of a fight, where it would not help them.
  const after = (n: number) => (awake.awake = Array.from({ length: n }, (_, i) => ({ id: 'a' + i, kind: 'runner', x: p.x + 12 + i / 9, y: p.y, z: p.z - 12, yaw: 0, hp: 100, dead: 0, attack: 0, alert: 7, speed: 0, hit: 0, climb: 0, phase: 0, inside: '', roof: '', tx: p.x, tz: p.z }) as unknown as (typeof s.zombies)[number]))
  after(9)
  pass(1)
  pass(2, [saw(p.id)])
  assert.equal(teacher.showing, undefined)
  after(7)
  pass(2)
  assert.equal(teacher.showing, 'lamp')
  // Once it is up it stays, whoever else comes.
  after(9)
  pass(1)
  assert.equal(teacher.showing, 'lamp')
  after(0)
  pass(1)
  for (const text of Object.values(teacher.words!)) plain(text)
  p.unlit = true
  pass(1)
  assert.deepEqual([teacher.showing, learnt], [undefined, ['lamp']])
  can.down = false
  p.goggles = 'up'
  pass(5)
  assert.equal(teacher.showing, undefined)
  can.down = true
  pass(3)
  assert.equal(teacher.showing, 'goggles')
  assert.match(teacher.words!.keys, /^\[goggles\] for the goggles/)
  p.goggles = 'down'
  pass(1)
  assert.deepEqual([teacher.showing, learnt], [undefined, ['lamp', 'goggles']])
})

test('when the power fails it is said where there are goggles, or that the only light is theirs', async () => {
  for (const goggles of [undefined, 'up'] as const) {
    const { sim, s, p } = await setup(33.9),
      goals = new Goals()
    if (goggles) p.goggles = goggles
    goals.step(sim, p, [], 0.2)
    assert.ok(!goals.moment)
    s.hours = 34.01
    goals.step(sim, p, [], 0.2)
    const { title, text } = { ...(goals as Goals).moment! }
    assert.equal(title, 'The power is out')
    assert.match(text, goggles ? /only light on the street is yours/ : /Dell Seton Medical Center/)
    plain(text)
    // Once, and not to whoever comes back to a run in which it is long out.
    const later = new Goals()
    later.step(sim, p, [], 0.2)
    s.hours = 34.1
    later.step(sim, p, [], 0.2)
    assert.equal(later.moment, undefined)
  }
})

test('a tip waits for the lessons and for a district cleared, and is still there after them', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    { teacher } = goals,
    said = () => teacher.words?.keys ?? '',
    pass = (seconds: number, events: Partial<Sfx>[] = []) => {
      for (let i = 0; i < seconds * 60; i++) goals.step(sim, p, i ? [] : (events as Sfx[]), 1 / 60)
    },
    bite = { type: 'hurt', id: p.id } as const
  let known = 0
  teacher.taught = () => known++
  teacher.begin(true)
  pass(12)
  pass(2, [bite])
  assert.match(said(), /to move/)
  // Five minutes on, the lessons are over. The tips are not.
  pass(300)
  assert.deepEqual([teacher.on, known, said()], [false, 1, ''])
  // One bite, in the middle of a district's moment: the words wait for it to pass.
  goals.moment = { title: 'Congress is clear', text: '' }
  Object.assign(goals, { momentLeft: 4 })
  pass(3, [bite])
  assert.ok(goals.moment)
  assert.equal(said(), '')
  pass(3)
  assert.match(said(), /turn right around/)
  // Up for long enough to be read, it counts as told, however it ended.
  pass(4)
  p.vehicle = 'none'
  pass(1)
  p.vehicle = ''
  pass(3, [bite])
  assert.equal(said(), '')
  assert.equal(known, 1)
  assert.ok(s)
})

test('the words are for what is in hand, and with no key for it they say where to choose one', async () => {
  const { p } = await setup(),
    { teacher } = new Goals()
  teacher.begin(false, ['quiet', 'horn'])
  for (let i = 0; i < 120; i++) teacher.step(p, i ? [] : [{ type: 'hurt', id: p.id } as Sfx], 1 / 60)
  const words = teacher.words!
  assert.equal(wording(words, 'keys', () => true), words.keys)
  assert.equal(wording(words, 'keys', (a) => a !== 'turn'), words.keyless)
  assert.match(words.keyless!, /Controls$/)
  assert.equal(wording(words, 'pad', () => false), words.pad)
  assert.equal(wording(words, 'touch', () => false), words.touch)
  // The page of controls has both for each, and says more about them below.
  for (const device of ['keys', 'pad', 'touch'] as const) for (const what of ['Turn around', 'Horn']) assert.ok(how(device, (a) => a).includes('<dt>' + what + '</dt>'), device + ' ' + what)
  for (const [device, rows] of [['keys', ['Headlamp', 'Night vision goggles']], ['pad', ['Headlamp', 'Night vision goggles']], ['touch', ['Headlamp and goggles']]] as const)
    for (const what of rows) assert.ok(how(device, (a) => a).includes('<dt>' + what + '</dt>'), device + ' ' + what)
  // Talking is spoken of only where there is someone to talk to.
  for (const device of ['keys', 'pad', 'touch'] as const)
    for (const voice of [false, true]) assert.equal(how(device, (a) => a, voice).includes('Talk to friends'), voice, device)
  // With the player's own keys, there where it explains them.
  const keys: Record<string, string> = { shove: 'V', turn: 'G' },
    page = how('keys', (a) => keys[a])
  for (const said of ['V, or right click', 'G, to the side', 'No key yet. Choose one below']) assert.ok(page.includes('<dd>' + said), said)
  assert.doesNotMatch(page, /[[\]]/)
  // The long text names the player's own keys as well, on foot, at the wheel and in the air.
  const usual: Record<string, string | undefined> = { turn: 'T', horn: 'H', arm: 'X', jump: 'Space', sprint: 'Shift', forward: 'W', left: 'A', back: 'S', right: 'D' }
  assert.match(help((a) => usual[a]), /To turn right around, press T, B on a pad/)
  assert.match(help((a) => usual[a]), /have a horn: hold H, B on a pad/)
  assert.match(help((a) => (a === 'lamp' ? 'G' : usual[a])), /Put it out with G, D-pad up or Lamp out/)
  assert.match(help((a) => usual[a]), /Fly with WASD or the left stick; Space, A or Up climbs, Shift, LB/)
  const other = help((a) => ({ ...usual, turn: undefined, horn: 'G', forward: 'Up' })[a])
  assert.match(other, /press its key \(not set\), B on a pad/)
  assert.match(other, /hold G, B on a pad/)
  assert.match(other, /Fly with Up A S D or/)
  assert.doesNotMatch(other, /\[\w+\]/)
  assert.match(kitNote('rimgun', (a) => (a === 'arm' ? 'J' : undefined)), /^Pick it with J: an M249/)
})

test('at the wheel nobody is taught to walk or shoot: the horn comes first, and the rest waits for them on foot', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    { teacher } = goals,
    learnt: string[] = [],
    said = new Set<string>(),
    pass = (seconds: number) => {
      for (let i = 0; i < seconds * 60; i++) {
        goals.step(sim, p, [], 1 / 60)
        if (teacher.showing) said.add(teacher.showing)
      }
    }
  teacher.learnt = (id) => learnt.push(id)
  congress.count = 200
  s.remaining = 900
  s.vehicles = [{ id: 'car', name: 'Police cruiser', hp: 100, x: p.x, y: p.y, z: p.z, yaw: 0, speed: 0, driver: p.id, inside: '', roof: '' }]
  teacher.begin(true)
  pass(3)
  assert.equal(teacher.showing, 'move')
  // In, and the words for the feet are gone at once.
  p.vehicle = 'car'
  said.clear()
  pass(0.1)
  assert.equal(teacher.showing, undefined)
  // The goal is said to its end, and nothing goes in before the horn meanwhile.
  assert.ok(goals.fresh)
  pass(3)
  assert.equal(teacher.showing, undefined)
  pass(9)
  assert.equal(teacher.showing, 'horn')
  pass(400)
  assert.deepEqual([...said], ['horn', 'map'])
  assert.deepEqual(learnt, ['horn', 'map'])
  // Out again, however long that was, and on from where they were.
  p.vehicle = ''
  pass(2)
  assert.equal(teacher.showing, 'move')
  assert.equal(teacher.on, true)
})

test('a lesson stays up for long enough to be read, and one left alone comes back only so often', async () => {
  const { sim, s, p } = await setup(),
    goals = new Goals(),
    { teacher } = goals,
    shown: [string, number][] = []
  let was: string | undefined
  // Somebody who dodges: one of them comes to arm's length and falls back, over and over, and is never shoved.
  s.zombies = []
  const m = sim.spawn({ x: p.x, y: p.y, z: p.z - 30 })!
  teacher.begin(true)
  for (let i = 0; i < 60 * 90; i++) {
    const away = Math.abs(((i / 60) % 9) - 4.5) * 5
    m.z = p.z - Math.max(1.2, away)
    goals.step(sim, p, [], 1 / 60)
    const now = teacher.showing
    if (now && now !== was) shown.push([now, 0])
    if (now) shown[shown.length - 1][1] += 1 / 60
    was = now
  }
  const shoves = shown.filter(([id]) => id === 'shove')
  assert.ok(shoves.length >= 2 && shoves.length <= 4, JSON.stringify(shown))
  assert.ok(shoves.reduce((all, [, t]) => all + t, 0) < 12.5)
  for (const [id, t] of shown) assert.ok(t > 1.5, id + ' ' + t)
  assert.ok(shown.some(([id]) => id === 'move'))
})

test('the goal is one steady line through a quick fight, and the way to a cache does not change with every turn of the head', async () => {
  const { sim, s, p, congress } = await setup(),
    goals = new Goals(),
    gaps: number[] = []
  congress.count = 200
  s.remaining = 900
  let gone = 0,
    up = false
  const pass = (seconds: number) => {
    for (let i = 0; i < seconds * 60; i++) {
      s.tick++
      goals.step(sim, p, [], 1 / 60)
      if (goals.fresh) {
        if (up && gone) gaps.push(gone / 60)
        up = true
        gone = 0
      } else if (up) gone++
    }
  }
  pass(9)
  // Fourteen of them, at every pace.
  for (const wait of [1, 0.2, 1, 3.2, 0.5, 2, 0.3, 4, 3.1, 0.2, 1, 5, 0.4, 3.3]) {
    p.kills++
    pass(wait)
  }
  assert.ok(gaps.every((g) => g > 3.5), String(gaps))
  // Then the cache, with the player turning round and round.
  s.caches = [{ id: 'one', x: p.x, y: 4, z: p.z + 100, inside: '', ready: 0 }] as typeof s.caches
  p.kills = 15
  pass(0.5)
  const ways: string[] = []
  for (let i = 0; i < 5 * 60; i++) {
    p.yaw += 0.08
    pass(1 / 60)
    const { title, text } = goals.now(sim, p)
    assert.equal(title, 'Fill up at an ammo cache')
    if (text !== ways[ways.length - 1]) ways.push(text)
  }
  assert.ok(ways.length > 1 && ways.length <= 6, String(ways))
})

test('someone who leaves a lesson alone is not nagged with it', async () => {
  const { p } = await setup(),
    { teacher } = new Goals()
  teacher.begin(true)
  let same = 0
  for (let i = 0, was = teacher.words; i < 60 * 120; i++, was = teacher.words) {
    teacher.step(p, [], 1 / 60)
    same = teacher.words && teacher.words === was ? same + 1 : 0
    assert.ok(same < 60 * 27)
  }
})

test('the quiet interface shows health while hurt and rounds while they matter', async () => {
  const { p } = await setup(),
    quiet = new Quiet(),
    after = (seconds: number, waypoint = false) => {
      let shown = quiet.step(p, 0, waypoint)
      for (let i = 0; i < seconds * 60; i++) shown = quiet.step(p, 1 / 60, waypoint)
      return shown
    }
  p.hp = 100
  assert.deepEqual(after(6), { ammo: false, name: false, health: false, bearing: false })
  p.gear[p.slot].ammo--
  assert.equal(after(1).ammo, true)
  assert.equal(after(6).ammo, false)
  // As long as it takes to heal, however long ago the bite was.
  p.hp = 99
  assert.equal(after(60).health, true)
  p.hp = 100
  assert.equal(after(3).health, false)
  p.gear[p.slot].ammo = 2
  assert.equal(after(60).ammo, true)
  p.gear[p.slot].ammo = 12
  assert.equal(after(6).ammo, false)
  p.aim = true
  assert.equal(after(6).ammo, true)
  p.aim = false
  assert.equal(after(6, true).bearing, true)
})

test('a first run opens with twenty seconds in which nobody turns round, but for who is walked into', async () => {
  for (const [truce, away, hunted] of [[0, 25, true], [1200, 25, false], [1200, 7, false], [1200, 3, true]] as const) {
    const { sim, s, p } = await setup()
    Object.assign(p, { x: 0, z: 200 })
    if (truce) s.truce = s.tick + truce
    const m = sim.spawn({ x: 0, y: 4, z: 200 - away })
    for (let i = 0; i < 300; i++) sim.step({ one: {} })
    assert.equal(away < 9 ? p.hp < 100 : Math.hypot(m.x, m.z - 200) < away - 2, hunted, truce + ' ' + away)
    // And then they do, those nearest first.
    if (truce && !hunted) {
      for (let i = 0; i < 2700; i++) { p.hp = 100; sim.step({ one: {} }) }
      assert.ok(Math.hypot(m.x, m.z - 200) < 5)
    }
  }
})

test('the bar for the wait only ever goes forward, and is never full early', () => {
  for (const phone of [false, true]) {
    let was = 0
    for (const stage of ['opening', 'city', 'graphics'] as Stage[])
      for (let t = 0; t < 60; t++) {
        const now = along(phone, stage, stage === 'opening' ? 0 : t / 60, t)
        assert.ok(now >= was && now < 1, stage + ' ' + t)
        if (t < 40) assert.ok(now > was || t === 0)
        was = now
      }
  }
  for (const device of ['keys', 'pad', 'touch'] as const) for (const line of lines(device, (k) => k.toUpperCase())) plain(line)
  // Nothing of an action without a key.
  assert.match(lines('keys', (k) => (k === 'reload' ? undefined : k))[1], /, left click to fire\.$/)
  assert.match(lines('keys', (k) => (k === 'left' ? undefined : 'R'))[1], /^Look with the mouse, .* R to reload\.$/)
  // The keys they have, and not the ones it came with.
  assert.match(lines('keys', (k) => ({ forward: 'Up', back: 'Down', left: 'Left', right: 'Right', reload: 'T' })[k]!)[1], /^Move with Up Left Down Right, .* T to reload\.$/)
})

test('the numbers on the menu are the numbers in the city', async () => {
  const park = readFileSync('public/data/zilker.bin'),
    raw = readFileSync('public/data/world.json', 'utf8')
  for (const [horde, o] of Object.entries(outbreaks)) {
    const world = joinZilker(mendGround(JSON.parse(raw) as World), await unpackZilker(park.buffer.slice(park.byteOffset, park.byteOffset + park.byteLength) as ArrayBuffer)),
      sim = await createSim(world, ['p1'], 'runner', { start: 'congress', horde })
    sim.step({})
    const said = Number(o.note.match(/[\d,]+/)![0].replace(',', ''))
    assert.ok(Math.abs(sim.state.remaining / said - 1) < 0.04, horde + ' ' + sim.state.remaining)
  }
})

test('the name of a thing in the street stands over a lesson and a phone\u2019s buttons, under the goal, and goes where there is no room', () => {
  const lesson = { left: 300, right: 560, top: 240, bottom: 270 },
    fire = { left: 740, right: 820, top: 280, bottom: 360 },
    aim = { left: 750, right: 810, top: 215, bottom: 275 },
    goal = { left: 0, right: 200, top: 10, bottom: 40, under: true },
    all = [goal, lesson, fire, aim]
  const free = (x: number, wide: number, y: number) => all.every((b) => x + wide <= b.left || x - wide >= b.right || y <= b.top || y - tag.high >= b.bottom)
  assert.equal(standing(640, 200, 50, all), 200)
  assert.equal(standing(560, 262, 56, all), 236)
  assert.equal(standing(120, 38, 40, all), 69)
  // Over both of the buttons that stand one above the other.
  assert.equal(standing(780, 300, 50, all), 211)
  // So far up that nobody would know what it belongs to.
  assert.equal(standing(780, 355, 50, all), undefined)
  for (let x = 0; x < 844; x += 7)
    for (let y = 10; y < 390; y += 5) {
      const at = standing(x, y, 45, all)
      assert.ok(at === undefined || (free(x, 45, at) && Math.abs(at - y) <= tag.far), `${x} ${y} ${at}`)
    }
})
