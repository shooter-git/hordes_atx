import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import bank from '../src/data/sfx.json'
import { follow, gearAt, layers, revs, takes, voices, type Motor } from '../src/motors'
import { electric, vehicles } from '../src/sim'

const elsewhere = new Set(['Kayak', 'Paramotor', 'Hot air balloon'])
const motor = (): Motor => ({ speed: 0, load: 0, gear: 0 })

/** Pulls away flat out, then lets go, sampling what plays 30 times a second. */
function trip(name: string) {
  const v = voices[name],
    { speed: top, accel } = vehicles[name],
    m = motor(),
    heard: { t: number; speed: number; revs: number; gear: number; mix: ReturnType<typeof layers> }[] = []
  let speed = 0
  for (let i = 0; i < 900; i++) {
    speed = i < 600 ? Math.min(top, speed + ((accel * (1 - speed / top) + 0.2) * 1) / 30) : Math.max(0, speed - 6 / 30)
    follow(m, v, speed, top, accel, 1 / 30)
    heard.push({ t: i / 30, speed, revs: revs(m, v, top), gear: m.gear, mix: layers(m, v, top) })
  }
  return heard
}

test('every vehicle in the game has a voice of its own', () => {
  for (const name of Object.keys(vehicles)) assert.ok(voices[name] || elsewhere.has(name), name)
  const heard = new Map<string, string>()
  for (const [name, v] of Object.entries(voices)) {
    assert.ok(vehicles[name], name)
    // The recording and the pitch it runs at, idling and under way.
    const id = JSON.stringify([v.idle?.[0], v.idle?.[2], v.run?.[0], v.run?.[2]])
    assert.ok(!heard.has(id), name + ' sounds like ' + heard.get(id))
    heard.set(id, name)
  }
  // Only the two Teslas run on the same recording.
  const runs = Object.entries(voices).filter(([, v]) => v.run)
  const shared = runs.filter(([n, v]) => runs.some(([o, w]) => o !== n && w.run![0] === v.run![0])).map(([n]) => n)
  assert.deepEqual(shared, ['Tesla Model 3', 'Tesla Model Y'])
  const y = voices['Tesla Model Y'].run!,
    three = voices['Tesla Model 3'].run!
  assert.ok(three[3] / y[3] > 1.2, 'the Teslas differ by at least three semitones')
})

test('every recording a voice names is in the bank, and none is left over', () => {
  const used = new Set(Object.values(voices).flatMap(takes))
  const held = Object.entries(bank as Record<string, number>)
    .filter(([key]) => key.startsWith('motor-'))
    .flatMap(([key, n]) => Array.from({ length: n }, (_, i) => key + '#' + (i + 1)))
  assert.deepEqual([...used].sort(), held.sort())
})

test('engines idle at rest, pull through their gears and never turn shrill', () => {
  for (const [name, v] of Object.entries(voices)) {
    const heard = trip(name),
      rest = layers(motor(), v, vehicles[name].speed)
    if (v.idle) assert.ok(rest.idle && !rest.run, name + ' idles at rest')
    else assert.equal(!!rest.run, !!v.hovers, name + ' is quiet at rest')
    for (const { mix, t } of heard)
      for (const [part, l] of Object.entries(mix)) {
        assert.ok(l.rate >= 0.35 && l.rate <= 2.15, `${name} ${part} rate ${l.rate} at ${t}`)
        assert.ok(l.volume > 0 && l.volume <= 0.9, `${name} ${part} volume ${l.volume}`)
      }
    if (v.run && v.idle) assert.ok(heard[590].mix.run && !heard[590].mix.idle, name + ' runs flat out on its running take')
    const gears = heard.slice(0, 600).map((h) => h.gear)
    assert.deepEqual(gears, gears.slice().sort((a, b) => a - b), name + ' only changes up as it pulls away')
    assert.equal(Math.max(...gears), (v.gears ?? 1) - 1, name + ' reaches top gear')
    assert.ok(heard.every((h) => h.revs >= 0 && h.revs <= 1))
  }
})

test('the engine is never silent between its idle and running takes', () => {
  for (const [name, v] of Object.entries(voices)) {
    if (!v.idle || !v.run) continue
    for (let s = 0; s <= 1; s += 0.01) {
      const m = { speed: s * vehicles[name].speed, load: 0, gear: gearAt(s, 0, v.gears ?? 1) },
        { idle, run } = layers(m, v, vehicles[name].speed)
      const heard = Math.hypot((idle?.volume ?? 0) / v.idle[1], (run?.volume ?? 0) / v.run[1])
      assert.ok(heard > 0.5, `${name} at ${s.toFixed(2)}: ${heard}`)
    }
  }
})

test('a steady speed never hunts between gears', () => {
  for (let s = 0; s < 1; s += 0.003) {
    let gear = gearAt(s, 0, 5)
    const first = gear
    for (let i = 0; i < 50; i++) gear = gearAt(s * (1 + 0.04 * Math.sin(i)), gear, 5)
    assert.ok(Math.abs(gearAt(s, gear, 5) - first) <= 1)
    const settled = gearAt(s * 1.04, gear, 5)
    assert.equal(gearAt(s * 0.96, settled, 5), settled, 'at ' + s)
  }
})

test('letting off quietens an engine, and a bicycle freewheels', () => {
  const top = vehicles.Sedan.speed,
    pull = layers({ speed: 20, load: 1, gear: 2 }, voices.Sedan, top).run!,
    coast = layers({ speed: 20, load: -1, gear: 2 }, voices.Sedan, top).run!
  assert.ok(coast.volume < pull.volume * 0.7)
  assert.equal(layers({ speed: 6, load: 0.5, gear: 0 }, voices.Bike, 13).run!.key, 'motor-run#14')
  assert.equal(layers({ speed: 6, load: 0, gear: 0 }, voices.Bike, 13).run!.key, 'motor-run#15')
})

test('only electric cars go without a starter, and only the bus and fire truck have air brakes', () => {
  for (const name of electric) assert.ok(!voices[name].start, name)
  for (const name of ['Sedan', 'Pickup', 'Police cruiser', 'State trooper SUV', 'City bus', 'Fire truck'])
    assert.ok(voices[name].start, name)
  assert.deepEqual(
    Object.keys(voices).filter((n) => voices[n].air),
    ['City bus', 'Fire truck']
  )
})

test('vehicle recordings are pinned and loop for long enough to hide the join', () => {
  const sources = JSON.parse(readFileSync('pipeline/sfx-sources.json', 'utf8'))
  for (const key of ['motor-idle', 'motor-run'])
    for (const take of sources[key].variants) {
      assert.ok(sources[key].loop && take.duration >= 3, take.file)
      assert.match(take.sha256, /^[0-9a-f]{64}$/)
    }
})
