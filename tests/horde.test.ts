import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createSim, horde, sky, type Command } from '../src/sim'
import type { World } from '../src/world'

// Flat ground at 4 m: a 5 m shed to climb and a 50 m hall that cannot be.
const field: World = {
  buildings: [
    { id: 'shed', h: 5, p: [[20, -10], [40, -10], [40, 10], [20, 10]] },
    { id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] },
  ],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(hour = 10) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: hour })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 200, yaw: 0, pitch: 0 })
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ one: c })
    }
  }
  return { sim, s, p, run }
}

test('bodies stay where they fall, draw the calm ones near them to feed, and are eaten away', async () => {
  const { sim, s, p, run } = await setup()
  Object.assign(p, { x: 0, z: 60 })
  const body = sim.spawn({ x: 0, y: 4, z: 0 })
  body.hp = 0
  body.dead = 0.01
  const diner = sim.spawn({ x: 12, y: 4, z: 0 })
  run(60 * 25)
  assert.ok(s.zombies.includes(body), 'still lying there after 25 s')
  assert.equal(diner.meal, body.id)
  assert.ok(Math.hypot(diner.x - body.x, diner.z - body.z) < 1, 'went to it')
  const left = body.flesh!
  assert.ok(left < 1)
  // One feeder takes about 40 s to finish a body; then it is gone.
  run(60 * 45)
  assert.ok(!s.zombies.includes(body), 'eaten away')
  assert.equal(diner.meal, undefined)
})

test('a feeding body hears gunfire at half the distance', async () => {
  const { sim, s, p, run } = await setup()
  p.gear = [{ name: 'Rifle', ammo: 30, reserve: 30 }]
  p.slot = 0
  Object.assign(p, { x: 0, z: 100 })
  const body = sim.spawn({ x: 0, y: 4, z: 0 })
  Object.assign(body, { hp: 0, dead: 0.01 })
  const feeding = sim.spawn({ x: 0.5, y: 4, z: 0 })
  const listening = sim.spawn({ x: 0, y: 4, z: 15 })
  feeding.meal = body.id
  run(2)
  run(1, { fire: true, yaw: Math.PI })
  assert.equal(feeding.alert, 0, 'feeding, 100 m from a 140 m report')
  assert.ok(listening.alert > 0)
  void s
})

test('fire spreads through a packed crowd', async () => {
  const { sim, run } = await setup()
  const crowd = [0, 1, 2, 3, 4, 5].map((i) => sim.spawn({ x: i * 0.6, y: 4, z: 0 }))
  crowd[0].burn = 6
  // Packed shoulder to shoulder: hold them in line, since only the spread is
  // under test and an idle crowd would otherwise drift apart.
  for (let i = 0; i < 60 * 3; i++) {
    crowd.forEach((m, j) => Object.assign(m, { x: j * 0.6, z: 0, speed: 0 }))
    run(1)
  }
  assert.ok(crowd.filter((m) => m.burn || m.hp <= 0).length >= 4, 'caught along the line')
})

test('the infected are quicker after dark and slower in the afternoon heat', async () => {
  for (const [hour, want] of [[22, horde.temper.night], [15, horde.temper.heat], [10, 1]] as const) {
    const { sim } = await setup(hour)
    assert.equal(sim.temper(), want)
  }
})

test('they pile against a low wall and climb onto the roof; a tall roof stays out of reach', async () => {
  const { sim, s, p, run } = await setup()
  Object.assign(p, { x: 30, y: 9, z: 0, roof: sky })
  const crowd = Array.from({ length: 16 }, (_, i) => sim.spawn({ x: 8 + (i % 4) * 1.2, y: 4, z: -2 + Math.floor(i / 4) * 1.2 }))
  for (const m of crowd) Object.assign(m, { alert: 20, tx: p.x, tz: p.z })
  let climbed = false
  for (let i = 0; i < 60 * 60 && !climbed; i++) {
    run(1)
    for (const m of crowd) if (m.hp > 0) m.alert = Math.max(m.alert, 5)
    climbed = crowd.some((m) => m.roof === sky && Math.abs(m.y - 9) < 0.7)
  }
  assert.ok(s.piles?.length, 'a pile formed')
  assert.ok(climbed, 'one reached the roof')
  const hp = p.hp
  let hurt = false
  for (let i = 0; i < 60 * 20 && !hurt; i++) {
    sim.step({ one: {} })
    hurt = p.hp < hp
  }
  assert.ok(hurt, 'and reached the player')

  const tall = await setup()
  Object.assign(tall.p, { x: -50, y: 54, z: 0, roof: sky })
  const below = Array.from({ length: 16 }, (_, i) => tall.sim.spawn({ x: -38 + (i % 4), y: 4, z: -2 + Math.floor(i / 4) }))
  for (const m of below) Object.assign(m, { alert: 20, tx: -50, tz: 0 })
  tall.run(60 * 30)
  assert.ok(!tall.s.piles?.length, 'no pile under a 50 m roof')
})

test('at dusk part of the most crowded district sets off for its neighbour', async () => {
  const { sim, s, run } = await setup(19.4)
  const source = s.sectors[9]
  const herd = Array.from({ length: 40 }, (_, i) => sim.spawn({ x: source.x + (i % 8) * 2, y: 4, z: source.z + Math.floor(i / 8) * 2 }))
  run(30)
  s.hours = 19.55
  const events = sim.step({})
  const moving = herd.filter((m) => m.trek)
  assert.ok(moving.length > 0 && moving.length < herd.length, 'a share sets off: ' + moving.length)
  assert.ok(events.some((e) => e.id === 'herd'))
  const trek = moving[0].trek!
  const start = Math.hypot(moving[0].x - trek.x, moving[0].z - trek.z)
  run(60 * 20)
  assert.ok(Math.hypot(moving[0].x - trek.x, moving[0].z - trek.z) < start - 10, 'walking there')
  // Only once a day.
  s.hours = 20
  assert.ok(!sim.step({}).some((e) => e.id === 'herd'))
})
