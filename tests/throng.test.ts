// What the infected round a player are heard to do, and who is chosen to be heard.
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { aside, behind, dulled, softer } from '../src/bearings'
import { gaitOf } from '../src/gaits'
import { distracted, hunting, noticed, reachOf } from '../src/hunting'
import { dull, dullness } from '../src/instinct'
import { createSim, type Kind, type Player, type Zombie } from '../src/sim'
import { lot, reaches, Throng, tread, type Around, type Call } from '../src/throng'
import { gust } from '../src/ambience'
import { Rain, thunder, transformer, weather } from '../src/weatherSound'
import { moods } from '../src/skyMood'
import bank from '../src/data/sfx.json'
import type { World } from '../src/world'
import type { Portal } from '@allthespaces/portal'
import { Together } from '../src/ats/together'

const field: World = {
  buildings: [{ id: 'shed', h: 5, p: [[220, -10], [240, -10], [240, 10], [220, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const even = () => {
  let n = 0
  return () => (n = (n * 7 + 3) % 11) / 11
}
/**
 * A player at 0, 200 looking up the street (toward smaller z), and whoever is
 * out there. A walker has its wits about it; a third of those in the game are
 * 'dull' and let a player come nearer (src/instinct.ts).
 */
async function street(...who: [kind: Kind | 'dull', x: number, z: number][]) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 200, yaw: 0, pitch: 0, hp: 100 })
  for (const [kind, x, z] of who) {
    const as = kind === 'dull' ? 'shambler' : kind
    while (dull({ id: 'e' + s.serial, kind: as }) !== (kind === 'dull')) s.serial++
    sim.spawn({ x, y: 4, z: 200 + z }, '', as)
  }
  // One step, so that it knows who is about; then each back to their place.
  const settle = () => {
    const was = s.zombies.map((m) => ({ x: m.x, z: m.z }))
    sim.step({})
    s.zombies.forEach((m, i) => Object.assign(m, was[i], { alert: 0 }))
  }
  settle()
  const throng = new Throng(even())
  let t = 0
  /** Listens for this long while each of them moves as `move` says, and returns what was heard with its time. */
  const listen = (seconds: number, move: (m: Zombie, dt: number) => void = () => {}, around: Partial<Around> = {}) => {
    const heard: (Call & { t: number })[] = []
    for (let i = 0; i < seconds * 10; i++) {
      t += 0.1
      for (const m of s.zombies) move(m, 0.1)
      for (const c of throng.look(sim, p, t, { fight: false, song: 0, wet: 0, ...around })) heard.push({ ...c, t })
    }
    return heard
  }
  return { sim, s, p, throng, settle, listen, say: <C extends Call>(what: Call['what'], from: C[]) => from.filter((c) => c.what === what) }
}
const toward = (p: Player, speed: number, stop = 1.6) => (m: Zombie, dt: number) => {
  const d = Math.hypot(p.x - m.x, p.z - m.z)
  if (d <= stop) return
  m.x += ((p.x - m.x) / d) * speed * dt
  m.z += ((p.z - m.z) / d) * speed * dt
}

test('who is hunting is what the simulation says it is', async () => {
  const near = { shambler: 1, dull: dullness }
  for (const [kind, off, speed, meal] of [
    ['shambler', 29, 0, 0], ['shambler', 33, 0, 0], ['shambler', 46, 6, 0], ['shambler', 50, 6, 0], ['shambler', 14, 0, 9], ['shambler', 17, 0, 9],
    ['dull', 11.5, 0, 0], ['dull', 14, 0, 0], ['dull', 29, 0, 0], ['dull', 18, 6, 0], ['dull', 21, 6, 0],
  ] as const) {
    const { sim, s, p } = await street([kind, 0, off])
    const m = s.zombies[0]
    m.tx = m.x + 60
    m.tz = m.z
    if (meal) m.meal = 'someone'
    const said = hunting(m, Object.assign(p, { speed }), reachOf(p, s))
    // Hunting, it comes for them; calm, it goes its own way.
    const from = m.z - p.z
    // Longer than it stands and takes them in first.
    for (let i = 0; i < 150; i++) sim.step({ one: speed ? { forward: 1, sprint: true } : {} })
    assert.equal(said, off < near[kind] * (meal ? noticed.walking / 2 : speed ? noticed.running : noticed.walking))
    if (speed || meal) continue
    assert.equal(!!m.roused, said, `${kind} at ${off} m`)
    assert.equal(m.z - p.z < from - 0.5, said, `${kind} at ${off} m: went from ${from} to ${m.z - p.z}`)
  }
  const { s, p } = await street(['shambler', 0, 100])
  const m = s.zombies[0]
  assert.equal(hunting(m, p, reachOf(p, s)), false)
  assert.equal(hunting({ ...m, alert: 5 }, p, reachOf(p, s)), true)
  assert.equal(hunting({ ...m, alert: 5, hp: 0 }, p, reachOf(p, s)), false)
  assert.equal(hunting({ ...m, alert: 5, inside: 'shed' }, p, reachOf(p, s)), false)
  assert.ok(reachOf(p, { ...s, crew: 4 }) > reachOf(p, s))
  // A dull one that has been roused is as keen as the rest.
  const slow = (await street(['dull', 0, 25])).s.zombies[0]
  assert.equal(hunting(slow, p, reachOf(p, s)), false)
  assert.equal(hunting({ ...slow, roused: true }, p, reachOf(p, s)), true)
  assert.equal(hunting({ ...slow, trek: { x: 0, z: 0 } }, p, reachOf(p, s)), false, 'a herd passing by is after nobody')
  assert.equal(hunting(slow, { ...p, vehicle: 'v' }, noticed.driving), true, 'a motor wakes them all')
})

test('while a very first run lets them all stand, none of them is heard to hunt', async () => {
  for (const [truce, off] of [[0, 25], [1200, 25], [1200, 7], [1200, 3]] as const) {
    const { sim, s, p, listen, say } = await street(['shambler', 0, off])
    const m = s.zombies[0]
    // As the run begins: it has seen nobody yet.
    for (const seen of ['roused', 'act', 'left'] as const) delete m[seen]
    if (truce) s.truce = s.tick + truce
    const said = hunting(m, p, reachOf(p, s), s)
    assert.equal(said, !truce || off < 3.5)
    for (let i = 0; i < 150; i++) sim.step({ one: {} })
    assert.equal(!!m.roused, said, `${truce} ${off}`)
    if (!said) assert.deepEqual(say('notice', listen(5)), [])
  }
})

test('one that goes to a bang has not seen you, and cries out only when it turns to you', async () => {
  const { s, listen, say } = await street(['shambler', 0, 40])
  const m = s.zombies[0]
  listen(2)
  // As the owner of the run knows it, and as a friend's page does, by the lure alone.
  for (const told of [true, false]) {
    m.alert = 20
    if (told) m.drawn = 2
    else s.lures = [{ id: 'bomb', kind: 'bomb', x: m.x, y: m.y, z: m.z - 10, left: 3, radius: 35, source: { x: 0, y: 4, z: 200 } }]
    assert.equal(distracted(m, 12, s.lures), true)
    assert.equal(distracted(m, 2, s.lures), false, 'but not from someone it can touch')
    assert.equal(say('notice', listen(3)).length, 0)
    delete m.drawn
    s.lures = []
    assert.equal(say('notice', listen(1)).length, 1)
    // Calm again, and the city quiet, for the second time round.
    m.alert = 0
    listen(20)
  }
})

test('a step is as long as the one that is drawn, and a dead leg is dragged', () => {
  const one = (test: (walk: number) => boolean) => {
    for (let i = 0; ; i++) if (test(gaitOf({ id: 'e' + i, kind: 'shambler' }, lot('e' + i) % 3))) return { id: 'e' + i, kind: 'shambler' as Kind }
  }
  const even = one((w) => w === 0), limp = one((w) => w === 3)
  assert.deepEqual(tread(even).drags, [false, false])
  assert.deepEqual(tread(limp).drags, [false, true])
  assert.ok(Math.abs(tread(even).step - 0.62) < 0.06, `${tread(even).step}`)
  assert.ok(tread({ ...even, kind: 'runner' }).step > 1.8 * tread(even).step)
  // One that breaks into a run is heard to run.
  assert.ok(tread({ ...even, act: 'burst' }).step > 1.8 * tread(even).step)
})

test('what is behind is duller and quieter, a wall duller still', () => {
  const p = { x: 0, z: 0, yaw: 0 }
  assert.equal(behind(p, { x: 0, z: -10 }), 0)
  assert.equal(behind(p, { x: 10, z: 0 }), 0)
  assert.ok(Math.abs(behind(p, { x: 0, z: 10 }) - 1) < 1e-9)
  assert.equal(behind(p, { x: 0, z: 0.5 }), 0)
  assert.equal(Math.round(aside(p, { x: 0, z: 10 })), 180)
  assert.equal(Math.round(aside({ ...p, yaw: Math.PI / 2 }, { x: 10, z: 0 })), 0)
  assert.equal(dulled(19000, 0), 19000)
  assert.ok(Math.abs(dulled(19000, 1) - 5000) < 1e-6)
  assert.equal(dulled(650, 1), 650)
  assert.ok(softer(1) < 0.85 && softer(1) > 0.8 && softer(0) === 1)
})

test('nobody arrives at a player’s back unheard', async () => {
  for (const [kind, speed] of [['shambler', 1.6], ['runner', 5.4], ['crawler', 1.1], ['heavy', 1.3]] as [Kind, number][]) {
    const { p, listen, say, s } = await street([kind, 0, 28])
    const m = s.zombies[0]
    const heard = listen(28 / speed + 2, toward(p, speed))
    const there = 26 / speed
    const steps = say('step', heard)
    assert.ok(steps.length > 8, `${kind}: ${steps.length} steps`)
    assert.ok(steps[0].t < there - 2, `${kind}: first heard ${there - steps[0].t} s before`)
    // As many steps as it takes to walk that far, and no more than it takes.
    const step = tread(m).step
    assert.ok(steps.length <= (kind === 'runner' ? reaches.runner : reaches.step) / step + 1)
    assert.equal(say('breath', heard).length > 0, true, `${kind} breathes at your back`)
    assert.ok(say('growl', heard).length > 0)
  }
})

test('a few are followed at a time: those behind first, and in a fight only them', async () => {
  const ring = Array.from({ length: 16 }, (_, i) => ['shambler', Math.sin((i * Math.PI) / 8) * 9, -Math.cos((i * Math.PI) / 8) * 9] as [Kind, number, number])
  const { p, listen, say } = await street(...ring)
  const calm = listen(3, toward(p, 0.8))
  assert.ok(new Set(say('step', calm).map((c) => c.id)).size <= 6)
  for (const c of say('step', calm)) assert.ok(aside(p, c.at) > 60, 'the ones you cannot see are heard first')
  const fight = listen(3, toward(p, 0.8), { fight: true })
  assert.ok(new Set(say('step', fight).map((c) => c.id)).size <= 3)
  for (const c of say('step', fight)) assert.ok(aside(p, c.at) > 60)
  // One voice at a time, and not the same one twice running.
  const growls = say('growl', [...calm, ...fight])
  assert.ok(growls.length >= 5)
  growls.slice(1).forEach((c, i) => {
    assert.ok(c.t - growls[i].t > 0.45)
    assert.notEqual(c.id, growls[i].id)
  })
})

test('those standing still or far off are not heard walking', async () => {
  const { p, listen, say } = await street(['shambler', 0, 9], ['shambler', 0, 40])
  assert.equal(say('step', listen(4)).length, 0)
  const far = listen(3, (m, dt) => m.z > 230 && toward(p, 1)(m, dt))
  assert.equal(say('step', far).length, 0)
})

test('the moment one of them sees you is heard once, and others answer it', async () => {
  const { p, s, listen, say } = await street(['shambler', 0, 33], ['shambler', 40, 40], ['runner', -45, 38], ['shambler', 30, -60])
  assert.equal(listen(3).filter((c) => c.what === 'notice' || c.what === 'answer').length, 0)
  const m = s.zombies[0]
  const heard = listen(6, (z, dt) => z === m && toward(p, 1.6, 20)(z, dt))
  const notices = say('notice', heard)
  assert.deepEqual(notices.map((c) => c.id), [m.id])
  assert.ok(Math.hypot(m.x - p.x, m.z - p.z) < 31)
  const answers = say('answer', heard)
  assert.ok(answers.length >= 1 && answers.length <= 3, `${answers.length} answers`)
  for (const a of answers) {
    assert.notEqual(a.id, m.id)
    assert.ok(a.after >= 0.75, 'they answer after the call, not with it')
    assert.ok(s.zombies.some((z) => z.id === a.id), 'from someone who is there')
  }
  // It loses them for a second and sees them again: no second cry.
  m.z = 200 + 32
  listen(1)
  m.z = 200 + 28
  assert.equal(say('notice', listen(2)).length, 0)
  // One already after you when you come within earshot has nothing to announce.
  const other = await street(['shambler', 0, 80])
  other.s.zombies[0].alert = 60
  assert.equal(other.say('notice', other.listen(40, toward(other.p, 2))).length, 0)
})

test('from a high roof nobody is heard at your back', async () => {
  const { p, listen, say } = await street(['shambler', 0, 3], ['shambler', 2, 12])
  p.y = 40
  const heard = listen(8, (m) => (m.x += m.x > 1 ? 0.12 : -0.12))
  for (const what of ['step', 'breath', 'notice'] as const) assert.equal(say(what, heard).length, 0, what)
})

test('over a motor of their own a player hears no steps, on a bicycle they do', async () => {
  const chase = ['runner', 0, 20] as [Kind, number, number]
  for (const motor of [true, false]) {
    const { p, listen, say } = await street(chase)
    p.vehicle = 'ride'
    const heard = listen(3, toward(p, 5), { motor })
    assert.equal(say('step', heard).length > 0, !motor)
    assert.equal(say('breath', heard).length, 0)
  }
})

test('a friend whose page only follows the run hears them come as well', async () => {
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
    const mine = new Together(portal('owner'), () => 'runner'),
      theirs = new Together(portal('guest'), () => 'runner'),
      sim = await createSim(field, ['owner', 'guest'], 'runner'),
      copy = await createSim(field, ['owner', 'guest'], 'runner')
    for (const one of [sim, copy]) {
      Object.assign(one.state, { zombies: [], infiltration: false })
    }
    for (const x of [-3, 0, 4]) Object.assign(sim.spawn({ x, y: 4, z: 236 + Math.abs(x) }, '', 'shambler'), { trek: { x, z: 190 } })
    sim.spawn({ x: 60, y: 4, z: 240 }, '', 'shambler')
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    const throng = new Throng(even()),
      heard: (Call & { t: number })[] = []
    for (let i = 0; i < 60 * 40; i++) {
      // Once they have met, the owner is up the street and the guest alone.
      if (i === 30)
        for (const one of [sim, copy]) {
          Object.assign(one.state.players.owner, { x: 0, y: 4, z: 60, yaw: 0 })
          Object.assign(one.state.players.guest, { x: 0, y: 4, z: 200, yaw: 0 })
        }
      copy.step(theirs.commands(copy, 'guest', { yaw: 0 }))
      theirs.frame(copy, 'guest', [], 1 / 60)
      sim.step(mine.commands(sim, 'owner', {}))
      mine.frame(sim, 'owner', [], 1 / 60)
      if (i % 6 === 0) for (const c of throng.look(copy, copy.state.players.guest, i / 60, { fight: false, song: 0, wet: 0 })) heard.push({ ...c, t: i / 60 })
    }
    const say = (what: Call['what']) => heard.filter((c) => c.what === what)
    assert.equal(copy.puppet, true)
    assert.ok(say('notice').length >= 1 && say('notice').length <= 3, `${say('notice').length} cries`)
    assert.ok(say('step').length > 15, `${say('step').length} steps`)
    assert.ok(say('growl').length > 0)
  } finally {
    delete page.document
  }
})

test('a new run starts with nobody known, though they go by the same names', async () => {
  const first = await street(['shambler', 0, 45])
  first.listen(3)
  const second = await street(['shambler', 0, 20])
  assert.equal(second.s.zombies[0].id, first.s.zombies[0].id)
  const calls: Call[] = []
  for (let i = 0; i < 20; i++) calls.push(...first.throng.look(second.sim, second.p, 3 + i / 10, { fight: false, song: 0, wet: 0 }))
  assert.equal(calls.filter((c) => c.what === 'notice').length, 0)
})

test('moans come from bodies 40 to 130 m off, and the street rests after a fight', async () => {
  const { p, s, listen, say } = await street(['shambler', 50, 40], ['shambler', -90, 30], ['shambler', 20, -110], ['shambler', 0, 190])
  const calm = listen(120)
  const moans = say('moan', calm)
  assert.ok(moans.length >= 4 && moans.length <= 24, `${moans.length} in two minutes`)
  for (const c of moans) {
    const d = Math.hypot(c.at.x - p.x, c.at.z - p.z)
    assert.ok(d > 40 && d < 130)
    assert.ok(c.far)
    assert.notEqual(c.id, s.zombies[3].id)
  }
  assert.equal(calm.length, moans.length, 'and nothing else is made up')
  assert.equal(say('moan', listen(5, undefined, { fight: true })).length, 0)
  const quiet = listen(10.5)
  assert.equal(quiet.length, 0, 'ten seconds of nothing')
  assert.ok(say('moan', listen(6)).length > 0, 'then one voice')
  // Dead players hear nothing.
  p.hp = 0
  assert.equal(listen(30).length, 0)
})

test('a shop with people of theirs in it is heard from 35 m, and beaten on once woken', async () => {
  const { sim, s, p, throng, settle, listen, say } = await street()
  const room = sim.access.find((a) => a.id === 'shed')
  assert.ok(room?.door, 'the shed has a door')
  for (let i = 0; i < 3; i++) sim.spawn({ x: room.x + i, y: room.y, z: room.z }, room.id, 'shambler')
  settle()
  Object.assign(p, { x: room.door.x, z: room.door.z + 60 })
  assert.equal(listen(40).length, 0)
  p.z = room.door.z + 30
  const near = say('shop', listen(60))
  assert.ok(near.length >= 2 && near.length <= 6, `${near.length} in a minute`)
  for (const c of near) assert.equal(c.at, room.door)
  for (const m of s.zombies) m.alert = 30
  const woken = listen(5)
  assert.ok(say('pound', woken).length >= 8)
  assert.equal(say('shop', woken).length, 0)
  // The door comes down once, however many come through it.
  const [a, b, c] = s.zombies
  assert.equal(throng.burst(a.id, room.door, 100), true)
  assert.equal(throng.burst(b.id, room.door, 100.6), false)
  assert.equal(throng.burst(c.id, room.door, 103), false)
  assert.equal(throng.burst('friend', { x: 400, y: 4, z: 0 }, 103), true)
})

test('no growl is the one just heard, whoever makes it', async () => {
  const crowd = Array.from({ length: 14 }, (_, i) => ['shambler', Math.sin(i * 0.45) * (6 + (i % 5)), Math.cos(i * 0.45) * (6 + (i % 5))] as [Kind, number, number])
  const { listen, say } = await street(...crowd)
  const takes = say('growl', listen(90, undefined, { fight: true })).map((c) => c.layers[0][4]!.take!)
  assert.ok(takes.length > 60, takes.length + ' growls')
  for (const [i, take] of takes.entries()) assert.ok(!takes.slice(Math.max(0, i - 4), i).includes(take), `${take} again at ${i}`)
  assert.equal(new Set(takes).size, 12)
})

test('a dragged foot and a runner\u2019s heels are never the recording of the step before', async () => {
  const { p, listen, say } = await street(['crawler', 0, 12], ['crawler', 2, 13], ['runner', -2, 20]),
    steps = say('step', listen(12, toward(p, 1.2, 3)))
  for (const [of, least] of [[/^(debris|step-gravel)$/, 6], [/^hit-blunt$/, 3]] as const) {
    const made = steps.flatMap((c) => c.layers).filter(([key]) => of.test(key)).map(([key, , , , how]) => key + how!.take + (how!.from! > 0.25 ? 'b' : ''))
    assert.ok(made.length > 8, `${made.length} of ${of}`)
    assert.ok(new Set(made).size >= least, [...new Set(made)].join())
    made.slice(1).forEach((take, i) => assert.notEqual(take, made[i]))
  }
})

test('those left outside are heard at the door you came in by, for as long as they are after you', async () => {
  const { sim, s, p, settle, listen, say } = await street(['shambler', 0, 0], ['shambler', 0, 0], ['shambler', 0, 0])
  const room = sim.access.find((a) => a.id === 'shed')!
  s.zombies.forEach((m, i) => Object.assign(m, { x: room.door.x + i, z: room.door.z + 2 + 3 * i, y: room.door.y }))
  Object.assign(p, { x: room.x, y: room.y, z: room.z, inside: room.id })
  settle()
  assert.equal(listen(20).length, 0, 'they know of nobody')
  for (const m of s.zombies) m.alert = 30
  const heard = listen(30),
    door = say('door', heard)
  assert.equal(door.length, heard.length)
  assert.ok(door.length >= 8 && door.length <= 24, `${door.length} in half a minute`)
  assert.ok(new Set(door.map((c) => c.layers[0][0])).size === 3)
  // From the inside of it, and dull.
  for (const c of door) assert.ok(Math.abs(c.at.z - (room.z + room.d / 2)) < 1 && c.hz <= 600)
  for (const m of s.zombies) m.z += 30
  assert.equal(listen(20).length, 0, 'gone')
})

test('a howl is answered', async () => {
  const { throng, listen, say } = await street(['shambler', 50, 40], ['shambler', -60, 60], ['shambler', 10, -70], ['shambler', 60, -50])
  throng.rouse(0.1)
  assert.ok(say('answer', listen(3)).length >= 3)
})

test('every call uses recordings the game has', async () => {
  const { p, listen, throng } = await street(['shambler', 0, 33], ['heavy', 5, 34], ['runner', -5, 40], ['crawler', 9, 33], ['shambler', 60, 60])
  throng.rouse(2)
  const heard = listen(40, toward(p, 1.4), { wet: 1 })
  assert.ok(heard.length > 60)
  const keys = new Set(heard.flatMap((c) => c.layers.map((l) => l[0])))
  for (const far of [thunder, transformer]) for (const [key] of far(even())) keys.add(key)
  for (const key of keys) assert.ok(key in bank, key)
  for (const c of heard) for (const [key, gain, rate] of c.layers) assert.ok(gain > 0 && gain < 1.7 && rate > 0.25 && rate < 2, key)
  assert.equal(lot('z1'), lot('z1'))
})

test('rain is only there while it rains, and its loop has no seam', () => {
  for (const [name, air] of Object.entries(moods)) assert.equal(weather(air, 10).rain > 0, name === 'storm', name)
  const storm = weather(moods.storm, 10),
    clear = weather(moods.clear, 10),
    fog = weather(moods.fog, 10),
    room = weather(moods.storm, 10, 'walls')
  assert.ok(storm.wind > clear.wind && fog.wind < clear.wind)
  assert.ok(room.cut < storm.cut)
  for (let t = 0; t < 4000; t += 7) assert.ok(gust(t).force >= 0 && gust(t).force <= 1)

  const rain = new Rain(24000, false)
  let steps = 1
  while (!rain.step()) steps++
  assert.ok(steps > 50, 'made a little at a time')
  const [d] = rain.channels,
    n = d.length
  assert.equal(n, 24000 * 5)
  let sum = 0,
    jump = 0
  for (let i = 0; i < n; i++) {
    sum += d[i] ** 2
    jump += (d[i] - d[(i + n - 1) % n]) ** 2
    assert.ok(Math.abs(d[i]) < 1)
  }
  const rms = Math.sqrt(sum / n)
  assert.ok(rms > 0.015 && rms < 0.06, `${rms}`)
  // Separate drops, not a hiss: noise has a fourth moment of 3.
  let fourth = 0
  for (let i = 1; i < n; i++) fourth += (d[i] - d[i - 1]) ** 4
  assert.ok(fourth / n / (jump / n) ** 2 > 6, `${fourth / n / (jump / n) ** 2}`)
  assert.ok(Math.abs(d[0] - d[n - 1]) < 4 * Math.sqrt(jump / n), 'the end meets the beginning')
})
