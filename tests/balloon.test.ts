import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim, type Command, type Simulation } from '../src/sim'
import { ball, balloonName, balloonSpec, mooring, pressed, wind } from '../src/balloon'
import { eyeIn } from '../src/openCraft'
import { within } from '../src/city'
import { packCommand, unpackCommand } from '../src/ats/wire'
import { joinZilker, unpackZilker } from '../src/zilker'
import type { World } from '../src/world'

const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World,
  await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer)
)
async function ready(ids = ['p']) {
  const sim = await createSim(world, ids)
  const s = sim.state,
    p = s.players.p,
    v = s.vehicles.find((v) => v.bag)!
  s.infiltration = false
  s.zombies = []
  Object.assign(p, { x: v.x, y: v.y, z: v.z + 1.4, roof: '', inside: '' })
  const run = (n: number, c: Command | (() => Command) = {}) => {
    for (let i = 0; i < n; i++) sim.step({ p: typeof c === 'function' ? c() : c })
  }
  const board = () => {
    assert.equal(sim.prompt('p'), 'Fly the balloon')
    sim.step({ p: { use: true } })
    assert.equal(p.vehicle, v.id)
  }
  return { sim, s, p, v, b: v.bag!, run, board }
}
// Up to a height and level there, as a pilot would with short burns.
const hold = (sim: Simulation, y: number) => () => {
  const v = sim.state.vehicles.find((a) => a.bag)!
  return { power: (y - v.y) * 0.1 - v.bag!.vy > 0.1 } as Command
}

test('the balloon stands on open ground, clear of trees, walls and roads', async () => {
  const { sim, v, b } = await ready()
  assert.deepEqual([v.name, v.x, v.z, v.yaw], [balloonName, mooring.x, mooring.z, mooring.yaw])
  assert.ok(b.landed && b.fuel === balloonSpec.tank && Math.abs(v.y - sim.ground(v.x, v.z)) < 0.01)
  assert.equal(pressed(sim, v, v.x, v.y, v.z), undefined)
  for (let i = 0; i < 24; i++) {
    const [x, z] = [v.x + Math.cos((i * Math.PI) / 12) * 14, v.z + Math.sin((i * Math.PI) / 12) * 14]
    assert.ok(within(x, z, sim.boundary) && !sim.blocked(x, z, 0.4) && !sim.wet(x, z))
    assert.ok(Math.abs(sim.ground(x, z) - v.y) < 1.7)
  }
  for (const [x, z] of world.trees!) assert.ok(Math.hypot(x - v.x, z - v.z) > 14)
})

test('the burner lifts it, the vent and time bring it down softly', async () => {
  const { v, b, run, board, sim } = await ready()
  board()
  const ground = v.y
  run(60 * 5, { power: true })
  assert.ok(!b.landed && b.fuel < 97 && b.fuel > 94.9, String(b.fuel))
  run(60 * 5)
  assert.ok(v.y - ground > 15 && v.y - ground < 60, String(v.y - ground))
  // Left alone it stops climbing and settles.
  run(60 * 50)
  assert.ok(b.vy < -0.5 && b.vy > -2.6, String(b.vy))
  // Forward burns and back vents, as the paramotor's stick does.
  const y = v.y
  run(60 * 9, { forward: 1 })
  assert.ok(b.vy > 1.5 && v.y > y)
  run(60 * 6, { brake: true })
  assert.ok(b.vy < -1.5, String(b.vy))
  let worst = 0
  for (let i = 0; i < 60 * 240 && !b.landed; i++) {
    worst = Math.min(worst, b.vy)
    sim.step({ p: {} })
  }
  assert.ok(b.landed && worst > -balloonSpec.soft, String(worst))
  assert.equal(sim.state.players.p.hp, 100)
  assert.equal(sim.prompt('p'), 'Exit the balloon')
})

test('the wind goes once round the compass with height, and some height always blows toward downtown', () => {
  for (let hours = 0; hours < 72; hours += 0.7) {
    const all = Array.from({ length: 90 }, (_, i) => wind(10 + i * 5, hours))
    for (let a = 0; a < 8; a++) {
      const [x, z] = [Math.sin((a * Math.PI) / 4), -Math.cos((a * Math.PI) / 4)]
      assert.ok(all.some((w) => (w.x * x + w.z * z) / w.speed > 0.99), 'no wind to ' + a * 45)
    }
    // East, a little north: from the park to downtown, and at a useful speed.
    assert.ok(all.some((w) => w.x > 6 && Math.abs(w.z) < 2.5))
    // Slow by the ground.
    assert.ok(wind(12, hours).speed < 2.6)
  }
})

test('from the Great Lawn the wind carries it along the lake to downtown on less than half a tank', async () => {
  const { sim, v, b, run, board } = await ready()
  board()
  // As a pilot would: every few seconds, the height whose wind points best at the next mark.
  let n = 0,
    y = 150
  for (const [x, z] of [[-1900, 1000], [-1100, 1010]])
    while (v.x < x && n < 60 * 480) {
      if (n++ % 300 === 0) {
        const far = Math.hypot(x - v.x, z - v.z)
        const worth = (h: number) => {
          const w = wind(h, sim.state.hours)
          return ((w.x * (x - v.x) + w.z * (z - v.z)) / far / w.speed) * Math.min(1, w.speed / 7) - Math.abs(h - v.y) * 0.0004
        }
        y = Array.from({ length: 37 }, (_, k) => 60 + k * 10).reduce((a, h) => (worth(h) > worth(a) ? h : a))
      }
      run(1, v.y - y > 25 && b.vy > -2 ? { brake: true } : hold(sim, y))
    }
  assert.ok(v.x >= -1100 && Math.abs(v.z - 1010) < 150, `at ${v.x}, ${v.z} after ${n / 60} s`)
  assert.ok(b.fuel > 50, 'left ' + b.fuel)
})

test('left and right push it across the way the pilot looks, gently, and do nothing on the ground', async () => {
  const { sim, v, b, run, board } = await ready()
  board()
  const from = [v.x, v.z, v.yaw]
  run(120, { right: 1 })
  assert.deepEqual([v.x, v.z, v.yaw], from)
  Object.assign(v, { y: v.y + 150 })
  const height = v.y
  // The push alone: the same flight with and without it.
  const flown = (c: Command) => {
    Object.assign(v, { x: from[0], z: from[1], y: height })
    Object.assign(b, { landed: false, lift: 0, vx: 0, vy: 0, vz: 0, strike: 0 })
    run(60 * 20, c)
    return { x: v.x, z: v.z, vx: b.vx, vz: b.vz, y: v.y, fuel: b.fuel }
  }
  for (const yaw of [0, 1.2, -2.5]) {
    const free = flown({ yaw }),
      right = flown({ yaw, right: 1 }),
      left = flown({ yaw, right: -1 })
    const way = v.yaw + yaw
    for (const [f, sign] of [[right, 1], [left, -1]] as const) {
      const px = f.vx - free.vx,
        pz = f.vz - free.vz
      assert.ok(Math.abs(Math.hypot(px, pz) - balloonSpec.push) < 0.25, String(Math.hypot(px, pz)))
      assert.ok((px * Math.cos(way) + pz * Math.sin(way)) * sign > 3.2)
      assert.ok(Math.hypot(f.x - free.x, f.z - free.z) > 45)
    }
    assert.equal(v.yaw, from[2])
  }
  // It cannot hold against the wind up high.
  assert.ok(wind(height, sim.state.hours).speed > balloonSpec.push * 2)
  // A thumb held sideways neither burns nor vents, and the button still burns.
  b.fuel = 80
  run(60, { right: 1, forward: 0.6 })
  assert.equal(b.fuel, 80)
  run(60, { right: 0.5, forward: 0.6 })
  assert.ok(b.fuel < 80)
  const left = b.fuel
  run(60, { right: 1, power: true })
  assert.ok(b.fuel < left)
})

test('shots leave with the wind, from over the rim, and pass the pilot\'s own craft', async () => {
  const { sim, s, p, v, b, run, board } = await ready()
  board()
  run(60 * 25, hold(sim, v.y + 60))
  // Straight down: the eye is out over the wicker.
  p.gear = [{ name: 'Rifle', ammo: 30, reserve: 60 }]
  p.slot = 0
  sim.step({ p: { pitch: -1.4, yaw: 0.6 } })
  const eye = eyeIn(v, p)
  assert.ok(Math.hypot(eye.x - v.x, eye.z - v.z) > 0.9 && eye.y > v.y + 1.2)
  sim.step({ p: { pitch: -1.4, yaw: 0.6, fire: true } })
  const shot = s.shots.at(-1)!
  assert.ok(shot && p.gear[0].ammo === 29)
  assert.ok(Math.abs(shot.vx - Math.sin(p.yaw) * Math.cos(1.4) * 1 * Math.hypot(shot.vx, shot.vy, shot.vz) - b.vx) < 40)
  assert.equal(v.hp, 100)
  // Behind and up through the envelope: their own cloth is no wall.
  run(20, { yaw: 3, pitch: 1.2 })
  sim.step({ p: { yaw: 3, pitch: 1.2, fire: true } })
  run(6, { yaw: 3, pitch: 1.2 })
  assert.equal(v.hp, 100)
  assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw - v.yaw), Math.cos(p.yaw - v.yaw))) > 2.9, 'turns right round')
})

test('hits tear the envelope: it leaks, comes down gently, and is patched on foot', async () => {
  const { sim, p, v, b, run, board } = await ready(['p', 'q'])
  const q = sim.state.players.q
  board()
  run(60 * 25, hold(sim, v.y + 40))
  // Another player fires into it from the grass.
  Object.assign(q, { x: v.x + 40, z: v.z, y: sim.ground(v.x + 40, v.z), roof: '', inside: '', gear: [{ name: 'Rifle', ammo: 30, reserve: 300 }], slot: 0, hp: 100 })
  const aim = () => ({ yaw: Math.atan2(v.x - q.x, q.z - v.z), pitch: Math.atan2(v.y + ball.y - q.y - 1.6, Math.hypot(v.x - q.x, v.z - q.z)) })
  for (let i = 0; i < 60 * 12; i++) sim.step({ q: { ...aim(), fire: true }, p: { power: true } })
  assert.ok(b.leak > 0.85 && v.hp < 20 && v.hp >= 1, String(b.leak))
  let worst = 0
  for (let i = 0; i < 60 * 120 && !b.landed; i++) {
    sim.step({ p: { power: true } })
    worst = Math.min(worst, b.vy)
  }
  assert.ok(b.landed && worst > -balloonSpec.soft, 'down at ' + worst)
  assert.equal(p.hp, 100)
  run(1, { use: true })
  assert.equal(p.vehicle, '')
  Object.assign(p, { x: v.x, z: v.z + 1.3 })
  assert.equal(sim.prompt('p'), 'Patch the envelope')
  run(1, { use: true })
  assert.equal(sim.prompt('p'), 'Fly the balloon')
  run(60 * (balloonSpec.patch + 1))
  assert.equal(b.leak, 0)
  assert.equal(v.hp, 100)
})

test('propane carried aboard goes on the line, and fills it on the ground', async () => {
  const { sim, p, b, run, board } = await ready()
  b.fuel = 40
  p.gear = [{ name: 'Pistol', ammo: 9, reserve: 0 }, { name: 'Propane tank', ammo: 1, reserve: 1 }]
  p.slot = 0
  assert.equal(sim.prompt('p'), 'Connect a propane tank')
  // Away from its mooring, where its crew would fill it.
  const v = sim.state.vehicles.find((a) => a.bag)!
  Object.assign(v, { x: v.x + 20 })
  Object.assign(p, { x: v.x })
  run(1, { use: true })
  assert.ok(Math.abs(b.fuel - 75) < 0.01, String(b.fuel))
  b.fuel = 90
  board()
  b.fuel = 0.05
  run(60, { power: true })
  assert.ok(b.fuel > 30 && !p.gear.some((a) => a.name === 'Propane tank'))
})

test('three passengers ride, shoot, and take the burner when the pilot jumps', async () => {
  const { sim, s, p, v, b, run, board } = await ready(['p', 'q', 'r', 't', 'u'])
  board()
  for (const id of ['q', 'r', 't', 'u']) {
    Object.assign(s.players[id], { x: v.x, y: v.y, z: v.z + 1.4, roof: '', inside: '' })
    if (id === 'u') assert.equal(sim.prompt(id), '')
    else {
      assert.equal(sim.prompt(id), 'Ride in the balloon')
      sim.step({ [id]: { use: true } })
      assert.equal(s.players[id].seat, v.id)
    }
  }
  run(60 * 25, hold(sim, v.y + 90))
  const q = s.players.q
  assert.ok(Math.hypot(q.x - v.x, q.z - v.z) < 0.8 && Math.abs(q.y - v.y) < 0.2)
  q.gear = [{ name: 'Shotgun', ammo: 5, reserve: 9 }]
  q.slot = 0
  sim.step({ q: { fire: true, pitch: -0.9 } })
  assert.equal(q.gear[0].ammo, 4)
  assert.equal(b.leak, 0)
  assert.match(sim.prompt('p'), /^Bail out · \d+ m$/)
  run(1, { use: true })
  assert.equal(p.rig?.phase, 'freefall')
  sim.step({})
  sim.step({})
  assert.equal(v.driver, 'q')
  assert.ok(q.vehicle === v.id && !q.seat && v.riders!.join() === 'r,t')
  const y = v.y
  for (let i = 0; i < 60 * 8; i++) sim.step({ q: { power: true } })
  assert.ok(v.y > y)
})

test('it meets walls, trees, roofs and the edge of the map without passing through', async () => {
  const { sim, v, b, run, board } = await ready()
  board()
  run(60 * 8, { power: true })
  // Upwind of the tallest tower downtown, below its roof.
  const tower = sim.access.find((a) => a.id === '548904')!
  let y = 60
  while (wind(y, sim.state.hours).x < 7) y += 5
  Object.assign(v, { x: tower.x - 90, z: tower.z, y })
  Object.assign(b, { vx: 8, vz: 0, vy: 0 })
  let touched = false
  for (let i = 0; i < 60 * 60; i++) {
    run(1, hold(sim, y))
    const at = pressed(sim, v, v.x, v.y, v.z)
    touched ||= b.strike > 0
    assert.ok(!at || at.depth < 6, 'inside by ' + at?.depth)
    assert.ok(!sim.solid(v.x, v.y + 1, v.z) && !sim.solid(v.x, v.y + ball.y, v.z))
  }
  assert.ok(touched, 'never met the tower')
  // Onto its roof from above.
  Object.assign(v, { x: tower.roofX, z: tower.roofZ, y: tower.roofY + 6 })
  Object.assign(b, { vx: 0, vz: 0, vy: -1, lift: -0.3, landed: false })
  for (let i = 0; i < 60 * 20 && !b.landed; i++) run(1, { brake: true })
  assert.ok(b.landed && v.y > tower.roofY - 0.1)
  // To the edge, on whatever wind.
  Object.assign(v, { x: -1650, z: 1480, y: 260 })
  Object.assign(b, { landed: false, lift: 0, vx: 0, vz: 0 })
  for (let i = 0; i < 60 * 300; i++) run(1, hold(sim, 330))
  assert.ok(within(v.x, v.z, sim.boundary))
})

test('the burner draws the infected near by and drifting does not', async () => {
  const { sim, v, run, board } = await ready()
  board()
  run(60 * 6, { power: true })
  run(60 * 6)
  const m = sim.spawn({ x: v.x + 30, y: sim.ground(v.x + 30, v.z), z: v.z })
  run(1)
  m.alert = 0
  m.yaw = Math.PI / 2
  run(40)
  assert.equal(m.alert, 0)
  run(40, { power: true })
  assert.ok(m.alert > 0)
})

test('on the ground the infected reach those in the basket, not the cloth', async () => {
  const { sim, p, v, b, run, board } = await ready()
  board()
  sim.spawn({ x: v.x + 3, y: v.y, z: v.z })
  run(60 * 8)
  assert.ok(p.hp < 100 && b.leak === 0, p.hp + ' ' + b.leak)
})

test('saves keep a flight, older ones gain the balloon, and an untouched one follows its entry', async () => {
  const { sim, v, run, board } = await ready()
  board()
  run(60 * 10, { power: true })
  const kept = JSON.parse(JSON.stringify(v))
  sim.load(sim.save())
  assert.deepEqual(JSON.parse(JSON.stringify(sim.state.vehicles.find((a) => a.bag))), kept)
  const old = JSON.parse(sim.save())
  delete old.balloonRevision
  old.state.vehicles = old.state.vehicles.filter((a: { bag?: object }) => !a.bag)
  Object.assign(old.state.players.p, { vehicle: '' })
  sim.load(JSON.stringify(old))
  const fresh = sim.state.vehicles.find((a) => a.bag)!
  assert.deepEqual([fresh.id, fresh.x, fresh.z, fresh.bag!.fuel], ['balloon', mooring.x, mooring.z, balloonSpec.tank])
  // Moored where an earlier map kept it, and one flown away from there.
  const home: [number, number] = [mooring.x + 200, mooring.z - 30]
  Object.assign(fresh, { x: home[0], z: home[1] })
  fresh.bag!.home = home
  sim.load(sim.save())
  assert.equal(sim.state.vehicles.find((a) => a.bag)!.x, mooring.x)
  const away = sim.state.vehicles.find((a) => a.bag)!
  Object.assign(away, { x: home[0] + 60, z: home[1] })
  away.bag!.home = home
  sim.load(sim.save())
  assert.equal(sim.state.vehicles.find((a) => a.bag)!.x, home[0] + 60)
})

test('left behind, it is fetched home and filled; the wire carries its controls', async () => {
  const { sim, s, v, b, run } = await ready()
  Object.assign(v, { x: v.x + 600, y: sim.ground(v.x + 600, v.z) })
  b.fuel = 12
  run(1)
  assert.ok(v.bag!.left !== undefined)
  s.hours += balloonSpec.adrift + 0.01
  run(1)
  assert.deepEqual([v.x, v.z, v.bag!.fuel], [mooring.x, mooring.z, balloonSpec.tank])
  assert.deepEqual(unpackCommand(packCommand({ power: true, brake: true, right: 1 })), { power: true, brake: true, right: 1 })
})
