import assert from 'node:assert/strict'
import test from 'node:test'
import { shelf } from '../src/ats/shelf'
import { epitaph } from '../src/epitaph'
import { nerves } from '../src/nerves'
import type { Player, Simulation } from '../src/sim'
import { store } from '../src/store'

// The app's saved data for one person, as far as the game uses it.
function person() {
  const data = new Map<string, unknown>()
  return {
    data,
    get: async <T>(key: string) => (data.has(key) ? structuredClone(data.get(key)) : null) as T | null,
    update: async <T>(key: string, change: (was: T | null) => T) => void data.set(key, change((data.get(key) as T) ?? null)),
  }
}
const failed = (e: Error) => assert.fail(e)
/** A visit: what was kept is read first, and what waits is written at the end. */
async function visit(saved: ReturnType<typeof person>, phone: boolean, play: () => unknown) {
  const kept = shelf(saved, phone, failed)
  await kept.read()
  Object.assign(store, { getItem: kept.getItem, setItem: kept.setItem })
  const out = await play()
  await kept.leave()
  return out
}
function die(after: number) {
  Object.defineProperty(nerves, 'lived', { value: after, configurable: true })
  return epitaph({ state: { sectors: [], hours: 18 } } as unknown as Simulation, { x: 0, z: 0, kills: 3 } as Player).tally
}

test('in the app a death leaves the settings alone, and the longest run is remembered', async () => {
  for (const phone of [false, true]) {
    const saved = person(),
      settings = JSON.stringify({ quality: 2, volume: 0.4, hour: 600 })
    await visit(saved, phone, () => store.setItem('atx-prefs', settings))
    await visit(saved, phone, () => die(137))
    await visit(saved, phone, () => {
      assert.equal(store.getItem('atx-prefs'), settings)
      assert.match(die(95), /Your longest run is 2 min\.$/)
    })
    // And from one long life to a longer one.
    assert.match((await visit(saved, phone, () => die(300))) as string, /Your longest run yet\.$/)
    await visit(saved, phone, () => assert.match(die(61), /Your longest run is 5 min\.$/))
  }
})

test('a phone keeps settings of its own in the app, and starts from the person\'s others', async () => {
  const saved = person()
  await visit(saved, false, () => store.setItem('atx-prefs', 'desk'))
  const phone = shelf(saved, true, failed)
  await phone.read()
  assert.equal(phone.fresh, true)
  assert.equal(phone.getItem('atx-prefs'), 'desk')
  await visit(saved, true, () => store.setItem('atx-prefs', 'phone'))
  await visit(saved, true, () => assert.equal(store.getItem('atx-prefs'), 'phone'))
  await visit(saved, false, () => assert.equal(store.getItem('atx-prefs'), 'desk'))
})

test('a long save comes back whole in the app', async () => {
  const saved = person()
  let long = ''
  for (let i = 0; i < 60000; i++) long += Math.imul(i, 0x9e3779b1).toString(36)
  await visit(saved, false, () => store.setItem('atx-save-1', long))
  for (const text of saved.data.values()) assert.ok(typeof text !== 'string' || text.length <= 200_000)
  await visit(saved, false, () => assert.equal(store.getItem('atx-save-1'), long))
})
