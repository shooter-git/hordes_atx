import assert from 'node:assert/strict'
import test from 'node:test'
import type { Player, Simulation } from '../src/sim'
import { Director, enabled, live, loopPoints, toBar, type Song } from '../src/soundtrack'

test('The soundtrack follows its live flag, and the address can turn it on or off', () => {
  assert.equal(enabled(''), live)
  assert.equal(enabled('?debug=1'), live)
  assert.equal(enabled('?music=1'), true)
  assert.equal(enabled('?quality=Low&music=1'), true)
  assert.equal(enabled('?music=0'), false)
})

type State = Simulation['state']
const player = { id: 'p1', x: 0, y: 0, z: 0, inside: '', vehicle: '' } as unknown as Player
const zombie = (x: number, kind = 'shambler') => ({
  id: 'z' + x,
  kind,
  hp: 90,
  x,
  y: 0,
  z: 0,
  inside: '',
})
const state = (hours: number, zombies: ReturnType<typeof zombie>[] = [], vehicles: unknown[] = []) =>
  ({ hours, zombies, vehicles }) as unknown as State

test('Each moment of a run has its cue: day, night, the outage, a horde, a Gorger, the Grackle in flight', () => {
  assert.equal(new Director().pick(state(10), player, 0), 'day')
  assert.equal(new Director().pick(state(20.5), player, 0), 'night')
  assert.equal(new Director().pick(state(29), player, 0), 'night')
  assert.equal(new Director().pick(state(33.9), player, 0), 'day')
  // The grid fails at 10:00 on day 2; that night is still night.
  assert.equal(new Director().pick(state(35), player, 0), 'outage')
  assert.equal(new Director().pick(state(44), player, 0), 'night')
  const six = [10, 12, 14, 16, 18, 20].map((x) => zombie(x))
  assert.equal(new Director().pick(state(10, six), player, 0), 'horde')
  assert.equal(new Director().pick(state(10, six.slice(0, 5)), player, 0), 'day')
  assert.equal(new Director().pick(state(10, [zombie(60, 'gorger')]), player, 0), 'gorger')
  const grackle = { id: 'g', name: 'Grackle', air: { landed: false } }
  const flying = { ...player, vehicle: 'g' } as Player
  assert.equal(new Director().pick(state(10, six, [grackle]), flying, 0), 'flight')
  assert.equal(
    new Director().pick(state(10, six, [{ ...grackle, air: { landed: true } }]), flying, 0),
    'horde'
  )
})

test('The fight music holds while a few remain, and for six seconds after', () => {
  const d = new Director()
  const six = [10, 12, 14, 16, 18, 20].map((x) => zombie(x))
  assert.equal(d.pick(state(10, six), player, 0), 'horde')
  assert.equal(d.pick(state(10, six.slice(0, 3)), player, 1), 'horde')
  assert.equal(d.pick(state(10, six.slice(0, 2)), player, 4), 'horde')
  assert.equal(d.pick(state(10, six.slice(0, 2)), player, 6.9), 'horde')
  assert.equal(d.pick(state(10, six.slice(0, 2)), player, 7.1), 'day')
  // A Gorger is met at 70 m and only left behind past 110 m.
  assert.equal(d.pick(state(10, [zombie(100, 'gorger')]), player, 8), 'day')
  assert.equal(d.pick(state(10, [zombie(65, 'gorger')]), player, 9), 'gorger')
  assert.equal(d.pick(state(10, [zombie(100, 'gorger')]), player, 10), 'gorger')
  assert.equal(d.pick(state(10, [zombie(120, 'gorger')]), player, 11), 'gorger')
  assert.equal(d.pick(state(10, [zombie(120, 'gorger')]), player, 17.1), 'day')
  // Infected in a building are not the street's fight.
  const inside = six.map((z) => ({ ...z, inside: 'b1' }))
  assert.equal(new Director().pick(state(10, inside), player, 0), 'day')
})

test('Loops jump inside the file, and songs change on their bar lines', () => {
  const breach: Song = { seconds: 100, bar: 2, loop: { start: 0, end: 96, tail: 4 } }
  // The join sits 2 s into the repeated start, clear of an encoder's lead-in and padding.
  assert.deepEqual(loopPoints(breach), { start: 2, end: 98 })
  assert.equal(toBar(breach, 0), 0)
  assert.equal(toBar(breach, 0.5), 1.5)
  assert.ok(Math.abs(toBar(breach, 97.25) - 0.75) < 1e-9)
  // Past the loop's end the bar lines carry on where they were.
  assert.ok(Math.abs(toBar(breach, 96 * 3 + 1.25) - 0.75) < 1e-9)
  // Curfew: 3/4 at 78 bpm.
  const curfew: Song = { seconds: 114.8, bar: 2.307692, loop: { start: 0, end: 110.769, tail: 4 } }
  assert.ok(Math.abs(toBar(curfew, 1) - 1.307692) < 1e-6)
  // Just after a bar line counts as on it.
  assert.equal(toBar(breach, 2.01), 0)
})
