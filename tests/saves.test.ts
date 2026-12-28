import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { shelf } from '../src/ats/shelf'
import { adopt, drop, former, home, list, newRun, placeFor, places, put, take, waiting, type Where } from '../src/saves'
import { createSim, type Simulation } from '../src/sim'
import { store } from '../src/store'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
// A browser's storage, with only so much room in it.
function storage(room = Infinity) {
  const kept = new Map<string, string>()
  Object.assign(store, {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem(k: string, v: string) {
      let used = v.length
      for (const [o, t] of kept) if (o !== k) used += t.length
      if (used > room) throw new Error('QuotaExceededError')
      kept.set(k, v)
    },
  })
  return kept
}
async function played(ids = ['p'], ticks = 90) {
  const sim = await createSim(world, ids, 'clearer')
  for (let i = 0; i < ticks; i++) sim.step({ p: { forward: 1, fire: i % 30 === 0 } })
  return sim
}
const keep = async (sim: Simulation, where: Where, at: number, who: string[] = []) => {
  const s = sim.state,
    run = (s.saved ??= newRun()),
    key = placeFor(where, run)
  if (key) await put(key, s, () => sim.save(), { run, at, hours: s.hours, left: s.remaining, kills: 0, who })
  return key
}
const city = await played()

test('a run comes back as it was, from a tenth of the room', async () => {
  const kept = storage()
  const key = (await keep(city, 'solo', 5))!
  assert.ok(kept.get(key)!.length < city.save().length / 6, `${kept.get(key)!.length} of ${city.save().length}`)
  const back = await createSim(world, ['p'])
  back.load(await take(key))
  assert.deepEqual(back.state.players, JSON.parse(JSON.stringify(city.state.players)))
  assert.equal(back.state.zombies.length, city.state.zombies.length)
  assert.equal(back.state.saved, city.state.saved)
  const [{ hours, left, where, who }] = list('solo')
  assert.deepEqual([hours, left, where, who], [city.state.hours, city.state.remaining, 'solo', []])
})

test('alone and with friends are kept apart, and a run goes back to its own place', async () => {
  storage()
  const a = structuredClone(city.state.saved)
  const alone = await keep(city, 'solo', 1)
  // The same run, opened to friends: what was kept of it alone stays as it was.
  const shared = await keep(city, 'crew', 2, ['Lucky Heron', 'Quiet|Fox %7C'])
  assert.ok(places.solo.includes(alone!) && places.crew.includes(shared!))
  assert.equal(await keep(city, 'solo', 3), alone, 'saved again, it takes no second place')
  assert.deepEqual([list('solo').length, list('solo')[0].at], [1, 3])
  assert.deepEqual([list('crew').length, list('crew')[0].at, list('crew')[0].who], [1, 2, ['Lucky Heron', 'Quiet|Fox %7C']])
  city.state.saved = a
})

test('with every place taken nothing is written over until the player says which', async () => {
  const kept = storage(),
    own = city.state.saved
  for (const at of [1, 2, 3]) {
    city.state.saved = 'run' + at
    assert.ok(await keep(city, 'solo', at))
  }
  const before = new Map(kept)
  city.state.saved = 'run4'
  assert.equal(await keep(city, 'solo', 4), undefined)
  assert.deepEqual(kept, before)
  assert.deepEqual(list('solo').map((e) => e.run), ['run3', 'run2', 'run1'], 'the latest first')
  assert.ok(await keep(city, 'crew', 4), 'the other list has room of its own')
  drop(list('solo')[1].key)
  assert.equal(await keep(city, 'solo', 5), 'atx-solo-2')
  city.state.saved = own
})

test('no room for another leaves what is there', async () => {
  const kept = storage(300_000)
  await keep(city, 'solo', 1)
  const before = new Map(kept),
    own = city.state.saved
  city.state.saved = 'second'
  let refused = false
  for (let at = 2; at < 6 && !refused; at++) await keep(city, at % 2 ? 'solo' : 'crew', at).catch(() => (refused = true))
  if (refused) for (const [key, text] of before) assert.equal(kept.get(key), text)
  city.state.saved = own
})

test('the one save there was goes on the list it belongs to', async () => {
  const kept = storage()
  delete city.state.saved
  const text = city.save()
  kept.set(former, text)
  await adopt()
  assert.equal(waiting(), false)
  assert.equal(list('crew').length, 0)
  const [mine] = list('solo')
  assert.equal(mine.at, 0, 'nobody noted when')
  assert.ok(mine.run)
  const back = JSON.parse(await take(mine.key)).state
  assert.deepEqual(back.players, JSON.parse(text).state.players)
  assert.equal(back.zombies.length, JSON.parse(text).state.zombies.length)
  // A second visit has nothing left to do.
  const now = new Map(kept)
  await adopt()
  assert.deepEqual(kept, now)

  const shared = JSON.parse(text)
  shared.state.saver = 'p'
  shared.state.guests = [{ who: 'Lucky Heron', id: 'q', role: 'runner', hp: 80, gear: [], slot: 0, kills: 4 }]
  storage().set(former, JSON.stringify(shared))
  await adopt()
  assert.deepEqual([list('solo').length, list('crew').length, list('crew')[0].who], [0, 1, ['Lucky Heron']])
})

test('an old save is never lost on the way', async () => {
  const text = city.save()
  // No room for a copy beside it.
  let kept = storage(text.length + 1000)
  kept.set(former, text)
  await adopt()
  assert.equal(kept.get(former), text)
  assert.equal(await take(former), text)
  // Storage that keeps something other than what it was given.
  kept = storage()
  kept.set(former, text)
  const honest = store.setItem
  store.setItem = (k, v) => honest(k, k === former || !v ? v : v.slice(0, -400))
  await adopt()
  assert.equal(kept.get(former), text)
  assert.equal(list('solo').length, 0)
  // Something that is no save at all.
  kept = storage()
  kept.set(former, '{"state":')
  await adopt()
  assert.equal(kept.get(former), '{"state":')
})

test('inside All the Spaces every list comes back, and one spoilt save spoils no other', async () => {
  const data = new Map<string, unknown>(),
    saved = {
      get: async <T>(key: string) => (data.has(key) ? structuredClone(data.get(key)) : null) as T | null,
      update: async <T>(key: string, change: (was: T | null) => T) => void data.set(key, change((data.get(key) as T) ?? null)),
    }
  const visit = async (play: () => unknown) => {
    const kept = shelf(saved, false, (e) => assert.fail(e))
    await kept.read()
    Object.assign(store, { getItem: kept.getItem, setItem: kept.setItem })
    await play()
    await kept.leave()
  }
  await visit(() => keep(city, 'solo', 1))
  await visit(() => keep(city, 'crew', 2, ['Lucky Heron']))
  await visit(async () => {
    assert.deepEqual([list('solo').length, list('crew').length], [1, 1])
    assert.equal(JSON.parse(await take('atx-crew-1')).state.tick, city.state.tick)
  })
  data.set('atx-solo-1.0', 'not a save')
  await visit(() => assert.deepEqual([list('solo').length, list('crew').length], [0, 1]))
  await visit(() => drop('atx-crew-1'))
  await visit(() => assert.equal(list('crew').length, 0))
})

test('a run opened to friends leaves what was kept of it alone, and stays a run with friends', async () => {
  storage()
  const own = city.state.saved,
    s = city.state
  delete s.saved
  const alone = home(s, false)
  assert.equal(alone.where, 'solo')
  await put(alone.key!, s, () => city.save(), { run: alone.run, at: 1, hours: s.hours, left: 1, kills: 0, who: [] })
  assert.deepEqual(home(s, false), alone, 'again alone: over itself')
  const shared = home(s, true)
  assert.equal(shared.where, 'crew')
  assert.notEqual(shared.run, alone.run)
  await put(shared.key!, s, () => city.save(), { run: shared.run, at: 2, hours: s.hours, left: 1, kills: 0, who: ['Lucky Heron'] })
  // They have gone home. It is still the run they were in.
  assert.deepEqual(home(s, false), shared)
  // Back to the run alone, from before.
  s.saved = alone.run
  assert.deepEqual(home(s, false), alone)
  s.saved = own
})
