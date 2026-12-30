import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { shelf } from '../src/ats/shelf'
import { fatten, pack, thin, thinning, unpack } from '../src/checkpoint'
import { calm, doomed, Keeper } from '../src/keeper'
import { newPace } from '../src/pace'
import { checkpoint, entryOf, list, newRun, open, placeFor, put, take, type Where } from '../src/saves'
import { createSim, type Simulation, type Zombie } from '../src/sim'
import { auto, store } from '../src/store'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const ways = { ...store }
// A browser's own storage, with only so much room in it.
function browser(room = Infinity) {
  const kept = new Map<string, string>()
  Object.assign(store, ways)
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem(k: string, v: string) {
        let used = v.length
        for (const [o, t] of kept) if (o !== k) used += t.length
        if (used > room) throw new Error('QuotaExceededError')
        kept.set(k, v)
      },
    },
  })
  return kept
}
/** Someone standing in an empty street, as far as the keeper looks. */
function street() {
  const p = { id: 'p', x: 0, y: 0, z: 0, yaw: 0, hp: 100, hurt: 0, vy: 0, inside: '', roof: '', vehicle: '', speed: 0, kills: 3, gear: [{ name: 'Pistol', ammo: 9, reserve: 0 }] }
  const s = { tick: 0, hours: 17.7, remaining: 90, won: false, zombies: [], vehicles: [], players: { p } }
  const sim = { state: s, active: [] as Partial<Zombie>[], blocked: () => false, save: () => JSON.stringify({ version: 1, state: s }) }
  return { p, s: s as typeof s & { saved?: string; guests?: unknown[] }, sim: sim as unknown as Simulation & { active: Partial<Zombie>[] } }
}
const tickOf = async (text: string) => (JSON.parse(await open(text)) as { state: { tick: number } }).state.tick
const minute = 3600
const held = (keeper: Keeper) => keeper.note?.tick

test('a checkpoint is a tenth of a save and gives the same run back', { timeout: 600000 }, async () => {
  const sim = await createSim(world, ['p'], 'clearer', { start: 'congress', horde: 'outbreak' })
  sim.sight = 240
  for (let i = 0; i < 240; i++) sim.step({ p: { fire: i % 60 === 0, yaw: sim.state.players.p.yaw } })
  const s = sim.state,
    all = s.zombies,
    whole = sim.save()
  const text = thin(s, () => sim.save())
  assert.equal(s.zombies, all, 'the run itself is as it was')
  assert.equal(sim.save(), whole)
  const small = await pack(text, { at: 1766600000000, hours: s.hours, left: s.remaining })
  assert.ok(small.length < whole.length / 7, `${small.length} of ${whole.length}`)
  // Beside the biggest save a phone has room for: about 2.6 million characters in all.
  assert.ok(small.length < 300_000)

  const back = await createSim(world, ['p'])
  back.load(await unpack(small))
  const was = JSON.parse(whole).state,
    is = JSON.parse(back.save()).state
  for (const k of Object.keys(was)) if (k !== 'zombies') assert.deepEqual(is[k], was[k], k)
  assert.equal(is.zombies.length, was.zombies.length)
  const by = new Map((is.zombies as Zombie[]).map((m) => [m.id, m]))
  for (const m of was.zombies as Zombie[]) {
    const o = by.get(m.id)!
    assert.ok(Math.hypot(m.x - o.x, m.y - o.y, m.z - o.z) < 0.02, m.id)
    assert.deepEqual([o.kind, o.hp, o.inside, o.roof, o.look, o.dead > 0], [m.kind, m.hp, m.inside, m.roof, m.look, m.dead > 0], m.id)
    // Whoever was after someone still is.
    if (m.alert) assert.equal(o.alert, m.alert)
  }
  back.sight = 240
  for (let i = 0; i < 60; i++) back.step({ p: {} })
  // A save from before they were packed is read as it always was.
  assert.equal(await unpack(whole), whole)
  assert.equal(fatten(whole), whole)

  // Written down a little at a time, with the run going on all the while.
  const pieces: string[] = []
  let meant = '',
    steps = 0
  for (const piece of thinning(s, () => (meant = JSON.stringify({ tick: s.tick, players: s.players, left: s.remaining, up: all.filter((m) => m.hp > 0).length, ids: all.map((m) => m.id) }), sim.save()))) {
    pieces.push(piece)
    if (++steps % 8 === 0) sim.step({ p: { fire: true, forward: 1 } })
  }
  assert.ok(steps > 150, 'in many pieces: ' + steps)
  const then = JSON.parse(fatten(pieces.join(''))).state as typeof s
  assert.ok(s.tick > then.tick, 'the run went on meanwhile')
  assert.deepEqual({ tick: then.tick, players: then.players, left: then.remaining, up: then.zombies.filter((m) => m.hp > 0).length, ids: [...then.zombies.map((m) => m.id)].sort() }, { ...JSON.parse(meant), ids: JSON.parse(meant).ids.sort() })
  assert.throws(() => [...thinning(s, () => sim.save(), () => false)])
  assert.equal(s.zombies.length, all.length)
})

test('the run keeps itself at quiet moments, and holds what it kept for the end', async () => {
  const kept = browser(),
    { p, s, sim } = street(),
    keeper = new Keeper(),
    write = () => sim.save()
  const go = async (tick: number, leaving = false) => {
    s.tick = tick
    keeper.keep(sim, 'p', write, leaving)
    await keeper.finish()
    return held(keeper) === tick
  }
  keeper.begin()
  assert.equal(await go(0), false, 'nothing to go back to yet')
  assert.equal(await go(minute / 2), false)
  assert.equal(await go(2 * minute), true)
  assert.deepEqual([checkpoint()?.tick, checkpoint()?.where, checkpoint()?.kills, list('solo').length], [2 * minute, 'solo', 3, 0], 'in a place of its own, on neither list')
  assert.equal(await go(3 * minute), false, 'no oftener than every minute and a half')
  assert.equal(await go(3 * minute, true), true, 'but on leaving')
  // Hurt, chased, in mid-air: the one before is better.
  for (const bad of [{ hp: 49 }, { hurt: 2 }, { vy: 4 }]) {
    const was = { ...p }
    Object.assign(p, bad)
    assert.equal(await go(5.5 * minute), false, JSON.stringify(bad))
    assert.equal(await go(5.5 * minute, true), false, 'nor on leaving: ' + JSON.stringify(bad))
    Object.assign(p, was)
  }
  // On leaving, after three minutes without, a fight will do. The end of one won't.
  p.hp = 49
  assert.equal(await go(6.5 * minute, true), true)
  p.hp = 20
  assert.equal(await go(20 * minute, true), false)
  p.hp = 49
  assert.equal(await go(21 * minute), false)
  assert.equal(await tickOf(keeper.text(true)), 6.5 * minute)
  // Won: nothing to go back to.
  p.hp = 100
  // After five minutes with nothing better, ten seconds in which nothing has
  // touched them are enough, and half a minute in the midst of those who can't get at them.
  sim.active.push(...Array.from({ length: 6 }, (_, i) => ({ id: 'e' + i, x: 1, y: -3, z: 2, hp: 1, alert: 1, inside: '' })))
  p.hurt = 1
  assert.equal(await go(22 * minute), false)
  p.hurt = 0
  assert.equal(await go(22 * minute + 12 * 60), false)
  // Not up in the air, however long it takes.
  Object.assign(p, { vehicle: 'balloon' })
  sim.state.vehicles.push({ id: 'balloon', x: 0, y: 90, z: 0, yaw: 0, hp: 100, speed: 0, bag: { landed: false } } as never)
  assert.equal(await go(22 * minute + 33 * 60), false)
  Object.assign(p, { vehicle: '' })
  assert.equal(await go(22 * minute + 34 * 60), true)
  sim.active.length = 0
  // One who has only just come up to them may still have what it takes.
  p.hp = 49
  assert.equal(await go(28 * minute), false)
  p.hp = 60
  sim.active.push({ id: 'e', x: 1, y: 0, z: 2, hp: 1, alert: 1, inside: '' })
  assert.equal(await go(28 * minute + 60), false)
  sim.active.length = 0
  assert.equal(await go(28 * minute + 120), true)
  keeper.clear()
  assert.equal(kept.get(auto), '')
  assert.equal(keeper.note, undefined)
  s.won = true
  assert.equal(await go(40 * minute), false)
})

test('a run with a pace is kept in its quiet phase, and out of it only for want of one', async () => {
  browser()
  const { s, sim } = street(),
    keeper = new Keeper(),
    pace = (sim.state.pace = newPace(1))
  const go = async (tick: number, leaving = false) => {
    s.tick = tick
    keeper.keep(sim, 'p', () => sim.save(), leaving)
    await keeper.finish()
    return held(keeper) === tick
  }
  keeper.begin()
  await go(0)
  assert.equal(await go(2 * minute), false, 'nobody near, but a crowd may be on its way')
  pace.phase = 'quiet'
  assert.equal(await go(2 * minute + 60), true)
  pace.phase = 'fade'
  assert.equal(await go(4 * minute), false)
  assert.equal(await go(4 * minute + 60, true), true, 'a page that goes does not wait for it')
  assert.equal(await go(7 * minute + 120), true, 'nor for longer than three minutes')
  // With a crowd on its way the one before is better, on leaving as well.
  pace.phase = 'peak'
  assert.equal(await go(8 * minute, true), false)
  Object.assign(pace, { phase: 'fade', mob: ['e1'] })
  assert.equal(await go(8 * minute + 60, true), false)
  assert.equal(await go(10.5 * minute, true), true, 'unless that is three minutes old')
})

test('nothing of it is written if they are caught while it is', async () => {
  browser()
  const { p, s, sim } = street(),
    keeper = new Keeper()
  sim.state.zombies = Array.from({ length: 400 }, (_, i) => ({ id: 'e' + i, kind: 'shambler', x: i, y: 0, z: 400, yaw: 0, hp: 1, phase: 0, inside: '', roof: '', dead: 0, hit: 0, climb: 0, alert: 0 }) as unknown as Zombie)
  keeper.begin()
  keeper.keep(sim, 'p', () => sim.save())
  s.tick = 2 * minute
  keeper.keep(sim, 'p', () => sim.save())
  // A picture of work, and then something has them.
  keeper.turn()
  p.hp = 10
  await keeper.finish()
  assert.equal(keeper.note, undefined)
  assert.equal(checkpoint(), undefined)
  p.hp = 100
  s.tick += 5 * 60
  keeper.keep(sim, 'p', () => sim.save())
  assert.equal(keeper.finish(), undefined, 'not at once again')
  s.tick += 6 * 60
  keeper.keep(sim, 'p', () => sim.save())
  await keeper.finish()
  assert.equal(held(keeper), s.tick)
})

test('a new run leaves the last one its checkpoint for five minutes, and has its own to go back to', async () => {
  browser()
  const { p, s, sim } = street(),
    keeper = new Keeper()
  const go = async (tick: number, leaving = false) => {
    s.tick = tick
    keeper.keep(sim, 'p', () => sim.save(), leaving)
    await keeper.finish()
  }
  keeper.begin()
  await go(0)
  await go(30 * minute)
  const evening = store.getItem(auto)!
  // Another one.
  delete s.saved
  keeper.begin()
  assert.equal(keeper.note, undefined, 'the last run is not offered to this one')
  await go(0)
  await go(3 * minute)
  assert.equal(store.getItem(auto), evening)
  assert.equal(held(keeper), 3 * minute)
  // Dead after four, back to three: the five minutes are not begun again.
  const text = keeper.text(true)
  assert.equal(await tickOf(text), 3 * minute)
  keeper.begin(text)
  assert.equal(held(keeper), 3 * minute, 'and can be gone back to twice')
  await go(3 * minute)
  p.hurt = 1
  await go(4.9 * minute)
  assert.equal(store.getItem(auto), evening)
  // Past them it needs no new quiet moment to be kept where a closed page is found.
  await go(5 * minute)
  assert.equal(checkpoint()?.tick, 3 * minute)
  // The page was closed: the next one finds it, and goes on from there.
  const page = new Keeper(),
    left = page.text(false)
  assert.equal(await tickOf(left), 3 * minute)
  page.begin(left)
  assert.equal(held(page), 3 * minute)
  assert.equal(page.note?.run, s.saved)
})

test('a run its friends have left is kept as one with friends', async () => {
  browser()
  const { s, sim } = street(),
    keeper = new Keeper()
  s.guests = [{ who: 'Lucky Heron', id: 'q' }]
  keeper.begin()
  keeper.keep(sim, 'p', () => sim.save())
  s.tick = 2 * minute
  keeper.keep(sim, 'p', () => sim.save())
  await keeper.finish()
  assert.deepEqual([checkpoint()?.where, checkpoint()?.who], ['crew', ['Lucky Heron']])
})

test('the checkpoint makes way for everything else, and storage that is shut is no trouble', async () => {
  let kept = browser(1000)
  store.setItem(auto, 'c'.repeat(900))
  store.setItem('atx-solo-1', 's'.repeat(800))
  assert.deepEqual([kept.get(auto), kept.get('atx-solo-1')?.length], ['', 800])
  // It never pushes anything out itself.
  assert.throws(() => store.setItem(auto, 'c'.repeat(300)))
  assert.equal(kept.get('atx-solo-1')?.length, 800)
  // What has no room even so leaves it where it was.
  store.setItem(auto, 'c'.repeat(100))
  assert.throws(() => store.setItem('atx-solo-2', 's'.repeat(300)))
  assert.deepEqual([kept.get(auto)?.length, kept.get('atx-solo-1')?.length], [100, 800])

  // No room, no storage at all, and none that will even be asked.
  const { s, sim } = street()
  const shut = new Error('SecurityError')
  for (const set of [() => void (kept = browser(50)), () => delete (globalThis as { localStorage?: unknown }).localStorage, () => Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => assert.fail(shut) })]) {
    set()
    const keeper = new Keeper()
    s.tick = 0
    keeper.begin()
    keeper.keep(sim, 'p', () => sim.save())
    s.tick = 2 * minute
    keeper.keep(sim, 'p', () => sim.save())
    await keeper.finish()
    assert.equal(held(keeper), 2 * minute)
    assert.equal(await tickOf(keeper.text(true)), 2 * minute, 'it is there for the end of this run')
    assert.equal(checkpoint(), undefined)
    keeper.clear()
  }
  delete (globalThis as { localStorage?: unknown }).localStorage
  browser()
  // Of another kind, or spoilt: there is none.
  for (const text of ['', 'atx1|1|2|3|H4sI', 'atx2|%', 'atx2|{}|', '{"state":']) {
    store.setItem(auto, text)
    const own = checkpoint()
    if (own) await assert.rejects(open(text))
  }
  assert.equal(entryOf('atx1|1|2|3|H4sI'), undefined)
})

test('as good as dead is never kept, and a quiet moment is one', async () => {
  const sim = await createSim(world, ['p'], 'runner', { start: 'congress', horde: 'heavy' })
  const s = sim.state,
    p = s.players.p
  s.zombies = []
  sim.step({ p: {} })
  assert.equal(calm(sim, 'p'), true)
  const ring = (n: number, far: number, alert = 1) => {
    s.zombies = []
    for (let i = 0; i < n; i++) sim.spawn({ x: p.x + Math.sin((i * 6.28) / n) * far, y: p.y, z: p.z + Math.cos((i * 6.28) / n) * far }, '', 'shambler')
    for (const m of s.zombies) m.alert = alert
    sim.step({ p: {} })
    p.hp = 100
    p.hurt = 0
    return [calm(sim, 'p'), doomed(sim, 'p')]
  }
  assert.deepEqual(ring(1, 9), [false, false], 'one coming')
  assert.deepEqual(ring(1, 13), [false, false], 'nor so near')
  assert.deepEqual(ring(4, 20), [false, false], 'a few not far off')
  assert.equal(calm(sim, 'p', true), true, 'which will do when there has been nothing better for long')
  assert.deepEqual(ring(2, 20), [true, false])
  assert.deepEqual(ring(9, 60), [true, false], 'far down the street')
  assert.deepEqual(ring(5, 4), [false, true])
  assert.deepEqual(ring(12, 12), [false, true])
  // Those who have let go of someone nearly dead are still in the room.
  ring(12, 12, 0)
  s.pace = { ...newPace(1), phase: 'quiet', spared: s.tick + 600 }
  for (const m of s.zombies) Object.assign(m, { alert: 0, trek: { x: m.x + 50, z: m.z } })
  assert.deepEqual([calm(sim, 'p'), doomed(sim, 'p')], [false, true])
  delete s.pace
  s.zombies = []
  sim.step({ p: {} })
  // Without a round to their name it is one to come back to only for want of a better.
  const { gear } = p
  p.gear = [{ name: 'Pistol', ammo: 0, reserve: 0 }]
  assert.deepEqual([calm(sim, 'p'), calm(sim, 'p', true)], [false, true])
  p.gear = gear
  for (const bad of [{ hp: 30 }, { held: { by: 'e1' } }, { vy: -12 }, { rig: { phase: 'freefall' } }, { hp: 0 }]) {
    const was = structuredClone(p)
    Object.assign(p, bad)
    assert.equal(doomed(sim, 'p'), true, JSON.stringify(bad))
    assert.equal(calm(sim, 'p'), false)
    for (const k of Object.keys(p)) if (!(k in was)) delete (p as unknown as Record<string, unknown>)[k]
    Object.assign(p, was)
  }
  // At the wheel: standing, along the open street, and at a wall.
  const v = s.vehicles.find((v) => !v.air && !v.wing && !v.bag && v.hp > 50)!
  s.vehicles = [v]
  Object.assign(p, { vehicle: v.id })
  Object.assign(v, { x: p.x, z: p.z, y: p.y, speed: 0, driver: 'p' })
  assert.equal(calm(sim, 'p'), true)
  v.speed = 14
  const free = Array.from({ length: 64 }, (_, i) => {
    v.yaw = (i / 64) * Math.PI * 2
    return calm(sim, 'p')
  })
  assert.ok(free.includes(true) && free.includes(false), 'some ways are open and some end at a wall')
})

test('inside All the Spaces it comes back, makes way, and says nothing when there is no room', async () => {
  const data = new Map<string, unknown>(),
    failures: string[] = []
  let room = Infinity
  const saved = {
    get: async <T>(key: string) => (data.has(key) ? structuredClone(data.get(key)) : null) as T | null,
    update: async <T>(key: string, change: (was: T | null) => T) => {
      const next = change((data.get(key) as T) ?? null)
      let used = JSON.stringify(next).length
      assert.ok(used <= 256 * 1024, 'more than a value may be')
      for (const [k, v] of data) if (k !== key) used += JSON.stringify(v).length
      if (used > room) throw Object.assign(new Error('Too much is saved'), { code: 'too-big' })
      data.set(key, next)
    },
  }
  const visit = async (play: () => unknown) => {
    const kept = shelf(saved, false, (e) => failures.push(e.message))
    await kept.read()
    Object.assign(store, { getItem: kept.getItem, setItem: kept.setItem })
    await play()
    await kept.leave()
  }
  const size = () => [...data.values()].reduce<number>((n, v) => n + JSON.stringify(v).length, 0)
  const sim = await createSim(world, ['p'], 'clearer', { start: 'congress', horde: 'outbreak' })
  for (let i = 0; i < 30; i++) sim.step({ p: {} })
  const s = sim.state,
    keeper = new Keeper()
  s.zombies = s.zombies.filter((m) => Math.hypot(m.x - s.players.p.x, m.z - s.players.p.z) > 60)
  sim.step({ p: {} })
  const keep = async (tick: number) => {
    s.tick = tick
    keeper.keep(sim, 'p', () => sim.save())
    await keeper.finish()
  }
  await visit(async () => {
    keeper.begin()
    await keep(0)
    await keep(2 * minute)
    assert.equal(held(keeper), 2 * minute)
  })
  const one = size()
  await visit(async () => {
    assert.equal(checkpoint()?.tick, 2 * minute)
    assert.equal(await tickOf(store.getItem(auto)!), 2 * minute)
    assert.equal(list('solo').length, 0)
    await keep(4 * minute)
  })
  await visit(() => assert.equal(checkpoint()?.tick, 4 * minute))
  // No room for a save beside it: it goes, and the save is there.
  room = size() + 1000
  const store_ = async (where: Where, at: number) => {
    s.saved = newRun()
    await put(placeFor(where, s.saved)!, s, () => sim.save(), { run: s.saved, at, hours: 1, left: 1, kills: 0, who: [] })
  }
  await visit(() => store_('solo', 1))
  assert.deepEqual(failures, [])
  await visit(async () => {
    assert.equal(checkpoint(), undefined)
    assert.equal(JSON.parse(await take(list('solo')[0].key)).state.tick, 4 * minute)
    // And no room for it: nothing is said, and the save stays.
    await keep(8 * minute)
  })
  assert.deepEqual(failures, [])
  await visit(() => assert.deepEqual([checkpoint(), list('solo').length], [undefined, 1]))
  // Letting go of it gives the room back.
  room = Infinity
  await visit(() => keep(12 * minute))
  const both = size()
  await visit(() => store.setItem(auto, ''))
  assert.ok(size() < both - one * 0.9, `${both} characters, and ${size()} without it`)
})
