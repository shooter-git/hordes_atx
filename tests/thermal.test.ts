import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import config from '../src/data/districts.json'
import { within } from '../src/city'
import { low, Teacher } from '../src/goals'
import { outageHour } from '../src/gridPower'
import { joinStart } from '../src/opening'
import { destitute, pocket, search } from '../src/scavenge'
import { createSim, kitName, kits, lobbyY, seats, weapons, type Command, type Kind, type Setup, type Sfx, Simulation, type Vehicle } from '../src/sim'
import { born, cooling, heats, imager, surroundings, warmth } from '../src/thermal'
import { fatten, thin } from '../src/checkpoint'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'
import { Room } from './room'

const world = joinZilker(JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World, await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[20, 15], [40, 15], [40, 35], [20, 35]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const camera = (ammo = 100) => ({ name: imager.name, ammo, reserve: 0 })
/** Someone alone in an open street with the imager in their hands. */
async function street(more: string[] = []) {
  const sim = await createSim(field, ['p', ...more]),
    s = sim.state,
    p = s.players.p
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  sim.chargers = []
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, slot: 1, gear: [{ name: 'Pistol', ammo: 16, reserve: 32 }, camera()] })
  const heard: Sfx[] = []
  const run = (seconds: number, c: Command = {}) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) heard.push(...sim.step({ p: c }))
  }
  const car = (name: string, at: { x: number; z: number } = p): Vehicle => {
    const v = { id: 'v' + s.vehicles.length, x: at.x, y: sim.ground(at.x, at.z), z: at.z, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, name, driver: '' } as Vehicle
    s.vehicles.push(v)
    return v
  }
  const drive = (v: Vehicle) => {
    v.driver = 'p'
    p.vehicle = v.id
  }
  return { sim, s, p, run, car, drive, heard, own: () => p.gear.find((g) => g.name === imager.name)! }
}
const look = { aim: true }

// ---- How warm they are ----

const lot = (w: number) => (w >= 0.75 ? 'fresh' : w >= 0.35 && w <= 0.6 ? 'middling' : w >= 0.04 && w <= 0.15 ? 'old' : 'none')
for (const setup of [undefined, { start: joinStart('congress', 812), horde: 'heavy' }] as (Setup | undefined)[])
  test('a third of the walkers of every district glow, a third are lukewarm and a third barely show: ' + (setup?.start ?? 'as it was'), async () => {
    const sim = await createSim(world, ['p'], 'runner', setup),
      s = sim.state,
      by = new Map<string, Record<string, number>>()
    for (const m of s.zombies) {
      if (m.kind !== 'shambler' || m.hp <= 0) continue
      const name = s.sectors.reduce((a, b) => (Math.hypot(a.x - m.x, a.z - m.z) < Math.hypot(b.x - m.x, b.z - m.z) ? a : b)).name,
        n = by.get(name) ?? { fresh: 0, middling: 0, old: 0, none: 0, all: 0 }
      n[lot(warmth(m))]++
      n.all++
      by.set(name, n)
    }
    assert.ok(by.size >= 20)
    const sum = { fresh: 0, middling: 0, old: 0, none: 0, all: 0 } as Record<string, number>
    for (const [name, n] of by) {
      for (const k in n) sum[k] += n[k]
      // Four times the spread of an honest draw.
      const most = 4 * Math.sqrt(2 / 9 / n.all)
      for (const k of ['fresh', 'middling', 'old']) assert.ok(Math.abs(n[k] / n.all - 1 / 3) < most, `${name}: ${n[k]} of ${n.all} ${k}`)
    }
    assert.equal(sum.none, 0)
    for (const k of ['fresh', 'middling', 'old']) assert.ok(Math.abs(sum[k] / sum.all - 1 / 3) < 0.03, k + ' ' + sum[k] / sum.all)
  })

test('runners glow, crawlers are mostly cold, and each of the rare ones is as warm as it should be', () => {
  const of = (kind: Kind) => Array.from({ length: 4000 }, (_, i) => warmth({ id: 'e' + (i + 1), kind }))
  assert.ok(of('runner').every((w) => w >= 0.85 && w <= 1))
  const crawlers = of('crawler').map(lot)
  assert.ok(crawlers.filter((k) => k === 'old').length > 0.65 * 4000 && crawlers.includes('fresh') && !crawlers.includes('none'))
  assert.ok(of('heavy').every((w) => w >= 0.35))
  const [brood, gorger, howler, spire, drowned] = (['brood', 'gorger', 'howler', 'spire', 'drowned'] as Kind[]).map((k) => of(k)[7])
  assert.ok(brood >= 0.9 && gorger >= 0.9 && howler > 0.35 && howler < 0.6 && spire < 0.2 && spire > 0 && drowned === 0)
  // What a Brood has just dropped is as warm as she is.
  assert.ok(warmth({ id: 'e5', kind: 'crawler', mother: 'e4' }) >= 0.75)
  assert.ok(heats.survivor > 0.75 && heats.survivor < heats.fire)
  // On fire the oldest of them is as hot as anything gets.
  assert.equal(warmth({ id: 'e2', kind: 'crawler', burn: 3, hp: 20 }), 1)
})

test('the dead cool to nothing in the time they lie there', () => {
  for (const more of [{}, { burn: 2 }]) {
    let was = 2
    for (let dead = 0; dead <= cooling; dead += 5) {
      const w = warmth({ id: 'e9', kind: 'runner', hp: 0, dead, ...more })
      assert.ok(w < was || (!w && !was), String(dead))
      was = w
    }
    assert.equal(was, 0)
  }
  const half = warmth({ id: 'e9', kind: 'runner', hp: 0, dead: 60 }) / born({ id: 'e9', kind: 'runner' })
  assert.ok(half > 0.4 && half < 0.7, String(half))
})

test('streets and walls hold the heat of the day, are coldest before dawn, and rain evens it out', () => {
  const hours = Array.from({ length: 96 }, (_, i) => i / 4),
    top = (f: (h: number) => number) => hours.reduce((a, b) => (f(b) > f(a) ? b : a))
  const warmest = top((h) => surroundings(h).street),
    coldest = top((h) => -surroundings(h).street)
  assert.ok(warmest >= 16 && warmest <= 19.5 && coldest >= 4 && coldest <= 7.5, `${warmest} ${coldest}`)
  assert.ok(surroundings(21).wall > surroundings(9).wall && surroundings(21).street > surroundings(9).street)
  assert.ok(top((h) => surroundings(h).wall) > warmest)
  assert.ok(surroundings(4).contrast > surroundings(20).contrast + 0.08)
  for (const h of hours) {
    const dry = surroundings(h),
      wet = surroundings(h, 1)
    // The lake is colder than anything ashore, and the city never as warm as a middling body.
    for (const k of ['street', 'wall', 'roof'] as const) assert.ok(dry[k] > dry.lake && dry[k] < 0.35 && wet[k] <= dry[k], k + h)
    assert.ok(wet.contrast < dry.contrast && wet.contrast > 0.65 && dry.contrast <= 1)
    assert.deepEqual(surroundings(h + 48), dry)
  }
})

test('they are as warm after a save, a checkpoint and on a friend’s page', { timeout: 600000 }, async () => {
  const sim = await createSim(world, ['p'])
  sim.sight = 240
  for (let i = 0; i < 60; i++) sim.step({ p: {} })
  const was = new Map(sim.state.zombies.map((m) => [m.id, warmth(m)]))
  for (const text of [sim.save(), fatten(thin(sim.state, () => sim.save()))]) {
    const back = await createSim(world, ['p'])
    back.load(text)
    assert.equal(back.state.zombies.length, was.size)
    for (const m of back.state.zombies) assert.equal(warmth(m), was.get(m.id), m.id)
  }

  const room = await Room.of('Ann', 'Ben'),
    ann = room.at('p1'),
    kinds: Kind[] = ['shambler', 'runner', 'crawler', 'heavy', 'howler', 'spire', 'brood', 'gorger']
  for (let i = 0; i < 48; i++) {
    const a = ann.sim.free(ann.p.x + 30 + (i % 8) * 4, ann.p.z + 30 + Math.floor(i / 8) * 4),
      m = ann.sim.spawn(a, '', kinds[i % 8])
    m.stun = 9
    if (i % 5 === 0) Object.assign(m, { hp: 0, dead: i })
  }
  await room.go(60)
  const theirs = new Map(ann.s.zombies.map((m) => [m.id, m]))
  let seen = 0
  for (const m of room.at('p2').s.zombies) {
    const o = theirs.get(m.id)
    if (!o) continue
    seen++
    assert.equal(born(m), born(o))
    assert.ok(Math.abs(warmth(m) - warmth(o)) < 0.02, m.kind)
  }
  assert.ok(seen >= 40, String(seen))
})

// ---- The one in the hands ----

test('it is no gun: Fire makes no shot, no noise and no wear, and turns the greys round once a press', async () => {
  const { sim, s, p, run, heard, own } = await street()
  const m = sim.spawn({ x: 0, y: 4, z: 140 })
  Object.assign(m, { kind: 'shambler', hp: 90, yaw: Math.PI })
  assert.ok(!sim.looking(p))
  run(1, { fire: true })
  assert.ok(!p.lens?.black, 'not while it is lowered')
  run(0.2, look)
  assert.ok(sim.raised(p) && sim.looking(p) && !p.lens!.black)
  run(1, { ...look, fire: true })
  assert.ok(p.lens!.black)
  run(0.2, look)
  run(1, { ...look, fire: true, assist: true })
  assert.ok(!p.lens!.black)
  assert.ok(!s.shots.length && !p.cooldown && !p.recoil && !heard.some((e) => e.type === 'shot'))
  assert.equal(m.alert, 0)
  assert.equal(own().ammo, 100)
  run(0.1)
  assert.ok(!sim.raised(p))
  // The gun beside it is as it was.
  run(0.1, { slot: 0 })
  run(0.05, { fire: true })
  assert.equal(p.gear[0].ammo, 15)
})

test('from full it lasts two minutes, goes dark, stays in the gear and does not start again', async () => {
  const { sim, p, run, heard, own } = await street()
  run(imager.last / 2 + 0.1, look)
  assert.equal(own().ammo, 50)
  // Down, or in the pocket, it keeps what it has.
  run(20)
  run(0.1, { slot: 0 })
  run(20, look)
  run(0.1, { slot: 1 })
  assert.equal(own().ammo, 50)
  let on = 0
  while (sim.looking(p) || !on) {
    run(1 / 60, look)
    if (++on > 60 * 120) break
  }
  assert.ok(Math.abs(on / 60 - imager.last / 2) < 0.2, String(on / 60))
  assert.equal(own().ammo, 0)
  assert.ok(sim.raised(p) && !sim.looking(p))
  const black = p.lens!.black
  run(0.5, look)
  run(0.5, { ...look, fire: true })
  run(30)
  run(1, look)
  assert.ok(!sim.looking(p) && p.lens!.black === black)
  assert.ok(own() && p.gear.length === 2)
  assert.equal(heard.filter((e) => e.name.startsWith('Note:')).length, 1)
})

test('any working motor vehicle fills it in a minute and a half; a bicycle, a wreck and the street do not', async () => {
  for (const [name, does] of [['Sedan', true], ['E-scooter', true], ['Cybertruck', true], ['Pontoon boat', true], ['Bike', false], ['Pedicab', false], ['Kayak', false]] as [string, boolean][]) {
    const { p, run, car, drive, own } = await street()
    own().ammo = 0
    // Nor does it matter what is in the hands.
    p.slot = 0
    if (name === 'Pontoon boat' || name === 'Kayak') Object.assign(p, { x: -1300, y: 0, z: 1320 })
    drive(car(name))
    run(imager.refill / 2 + 0.1)
    assert.equal(own().ammo, does ? 50 : 0, name)
    if (!does) continue
    run(imager.refill / 2 - 1)
    assert.equal(own().ammo, 95, name)
    run(1)
    assert.equal(own().ammo, 100, name)
  }
  // Half a step gone from a full one comes back too.
  const { p, run, car, drive, own } = await street()
  run(3, look)
  assert.ok(Math.abs(p.lens!.spent - 3) < 0.02)
  drive(car('Sedan'))
  run(5)
  assert.deepEqual([own().ammo, p.lens!.spent], [100, 0])
  const other = await street()
  other.own().ammo = 0
  other.run(20)
  const wreck = other.car('Sedan')
  Object.assign(wreck, { hp: 0, riders: ['p'] })
  other.p.seat = wreck.id
  other.run(20)
  assert.equal(other.own().ammo, 0)
})

test('a charging pad fills it while the pad has power', async () => {
  const { sim, s, p, run, own } = await street()
  own().ammo = 0
  sim.chargers = [{ x: p.x + 2, y: p.y, z: p.z, name: 'Pad', grid: true }]
  run(imager.refill / 2 + 0.1)
  assert.equal(own().ammo, 50)
  s.hours = outageHour + 1
  run(20)
  assert.equal(own().ammo, 50)
  sim.chargers[0].grid = false
  run(5)
  assert.equal(own().ammo, 55)
  p.x += 10
  run(20)
  assert.equal(own().ammo, 55)
})

test('held to the eye beside a pad it goes flat once, says how it charges, and stays dark until it is lowered', async () => {
  const { sim, p, own } = await street()
  sim.chargers = [{ x: p.x + 2, y: p.y, z: p.z, name: 'Pad', grid: true }]
  own().ammo = 5
  let notes: string[] = [],
    clicks = 0,
    lit = 0
  for (let i = 0; i < 60 * 60; i++) {
    for (const e of sim.step({ p: look })) {
      if (e.name.startsWith('Note:')) notes.push(e.name)
      if (e.type === 'reload') clicks++
    }
    if (sim.looking(p)) lit++
  }
  assert.deepEqual(notes, ['Note:The thermal imager is flat. It charges once you lower it'])
  assert.deepEqual([clicks, own().ammo], [1, 0])
  assert.ok(Math.abs(lit / 60 - 6) < 0.1, String(lit))
  notes = []
  for (let i = 0; i < 60 * 9.1; i++) notes.push(...sim.step({ p: {} }).filter((e) => e.name.startsWith('Note:')).map((e) => e.name))
  assert.deepEqual([own().ammo, notes.length], [10, 0])
  sim.step({ p: look })
  assert.ok(sim.looking(p))
})

test('it comes down for a grip, a shove and a fall, and goes up again', async () => {
  const { sim, s, p, run, own } = await street(['q'])
  s.players.q.x = 300
  run(0.5, look)
  const m = sim.spawn({ x: 0, y: 4, z: 99 })
  Object.assign(m, { kind: 'runner', hp: 90, stun: 60 })
  p.held = { by: m.id, at: { x: p.x, y: p.y, z: p.z }, grip: 0, until: s.tick + 30 }
  run(0.2, look)
  assert.ok(p.held && !p.aim && !sim.looking(p))
  run(0.5, look)
  assert.ok(!p.held && sim.looking(p))
  p.hp = 100
  // A shove needs both hands for a moment.
  run(1 / 60, { ...look, shove: true })
  assert.ok(p.brace?.busy && !sim.raised(p))
  run(0.5, look)
  assert.ok(sim.looking(p))
  s.zombies = []
  const left = own().ammo - p.lens!.spent
  p.hp = 0
  run(5, look)
  assert.ok(!sim.raised(p) && own().ammo - p.lens!.spent === left)
})

test('it works from wherever a gun may be aimed: a seat, a harness, a basket, not from behind a wheel', async () => {
  const { sim, p, run, car, drive, own } = await street()
  const v = car('Sedan')
  drive(v)
  run(0.5, look)
  assert.ok(!sim.raised(p))
  // As a passenger it is the battery's own charge that goes, plugged in or not.
  Object.assign(v, { driver: '', riders: ['p'] })
  Object.assign(p, { vehicle: '', seat: v.id })
  run(7, look)
  assert.ok(sim.looking(p))
  assert.equal(own().ammo, 95)

  const city = await createSim(world, ['p']),
    s = city.state,
    q = s.players.p
  Object.assign(s, { zombies: [], infiltration: false })
  const go = (seconds: number, c: Command = {}) => {
    for (let i = 0; i < seconds * 60; i++) city.step({ p: c })
  }
  q.gear = [{ name: 'Pistol', ammo: 16, reserve: 0 }, camera()]
  for (const name of ['Paramotor', 'Hot air balloon', 'Grackle']) {
    const craft = s.vehicles.find((a) => a.name === name)!
    if (q.vehicle) {
      s.vehicles.find((a) => a.id === q.vehicle)!.driver = ''
      q.vehicle = ''
    }
    Object.assign(q, { x: craft.x, y: craft.y, z: craft.z, slot: 1, vehicle: craft.id, aim: false })
    craft.driver = 'p'
    go(2, look)
    assert.equal(city.looking(q), name !== 'Grackle', name)
    if (name === 'Grackle') assert.ok(q.aim, 'that is its own gun sight')
    if (!craft.bag) continue
    q.gear[1].ammo = 0
    q.lens!.spent = 0
    go(10)
    assert.equal(q.gear[1].ammo, 0, 'nothing in a basket to charge it from')
    q.gear[1].ammo = 100
    // Nor at the balloon's own gun.
    craft.kits = { rimgun: true }
    ;(city as unknown as { stockKit: (v: Vehicle, k: string) => void }).stockKit(craft, 'rimgun')
    craft.mode = 'rimgun'
    go(1, look)
    assert.ok(q.aim && !city.raised(q))
    craft.mode = 'arms'
  }
})

test('the aircraft’s camera has bodies up and about as far out as it shows them, on a phone as well', async () => {
  const { sim, s, p, drive, run } = await street(),
    v = (await createSim(field, ['p'])).state.vehicles.find((a) => a.name === 'Grackle')!
  sim.sight = 240
  const at = [200, 290, 600]
  s.zombies = at.map((d, i) => ({ id: 'z' + i, x: 0, y: 4, z: 100 - d, yaw: 0, phase: 0, speed: 0, hp: 60, kind: 'shambler', inside: '', roof: '', alert: 0 }) as never)
  const up = () => (run(0.6), sim.active.map((m) => m.id))
  assert.deepEqual(up(), ['z0'])
  s.vehicles = [Object.assign(v, { x: 0, y: 4, z: 100 })]
  drive(v)
  assert.deepEqual(up(), ['z0'])
  Object.assign(v.air!, { kits: { thermal: true }, thermal: true })
  assert.deepEqual(up(), ['z0', 'z1'])
  // On foot beside it nobody sees through it.
  p.vehicle = v.driver = ''
  assert.deepEqual(up(), ['z0'])
})

test('no cache, box of rounds or last search takes it for a gun, and it never is the last thing left', async () => {
  const { sim, s, p, run, heard, own } = await street()
  own().ammo = 5
  p.gear[0].reserve = weapons.Pistol.mag * 8
  s.caches = [{ id: 'c', x: p.x, y: p.y, z: p.z, inside: '', ready: 0 }]
  assert.ok(!sim.prompt('p')?.includes('Restock'))
  assert.equal(pocket(p), undefined)
  s.caches = []
  // A full battery is no ammunition.
  own().ammo = 100
  Object.assign(p.gear[0], { ammo: 2, reserve: 0 })
  assert.ok(low(p))
  p.gear[0].ammo = 0
  assert.ok(destitute(p))
  // Looking about is not searching.
  run(search.time + 2, look)
  assert.equal(p.gear[0].ammo, 0)
  run(search.time + 0.2)
  assert.deepEqual([p.gear[0].ammo, p.slot], [weapons.Pistol.mag, 0])
  assert.ok(heard.some((e) => e.name === 'Found:Pistol') && own().ammo > 0)

  // The last bottle goes and the hands go on to a weapon; the very last stays, empty, to be searched for.
  p.gear = [{ name: 'Molotov', ammo: 1, reserve: 0 }, camera(), { name: 'Crowbar', ammo: 9, reserve: 0 }]
  p.slot = 0
  run(1, { fire: true, pitch: 0.4 })
  assert.deepEqual(p.gear.map((g) => g.name), [imager.name, 'Crowbar'])
  assert.equal(p.gear[p.slot].name, 'Crowbar')
  p.gear = [camera(), { name: 'Molotov', ammo: 1, reserve: 0 }]
  p.slot = 1
  run(1, { fire: true, pitch: 0.4 })
  assert.deepEqual([p.gear.map((g) => g.name), p.slot], [[imager.name, 'Molotov'], 1])
  p.slot = 0
  p.hurt = 0
  run(search.time + 0.2)
  assert.equal(p.gear[p.slot].name, 'Molotov')
  assert.ok(p.gear[p.slot].ammo > 0)
})

test('getting into a seat with a club in hand brings out a gun before the camera', async () => {
  const { p, run, car } = await street()
  p.gear = [{ name: 'Baseball bat', ammo: 60, reserve: 0 }, camera(), { name: 'Pistol', ammo: 9, reserve: 0 }]
  p.slot = 0
  const v = car('Sedan')
  assert.ok(seats(v) > 0)
  Object.assign(v, { riders: ['p'] })
  p.seat = v.id
  run(0.1)
  assert.equal(p.gear[p.slot].name, 'Pistol')
  // With nothing else to hold it is better than nothing.
  p.gear.pop()
  p.slot = 0
  run(0.1)
  assert.equal(p.gear[p.slot].name, imager.name)
})

test('how it is used is said once, to whoever has one in their hands', async () => {
  const { p, run } = await street(),
    teacher = new Teacher(),
    learnt: string[] = [],
    pass = (seconds: number, c: Command = {}) => {
      for (let i = 0; i < seconds * 60; i++) {
        run(1 / 60, c)
        teacher.step(p, [], 1 / 60)
      }
    }
  teacher.learnt = (id) => learnt.push(id)
  teacher.begin(false, ['quiet', 'horn', 'turn'])
  p.slot = 0
  pass(3)
  assert.equal(teacher.showing, undefined)
  p.slot = 1
  pass(3, look)
  assert.equal(teacher.showing, 'imager')
  for (const text of Object.values(teacher.words!)) assert.ok(!/[!—]/.test(text) && text.length < 80)
  pass(1, { ...look, fire: true })
  assert.deepEqual([teacher.showing, learnt], [undefined, ['imager']])
})

test('a second one found is a full battery', async () => {
  const { sim, s, p, run, own } = await street()
  own().ammo = 15
  s.pickups = [{ id: 'x', name: imager.name, x: p.x, y: p.y, z: p.z, inside: '' }]
  assert.equal(sim.prompt('p'), 'Take ' + imager.name)
  run(1 / 60, { use: true })
  assert.deepEqual([own().ammo, p.gear.length, s.pickups.length], [100, 2, 0])
})

// ---- Where they lie ----

const places = config.imagers as unknown as [string, number, number, string, string?][]
const found = (sim: Simulation) => sim.state.pickups.filter((a) => a.name === imager.name)
/** Whether one can walk from there to where a street runs, or from a door's side of a room. */
function reached(sim: Simulation, a: { x: number; z: number }) {
  const seen = new Set<string>(),
    queue: [number, number][] = [[Math.round(a.x), Math.round(a.z)]]
  let far = 0
  while (queue.length && far < 90) {
    const [x, z] = queue.shift()!,
      id = x + ',' + z
    if (seen.has(id)) continue
    seen.add(id)
    far = Math.max(far, Math.hypot(x - a.x, z - a.z))
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (!sim.blocked(x + i, z + j, 0.35) && !sim.wet(x + i, z + j) && Math.abs(sim.ground(x + i, z + j) - sim.ground(x, z)) < 0.9) queue.push([x + i, z + j])
  }
  return far >= 90
}

test('one lies outside the first fire station and one inside the second, in every run', { timeout: 600000 }, async () => {
  for (const setup of [undefined, { start: 'longcenter', horde: 'light' }, { start: joinStart('congress', 5), horde: 'heavy' }, { start: joinStart('capitol', 77), horde: 'heavy' }] as (Setup | undefined)[]) {
    const sim = await createSim(world, ['p'], 'runner', setup),
      s = sim.state,
      p = s.players.p
    assert.deepEqual(found(sim).map((a) => a.id), places.map((a) => a[0]))
    const [out, inside] = found(sim)
    assert.deepEqual([out.x, out.z, out.inside], [34, 985, ''])
    assert.ok(within(out.x, out.z, sim.boundary) && !sim.blocked(out.x, out.z, 0.6) && !sim.wet(out.x, out.z) && Math.abs(out.y - sim.ground(out.x, out.z)) < 0.01)
    const room = sim.access.find((a) => a.id === inside.inside)!
    assert.ok(room && Math.abs(inside.x - room.x) > 3 && Math.abs(inside.x - room.x) < room.w / 2 - 0.5 && Math.abs(inside.z - room.z) < room.d / 2 - 3)
    assert.equal(inside.y, lobbyY(room, inside.z))
    if (setup) continue
    assert.ok(reached(sim, out))
    // In by the street door and over to it, and a word at each.
    s.zombies = []
    s.infiltration = false
    Object.assign(p, room.door, { inside: '', roof: '', vy: 0 })
    assert.ok(sim.prompt('p')?.startsWith('Enter'), sim.prompt('p'))
    sim.step({ p: { use: true } })
    assert.equal(p.inside, room.id)
    for (let i = 0; i < 600 && Math.hypot(p.x - inside.x, p.z - inside.z) > 1; i++) sim.step({ p: { forward: 1, yaw: Math.atan2(inside.x - p.x, p.z - inside.z) } })
    for (const a of [inside, out]) {
      if (a === out) Object.assign(p, { x: a.x + 1, y: a.y, z: a.z, inside: '' })
      assert.equal(sim.prompt('p'), 'Take ' + imager.name)
      sim.step({ p: { use: true } })
    }
    assert.deepEqual([p.gear.filter((g) => g.name === imager.name).length, found(sim).length], [1, 0])
  }
})

test('an older save gains them once, and one that was taken does not come back', { timeout: 600000 }, async () => {
  const sim = await createSim(world, ['p'])
  const old = JSON.parse(sim.save())
  delete old.imagerRevision
  old.state.pickups = old.state.pickups.filter((a: { name: string }) => a.name !== imager.name)
  // Its Grackle's camera still lies where it was put then.
  const kit = old.state.pickups.find((a: { name: string }) => a.name === kitName.thermal)
  Object.assign(kit, { x: 549, z: -244 })
  sim.load(JSON.stringify(old))
  assert.equal(found(sim).length, 2)
  const lies = sim.state.pickups.filter((a) => a.name === kitName.thermal)
  assert.deepEqual(lies.map((a) => [a.x, a.z]), [[549, -244]])
  sim.load(sim.save())
  assert.equal(found(sim).length, 2)
  sim.state.pickups.splice(sim.state.pickups.indexOf(found(sim)[0]), 1)
  sim.load(sim.save())
  assert.deepEqual(found(sim).map((a) => a.id), ['find:imager-mlk'])
})

test('nothing else in a run is any different for them', { timeout: 600000 }, async (t) => {
  const runs = [],
    way = Simulation.prototype as unknown as { placeImagers(): void },
    { placeImagers } = way
  t.after(() => (way.placeImagers = placeImagers))
  for (const laid of [true, false]) {
    // Not taken away afterwards, but never put down: that is what could upset the dice.
    if (!laid) way.placeImagers = () => {}
    const sim = await createSim(world, ['p'], 'runner', { start: joinStart('congress', 41), horde: 'heavy' }),
      s = sim.state
    assert.equal(found(sim).length, laid ? 2 : 0)
    for (let i = 0; i < 900; i++) sim.step({ p: { forward: 1, yaw: i * 0.004, fire: i % 40 === 0 } })
    runs.push(JSON.stringify({ ...s, pickups: s.pickups.filter((a) => a.name !== imager.name) }))
  }
  assert.ok(runs[0] === runs[1])
})

test('the Grackle’s camera waits before the hospital, in the open and below its helipads', async () => {
  const sim = await createSim(world, ['p'])
  const [x, z] = kits.thermal.site,
    a = sim.state.pickups.find((b) => b.name === kitName.thermal)!
  assert.deepEqual([a.x, a.z], [x, z])
  assert.ok(Math.hypot(x - 576, z + 109) < 20 && !sim.blocked(x, z, 1.5) && reached(sim, a))
})

// ---- Friends ----

test('on both pages of a shared run it runs down and fills in step, and a pistol’s rounds are still put right', { timeout: 600000 }, async (t) => {
  const room = await Room.of('Ann', 'Ben'),
    ann = room.at('p1'),
    ben = () => room.at('p2').p
  t.mock.method(performance, 'now', () => (room.now * 1000) / 60)
  for (const page of [ann, room.at('p2')]) page.s.players.p2.gear = [{ name: 'Pistol', ammo: 9, reserve: 30 }, camera()]
  await room.go(20, { p2: { slot: 1 } })
  let apart = 0
  for (let i = 0; i < 60 * 40; i++) {
    await room.go(1, { p2: { aim: true, fire: i === 100 } })
    if (ben().gear[1].ammo !== ann.s.players.p2.gear[1].ammo) apart++
  }
  assert.ok(Math.abs(ben().gear[1].ammo - 65) <= 5 && apart < 60 * 40 * 0.1, `${ben().gear[1].ammo} ${apart}`)
  assert.ok(ben().lens!.black && ann.s.players.p2.lens!.black && ann.sim.looking(ann.s.players.p2))
  assert.ok(!ann.p.lens && !ann.sim.looking(ann.p), 'and the other’s own view is left alone')
  // The owner knows better about the pistol, and about how far the battery is.
  ann.s.players.p2.gear[0].ammo = 4
  ben().lens!.spent = 0
  await room.go(150, { p2: { aim: true } })
  assert.equal(ben().gear[0].ammo, 4)
  assert.ok(Math.abs(ben().lens!.spent - ann.s.players.p2.lens!.spent) < 0.5)
  const at = ben().gear[1].ammo,
    v = ann.s.vehicles.find((a) => a.name === 'Sedan' && !a.driver)!
  Object.assign(ann.s.players.p2, { x: v.x, y: v.y, z: v.z, vehicle: v.id, aim: false })
  v.driver = 'p2'
  await room.go(60 * 12)
  assert.equal(ben().vehicle, v.id)
  assert.ok(ben().gear[1].ammo >= at + 10)
  assert.equal(ben().gear[1].ammo, ann.s.players.p2.gear[1].ammo)
})

test('a friend at the controls in somebody else’s run is sent bodies as far out as their thermal camera shows them', { timeout: 600000 }, async () => {
  const room = await Room.of('Ann', 'Ben'),
    ann = room.at('p1'),
    v = ann.s.vehicles.find((a) => a.name === 'Grackle')!,
    q = ann.s.players.p2
  ann.s.infiltration = false
  Object.assign(v, { x: 0, z: 300, y: 120, driver: 'p2' })
  Object.assign(v.air!, { landed: false, battery: 1, kits: { thermal: true }, thermal: false })
  Object.assign(q, { vehicle: v.id, x: 0, z: 300, y: 120 })
  await room.go(60)
  assert.equal(room.at('p2').p.vehicle, v.id)
  // They came after the whole city was sent, so only a snapshot can bring them.
  const near = ann.sim.spawn(ann.sim.free(0, 480), '', 'runner'),
    far = ann.sim.spawn(ann.sim.free(0, 550), '', 'runner'),
    has = (m: { id: string }) => room.at('p2').s.zombies.some((a) => a.id === m.id)
  for (const m of [near, far]) m.stun = 600
  assert.ok(Math.hypot(far.x - v.x, far.z - v.z) > 230)
  await room.go(60)
  assert.deepEqual([has(near), has(far)], [true, false])
  for (const page of [ann, room.at('p2')]) page.s.vehicles.find((a) => a.id === v.id)!.air!.thermal = true
  await room.go(60)
  assert.deepEqual([has(near), has(far)], [true, true])
})
