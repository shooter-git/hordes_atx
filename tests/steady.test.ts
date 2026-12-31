import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Handling } from '../src/handling'
import { createSim, service, trades, type Command, type Simulation } from '../src/sim'
import { blocked, onward, type Skirt } from '../src/skirt'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** Somebody with nobody about, stood at a place on the map. */
async function at(x: number, z: number) {
  const sim = await createSim(world, ['p']),
    p = sim.state.players.p
  sim.state.infiltration = false
  sim.state.zombies = []
  Object.assign(p, { x, z, y: sim.ground(x, z), vy: 0, roof: '', inside: '' })
  const hands = new Handling()
  const run = (n: number, c: Command, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      hands.update(p, 1 / 60, sim.step({ p: { forward: 1, sprint: true, pitch: 0, ...c } }))
      each?.()
    }
  }
  return { sim, p, hands, run }
}

test('running down a street, the gun stays where a runner carries it', async () => {
  // Three streets that fall away: each step of the way down used to count as a fall,
  // and the gun went up and came down again at every one.
  for (const [x, z, yaw] of [[-125, -629, 5.02], [-26, 68, 3.45], [94, -233, 1.88]]) {
    const { p, hands, run } = await at(x, z)
    run(60, { yaw })
    const y = p.y
    let low = 1, falls = 0
    run(200, { yaw }, () => {
      low = Math.min(low, hands.sprint)
      if (p.vy) falls++
    })
    assert.ok(y - p.y > 0.7, `${(y - p.y).toFixed(2)} m down from ${x}, ${z}`)
    assert.ok(low > 0.99, `it came down to ${low.toFixed(2)} at ${x}, ${z}`)
    assert.equal(falls, 0)
  }
})

test('a jump still takes the gun out of the run, and so does stopping', async () => {
  const { p, hands, run } = await at(-26, 68)
  run(90, { yaw: 3.45 })
  assert.ok(hands.sprint > 0.99)
  run(1, { yaw: 3.45, jump: true })
  run(20, { yaw: 3.45 })
  assert.ok(p.vy && hands.sprint < 0.2, `${hands.sprint}`)
  run(90, { yaw: 3.45 })
  assert.ok(hands.sprint > 0.99)
  run(25, { yaw: 3.45, forward: 0, sprint: false })
  assert.equal(hands.sprint, 0)
})

test('held up, one of them takes the shorter way round, keeps to it, and comes back to its line', () => {
  // Free from 0.7 to the right and from 1.3 to the left.
  let room = (off: number) => off >= 0.7 || off <= -1.3
  const r = blocked(undefined, 10, -1, (off) => room(off))!
  assert.equal(r.side, 1)
  assert.ok(r.lean >= 0.7 && r.lean < 0.8, `${r.lean}`)
  // Now the left would be shorter, but it is on its way.
  room = (off) => off >= 1.1 || off <= -0.3
  assert.equal(blocked(r, 60, -1, (off) => room(off)), r)
  assert.ok(r.side === 1 && r.lean >= 1.1 && r.lean < 1.4, `${r.lean}`)
  // Past it, a notch at a time, and then it forgets.
  let n = 0
  while (onward(r, 60 + n * 6, () => true)) n++
  assert.ok(r.lean === 0 && n > 8 && n < 30, `${n}`)
  // A wall that goes on and on: over to the other side, each time for longer.
  const wall = (off: number) => Math.abs(off) >= 1.5
  let w: Skirt = blocked(undefined, 0, 1, wall)!
  const changes: number[] = []
  for (let tick = 1; tick < 60 * 40; tick++) {
    const next: Skirt = blocked(w, tick, 1, wall)!
    if (next.side !== w.side) changes.push(tick)
    w = next
  }
  assert.ok(changes.length === 3 && changes[1] - changes[0] > 1.8 * changes[0], changes.join(' '))
  assert.equal(blocked(undefined, 0, 1, () => false), undefined)
})

/** So many of them round somebody at a place, all after them, for so many seconds. */
function siege(sim: Simulation, x: number, z: number, secs: number, n = 24) {
  const s = sim.state,
    p = s.players.p
  let seed = Math.abs(Math.round(x * 31 + z)) + 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  Object.assign(p, { x, z, y: sim.ground(x, z), vy: 0, roof: '', inside: '' })
  s.zombies = []
  for (let k = 0; k < 400 && s.zombies.length < n; k++) {
    const a = random() * 6.283,
      r = 7 + 26 * random(),
      q = { x: x + r * Math.sin(a), z: z + r * Math.cos(a) }
    if (sim.blocked(q.x, q.z, 0.5) || sim.water(q.x, q.z)) continue
    const m = sim.spawn({ ...q, y: sim.ground(q.x, q.z) })
    Object.assign(m, { yaw: random() * 6.283, alert: 99, tx: m.x, tz: m.z })
  }
  const them = s.zombies.map((m) => ({ m, x: m.x, z: m.z, x0: m.x, z0: m.z, yaw: m.yaw, dx: 0, dz: 0, snaps: 0, back: 0, turned: 0 }))
  for (let i = 0; i < secs * 60; i++) {
    p.hp = 100
    delete p.held
    Object.assign(p, { x, z })
    sim.step({ p: {} })
    for (const a of them) {
      const turn = Math.abs(wrap(a.m.yaw - a.yaw)),
        dx = a.m.x - a.x,
        dz = a.m.z - a.z,
        l = Math.hypot(dx, dz),
        was = Math.hypot(a.dx, a.dz)
      if (i > 60) {
        a.turned += turn
        if (turn > 0.44) a.snaps++
        if (l > 0.004 && was > 0.004 && dx * a.dx + dz * a.dz < -0.3 * l * was) a.back++
      }
      Object.assign(a, { x: a.m.x, z: a.m.z, yaw: a.m.yaw, dx, dz })
    }
  }
  return them
}

test('whoever is after somebody walks round what is in the way and does not shake or spin there', { timeout: 300000 }, async () => {
  const sim = await createSim(world, ['p'])
  sim.state.infiltration = false
  let all = 0, snaps = 0, shaking = 0, spinning = 0, nowhere = 0
  // Among parked cars, walls, racks and garden fences, in ten parts of the city.
  const places = [[-837, -357], [388, 80], [208, -631], [-196, 499], [250, -831], [-408, -132], [337, 50], [-778, 434], [239, -447], [-266, -380]]
  for (const [x, z] of places) {
    const them = siege(sim, x, z, 8)
    all += them.length
    for (const a of them) {
      snaps += a.snaps
      if (a.back > 6) shaking++
      if (a.turned > 12.5) spinning++
      if (Math.hypot(a.x - x, a.z - z) > 2.2 && Math.hypot(a.x - a.x0, a.z - a.z0) < 1.5) nowhere++
    }
  }
  const told = JSON.stringify({ all, snaps, shaking, spinning, nowhere })
  assert.ok(all > 200, told)
  assert.ok(snaps <= 2 && spinning <= 2 && nowhere <= 3, told)
  assert.ok(shaking < all * 0.05, told)
})

test('anybody can put a friend’s wrecked aircraft back together, the Grackle and the paramotor', { timeout: 300000 }, async () => {
  for (const name of ['Grackle', 'Paramotor'])
    for (const role of ['runner', 'mechanic'] as const) {
      const sim = await createSim(world, ['one', 'two']),
        s = sim.state,
        { one, two } = s.players
      s.infiltration = false
      two.role = role
      const v = s.vehicles.find((v) => v.name === name)!
      Object.assign(v, { x: one.x + 6, z: one.z + 6, roof: '' })
      v.y = sim.ground(v.x, v.z) + 9
      Object.assign((v.air ?? v.wing)!, { landed: false, vy: -4 })
      Object.assign(one, { x: v.x, y: v.y, z: v.z, vehicle: v.id })
      v.driver = 'one'
      sim['wreck'](v, one, 500)
      assert.ok(v.hp === 0 && !v.driver && !one.vehicle && (v.air ?? v.wing)!.landed, name)
      const run = (secs: number, c: Command = {}) => {
        for (let i = 0; i < secs * 60; i++) {
          s.zombies = []
          one.hp = two.hp = 100
          sim.step({ two: i ? {} : c })
        }
      }
      // Whoever flew it is elsewhere by now.
      Object.assign(one, { x: v.x + 60 })
      Object.assign(two, { x: v.x + 1.4, y: v.y, z: v.z, roof: '', inside: '' })
      run(0.1)
      const time = role === 'mechanic' ? trades.mechanic.wreck : service.field
      if (role === 'runner') assert.equal(sim.prompt('two'), 'Field-repair ' + name)
      run(time / 2, { use: true })
      assert.equal(v.hp, 0)
      run(time / 2 + 1)
      // A Mechanic goes on with it as long as they stand there.
      assert.ok(role === 'mechanic' ? v.hp >= service.fieldHull : v.hp === service.fieldHull, `${name}, ${role}: ${v.hp}`)
      const mended = v.hp
      run(0.1, { use: true })
      assert.equal(two.vehicle, v.id, 'and fly it')
      run(0.5)
      assert.ok(v.hp >= mended, 'it stands on the ground, and has not come down again')
    }
})

test('a paramotor in the lake is offered to nobody, and whoever walks off has left the job but not lost the work', async () => {
  const sim = await createSim(world, ['one', 'two']),
    s = sim.state,
    { one, two } = s.players,
    v = s.vehicles.find((v) => v.wing)!
  s.infiltration = false
  const run = (secs: number, c: Command = {}) => {
    for (let i = 0; i < secs * 60; i++) {
      s.zombies = []
      one.hp = two.hp = 100
      sim.step({ one: i ? {} : c })
    }
  }
  const down = (x: number, z: number) => {
    Object.assign(v, { x, z, y: sim.ground(x, z), hp: 0, roof: '', speed: 0 })
    Object.assign(v.wing!, { landed: true, vy: 0 })
    Object.assign(one, { x: x + 1.4, z, y: v.y, vy: 0, roof: '', inside: '' })
  }
  down(-1152, 1110)
  assert.ok(sim.water(v.x, v.z))
  for (const role of ['runner', 'mechanic'] as const) {
    one.role = role
    run(role === 'mechanic' ? 20 : 0.1)
    assert.ok(!/repair/i.test(sim.prompt('one')), sim.prompt('one'))
    assert.equal(v.hp, 0)
  }
  one.role = 'runner'
  down(-1007, 1460)
  run(10, { use: true })
  assert.equal(v.wing!.mechanic, 'one')
  const done = v.wing!.repair!
  assert.ok(done > 9)
  one.x += 30
  run(0.1)
  assert.ok(!v.wing!.mechanic && v.wing!.repair === done)
  one.x -= 30
  run(service.field - 10 + 0.5, { use: true })
  assert.equal(v.hp, service.fieldHull)
})

test('round a noise or a light they come and stand, and neither shake nor wheel about there', { timeout: 300000 }, async () => {
  // Twice a second each was given another spot by it, and turned round without end.
  // At a parked car with its alarm on, those kept out of the car shook as well.
  const { sim } = await at(0, 0), s = sim.state
  const ring = (x: number, z: number) => Array.from({ length: 16 }, (_, i) => ({ x: x + (6 + i) * Math.sin(i * 0.39), z: z + (6 + i) * Math.cos(i * 0.39) }))
    .filter((q) => !sim.blocked(q.x, q.z, 0.5) && !sim.water(q.x, q.z))
  const cars = s.vehicles.filter((v) => !v.air && !v.wing && !v.bag && !v.roof && !sim.water(v.x, v.z) && ring(v.x, v.z).length > 13).slice(0, 4)
  for (const kind of ['car', 'flare'] as const) {
    let turned = 0, back = 0, near = 0, all = 0
    for (const v of cars) {
      const y = sim.ground(v.x, v.z), p = s.players.p
      const [x, z] = kind === 'car' ? [v.x, v.z] : [v.x + 6, v.z + 6]
      Object.assign(p, { x: x + 70, z: z + 70, y: sim.ground(x + 70, z + 70), vy: 0 })
      s.zombies = []
      const set = ring(x, z).map((q) => {
        const m = sim.spawn({ ...q, y: sim.ground(q.x, q.z) }, '', 'shambler')
        return { m, x: m.x, z: m.z, yaw: m.yaw, dx: 0, dz: 0 }
      })
      s.lures = [{ id: kind === 'car' ? 'car:' + v.id : 'lure', kind, x, y, z, left: 25, radius: 60, source: { x, y: y + 1, z } }]
      for (let i = 0; i < 60 * 22; i++) {
        p.hp = 100
        sim.step({ p: {} })
        for (const o of set) {
          const { m } = o, dx = m.x - o.x, dz = m.z - o.z, step = Math.hypot(dx, dz) * Math.hypot(o.dx, o.dz)
          if (i > 600) {
            turned += Math.abs(wrap(m.yaw - o.yaw))
            if (step > 1.6e-5 && dx * o.dx + dz * o.dz < -0.3 * step) back++
          }
          Object.assign(o, { x: m.x, z: m.z, yaw: m.yaw, dx, dz })
        }
      }
      all += set.length
      near += set.filter(({ m }) => Math.hypot(m.x - x, m.z - z) < 7).length
    }
    const mins = (all * 12) / 60
    assert.ok(all > 40, `${all}`)
    assert.ok(near > all * 0.7, `${kind}: ${near} of ${all} came`)
    assert.ok(turned / 6.283 / mins < 10, `${kind}: ${(turned / 6.283 / mins).toFixed(1)} whole turns each a minute`)
    assert.ok(back / mins < 4, `${kind}: ${(back / mins).toFixed(1)} steps back each a minute`)
  }
})

test('one that slips from side to side along a creek’s wall finds its way on', async () => {
  const { sim, p } = await at(214.6, 962)
  const m = sim.spawn({ x: 154.6456080041276, y: 16.42, z: 892.0011574952827 }, '', 'shambler')
  const from = { x: m.x, z: m.z }
  Object.assign(m, { yaw: -0.08 })
  let turns = 0, was = m.x, way = 0
  for (let i = 0; i < 600; i++) {
    Object.assign(m, { alert: 20, tx: 153.25, tz: 874.86 })
    p.hp = 100
    sim.step({ p: {} })
    const d = m.x - was
    if (d * way < 0) turns++
    way = d || way
    was = m.x
  }
  assert.ok(turns < 40, `${turns} times it went the other way`)
  assert.ok(Math.hypot(m.x - from.x, m.z - from.z) > 5, 'it got on')
})
