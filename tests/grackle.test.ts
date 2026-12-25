import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ammoCrate, createSim, flightSpec, gunAim, gunMount, mounted, sky, type Command, type Player } from '../src/sim'
import { CameraFocus } from '../src/focus'
import { dist } from '../src/city'
import { circle, fixtures, landing, roost, roostPoint, roostVolumes, stairhouse, units } from '../src/roost'
import { streetDecks } from '../src/streetDecks'
import config from '../src/data/districts.json'
import site from '../src/data/longCenter.json'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const longCenter = '1329477'

// The pilot is aboard on open grass beside the Long Center, or at home on
// the Roost.
async function aboard(home = false) {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  if (!home) {
    const [x, z] = config.grackle.lawn
    Object.assign(jet, { x, z, y: sim.ground(x, z), yaw: 0.7 })
    jet.air!.base = 0.7
  }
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

test('the Grackle waits on the Roost with a loaded M249 and drops on district roofs', async () => {
  const sim = await createSim(world, ['p'])
  const jet = sim.state.vehicles.find((v) => v.name === 'Grackle')!
  const deck = sim.access.find((a) => a.id === roost.id)!
  assert.deepEqual([jet.x, jet.z, jet.yaw], [config.grackle.x, config.grackle.z, config.grackle.yaw])
  assert.ok(Math.abs(jet.y - deck.roofY) < 0.01)
  assert.deepEqual([sim.chargers[0].x, sim.chargers[0].y, sim.chargers[0].z], [jet.x, jet.y, jet.z])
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
  // The gun alone: the upgrades beside it are there too, out of sight until fitted.
  const gunBox = new T.Box3().setFromObject(gun.children[0])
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
  const { sim, s, jet, p, run } = await aboard(true)
  const { service } = await import('../src/sim')
  const { outageHour } = await import('../src/gridPower')
  // The aircraft starts on the Roost, which has a generator.
  jet.air!.battery = 0.5
  run(60 * 12)
  assert.ok(Math.abs(jet.air!.battery - (0.5 + 12 * service.pad)) < 0.002, String(jet.air!.battery))
  // Parked on open grass: no charge at all.
  const [x, z] = config.grackle.lawn
  Object.assign(jet, { x, z, y: sim.ground(x, z) })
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
  const { sim, jet, p } = await aboard(true)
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
  p.x -= 12
  for (let i = 0; i < 60 * 20; i++) sim.step({})
  assert.equal(jet.hp, 40, 'no progress while away')
  p.x += 12
  for (let i = 0; i < 60 * (service.repair - 4); i++) sim.step({})
  assert.equal(jet.hp, 100)
  // Away from any pad a damaged airframe needs a pad, but a downed one can
  // be coaxed back into the air where it lies.
  p.roof = ''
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

test('holding aim slaves the gun mount to the sight; the airframe holds heading inside its arc', async () => {
  const a = await aboard()
  const { jet, run } = a
  run(240, { brake: true })
  const heading = jet.yaw
  // Look one radian right and well down: the mount follows, the airframe does not.
  run(60, { aim: true, yaw: 1, pitch: -0.6 })
  const aim = gunAim(jet)
  assert.ok(Math.abs(jet.yaw - heading) < 0.01, 'airframe held heading')
  assert.ok(Math.abs(aim.yaw - (heading + 1)) < 0.02, 'gun bearing ' + (aim.yaw - heading))
  assert.ok(Math.abs(aim.pitch + 0.6) < 0.02, 'gun elevation ' + aim.pitch)
  // Elevation stops at 75 degrees down.
  run(60, { aim: true, yaw: 1, pitch: -1.4 })
  assert.ok(Math.abs(gunAim(jet).pitch + gunMount.down * -1) < 0.01)
  // Looking past the arc swings the airframe just enough to keep the target in it.
  run(180, { aim: true, yaw: 2.6, pitch: 0 })
  const off = Math.atan2(Math.sin(heading + 2.6 - jet.yaw), Math.cos(heading + 2.6 - jet.yaw))
  assert.ok(Math.abs(off - (gunMount.arc - 0.17)) < 0.03, 'offset ' + off)
  assert.ok(Math.abs(gunAim(jet).yaw - (heading + 2.6)) < 0.03)
  // Released, the gun stows to boresight and the airframe follows the view again.
  run(120, { yaw: 2.6 })
  assert.ok(Math.abs(jet.air!.gun!.yaw) < 1e-6)
  assert.ok(Math.abs(jet.yaw - (heading + 2.6)) < 0.02)
})

test('the gun sight opens at 1.5 times and steps to 3 and 6 while the pilot aims', () => {
  const focus = new CameraFocus()
  const pilot = { id: 'p', vehicle: 'g', hp: 100, aim: true, reload: 0, slot: 0, gear: [{ name: 'Pistol', ammo: 1, reserve: 0 }] } as unknown as Player
  const settle = (step: 0 | 1 | -1 | 'cycle' = 0) => {
    focus.update(pilot, 1 / 60, step, true)
    for (let i = 0; i < 30; i++) focus.update(pilot, 1 / 60, 0, true)
  }
  // It opens wide, so freeing the gun keeps the surroundings in view.
  settle()
  assert.equal(focus.kind, 'sight')
  assert.ok(focus.adjustable)
  assert.ok(Math.abs(focus.scale - 1.5) < 1e-9)
  settle(1)
  assert.ok(Math.abs(focus.scale - 3) < 1e-9)
  settle('cycle')
  assert.ok(Math.abs(focus.scale - 6) < 1e-9)
  // Letting go of aim drops the sight.
  focus.update(pilot, 1 / 60, 0, false)
  assert.equal(focus.kind, undefined)
})

test('a pilot on foot calls the Grackle to a charging pad, where it flies itself and lands', async () => {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  // From the Long Center's lawn.
  const [x, z] = config.grackle.lawn
  Object.assign(jet, { x, z, y: sim.ground(x, z) })
  const pad = sim.chargers.find((c) => c.name === 'Congress')!
  // The Congress pad is on a rooftop.
  Object.assign(p, { x: pad.x + 1, y: pad.y, z: pad.z, inside: '', roof: sky })
  // The course is planned a slice a tick; meanwhile the prompt offers the
  // straight distance, and Use would finish the planning at once.
  assert.match(sim.prompt('p'), /^Call Grackle · 1\.\d km$/)
  assert.ok(sim.recallPlan(jet, pad))
  assert.match(sim.prompt('p'), /^Call Grackle · 1\.\d km$/)
  jet.air!.battery = 0.05
  assert.match(sim.prompt('p'), /too low/)
  jet.air!.battery = 1
  sim.step({ p: { use: true } })
  assert.ok(jet.air!.ferry)
  assert.equal(sim.prompt('p'), 'Grackle inbound')
  // A status line only: the Use button stays hidden.
  assert.equal(sim.actionable('p'), false)
  // It rises only as far as the roofs on its way need, never through one,
  // and comes back down after them instead of holding the city's top height.
  const peak = jet.air!.ferry!.cruise
  assert.ok(peak < sim.skyline, 'cruise ' + peak + ' under the tallest roof ' + sim.skyline)
  let n = 0,
    top = jet.y,
    low = Infinity
  while (jet.air!.ferry && n < 60 * 300) {
    sim.step({ p: {} })
    n++
    top = Math.max(top, jet.y)
    assert.ok(!sim.roofTop(jet.x, jet.z, jet.y + 0.5)?.inside, 'clear of roofs at ' + jet.x + ', ' + jet.z)
    if (jet.air!.ferry?.phase === 'cruise') low = Math.min(low, jet.y - sim.support(jet.x, jet.z, jet.y + 0.3).y)
  }
  assert.ok(!jet.air!.ferry, 'arrived')
  assert.ok(n < 60 * 120, 'arrived in ' + n / 60 + ' s')
  assert.ok(Math.abs(top - peak) < 1, 'peak ' + top)
  assert.ok(low > 15, 'clearance ' + low)
  assert.ok(jet.air!.landed)
  assert.ok(Math.hypot(jet.x - pad.x, jet.z - pad.z) < 0.5)
  assert.ok(Math.abs(jet.y - pad.y) < 0.05)
  assert.ok(jet.air!.battery < 1 && jet.air!.battery > 0.8, 'battery ' + jet.air!.battery)
  // This pad also holds a supply crate; with it taken, the pilot boards.
  s.pickups = s.pickups.filter((a) => Math.hypot(a.x - pad.x, a.z - pad.z) > 5)
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  assert.equal(sim.actionable('p'), true)
})

test('a called Grackle flies around the tallest towers instead of over them', async () => {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  // The straight line from Rainey to Seaholm crosses the tallest roof in
  // the city: flying over it would mean climbing past 340 m.
  const from = sim.chargers.find((c) => c.name === 'Rainey')!,
    pad = sim.chargers.find((c) => c.name === 'Seaholm')!
  Object.assign(jet, { x: from.x, y: from.y, z: from.z })
  Object.assign(p, { x: pad.x + 1, y: pad.y, z: pad.z, inside: '', roof: sky })
  const straight = Math.hypot(pad.x - from.x, pad.z - from.z)
  assert.ok(Math.max(...sim.routeProfile(from.x, from.z, pad.x, pad.z, 10, 8)) > sim.skyline - 1)
  // Asking each tick, the interface sees the planning finish within a
  // second of game time.
  let ticks = 0
  while (ticks < 60) {
    s.tick++
    ticks++
    sim.prompt('p')
    sim.actionable('p')
    if (sim.recallPlan(jet, pad, false)) break
  }
  assert.ok(ticks < 60, 'planned in ' + ticks + ' ticks')
  const plan = sim.recallPlan(jet, pad)!
  assert.ok(plan.path.length > 1, 'turns ' + (plan.path.length - 1))
  assert.ok(plan.len < straight * 1.1, 'course ' + plan.len + ' against ' + straight)
  assert.ok(plan.cruise < 150, 'cruise ' + plan.cruise)
  assert.equal(sim.prompt('p'), 'Call Grackle · ' + (plan.len / 1000).toFixed(1) + ' km')
  sim.step({ p: { use: true } })
  assert.deepEqual(jet.air!.ferry!.path, plan.path)
  let n = 0,
    top = jet.y,
    flown = 0
  while (jet.air!.ferry && n < 60 * 300) {
    const x = jet.x,
      z = jet.z
    sim.step({ p: {} })
    n++
    flown += Math.hypot(jet.x - x, jet.z - z)
    top = Math.max(top, jet.y)
    assert.ok(!sim.roofTop(jet.x, jet.z, jet.y + 0.5)?.inside, 'clear of roofs at ' + jet.x + ', ' + jet.z)
  }
  assert.ok(!jet.air!.ferry && jet.air!.landed, 'landed')
  assert.ok(Math.hypot(jet.x - pad.x, jet.z - pad.z) < 0.5 && Math.abs(jet.y - pad.y) < 0.05)
  assert.ok(top < 150, 'peak ' + top)
  assert.ok(Math.abs(flown - plan.len) < 5, 'flew ' + flown + ' of ' + plan.len)
  assert.ok(Math.abs(n / 60 - plan.time) < 10, 'took ' + n / 60 + ' s, planned ' + plan.time)
})

test('a destroyed Grackle is rebuilt on the Roost when a crew is sent from any pad', async () => {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  Object.assign(jet, { x: jet.x + 500, hp: 0 })
  const pad = sim.chargers.find((c) => c.name === 'Rainey')!
  Object.assign(p, { x: pad.x, y: pad.y, z: pad.z + 1, inside: '', roof: '' })
  assert.equal(sim.prompt('p'), 'Request Grackle recovery')
  sim.step({ p: { use: true } })
  assert.match(sim.prompt('p'), /^Grackle rebuild ready in 30 min$/)
  s.hours += 0.5
  sim.step({ p: {} })
  const home = sim.chargers[0]
  assert.equal(jet.hp, 100)
  assert.ok(Math.hypot(jet.x - home.x, jet.z - home.z) < 0.01)
  assert.equal(jet.air!.battery, 1)
  assert.equal(jet.air!.salvage, undefined)
})

test('a pilot can bail out on the BASE rig above 60 m and the aircraft lets itself down', async () => {
  const a = await aboard()
  const { sim, p, jet, run } = a
  run(60 * 18, { brake: true })
  assert.match(sim.prompt('p'), /^Bail out · \d+ m$/)
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, '')
  assert.equal(p.rig?.phase, 'freefall')
  assert.equal(jet.driver, '')
  run(30)
  sim.step({ p: { jump: true } })
  for (let i = 0; i < 60 * 60 && !jet.air!.landed; i++) sim.step({ p: {} })
  assert.ok(jet.air!.landed)
  const under = sim.support(jet.x, jet.z, jet.y + 0.3)
  assert.ok(Math.abs(jet.y - under.y) < 0.05)
})

test('a pilot who walked up the stairs boards an aircraft parked on that roof', async () => {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  const room = sim.access.find((r) => r.name === 'Lobby' && sim.onRoof(r.roofX + 4, r.roofZ, r.id) && sim.onRoof(r.roofX + 6, r.roofZ, r.id))!
  Object.assign(p, { x: room.roofX, y: room.roofY, z: room.roofZ, inside: '', roof: room.id })
  assert.equal(sim.prompt('p'), 'Return to lobby')
  // The aircraft sits beside the stair head; boarding comes first.
  Object.assign(jet, { x: room.roofX + 4.2, y: room.roofY, z: room.roofZ })
  Object.assign(p, { x: room.roofX + 2.4 })
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, jet.id)
})

test('the Roost is flat and clear, its things are solid and its painted circle has room for the rotors', async () => {
  const sim = await createSim(world, ['p'])
  const deck = streetDecks.get(roost.id)!
  // The stairhouse stands behind the point the lobby's stair already led to.
  assert.ok(Math.hypot(deck.point[0] - landing.x, deck.point[1] - landing.z) < 0.2)
  for (let r = 0; r <= circle; r += 0.75)
    for (let i = 0; i < 24; i++) {
      const [x, z] = [roost.x + Math.cos((i * Math.PI) / 12) * r, roost.z + Math.sin((i * Math.PI) / 12) * r]
      const t = sim.support(x, z, deck.y + 3)
      assert.ok(!t.inside && Math.abs(t.y - deck.y) < 0.01, x + ', ' + z)
    }
  assert.equal(roostVolumes(0).length, fixtures.length + units.length + 1)
  for (const f of fixtures) {
    const [x, z] = roostPoint(f.u, f.v)
    assert.ok(sim.solid(x, deck.y + f.h / 2, z), f.name)
    assert.ok(Math.abs(sim.support(x, z, deck.y + 9).y - deck.y - f.h) < 0.01, f.name)
    // Nothing of it reaches the street.
    assert.ok(sim.support(x, z, 60).id !== 'roost-' + f.name)
  }
  assert.ok(sim.solid(stairhouse.x, deck.y + 1, stairhouse.z))
})

test('the Roost is a walk from the street: lobby, lift, pad, and down again', async () => {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    room = sim.access.find((a) => a.id === roost.id)!,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  Object.assign(p, room.door)
  assert.equal(sim.prompt('p'), 'Enter sixth')
  sim.step({ p: { use: true } })
  Object.assign(p, { z: room.z - room.d / 2 + 2 })
  assert.equal(sim.prompt('p'), 'Access roof')
  sim.step({ p: { use: true } })
  assert.equal(p.roof, roost.id)
  // Straight ahead out of the door is the pad, with nothing in the way.
  const walk = (x: number, z: number, near: number) => {
    let n = 0
    while (dist(p, { x, z }) > near && n++ < 60 * 25) sim.step({ p: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
    assert.ok(dist(p, { x, z }) <= near, 'walked to ' + x + ', ' + z)
  }
  walk(jet.x, jet.z, 3)
  assert.equal(sim.prompt('p'), 'Fly Grackle')
  // The edge holds, all the way round.
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 60 * 12; j++) sim.step({ p: { forward: 1, sprint: true, yaw: (i * Math.PI) / 4 } })
    assert.equal(p.roof, roost.id)
    assert.ok(Math.abs(p.y - room.roofY) < 0.05, String(p.y))
  }
  const [x, z] = roostPoint(-4, 1.5)
  Object.assign(p, { x, z })
  walk(room.roofX, room.roofZ, 1)
  assert.equal(sim.prompt('p'), 'Return to lobby')
  sim.step({ p: { use: true } })
  assert.equal(p.inside, roost.id)
})

test('a pilot who lands on the Roost can take the stair down, and a new arrival joins on the roof', async () => {
  const { sim, p, jet, run } = await aboard(true)
  run(60 * 5, { brake: true })
  assert.ok(jet.y > 300)
  landAt({ sim, p, jet, run, s: sim.state }, roost.x, roost.z)
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, '')
  assert.equal(p.roof, roost.id)
  const q = sim.join('q', 'runner', 'p')
  assert.equal(q.roof, roost.id)
  assert.ok(Math.abs(q.y - p.y) < 0.6)
  Object.assign(p, landing)
  assert.equal(sim.prompt('p'), 'Return to lobby')
})

test('a Grackle still parked beside the Long Center moves to the Roost, one flown elsewhere stays', async () => {
  const sim = await createSim(world, ['p'])
  const find = () => sim.state.vehicles.find((v) => v.name === 'Grackle')!
  const old = (change: (v: ReturnType<typeof find>) => void) => {
    const v = find(),
      [x, z] = config.grackle.lawn
    Object.assign(v, { x, z, y: sim.ground(x, z), yaw: 0.7, hp: 74, driver: '' })
    Object.assign(v.air!, { base: 0.7, landed: true, battery: 0.6 })
    change(v)
    const save = JSON.parse(sim.save())
    delete save.roostRevision
    sim.load(JSON.stringify(save))
    return find()
  }
  const beside = () => sim.state.pickups.filter((a) => a.name === ammoCrate && dist(a, roost) < 12)
  assert.equal(beside().length, 1)
  sim.state.pickups = sim.state.pickups.filter((a) => a !== beside()[0])
  const moved = old(() => {})
  assert.deepEqual([moved.x, moved.z, moved.yaw, moved.air!.base], [roost.x, roost.z, roost.yaw, roost.yaw])
  assert.ok(Math.abs(moved.y - 285.28525) < 0.01)
  assert.deepEqual([moved.hp, moved.air!.battery], [74, 0.6])
  assert.equal(beside().length, 1)
  assert.ok(Math.abs(beside()[0].y - moved.y) < 0.01)
  const lawn = config.grackle.lawn[0]
  assert.equal(old((v) => (v.x += 30)).x, lawn + 30)
  assert.equal(old((v) => (v.driver = 'p')).x, lawn)
  assert.equal(old((v) => Object.assign(v, { y: v.y + 60, driver: 'p' }) && (v.air!.landed = false)).x, lawn)
  // A save made since keeps it wherever it stands.
  const v = find()
  Object.assign(v, { x: lawn, z: config.grackle.lawn[1], driver: '' })
  sim.load(sim.save())
  assert.equal(find().x, lawn)
})
