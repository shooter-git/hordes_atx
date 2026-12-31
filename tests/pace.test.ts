import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { makeBeast } from '../src/creatures/beast'
import { heart } from '../src/creatures/broodMind'
import { half, on, wallNear } from '../src/creatures/spireMind'
import districts from '../src/data/districts.json'
import table from '../src/data/events.json'
import { again, newPace, press, spell } from '../src/pace'
import { facesWalls, stands, wary } from '../src/instinct'
import { createSim, lobbyY, type Player, type Pos, type Simulation, type Zombie } from '../src/sim'
import { Ground, Way } from '../src/ways'
import { far, fend, grid, ring, setup, shops } from './blocks'

test('the way round the houses is known from every cell, and never through a wall', async () => {
  const { sim } = await setup()
  const way = new Way(new Ground(sim), { x: 0, z: 0 })
  let ticks = 0
  while (!way.spread(26)) ticks++
  // Worked out over a second or two of play, never in one go.
  assert.ok(ticks > 20 && ticks < 600, String(ticks))
  assert.equal(way.from({ x: 30, z: 30 }), Infinity, 'inside a building')
  const from = { x: 55, z: 115 }
  assert.ok(way.from(from) > Math.hypot(from.x, from.z) && way.from(from) < 175 * 1.1, String(way.from(from)))
  let at = from,
    steps = 0
  while (Math.hypot(at.x, at.z) > 4 && steps++ < 200) {
    at = way.next(at, 1)!
    assert.ok(!sim.blocked(at.x, at.z, 0.4), `${at.x},${at.z}`)
  }
  assert.ok(steps < 120)
})

test('a wall between two cells is no way through, and a rail that can be seen over neither', async () => {
  const { sim } = await setup()
  const find = () => {
    const way = new Way(new Ground(sim), { x: 0, z: 0 })
    while (!way.spread(26));
    return way
  }
  const open = find().from({ x: 0, z: 60 })
  // Across the street, all but the last few metres of it, and in the middle of no cell.
  sim.barred = (from, x, z) => Math.sign(from.z - 30.1) !== Math.sign(z - 30.1) && x < 7
  const way = find()
  assert.ok(way.from({ x: -8, z: 60 }) > open + 6, `${open} m, then ${way.from({ x: -8, z: 60 })} m`)
  let at: { x: number; z: number } = { x: -8, z: 33 }
  for (let i = 0; i < 90 && Math.hypot(at.x, at.z) > 4; i++) {
    const to = way.next(at, 1)!
    assert.ok(Math.sign(at.z - 30.1) === Math.sign(to.z - 30.1) || to.x > 7, `${at.x},${at.z}`)
    at = to
  }
  assert.ok(Math.hypot(at.x, at.z) <= 4)
})

test('whoever stands on a bridge is reached over it, and whoever stands under it from below', () => {
  // A bridge eight metres up, sixty long, level with the ground at both ends.
  const on = (x: number, z: number) => Math.abs(x) < 6 && Math.abs(z) < 30
  const land = {
    blocked: () => false,
    wet: () => false,
    water: () => false,
    ground: (x: number, z: number, level = Infinity) => (Math.abs(z) >= 30 ? 8 : on(x, z) && level > 7 ? 8 : 0),
    barred: (from: { y: number }, x: number, z: number) => Math.abs(land.ground(x, z, from.y + 0.4) - from.y) > 1,
  }
  const to = (y: number) => {
    const way = new Way(new Ground(land), { x: 0, y, z: 0 })
    while (!way.spread(500));
    return way
  }
  const above = to(8),
    below = to(0)
  assert.ok(above.from({ x: 0, y: 8, z: 50 }) < 60)
  assert.equal(above.from({ x: 20, y: 0, z: 0 }), Infinity, 'up there from beside it')
  assert.equal(above.from({ x: 0, y: 0, z: 10 }), Infinity, 'and from right below')
  assert.ok(below.from({ x: 20, y: 0, z: 0 }) < 30)
  assert.equal(below.from({ x: 0, y: 8, z: 50 }), Infinity)
  let at = { x: 0, y: 8, z: 50 }
  for (let i = 0; i < 40 && Math.abs(at.z) > 3; i++) at = above.next(at, 1)!
  assert.ok(Math.abs(at.z) <= 3 && at.y === 8)
  // The other way they go off along it and not over its side.
  for (let i = 0; i < 12; i++) at = above.away(at, 1)!
  assert.ok(at.y === 8 && Math.abs(at.z) > 15, `${at.x},${at.y},${at.z}`)
})

test('a crowd and a noise together are one crowd: none on top of it, and none of it lost', { timeout: 300000 }, async () => {
  // Who comes for them in seventy seconds: a crowd alone, a horn alone, and the one
  // before and after the other, and a horn when they have just been through a lot.
  const run = async (crowd: boolean, horn?: number, heat = 0) => {
    const { sim, s, p } = await setup(51, ['one'], 200)
    fend(sim, 0, 20)
    // The crowd sets out four seconds in.
    Object.assign(s.pace!, { phase: 'build', since: s.tick, until: s.tick + (crowd ? 30 : 9999), plan: 'mob', due: undefined, last: undefined })
    sim['director']()['stray'] = s.tick + 9999
    const came = new Set<string>()
    let plan: unknown, size = 0
    for (let i = 0; i < 60 * 70; i++) {
      if (i === horn) sim['summon']({ x: p.x, z: p.z } as never, 140)
      p.hp = 100
      s.pace!.heat = { one: heat }
      sim.step({ one: {} })
      if (s.pace!.phase === 'peak') plan ??= s.pace!.last
      size = Math.max(size, s.pace!.size)
      for (const m of sim.active) if (m.alert && far(m, p) < 16) came.add(m.id)
    }
    return { came: came.size, plan, size }
  }
  const alone = await run(true),
    noise = await run(false, 0),
    before = await run(true, 60),
    after = await run(true, 60 * 9),
    worn = await run(false, 0, 1.4)
  assert.equal(alone.plan, 'mob')
  assert.equal(noise.plan, 'noise')
  assert.equal(before.plan, 'noise', 'what the horn brings is the peak')
  assert.equal(after.plan, 'mob')
  const told = JSON.stringify({ alone, noise, before, after, worn })
  assert.ok(alone.came > alone.size * 0.8, told)
  assert.ok(before.came <= noise.came * 1.1 + 2 && before.came >= noise.came * 0.85, told)
  assert.ok(after.came > alone.came * 1.3 && after.came <= noise.came * 1.1 + 2, told)
  assert.ok(worn.came >= noise.came * 0.8, told)
})

test('hurt and kills raise the heat, and it drains slowly while anyone is close', () => {
  assert.ok(press(0, { damage: 55 }) > 0.95)
  assert.ok(press(0, { down: true, damage: 20 }) > 0.9)
  let calm = 1,
    hunted = 1
  for (let i = 0; i < 60 * 41; i++) {
    calm = press(calm, {})
    hunted = press(hunted, { close: 3 })
  }
  assert.equal(calm, 0)
  assert.ok(hunted > 0.6)
})

test('a run goes from quiet through a build-up to a peak and back, and the crowd gets there', { timeout: 300000 }, async () => {
  const { sim, s, p } = await setup(3)
  const seen: string[] = [],
    quiet: number[] = []
  let crowds = 0,
    arrived = 0,
    since = 0,
    last = ''
  const total = s.zombies.length
  fend(sim, 1.2, 420, (pace) => {
    p.hp = Math.max(p.hp, 60)
    if (pace.phase !== last) {
      if (last === 'quiet') quiet.push((s.tick - since) / 60)
      if (pace.phase === 'peak') {
        crowds += pace.size
        assert.ok(pace.size <= table.mob.most)
      }
      since = s.tick
      last = pace.phase
      seen.push(last)
    }
    arrived = p.kills
  })
  const loop = seen.join(' ')
  assert.match(loop, /build peak fade quiet build peak fade quiet/)
  assert.ok(crowds >= 20, `${crowds} sent`)
  assert.ok(arrived >= crowds * 0.7, `${arrived} of ${crowds} got there`)
  // Nobody was made for it: those who came are gone from where they stood.
  assert.equal(new Set(s.zombies.map((m) => m.id)).size, s.zombies.length)
  assert.ok(s.zombies.length <= total)
  // Nothing is sent for a good while after each.
  assert.ok(quiet.length >= 2 && quiet.every((t) => t >= table.quiet[0] - 1), quiet.join())
})

test('a crowd that was sent does not stop to take them in, and goes to a bang before it goes to them', async () => {
  const { sim, s, p } = await setup(6)
  const mob = () => s.zombies.filter((m) => m.hp > 0 && s.pace!.mob.includes(m.id)),
    close = () => mob().filter((m) => far(m, p) < 34)
  let stopped = 0
  for (let i = 0; i < 60 * 240 && (s.pace!.phase !== 'peak' || close().length < 9); i++) {
    p.hp = 100
    // The strays before it have been dealt with.
    if (s.pace!.phase === 'build') for (const m of sim.active) if (m.alert) Object.assign(m, { hp: 0, dead: 1 })
    sim.step({ one: {} })
    if (s.pace!.phase === 'peak') stopped += mob().filter((m) => m.act === 'notice').length
  }
  assert.equal(stopped, 0, 'they know what they came for')
  // Fireworks on the side of them away from the player.
  const them = mob().filter((m) => far(m, p) > 12 && far(m, p) < 40)
  assert.ok(them.length >= 9, `${them.length} came`)
  const x = them.reduce((n, m) => n + m.x, 0) / them.length,
    z = them.reduce((n, m) => n + m.z, 0) / them.length,
    d = far({ x, z }, p),
    at = sim.free(x + ((x - p.x) / d) * 12, z + ((z - p.z) / d) * 12, 0.5)
  sim['sound']('crackers:1', 'crackers', at, at)
  sim['call'](s.lures!.at(-1)!)
  const there = (o: { x: number; z: number }) => them.filter((m) => far(m, o) < 5).length
  for (let i = 0; i < 60 * 8; i++) sim.step({ one: {} })
  assert.ok(there(at) >= them.length * 0.7, `${there(at)} of ${them.length} still at it after eight seconds`)
  assert.equal(there(p), 0)
  for (let i = 0; i < 60 * 30 && there(p) < 3; i++) {
    p.hp = 100
    sim.step({ one: {} })
  }
  assert.ok(there(p) >= 3, 'and then they come on')
})

test('someone going down gets relief: the rest turn away and the next crowd is smaller', async () => {
  const { sim, s, p } = await setup(5)
  let at = 0
  // Helpless until the peak has reached them.
  fend(sim, 0, 200, (pace) => {
    if (pace.phase === 'peak' && !at && sim.active.some((m) => m.hp > 0 && m.alert && Math.hypot(m.x - p.x, m.z - p.z) < 12)) {
      at = s.tick
      const power = pace.power
      p.hp = 15
      sim.step({ one: {} })
      assert.equal(s.pace!.phase, 'quiet')
      assert.ok(s.pace!.power < power)
      assert.ok(s.pace!.lull! < 1)
      const after = sim.active.filter((m) => m.hp > 0 && m.alert > 3 && Math.hypot(m.x - p.x, m.z - p.z) > 10)
      assert.equal(after.length, 0, 'none still coming')
      assert.ok(s.pace!.until - s.tick > 45 * 60)
    }
    if (!at) p.hp = 100
  })
  assert.ok(at, 'a crowd came')
})

test('those let go of someone nearly dead leave from right beside them, and stop biting', async () => {
  const { sim, s, p } = await setup(5)
  const pack = s.zombies.filter((m) => m.hp > 0 && !m.inside && m.kind === 'shambler').slice(0, 30)
  for (const m of s.zombies) if (!pack.includes(m) && Math.hypot(m.x - p.x, m.z - p.z) < 90) Object.assign(m, { hp: 0, dead: 1, flesh: 0 })
  for (const [i, m] of pack.entries()) {
    const a = i * 2.4,
      d = 1.3 + (i % 10) * 0.35
    sim.relocate(m, { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d })
    m.alert = 14
  }
  let let_go = 0,
    lost = 0,
    last = (p.hp = 60)
  for (let i = 0; i < 60 * 30 && (!let_go || s.tick - let_go < 60 * 10); i++) {
    sim.step({ one: {} })
    if (!let_go && s.pace!.did.relief) let_go = s.tick
    // What was already on its way when they turned still lands.
    if (let_go && s.tick - let_go > 90) lost += Math.max(0, last - p.hp)
    last = p.hp = let_go ? 100 : Math.max(p.hp, 20)
  }
  assert.ok(let_go, 'they let go')
  const near = pack.filter((m) => m.hp > 0 && Math.hypot(m.x - p.x, m.z - p.z) < 6).length
  assert.ok(near <= 4, `${near} of 30 still beside them`)
  assert.ok(lost < 230, `${Math.round(lost)} lost in the ten seconds after`)
})

test('with nothing left to fight with nobody stays, nor the last of them a second time', async () => {
  for (const [bare, twice] of [[false, false], [true, false], [false, true]]) {
    const { sim, s, p } = await setup(5)
    const [one] = s.zombies.filter((m) => m.kind === 'shambler')
    for (const m of s.zombies) if (m !== one && far(m, p) < 90) m.hp = 0
    if (bare) for (const g of p.gear) Object.assign(g, { ammo: 0, reserve: 0 })
    if (twice) s.pace!.did.relief = s.tick - 60 * 70
    sim.relocate(one, { x: p.x + 1.4, y: p.y, z: p.z })
    one.alert = 14
    p.hp = 20
    sim['director']()['close'].set('one', 1)
    sim['director']()['relieve'](p, false)
    assert.equal(!!one.alert, !bare && !twice, `${bare} ${twice}`)
  }
})

test('those of a crowd who were still far off when it is called off are in no hurry any more', async () => {
  const { sim, s, p } = await setup(5)
  const some = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 24),
    director = sim['director']()
  some.forEach((m, i) => {
    sim.relocate(m, sim.free(p.x + (i - 12), p.z + (i < 12 ? 40 : 130), 0.4))
    director['join'](m, p)
    sim.haste.set(m, 1)
  })
  p.hp = 15
  director['relieve'](p, false)
  assert.equal(s.pace!.mob.length, 0)
  for (const m of some.slice(12)) assert.equal(sim.haste.get(m), undefined)
})

test('a dozen of them who notice from a street away do not send the crowd on its way home', async () => {
  const { sim, s, p } = await setup(5)
  const director = sim['director']()
  const some = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 16)
  const heed = (here: number, others: number, late: number) => {
    Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 3600, size: here + late, mob: [] })
    director['mob'].length = 0
    for (const m of some.slice(0, here)) director['join'](m, p)
    director['late'] = late
    director['called'] = some.slice(here, here + others)
    director['heed'](p)
    return [director['mob'].length, director['late']]
  }
  // Four here and fourteen to come: twelve more take the place of twelve of those.
  assert.deepEqual(heed(4, 12, 14), [4, 2])
  // More of them than were ever coming: they are the crowd now.
  assert.deepEqual(heed(2, 13, 5), [13, 0])
})

test('while a crowd is still after them it is led to where they are, also as it fades', async () => {
  const { sim, s, p } = await setup(5)
  const director = sim['director']()
  fend(sim, 0, 20)
  while (!director['way']?.ready) sim.step({ one: {} })
  const some = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 12)
  some.forEach((m, i) => {
    sim.relocate(m, sim.free(p.x + i - 6, p.z + 24, 0.4))
    director['join'](m, p)
  })
  Object.assign(s.pace!, { phase: 'fade', since: s.tick, until: s.tick + 60 * 28 })
  for (let i = 0; i < 60 * 12; i++) {
    // Off down the street, a little way.
    if (i < 60 * 4) p.z -= 4 / 60
    p.hp = 100
    sim.step({ one: {} })
  }
  assert.equal(s.pace!.phase, 'fade')
  assert.ok(s.pace!.mob.length, 'some of it is left')
  assert.ok(far(director['way']!.to, p) < 9.5, `led ${far(director['way']!.to, p).toFixed(0)} m beside them`)
})

test('someone let go has a minute to themselves, whatever they wake meanwhile', async () => {
  const { sim, s, p } = await setup(5)
  const near = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 40)
  for (const m of s.zombies) if (!near.includes(m) && Math.hypot(m.x - p.x, m.z - p.z) < 120) m.hp = 0
  const put = (list: Zombie[], d: number) =>
    list.forEach((m, i) => {
      sim.relocate(m, sim.free(p.x + Math.sin(i * 2.4) * d, p.z + Math.cos(i * 2.4) * d, 0.4))
      if (d !== 6) Object.assign(m, { alert: 14, tx: p.x, tz: p.z })
    })
  put(near.slice(0, 20), 5)
  p.hp = 20
  sim.step({ one: {} })
  p.hp = 10
  sim.step({ one: {} })
  while (!s.pace!.did.relief && p.hp > 0) sim.step({ one: {} })
  const left = near.slice(0, 20).filter((m) => !m.alert)
  assert.ok(left.length > 15)
  // Their shots call twenty others over.
  put(near.slice(20), 40)
  for (let i = 0; i < 50 * 60; i++) {
    p.hp = 100
    // They run into some of those who let go, well after that.
    if (i === 1500) put(left.slice(0, 5), 6)
    for (const m of near.slice(20)) if (m.hp > 0 && Math.hypot(m.x - p.x, m.z - p.z) < 4) m.hp = 0
    sim.step({ one: {} })
    assert.equal(s.pace!.phase, 'quiet')
    if (i > 300) assert.ok(!left.some((m) => m.hp > 0 && m.alert && Math.hypot(m.x - p.x, m.z - p.z) < 12), `one is back after ${i / 60} s`)
  }
})
test('relief comes in time to save someone in a packed crowd, whoever it is', async () => {
  for (const seed of [5, 6, 7]) {
    const { sim, s, p } = await setup(seed)
    const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 30)
    for (const [i, m] of pack.entries()) {
      const a = i * 2.4,
        d = 1.2 + (i % 10) * 0.3
      sim.relocate(m, { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d })
      m.alert = 14
    }
    let at = 0
    for (let i = 0; i < 60 * 20 && (!at || s.tick - at < 120); i++) {
      sim.step({ one: {} })
      if (!at && s.pace!.did.relief) at = s.tick
    }
    assert.ok(at, 'it came')
    // Two seconds in which to run, heal or shoot the three who are left.
    assert.ok(p.hp > 0, `seed ${seed}: dead within two seconds of it`)
  }
})

test('those who came without being roused let go as well', async () => {
  const { sim, s, p } = await setup(8)
  const few = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 5)
  assert.equal(few.length, 5)
  s.zombies = few
  for (const [i, m] of few.entries()) {
    sim.relocate(m, { x: p.x + Math.sin(i * 1.3) * 1.3, y: p.y, z: p.z + Math.cos(i * 1.3) * 1.3 })
    m.alert = 0
  }
  let at = 0
  for (let i = 0; i < 60 * 40 && !at; i++) {
    for (const m of few) m.alert = 0
    sim.step({ one: {} })
    if (s.pace!.did.relief) at = s.tick
  }
  assert.ok(at && p.hp > 0, 'it came in time')
  const { hp } = p
  for (let i = 0; i < 110; i++) sim.step({ one: {} })
  assert.equal(p.hp, hp, 'nobody strikes for two seconds')
  for (let i = 0; i < 90; i++) sim.step({ one: {} })
  assert.equal(few.filter((m) => far(m, p) < 5).length, 2)
})

test('in a lobby they let go as well, and draw back to the far side of it', async () => {
  const { sim, s, p } = await setup(5)
  const room = sim.access.find((a) => a.name === 'Lobby')!
  const floor = lobbyY(room, room.z)
  Object.assign(p, { x: room.x, y: floor, z: room.z, inside: room.id })
  const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 12)
  s.zombies = pack
  for (const [i, m] of pack.entries()) {
    const a = i * 2.4,
      d = 1.3 + (i % 6) * 0.35
    Object.assign(m, { x: room.x + Math.sin(a) * d, y: floor, z: room.z + Math.cos(a) * d, inside: room.id, alert: 14 })
  }
  let at = 0
  for (let i = 0; i < 60 * 20 && !at; i++) {
    sim.step({ one: {} })
    if (s.pace!.did.relief) at = s.tick
  }
  assert.ok(at && p.hp > 0, 'it came in time')
  const { hp } = p
  for (let i = 0; i < 110; i++) sim.step({ one: {} })
  assert.ok(p.hp >= hp, 'nobody strikes for two seconds')
  assert.equal(pack.filter((m) => m.alert).length, 2)
  // The two are dealt with: the others keep away for as long as it lasts.
  for (const m of pack) if (m.alert) Object.assign(m, { hp: 0, dead: 1, flesh: 0 })
  p.hp = 50
  const left = pack.filter((m) => m.hp > 0)
  let away = 0
  for (let i = 0; i < 60 * 45; i++) {
    sim.step({ one: {} })
    if (i === 240) away = left.filter((m) => far(m, p) > 3).length
  }
  assert.equal(left.length, 10)
  assert.ok(away >= 7, `${away} of 10 drew back`)
  assert.ok(p.hp >= 50 && left.every((m) => m.inside === room.id), 'and nobody touched them')
  // And then it is over, and they notice as far as ever.
  s.pace!.lull = 1
  for (let i = 0; i < 60 * 25; i++) sim.step({ one: {} })
  assert.ok(p.hp < 50 || pack.some((m) => m.roused), 'they come again')
})

test('what takes them off somebody nearly dead is somewhere, and that is where they go', async () => {
  for (const cars of [true, false]) {
    const { sim, s, p } = await setup(cars ? 5 : 6)
    // Parked where the streets cross, one in sight and the others round the corner.
    if (cars) for (const [i, [x, z]] of [[0, 90], [60, 60], [-60, 60], [60, -60], [-60, -60]].entries()) s.vehicles.push({ id: 'v' + i, name: 'Sedan', x, y: 4, z, yaw: 0, hp: 100, speed: 0, driver: '', gas: 1 } as never)
    sim.step({ one: {} })
    while (!sim['director']()['way']?.ready) sim.step({ one: {} })
    const pack = s.zombies.filter((m) => m.hp > 0 && m.kind === 'shambler').slice(0, 24)
    for (const m of s.zombies) if (!pack.includes(m)) Object.assign(m, { hp: 0, dead: 1, flesh: 0 })
    for (const [i, m] of pack.entries()) {
      const a = i * 2.4,
        d = 1.3 + (i % 10) * 0.9
      sim.relocate(m, { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d })
      m.alert = 14
    }
    const heard: string[] = []
    let at = 0,
      still = 0
    for (let i = 0; i < 60 * 60 && (!at || s.tick - at < 60 * 56); i++) {
      if (at) p.hp = 100
      for (const e of sim.step({ one: {} })) if (e.name === 'far-shots' || (e.type === 'lure' && e.name === 'car')) heard.push(e.name)
      if (!at && s.pace!.did.relief) at = s.tick
      // The two who stay are dealt with.
      if (at && s.tick === at + 90) for (const m of pack) if (m.alert) Object.assign(m, { hp: 0, dead: 1, flesh: 0 })
      // Not one of them turns round in the same moment as all the others.
      if (at && s.tick === at + 30) still = pack.filter((m) => m.act === 'heed').length
    }
    assert.ok(at && still > 15, `${still} stand and listen`)
    assert.equal(heard[0], cars ? 'car' : 'far-shots')
    const call = sim['director']()['call']!.at
    assert.ok(far(call, p) > 45)
    const left = pack.filter((m) => m.hp > 0),
      there = left.filter((m) => far(m, call) < 32).length
    assert.ok(there > left.length * 0.6, `${there} of ${left.length} got to where it was`)
    assert.ok(left.every((m) => far(m, p) > 12 && !m.alert), left.filter((m) => far(m, p) <= 12 || m.alert).map((m) => `${far(m, p).toFixed(0)} m ${m.alert} ${m.act} ${s.tick - at}`).join(', '))
  }
})

test('one that has let go turns back when it is hurt, and it alone', async () => {
  const { sim, s, p } = await setup(5)
  const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 12)
  s.zombies = pack
  for (const [i, m] of pack.entries()) {
    const a = i * 2.4,
      d = 1.3 + (i % 6) * 0.35
    sim.relocate(m, { x: p.x + Math.sin(a) * d, y: p.y, z: p.z + Math.cos(a) * d })
    m.alert = 14
  }
  for (let i = 0; i < 60 * 20 && !s.pace!.did.relief; i++) sim.step({ one: {} })
  for (let i = 0; i < 60; i++) sim.step({ one: {} })
  const gone = pack.filter((m) => m.hp > 0 && !m.alert && m.trek)
  assert.ok(gone.length >= 8, `${gone.length} let go`)
  // Shots alone turn nobody round.
  sim['startle'](p, '', 140)
  assert.ok(gone.every((m) => !m.alert))
  const m = gone[0]
  m.hp = 5000
  p.hp = 100
  sim['damage'](m, p, 12, 'torso', 'Pistol')
  const from = far(m, p)
  let least = from
  for (let i = 0; i < 60 * 12; i++) {
    p.hp = 100
    for (const o of pack) if (o !== m && o.alert) Object.assign(o, { hp: 0, dead: 1, flesh: 0 })
    sim.step({ one: {} })
    least = Math.min(least, far(m, p))
  }
  assert.ok(least < 1.6, `it came from ${from.toFixed(1)} m to ${least.toFixed(1)}`)
  assert.equal(gone.filter((o) => o !== m && o.hp > 0 && far(o, p) < 6).length, 0, 'the others went on')
})

test('no strays are sent in the quiet start of a first run', async () => {
  for (const truce of [0, 1200]) {
    const { sim, s, p } = await setup(4)
    if (truce) s.truce = s.tick + truce
    let first = 0
    for (let i = 0; i < 60 * 75 && !first; i++) {
      p.hp = 100
      sim.step({ one: {} })
      if (s.pace!.phase === 'build' && s.pace!.mob.length) first = s.tick
    }
    assert.ok(first, 'they came')
    assert.equal(first < 1200 + wary, !truce, `${truce}: ${first}`)
  }
})

test('with friends still on their feet only those on the hurt one leave, and the fight goes on', async () => {
  const { sim, s, p } = await setup(5, ['one', 'two', 'three'])
  const friend = s.players.two
  Object.assign(friend, { x: 14, z: 0 })
  Object.assign(s.players.three, { x: 16, z: 0 })
  const some = s.zombies.slice(0, 20)
  for (const [i, m] of some.entries()) {
    const by = i < 12 ? p : friend,
      a = i * 2.4
    sim.relocate(m, { x: by.x + Math.sin(a) * 3.4, y: by.y, z: by.z + Math.cos(a) * 3.4 })
    m.alert = 14
  }
  p.hp = 30
  Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 3000, size: 20 })
  sim.step({ one: {}, two: {}, three: {} })
  p.hp = 15
  sim.step({ one: {}, two: {}, three: {} })
  assert.equal(s.pace!.phase, 'peak')
  assert.equal(s.pace!.lull, undefined)
  assert.ok(some.slice(0, 12).filter((m) => m.trek).length >= 7, 'they let go of the hurt one')
  assert.ok(some.slice(12).filter((m) => m.alert).length >= 7, 'and stay on the others')
})

test('on open ground, where nobody can come up unseen, those standing about turn round', async () => {
  const sim = await createSim({ ...grid, buildings: [] }, ['one']),
    s = sim.state,
    p = s.players.one
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, setup: { start: 'congress', horde: 'outbreak' } })
  Object.assign(p, { x: 0, y: 4, z: 0 })
  s.pace = newPace(4)
  for (let i = 0; i < 40; i++) sim.spawn({ x: Math.cos(i) * (50 + (i % 25)), y: 4, z: Math.sin(i) * (50 + (i % 25)) }, '', 'shambler')
  const before = s.zombies.map((m) => [m.x, m.z])
  let jumped = 0,
    came = 0
  for (let i = 0; i < 60 * 200 && !came; i++) {
    p.hp = 100
    sim.step({ one: {} })
    s.zombies.forEach((m, k) => {
      if (Math.hypot(m.x - before[k][0], m.z - before[k][1]) > 1) jumped++
      before[k] = [m.x, m.z]
    })
    if (s.pace!.phase === 'peak') came = s.pace!.size
  }
  assert.ok(came > 5, `${came} came`)
  assert.equal(jumped, 0, 'in plain view nobody is moved')
})

test('a peak nobody was sent for does not make the next one bigger', async () => {
  const { sim, s } = await setup(8)
  sim.step({ one: {} })
  const { power, peaks } = s.pace!
  sim['director']()['peak'](0)
  fend(sim, 0, 40)
  assert.notEqual(s.pace!.phase, 'peak')
  assert.equal(s.pace!.power, power)
  assert.equal(s.pace!.peaks, peaks)
})

test('the quiet does not run out while they are still fighting', async () => {
  const { sim, s } = await setup(9)
  s.zombies = []
  Object.assign(s.pace!, { phase: 'quiet', since: s.tick, until: s.tick + 60 * 5 })
  for (let i = 0; i < 60 * 30; i++) {
    s.pace!.heat.one = 1.2
    sim.step({ one: {} })
  }
  assert.equal(s.pace!.phase, 'quiet')
  // It drains, and what is left of the rest is theirs.
  let rest = 0
  while (s.pace!.phase === 'quiet' && rest < 60 * 60) {
    sim.step({ one: {} })
    rest++
  }
  assert.ok(rest > 60 * 15 && rest < 60 * 40, `${(rest / 60).toFixed(0)} s`)
  // But not for ever.
  Object.assign(s.pace!, { phase: 'quiet', since: s.tick, until: s.tick + 60 * 5 })
  for (let i = 0; i < 60 * 200 && s.pace!.phase === 'quiet'; i++) {
    s.pace!.heat.one = 1.2
    sim.step({ one: {} })
  }
  assert.notEqual(s.pace!.phase, 'quiet')
})

test('a breach that is due is the next peak: near, routed to them and told of', async () => {
  const { sim, s, p } = await setup(21)
  s.infiltration = true
  s.nextWave = s.hours
  const waves = s.waves,
    first = s.serial,
    news: string[] = []
  let came = 0
  for (let i = 0; i < 60 * 300 && !came; i++) {
    p.hp = 100
    for (const e of sim.step({ one: {} })) if (e.id === 'news') news.push(e.name)
    if (i % 40 === 0) for (const m of sim.active) if (m.alert && far(m, p) < 14) Object.assign(m, { hp: 0, dead: 0.01 })
    if (s.waves < waves) {
      const fresh = s.zombies.filter((m) => Number(m.id.slice(1)) > first)
      came = fresh.length
      assert.ok(fresh.every((m) => far(m, p) < 130 && far(m, p) > 30), 'within reach, and not on top of them')
      assert.ok(fresh.every((m) => !sim.visible({ x: p.x, y: p.y + 1.6, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z })), 'unseen')
      assert.ok(fresh.every((m) => m.alert > 0 && s.pace!.mob.includes(m.id)))
    }
  }
  assert.ok(came > 4, String(came))
  assert.equal(news.length, 1)
  assert.match(news[0], /^More of them are coming in from the (north|south)?-?(east|west)?(, down [A-Z][A-Za-z0-9 ]+)?\.$/)
})

test('a breach nobody can be reached for comes in far off and is not told of', async () => {
  const { sim, s, p } = await setup(22)
  s.infiltration = true
  s.nextWave = s.hours
  // As from the top of a tower.
  sim['director']()['low'] = () => false
  const waves = s.waves
  let news = 0
  for (let i = 0; i < 60 * 60 * 6.5; i++) {
    p.hp = 100
    for (const e of sim.step({ one: {} })) if (e.id === 'news') news++
  }
  assert.equal(s.waves, waves - 1)
  assert.equal(news, 0)
  assert.equal(s.pace!.peaks, 0)
})

test('whoever is held up by a car walks round it, facing the way it goes', async () => {
  const { sim, s, p } = await setup(5, ['one'], 0)
  // Two cars nose to tail across their way, and room on either side.
  for (const x of [-2.4, 2.4]) s.vehicles.push({ ...(await createSim(grid, ['x'])).state.vehicles.find((v) => v.name === 'Sedan')!, id: 'car' + x, x, z: -9, y: 4, yaw: Math.PI / 2, speed: 0 } as never)
  sim['stale'] = true
  const crowd = Array.from({ length: 16 }, (_, i) => sim.spawn(sim.free(((i % 5) - 2) * 1.1, -14 - Math.floor(i / 5) * 1.3, 0.4), '', 'shambler')),
    director = sim['director']()
  Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 9999 })
  sim.step({ one: {} })
  for (const m of crowd) {
    m.alert = 14
    director['join'](m, p, true)
  }
  let moved = 0,
    sideways = 0
  for (let i = 0; i < 60 * 30; i++) {
    const was = crowd.map((m) => [m.x, m.z])
    p.hp = 100
    sim.step({ one: {} })
    crowd.forEach((m, k) => {
      const x = m.x - was[k][0],
        z = m.z - was[k][1],
        l = Math.hypot(x, z)
      // Not what little they jostle one another.
      if (l < 0.02 || l > 0.3 || far(m, p) < 3 || m.attack || m.hit) return
      moved++
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(x, -z) - m.yaw), Math.cos(Math.atan2(x, -z) - m.yaw)))
      if (off > 0.9 && off < 2.3) sideways++
    })
  }
  assert.ok(moved > 800, String(moved))
  assert.ok(sideways / moved < 0.06, `${sideways} of ${moved} went sideways`)
  assert.ok(crowd.filter((m) => far(m, p) < 5).length > 12, 'they got round it')
})

test('a long row of barriers is walked round as well, by the end that is nearer', async () => {
  const { sim, s, p } = await setup(5, ['one'], 0)
  // Posts so near each other that nobody gets between them, and no wall to the map.
  sim.plant(Array.from({ length: 15 }, (_, i) => ({ x: (i - 7) * 0.62, z: -6, r: 0.31 })))
  const row = Array.from({ length: 5 }, (_, i) => sim.spawn(sim.free((i - 2) * 1.5, -8, 0.4), '', 'shambler')),
    director = sim['director']()
  Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 9999 })
  sim.step({ one: {} })
  for (const m of row) {
    m.alert = 14
    director['join'](m, p, true)
  }
  const there = new Set<Zombie>()
  for (let i = 0; i < 60 * 20; i++) {
    p.hp = 100
    sim.step({ one: {} })
    for (const m of row) if (far(m, p) < 2.5) there.add(m)
  }
  assert.equal(there.size, 5, 'all of them got past it')
})

test('a door is beaten on before it gives, and those who come out of it are ones who were about', async () => {
  const { sim, s, p } = await setup(23)
  const heard: string[] = []
  const director = sim['director']()
  fend(sim, 0, 20)
  while (!director['band'].length || !director['way']?.ready) sim.step({ one: {} })
  director['fronts'] = shops
  director['walls'] = { row: table.events[0] }
  Object.assign(s.pace!, { phase: 'build', until: s.tick + 60 * 60 })
  while (director['walls']) director['front'](p)
  const door = director['door']!
  assert.ok(door && !sim.blocked(door.at.x, door.at.z, 0.5))
  assert.ok(far(door.at, p) >= table.events[0].reach[0] && far(door.at, p) <= table.events[0].reach[1])
  s.pace!.phase = 'build'
  s.pace!.until = s.tick + 60 * 60
  director['door'] = { ...door, since: s.tick, give: true }
  const total = s.zombies.length
  let out = 0,
    gave = 0
  for (let i = 0; i < 60 * 25; i++) {
    p.hp = 100
    for (const e of sim.step({ one: {} }))
      if (e.type === 'beast') {
        heard.push(e.name)
        if (e.name === 'door-give') gave = i / 60
      }
    out = Math.max(out, s.pace!.mob.length)
  }
  assert.ok(heard.filter((n) => n === 'door-pound').length >= 6)
  assert.ok(gave >= table.events[0].tell - 0.1 && gave < table.events[0].tell + 0.2, String(gave))
  assert.ok(out > 5, String(out))
  assert.equal(s.zombies.length, total)
  assert.equal(s.pace!.last, 'doors')
})

test('the windows they come out of are in the walls of buildings that stand', () => {
  const read = (file: string) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8')),
    fronts: Record<string, number[][]> = read('../src/data/fronts.json'),
    byId = new Map<string, number[][]>(read('../public/data/world.json').buildings.map((b: { id: string; p: number[][] }) => [b.id, b.p]))
  let all = 0,
    near = 0
  for (const [id, list] of Object.entries(fronts)) {
    const walls = byId.get(id)
    assert.ok(walls, `${id} is gone: run pipeline/fronts.mjs`)
    for (const [X, Z] of list) {
      const off = walls.map(([ax, az], i) => {
        const [bx, bz] = walls[(i + 1) % walls.length],
          t = ((X / 10 - ax) * (bx - ax) + (Z / 10 - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1),
          k = Math.min(1, Math.max(0, t))
        return Math.hypot(X / 10 - ax - k * (bx - ax), Z / 10 - az - k * (bz - az))
      })
      all++
      if (Math.min(...off) < 1.5) near++
    }
  }
  // A few are built out beyond the plan of the house.
  assert.ok(all > 3000 && near > 0.95 * all, `${near} of ${all}`)
})

test('whoever hangs through a shop window comes down from it when the player goes where nobody can follow', async () => {
  const { sim, s, p } = await setup(23)
  const director = sim['director']()
  fend(sim, 0, 20)
  while (director['band'].length < 20 || !director['way']?.ready) sim.step({ one: {} })
  director['fronts'] = shops
  director['walls'] = { row: table.events[0] }
  Object.assign(s.pace!, { phase: 'build', until: s.tick + 60 * 60 })
  while (director['walls']) director['front'](p)
  director['door'] = { ...director['door']!, since: s.tick, give: true }
  for (let i = 0; i < 60 * 7; i++) sim.step({ one: {} })
  const { at, to, front, first } = director['door']!,
    hung = [...first]
  assert.ok(hung.length && hung.every((m) => m.climb > 0))
  // Each in a pane of its own, and none beside the window in the wall.
  const panes = hung.map((m) => Math.round(((m.x - at.x) * -to!.z + (m.z - at.z) * to!.x) / front!.wide))
  assert.equal(new Set(panes).size, hung.length)
  for (const n of panes) assert.ok(n >= -front!.left && n <= front!.right, String(n))
  // On their feet behind a sill that low, where the wall and the glass hide their legs.
  for (const m of hung) assert.ok(m.climb < 0.12 && (m.x - at.x) * to!.x + (m.z - at.z) * to!.z < -1.5, String(m.climb))
  p.inside = 'b0.0'
  for (let i = 0; i < 90; i++) sim.step({ one: {} })
  assert.equal(director['door'], undefined)
  for (const m of hung) assert.ok(!m.climb && !sim.blocked(m.x, m.z, 0.3), `${m.id} is in the wall`)
})

test('nobody is told to hold their fire with one of them after them already', async () => {
  const { sim, s, p } = await setup(31)
  p.z = 24
  const director = sim['director']()
  fend(sim, 0, 25)
  const said = (hunters: number) => {
    const herd = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 20)
    s.pace!.herd = { ids: herd.map((m) => m.id), to: { x: 200, z: 0 }, until: s.tick + 6000, from: s.tick + 6000, say: 'A crowd is coming this way. Stand still and hold your fire.' }
    Object.assign(director, { herdlings: herd, setOff: s.tick - 9999, hunters, herdWay: undefined })
    const from = sim['events'].length
    for (let i = 0; i < 600 && s.pace!.herd?.say; i++) {
      director['setOff'] = s.tick - 9999
      director['pass']([p])
    }
    const word = sim['events'].slice(from).find((e) => e.id === 'news')!.name
    delete s.pace!.herd
    return word
  }
  assert.match(said(0), /Stand still and hold your fire\.$/)
  assert.match(said(2), /^A crowd is coming this way\. Get out of its way\.$/)
  // Nor is one sent then.
  Object.assign(director, { hunters: 1, wish: { row: table.events.find((e) => e.id === 'herd')!, tries: 90 }, herdlings: [] })
  director['pass']([p])
  assert.equal(director['wish'], undefined)
})

test('a herd goes by in view without touching them, unless it is woken', { timeout: 300000 }, async () => {
  let passed = 0
  for (const [seed, shoot] of [[31, false], [32, true]] as const) {
    const { sim, s, p } = await setup(seed)
    // In the street a little way from where another crosses it.
    p.z = 24
    const director = sim['director']()
    fend(sim, 0, 25)
    while (director['band'].length < 40 || !director['way']?.ready) sim.step({ one: {} })
    s.pace!.phase = 'build'
    const row = table.events.find((e) => e.id === 'herd')!
    let ids: string[] = [],
      nearest = Infinity,
      herded = false,
      heard = 0,
      shot = 0,
      seen = 0
    const still = new Map<string, { x: number; z: number }>(),
      paces: number[] = []
    for (let i = 0; i < 60 * 150; i++) {
      if (!ids.length) {
        s.pace!.until = s.tick + 60 * 40
        if (i % 60 === 0 && !s.pace!.herd && !director['plot']) director['wish'] = { row, tries: 90 }
        director['stray'] = s.tick + 9999
        // The strays of the build-up before have been dealt with.
        for (const m of sim.active) if (m.alert) Object.assign(m, { hp: 0, dead: 1 })
      }
      p.hp = 100
      const events = sim.step({ one: {} }),
        told = events.some((e) => e.id === 'news' && /crowd is coming/.test(e.name))
      if (events.some((e) => e.name === 'herd-pass')) heard ||= s.tick
      if (told) {
        assert.ok(s.pace!.herd!.ids.length > 15 && heard && !herded, 'told of when it is there and to be heard, and once')
        herded = true
      }
      // A shot already on its way when they read it brings nobody.
      if (told) shot = s.tick
      if (shot && s.tick === shot + 60) {
        sim.step({ one: { fire: true } })
        assert.ok(s.pace!.herd!.ids.every((id) => !s.zombies.find((m) => m.id === id)!.alert), 'too soon to have heard')
      }
      if (s.pace!.herd && s.pace!.herd.ids.length > 15) {
        ids = s.pace!.herd.ids
        for (const m of s.zombies) if (ids.includes(m.id) && i % 20 === 0) {
          nearest = Math.min(nearest, far(m, p))
          if (sim.visible({ x: p.x, y: p.y + 1.6, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z })) seen++
        }
        // Half of them would be standing about now, or off to a wall, left to themselves.
        const { from, to } = s.pace!.herd
        if (herded && s.tick > from! + 900 && (s.tick - from!) % 120 === 0)
          for (const m of s.zombies) if (ids.includes(m.id) && far(m, to) > 12 && (stands(m, s.tick) || facesWalls(m))) {
            const was = still.get(m.id)
            still.set(m.id, { x: m.x, z: m.z })
            if (was) paces.push(far(m, was) / 2)
          }
        if (shoot && seen > 30) {
          for (const id of ids.slice(0, 12)) s.zombies.find((m) => m.id === id)!.alert = 20
          sim.step({ one: {} })
          assert.equal(s.pace!.herd, undefined)
          assert.equal(s.pace!.phase, 'peak')
          assert.ok(s.pace!.mob.length > 15)
          break
        }
      } else if (ids.length) break
    }
    assert.ok(ids.length > 15, 'a herd set off')
    assert.ok(seen > 30, 'in plain view')
    if (!shoot) {
      // Near enough to be afraid of, and not so near that they are walked into.
      assert.ok(nearest > 8 && nearest < 32, `kept ${nearest.toFixed(0)} m off`)
      assert.ok(s.zombies.every((m) => !m.alert || !ids.includes(m.id)), 'none of them turned round')
      paces.sort((a, b) => a - b)
      assert.ok(paces.length > 20 && paces[Math.floor(paces.length / 4)] > 1.7, `it keeps going: ${paces[Math.floor(paces.length / 4)]} m/s`)
      passed++
    }
  }
  assert.equal(passed, 1)
})

test('rare creatures are brought within reach unseen, one at a time and in turn', async () => {
  const { sim, s, p } = await setup(41)
  const director = sim['director'](),
    players = Object.values(s.players)
  fend(sim, 0, 20)
  while (!director['way']?.ready) sim.step({ one: {} })
  // One of each, asleep at the far end of the map.
  const lobby = sim.access.find((a) => a.name === 'Lobby' && far(a.door, p) > 200)!
  assert.ok(lobby)
  for (const { kind } of table.meet) sim.spawn(kind === 'brood' ? { x: lobby.x, y: lobby.y, z: lobby.z } : sim.free(-600, 700, 1), kind === 'brood' ? lobby.id : '', kind as 'spire')
  for (let i = 0; i < 6; i++) {
    const m = sim.spawn({ x: 5 + i, y: 4, z: 40 })
    Object.assign(m, { hp: 0, dead: 1 })
  }
  sim.step({ one: {} })
  for (const row of table.meet) {
    p.hp = 100
    director['quest'] = undefined
    let tries = 0
    while (!director['bring'](row, p, players) && tries < 90) tries++
    assert.ok(tries < 90, row.kind)
    director['quest'] = undefined
    const m = s.zombies.find((o) => o.id === s.pace!.guest!.id)!
    assert.equal(m.kind, row.kind)
    const at = m.inside ? sim.access.find((a) => a.id === m.inside)!.door : m
    assert.ok(far(at, p) >= Math.min(...row.reach) * 0.7 && far(at, p) <= row.reach[1] * 1.6, `${row.kind} ${far(at, p).toFixed(0)} m off`)
    if (!m.inside) assert.ok(!sim.visible({ x: p.x, y: p.y + 1.6, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z }), row.kind)
    // At the back of the room, where its web is drawn, and not in the doorway.
    else assert.ok(far(m, heart(sim.access.find((a) => a.id === m.inside)!)) < 0.01)
    for (let i = 0; i < 30; i++) sim.step({ one: {} })
    m.hp = 0
    m.dead = 1
    delete s.pace!.guest
  }
  // In turn, none before its time, and afterwards never the same one twice running.
  const pace = s.pace!
  pace.met = {}
  s.tick = 60 * 60 * 3
  assert.deepEqual(director['whose'](), [])
  s.tick = 60 * 60 * 11
  assert.deepEqual(director['whose']().map((r) => r.kind), ['spire', 'howler'])
  s.tick = 60 * 60 * 60
  table.meet.forEach((r, i) => (pace.met[r.kind] = i * 3600))
  const next = director['whose']().map((r) => r.kind)
  assert.equal(next.length, 3)
  assert.ok(!next.includes('brood'))
  // One that finds nowhere to be does not keep the others away for good.
  delete pace.met.gorger
  pace.met.brood = 60 * 60 * 58
  assert.deepEqual(director['whose']().map((r) => r.kind), ['gorger'])
  pace.met.brood = 1
  assert.deepEqual(director['whose']().map((r) => r.kind).sort(), ['brood', 'gorger', 'spire'])
  assert.equal(director['whose']()[0].kind, 'gorger')
  // The first Brood has no turn: it waits for a lobby (tests/danger.test.ts).
  delete pace.met.brood
  assert.ok(!director['whose']().some((r) => r.kind === 'brood'))
})

test('a rare creature that was brought gets to them along the streets, heard before it is there', async () => {
  for (const kind of ['spire', 'howler', 'gorger'] as const) {
    const { sim, s, p } = await setup(41)
    const director = sim['director'](),
      players = Object.values(s.players)
    fend(sim, 0, 20)
    while (!director['way']?.ready) sim.step({ one: {} })
    sim.spawn(sim.free(-600, 700, 1), '', kind)
    for (let i = 0; i < 6; i++) Object.assign(sim.spawn({ x: 5 + i, y: 4, z: 40 }), { hp: 0, dead: 1 })
    sim.step({ one: {} })
    const row = table.meet.find((r) => r.kind === kind)!
    for (let tries = 0; !director['bring'](row, p, players); tries++) assert.ok(tries < 90, kind)
    director['quest'] = undefined
    const m = s.zombies.find((o) => o.id === s.pace!.guest!.id)!,
      off = far(m, p)
    s.pace!.plan = 'rare'
    director['wake'](p)
    let heard = 0,
      last = { x: m.x, z: m.z },
      near = off
    for (let i = 0; i < 60 * 40 && near > 45; i++) {
      p.hp = 100
      for (const e of sim.step({ one: {} })) if (e.type === 'beast' && e.id === m.id) heard ||= far(m, p)
      // Never put anywhere in plain view.
      if (far(last, m) > 1) assert.ok(!sim.visible({ x: p.x, y: p.y + 1.6, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z }), kind)
      last = { x: m.x, z: m.z }
      near = Math.min(near, far(m, p))
    }
    assert.ok(near <= 45, `${kind} set out from ${off.toFixed(0)} m and got to ${near.toFixed(0)} m`)
    assert.ok(heard > 0, kind)
  }
})

test('a Howler and a Gorger show themselves, near and in the open, and come back into sight if they lose the player', async () => {
  for (const kind of ['howler', 'gorger'] as const) {
    const { sim, s, p } = await setup(41)
    const director = sim['director']()
    fend(sim, 0, 20)
    while (!director['way']?.ready) sim.step({ one: {} })
    // Round the corner of a house, forty metres off.
    const m = sim.spawn(sim.free(34, -28, 1), '', kind)
    for (let i = 0; i < 6; i++) Object.assign(sim.spawn({ x: 5 + i, y: 4, z: 40 }), { hp: 0, dead: 1 })
    s.zombies = s.zombies.filter((o) => o === m || o.hp <= 0)
    s.pace!.guest = { id: m.id, kind, since: s.tick }
    s.pace!.plan = 'rare'
    director['wake'](p)
    const eye = { x: p.x, y: p.y + 1.6, z: p.z },
      open = () => {
        const d = far(m, p)
        return [-1.2, 0, 1.2].every((k) => sim.visible(eye, { x: m.x + ((p.z - m.z) / d) * k, y: m.y + 1.5, z: m.z - ((p.x - m.x) / d) * k }))
      },
      shown = (seconds: number) => {
        for (let i = 0; i < seconds * 60; i++) {
          p.hp = 100
          sim.step({ one: {} })
          if (s.pace!.guest?.here && open() && far(m, p) < 27) return i / 60
        }
        return Infinity
      }
    assert.ok(shown(20) < 20, kind)
    // Behind a house again, still after them and none the wiser.
    Object.assign(m, sim.free(34, 32, 1))
    m.alert = 14
    assert.ok(shown(25) < 25, `${kind} stayed behind the house, ${far(m, p).toFixed(0)} m off`)
  }
})

test('a rare creature already after them has the peak to itself', async () => {
  const { sim, s, p } = await setup(12)
  const director = sim['director']()
  fend(sim, 0, 3)
  Object.assign(s.pace!, { phase: 'build', since: s.tick, until: s.tick + 3600, plan: 'mob' })
  const m = sim.spawn(sim.free(p.x + 24, p.z, 1), '', 'gorger')
  m.alert = 20
  sim.step({ one: {} })
  director['creatures'](p)
  assert.equal(s.pace!.phase, 'peak')
  assert.equal(s.pace!.last, 'rare')
  assert.equal(s.pace!.guest?.id, m.id)
  for (let i = 0; i < 60 * 12; i++) {
    p.hp = 100
    sim.step({ one: {} })
  }
  assert.equal(s.pace!.mob.length, 0)
})

test('one of a kind they know, met by chance, does not keep the last of the new ones away', async () => {
  const { sim, s, p } = await setup(12)
  const director = sim['director'](),
    pace = s.pace!
  fend(sim, 0, 3)
  const wait = (kind: string) => {
    pace.rare = s.tick
    s.zombies = s.zombies.filter((m) => m.kind !== kind)
    const m = sim.spawn(sim.free(p.x + 24, p.z, 1), '', kind as 'gorger')
    m.alert = 20
    sim.step({ one: {} })
    delete pace.guest
    pace.phase = 'peak'
    director['creatures'](p)
    m.hp = 0
    return (pace.rare - s.tick) / 3600
  }
  // The first of its kind has its time to itself. Another one like it takes a minute.
  assert.equal(wait('gorger'), table.apart)
  s.tick += 60 * 60
  assert.equal(wait('gorger'), 1)
  s.tick += 60 * 60
  assert.equal(wait('howler'), table.apart)
})

test('its state survives a save, and a run without it is left alone', async () => {
  const { sim, s } = await setup(9)
  fend(sim, 1, 100)
  const json = sim.save()
  const other = await createSim(grid, ['one'])
  other.load(json)
  assert.deepEqual(other.state.pace, JSON.parse(json).state.pace)
  other.step({ one: {} })
  assert.equal(other.state.pace?.phase, s.pace!.phase)
  assert.deepEqual(other.state.pace?.mob, s.pace!.mob)
  const old = await createSim(grid, ['one'])
  for (let i = 0; i < 120; i++) old.step({ one: {} })
  assert.equal(old.state.pace, undefined)
})

test('those who were after them when a run was saved are no new crowd once it is loaded, nor for the friend of a host who left', async () => {
  for (const [phase, on] of (['fade', 'quiet', 'build'] as const).flatMap((phase) => [[phase, 'one'], [phase, 'gone']] as const)) {
    const { sim, s, p } = await setup(3)
    sim.step({ one: {} })
    const some = s.zombies.slice(0, 16)
    ring(sim, p, some, 12, 1.2)
    for (const m of some) m.alert = 9
    Object.assign(s.pace!, { phase, peaks: 1, on, since: s.tick - 60 * 6, until: s.tick + 60 * 20 })
    // Between two counts, and with the last of them some time ago.
    while (s.tick % 30 !== 7) s.tick++
    const other = await createSim(grid, ['one'])
    other.load(sim.save())
    for (let i = 0; i < 60 * 3; i++) {
      other.state.players.one.hp = 100
      other.step({ one: {} })
    }
    assert.ok(other.active.filter((m) => m.hp > 0 && far(m, other.state.players.one) < 45).length > 10, 'they are still there')
    assert.equal(other.state.pace!.phase, phase, on)
    assert.equal(other.state.pace!.peaks, 1)
    assert.equal(other.state.pace!.on, 'one')
  }
})

test('the same number of the same seed gives the same run', async () => {
  const runs = []
  for (let k = 0; k < 2; k++) {
    const { sim, s } = await setup(11)
    fend(sim, 1, 90)
    runs.push(JSON.stringify([s.pace, s.zombies.map((m) => [m.id, m.x, m.z])]))
  }
  assert.equal(runs[0], runs[1])
})

test('streets are named as people say them', () => {
  assert.equal(spell('E 6TH ST'), 'East 6th Street')
  assert.equal(spell('CONGRESS AVE'), 'Congress Avenue')
})

test('a run taken up again leaves time to look about, and goes on otherwise than before', async () => {
  const went = async (seed: number, died: boolean) => {
    const { sim, s, p } = await setup(12)
    fend(sim, 0, 20)
    for (let i = 0; i < 60; i++) sim.step({ one: {} })
    Object.assign(s.pace!, { phase: 'build', plan: 'mob', until: s.tick + 60, power: 1, peaks: 2 })
    again(s, seed, died)
    const from = s.tick,
      power = s.pace!.power
    let quiet = 0
    for (let i = 0; i < 60 * 70; i++) {
      p.hp = 100
      sim.step({ one: {} })
      if (s.pace!.phase !== 'quiet') quiet ||= (s.tick - from) / 60
    }
    return { quiet, power, seed: s.pace!.seed, until: s.pace!.until - s.tick }
  }
  const died = await went(5, true),
    other = await went(6, true),
    left = await went(5, false)
  assert.ok(died.quiet >= 25, `${died.quiet} s`)
  assert.ok(left.quiet >= 17, `${left.quiet} s`)
  assert.ok(died.power < 1 && left.power === 1)
  assert.notEqual(died.seed, other.seed)
  // Kept with a crowd on its way, it is called off: nobody comes back to that.
  const { sim, s, p } = await setup(12)
  const crowd = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 14)
  crowd.forEach((m, i) => {
    sim.relocate(m, sim.free(i ? i - 6 : 2, i ? 40 : 0, 0.4))
    Object.assign(m, { alert: 20, tx: p.x, tz: p.z })
  })
  Object.assign(s.pace!, { phase: 'peak', mob: crowd.map((m) => m.id), size: 14 })
  again(s, 5, true)
  const back = await createSim(grid, ['one'])
  back.load(sim.save())
  const near: number[] = []
  for (let i = 0; i < 60 * 20; i++) {
    back.step({ one: {} })
    near.push(back.state.zombies.filter((m) => m.hp > 0 && m.alert && m.id !== crowd[0].id && far(m, p) < 30).length)
  }
  assert.equal(Math.max(...near), 0, 'after them')
  // An old run has none, and does without.
  assert.doesNotThrow(() => again({ tick: 0 } as never, 1, true))
})

// ---- Who can see one of them go or come ----
// The made-up town is nothing but boxes, so whether a straight line from an eye to
// a body is free can be worked out exactly, with nothing of the game's own in it.
const boxes = grid.buildings.map(({ p: [[x, z]] }) => [x, 4, z, x + 40, 44, z + 40])
const free = (e: Pos, at: Pos) => {
  const from = [e.x, e.y, e.z],
    d = [at.x - e.x, at.y - e.y, at.z - e.z]
  return !boxes.some((box) => {
    let a = 0,
      b = 1
    for (let k = 0; k < 3; k++) {
      const q = [box[k], box[k + 3]].map((v) => (d[k] ? (v - from[k]) / d[k] : v <= from[k] ? -Infinity : Infinity)).sort((x, y) => x - y)
      a = Math.max(a, q[0])
      b = Math.min(b, q[1])
    }
    return a < b
  })
}
const body = [[1.75, 0], [1.3, 0.35], [1.3, -0.35], [1, 0], [0.35, 0]]
const inSight = (p: Pos, at: Pos, points = body) => {
  const e = { x: p.x, y: p.y + 1.62, z: p.z },
    d = far(e, at)
  if (d > 780) return false
  return d < 0.5 || points.some(([up, side]) => free(e, { x: at.x + ((at.z - e.z) / d) * side, y: at.y + up, z: at.z - ((at.x - e.x) / d) * side }))
}
const dice = (n: number) => () => ((n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff)
/** Every one the pacing puts somewhere else, or makes, and who could see it go or come. */
function watched(sim: Simulation, crew: Player[]) {
  const director = sim['director'](),
    step = director.step.bind(director),
    seen: string[] = [],
    told = { moved: 0, seen }
  director.step = (players) => {
    const was = sim.state.zombies.map((m) => ({ m, x: m.x, y: m.y, z: m.z, hp: m.hp }))
    step(players)
    const known = new Set(was.map(({ m }) => m))
    // Nobody walks further than this in a sixtieth of a second.
    for (const { m, hp, ...at } of was)
      if (hp > 0 && Math.hypot(m.x - at.x, m.z - at.z) > 0.13) {
        told.moved++
        for (const p of crew) for (const [how, a] of [['went', at], ['came', m]] as const) if (inSight(p, a)) seen.push(`${sim.state.tick} ${m.id} ${how} ${far(a, p).toFixed(0)} m from ${p.id}`)
      }
    for (const m of sim.state.zombies) if (!known.has(m) && !m.mother) for (const p of crew) if (inSight(p, m)) seen.push(`${sim.state.tick} ${m.id} made ${far(m, p).toFixed(0)} m from ${p.id}`)
  }
  return told
}

test('whether anybody can see a place is judged as it is, from the street, a roof, the air and out of a car', async () => {
  const { sim, s } = await setup(4, ['one', 'two'], 0),
    { one, two } = s.players,
    director = sim['director'](),
    roll = dice(77)
  sim.step({ one: {}, two: {} })
  // One pair of eyes at a time: the other is too far off for any to be drawn.
  Object.assign(two, { x: 2400, z: 2400 })
  director['going'].clear()
  let hidden = 0,
    found = 0,
    late = 0
  for (let k = 0; k < 6000; k++) {
    const way = k % 3
    Object.assign(one, way === 1 ? { x: 30 + (roll() - 0.5) * 38, z: -30 + (roll() - 0.5) * 38, y: 44, roof: 'b0.-1' } : { x: (roll() - 0.5) * 18, z: (roll() - 0.5) * 500, y: way ? 4 + 80 * roll() : 4, roof: '' })
    const at = { x: (roll() - 0.5) * 560, y: 4, z: (roll() - 0.5) * 560 }
    if (sim.blocked(at.x, at.z, 0.4)) continue
    const hid = director['hid'](at)
    // Never hidden where the head, a shoulder or the shins are in plain view.
    if (hid) assert.ok(!inSight(one, at), `${JSON.stringify(at)} from ${one.x},${one.y},${one.z}`)
    // And found wherever all of it is behind a house, with something to spare.
    if (!inSight(one, at, [[1.9, 0], [1.4, 1.2], [1.4, -1.2], [0.2, 0.6], [0.2, -0.6]]) && !inSight({ ...one, x: one.x + 1 }, at) && !inSight({ ...one, x: one.x - 1 }, at)) {
      hidden++
      if (hid) found++
    }
    // Of those just out of sight some would be in view in a moment for one who drives by.
    if (!hid || way) continue
    director['going'].set('one', { x: one.x, z: one.z, u: 0, v: 28 })
    const next = { ...one, z: one.z + 28 * 0.35 }
    if (inSight(next, at)) {
      late++
      assert.ok(!director['hid'](at), 'round the corner in a moment')
    }
    director['going'].clear()
  }
  assert.ok(hidden > 1500 && found / hidden > 0.97, `${found} of ${hidden}`)
  assert.ok(late > 5, String(late))
  // Behind the wall of a house is out of sight from right before it, and a step outside is not.
  Object.assign(one, { x: 0, z: 30, y: 4, roof: '' })
  assert.ok(director['hid']({ x: 11.1, y: 4, z: 30 }) && !director['hid']({ x: 9.4, y: 4, z: 30 }))
  // Each of them counts, also one who lies dead and looks on.
  Object.assign(two, { x: 0, z: 200, y: 4, hp: 0 })
  Object.assign(one, { x: 200, z: 0 })
  assert.ok(!director['hid']({ x: 5, y: 4, z: 150 }))
})

test('whoever comes out of a shop window was in the dark behind it, and walks out of it', async () => {
  const { sim, s, p } = await setup(23, ['one', 'two']),
    two = s.players.two,
    director = sim['director'](),
    idle = { one: {}, two: {} }
  for (let i = 0; i < 60 * 20; i++) sim.step(idle)
  while (director['band'].length < 30 || !director['way']?.ready) sim.step(idle)
  director['fronts'] = shops
  director['walls'] = { row: table.events[0] }
  Object.assign(s.pace!, { phase: 'build', until: s.tick + 60 * 60 })
  while (director['walls']) director['front'](p)
  const door = director['door']!,
    { at, to } = door
  Object.assign(door, { since: s.tick, give: true })
  // One that hung in another window before has to come up to this one as well.
  for (const m of director['band']) director['hung']?.set(m, s.tick - 60 * 60)
  // One on either side of it, both looking.
  const place = sim.free(at.x + to!.x * 5 - to!.z * 6, at.z + to!.z * 5 + to!.x * 6)
  Object.assign(two, place)
  const told = watched(sim, [p, two]),
    last = new Map<Zombie, Pos>(),
    out = new Map<Zombie, number>()
  let gave = 0
  for (let i = 0; i < 60 * 22; i++) {
    p.hp = two.hp = 100
    for (const m of s.zombies) last.set(m, { x: m.x, y: m.y, z: m.z })
    if (sim.step(idle).some((e) => e.type === 'beast' && e.name === 'door-give')) gave = s.tick
    for (const m of s.zombies) {
      if (m.hp <= 0 || far(m, at) > 9) continue
      const w = last.get(m)!,
        // How far before the wall it is, and how far along it from the window.
        off = (a: Pos) => (a.x - at.x) * to!.x + (a.z - at.z) * to!.z + 1.4,
        aside = Math.abs((m.x - at.x) * to!.z - (m.z - at.z) * to!.x)
      if (far(m, w) > 0.13) assert.ok(off(m) < -0.1 && !inSight(p, m) && !inSight(two, m), `${m.id} is there at once, ${off(m).toFixed(2)} m before the wall`)
      else if (off(m) >= 0 && off(w) < 0) {
        assert.ok(aside < 2.3, 'through the glass and not the wall')
        out.set(m, s.tick - gave)
      }
    }
  }
  assert.deepEqual(told.seen, [])
  // As many as before, one on the heels of another, and all of them on their feet.
  const when = [...out.values()].sort((a, b) => a - b)
  assert.ok(when.length >= 12, String(when.length))
  assert.ok(when[0] < 60 && when[when.length - 1] < when.length * 13 + 90, when.join(' '))
  for (const m of out.keys()) if (m.hp > 0) assert.ok(!m.climb && !sim.blocked(m.x, m.z, 0.3), `${m.id} is in the wall`)
})

test('those who leave a lobby after somebody start behind its door and walk out of it, or come round a corner', async () => {
  // By a door in a wall; by one that nothing behind it would hide them; and where there is no corner either:
  // there they wait, and then step out of it one after another, or it would never give at all.
  for (const way of ['door', 'corner', 'none']) {
    const { sim, s, p } = await setup(6)
    const room = sim.access.find((a) => a.name === 'Lobby')!,
      { door } = room,
      director = sim['director']()
    if (way !== 'door') director['doors'].set(room.id, false)
    // How often somebody at the door looks down the street, from everybody's eyes, for a corner.
    let looks = 0,
      asked = false
    const hid = director['hid'].bind(director),
      leaves = director.leaves.bind(director)
    director['hid'] = (...a) => (asked && looks++, way !== 'none' && hid(...a))
    director.leaves = (...a) => {
      asked = true
      const out = leaves(...a)
      asked = false
      return out
    }
    s.zombies = s.zombies.slice(0, 6)
    const pack = [...s.zombies]
    for (const [i, m] of pack.entries()) Object.assign(m, { x: room.x + (i % 3) - 1, y: lobbyY(room, room.z), z: room.z + (i >> 1), inside: room.id, alert: 60 })
    // Right before the door, looking at it.
    const place = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => sim.free(door.x + 9 * Math.sin((k * Math.PI) / 4), door.z + 9 * Math.cos((k * Math.PI) / 4))).find((a) => inSight(a, door))!
    let out = 0,
      stood = Infinity
    const when: number[] = []
    for (let i = 0; i < 60 * (way === 'none' ? 24 : 20); i++) {
      Object.assign(p, place, { hp: 100 })
      const was = new Map(pack.map((m) => [m, { x: m.x, y: m.y, z: m.z, inside: m.inside }]))
      sim.step({ one: {} })
      if (way === 'none' && pack.some((m) => m.inside && !m.speed)) stood = Math.min(stood, i)
      for (const [m, w] of was) {
        if (m.inside || m.hp <= 0) continue
        if (w.inside) {
          out++
          when.push(i)
          if (way === 'none') assert.ok(far(m, door) < 0.5, `${m.id} is ${far(m, door).toFixed(2)} m from the door`)
          else assert.ok(far(m, door) < (way === 'door' ? 5 : 36) && !inSight(p, m), `${m.id} is there at once, ${far(m, door).toFixed(2)} m from the door`)
        } else if (far(m, w) > 0.13) assert.ok(!inSight(p, m) && !inSight(p, w), `${m.id} goes ${far(m, w).toFixed(2)} m in one step`)
      }
    }
    assert.ok(out >= 5, `${way}: ${out}`)
    if (way === 'none') {
      // Each of the six in its turn, and not all of them in every step.
      assert.ok(looks > 60 && looks < (2 * 6 * (when.at(-1)! - stood)) / 15, `${looks} looks in ${when.at(-1)! - stood} ticks`)
      assert.ok(when[0] - stood > 60 * 9.5 && when[0] - stood < 60 * 11, `the first after ${when[0] - stood} ticks`)
      assert.ok(when.every((t, i) => !i || (t - when[i - 1] > 40 && t - when[i - 1] < 90)), when.join(' '))
    }
    for (const m of pack) if (!m.inside && m.hp > 0) assert.ok(!m.climb && !sim.blocked(m.x, m.z, 0.2), `${m.id} is in the wall`)
  }
})

test('a Spire that hangs on a wall comes down from it by itself in plain view, and unseen it is led on', async () => {
  // In view, out of it, and so far off that no way to them is known yet.
  for (const [x, z, shown, most] of [[6, 66, true, 0], [66, 86, false, 1], [126, 186, false, 0]] as const) {
    const { sim, s, p } = await setup(44)
    const director = sim['director']()
    while (!director['way']?.ready) sim.step({ one: {} })
    const m = sim.spawn(sim.free(x, z, 1), '', 'spire'),
      w = wallNear(sim.arena, x, 16, z, 12)!
    Object.assign(m, { x: w.x, z: w.z, yaw: w.yaw, y: 14 - half, alert: 14, beast: Object.assign(makeBeast(m.id), { phase: on.wall }) })
    Object.assign(s.pace!, { phase: 'peak', plan: undefined, last: 'rare', since: s.tick, until: s.tick + 60 * 60, on: 'one', guest: { id: m.id, kind: 'spire', since: s.tick, out: true } })
    assert.equal(inSight(p, m), shown)
    const off = far(m, p)
    let puts = 0
    for (let i = 0; i < 60 * 12; i++) {
      Object.assign(p, { x: 0, y: 4, z: 0, hp: 100 })
      const was = { x: m.x, y: m.y, z: m.z }
      sim.step({ one: {} })
      // Round the corner of a house it swings by a metre; it falls no faster than things do.
      if (Math.hypot(m.x - was.x, m.y - was.y, m.z - was.z) < 1.2) continue
      puts++
      assert.ok(!inSight(p, was) && !inSight(p, m), `from ${was.y.toFixed(1)} m to ${m.y.toFixed(1)} m at once`)
    }
    assert.ok(puts <= most, `put down ${puts} times`)
    if (most) assert.ok(far(m, p) < off - 20, `${far(m, p).toFixed(0)} m off, and ${off.toFixed(0)} m before`)
  }
})

test('a breach that comes in far off waits until nobody has its place in view', async () => {
  const { sim, s, p } = await setup(22)
  const groups: number[][][] = Object.values(districts.waves)
  s.infiltration = true
  s.nextWave = s.hours
  s.waves = groups.length * 4 + groups.indexOf(districts.waves.creek)
  sim['director']()['low'] = () => false
  s.pace!.due = s.tick - 60 * 60 * 6
  const { waves } = s,
    first = s.serial,
    made = () => s.zombies.filter((m) => Number(m.id.slice(1)) > first)
  // On open ground between the two places it may be at, with nothing before either.
  const field = { x: -158, y: 4, z: 381 }
  for (const [x, z] of districts.waves.creek) assert.ok(inSight(field, { x, y: 4, z }))
  for (let i = 0; i < 60 * 12; i++) {
    Object.assign(p, field, { hp: 100 })
    sim.step({ one: {} })
  }
  assert.deepEqual([s.waves, made().length], [waves, 0], 'in plain view')
  let came = 0
  for (let i = 0; i < 60 * 12 && !came; i++) {
    Object.assign(p, { x: 0, y: 4, z: 0, hp: 100 })
    sim.step({ one: {} })
    came = made().length
    for (const m of made()) assert.ok(!inSight(p, m))
  }
  assert.ok(came > 4 && s.waves === waves - 1, String(came))
})

test('in a long run nobody is ever moved out of or into the sight of any player, however many they are', { timeout: 600000 }, async () => {
  const runs: [string[], (p: Player, i: number, t: number) => object][] = [
    [['one'], () => ({})],
    [['one', 'two'], (_, i) => (i ? { x: 5, z: 6 } : {})],
    // Two streets apart; and with one on a roof, one in the air and one who drives up and down.
    [['one', 'two'], (_, i) => (i ? { x: 120, z: 60 } : {})],
    [
      ['one', 'two', 'three', 'four'],
      (_, i, t) => [{}, { x: 48, z: -48, y: 44, roof: 'b0.-1' }, { x: 60 * Math.sin(t / 900), z: 90 * Math.cos(t / 900), y: 70, roof: '' }, { x: 120, z: 200 * Math.sin(t / 700) }][i],
    ],
  ]
  let moved = 0
  for (const [n, [ids, place]] of runs.entries()) {
    const { sim, s } = await setup(31 + n, ids, 260),
      crew = ids.map((id) => s.players[id]),
      told = watched(sim, crew),
      director = sim['director']()
    s.tick = 9 * 3600
    Object.assign(s.pace!, { power: 1.4, until: s.tick + 60 * 20 })
    director['fronts'] = shops
    for (let i = 0; i < 60 * 60 * 4; i++) {
      crew.forEach((p, k) => Object.assign(p, { hp: 100, vy: 0 }, place(p, k, i)))
      // A window whenever it can be, and somebody who holds their own.
      if (s.pace!.phase === 'build' && !director['door'] && !director['walls'] && s.pace!.until - s.tick === 14 * 60) director['walls'] = { row: table.events[0] }
      if (director['door']) director['door'].give = true
      sim.step(Object.fromEntries(ids.map((id) => [id, {}])))
      if (i % 24 === 0)
        for (const p of crew) {
          const m = sim.active.filter((o) => o.hp > 0 && far(o, p) < 22).sort((a, b) => far(a, p) - far(b, p))[0]
          if (m) Object.assign(m, { hp: 0, dead: 0.01 })
        }
    }
    assert.ok(s.pace!.peaks > 1, `${s.pace!.peaks} peaks`)
    moved += told.moved
    assert.deepEqual(told.seen.slice(0, 12), [], `${told.seen.length} of ${told.moved} with ${ids.length}, run ${n}`)
  }
  assert.ok(moved > 60, String(moved))
})

test('a run saved while they come out of a window goes on with them coming out of it', async () => {
  const { sim, s, p } = await setup(23),
    director = sim['director']()
  fend(sim, 0, 20)
  while (director['band'].length < 20 || !director['way']?.ready) sim.step({ one: {} })
  director['fronts'] = shops
  director['walls'] = { row: table.events[0] }
  Object.assign(s.pace!, { phase: 'build', until: s.tick + 60 * 60 })
  while (director['walls']) director['front'](p)
  Object.assign(director['door']!, { since: s.tick, give: true })
  const { at, to } = director['door']!,
    off = (m: Pos) => (m.x - at.x) * to!.x + (m.z - at.z) * to!.z + 1.4,
    within = (all: Simulation) => all.state.zombies.filter((m) => m.hp > 0 && far(m, at) < 5 && off(m) < -0.05)
  for (let i = 0; i < 60 * 20 && !(s.pace!.mob.length > 6 && within(sim).length > 1); i++) sim.step({ one: {} })
  assert.ok(within(sim).length > 1, 'nobody is on the way out of it')
  const other = await createSim(grid, ['one'])
  other.load(sim.save())
  other['director']()['fronts'] = shops
  const left = within(other)
  assert.ok(left.length > 1)
  for (let i = 0; i < 60 * 4; i++) {
    const was = left.map((m) => ({ x: m.x, y: m.y, z: m.z }))
    other.state.players.one.hp = 100
    other.step({ one: {} })
    left.forEach((m, k) => assert.ok(m.hp <= 0 || far(m, was[k]) < 0.13 || !(inSight(other.state.players.one, m) || inSight(other.state.players.one, was[k])), `${m.id} is there at once`))
  }
  for (const m of left) assert.ok(m.hp <= 0 || (off(m) > 0 && !m.climb && !other.blocked(m.x, m.z, 0.3)), `${m.id} is still in there`)
})
