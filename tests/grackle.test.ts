import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ammoCrate, createSim, flightSpec, mounted, sky, type Command } from '../src/sim'
import { dist } from '../src/city'
import config from '../src/data/districts.json'
import site from '../src/data/longCenter.json'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const longCenter = '1329477'

async function aboard() {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  Object.assign(p, { x: jet.x + 1.5, y: jet.y, z: jet.z })
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, jet.id)
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) sim.step({ p: c })
  }
  return { sim, s, p, jet, run }
}

// Fly to x,z on a braking approach and settle onto whatever is below.
function landAt(a: Awaited<ReturnType<typeof aboard>>, x: number, z: number) {
  const { sim, jet } = a
  for (let i = 0; i < 60 * 90 && !jet.air!.landed; i++) {
    const d = Math.hypot(x - jet.x, z - jet.z)
    const yaw = Math.atan2(x - jet.x, jet.z - z) - jet.air!.base
    sim.step({ p: { yaw, forward: d > 6 && jet.speed < d / 2.2 ? 1 : 0, descend: d < 6 } })
  }
  assert.ok(jet.air!.landed, 'did not land')
}

test('the Grackle waits on the Long Center lawn with a loaded M249 and drops on district roofs', async () => {
  const sim = await createSim(world, ['p'])
  const jet = sim.state.vehicles.find((v) => v.name === 'Grackle')!
  const lc = world.buildings.find((b) => b.id === longCenter)!
  // North of the ring beam, between the building and Riverside Drive.
  assert.ok(dist(jet, { x: config.grackle.x, z: config.grackle.z }) < 3)
  assert.ok(jet.z < Math.min(...lc.p.map((q) => q[1])) && Math.abs(jet.y - sim.ground(jet.x, jet.z)) < 0.01)
  assert.equal(jet.air!.ammo, mounted.M249.mag)
  assert.ok(jet.air!.reserve >= 1600 && jet.air!.landed)
  const crates = sim.state.pickups.filter((a) => a.name === ammoCrate)
  assert.equal(crates.length, config.drops.length)
  const roofs = crates.filter((a) => a.y > sim.ground(a.x, a.z) + 5)
  assert.ok(roofs.length >= 20, String(roofs.length))
  for (const c of roofs) assert.ok(!sim.roofTop(c.x, c.z, c.y + 0.3)!.inside)
})

test('flight follows the production envelope: 102 km/h limit, hands-free hover and a soft touchdown', async () => {
  const { jet, run, sim } = await aboard()
  const ground = jet.y
  run(60 * 4, { brake: true })
  assert.ok(Math.abs(jet.air!.vy - flightSpec.climb) < 0.05)
  assert.ok(jet.y - ground > 15 && jet.y - ground < 21)
  run(60 * 15, { forward: 1 })
  const kmh = jet.speed * 3.6
  assert.ok(kmh > 98 && kmh <= 102.0001, String(kmh))
  // Battery: about 20 minutes per pack.
  const used = 1 - jet.air!.battery
  assert.ok(used > 19 / 1200 && used < 25 / 1200, String(used))
  run(60 * 6)
  assert.ok(jet.speed < 0.5, 'hover on release')
  const y = jet.y
  run(60 * 2)
  assert.ok(Math.abs(jet.y - y) < 0.05, 'altitude hold')
  // Sink rate eases off over the last metres; the skids touch down gently.
  let peak = 0
  for (let i = 0; i < 60 * 40 && !jet.air!.landed; i++) {
    sim.step({ p: { descend: true } })
    if (jet.y - sim.support(jet.x, jet.z, jet.y + 0.3).y < 1) peak = Math.max(peak, -jet.air!.vy)
  }
  assert.ok(jet.air!.landed && jet.hp === 100 && peak < 1.2, String(peak))
})

test('it lands on the Long Center roof, the pilot walks the roof and cannot step off the edge', async () => {
  const a = await aboard()
  const { sim, p, jet, run } = a
  // The roof is about 35 m above the lawn: climb above it before crossing.
  run(60 * 10, { brake: true })
  // Dell Hall's roof, 23 m above the terrace in the 2017 lidar.
  const [hx, hz] = config.drops[0] as [number, number, string]
  landAt(a, hx, hz)
  const roof = sim.roofTop(jet.x, jet.z, jet.y + 0.3)!
  assert.equal(roof.id, longCenter)
  assert.ok(Math.abs(jet.y - site.longCenter.hall.top) < 0.6, String(jet.y))
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, '')
  assert.equal(p.roof, sky)
  assert.ok(Math.abs(p.y - jet.y) < 0.6)
  for (let i = 0; i < 60 * 30; i++) sim.step({ p: { forward: 1, yaw: 0.9 } })
  assert.equal(p.roof, sky)
  assert.ok(p.y > sim.ground(p.x, p.z) + 20, 'still on the roof')
  assert.ok(sim.roofTop(p.x, p.z, p.y + 0.3)?.id === longCenter)
  // Back aboard from the roof.
  Object.assign(p, { x: jet.x + 1.4, z: jet.z, y: jet.y })
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, jet.id)
  assert.equal(p.roof, '')
})

test('the map edge stops the aircraft without damage but a tower wall does not', async () => {
  const { sim, jet, run } = await aboard()
  run(60 * 8, { brake: true })
  run(60 * 25, { forward: 1, yaw: -1.2 })
  assert.equal(jet.hp, 100)
  const frost = world.buildings.find((b) => b.landmark === 'frost')!
  const fx = frost.p.reduce((t, q) => t + q[0], 0) / frost.p.length,
    fz = frost.p.reduce((t, q) => t + q[1], 0) / frost.p.length
  Object.assign(jet, { x: fx, z: fz + 55, y: sim.ground(fx, fz + 55) + 60, yaw: 0 })
  Object.assign(jet.air!, { base: 0, vx: 0, vz: 0, vy: 0, landed: false })
  run(60 * 8, { forward: 1 })
  assert.ok(jet.hp < 100, 'struck the tower')
  assert.ok(jet.z > fz, 'did not pass through')
})

test('the M249 fires about 750 rounds a minute, changes belts and resupplies from a drop', async () => {
  const { sim, s, jet, run } = await aboard()
  const zombie = sim.spawn({ x: jet.x + Math.sin(jet.yaw) * 30, y: jet.y, z: jet.z - Math.cos(jet.yaw) * 30 })
  run(60, { fire: true })
  const fired = mounted.M249.mag - jet.air!.ammo
  assert.ok(fired >= 12 && fired <= 13, String(fired))
  assert.ok(zombie.hp < 90)
  run(60 * 16, { fire: true })
  assert.equal(jet.air!.ammo, 0)
  run(60 * 6)
  assert.equal(jet.air!.ammo, mounted.M249.mag)
  const reserve = jet.air!.reserve
  jet.air!.battery = 0.4
  const crate = s.pickups.find((a) => a.name === ammoCrate && a.y < sim.ground(a.x, a.z) + 1)!
  Object.assign(jet, { x: crate.x, z: crate.z, y: crate.y })
  run(1)
  assert.equal(jet.air!.reserve, reserve + config.grackle.refill)
  assert.equal(jet.air!.battery, 1)
  assert.ok(!s.pickups.includes(crate))
  // Clear the drop site, then wait out the restock time.
  jet.x += 20
  s.hours += config.grackle.respawnHours
  run(61)
  assert.ok(s.pickups.some((a) => a.name === ammoCrate && dist(a, crate) < 0.01))
})

test('a flight survives a save round trip and older saves gain the aircraft', async () => {
  const { sim, s, jet, run } = await aboard()
  run(60 * 3, { brake: true, forward: 1 })
  const saved = sim.save()
  run(60, { forward: 1 })
  const after = sim.save()
  sim.load(saved)
  run(60, { forward: 1 })
  assert.equal(sim.save(), after)
  // A save from before this update has no aircraft, crates or revision.
  const old = JSON.parse(saved)
  delete old.outbreakRevision
  old.state.vehicles = old.state.vehicles.filter((v: { air?: unknown }) => !v.air)
  old.state.pickups = old.state.pickups.filter((a: { name: string }) => a.name !== ammoCrate)
  old.state.players.p.vehicle = ''
  delete old.state.resupply
  sim.load(JSON.stringify(old))
  assert.ok(s !== sim.state && sim.state.vehicles.some((v) => v.air && v.name === jet.name))
  assert.equal(sim.state.pickups.filter((a) => a.name === ammoCrate).length, config.drops.length)
})

test('rotor noise and gunfire draw the crowd, and alarm spreads hand to hand', async () => {
  const { sim, s, jet, run } = await aboard()
  run(60 * 2, { brake: true })
  const near = sim.spawn({ x: jet.x + 40, y: sim.ground(jet.x + 40, jet.z), z: jet.z })
  run(31)
  assert.ok(near.alert > 0 && Math.hypot(near.tx - jet.x, near.tz - jet.z) < 6)
  // A shot alarms everyone in earshot; neighbours beyond it are pulled along.
  s.zombies = []
  const loud = sim.spawn({ x: jet.x + 130, y: sim.ground(jet.x + 130, jet.z), z: jet.z })
  const quiet = sim.spawn({ x: jet.x + 141, y: sim.ground(jet.x + 141, jet.z), z: jet.z })
  run(1, { fire: true })
  assert.ok(loud.alert > 10 && quiet.alert === 0)
  run(16)
  assert.ok(quiet.alert > 0, 'alarm spread to the neighbour')
})

test('the outbreak triples the standing population', async () => {
  const sim = await createSim(world, ['p'])
  assert.equal(config.horde.street, 33)
  assert.equal(config.horde.inside, 9)
  assert.equal(config.horde.local, 108)
  assert.equal(config.horde.initialWaves, 27)
  assert.ok(sim.state.zombies.length > 1300, String(sim.state.zombies.length))
})

test('the model faces its nose forward with the fixed M249 under the nose, as the sim flies it', async () => {
  const T = await import('three')
  const { grackleModel, gunPivot } = await import('../src/grackle')
  const { gunAim, boresight } = await import('../src/sim')
  const model = grackleModel()
  model.updateMatrixWorld(true)
  const gun = model.getObjectByName('gun')!
  const gunBox = new T.Box3().setFromObject(gun)
  const frame = new T.Box3().setFromObject(model.children[0])
  // Nose fairing and LED tip are at the front (-z); the seat back and tail behind.
  assert.ok(frame.min.z < -1.15 && frame.max.z > 1.0)
  // The barrel reaches past the nose tip, centred under it, below the chin.
  assert.ok(gunBox.min.z < -1.7 && gunBox.min.z < frame.min.z - 0.4, String(gunBox.min.z))
  assert.ok(Math.abs((gunBox.min.x + gunBox.max.x) / 2) < 0.08)
  assert.ok(gunBox.max.y < 0.45 && gunPivot.z < -0.9)
  // Hard-mounted: three degrees nose-down, never following the view.
  assert.ok(Math.abs(gun.rotation.x + boresight) < 1e-9 && gun.rotation.y === 0)
  // The renderer turns the model by -yaw; its nose then points where the sim flies.
  const { sim, jet, p, run } = await aboard()
  const yaw = 0.9
  Object.assign(jet, { yaw })
  model.rotation.set(0, -yaw, 0)
  const nose = new T.Vector3(0, 0, -1).applyEuler(model.rotation)
  assert.ok(Math.abs(nose.x - Math.sin(yaw)) < 1e-9 && Math.abs(nose.z + Math.cos(yaw)) < 1e-9)
  const aim = gunAim(jet)
  assert.ok(Math.hypot(aim.x - jet.x - Math.sin(yaw) * 1.76, aim.z - jet.z + Math.cos(yaw) * 1.76) < 0.1)
  // The view can swing anywhere; the gun follows the airframe only.
  run(30, { yaw: 1.2, pitch: -0.8, brake: true })
  const after = gunAim(jet)
  assert.ok(Math.abs(after.yaw - jet.yaw) < 1e-9 && p.yaw !== jet.yaw)
  assert.ok(Math.abs(after.pitch + boresight) < 0.05, String(after.pitch))
  // Forward stick drops the nose and the gun line with it.
  run(60, { forward: 1 })
  assert.ok(gunAim(jet).pitch < -0.3, String(gunAim(jet).pitch))
  void sim
})

test('packs charge only on a powered pad, and grid pads die with the grid', async () => {
  const { sim, s, jet, p, run } = await aboard()
  const { service } = await import('../src/sim')
  const { outageHour } = await import('../src/gridPower')
  // The aircraft starts on the Long Center pad, which has a generator.
  jet.air!.battery = 0.5
  run(60 * 12)
  assert.ok(Math.abs(jet.air!.battery - (0.5 + 12 * service.pad)) < 0.002, String(jet.air!.battery))
  // Parked on open grass: no charge at all.
  Object.assign(jet, { x: jet.x + 40, y: sim.ground(jet.x + 40, jet.z) })
  Object.assign(p, { x: jet.x, y: jet.y, z: jet.z })
  const before = jet.air!.battery
  run(60 * 12)
  assert.equal(jet.air!.battery, before)
  // A grid pad on a roof charges until the outage, then nothing.
  const grid = sim.chargers.find((c) => c.grid)!
  Object.assign(jet, { x: grid.x, y: grid.y, z: grid.z })
  run(60 * 5)
  assert.ok(jet.air!.battery > before + 4 * service.grid)
  s.hours = outageHour + 0.01
  const dark = jet.air!.battery
  run(60 * 5)
  assert.equal(jet.air!.battery, dark)
  assert.equal(sim.charger(jet), undefined)
})

test('a pad repair takes time on foot and a downed airframe can be field-repaired', async () => {
  const { sim, jet, p } = await aboard()
  const { service } = await import('../src/sim')
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, '')
  // Damaged on the pad: a full repair, paused while the mechanic walks away.
  jet.hp = 40
  Object.assign(p, { x: jet.x + 1.6, z: jet.z, y: jet.y })
  assert.equal(sim.prompt('p'), 'Repair Grackle')
  sim.step({ p: { use: true } })
  for (let i = 0; i < 60 * 5; i++) sim.step({})
  assert.equal(jet.hp, 40)
  p.x += 12
  for (let i = 0; i < 60 * 20; i++) sim.step({})
  assert.equal(jet.hp, 40, 'no progress while away')
  p.x -= 12
  for (let i = 0; i < 60 * (service.repair - 4); i++) sim.step({})
  assert.equal(jet.hp, 100)
  // Away from any pad a damaged airframe needs a pad, but a downed one can
  // be coaxed back into the air where it lies.
  Object.assign(jet, { x: jet.x + 60, y: sim.ground(jet.x + 60, jet.z), hp: 50 })
  Object.assign(p, { x: jet.x + 1.6, z: jet.z, y: jet.y })
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  jet.hp = 0
  assert.equal(sim.prompt('p'), 'Field-repair Grackle')
  sim.step({ p: { use: true } })
  for (let i = 0; i < 60 * (service.field + 1); i++) sim.step({})
  assert.equal(jet.hp, service.fieldHull)
  assert.equal(sim.prompt('p'), 'Fly Grackle')
})

test('a stranded pilot can carry a spare pack from a ground crate', async () => {
  const { sim, s, jet, p } = await aboard()
  const { batteryPack } = await import('../src/sim')
  sim.step({ p: { use: true } })
  jet.air!.battery = 0
  jet.air!.landed = true
  Object.assign(jet, { x: jet.x + 80, y: sim.ground(jet.x + 80, jet.z) })
  const crate = s.pickups.find((a) => a.name === ammoCrate && a.y < sim.ground(a.x, a.z) + 1)!
  Object.assign(p, { x: crate.x + 1, z: crate.z, y: crate.y })
  assert.equal(sim.prompt('p'), 'Take battery pack and belts')
  sim.step({ p: { use: true } })
  assert.equal(p.carry, batteryPack)
  const reserve = jet.air!.reserve
  Object.assign(p, { x: jet.x + 1.6, z: jet.z, y: jet.y })
  assert.equal(sim.prompt('p'), 'Install battery pack')
  sim.step({ p: { use: true } })
  assert.equal(jet.air!.battery, 1)
  assert.equal(jet.air!.reserve, reserve + config.grackle.refill)
  assert.equal(p.carry, undefined)
})
