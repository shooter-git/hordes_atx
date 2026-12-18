import { strict as assert } from 'node:assert'
import test from 'node:test'
import { chute, createSim, sky, type Command } from '../src/sim'
import type { World } from '../src/world'

// A 200 m tower beside a 40 m block, on flat ground at 4 m.
const world: World = {
  buildings: [
    { id: 'tower', h: 200, p: [[0, 0], [30, 0], [30, 30], [0, 30]] },
    { id: 'low', h: 40, p: [[-40, -420], [70, -420], [70, -240], [-40, -240]] },
  ],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[-100, 1250], [-100, -550]], w: 20 }],
}
const top = 204

// Stand on the tower roof 1 m from its north edge, facing north (-z).
async function onTower() {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], infiltration: false })
  Object.assign(p, { x: 15, y: top, z: 1, yaw: 0, pitch: 0, roof: sky, inside: '' })
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) sim.step({ p: c })
  }
  return { sim, s, p, run }
}

test('a rooftop edge offers a BASE jump with the drop below', async () => {
  const { sim, p } = await onTower()
  assert.match(sim.prompt('p'), /^BASE jump · 200 m$/)
  assert.equal(sim.actionable('p'), true)
  // Facing back across the roof there is no edge within reach.
  p.yaw = Math.PI
  p.z = 15
  assert.equal(sim.prompt('p'), '')
  assert.equal(sim.actionable('p'), false)
})

test('freefall follows a 54 m/s terminal body: 4.9 m after one second, 19 m after two', async () => {
  const { sim, p, run } = await onTower()
  sim.step({ p: { use: true } })
  assert.equal(p.rig?.phase, 'freefall')
  const start = p.y
  run(59)
  assert.ok(Math.abs(start + 0.8 * 1 - 4.9 - p.y) < 0.6, 'after 1 s: ' + (start - p.y))
  run(60)
  // A 0.8 m/s hop at the exit adds about 1.6 m over two seconds.
  assert.ok(Math.abs(start + 1.6 - 19.2 - p.y) < 1.2, 'after 2 s: ' + (start - p.y))
  // 18.8 m/s from a standing drop, less the 0.8 m/s hop.
  assert.ok(Math.abs(-p.vy - 18) < 0.5, 'speed after 2 s: ' + -p.vy)
})

test('a pull at two seconds flies the canopy within about two more and 30 to 60 m', async () => {
  const { sim, p, run } = await onTower()
  sim.step({ p: { use: true } })
  run(119)
  const pulled = p.y
  sim.step({ p: { jump: true } })
  assert.equal(p.rig?.phase, 'deploy')
  let n = 0
  while (p.rig?.phase === 'deploy') {
    sim.step({ p: {} })
    n++
  }
  assert.equal(p.rig?.phase, 'canopy')
  assert.ok(Math.abs(n / 60 - chute.opening) < 0.05)
  const lost = pulled - p.y
  assert.ok(lost > 30 && lost < 60, 'altitude lost in the opening: ' + lost)
})

test('full flight glides at 10 m/s forward and 4.5 m/s sink; brakes slow both', async () => {
  const { sim, p, run } = await onTower()
  sim.step({ p: { use: true } })
  run(30)
  sim.step({ p: { jump: true } })
  run(60 * 6)
  const r = p.rig!
  assert.equal(r.phase, 'canopy')
  assert.ok(Math.abs(r.speed - 10) < 0.2, 'forward ' + r.speed)
  assert.ok(Math.abs(-p.vy - 4.5) < 0.2, 'sink ' + -p.vy)
  run(60 * 5, { forward: -0.5 })
  assert.ok(Math.abs(r.speed - 7) < 0.3, 'half-brake forward ' + r.speed)
  assert.ok(Math.abs(-p.vy - 2.8) < 0.3, 'half-brake sink ' + -p.vy)
  // One toggle turns about 33 degrees a second at 30 degrees of bank.
  run(60 * 2)
  const before = r.heading
  run(60 * 3, { right: 1 })
  const rate = (r.heading - before) / 3
  assert.ok(rate > 0.35 && rate < 0.65, 'turn rate ' + rate)
  assert.ok(r.bank > 0.3 && r.bank < 0.65, 'bank ' + r.bank)
  // A one-toggle turn keeps flying speed and pays for it in height.
  assert.ok(Math.abs(r.speed - 10) < 0.3, 'speed in the turn ' + r.speed)
  assert.ok(-p.vy > 5.5, 'sink in the turn ' + -p.vy)
})

test('a flare at the bottom lands softly; an unflared full-flight landing hurts', async () => {
  for (const flare of [true, false]) {
    const { sim, p, run } = await onTower()
    sim.step({ p: { use: true } })
    run(20)
    sim.step({ p: { jump: true } })
    // Fly south, away from the tower, then hold full flight to the ground.
    let landed = false
    for (let i = 0; i < 60 * 60 && !landed; i++) {
      const agl = p.y - sim.support(p.x, p.z, p.y + 0.3).y
      sim.step({ p: { brake: flare && agl < 3 } })
      landed = p.rig?.phase === 'down'
    }
    assert.ok(landed, 'landed')
    if (flare) assert.equal(p.hp, 100)
    else assert.ok(p.hp < 85, 'hp ' + p.hp)
  }
})

test('a canopy glides onto a lower roof and the jumper can walk it', async () => {
  const { sim, p, run } = await onTower()
  sim.step({ p: { use: true } })
  run(20)
  sim.step({ p: { jump: true } })
  // Glide north toward the 40 m block 240 m away; flare over its roof.
  let i = 0
  for (; i < 60 * 90 && p.rig?.phase !== 'down'; i++) sim.step({ p: { brake: p.z < -250 && p.y - 44 < 3 } })
  assert.equal(p.rig?.phase, 'down')
  assert.equal(p.roof, sky)
  assert.ok(Math.abs(p.y - 44) < 0.1)
  run(80)
  assert.equal(p.rig?.phase, 'spent')
  // The spent canopy is repacked standing still, then the next jump is open.
  assert.equal(sim.prompt('p'), 'Repack canopy')
  sim.step({ p: { use: true } })
  run(60 * chute.repack + 2)
  assert.equal(p.rig, undefined)
})

test('a jumper who never pulls does not survive a 200 m fall', async () => {
  const { sim, p, run } = await onTower()
  sim.step({ p: { use: true } })
  run(60 * 12)
  assert.equal(p.hp, 0)
})
