import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import type { Mesh } from 'three'
import { City } from '../src/city'
import { createSim } from '../src/sim'
import { bankWall, byLamar, crossingAt, crossings, eastWall, inLamar, lamarAt, lamarDeck, lamarDip, lamarWay, westWall } from '../src/lamarPlan'
import { lamarUnderpass } from '../src/lamarUnderpass'
import { shoalBarrier } from '../src/shoalSpans'
import { paint } from '../src/mesh'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const middle = -3.85

test('Both carriageways run under the bridges without a step and with room for a bus', () => {
  for (const d of [-8.2, 0.7]) {
    let last = city.ground(...lamarAt(-6, d), 7.5)
    for (let s = -6; s <= 298; s += 0.5) {
      const y = city.ground(...lamarAt(s, d), last)
      assert.ok(Math.abs(y - last) < 0.12, [s, d, y, last].join())
      last = y
    }
  }
  // The steel girders hang 1.4 m below the deck.
  for (const c of crossings) assert.ok(c.y - 1.4 - lamarDip(c.to) > 3.4, c.id)
})
test('The bridges carry West Third Street, the track and the path level with the banks', () => {
  for (const c of crossings)
    for (const t of [c.from + 1.2, (c.from + c.to) / 2, c.to - 1.2]) {
      let last: number | undefined
      for (let d = -30; d <= 30; d += 0.5) {
        const y = city.ground(...crossingAt(c, t, d))
        if (last !== undefined) assert.ok(Math.abs(y - last) < 0.35, [c.id, t, d, y, last].join())
        last = y
      }
      const [x, z] = crossingAt(c, t, middle)
      assert.equal(city.ground(x, z), c.y)
      assert.ok(city.ground(x, z, lamarDip(t)) < c.y - 4)
      assert.equal(lamarDeck(x, z, lamarDip(t)), undefined)
    }
})
test('Walls stop those below and rails those above, and the bridges stay open', () => {
  for (const wall of [westWall, eastWall])
    for (let s = wall.from + 2; s < wall.to - 2; s += 3) {
      const p = lamarAt(s, wall.at(s)),
        over = lamarDeck(...p) !== undefined
      assert.ok(shoalBarrier(...p, lamarDip(s), 0.32), 'below ' + s)
      if (!over) assert.ok(shoalBarrier(...p, city.ground(...lamarAt(s, wall.at(s) * 1.4)), 0.32), 'above ' + s)
    }
  assert.ok(shoalBarrier(...lamarAt(bankWall.s, 20), 6, 0.32))
  for (const c of crossings) {
    const mid = (c.from + c.to) / 2
    for (let d = -18; d < 11; d += 0.5) assert.ok(!shoalBarrier(...crossingAt(c, mid, d), c.y, 0.32), c.id + d)
    for (const t of [c.from, c.to]) {
      assert.ok(shoalBarrier(...crossingAt(c, t, middle), c.y, 0.32), c.id + t)
      assert.ok(!shoalBarrier(...crossingAt(c, t, 0.7), lamarDip(t), 0.32), 'lane under ' + c.id)
    }
  }
})
test('The mapped street meets its bridge', () => {
  const third = world.roads.filter((r) => r.name === 'W 3RD ST' && r.p.every(([x, z]) => byLamar(x, z)))
  assert.equal(third.length, 1)
  for (const p of third[0].p) {
    const [s, d] = inLamar(...p)
    assert.ok(Math.abs(s + 0.085 * d - 161.7) < 1, String(s))
  }
})

async function empty() {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  sim.state.infiltration = false
  sim.state.vehicles = sim.state.vehicles.filter((v) => !byLamar(v.x, v.z))
  return sim
}
test('A walker goes through the dip, over both bridges, and cannot step off or through', async () => {
  const sim = await empty(),
    p = sim.state.players.p
  const walk = (from: [number, number], to: [number, number], steps: number, y: number) => {
    const [x, z] = lamarAt(...from),
      [X, Z] = lamarAt(...to)
    Object.assign(p, { x, z, y })
    for (let i = 0; i < steps && Math.hypot(p.x - X, p.z - Z) > 1; i++) sim.step({ p: { forward: 1, yaw: Math.atan2(X - p.x, p.z - Z) } })
    return inLamar(p.x, p.z)
  }
  assert.ok(walk([120, -12.8], [200, -12.8], 2600, lamarDip(120))[0] > 198)
  assert.ok(p.y < 10)
  for (const c of crossings) {
    const mid = (c.from + c.to) / 2 + 0.7
    assert.ok(walk([mid + 1.4, -18], [mid - 0.6, 9], 1200, c.y)[1] > 7.5, c.id)
    assert.ok(Math.abs(p.y - c.y) < 0.4)
  }
  // At the rail beside the wall, and at the wall's foot.
  assert.ok(walk([210, -19], [210, -5], 500, city.ground(...lamarAt(210, -19)))[1] < westWall.at(210))
  assert.ok(walk([210, -5], [210, -22], 500, lamarDip(210))[1] > westWall.at(210))
})
test('A car drives each way under the bridges', async () => {
  const sim = await empty(),
    p = sim.state.players.p,
    v = sim.state.vehicles.find((a) => !a.wing && !a.air && !a.bag)!
  v.name = 'Sedan'
  for (const [from, to, d] of [[60, 250, 0.7], [250, 60, -8.2]]) {
    const [x, z] = lamarAt(from, d),
      [X, Z] = lamarAt(to, d)
    Object.assign(v, { x, z, y: lamarDip(from), yaw: Math.atan2(X - x, z - Z), speed: 0, hp: 100 })
    const [px, pz] = lamarAt(from, d + 2.6)
    Object.assign(p, { x: px, z: pz, y: lamarDip(from) })
    sim.step({ p: { use: true } })
    assert.equal(p.vehicle, v.id)
    let least = Infinity
    for (let i = 0; i < 1500 && Math.hypot(v.x - X, v.z - Z) > 5; i++) {
      sim.step({ p: { forward: v.speed < 14 ? 1 : 0 } })
      least = Math.min(least, v.y)
    }
    assert.ok(Math.hypot(v.x - X, v.z - Z) < 8, [from, inLamar(v.x, v.z)].join())
    assert.ok(least < 5.8, 'through the dip, not over it')
    assert.equal(v.hp, 100)
    v.speed = 0
    sim.step({ p: {} })
    sim.step({ p: { use: true } })
    assert.ok(!p.vehicle)
  }
})
test('The infected find the way round the walls, both ways', async () => {
  const sim = await empty()
  const near = (a: [number, number], b: [number, number], up?: number) => {
    const m = { x: 0, y: 0, z: 0 },
      t = { x: 0, y: 0, z: 0 }
    ;[m.x, m.z] = lamarAt(...a)
    ;[t.x, t.z] = lamarAt(...b)
    m.y = city.ground(m.x, m.z, a[1] > -14 && a[1] < 6 ? lamarDip(a[0]) : 14)
    t.y = up ?? city.ground(t.x, t.z, b[1] > -14 && b[1] < 6 ? lamarDip(b[0]) : 14)
    // Straight for the next corner, sliding along nothing: only free steps count.
    for (let i = 0; i < 6000; i++) {
      if (Math.hypot(m.x - t.x, m.z - t.z) < 1.5 && Math.abs(m.y - t.y) < 1) return i
      const [X, Z] = lamarWay(m, t) ?? [t.x, t.z],
        l = Math.hypot(X - m.x, Z - m.z) || 1,
        x = m.x + ((X - m.x) / l) * 0.2,
        z = m.z + ((Z - m.z) / l) * 0.2
      if (shoalBarrier(x, z, m.y, 0.32)) assert.fail('stuck at ' + inLamar(m.x, m.z).map(Math.round) + ' from ' + a + ' to ' + b)
      Object.assign(m, { x, z, y: city.ground(x, z, m.y) })
    }
    assert.fail('never came from ' + a + ' to ' + b)
  }
  const places: [number, number][] = [[200, -4], [160, 0.7], [130, -9], [200, -18], [140, -19], [190, 10], [270, 9.5], [90, 0], [115, 20]]
  for (const a of places) for (const b of places) if (a !== b) near(a, b)
  // Someone up on a bridge, from below and from either bank.
  for (const c of crossings) {
    const [x, z] = crossingAt(c, (c.from + c.to) / 2, 1)
    for (const a of places) near(a, inLamar(x, z), c.y)
  }
  assert.ok(sim)
})
test('A car left on the old valley floor by an earlier save stands on the street', async () => {
  const sim = await empty(),
    [car, second] = (await createSim(world, ['p'], 'runner')).state.vehicles.filter((v) => !v.wing && !v.air && !v.bag)
  sim.state.vehicles = [car, second]
  const [x, z] = lamarAt(130, 0.7),
    [X, Z] = lamarAt(130, 12)
  Object.assign(car, { x, z, y: 7.4 })
  Object.assign(second, { x: X, z: Z, y: 8.9 })
  const later = await createSim(world, ['p'], 'runner')
  later.load(sim.save())
  const at = (id: string) => later.state.vehicles.find((v) => v.id === id)!
  assert.ok(Math.abs(at(car.id).y - lamarDip(130)) < 0.05)
  assert.ok(at(second.id).y > 12)
})
test('The walls and bridges stay light', () => {
  const group = lamarUnderpass(paint)
  let triangles = 0
  group.traverse((o) => {
    const g = (o as Mesh).geometry
    if (!g) return
    triangles += g.index!.count / 3
    assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite))
  })
  assert.ok(triangles < 30000, String(triangles))
  console.log('underpass triangles', triangles)
})
