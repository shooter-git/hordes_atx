import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

// Flat ground at 4 m with the avenue running north from the player.
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[20, 15], [40, 15], [40, 35], [20, 35]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 0, yaw: 0, pitch: 0 })
  sim.sight = 100
  const run = (n: number, c = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ one: c })
    }
  }
  return { sim, s, p, run }
}

test('bodies beyond sight sleep in place and drop out of the active set', async () => {
  const { sim, p, run } = await setup()
  const near = sim.spawn({ x: 0, y: 4, z: -40 }),
    far = sim.spawn({ x: 0, y: 4, z: -400 })
  run(31)
  assert.ok(sim.active.includes(near))
  assert.ok(!sim.active.includes(far))
  const at = { x: far.x, z: far.z }
  run(600)
  assert.deepEqual({ x: far.x, z: far.z }, at, 'a sleeper does not wander')
  // Walking toward it wakes it within half a second of entering sight.
  Object.assign(p, { z: -330 })
  run(31)
  assert.ok(sim.active.includes(far))
})

test('gunfire, damage and alarms wake sleepers beyond sight', async () => {
  const { sim, s, p, run } = await setup()
  p.gear = [{ name: 'Rifle', ammo: 30, reserve: 30 }]
  p.slot = 0
  const heard = sim.spawn({ x: 0, y: 4, z: 120 })
  run(31)
  assert.ok(!sim.active.includes(heard))
  // A rifle report carries 140 m; the sleeper turns toward it at once.
  run(1, { fire: true, yaw: 0 })
  run(1)
  assert.ok(heard.alert > 0 && sim.active.includes(heard))
  // A sleeper struck directly wakes the same step it is hit.
  const struck = sim.spawn({ x: 300, y: 4, z: 300 })
  run(31)
  assert.ok(!sim.active.includes(struck))
  ;(sim as unknown as { damage: (m: typeof struck, p: typeof s.players.one, d: number) => void }).damage(struck, p, 10)
  run(1)
  assert.ok(sim.active.includes(struck))
})

test('district counts stay exact while most of the roster sleeps', async () => {
  const { sim, s, run } = await setup()
  for (let i = 0; i < 400; i++) sim.spawn({ x: ((i * 37) % 900) - 450, y: 4, z: ((i * 53) % 900) - 450 })
  run(95)
  const counted = s.sectors.map(() => 0)
  for (const m of s.zombies) {
    if (m.hp <= 0) continue
    let best = 0
    s.sectors.forEach((a, i) => {
      if ((a.x - m.x) ** 2 + (a.z - m.z) ** 2 < (s.sectors[best].x - m.x) ** 2 + (s.sectors[best].z - m.z) ** 2) best = i
    })
    counted[best]++
  }
  assert.deepEqual(s.sectors.map((a) => a.count), counted)
  assert.equal(s.remaining, s.zombies.filter((m) => m.hp > 0).length)
  assert.ok(sim.active.length < s.zombies.length / 4)
})

test('a replaced roster never leaves ghosts for shots to strike', async () => {
  const { sim, s, p, run } = await setup()
  p.gear = [{ name: 'Rifle', ammo: 30, reserve: 30 }]
  p.slot = 0
  const ghost = sim.spawn({ x: 0, y: 4, z: -6 })
  ghost.hp = 5000
  run(2)
  s.zombies = []
  const real = sim.spawn({ x: 0, y: 4, z: -6 })
  const hp = real.hp
  run(1, { fire: true, yaw: 0, pitch: -0.2 })
  run(10)
  assert.ok(real.hp < hp)
  assert.equal(ghost.hp, 5000)
})

test('the Drowned are no part of how many are left, asleep or awake', async () => {
  const { sim, s, run } = await setup()
  for (const z of [-40, -400]) {
    sim.spawn({ x: 0, y: 4, z })
    sim.spawn({ x: 6, y: 4, z }, '', 'drowned')
  }
  const left = () => [s.remaining, s.sectors.reduce((n, a) => n + a.count, 0)]
  // Counted anew when somebody has come or gone, and otherwise from who is awake.
  run(1)
  assert.deepEqual(left(), [2, 2])
  run(61)
  assert.ok(sim.active.length < s.zombies.length)
  assert.deepEqual(left(), [2, 2])
})
