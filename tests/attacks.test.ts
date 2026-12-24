// How the infected strike: a wind-up, then a blow that lands on whoever is
// still in reach of it.
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { blowAt, handOf, period, strike, styleOf, swingAt, type Style } from '../src/attacks'
import { createSim, type Command, type Kind, type Sfx } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'shed', h: 5, p: [[220, -10], [240, -10], [240, 10], [220, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const kinds: Kind[] = ['shambler', 'runner', 'crawler', 'heavy']
const cost: Partial<Record<Kind, number>> = { shambler: 9, runner: 9, crawler: 9, heavy: 23 }

/** One of them this far in front of a player who has just been seen. */
async function meet(kind: Kind, off = 6) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  const car = s.vehicles.find((v) => v.name === 'Sedan')!
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 200, yaw: 0, pitch: 0, hp: 100 })
  const m = sim.spawn({ x: 0, y: 4, z: 200 - off }, '', kind)
  m.alert = 60
  const heard: Sfx[] = []
  const run = (n: number, c: Command = {}, until?: () => boolean) => {
    for (let i = 0; i < n; i++) {
      heard.push(...sim.step({ one: c }))
      if (until?.()) return i + 1
    }
    return n
  }
  const blows = () => heard.filter((e) => e.type === 'blow' && e.id === m.id).map((e) => e.name)
  return { sim, s, p, m, car, run, heard, blows }
}

for (const kind of kinds)
  test(`a ${kind} winds up for as long as it shows before it hurts anyone`, async () => {
    const { p, m, run, blows, heard } = await meet(kind)
    run(900, {}, () => !!m.attack)
    assert.ok(m.blow && p.hp === 100, 'nothing has landed as it begins')
    const ticks = run(120, {}, () => p.hp < 100)
    assert.ok(Math.abs(ticks / 60 - blowAt(m)) < 0.04, `hurt after ${ticks / 60} s, shown at ${blowAt(m)} s`)
    assert.ok(ticks / 60 > 0.3, 'there is time to see it')
    assert.equal(100 - p.hp, cost[kind])
    assert.deepEqual(blows(), ['hit'])
    assert.equal(heard.filter((e) => e.type === 'hurt').length, 1)
  })

for (const kind of kinds)
  test(`stepping out of a ${kind}'s reach in time avoids its blow`, async () => {
    const { p, m, run, blows } = await meet(kind)
    run(900, {}, () => !!m.attack)
    run(12)
    run(60, { forward: 1, yaw: Math.PI, sprint: true }, () => blows().length > 0)
    assert.equal(p.hp, 100)
    assert.deepEqual(blows(), ['miss'])
    assert.ok(!m.blow, 'and it is spent')
  })

test('shot or knocked back before the blow, it comes to nothing; a heavy only when it staggers', async () => {
  for (const kind of kinds) {
    const { p, m, run, blows } = await meet(kind)
    run(900, {}, () => !!m.attack)
    run(6)
    m.hit = 0.2
    run(2)
    assert.equal(!!m.blow, kind === 'heavy', kind + ' after a shot')
    m.stun = 0.5
    run(2)
    assert.ok(!m.blow && !m.attack, kind + ' after a stagger')
    run(20)
    assert.equal(p.hp, 100)
    assert.deepEqual(blows(), [])
  }
})

test('one that dies in the wind-up hurts nobody', async () => {
  const { p, m, run } = await meet('heavy')
  run(900, {}, () => !!m.attack)
  m.hp = 0
  run(90)
  assert.equal(p.hp, 100)
})

test('a player who stands still loses what they always did', async () => {
  // Blows a second, as before they had a wind-up, once it has the range.
  for (const kind of kinds) {
    const { p, m, run } = await meet(kind)
    run(900, {}, () => p.hp < 100)
    p.hp = 100
    let lost = 0
    for (let i = 0; i < 1200; i++) {
      run(1)
      lost += 100 - p.hp
      p.hp = 100
      m.alert = 60
    }
    const usual = (cost[kind]! / period(kind)) * 20
    assert.ok(Math.abs(lost - usual) <= cost[kind]! * 1.6, `${kind}: ${lost} in 20 s against ${usual.toFixed(0)}`)
  }
})

test('a car is struck when the blow arrives, or at once as it goes by, and no more often than before', async () => {
  for (const speed of [0, 8]) {
    const { s, p, m, car, run, blows } = await meet('shambler', 60)
    Object.assign(car, { x: 0, y: 4, z: 200, yaw: 0, driver: 'one', speed: 0 })
    s.vehicles.push(car)
    p.vehicle = car.id
    Object.assign(m, { x: 1.8, z: 200 })
    let begun = -1
    const struck: number[] = []
    for (let i = 0; i < 400; i++) {
      // Held in place, so that only its speed differs.
      Object.assign(car, { x: 0, z: 200, speed })
      run(1)
      if (begun < 0 && m.attack) begun = i
      if (blows().length > struck.length) struck.push(i)
    }
    assert.ok(blows().every((b) => b === 'car') && struck.length > 3)
    assert.ok(car.hp < 100 && p.hp === 100)
    assert.ok(speed ? struck[0] === begun : struck[0] - begun > 20, `${struck[0] - begun} ticks at ${speed} m/s`)
    for (let i = 1; i < struck.length; i++) assert.ok(struck[i] - struck[i - 1] >= 75, `${struck[i] - struck[i - 1]} ticks apart at ${speed} m/s`)
  }
})

test('a save made in the middle of an attack before blows had a moment does not strike twice', async () => {
  const { sim, m, run } = await meet('shambler')
  run(900, {}, () => !!m.attack)
  delete m.blow // as every save from then
  const text = sim.save()
  const later = await createSim(field, ['one'])
  later.load(text)
  const { one } = later.state.players,
    again = later.state.zombies.find((z) => z.id === m.id)!
  assert.ok(again.attack > 0.8)
  for (let i = 0; i < 45; i++) later.step({ one: {} })
  assert.equal(one.hp, 100)
  for (let i = 0; i < 90; i++) later.step({ one: {} })
  assert.ok(one.hp < 100, 'and it goes on to attack as usual')
})

test('a group is not in step, and every page agrees on who does what', () => {
  const crowd = Array.from({ length: 300 }, (_, i) => ({ id: 'z' + i, kind: 'shambler' as Kind }))
  const count = (key: (m: (typeof crowd)[number]) => string | number) => {
    const n = new Map<string | number, number>()
    for (const m of crowd) n.set(key(m), (n.get(key(m)) ?? 0) + 1)
    return n
  }
  const styles = count(styleOf)
  assert.deepEqual([...styles.keys()].sort(), ['claw', 'grab', 'swipe'])
  for (const n of styles.values()) assert.ok(n > 50)
  assert.ok(count(handOf).get(-1)! > 60)
  const times = crowd.map(blowAt)
  assert.ok(Math.max(...times) - Math.min(...times) > 0.1)
  assert.deepEqual(crowd.map((m) => styleOf({ ...m })), crowd.map(styleOf))
})

test('every attack begins and ends at rest, moves without a jump, and is quickest as it strikes', () => {
  const at = 0.55,
    end = 1.26
  for (const style of Object.keys(strike) as Style[]) {
    const pose = (t: number) => ({ ...swingAt(style, t, at, end) })
    assert.equal(pose(0).weight, 0)
    assert.equal(pose(end).weight, 0)
    let before = pose(0),
      quick = { t: 0, by: 0 }
    for (let t = 1 / 120; t < end; t += 1 / 120) {
      const now = pose(t)
      let by = 0
      for (const k of ['chestX', 'chestY', 'aX', 'aZ', 'aE', 'on'] as const) by += Math.abs(now[k] * now.weight - before[k] * before.weight)
      assert.ok(by < 1, `${style} jumps ${by.toFixed(2)} at ${t.toFixed(2)} s`)
      if (by > quick.by) quick = { t, by }
      before = now
    }
    // Feeding is a steady pull.
    if (style !== 'tear') assert.ok(quick.t > at - strike[style] - 0.01 && quick.t < at + 0.05, `${style} is quickest at ${quick.t.toFixed(2)} s`)
  }
})
