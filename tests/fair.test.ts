import { strict as assert } from 'node:assert'
import test from 'node:test'
import { styleOf } from '../src/attacks'
import { balloonName, moored } from '../src/balloon'
import table from '../src/data/events.json'
import { again, newPace } from '../src/pace'
import { createSim, type Kind, type Player, type Simulation, type Zombie } from '../src/sim'
import { far, grid, ring, shops, under } from './blocks'

// What keeps it fair, however hard somebody is pressed (docs/pace.md): they are
// never held where they can't get loose, there is a way out, what they are told
// is true, and what comes is heard first and is not always the same.
const minute = 3600
/** One that takes hold of whoever it strikes, right in front of them, and others on their way, slow ones, so far off. */
function grabber(sim: Simulation, p: Player, style = 'grab', others = 18) {
  const s = sim.state
  if (style === 'leap') for (const m of s.zombies) m.kind = 'runner'
  const m = s.zombies.find((q) => styleOf(q) === style)!,
    more = s.zombies.filter((q) => q !== m).slice(0, 7)
  more.forEach((q, i) => {
    q.kind = 'crawler'
    q.alert = 14
    sim.relocate(q, { x: p.x + i - 3, y: 4, z: p.z + others })
  })
  s.zombies = [m, ...more]
  sim.relocate(m, { x: p.x, y: 4, z: p.z - 1.3 })
  Object.assign(m, { hp: 5000, alert: 14, yaw: Math.PI, roused: true })
  return { m, more }
}

// ---- Being held ----

test('nobody is held in a basket, and a hold that has run out ends in whatever they sit', async () => {
  for (const who of ['one', 'two']) {
    const ids = ['one', 'two']
    const { sim, s } = await under(2, 5, ids)
    const p = s.players[who]
    s.vehicles = [{ id: 'balloon', x: 0, y: 4, z: -40, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, name: balloonName, driver: '', bag: moored() }] as unknown as typeof s.vehicles
    for (const id of ids) Object.assign(s.players[id], { x: 0, y: 4, z: -38.6 })
    sim.step({ one: { use: true } })
    sim.step({ two: { use: true } })
    assert.equal(s.players.one.vehicle, 'balloon')
    assert.equal(s.players.two.seat, 'balloon')
    const { m } = grabber(sim, p)
    // On that one's side of it.
    sim.relocate(m, { x: Math.sign(p.x) * 2.2, y: 4, z: p.z })
    m.yaw = -Math.sign(p.x) * (Math.PI / 2)
    let struck = 0
    for (let i = 0; i < 60 * 8; i++) {
      const { hp } = p
      m.alert = 14
      sim.step({})
      if (p.hp < hp) struck++
      assert.equal(p.held, undefined, `${who} after ${i} ticks`)
    }
    assert.ok(struck > 1, 'they reach over the rim for whoever is in it')
    // However it came about, in this run or in the save of another.
    p.held = { by: m.id, at: { x: p.x, y: p.y, z: p.z }, grip: 0, until: s.tick - 1 }
    s.zombies = []
    sim.load(sim.save())
    sim.step({})
    assert.equal(sim.state.players[who].held, undefined)
  }
})

test('whoever is caught in the middle of a jump comes down', async () => {
  let air = 0
  for (let seed = 1; seed < 9; seed++) {
    const { sim, s, p } = await under(2, seed)
    s.pace!.did.hurt = s.tick
    const { m } = grabber(sim, p, 'leap')
    sim.relocate(m, { x: 0, y: 4, z: -4 - seed * 0.2 })
    let up = 0,
      after = 0
    for (let i = 0; i < 60 * 5 && after < 40; i++) {
      sim.step({ one: { forward: -0.4, jump: (i + seed) % 45 === 0 } })
      if (p.held && !after++) up = p.y - 4
    }
    if (up < 0.15) continue
    air++
    assert.ok(p.y - 4 < 0.02 && p.held, `${up.toFixed(2)} m up, and then ${(p.y - 4).toFixed(2)}`)
  }
  assert.ok(air > 1, `${air} of them in the air`)
})

test('nobody is held with a crowd beside them, nor any longer once they are down to half', async () => {
  const go = async (beside: number, each?: (p: Player) => void) => {
    const { sim, s, p } = await under(2)
    s.pace!.did.hurt = s.tick
    const { more } = grabber(sim, p)
    more.slice(0, beside).forEach((q, i) => sim.relocate(q, { x: p.x + (i % 2 ? 2.6 : -2.6), y: 4, z: p.z + i * 0.5 }))
    let held = 0
    for (let i = 0; i < 60 * 3; i++) {
      for (const q of more) q.attack = 2
      sim.step({ one: {} })
      if (p.held && held++ === 5) each?.(p)
    }
    return held
  }
  assert.ok((await go(table.grip.beside)) > 80)
  assert.equal(await go(table.grip.beside + 1), 0, 'one more and it would be the end')
  const { least } = table.grip
  assert.ok((await go(0, (p) => (p.hp = least + 1))) > 80)
  assert.ok((await go(0, (p) => (p.hp = least))) < 8, 'then it lets go')
})

test('only a walker’s grab and a runner’s leap take hold of anybody', async () => {
  const { s, p, director } = await under(3)
  director['close'].set('one', 9)
  s.pace!.did.hurt = s.tick
  for (const [style, yes] of Object.entries({ grab: true, leap: true, claw: false, swipe: false, bite: false })) assert.equal(director.grips(style, p, Infinity), yes, style)
})

test('nobody is held twice in a row, however well they do and however long nothing has hurt them', async () => {
  const { p, director } = await under(3)
  director['close'].set('one', 9)
  assert.equal(director['bold'](), 1)
  // From when the last one began, so with a second and a half between them.
  const next = (table.grip.time + 1.5) * 60
  assert.deepEqual([director.grips('grab', p, next - 1), director.grips('grab', p, next)], [false, true])
})

test('a hold goes on after a save as it would have, and ends for the same reasons', async () => {
  /** For how many ticks they are held, and how long after that they aren't. */
  const go = async (load: boolean, how: 'waits' | 'tears' | 'kills' | 'hurt') => {
    let { sim, s, p } = await under(2)
    s.pace!.did.hurt = s.tick
    const { m } = grabber(sim, p)
    for (let i = 0; i < 60 * 3 && !p.held; i++) sim.step({ one: {} })
    for (let i = 0; i < 20; i++) sim.step({ one: {} })
    assert.equal(p.held?.by, m.id)
    if (load) {
      const text = sim.save()
      sim = await createSim(grid, ['one'])
      sim.load(text)
      s = sim.state
      p = s.players.one
    }
    if (how === 'kills') s.zombies.find((o) => o.id === m.id)!.hp = 0
    if (how === 'hurt') p.hp = table.grip.least
    let held = 0,
      free = 0
    for (let i = 0; i < 60 * 4 && !(free && p.held); i++) {
      if (how !== 'hurt') p.hp = 100
      sim.step({ one: { jump: how === 'tears' && i % 7 === 6 } })
      if (p.held) held++
      else free++
    }
    return [held, free]
  }
  for (const how of ['waits', 'tears', 'kills', 'hurt'] as const) {
    const [as, was] = [await go(true, how), await go(false, how)]
    assert.ok(Math.abs(as[0] - was[0]) < 3, `${how}: held for ${as[0]} ticks, and ${was[0]} without a save`)
    assert.ok(as[1] > 60 * 3 || as[1] >= was[1] - 3, `${how}: again after ${as[1]} ticks, and ${was[1]} without a save`)
  }
})

test('let off, nobody hangs on to them, and the crowd stays theirs while they are held', async () => {
  const { sim, s, p, director } = await under(2)
  s.pace!.did.hurt = s.tick
  grabber(sim, p)
  Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 3000, size: 8, on: 'one' })
  for (let i = 0; i < 60 * 3 && !p.held; i++) sim.step({ one: {} })
  assert.ok(p.held)
  sim.step({ one: {} })
  Object.assign(s.pace!, { phase: 'build' })
  assert.equal(director['about']([p]), p, 'held for a moment they are still whom it is about')
  Object.assign(s.pace!, { phase: 'peak' })
  p.hp = 9
  director['relieve'](p, false)
  assert.equal(p.held, undefined)
  const { x, z } = p
  for (let i = 0; i < 20; i++) sim.step({ one: { forward: 1, sprint: true, yaw: Math.PI / 2 } })
  assert.ok(far(p, { x, z }) > 1, 'and they can run')
})

test('whoever is down to half is struck by one after another and not by all of them at once', async () => {
  const { least, low, held } = table.turns
  // They come round a little all the time.
  const go = async (at: number, minutes = 14, set?: (p: Player, s: Simulation['state']) => void) => {
    const { sim, s, p } = await under(1.2, 5, ['one'], minutes)
    for (const m of s.zombies) m.kind = 'runner'
    s.zombies = s.zombies.slice(0, 12)
    ring(sim, p, s.zombies, 1.1, 0.1, 12)
    set?.(p, s)
    const blows: number[] = []
    for (let i = 0; i < 60 * 3; i++) {
      p.hp = at
      sim.step({ one: {} })
      if (p.hp < at) blows.push(i)
      for (const m of s.zombies) if (m.hp > 0) m.alert = 14
      s.pace!.did.relief = s.tick
    }
    return blows.length
  }
  const most = (gap: number) => Math.ceil(3 / gap)
  const half = await go(least - 5),
    well = await go(100),
    early = await go(least - 5, 5)
  assert.ok(half >= 3 && half <= most(low), `${half} blows in three seconds`)
  assert.ok(well > half * 1.8, `${well} while they are well`)
  assert.ok(early > half * 1.8, `${early} in the first minutes, as ever`)
  const caught = await go(100, 14, (p, s) => (p.held = { by: s.zombies[11].id, at: { x: p.x, y: p.y, z: p.z }, grip: 0, until: s.tick + 600 }))
  // From their full health they have a second or two, however many are there.
  const { sim, s, p } = await under(1.2)
  for (const m of s.zombies) m.kind = 'runner'
  ring(sim, p, (s.zombies = s.zombies.slice(0, 16)), 1.1, 0.1, 16)
  let gone = 0
  while (p.hp > 0 && gone < 600) {
    s.pace!.did.relief = s.tick
    sim.step({ one: {} })
    gone++
  }
  assert.ok(gone > 60 * 2.2 && gone < 60 * 6, `dead after ${gone} ticks`)
  assert.ok(caught <= most(held) && caught >= 3, `${caught} while one has hold of them`)
})

// ---- Being let off ----

test('among friends whoever has just been let off is let off as soon again, and after dying as well', async () => {
  const ids = ['one', 'two']
  const { sim, s, p, director } = await under(0.8, 5, ids, 20)
  assert.equal(director['edge'](p), table.letoff.late)
  p.hp = 9
  director['relieve'](p, false)
  assert.ok(s.pace!.did['relief one'])
  assert.equal(director['edge'](p), table.letoff.edge[0])
  assert.equal(director['edge'](s.players.two), table.letoff.late, 'that says nothing of the friend')
  // From a checkpoint, after a death.
  s.pace!.did = { relief: s.tick - 8 * minute }
  assert.equal(director['edge'](p), table.letoff.late)
  again(s, 7, true)
  assert.equal(director['edge'](p), table.letoff.edge[0])
  Object.assign(s.pace!, { phase: 'peak' })
  p.hp = 9
  s.players.two.hp = 0
  director['relieve'](p, false)
  assert.equal(s.pace!.did.relief, s.tick, 'and nothing keeps it from them')
  // A save from before there was any of this, three hours in.
  s.pace = newPace(3, s.tick)
  const other = sim['director']()
  assert.equal(other['edge'](p), table.letoff.edge[0])
  assert.equal(other['bold'](), 0)
  assert.deepEqual(newPace(3).did, {}, 'a new run has nothing behind it')
})

/** Someone let off with these round them. */
async function letOff(power: number, near: number, gap: number, set?: (p: Player, s: Simulation['state']) => void, ago = 3, n = 20) {
  const run = await under(power, 7)
  const { sim, s, p, director } = run
  const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, n)
  s.zombies = pack
  ring(sim, p, pack, near, gap)
  p.hp = 24
  if (ago) s.pace!.did.relief = s.tick - ago * minute
  set?.(p, s)
  director['relieve'](p, false)
  return { ...run, pack }
}

test('one is enough for whoever has little left, or two if they do very well, and they look first', async () => {
  const stay = (pack: Zombie[]) => pack.filter((m) => m.alert)
  const plain = await letOff(0.8, 2, 0.9),
    little = await letOff(0.8, 2, 0.9, (p) => (p.hp = 9)),
    strong = await letOff(3, 2, 0.9, (p) => (p.hp = 9))
  assert.deepEqual([plain, little, strong].map((r) => stay(r.pack).length), [2, 1, 2])
  const [m] = stay(little.pack),
    { x, z } = m
  assert.equal(m.act, 'stare')
  for (let i = 0; i < 60; i++) little.sim.step({ one: { forward: 1, sprint: true } })
  assert.ok(far(m, { x, z }) < 0.8, `a second later it has gone ${far(m, { x, z }).toFixed(1)} m`)
  for (let i = 0; i < 90; i++) little.sim.step({ one: { forward: 1, sprint: true } })
  assert.ok(m.alert && far(m, { x, z }) > 0.8, 'and then it comes')
  // The first minutes are as they were.
  const early = await under(0.8, 7, ['one'], 5)
  ring(early.sim, early.p, (early.s.zombies = early.s.zombies.slice(0, 20)), 2, 0.9)
  early.p.hp = 9
  early.director['relieve'](early.p, false)
  assert.equal(stay(early.s.zombies).length, 2)
  assert.ok(!stay(early.s.zombies).some((m) => m.act))
})

test('nobody stays with someone who has nothing to fight with, however well they did', async () => {
  const { pack, director } = await letOff(3, 2, 0.9, (p) => {
    for (const g of p.gear) Object.assign(g, { ammo: 0, reserve: 0 })
    p.gear = p.gear.filter((g) => /pistol/i.test(g.name) || g.ammo === 0).slice(0, 1)
  })
  assert.equal(pack.filter((m) => m.alert).length, 0)
  assert.equal(director['turning'].length, 0, 'and nobody thinks again')
})

test('there is a way out for whoever is let off: where the fewest stand, and nobody turns back there', async () => {
  // In the middle of a crossing: a crowd on three sides, and two in the street that is left, nearer than the others.
  let turned = 0
  for (const side of [0, 1, 2, 3]) {
    const { sim, s, p, director } = await under(3, 2)
    const pack = s.zombies.slice(0, 24),
      open = (side * Math.PI) / 2
    s.zombies = pack
    pack.forEach((m, i) => {
      const a = open + (i < 2 ? (i - 0.5) * 0.3 : Math.PI * (0.45 + (1.1 * (i - 2)) / 21)),
        r = i < 2 ? 4.2 : 5 + (i % 4)
      sim.relocate(m, { x: p.x + Math.sin(a) * r, y: 4, z: p.z - Math.cos(a) * r })
      m.alert = 14
    })
    const out = director['opening'](p, pack.map((m) => ({ m, d: far(m, p) })))
    assert.ok(Math.cos(out - open) > 0.9, `open is ${open}, and it takes ${out}`)
    p.hp = 9
    s.pace!.did.relief = s.tick - 3 * minute
    director['relieve'](p, false)
    for (const { m } of director['turning']) {
      turned++
      assert.ok(Math.cos(Math.atan2(m.x - p.x, p.z - m.z) - out) < 0.4, 'one on the way out thinks again')
    }
  }
  assert.ok(turned > 8, `${turned} think again`)
  // Never into a house.
  const { sim, p, director } = await under(3, 2)
  for (const at of [{ x: 0, z: 31 }, { x: 31, z: 0 }]) {
    Object.assign(p, at)
    const out = director['opening'](p, [])
    for (const r of [3, 6, 10, 15]) assert.ok(!sim.blocked(p.x + Math.sin(out) * r, p.z - Math.cos(out) * r, 0.4), `${out} from ${JSON.stringify(at)}`)
  }
})

test('those who stare go after a while, also when nobody moves, and turn on them when shot at', async () => {
  const { sim, s, p, director, pack } = await letOff(0.8, 1.4, 0.5, (p) => (p.hp = 15))
  assert.ok(director['staring'].length > 4)
  const list = director['staring'].map((o) => o.m)
  for (let i = 0; i < 60; i++) sim.step({ one: {} })
  const shot = list.find((m) => m.hp > 0 && !m.blow)!
  shot.hp = 200
  sim['damage'](shot, p, 10, 'body', 'Pistol', p)
  for (let i = 0; i < 30; i++) sim.step({ one: {} })
  assert.ok(shot.alert && !shot.trek, 'the one that was shot')
  shot.hp = 0
  shot.dead = 1
  for (let i = 0; i < 60 * 3.2; i++) {
    p.hp = Math.max(p.hp, 15)
    sim.step({ one: {} })
  }
  assert.equal(director['staring'].length, 0)
  for (let i = 0; i < 60 * 5; i++) {
    p.hp = Math.max(p.hp, 15)
    sim.step({ one: {} })
  }
  const left = pack.filter((m) => m.hp > 0 && !m.alert && m !== shot)
  assert.ok(left.length > 10 && left.every((m) => far(m, p) > 6), `the nearest ${Math.min(...left.map((m) => far(m, p))).toFixed(1)} m off`)
  assert.ok(s.tick < s.pace!.spared!)
})

test('two friends side by side who are both badly off are both let off', async () => {
  for (const [hp, most] of [[30, 2], [90, 20]]) {
    const ids = ['one', 'two'],
      { sim, s, p, director } = await under(0.8, 5, ids, 20)
    Object.assign(s.players.two, { x: p.x + 3, z: p.z, hp })
    const pack = (s.zombies = s.zombies.slice(0, 20))
    ring(sim, p, pack, 2.2, 0.7)
    Object.assign(s.pace!, { phase: 'peak', on: 'one' })
    p.hp = 9
    director['relieve'](p, false)
    const after = pack.filter((m) => m.alert && !director['staring'].some((o) => o.m === m)).length
    // A friend who is well has those beside them to deal with.
    assert.ok(after <= most && (hp > 45 ? after > 5 : true), `${after} still after them, the friend at ${hp}`)
  }
})

test('a friend streets away is no help: whoever is hurt is let off as if alone, and the friend keeps their own crowd', async () => {
  const ids = ['one', 'two'],
    set = async (on: string) => {
      const run = await under(0.8, 5, ids, 20),
        { sim, s, p } = run,
        { two } = s.players
      Object.assign(two, { x: 0, z: -240 })
      const mine = s.zombies.slice(0, 16),
        theirs = s.zombies.slice(16, 32)
      s.zombies = [...mine, ...theirs]
      ring(sim, p, mine, 2, 0.7)
      ring(sim, two, theirs, 8, 0.7)
      Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 3000, size: 16, on, mob: [] })
      p.hp = 9
      return { ...run, two, mine, theirs }
    }
  const { sim, s, p, two, mine, theirs, director } = await set('two')
  for (const m of theirs) director['join'](m, two)
  director['relieve'](p, false)
  assert.equal(s.pace!.spared, s.tick + table.relief * 60, 'close to a minute, not a quarter of one')
  assert.equal(s.pace!.phase, 'peak')
  assert.equal(s.pace!.mob.length, 16)
  assert.ok(theirs.every((m) => m.alert))
  // The friend needs it a moment later, and nobody is the worse for that.
  const stared = director['staring'].map((o) => o.m)
  for (let i = 0; i < 90; i++) sim.step({})
  assert.ok(stared.filter((m) => m.alert).length > 2)
  two.hp = 9
  director['relieve'](two, false)
  assert.ok(theirs.filter((m) => m.alert && !director['staring'].some((o) => o.m === m)).length < 3)
  assert.ok(stared.every((m) => !m.alert && m.trek), 'those who stared at the first of them go')
  assert.ok(mine.filter((m) => m.alert).length < 3)
  // Theirs was the crowd: that is the end of it.
  const own = await set('one')
  own.director['relieve'](own.p, false)
  assert.equal(own.s.pace!.phase, 'quiet')
})

test('let off a second time, those the first one sent away walk on at their own pace', async () => {
  const { sim, s, p, director, pack } = await letOff(0.8, 3, 0.9)
  for (let i = 0; i < 60 * 31; i++) {
    p.hp = 60
    sim.step({ one: { forward: i < 300 ? 1 : 0, sprint: true } })
  }
  const first = director['leaving'].filter((m) => sim['haste'].has(m))
  assert.ok(first.length > 8, `${first.length} still on their way`)
  p.hp = 9
  director['relieve'](p, false)
  assert.equal(s.pace!.did.relief, s.tick)
  assert.deepEqual(pack.filter((m) => sim['haste'].has(m) && !director['leaving'].includes(m)).map((m) => m.id), [])
})

test('of a herd they are in, those beside them leave it, and the rest go on by and pay them no heed for as long', async () => {
  const { sim, s, p, director } = await under(0.8)
  const list = (s.zombies = s.zombies.slice(0, 20)),
    [near, rest] = [list.slice(0, 8), list.slice(8)]
  ring(sim, p, near, 4, 0.8)
  rest.forEach((m, i) => sim.relocate(m, { x: (i % 4) - 2, y: 4, z: -44 - i }))
  for (const m of rest) m.alert = 0
  s.pace!.herd = { ids: list.map((m) => m.id), to: { x: 0, z: 200 }, until: s.tick + 60 * 120 }
  director['herdlings'] = [...list]
  p.hp = 9
  director['relieve'](p, false)
  const herd = s.pace!.herd!,
    ids = rest.map((m) => m.id)
  assert.deepEqual([herd.ids, director['herdlings'].map((m) => m.id)], [ids, ids])
  // Not even a shot close by, until it is over.
  const shot = () => {
    rest.forEach((m, i) => sim.relocate(m, { x: p.x + (i % 4) * 2 - 3, y: 4, z: p.z + 12 + i }))
    p.gear = [{ name: 'Rifle', ammo: 30, reserve: 30 }]
    for (let i = 0; i < 30; i++) {
      p.hp = 100
      sim.step({ one: { fire: i === 5 } })
    }
    assert.equal(p.gear[0].ammo, 29)
    return rest.filter((m) => m.alert).length
  }
  assert.equal(shot(), 0)
  s.tick = s.pace!.spared!
  assert.equal(shot(), rest.length)
})

test('a crowd is heard before it comes, also when somebody was let off right after the last one was', async () => {
  const { sim, s, p, director } = await under(0.8)
  sim.step({ one: {} })
  director['cried'] = true
  p.hp = 9
  director['relieve'](p, false)
  let cried = 0,
    sent = 0
  Object.assign(director, { scout() {}, send: () => (sent ||= s.tick) })
  Object.assign(s.pace!, { phase: 'build', plan: 'mob', since: s.tick, until: s.tick })
  director['spots'] = [{ x: 0, y: 4, z: 60, walk: 60 }]
  for (let i = 0; i < 60 * 6 && !sent; i++) {
    p.hp = 100
    for (const e of sim.step({ one: {} })) if (e.name === 'crowd-cry') cried ||= s.tick
  }
  assert.ok(cried && sent - cried > 60 * 3, `heard at ${cried}, sent at ${sent}`)
})

// ---- Whose turn it is ----

test('friends who have it equally easy have their crowds in turn, and whoever has it hard waits', async () => {
  const ids = ['one', 'two', 'three'],
    { s, director } = await under(0.8, 5, ids),
    players = ids.map((id) => s.players[id])
  const next = (heat: { [id: string]: number }) => {
    Object.assign(s.pace!, { phase: 'quiet', heat, plan: 'mob' })
    s.tick += 60
    const p = director['about'](players)!
    director['peak'](12)
    return p.id
  }
  // A walker shot on the way makes nobody hard-pressed.
  const turns = Array.from({ length: 6 }, (_, i) => next({ one: 0, two: 0.02 * i, three: 0.05 }))
  assert.deepEqual(turns, [...ids, ...ids])
  assert.deepEqual([1, 2, 3].map(() => next({ one: 0.6, two: 0.9, three: 0 })), ['three', 'three', 'three'])
})

test('somebody nobody can walk to keeps the crowds from none of their friends', { timeout: 300000 }, async () => {
  const ids = ['one', 'two'],
    { sim, s, director } = await under(0.8, 9, ids),
    { one, two } = s.players,
    pace = s.pace!
  // Out on the lake, and it is about them already.
  Object.assign(one, { x: -1350, y: -0.7, z: 1325 })
  assert.ok(sim.wet(one.x, one.z))
  Object.assign(pace, { phase: 'build', since: s.tick, until: s.tick + 60 * 40, on: 'one', plan: 'mob' })
  let came = 0
  for (let i = 0; i < 60 * 45 && !came; i++) {
    one.hp = two.hp = 100
    sim.step({})
    if (pace.phase === 'peak') came = i
  }
  assert.ok(came && pace.on === 'two', `${pace.phase} for ${pace.on}`)
  // Not in the middle of a peak: a dive takes a crowd to nobody else.
  Object.assign(pace, { phase: 'peak', on: 'one' })
  assert.equal(director['about']([one, two]), one)
  // Ashore, where a build-up has come to nothing: not again until they have moved on.
  Object.assign(one, { x: 0, y: 4, z: 200 })
  Object.assign(pace, { phase: 'build', on: 'one', heat: {} })
  Object.assign(director, { scout() {}, muster: () => [], band: [], gather() {} })
  director['build'](one, [one, two], -60 * 12)
  assert.equal(director['about']([one, two]), two)
  Object.assign(pace, { phase: 'quiet' })
  assert.equal(director['about']([one, two]), two)
  one.z += 40
  assert.equal(director['about']([one, two]), one, 'whose last crowd is longest ago')
  // Alone they have nobody to take their place.
  one.z -= 40
  Object.assign(pace, { phase: 'build', on: 'one' })
  assert.equal(director['about']([one]), one)
})

// ---- What they are told is true ----

test('a herd parts round whoever stands still on its way, and goes on by when they are let off in it', { timeout: 300000 }, async () => {
  for (const how of ['still', 'hurt', 'walk'] as const) {
    const { sim, s, p, director } = await under(0.8, 5)
    const herd = s.zombies.slice(0, 24)
    s.zombies = herd
    herd.forEach((m, i) => sim.relocate(m, { x: (i % 5) - 2, y: 4, z: -44 - 1.6 * Math.floor(i / 5) }))
    s.pace!.until = s.tick + 60 * 90
    s.pace!.herd = { ids: herd.map((m) => m.id), to: { x: 0, z: 70 }, until: s.tick + 60 * 90, from: s.tick }
    director['herdlings'] = herd
    let nearest = Infinity,
      by = 0,
      let_ = 0
    for (let i = 0; i < 60 * 45; i++) {
      if (!let_ && how !== 'hurt') p.hp = how === 'walk' ? p.hp : 100
      const { hp } = p
      sim.step({ one: how === 'walk' && !let_ && i > 400 ? { forward: 0.5, yaw: 0 } : {} })
      const l = Math.min(...herd.map((m) => far(m, p)))
      nearest = Math.min(nearest, l)
      if (how === 'still') assert.ok(p.hp >= hp, `struck after ${i} ticks`)
      if (how === 'hurt' && !let_ && l < 3) {
        // Something else has had them down to this.
        p.hp = 9
        director['relieve'](p, false)
        let_ = s.tick
      }
      if (how === 'walk' && !let_ && s.pace!.did.relief) {
        let_ = s.tick
        const near = herd.filter((m) => m.hp > 0 && far(m, p) < 7)
        // Two stay, and one more with someone who has not needed it before.
        assert.ok(near.length > 5 && near.filter((m) => !m.alert).length >= near.length - 3, `${near.filter((m) => !m.alert).length} of ${near.length} beside them let go at ${p.hp}`)
        break
      }
      if (how === 'hurt' && let_ && s.tick > let_ + 200) assert.ok(!herd.some((m) => !m.alert && (m.blow || m.attack > 3.2)), 'none of the others strikes')
      by = herd.filter((m) => m.z > p.z + 8).length
    }
    if (how === 'walk') assert.ok(let_, 'someone who walks into it is let off in the end')
    if (how !== 'still') continue
    assert.ok(nearest > 1.9 && nearest < 6, `it comes as near as ${nearest.toFixed(1)} m`)
    assert.ok(by > 20, `${by} of them have gone by`)
  }
})

test('having been hurt in a build-up keeps nothing away that could happen in it', async () => {
  let some = 0
  for (let seed = 1; seed < 7; seed++) {
    const { sim, s, p, director } = await under(0.8, seed)
    director['fronts'] = shops
    Object.assign(s.pace!, { phase: 'quiet', since: s.tick, until: s.tick + 60 * 14 })
    for (let i = 0; i < 60 * 75 && s.pace!.phase !== 'peak'; i++) {
      p.hp = s.pace!.phase === 'build' && s.tick - s.pace!.since < 60 ? 45 : 100
      sim.step({ one: {} })
    }
    if (table.events.some((e) => s.pace!.did[e.id] !== undefined)) some++
  }
  assert.ok(some > 3, `something in ${some} of 6`)
})

test('looking in vain for a lobby for the first Brood keeps none of the others away', async () => {
  const { sim, s, p, director } = await under(0.8, 41, ['one'], 11)
  const pace = s.pace!
  const near = sim.access.filter((a) => a.name === 'Lobby' && far(a.door, p) < 110)
  assert.ok(near.length)
  // One in every lobby about, and more far off.
  for (const a of [...near, sim.access.find((a) => a.name === 'Lobby' && far(a.door, p) > 200)!]) sim.spawn({ x: a.x, y: a.y, z: a.z }, a.id, 'brood')
  sim.spawn(sim.free(-600, 700, 1), '', 'spire')
  Object.assign(pace, { phase: 'quiet', since: s.tick, until: s.tick + 1e6, rare: s.tick + 60 * 10 })
  let guest: Kind | undefined
  const from = s.tick
  while (!guest && s.tick < from + 60 * 60) {
    p.hp = 100
    sim.step({ one: {} })
    assert.ok(pace.guest || !director['quest']?.nest, 'it looks where there is none')
    guest = pace.guest?.kind
  }
  assert.equal(guest, 'spire')
  // Found nothing after all: the others wait no longer for it, and never less.
  delete pace.guest
  for (const nest of [true, false]) {
    pace.rare = s.tick + 60 * 60
    director['quest'] = { rows: [], nest, tries: 0, m: undefined, at: 0, found: [] }
    director['fetch'](p, [p])
    assert.equal(pace.rare, s.tick + 60 * 60)
    pace.rare = s.tick
    director['quest'] = { rows: [], nest, tries: 0, m: undefined, at: 0, found: [] }
    director['fetch'](p, [p])
    assert.equal(pace.rare, nest ? s.tick : s.tick + 60 * 20)
  }
})
