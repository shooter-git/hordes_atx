import { strict as assert } from 'node:assert'
import test from 'node:test'
import table from '../src/data/events.json'
import { again, press } from '../src/pace'
import { styleOf } from '../src/attacks'
import { createSim, type Player, type Role, type Zombie } from '../src/sim'
import { all, facing, far, fend, grid, ring, under } from './blocks'

// What presses somebody harder who does well (docs/pace.md), and from when on.
// What keeps that fair is in tests/fair.test.ts.
const minute = 3600

test('late in a run a crowd that has not touched them is not called off for being there', () => {
  const after = (o: object) => {
    let heat = 0
    for (let i = 0; i < 60 * 30; i++) heat = press(heat, { close: 30, kills: i % 60 ? 0 : 1, ...o })
    return heat
  }
  assert.ok(after({}) > 0.95, 'at first it is')
  assert.ok(after({ ease: 1, power: 0.8 }) > 0.95, 'and for somebody who does badly')
  assert.ok(after({ ease: 1, power: 2 }) < 0.5, String(after({ ease: 1, power: 2 })))
  // A blow is a blow.
  assert.equal(press(0, { damage: 20, close: 1 }), press(0, { damage: 20, close: 1, ease: 1, power: 2 }))
})

test('the first minutes know nothing of it, and a very first run for longer', async () => {
  const { s, p, director } = await under(1.7, 5, ['one'], 8.9)
  director['close'].set('one', 9)
  const now = () => [director['eased'](), director['ripe'](0), director['edge'](p), director.grips('grab', p, Infinity)]
  assert.deepEqual(now(), [0, false, 28, false])
  // For whoever does very well a little sooner, and nobody else.
  s.pace!.power = 3
  assert.ok(director['eased']() > 0.7)
  s.tick = (9 - table.early.by) * minute
  assert.deepEqual([...now(), director['keen']()], [0, false, 28, false, 0])
  s.tick = 12.5 * minute
  assert.deepEqual([...now(), director['keen']()], [1, true, table.letoff.edge[1], true, 1])
  s.truce = 1200
  assert.ok(director['eased']() < 0.3 && !director['ripe'](0))
})

test('whoever does well and has not been badly hurt for a good while is pressed the hardest, until they are', async () => {
  const { s, p, director } = await under(3, 3, ['one'], 14)
  assert.equal(director['bold'](), 1)
  p.hp = 49
  director['feel']([p])
  assert.equal(director['bold'](), 0)
  p.hp = 100
  s.tick += 5 * minute
  assert.ok(director['bold']() > 0 && director['bold']() < 1)
  s.tick += 3 * minute
  assert.equal(director['bold'](), 1)
  s.pace!.power = 1
  assert.equal(director['bold'](), 0, 'nobody else')
})

test('whoever has it easy is pressed harder step by step, and less for a while once badly hurt', async () => {
  const { s, p, director } = await under(1)
  const pace = s.pace!
  const over = (cost: number, size = 20) => {
    Object.assign(pace, { phase: 'fade', since: s.tick - 60 * 30, until: s.tick, cost, size, mob: [] })
    director['fade'](p, [p], 0)
    return pace.power
  }
  assert.equal(over(0), 1.5)
  assert.equal(over(15), 1.5 * 1.25)
  assert.equal(over(50), pace.top, 'some of it back after a crowd that hurt')
  const top = pace.top!
  assert.ok(top < 1.5 && top >= table.scar.low, String(top))
  assert.ok(over(0) > top && over(0) < 2.2, 'and it grows again from there')
  for (let i = 0; i < 9; i++) over(0)
  assert.equal(pace.power, table.power.high)
  assert.ok(over(90) < 2 && over(90) < 1.3)
  // Nobody was sent: it says nothing.
  const was = pace.power
  assert.equal(over(0, 0), was)
  // It is in the save, and a death counts as well.
  const other = await createSim(grid, ['one'])
  other.load(director['sim'].save())
  assert.equal(other.state.pace!.top, pace.top)
  Object.assign(pace, { power: 2.5, top: 3 })
  again(s, 1, true)
  assert.equal(pace.top, pace.power)
  assert.equal(pace.did.hurt, s.tick, 'and what comes of not having been hurt for long begins anew')
})

test('whoever does well is let off later, and nobody with one of them right in their face if that can wait', async () => {
  const { sim, s, p, director } = await under(0.8)
  // Not needed for a long time: a little later.
  assert.equal(director['edge'](p), table.letoff.late)
  s.pace!.did.relief = s.tick - 3 * minute
  assert.equal(director['edge'](p), table.letoff.edge[0])
  s.pace!.power = 2
  assert.ok(director['edge'](p) < table.letoff.edge[0] - 1)
  s.pace!.power = 3
  assert.equal(director['edge'](p), table.letoff.edge[1])
  delete s.pace!.did.relief
  s.pace!.power = 0.8
  // One beside them who has just struck, and time for that to change.
  const [m] = s.zombies
  s.zombies = [m]
  sim.relocate(m, { x: 1.3, y: 4, z: 0 })
  Object.assign(m, { alert: 14, attack: 3 })
  const from = s.tick
  sim.step({ one: {} })
  p.hp = 17
  let gone = 0
  for (let i = 0; i < 60 * 5 && !gone; i++) {
    if (i === 80) sim.relocate(m, { x: 4.5, y: 4, z: 0 })
    m.attack = 3
    sim.step({ one: {} })
    if (s.pace!.did.relief) gone = s.tick - from
  }
  assert.ok(gone > 75 && gone < 90, `after ${gone} ticks`)
})

test('nobody turns their back on someone within arm’s reach: they stare, and go once there is room', async () => {
  const { sim, s, p } = await under(0.8)
  const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 22)
  s.zombies = pack
  ring(sim, p, pack, 1.4, 0.8, 8)
  p.hp = 34
  // Let off not long ago.
  const before = (s.pace!.did.relief = s.tick - 3 * minute)
  let at = 0
  for (let i = 0; i < 60 * 20 && !at; i++) {
    sim.step({ one: {} })
    if (s.pace!.did.relief !== before) at = s.tick
  }
  assert.ok(at && p.hp > 0)
  const near = pack.filter((m) => far(m, p) < table.letoff.stare && m.act === 'heed'),
    { hp } = p
  assert.ok(near.length > 4, `${near.length} right beside them`)
  const backs: string[] = []
  for (let i = 0; i < 60 * 2; i++) {
    sim.step({ one: {} })
    // One look round at what called, half of a second or so.
    if (i > 75) for (const m of near) if (far(m, p) < 3 && facing(m, p) < 0) backs.push(`${m.id} ${i}`)
  }
  assert.deepEqual(backs, [])
  assert.equal(p.hp, hp, 'and none of them strikes')
  assert.ok(near.filter((m) => m.act === 'stare').length > 3)
  // Off down the street: they let them go.
  for (let i = 0; i < 60 * 4; i++) sim.step({ one: { forward: 1, sprint: true } })
  assert.ok(near.every((m) => m.hp <= 0 || !m.alert), 'nobody comes after them')
  assert.equal(p.hp >= hp, true)
})

test('with someone who does well more of them stay, and some come back with a cry', async () => {
  const left = async (power: number, ago = 3) => {
    const { sim, s, p, director } = await under(power, 7)
    const pack = s.zombies.filter((m) => m.kind === 'shambler').slice(0, 20)
    s.zombies = pack
    ring(sim, p, pack, 2, 0.9)
    p.hp = 9
    s.pace!.did.relief = s.tick - ago * minute
    const was = pack.length
    director['relieve'](p, false)
    const stay = pack.filter((m) => m.alert).length,
      turning = director['turning'].map(({ m }) => ({ m, d: far(m, p) }))
    let heard = 0,
      back = 0
    for (let i = 0; i < 60 * 4; i++) {
      p.hp = 100
      for (const e of sim.step({ one: {} })) if (e.name === 'pack-call') heard ||= i
      const n = pack.filter((m) => m.alert && m.roused && !m.trek && !director['staring'].some((o) => o.m === m)).length
      if (n > stay && !back) back = i
    }
    assert.ok(turning.every(({ m, d }) => m.alert > 10 && far(m, p) < Math.max(1.5, d)), 'whoever thinks again comes back')
    return { was, stay, heard, back }
  }
  const weak = await left(0.8),
    strong = await left(3)
  assert.deepEqual([weak.stay, weak.heard, weak.back], [1, 0, 0])
  assert.equal(strong.stay, 2)
  assert.ok(strong.heard && strong.heard <= strong.back + 1, `heard at ${strong.heard}, back at ${strong.back}`)
  assert.ok(strong.back > 60, 'not before a moment has passed')
})

test('a friend is beside the hurt one: they go for the friend, and nobody stands and stares', async () => {
  const ids = ['one', 'two']
  const { sim, s, p } = await under(3, 5, ids)
  Object.assign(s.players.two, { x: 12, z: 0 })
  const some = s.zombies.slice(0, 14)
  s.zombies = some
  ring(sim, p, some, 1.6, 0.6, 5)
  p.hp = 30
  Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 3000, size: 14 })
  for (let i = 0; i < 60 * 12 && !s.pace!.did['relief one']; i++) {
    s.players.two.hp = 100
    sim.step(all(ids))
  }
  assert.ok(s.pace!.did['relief one'])
  assert.equal(s.pace!.phase, 'peak')
  assert.equal(sim['director']()['staring'].length + sim['director']()['turning'].length, 0)
  assert.ok(some.filter((m) => m.alert).length < 5)
})

test('the runners of a crowd wait out of sight, one calls, and then they are all there at once', { timeout: 300000 }, async () => {
  const { sim, s, p, director } = await under(2.4, 3)
  for (const m of s.zombies.slice(0, 60)) m.kind = 'runner'
  while (!director['way']?.ready) sim.step({ one: {} })
  const run = s.zombies.slice(0, 10),
    walk = s.zombies.slice(80, 92)
  s.zombies = [...run, ...walk]
  // The runners come down one street and up another, the walkers along a third.
  run.forEach((m, i) => sim.relocate(m, sim.free(i % 2 ? 60 : -60, (i % 2 ? 40 : -40) + (i - 5) * 2, 0.4)))
  walk.forEach((m, i) => sim.relocate(m, sim.free((i % 4) - 2, 46 + i, 0.4)))
  Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 22, mob: [] })
  for (const m of s.zombies) director['join'](m, p)
  let called = 0,
    waited = 0
  const there: number[] = []
  for (let i = 0; i < 60 * 45; i++) {
    p.hp = 100
    for (const e of sim.step({ one: {} })) if (e.name === 'pack-call') called ||= i
    if (!called) {
      waited = Math.max(waited, run.filter((m) => director['lurking'].has(m)).length)
      assert.ok(!run.some((m) => far(m, p) < 18), 'none of them comes alone')
    }
    run.forEach((m, k) => {
      if (there[k] === undefined && far(m, p) < 6) there[k] = i
    })
  }
  assert.ok(waited > 7, `${waited} wait`)
  const all = there.filter((n) => n !== undefined).sort((a, b) => a - b)
  assert.ok(called && all.length > 7, `${all.length} came`)
  // A second and more to get one's back to something, and then most of them within three.
  assert.ok(all[0] - called > 60 * 1.3, `the first after ${(all[0] - called) / 60} s`)
  assert.ok(all[6] - all[0] < 60 * 3, `seven of them within ${(all[6] - all[0]) / 60} s`)
})

test('one that waits comes nearer behind their back, and stands and stares when they look', { timeout: 300000 }, async () => {
  const { sim, s, p, director } = await under(2.4, 3)
  const m = s.zombies[0]
  m.kind = 'runner'
  // Walkers far off, so that nobody is called yet.
  const walk = s.zombies.slice(80, 92)
  while (!director['way']?.ready) sim.step({ one: {} })
  s.zombies = [m, ...walk]
  sim.relocate(m, sim.free(40, 62, 0.4))
  Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 13, mob: [] })
  director['join'](m, p)
  const go = (seconds: number, yaw: number, o = {}) => {
    for (let i = 0; i < seconds * 60; i++) {
      p.hp = 100
      director['full'] = 0
      sim.step({ one: { yaw, ...o } })
    }
  }
  const eyes = () => sim.visible({ x: p.x, y: p.y + 1.62, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z })
  // They look the other way.
  for (let i = 0; i < 30 && !(eyes() && director['lurking'].has(m)); i++) go(0.5, 0)
  assert.ok(eyes() && director['lurking'].has(m))
  const from = far(m, p)
  go(3, 0)
  assert.ok(far(m, p) < from - 4 && director['lurking'].has(m), `${from}, then ${far(m, p)}`)
  const at = far(m, p),
    yaw = Math.atan2(m.x - p.x, p.z - m.z)
  go(0.6, yaw)
  const { x, z } = m
  go(2, yaw)
  assert.ok(far(m, { x, z }) < 0.1 && m.act === 'stare' && facing(m, p) > 0.9, `${far(m, { x, z })} ${m.act}`)
  assert.ok(at > 18 && !director['freed'].has(m))
  // Nearer than that it calls, whichever tick that happens on.
  for (let i = 0; i < 100 && far(m, p) > 20; i++) go(0.1, yaw, { forward: 1 })
  const near = { x: p.x, y: p.y, z: p.z }
  for (let k = 0; k < 20; k++) {
    Object.assign(p, near)
    sim.relocate(m, sim.free(x, z, 0.4))
    director['freed'].clear()
    director['lurking'].add(m)
    m.act = 'stare'
    go(k / 60, yaw)
    for (let i = 0; i < 90 && !director['freed'].has(m); i++) go(1 / 60, yaw, { forward: 1 })
    assert.ok(director['freed'].has(m) && far(m, p) > 16, `${k} ticks later: ${director['freed'].has(m)}, ${far(m, p)} m`)
  }
})

test('whoever sprints gets away from them, whatever they do, by day and by night', async () => {
  for (const [role, hour] of [['demolitionist', 12], ['demolitionist', 22], ['marksman', 22], ['runner', 22]] as [Role, number][]) {
    const { sim, s, p, director } = await under(3, 5)
    p.role = role
    s.hours = hour
    Object.assign(p, { x: 0, z: 280 })
    const [m] = s.zombies
    m.kind = 'runner'
    s.zombies = [m]
    sim.relocate(m, { x: 0, y: 4, z: 288 })
    Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 1, mob: [] })
    sim.step({ one: {} })
    director['join'](m, p)
    director['freed'].set(m, s.tick)
    for (let i = 0; i < 60; i++) sim.step({ one: { forward: 1, sprint: true } })
    const gap = far(m, p)
    for (let i = 0; i < 60 * 7; i++) sim.step({ one: { forward: 1, sprint: true } })
    assert.ok(m.alert && far(m, p) > gap + 1, `${role} at ${hour}: ${gap.toFixed(1)} m, then ${far(m, p).toFixed(1)}`)
  }
})

test('whoever does well and keeps running finds some of them ahead, heard first', { timeout: 300000 }, async () => {
  const go = async (power: number, hp = 100) => {
    const { sim, s, p, director } = await under(power, 4)
    for (const m of s.zombies.slice(0, 80)) m.kind = 'runner'
    Object.assign(p, { x: 0, z: 200 })
    s.zombies = s.zombies.filter((m) => far(m, p) > 60)
    Object.assign(s.pace!, { phase: 'build', until: s.tick + 1e6 })
    for (let i = 0; i < 60 * 40 && !(director['band'].length > 24 && director['way']?.ready); i++) sim.step({ one: {} })
    // Six behind them, and they run.
    const after = s.zombies.filter((m) => !director['band'].includes(m)).slice(0, 6)
    after.forEach((m, i) => sim.relocate(m, { x: i - 3, y: 4, z: p.z + 9 }))
    Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 6, mob: [] })
    for (const m of after) director['join'](m, p)
    const list = new Set(after)
    let cue: { x: number; z: number } | undefined,
      heard = 0,
      from = 0,
      seen = 0
    for (let i = 0; i < 60 * 14 && p.z > -200; i++) {
      p.hp = hp
      for (const e of sim.step({ one: { forward: 1, sprint: true } }))
        if (e.name === 'pack-call' && !cue && director['cut']) {
          cue = e as unknown as { x: number; z: number }
          heard = s.tick
          from = (p.z - cue.z) / far(cue, p)
        }
      if (cue && !seen && director['mob'].some((m) => !list.has(m) && m.speed > 2 && far(m, p) < 40 && sim.visible({ x: p.x, y: p.y + 1.62, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z }))) seen = s.tick
    }
    return { cue, heard, from, seen, gap: far(cue ?? p, p) }
  }
  const strong = await go(2.6)
  assert.ok(strong.cue && strong.from > 0.3, JSON.stringify(strong))
  assert.ok(!strong.seen || strong.seen > strong.heard, 'heard before it is seen')
  assert.equal((await go(1)).cue, undefined, 'they do no better than most')
  assert.equal((await go(2.6, 40)).cue, undefined, 'they are hurt')
})

test('one that gets hold of somebody hangs on for a moment, and only of somebody who can bear it', async () => {
  const grab = async (o: { power?: number; at?: number; hp?: number; spared?: boolean; alone?: boolean; bold?: boolean; kind?: 'runner' }, each?: (sim: Awaited<ReturnType<typeof under>>['sim'], p: Player, i: number) => void) => {
    const { sim, s, p } = await under(o.power ?? 2, 5, ['one'], o.at)
    const style = o.kind ? 'leap' : 'grab'
    for (const m of s.zombies) if (o.kind) m.kind = o.kind
    const m = s.zombies.find((q) => styleOf(q) === style)!
    m.hp = 5000
    // Others on their way, slow ones.
    const more = o.alone ? [] : s.zombies.filter((q) => q !== m).slice(0, 6)
    more.forEach((q, i) => {
      q.kind = 'crawler'
      q.alert = 14
      sim.relocate(q, { x: i - 3, y: 4, z: 18 })
    })
    s.zombies = [m, ...more]
    sim.relocate(m, { x: 0, y: 4, z: -1.3 })
    Object.assign(m, { alert: 14, yaw: Math.PI, roused: true })
    p.hp = o.hp ?? 100
    if (o.spared) s.pace!.spared = s.tick + 600
    if (!o.bold) s.pace!.did.hurt = s.tick
    let held = 0,
      before = false,
      times = 0,
      hits = 0,
      was = p.hp
    for (let i = 0; i < 60 * 6; i++) {
      sim.step({ one: { forward: p.held ? -1 : 0 } })
      if (p.held) {
        if (!before) times++
        held++
        if (held > 1 && p.hp < was) hits++
        each?.(sim, p, held)
      }
      before = !!p.held
      was = p.hp
    }
    return { held, times, hits, hp: p.hp }
  }
  const plain = await grab({})
  assert.equal(plain.times, 1, 'once, and not again at once')
  assert.ok(plain.held > 80 && plain.held <= 92, `${plain.held} ticks`)
  assert.equal(plain.hits, 0, 'its arms are round them')
  assert.equal((await grab({ kind: 'runner' })).times, 1)
  assert.equal((await grab({ bold: true })).times, 2, 'sooner again for someone unhurt for long')
  for (const [why, o] of Object.entries({ 'does badly': { power: 0.9 }, 'has just begun': { at: 6 }, 'is badly hurt': { hp: 45 }, 'is alone with it': { alone: true }, 'was let go': { spared: true }, 'a runner, and they do well enough only': { power: 1.2, kind: 'runner' as const } })) assert.equal((await grab(o)).times, 0, why)
  // Torn free, or whoever it was is shot.
  const torn = await grab({}, (sim, p, i) => i % 7 === 0 && sim.step({ one: { use: true } }) && void p)
  assert.ok(torn.held < plain.held - 20, `${torn.held} ticks`)
  const shot = await grab({}, (sim, _p, i) => i === 20 && void Object.assign(sim.state.zombies[0], { hp: 0, dead: 0.01 }))
  assert.ok(shot.held < 24, `${shot.held} ticks`)
})

test('just when it seems over they may come again, heard first, and get there', { timeout: 300000 }, async () => {
  const go = async (cost: number, hp: number) => {
    const { sim, s, p, director } = await under(2, 9)
    fend(sim, 0, 1)
    Object.assign(s.pace!, { phase: 'quiet', until: s.tick + 1e6 })
    for (let i = 0; i < 60 * 40 && !(director['band'].length > 20 && director['way']?.ready); i++) sim.step({ one: {} })
    let sent = 0,
      cried = 0,
      near = 0
    for (let k = 0; k < 12 && !sent; k++) {
      Object.assign(s.pace!, { phase: 'peak', since: s.tick - 60 * 30, until: s.tick, cost, size: 20, mob: [], did: { behind: s.tick } })
      director['ebb']()
      if (!director['second']) continue
      for (let i = 0; i < 60 * 45 && s.pace!.phase === 'fade'; i++) {
        p.hp = hp
        for (const e of sim.step({ one: {} })) if (e.name === 'crowd-cry') cried ||= s.tick
        if (s.pace!.mob.length) sent ||= s.tick
        near = Math.max(near, sim.active.filter((m) => m.alert && far(m, p) < 8).length)
      }
    }
    return { sent, cried, near }
  }
  const come = await go(0, 100)
  assert.ok(come.sent && come.cried && come.cried <= come.sent && come.near > 2, JSON.stringify(come))
  assert.equal((await go(50, 100)).sent, 0, 'it cost them enough')
  assert.equal((await go(0, 50)).sent, 0, 'they are hurt')
})

test('the first Brood waits for a lobby and not for its turn', async () => {
  const { sim, s, p } = await under(0.8, 41, ['one'], 5)
  const pace = s.pace!
  fend(sim, 0, 12)
  const lobby = sim.access.find((a) => a.name === 'Lobby' && far(a.door, p) > 200)!
  sim.spawn({ x: lobby.x, y: lobby.y, z: lobby.z }, lobby.id, 'brood')
  const wait = (minutes: number) => {
    s.tick = minutes * minute
    Object.assign(pace, { phase: 'quiet', since: s.tick, until: s.tick + 60 * 90, rare: Infinity, heat: {} })
    for (let i = 0; i < 60 * 40 && !pace.guest; i++) {
      p.hp = 100
      sim.step({ one: {} })
    }
    return pace.guest?.kind
  }
  assert.equal(wait(4), undefined, 'none so early')
  assert.equal(wait(7), 'brood')
  const m = s.zombies.find((o) => o.id === pace.guest!.id)!,
    door = sim.access.find((a) => a.id === m.inside)!.door
  assert.ok(m.inside && far(door, p) > 16 && far(door, p) < 100, `${far(door, p)} m`)
})

test('with all of it the same number gives the same run, and a save in the middle of a wait goes on', { timeout: 300000 }, async () => {
  const play = async () => {
    const { sim, s, director } = await under(2.4, 11)
    for (const m of s.zombies.slice(0, 70)) m.kind = 'runner'
    s.pace!.until = s.tick + 60 * 12
    let text = ''
    fend(sim, 1, 100, () => {
      if (!text && director['lurking'].size > 2) text = sim.save()
    })
    return { end: JSON.stringify([s.pace, s.zombies.map((m) => [m.id, m.x, m.z, m.hp])]), text, power: s.pace!.power }
  }
  const [a, b] = [await play(), await play()]
  assert.equal(a.end, b.end)
  assert.ok(a.text, 'some waited')
  const other = await createSim(grid, ['one'])
  other.load(a.text)
  const o = other.state
  assert.equal(o.pace!.phase, 'peak')
  let came = 0
  for (let i = 0; i < 60 * 40; i++) {
    o.players.one.hp = 100
    other.step({ one: {} })
    came = Math.max(came, other.active.filter((m) => m.alert && far(m, o.players.one) < 6).length)
  }
  assert.ok(came > 5, `${came} came`)
})

// ---- One rule at a time ----

/** A crowd on its way to them, whose runners come down the side streets, with so many walkers and as far off. */
async function crowd(power: number, walkers = 12, off = 46) {
  const run = await under(power, 3),
    { sim, s, p, director } = run
  while (!director['way']?.ready) sim.step({ one: {} })
  const fast = s.zombies.slice(0, 10),
    slow = s.zombies.slice(80, 80 + walkers)
  for (const m of fast) m.kind = 'runner'
  s.zombies = [...fast, ...slow]
  fast.forEach((m, i) => sim.relocate(m, sim.free(i % 2 ? 60 : -60, (i % 2 ? 40 : -40) + (i - 5) * 2, 0.4)))
  slow.forEach((m, i) => sim.relocate(m, sim.free((i % 4) - 2, off + i, 0.4)))
  Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 10 + walkers, mob: [] })
  for (const m of s.zombies) director['join'](m, p)
  /** Plays on until they are let go, and says after how many seconds. */
  const loose = (seconds: number, each?: () => void) => {
    const from = s.tick
    while (s.tick < from + seconds * 60) {
      p.hp = 100
      each?.()
      sim.step({ one: {} })
      if (director['freed'].size) return (s.tick - from) / 60
    }
  }
  return { ...run, fast, slow, loose }
}

test('those who wait go when the walkers have that player busy, or after a while, and the furthest first', { timeout: 300000 }, async () => {
  // Nobody else on the way: a while after they are all there.
  const alone = await crowd(2.4, 0)
  let full = 0
  const after = alone.loose(50, () => (full ||= alone.director['full']))
  assert.ok(after && full && alone.s.tick - full > (table.pack.patience - 1) * 60 && alone.s.tick - full < (table.pack.patience + 2) * 60, `${(alone.s.tick - full) / 60} s after they were there`)
  const { freed, last } = alone.director as unknown as { freed: Map<{ id: string }, number>; last: number },
    way = alone.director['way']!,
    list = [...freed].map(([m, at]) => ({ walk: way.from(m as never), at })).sort((a, b) => b.walk - a.walk)
  assert.ok(list.length > 5 && list[0].walk > list[list.length - 1].walk + 4, JSON.stringify(list))
  assert.ok(list.every((a, i) => !i || a.at >= list[i - 1].at - 1) && list[0].at < list[list.length - 1].at, 'the furthest first')
  assert.ok(list[0].at >= last + table.pack.call * 60 - 1, 'and none before the call is over')
  // Three beside them and nothing in the gun, or as many as make them busy.
  for (const [n, dry] of [[3, true], [table.pack.busy, false]] as const) {
    const b = await crowd(2.4, n, 100)
    let since = 0
    const at = b.loose(40, () => {
      if (b.director['full'] && !since) {
        since = b.s.tick
        b.slow.forEach((m, i) => b.sim.relocate(m, { x: i - 2, y: 4, z: 6 }))
        if (dry) for (const g of b.p.gear) g.ammo = 0
      }
      for (const m of b.slow) m.attack = 3
    })
    assert.ok(at && since && b.s.tick - since < 60 * 5, `${n} beside them: ${(b.s.tick - since) / 60} s`)
  }
  // Some of them held up somewhere: the others don't wait for them for ever.
  const some = await crowd(2.4, 0)
  const stuck = some.fast.slice(0, 5)
  const late = some.loose(table.pack.most + 10, () => stuck.forEach((m, i) => Object.assign(m, some.sim.free(60 + i, 50, 0.4))))
  // They stand still where they wait for the others, so they still have the last
  // corner to come to when they give up on them.
  assert.ok(late && late > table.pack.most - 1 && late < table.pack.most + 5, `${late} s`)
})

test('shot at where it waits, it comes, and the others with it', { timeout: 300000 }, async () => {
  for (const kill of [false, true]) {
    const { sim, s, p, director } = await crowd(2.4, 0)
    let one: Zombie | undefined
    for (let i = 0; i < 60 * 20 && !one; i++) {
      p.hp = 100
      director['full'] = 0
      sim.step({ one: {} })
      if (director['lurking'].size > 5) one = [...director['lurking']][0]
    }
    assert.ok(one && !director['freed'].size)
    one.hp = 60
    sim['damage'](one, p, kill ? 200 : 10, 'body', 'Pistol', p)
    let calls = 0
    for (let i = 0; i < 12; i++) for (const e of sim.step({ one: {} })) if (e.name === 'pack-call') calls++
    assert.ok(director['freed'].size > 3, `${director['freed'].size} of them`)
    assert.equal(calls, 1)
    // Whoever is dead calls nobody a second time.
    director['freed'].clear()
    for (let i = 0; i < 60; i++) for (const e of sim.step({ one: {} })) if (kill && e.name === 'pack-call') calls++
    assert.equal(calls, 1)
    assert.ok(s.pace)
  }
})

test('one call is one arrival: there is time before the next, and those who come back call once', { timeout: 300000 }, async () => {
  const { s, director, loose } = await crowd(2.4, 0)
  // Somebody has just called from elsewhere.
  let since = 0
  const at = loose(60, () => {
    if (director['full'] && !since) {
      since = s.tick
      director['full'] = s.tick - 60 * 60
      director['sounded'] = s.tick
    }
  })
  assert.ok(at && s.tick - since > table.pack.apart * 60 - 7, `${(s.tick - since) / 60} s later`)
  // Let off by a strong crowd: several think again, a moment apart.
  const b = await under(3, 7),
    pack = b.s.zombies.filter((m) => m.kind === 'shambler').slice(0, 24)
  b.s.zombies = pack
  ring(b.sim, b.p, pack, 4, 0.9)
  b.p.hp = 9
  b.s.pace!.did.relief = b.s.tick - 3 * minute
  b.director['relieve'](b.p, false)
  const again = b.director['turning'].map((o) => o.m)
  assert.ok(again.length > 2)
  let calls = 0
  for (let i = 0; i < 60 * 4; i++) {
    b.p.hp = 100
    for (const e of b.sim.step({ one: {} })) if (e.name === 'pack-call') calls++
  }
  assert.equal(calls, 1)
  assert.ok(again.filter((m) => m.alert && !m.trek).length > 2, 'and all of them come')
})

test('whoever does very well has them faster than they run by themselves, and nobody else', async () => {
  const quickest = async (power: number) => {
    const { sim, s, p, director } = await under(power, 5)
    const [m] = s.zombies
    m.kind = 'runner'
    s.zombies = [m]
    sim.relocate(m, { x: 0, y: 4, z: 60 })
    Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 1, mob: [] })
    sim.step({ one: {} })
    director['join'](m, p)
    director['freed'].set(m, s.tick)
    let most = 0
    for (let i = 0; i < 60 * 5; i++) {
      sim.step({ one: {} })
      if (m.act !== 'burst') most = Math.max(most, m.speed)
    }
    return most
  }
  const [fast, plain] = [await quickest(3), await quickest(1.2)]
  assert.ok(plain < 5.7 && fast > plain + 1, `${plain.toFixed(1)} and ${fast.toFixed(1)} m/s`)
})

test('running away, they never meet the same twice in a row, and only with a crowd behind them', async () => {
  const { s, p, director } = await under(3, 4)
  const met: { how: string; at: number; cue: string; run: number }[] = [],
    spot = { x: 0, y: 4, z: -40, walk: 40 }
  let cue = ''
  const behind = s.zombies.splice(0, 6)
  behind.forEach((m, i) => Object.assign(m, { x: i, z: 9, alert: 14 }))
  Object.assign(director, {
    gather() {},
    scout: () => (director['spots'] = [spot]),
    draw: (n: number, runners: number) => Array.from({ length: n }, (_, i) => ({ id: 'q' + i, kind: i < n * runners ? 'runner' : 'shambler' })),
    send: (list: { kind: string }[]) => met.push({ how: director['cut']!, at: s.tick, cue, run: list.filter((m) => m.kind === 'runner').length / list.length }),
    band: Array(30).fill(behind[0]),
  })
  director['sim'].arena.cue = (name: string) => void (cue = name)
  const go = (seconds: number, speed = 7) => {
    const n = met.length
    for (let i = 0; i < seconds * 60; i++) {
      s.tick++
      p.speed = speed
      director['intercept'](p, [p])
    }
    return met.length - n
  }
  director['mob'] = behind.slice(0, 4)
  assert.equal(go(30), 0, 'four are no crowd')
  director['mob'] = behind
  p.hp = table.cut.least - 1
  assert.equal(go(30), 0, 'they are hurt')
  p.hp = 100
  assert.equal(go(30, 5), 0, 'they are not running')
  assert.ok(go(60 * 9) > 12)
  assert.deepEqual([...new Set(met.map((m) => m.how))].sort(), ['ahead', 'bar', 'side'])
  met.forEach((m, i) => {
    assert.ok(!i || (m.how !== met[i - 1].how && m.at - met[i - 1].at >= table.pack.apart * 60), `${m.how} after ${met[i - 1]?.how}`)
    // Runners call, and walkers who bar the way are heard as a crowd is.
    assert.equal(m.cue, m.how === 'bar' ? 'crowd-cry' : 'pack-call')
    assert.ok(m.how === 'bar' ? m.run === 0 : m.run > 0.6)
  })
})

test('those they run into come into sight in front of them or out of a side street, and not close by', { timeout: 300000 }, async () => {
  const seen: { how: string; d: number; front: number }[] = []
  for (const how of ['ahead', 'side', 'bar'] as const)
    for (const seed of [4, 8]) {
      const { sim, s, p, director } = await under(3, seed)
      for (const m of s.zombies.slice(0, 80)) m.kind = 'runner'
      Object.assign(p, { x: 0, z: 230 })
      s.zombies = s.zombies.filter((m) => far(m, p) > 60)
      Object.assign(s.pace!, { phase: 'build', until: s.tick + 1e6 })
      for (let i = 0; i < 60 * 40 && !(director['band'].length > 24 && director['way']?.ready); i++) sim.step({ one: {} })
      const after = s.zombies.filter((m) => !director['band'].includes(m)).slice(0, 6)
      after.forEach((m, i) => sim.relocate(m, { x: i - 3, y: 4, z: p.z + 9 }))
      Object.assign(s.pace!, { phase: 'peak', last: 'mob', since: s.tick, until: s.tick + 60 * 55, size: 6, mob: [] })
      for (const m of after) director['join'](m, p)
      let first = false
      for (let i = 0; i < 60 * 40 && p.z > -230 && !first; i++) {
        p.hp = 100
        // The other two have no turn.
        if (!director['cut']) {
          director['next'] = how
          if (!director['flight']) director['flight'] = s.tick
        }
        sim.step({ one: { forward: 1, sprint: true } })
        for (const m of director['mob'])
          if (!first && !after.includes(m) && far(m, p) < 90 && sim.visible({ x: p.x, y: p.y + 1.62, z: p.z }, { x: m.x, y: m.y + 1.4, z: m.z })) {
            first = true
            seen.push({ how: director['cut']!, d: far(m, p), front: (p.z - m.z) / far(m, p) })
          }
      }
    }
  assert.ok(seen.length > 4, JSON.stringify(seen))
  // By then they have run on a little, so that some come out of a street beside them.
  for (const { how, d, front } of seen) assert.ok(d > 16 && (d > 60 || front > 0), `${how}: ${d.toFixed(1)} m off, ${front.toFixed(2)} ahead`)
})

/** Runs a build-up out for somebody of whom so much lies open, and says when, how many and from where they come. */
async function comes(power: number, open: number, seed = 9) {
  const { sim, s, p, director } = await under(power, seed)
  let sent: { at: number; from: number[]; n: number; sides: number; open: boolean } | undefined
  const { send } = director as unknown as { send: (...a: unknown[]) => void }
  Object.assign(director, {
    open360: () => open,
    send(list: unknown[], at: { x: number; z: number }[], q: unknown, wide = false) {
      if (s.pace!.phase === 'build') sent = { at: s.tick, from: at.map((a) => far(a, p)), n: list.length, sides: at.length, open: wide }
      send.call(director, list, at, q, wide)
    },
  })
  Object.assign(s.pace!, { phase: 'quiet', until: s.tick + 60 * 25 })
  fend(sim, 0, 26)
  Object.assign(s.pace!, { phase: 'build', since: s.tick, until: s.tick + 60 * 11, plan: 'mob' })
  director['stray'] = s.tick + 1e6
  const due = s.tick + 60 * 11
  for (let i = 0; i < 60 * 45 && !sent; i++) {
    p.hp = 100
    sim.step({ one: {} })
  }
  assert.ok(sent, 'they came')
  return { ...sent, late: (sent.at - due) / 60 }
}

test('a place is no good for heading them off if whoever comes from it would be seen close by or behind them', async () => {
  const { p, director } = await under(3)
  Object.assign(p, { x: 0, z: 0 })
  const comes = (x: number, z: number) => {
    const spot = { x, y: 4, z, walk: 90 }
    director['spots'] = []
    director['ghost'] = { spot, steps: 0, best: 90, body: director['spirit'](spot), ahead: { going: 0, sight: [0.6, 1] } }
    director['walk']({ next: () => p, from: () => 80 } as unknown as Parameters<(typeof director)['walk']>[0], p)
    return director['spots'].length
  }
  assert.equal(comes(0, -40), 1, 'ahead of them')
  assert.equal(comes(0, -17), 0, 'ahead, but close by')
  assert.equal(comes(0, 40), 0, 'behind them')
})

test('a crowd waits a little for them to come into a street, and then comes from as near as ever', { timeout: 300000 }, async () => {
  const street = await comes(1.5, 0.5),
    lawn = await comes(1.5, 1),
    weak = await comes(0.8, 1)
  assert.ok(street.late < 11.5 && weak.late < 11.5, `${street.late} s and ${weak.late} s`)
  assert.ok(lawn.late > table.narrow.wait && lawn.late < table.narrow.wait + 11.5, `${lawn.late} s`)
  for (const c of [street, lawn, weak]) assert.ok(!c.open && Math.max(...c.from) < 90, JSON.stringify(c))
  // A street between houses is one, and a lawn is none.
  const { sim, p, director } = await under(1)
  const lie = (x: number, z: number) => {
    Object.assign(p, { x, z })
    director['way'] = director['coming'] = undefined
    for (let i = 0; i < 900 && !director['way']; i++) sim.step({ one: {} })
    return director['open360'](p)
  }
  assert.ok(lie(0, 31) < table.narrow.open, 'between houses')
  assert.ok(lie(0, 600) > table.narrow.open, 'on a lawn')
})

test('they come from two sides for someone who does well, from one at first for the others', { timeout: 300000 }, async () => {
  assert.equal((await comes(0.8, 0)).sides, 1)
  assert.ok((await comes(2.6, 0)).sides > 1)
})

/** A crowd that is due, with these places for it to come from: when it is heard and when it sets off, in ticks after that, and from where. */
async function due(power: number, spots: { x: number; z: number }[], each: (i: number, director: Awaited<ReturnType<typeof under>>['director']) => void) {
  const { s, p, director } = await under(power),
    pace = s.pace!
  let heard = -1,
    sent = -1,
    from: { x: number; z: number }[] = []
  Object.assign(pace, { phase: 'build', plan: 'mob', since: s.tick, until: s.tick })
  Object.assign(director, { gather() {}, scout() {}, open360: () => 0, stray: Infinity, spots: spots.map((a) => ({ ...a, y: 4, walk: 60 })), send: (_: unknown, at: typeof from) => (from = at) })
  director['sim'].arena.cue = (name: string) => void (name === 'crowd-cry' && heard < 0 && (heard = i))
  let i = 0
  for (; i < 60 * 60 && sent < 0; i++) {
    each(i, director)
    director['build'](p, [p], pace.until - s.tick)
    if (pace.phase === 'peak') sent = i
    s.tick++
  }
  return { heard, sent, from }
}
const [east, west, ahead] = [{ x: 60, z: -30 }, { x: -60, z: 30 }, { x: 0, z: -40 }]

test('with one side found a crowd waits a little for the second, but only for someone who does well', async () => {
  const none = () => {}
  assert.equal((await due(0.8, [east], none)).heard, 0)
  assert.equal((await due(2.6, [east, west], none)).heard, 0)
  assert.equal((await due(2.6, [east], none)).heard, 60 * 7, 'and not for ever')
  const late = await due(2.6, [east], (i, director) => void (i === 60 * 3 && director['spots'].push({ ...west, y: 4, walk: 60 })))
  assert.deepEqual([late.heard, late.from.length], [60 * 3, 2])
})

test('the clock stands still while a crowd waits for them to come into a street, and it looks at its places again', async () => {
  const from = [ahead, east, west],
    street = await due(1.5, from, () => {}),
    lawn = await due(1.5, from, (i, director) => Object.assign(director, { open360: () => +(i < 60 * 9) }))
  assert.equal(street.from.length, 3)
  assert.equal(lawn.heard, 60 * 9)
  assert.ok(lawn.sent - lawn.heard > 60 * 3, `set off ${lawn.sent - lawn.heard} ticks after they were heard`)
  assert.equal(lawn.sent - lawn.heard, street.sent - street.heard, 'as long as in a street')
  assert.deepEqual(lawn.from.map((a) => a.x), [east.x, west.x], 'nobody comes from where they can be seen by now')
})

test('while a crowd is upon them more are gathered to head them off, and for nobody who does no better than most', async () => {
  const gathered = async (power: number) => {
    const { sim, s, director } = await under(power)
    Object.assign(director, { ebb() {} })
    Object.assign(s.pace!, { phase: 'peak', since: s.tick, until: s.tick + 60 * 55 })
    for (let i = 0; i < 60 * 12; i++) sim.step({ one: {} })
    assert.equal(s.pace!.phase, 'peak')
    return director['band'].length
  }
  assert.equal(await gathered(1), 0)
  assert.ok((await gathered(2.6)) > 20)
})

test('for someone who does well it is not more of them but others, and never without end', async () => {
  const { s, director } = await under(3)
  const size = (power: number) => ((s.pace!.power = power), director['usual']())
  assert.ok(size(3) < size(1) * 1.25 && size(3) > size(0.6), `${size(0.6)}, ${size(1)}, ${size(3)}`)
  s.pace!.power = 0.8
  assert.ok(director['runners']() < 0.35)
  s.pace!.power = 3
  assert.ok(director['runners']() > 0.8)
  // Late in a long run, four together, at night, with the biggest hordes there are.
  s.pace!.peaks = 30
  s.setup!.horde = 'apocalypse'
  s.hours = 23
  for (const id of ['b', 'c', 'd']) s.players[id] = { ...s.players.one, id }
  for (let i = 0; i < 40; i++) assert.ok(director['size']() <= 50 && director['size']() > 30)
})

test('the first of a kind has the street to itself, the next brings a crowd, and a Howler calls its own', async () => {
  const wake = async (kind: 'spire' | 'howler', power: number, before: boolean) => {
    const { sim, s, p, director } = await under(power, 5)
    const m = sim.spawn({ x: 0, y: 4, z: -50 }, '', kind)
    s.pace!.guest = { id: m.id, kind, since: s.tick }
    if (before) s.pace!.did['woke ' + kind] = s.tick - 9 * minute
    sim.step({ one: {} })
    director['wake'](p)
    return director['late']
  }
  assert.equal(await wake('spire', 1.2, false), 0)
  assert.ok((await wake('spire', 1.2, true)) > 5)
  assert.ok((await wake('spire', 2.6, false)) > 5, 'whoever does very well has both')
  assert.equal(await wake('spire', 0.8, true), 0)
  assert.equal(await wake('howler', 2.6, false), 0)
})

test('only whoever does well hears them come again, and only after one that cost little', async () => {
  const push = async (power: number, cost: number) => {
    let n = 0
    for (let seed = 1; seed < 13; seed++) {
      const { s, director } = await under(power, seed)
      Object.assign(s.pace!, { phase: 'peak', cost })
      director['ebb']()
      if (director['second']) n++
    }
    return n
  }
  assert.equal(await push(1.1, 0), 0)
  assert.ok((await push(1.6, 0)) > 6)
  assert.equal(await push(1.6, 31), 0)
})

test('those who come late in a peak run as often as the first for someone who does well', async () => {
  for (const [power, swift] of [[1, 0.3], [2.6, table.mob.swift]]) {
    const { s, p, director } = await under(power, 5),
      asked: number[] = []
    director['peak'](30)
    director['late'] = 9
    director['queue'] = []
    director['scout'] = () => void (director['spots'] = [{ x: 0, y: 4, z: 90, walk: 90 }])
    director['draw'] = (_, share) => (asked.push(+share!.toFixed(3)), [])
    s.tick += 60 * 10
    director['high'](p, [p], 60 * 20)
    assert.deepEqual(asked, [swift])
  }
})

test('a shot carries less far in a build-up and a peak as well, but for the first minutes', async () => {
  const [build, peak] = table.hush,
    less = 1 - table.dulled
  // Less far still for whoever does well: it is not their own noise that is to bring the next of them.
  for (const [at, power, first, then] of [[5, 1, undefined, undefined], [14, 1, build, peak], [14, 2.6, build! * less, peak! * less]] as const) {
    const { s, director } = await under(power, 5, ['one'], at)
    s.pace!.plan = 'mob'
    director['peak'](12)
    assert.equal(s.pace!.lull, then)
    delete s.pace!.lull
    Object.assign(s.pace!, { phase: 'quiet', since: s.tick, until: s.tick })
    director['sim'].step({ one: {} })
    assert.equal(s.pace!.phase, 'build')
    assert.equal(s.pace!.lull, first)
  }
})

test('for someone who does well a noise has to bring more of them to be the peak, and all of them come at a trot', async () => {
  const peak = async (power: number, share: number) => {
    const { s, p, director } = await under(power, 5)
    Object.assign(s.pace!, { phase: 'build' })
    director['fresh'] = true
    director['called'] = s.zombies.slice(0, Math.max(10, Math.round(director['usual']() * share)))
    director['heed'](p)
    return s.pace!.phase === 'peak'
  }
  assert.equal(await peak(0.8, 0.7), true)
  assert.equal(await peak(3, 0.7), false)
  assert.equal(await peak(3, 1.15), true)
  const trot = async (power: number) => {
    const { sim, slow, p } = await crowd(power, 8, 60)
    let most = 0
    for (let i = 0; i < 60 * 3; i++) {
      p.hp = 100
      sim.step({ one: {} })
      most = Math.max(most, ...slow.map((m) => sim['haste'].get(m) ?? 0))
    }
    return most
  }
  const [plain, keen] = [await trot(0.8), await trot(3)]
  assert.ok(plain > 1.2 && keen > plain + 0.8, `${plain} and ${keen}`)
})

test('a crowd has as many runners in it as it was asked for, wherever they stand among those gathered', async () => {
  const { s, director } = await under(1.6, 20, ['one'], 90)
  const all = s.zombies.slice(0, 72)
  /** So many walkers gathered first and so many runners after them, and what is taken of them. */
  const take = (walkers: number, runners: number, n: number, share: number) => {
    s.zombies = all.slice(0, walkers + runners)
    s.zombies.forEach((m, i) => Object.assign(m, { kind: i < walkers ? 'shambler' : 'runner', hp: 20, alert: 0 }))
    director['band'] = [...s.zombies]
    const got = director['draw'](n, share)
    assert.equal(director['band'].length, walkers + runners - got.length)
    return [got.length, got.filter((m) => m.kind === 'runner').length]
  }
  assert.deepEqual(take(26, 46, 22, 0.8), [22, 18])
  assert.deepEqual(take(26, 46, 30, 0.3), [30, 9])
  assert.deepEqual(take(60, 8, 30, 0.9), [30, 8], 'all there are, and walkers for the rest')
  assert.deepEqual(take(6, 40, 20, 0), [20, 14], 'short of walkers')
  assert.deepEqual(take(26, 5, 12, 1), [5, 5], 'a pack is runners or nobody')
})
