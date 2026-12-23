import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createSim, gear, weapons, type Command } from '../src/sim'
import { arc, armed, carried, drawTime, drawn, eyeIn, sighting, wingEye, wingModes } from '../src/openCraft'
import { held, packCommand, unpackCommand } from '../src/ats/wire'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
// Over the lake at a height nothing reaches, so that a flight is only a flight.
async function aloft(name = 'Rifle', height = 90) {
  const sim = await createSim(world, ['p'], 'marksman')
  const s = sim.state,
    p = s.players.p,
    v = s.vehicles.find((v) => v.wing)!
  s.infiltration = false
  s.zombies = []
  s.nextWave = 1e9
  Object.assign(v, { x: -700, z: 1330, y: height, yaw: Math.PI / 2, speed: 11, driver: 'p' })
  // With the gun drawn, unless a test puts it back.
  Object.assign(v.wing!, { landed: false, inflation: 1, out: 1, gun: true })
  Object.assign(p, { x: v.x, y: v.y, z: v.z, vehicle: v.id, roof: '', slot: 0 })
  p.gear = [
    { name, ammo: weapons[name].mag, reserve: 60 },
    { name: 'Crowbar', ammo: 90, reserve: 0 },
    { name: 'Molotov', ammo: 5, reserve: 0 },
  ]
  sim.recount()
  const fly = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) sim.step({ p: c })
  }
  return { sim, s, p, v, w: v.wing!, fly }
}

test('Fire fires a drawn gun and power alone works the throttle', async () => {
  const { p, w, v, fly } = await aloft()
  fly(1, { fire: true })
  assert.equal(p.gear[0].ammo, weapons.Rifle.mag - 1)
  fly(40, { fire: true })
  assert.ok(p.gear[0].ammo < weapons.Rifle.mag - 3, 'held down, it goes on')
  assert.equal(w.throttle, 0)
  const ammo = p.gear[0].ammo
  fly(60, { power: true })
  assert.equal(p.gear[0].ammo, ammo)
  assert.ok(w.throttle > 0.95 && w.vy > 0)
  // Both at once, with the brakes left alone.
  const y = v.y
  fly(60, { power: true, fire: true, aim: true })
  assert.ok(p.gear[0].ammo < ammo && v.y > y + 2 && w.throttle > 0.99)
  assert.equal(p.aim, true)
})

test('the pilot flies with the controls in hand, and a press of Fire draws before it fires', async () => {
  const { p, v, w, fly } = await aloft()
  Object.assign(w, { out: 0, gun: false })
  const full = p.gear[0].ammo
  fly(30, { forward: 1 })
  assert.equal(drawn(v), 0)
  assert.equal(sighting(p, v), false)
  // A tap: the gun comes out and nothing is fired.
  fly(1, { fire: true })
  fly(Math.round(drawTime * 60) - 3)
  assert.ok(drawn(v) > 0.9 && drawn(v) < 1)
  assert.equal(sighting(p, v), false)
  fly(5)
  assert.equal(drawn(v), 1)
  assert.equal(p.gear[0].ammo, full)
  assert.equal(sighting(p, v), true)
  fly(1, { fire: true })
  assert.equal(p.gear[0].ammo, full - 1)
  // Forward still climbs with the gun out.
  fly(60, { forward: 1 })
  assert.ok(w.throttle > 0.95 && drawn(v) === 1)
  // Held through the draw, it fires as soon as it can.
  fly(1, { use: true })
  fly(70)
  assert.equal(drawn(v), 0)
  const left = p.gear[0].ammo
  fly(Math.round(drawTime * 60) - 2, { fire: true })
  assert.equal(p.gear[0].ammo, left)
  fly(6, { fire: true })
  assert.ok(p.gear[0].ammo < left)
})

test('Use stows the gun, the brakes take the hands back, and a held trigger does not draw again', async () => {
  const { p, v, w, fly } = await aloft()
  fly(1, { use: true })
  assert.equal(p.vehicle, v.id, 'Use does not leave the wing in the air')
  fly(60)
  assert.equal(drawn(v), 0)
  fly(1, { use: true })
  fly(60)
  assert.equal(drawn(v), 1)
  // A flare with the trigger and Aim still down.
  fly(10, { fire: true, aim: true })
  fly(60, { fire: true, aim: true, brake: true })
  assert.ok(w.brake > 0.9 && drawn(v) === 0 && !p.aim)
  fly(60, { fire: true, aim: true })
  assert.equal(drawn(v), 0)
  fly(1)
  fly(70, { aim: true })
  assert.ok(drawn(v) === 1 && p.aim)
  // The stick hauled right back is the same; a little back is not.
  fly(30, { forward: -0.4 })
  assert.equal(drawn(v), 1)
  fly(60, { forward: -1 })
  assert.equal(drawn(v), 0)
})

test('a reload stops as the gun is put by, the wheel brings the same gun back, and a number its own', async () => {
  const { p, v, fly } = await aloft()
  p.gear[0].ammo = 2
  fly(5, { reload: true })
  assert.ok(p.reload > 0)
  fly(1, { use: true })
  assert.equal(p.reload, 0)
  fly(60)
  assert.equal(p.gear[0].ammo, 2)
  fly(1, { cycle: 1 })
  fly(20)
  assert.equal(p.gear[p.slot].name, 'Rifle')
  fly(1, { use: true })
  fly(60)
  fly(1, { slot: 2 })
  fly(60)
  assert.equal(p.gear[p.slot].name, 'Molotov')
  assert.equal(drawn(v), 1)
})

test('a kit on Fire works from the controls without the gun', async () => {
  const { v, w, fly } = await aloft()
  Object.assign(w, { out: 0, gun: false })
  v.kits = { flares: true }
  v.flares = 3
  fly(1, { arm: 1 })
  fly(5, { fire: true })
  assert.equal(v.flares, 2)
  fly(60)
  assert.equal(drawn(v), 0)
})

test('a round keeps the speed of the wing, and an assisted one still flies down the line of sight', async () => {
  const { s, p, v, fly } = await aloft('Pistol')
  fly(1, { yaw: 0 })
  const speed = weapons.Pistol.speed
  // Abeam, to the south: the wing's own way is all sideways.
  fly(1, { yaw: Math.PI / 2, fire: true })
  const b = s.shots[0]
  assert.ok(Math.abs(b.vz - speed) < 8 && Math.abs(b.vx - v.speed) < 3, `${b.vx} ${b.vz}`)
  assert.ok(Math.abs(b.x - p.x) < 1 && b.y > p.y + wingEye - 0.6)
  s.shots = []
  fly(40)
  delete p.recoil
  fly(1, { yaw: Math.PI / 2, fire: true, assist: true, aim: true })
  const a = s.shots[0]
  assert.ok(Math.abs(a.vx) < 1.5 && a.cone > 0, `${a.vx}`)
})

test('what is thrown falls along the wing’s way, as the drawn arc says', async () => {
  const { sim, s, p, v, fly } = await aloft('Pistol', 60)
  p.slot = 2
  fly(1, { pitch: -0.9 })
  const arc = sim.predictThrow('p')!
  assert.ok(arc.length > 20)
  // Dropped nearly straight down and to the side, it still drifts ahead.
  const from = v.x
  fly(1, { pitch: -0.9, yaw: Math.PI / 2, fire: true })
  const flying = () => s.shots.length > 0
  for (let i = 0; i < 60 && !flying(); i++) fly(1, { pitch: -0.9, yaw: Math.PI / 2 })
  assert.equal(p.gear[2].ammo, 4)
  let last = { ...s.shots[0] }
  while (flying()) {
    last = { ...s.shots[0] }
    fly(1)
  }
  assert.ok(last.x > from + 25, 'carried on ahead: ' + (last.x - from).toFixed(1))
  assert.ok(last.y < 3)
})

test('the canopy, the cage and the pilot never stop the pilot’s own shots', async () => {
  const { s, p, v, fly } = await aloft('Revolver')
  for (const [yaw, pitch] of [[0, 1.4], [2.6, 0], [-2.6, 0.2], [0, -1.4], [1.5, 0.9]]) {
    p.gear[0].ammo = 6
    p.cooldown = p.reload = 0
    s.shots = []
    const hp = v.hp
    fly(1, { yaw, pitch, fire: true })
    assert.equal(s.shots.length, 1)
    assert.ok(s.shots[0].travel > 5 || pitch === -1.4)
    fly(3, { yaw, pitch })
    assert.equal(v.hp, hp)
  }
})

test('the pilot looks round to the cage and no farther, the short way', async () => {
  const { p, v, fly } = await aloft()
  fly(1, { yaw: 2 })
  assert.ok(Math.abs(p.yaw - v.yaw - 2) < 1e-9)
  fly(1, { yaw: 3.1 })
  assert.ok(Math.abs(p.yaw - v.yaw - arc) < 1e-9)
  fly(1, { yaw: -1 - Math.PI * 2 })
  assert.ok(Math.abs(p.yaw - v.yaw + 1) < 1e-9)
})

test('each gun swings the pilot by its kick, and the swing dies away', async () => {
  const peak = async (name: string) => {
    const { w, fly, v } = await aloft(name)
    fly(30)
    const yaw = v.yaw
    fly(1, { yaw: Math.PI / 2, fire: true })
    let most = 0
    for (let i = 0; i < 90; i++) {
      fly(1, { yaw: Math.PI / 2 })
      most = Math.max(most, Math.abs(w.sway?.roll ?? 0))
    }
    assert.ok(v.yaw !== yaw, 'the heading gives a little')
    assert.ok(Math.abs(v.yaw - yaw) < 0.03, 'and only a little')
    fly(60 * 10)
    assert.equal(w.sway, undefined)
    return most
  }
  const [pistol, shotgun] = [await peak('Pistol'), await peak('Shotgun')]
  assert.ok(shotgun > pistol * 2 && shotgun < 0.1, `${pistol} ${shotgun}`)
})

test('switching passes over the clubs, reloading works, and a club in hand gives way to a gun', async () => {
  const { p, fly } = await aloft()
  fly(1, { cycle: 1 })
  assert.equal(p.gear[p.slot].name, 'Molotov')
  fly(1, { cycle: 1 })
  assert.equal(p.gear[p.slot].name, 'Rifle')
  fly(1, { cycle: -1 })
  assert.equal(p.gear[p.slot].name, 'Molotov')
  fly(1, { slot: 1 })
  assert.equal(p.gear[p.slot].name, 'Molotov')
  fly(1, { slot: 0 })
  p.gear[0].ammo = 2
  fly(1, { reload: true })
  assert.ok(p.reload > 0)
  fly(Math.ceil(weapons.Rifle.reload * 60) + 1)
  assert.equal(p.gear[0].ammo, weapons.Rifle.mag)
  // Boarded with the crowbar out.
  p.slot = 1
  fly(1)
  assert.equal(p.gear[p.slot].name, 'Rifle')
  p.gear = [{ name: 'Crowbar', ammo: 90, reserve: 0 }]
  p.slot = 0
  fly(30, { fire: true })
  assert.equal(p.gear[0].ammo, 90)
})

test('Arm goes round the weapon and the kits; choosing a weapon comes back to it', async () => {
  const { v, p, fly } = await aloft()
  assert.deepEqual(wingModes(v), ['arms'])
  fly(1, { arm: 1 })
  assert.equal(v.mode, undefined)
  v.kits = { flares: true, duster: true }
  v.flares = gear.flares.count
  v.dust = gear.duster.tank
  fly(1, { arm: 1 })
  const ammo = p.gear[0].ammo
  fly(30, { fire: true })
  assert.equal(v.flares, gear.flares.count - 1)
  assert.equal(p.gear[0].ammo, ammo, 'the gun is not fired with it')
  fly(1, { cycle: 1 })
  assert.equal(v.mode, 'arms')
  assert.equal(p.gear[p.slot].name, 'Rifle', 'back to the same weapon')
  fly(2)
  fly(2, { fire: true })
  assert.equal(p.gear[0].ammo, ammo - 1)
  assert.equal(v.flares, gear.flares.count - 1)
})

test('infected on the ground hear a shot from the air and fall to it', async () => {
  const { sim, p, v, fly } = await aloft('Scoped rifle')
  // Over the lawn on the south shore, with a body below and ahead.
  Object.assign(v, { x: -1007, z: 1500, y: sim.ground(-1007, 1500) + 30, yaw: 0 })
  const m = sim.spawn({ x: -1007, z: 1466, y: sim.ground(-1007, 1466) })
  const other = sim.spawn({ x: -960, z: 1500, y: sim.ground(-960, 1500) })
  for (const z of [m, other]) Object.assign(z, { kind: 'shambler', alert: 0, hp: 60 })
  sim.recount()
  fly(1)
  const e = eyeIn(v, p)
  const yaw = Math.atan2(m.x - e.x, e.z - m.z) - v.yaw,
    pitch = Math.atan2(m.y + 1.2 - e.y, Math.hypot(m.x - e.x, m.z - e.z))
  fly(1, { yaw, pitch, aim: true, assist: true, fire: true })
  fly(10, { yaw, pitch, aim: true })
  assert.ok(m.hp <= 0, 'hit from thirty metres up')
  assert.ok(other.alert > 0)
  assert.equal(p.kills, 1)
})

test('a run saved with a gun half loaded and a pilot still swinging goes on the same', async () => {
  const { sim, v, fly } = await aloft('Shotgun')
  v.kits = { flares: true }
  v.flares = 3
  fly(20, { power: true, right: 0.4 })
  fly(1, { fire: true, yaw: 1 })
  fly(5, { arm: 1 })
  const other = await createSim(world, ['p'], 'marksman')
  other.load(sim.save())
  for (const run of [sim, other]) for (let i = 0; i < 100; i++) run.step({ p: { yaw: 0.4, power: i < 50, fire: i % 40 < 2 } })
  const [a, b] = [sim, other].map((r) => ({ v: r.state.vehicles.find((a) => a.wing), p: r.state.players.p }))
  assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(a)))
  // A wing from a save made before any of this has neither field.
  const old = JSON.parse(sim.save())
  const w = old.state.vehicles.find((a: { wing?: object }) => a.wing)
  for (const k of ['sway', 'out', 'gun', 'asked']) delete w.wing[k]
  delete w.mode
  delete w.trigger
  other.load(JSON.stringify(old))
  other.step({ p: { fire: true } })
  assert.ok(other.state.vehicles.find((a) => a.wing))
})

test('Power travels between browsers and is held between ticks', () => {
  const c: Command = { power: true, fire: true, yaw: 0.5, pitch: 0 }
  assert.deepEqual(unpackCommand(packCommand(c)), c)
  assert.equal(held(c).power, true)
  // An older build's command, without the new flag, reads as it did.
  assert.equal(unpackCommand([null, null, 0, 0, 1, null, null, null]).power, undefined)
})

test('only an open craft leaves the hands free', async () => {
  const { sim, p, v } = await aloft()
  assert.ok(armed(p, v))
  assert.ok(!armed(p, sim.state.vehicles.find((a) => a.name === 'Sedan')))
  assert.deepEqual(Object.keys(carried(v)), ['x', 'y', 'z'])
})
