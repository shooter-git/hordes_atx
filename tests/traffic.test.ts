import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Sound } from '../src/audio'
import { voices } from '../src/motors'
import { vehicles, type Simulation } from '../src/sim'

type Car = { id: string; name: string; x: number; y: number; z: number; speed: number; hp: number; driver: string; kits?: object }

/** The mixer's own vehicle code, with the audio graph replaced by a list of what it asked for. */
function listen(cars: Car[]) {
  const sound = new Sound(),
    loops = new Map<string, { key: string; seen: number }>(),
    shots: string[] = [],
    asked = new Set<string>()
  const mixer = sound as unknown as Record<string, unknown> & {
    clips: Map<string, unknown[]>
    traffic(sim: Simulation, p: object, t: number): void
  }
  Object.assign(mixer, {
    speaker: () => ({ disconnect() {} }),
    ready(key: string) {
      asked.add(key)
      mixer.clips.set(key, [{}])
    },
    play(key: string) {
      shots.push(key)
      return true
    },
    hold(_: object, key: string, id: string) {
      loops.set(id, { key, seen: 0 })
    },
    stop: (id: string) => void loops.delete(id),
  })
  const p = { id: 'p', x: 0, y: 0, z: 0, inside: '', vehicle: '' },
    sim = { visible: () => true, state: { vehicles: cars } } as unknown as Simulation
  let t = 0
  const run = (seconds: number, each?: (t: number) => void) => {
    for (const end = t + seconds; t < end; t += 1 / 60) {
      each?.(1 / 60)
      mixer.traffic(sim, p, t)
    }
  }
  return { run, loops, shots, asked, p }
}
const car = (name: string, over: Partial<Car> = {}): Car =>
  ({ id: name, name, x: 3, y: 0, z: 0, speed: 0, hp: 100, driver: '', ...over })

test('a parked car is silent, starts when someone takes the wheel, and idles while they wait', () => {
  const sedan = car('Sedan'),
    { run, loops, shots } = listen([sedan])
  run(1)
  assert.deepEqual([loops.size, shots], [0, []])
  sedan.driver = 'p'
  run(2)
  assert.deepEqual(shots, ['motor-start#1'])
  assert.equal(loops.get('idle:Sedan')?.key, 'motor-idle#1')
  assert.ok(!loops.has('run:Sedan'))
  run(6, (dt) => (sedan.speed = Math.min(30, sedan.speed + 8 * dt)))
  assert.equal(loops.get('run:Sedan')?.key, 'motor-run#1')
  assert.deepEqual(shots, ['motor-start#1'], 'one start')
})

test('a friend who drives into earshot, or sits idling there, does not start again', () => {
  const bus = car('City bus', { x: 400, driver: 'friend' }),
    { run, shots, loops } = listen([bus])
  run(1)
  assert.equal(loops.size, 0)
  bus.x = 20
  run(1)
  assert.deepEqual(shots, [])
  assert.ok(loops.has('idle:City bus'))
})

test('tyres howl under the brake, not against a wall, and air brakes sigh at the kerb', () => {
  for (const [name, factor, want] of [
    ['Sedan', 0.9, ['skid']],
    ['Tesla Model 3', 0.9, ['skid']],
    ['Sedan', 0, []],
    ['City bus', 0.9, ['air-brake']],
    ['Fire truck', 0.9, ['air-brake']],
    ['Bike', 0.9, []],
  ] as const) {
    const v = car(name, { driver: 'p', speed: 16 }),
      { run, shots } = listen([v])
    run(1)
    run(1.2, () => (v.speed *= factor))
    assert.deepEqual(shots, [...want], name + ' ' + factor)
  }
})

test('letting off flat out never sets the tyres howling', () => {
  for (const name of Object.keys(voices)) {
    const { speed, accel } = vehicles[name],
      v = car(name, { driver: 'p', speed }),
      { run, shots } = listen([v])
    run(1)
    // The simulation's own drag, with the throttle shut.
    run(4, (dt) => (v.speed -= dt * v.speed * ((v.speed * accel) / (speed * speed) + 0.42)))
    assert.deepEqual(shots, [], name)
  }
})

test('a skid is heard when a friend brakes, though their speed comes ten times a second', () => {
  const v = car('Police cruiser', { driver: 'friend', speed: 24 }),
    { run, shots } = listen([v])
  run(1)
  let i = 0
  run(1, () => i++ % 6 || (v.speed *= 0.9 ** 6))
  assert.deepEqual(shots, ['skid'])
})

test('only vehicles that are near load their recordings, and a quiet motor stays quiet', () => {
  const far = car('Fire truck', { x: 90 }),
    near = car('Golf cart', { driver: 'p', kits: { silencer: true } }),
    { run, asked, loops } = listen([far, near])
  run(1)
  assert.deepEqual([...asked].sort(), ['motor-idle#8', 'motor-start#6'])
  assert.equal(loops.size, 0)
})
