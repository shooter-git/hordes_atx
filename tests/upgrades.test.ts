import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { dist } from '../src/city'
import { outageHour } from '../src/gridPower'
import { deck } from '../src/seating'
import { ammoCrate, batteryPack, createSim, fitted, gear, kitName, kits, kitSites, mariachi, seats, type Command, type Kit, type Pos, type Simulation, type Vehicle } from '../src/sim'
import config from '../src/data/districts.json'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World,
  await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer)
)

async function city(ids = ['p']) {
  const sim = await createSim(world, ids)
  const s = sim.state
  s.infiltration = false
  s.zombies = []
  const run = (n: number, c: Record<string, Command> | Command = {}) => {
    const all = Object.keys(c).some((k) => k in s.players) ? (c as Record<string, Command>) : { [ids[0]]: c as Command }
    for (let i = 0; i < n; i++) {
      for (const p of Object.values(s.players)) p.hp = 100
      sim.step(all)
    }
  }
  return { sim, s, p: s.players[ids[0]], run }
}
// A straight stretch of Congress Avenue, cleared of other vehicles.
function street(sim: Simulation, keep: Vehicle[] = []) {
  const s = sim.state,
    c = s.sectors.find((a) => a.name === 'Congress')!
  s.vehicles = s.vehicles.filter((v) => keep.includes(v) || v.air || v.wing || dist(v, c) > 80)
  return c
}
const ahead = (a: Pos & { yaw: number }, d: number, r = 0) => ({ x: a.x + d * Math.sin(a.yaw) + r * Math.cos(a.yaw), z: a.z - d * Math.cos(a.yaw) + r * Math.sin(a.yaw) })
function place(sim: Simulation, v: Vehicle, at: { x: number; z: number }, yaw: number) {
  Object.assign(v, { x: at.x, z: at.z, y: sim.ground(at.x, at.z), yaw, speed: 0, hp: 100, driver: '' })
}
function fit(sim: Simulation, v: Vehicle, k: Kit) {
  const h = v.air ?? v
  h.kits = { ...h.kits, [k]: true }
  ;(sim as unknown as { stockKit: (v: Vehicle, k: Kit) => void }).stockKit(v, k)
}
function seat(sim: Simulation, id: string, v: Vehicle) {
  const p = sim.state.players[id]
  v.driver = id
  p.vehicle = v.id
  Object.assign(p, { x: v.x, y: v.y, z: v.z, yaw: v.yaw })
}
const find = (sim: Simulation, name: string) => sim.state.vehicles.find((v) => v.name === name)!

test('every vehicle has kits, each at a real site, and a kit fits only its own vehicle', async () => {
  const { sim, s, p, run } = await city()
  const types = new Set(Object.values(kits).map((k) => k.vehicle))
  for (const name of ['Grackle', 'Paramotor', 'Fire truck', 'Police cruiser', 'City bus', 'Pickup', 'Sedan', 'Golf cart', 'E-scooter', 'Bike', 'Pedicab', 'Kayak', 'Pontoon boat', 'Hot air balloon'])
    assert.ok(types.has(name), name + ' has upgrades')
  for (const [kit, x, z] of kitSites) {
    const found = s.pickups.find((a) => a.name === kitName[kit])
    assert.ok(found && Math.hypot(found.x - x, found.z - z) < 40, kitName[kit])
    // Clear of doors, alarm pulls and pads, so Use there still enters or pulls.
    for (const o of [...sim.access.map((a) => a.door), ...sim.lureSites.map((a) => a.at), ...sim.chargers]) assert.ok(dist(o, found!) > 6, kitName[kit] + ' crowds a door, an alarm or a pad')
  }
  const c = street(sim)
  const truck = find(sim, 'Fire truck'),
    sedan = find(sim, 'Sedan')
  street(sim, [truck, sedan])
  place(sim, truck, c, c.yaw)
  place(sim, sedan, ahead(c, 30), c.yaw)
  // Carried to the wrong vehicle, the hose fits nothing; the car still drives.
  p.carry = kitName.hose
  Object.assign(p, { ...ahead(sedan as Pos & { yaw: number }, 0, 1.9), y: sedan.y })
  assert.equal(sim.prompt('p'), 'Drive Sedan')
  Object.assign(p, { ...ahead(truck as Pos & { yaw: number }, 0, 2.2), y: truck.y })
  assert.equal(sim.prompt('p'), 'Fit charged hose')
  run(1, { use: true })
  run(60 * 10)
  assert.equal(sim.prompt('p'), 'Fitting 50%')
  run(60 * 10 + 2)
  assert.ok(fitted(truck, 'hose'))
  assert.equal(truck.water, gear.hose.tank)
  assert.equal(p.carry, undefined)
  assert.equal(sim.prompt('p').startsWith('Drive'), true)
})

test('the hose knocks the infected flat and back, douses fires and drains its tank', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    truck = find(sim, 'Fire truck')
  street(sim, [truck])
  place(sim, truck, c, c.yaw)
  fit(sim, truck, 'hose')
  seat(sim, 'p', truck)
  const spot = ahead(c, 14)
  const m = sim.spawn({ ...spot, y: sim.ground(spot.x, spot.z) })
  const before = dist(m, truck)
  s.fires = [{ id: 'f', x: spot.x, y: m.y, z: spot.z, r: 1.4, left: 6, owner: 'p', kind: 'fuel' }]
  run(1, { arm: 0 })
  run(60, { fire: true, pitch: -0.12 })
  assert.ok(m.climb > 0, 'knocked down')
  assert.ok(dist(m, truck) > before + 0.5, 'driven back')
  assert.equal(s.fires.length, 0, 'the fire is out')
  assert.ok((truck.water ?? 0) < gear.hose.tank - 0.5, 'the tank drains')
})

test('foam lays a slick that slows the infected, and the truck refills at the lake or a station', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    truck = find(sim, 'Fire truck')
  street(sim, [truck])
  place(sim, truck, c, c.yaw)
  fit(sim, truck, 'hose')
  fit(sim, truck, 'foam')
  seat(sim, 'p', truck)
  run(1, { arm: 1 })
  assert.equal(truck.mode, 'foam')
  run(120, { fire: true, pitch: -0.35 })
  assert.ok((s.foam ?? []).length > 0, 'foam on the street')
  const f = s.foam![0]
  const m = sim.spawn({ x: f.x, y: f.y, z: f.z })
  m.kind = 'shambler'
  m.alert = 30
  m.tx = f.x + 50
  m.tz = f.z
  run(2)
  assert.ok(m.speed < 1.18 * 0.5, 'slowed in the foam')
  // A fire station's hydrants refill the tanks.
  truck.water = 0
  const station = sim.lureSites.find((a) => a.kind === 'alarm')!
  place(sim, truck, station.at, 0)
  truck.driver = ''
  sim.state.players.p.vehicle = ''
  assert.ok(sim.hydrant(truck))
  run(120)
  assert.ok((truck.water ?? 0) > 5, 'filling at the station')
})

test('the aerial ladder takes a player from beside the parked truck to the roof and back', async () => {
  const { sim, s, p } = await city()
  const truck = find(sim, 'Fire truck')
  fit(sim, truck, 'ladder')
  // Find a kerb beside a building low enough for the ladder.
  let top: Pos | undefined
  search: for (const sec of s.sectors)
    for (let d = -60; d <= 60; d += 6) {
      const at = ahead(sec, d)
      place(sim, truck, at, sec.yaw)
      top = sim.ladderTop(truck)
      if (top) break search
    }
  assert.ok(top, 'a roof in reach somewhere')
  s.vehicles = s.vehicles.filter((v) => v === truck || dist(v, truck) > 12)
  const behind = ahead(truck as Pos & { yaw: number }, -3.6)
  Object.assign(p, { ...behind, y: truck.y, roof: '' })
  assert.match(sim.prompt('p'), /^Climb the ladder · \d+ m roof$/)
  sim.step({ p: { use: true } })
  assert.equal(p.roof, 'sky')
  assert.ok(Math.abs(p.y - top!.y) < 0.6 && p.y > truck.y + 2.4, 'on the roof')
  assert.equal(sim.prompt('p'), 'Climb down the ladder')
  sim.step({ p: { use: true } })
  assert.equal(p.roof, '')
  assert.ok(Math.abs(p.y - truck.y) < 0.6 && dist(p, truck) < 6, 'back down by the truck')
})

test('the push bumper rams without slowing, the light bar calls the crowd and the flare line holds them', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    car = find(sim, 'Police cruiser')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  fit(sim, car, 'bumper')
  fit(sim, car, 'lights')
  fit(sim, car, 'spikes')
  seat(sim, 'p', car)
  car.speed = 14
  const spot = ahead(c, 6)
  const m = sim.spawn({ ...spot, y: sim.ground(spot.x, spot.z) })
  // Mid-swing already, so only the ram itself touches the car.
  m.attack = 3
  run(30, { forward: 1 })
  assert.ok(m.hp <= 0, 'rammed')
  assert.ok(car.hp > 99, 'barely a scratch')
  assert.ok(car.speed > 12, 'kept its way')
  run(60, { brake: true })
  // Lights: the infected 120 m away come toward the car.
  run(1, { fire: true })
  run(1)
  assert.ok(car.lights)
  const far = ahead(car as Pos & { yaw: number }, -120)
  const w = sim.spawn({ ...far, y: sim.ground(far.x, far.z) })
  run(40)
  assert.ok(w.alert > 0 && Math.hypot(w.tx - car.x, w.tz - car.z) < 8, 'drawn to the car')
  // Flares: dropped behind the car, the line is not crossed.
  run(1, { arm: 1 })
  run(1, { fire: true })
  run(1)
  assert.equal((s.lines ?? []).length, 1)
  assert.equal(car.flares, gear.spikes.count - 1)
  const l = s.lines![0]
  const mid = { x: (l.ax + l.bx) / 2, z: (l.az + l.bz) / 2 }
  const yaw = car.yaw
  const start = { x: mid.x - 6 * Math.sin(yaw), z: mid.z + 6 * Math.cos(yaw) }
  const chaser = sim.spawn({ ...start, y: sim.ground(start.x, start.z) })
  car.lights = false
  // Along the line from one end (0) to the other (1), and across it.
  const across = (a: Pos) => (a.x - mid.x) * Math.sin(yaw) - (a.z - mid.z) * Math.cos(yaw)
  const along = (a: Pos) => ((a.x - l.ax) * (l.bx - l.ax) + (a.z - l.az) * (l.bz - l.az)) / ((l.bx - l.ax) ** 2 + (l.bz - l.az) ** 2)
  let held = 0
  for (let i = 0; i < 400; i++) {
    chaser.alert = 30
    chaser.tx = car.x
    chaser.tz = car.z
    const was = { x: chaser.x, y: chaser.y, z: chaser.z }
    run(1)
    if (across(was) < 0 && across(chaser) >= 0) {
      const t = across(was) / (across(was) - across(chaser))
      const u = along({ x: was.x + (chaser.x - was.x) * t, y: 0, z: was.z + (chaser.z - was.z) * t })
      assert.ok(u < 0 || u > 1, 'crossed through the burning line at ' + u.toFixed(2))
    }
    if (across(chaser) < 0 && Math.abs(across(chaser)) < 1.2) held++
  }
  assert.ok(held > 30, 'held up at the line')
})

test('a flare line keeps a dozen of them back for as long as it burns, and they do not go round its ends', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    car = find(sim, 'Police cruiser')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  fit(sim, car, 'spikes')
  seat(sim, 'p', car)
  run(1, { arm: 1 })
  run(1, { fire: true })
  run(1)
  const [l] = s.lines!,
    { yaw } = car
  const mid = { x: (l.ax + l.bx) / 2, z: (l.az + l.bz) / 2 }
  const across = (a: Pos) => (a.x - mid.x) * Math.sin(yaw) - (a.z - mid.z) * Math.cos(yaw)
  const them = Array.from({ length: 12 }, (_, k) => {
    const o = (k - 5.5) * 0.6,
      q = sim.free(mid.x - 5 * Math.sin(yaw) + o * Math.cos(yaw), mid.z + 5 * Math.cos(yaw) + o * Math.sin(yaw), 0.4)
    return sim.spawn({ ...q, y: sim.ground(q.x, q.z) })
  })
  const chase = (secs: number) => {
    for (let i = 0; i < secs * 60; i++) {
      s.players.p.hp = car.hp = 100
      for (const m of them) Object.assign(m, { alert: 30, tx: car.x, tz: car.z })
      run(1)
    }
    return them.filter((m) => across(m) > 0.3).length
  }
  const early = chase(gear.spikes.time - 3)
  assert.ok(early <= 2, `${early} of them got past it`)
  assert.ok(them.filter((m) => across(m) > -2.5).length > 8, 'they stand before it')
  assert.ok(chase(8) > 9, 'and come once it has burnt down')
})

test('the armored bus carries riders who shoot, and its plow shoves a car aside', async () => {
  const { sim, s, run } = await city(['d', 'r'])
  const c = street(sim),
    bus = find(sim, 'City bus'),
    sedan = find(sim, 'Sedan')
  street(sim, [bus, sedan])
  place(sim, bus, c, c.yaw)
  fit(sim, bus, 'armor')
  fit(sim, bus, 'plow')
  seat(sim, 'd', bus)
  const r = s.players.r
  Object.assign(r, { ...ahead(c, 0, 2.2), y: bus.y, vehicle: '', roof: '', inside: '' })
  assert.equal(sim.prompt('r'), 'Ride in the City bus')
  run(1, { r: { use: true } })
  assert.equal(r.seat, bus.id)
  run(1, { r: { fire: true, pitch: 0 } })
  assert.ok(s.shots.some((b) => b.owner === 'r') || r.gear[r.slot].ammo < 16, 'a passenger fires')
  // The rider moves with the bus.
  place(sim, sedan, ahead(c, 11), c.yaw)
  const was = { x: sedan.x, z: sedan.z }
  for (let i = 0; i < 240; i++) run(1, { d: { forward: 1 }, r: {} })
  assert.ok(dist(r, bus) < 5, 'still aboard')
  assert.ok(Math.hypot(sedan.x - was.x, sedan.z - was.z) > 3, 'the plow pushed the car')
  // Armour takes two thirds off a blow.
  const hp = bus.hp
  ;(sim as unknown as { wreck: (v: Vehicle, p: unknown, n: number) => void }).wreck(bus, s.players.d, 30)
  assert.ok(Math.abs(hp - bus.hp - 30 * gear.armor.damage) < 1e-6)
  assert.equal(sim.prompt('r'), 'Get off the City bus')
  run(1, { r: { use: true } })
  assert.equal(r.seat, undefined)
})

test('a pickup lamp marks rare infected and its generator powers a grid pad after the outage', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    truck = find(sim, 'Pickup')
  street(sim, [truck])
  place(sim, truck, c, c.yaw)
  fit(sim, truck, 'lamp')
  seat(sim, 'p', truck)
  const spot = ahead(c, 40)
  const howler = sim.spawn({ ...spot, y: sim.ground(spot.x, spot.z) }, '', 'howler')
  howler.alert = 0
  run(1, { fire: true })
  run(40)
  assert.ok(truck.lamp)
  assert.ok(s.sightings?.[howler.id], 'marked')
  const pad = sim.chargers.find((a) => a.grid)!
  s.hours = outageHour + 1
  assert.equal(sim.powered(pad), false)
  fit(sim, truck, 'generator')
  place(sim, truck, { x: pad.x + 20, z: pad.z }, 0)
  assert.equal(sim.powered(pad), true)
})

test('the sedan remote sets its alarm off from a block away, and run-flats survive crashes', async () => {
  const { sim, s, p, run } = await city()
  const c = street(sim),
    car = find(sim, 'Sedan')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  fit(sim, car, 'fob')
  Object.assign(p, { ...ahead(c, 80), y: car.y, roof: '', inside: '' })
  assert.match(sim.prompt('p'), /^Set off the car alarm · \d+ m$/)
  run(1, { use: true })
  assert.ok(s.lures?.some((l) => l.id === 'car:' + car.id && l.kind === 'car'))
  fit(sim, car, 'runflat')
  const wreck = (sim as unknown as { wreck: (v: Vehicle, p: unknown, n: number, cause: string) => void }).wreck.bind(sim)
  for (let i = 0; i < 10; i++) wreck(car, p, 40, 'crash')
  assert.equal(car.hp, gear.runflat.floor, 'crashes never finish it')
  wreck(car, p, 40, 'blast')
  assert.equal(car.hp, 0, 'a blast still does')
})

test('a quiet golf cart is heard only up close, and its trailer restocks the Grackle', async () => {
  const { sim, s, run } = await city()
  const c = street(sim),
    cart = find(sim, 'Golf cart')
  street(sim, [cart])
  place(sim, cart, c, c.yaw)
  seat(sim, 'p', cart)
  const spot = ahead(c, 50)
  const m = sim.spawn({ ...spot, y: sim.ground(spot.x, spot.z) })
  run(4)
  assert.ok(Math.hypot(m.tx - cart.x, m.tz - cart.z) < 1, 'an ordinary cart is heard at 50 m')
  Object.assign(m, { tx: spot.x, tz: spot.z, alert: 0 })
  fit(sim, cart, 'silencer')
  run(4)
  assert.ok(Math.hypot(m.tx - cart.x, m.tz - cart.z) > 20, 'the quiet cart is not')
  // Drive over a crate onto the trailer.
  fit(sim, cart, 'trailer')
  const drop = ahead(c, 3)
  s.pickups.push({ id: 'crate', ...drop, y: sim.ground(drop.x, drop.z), name: ammoCrate, inside: '' })
  for (let i = 0; i < 400 && !cart.cargo; i++) run(1, { forward: 0.6 })
  assert.ok(cart.cargo, 'crate aboard')
  const jet = find(sim, 'Grackle')
  jet.air!.battery = 0.4
  const pad = ahead(cart as Pos & { yaw: number }, 0, 5)
  Object.assign(jet, { ...pad, y: cart.y })
  jet.air!.landed = true
  run(2)
  assert.equal(jet.air!.battery, 1)
  assert.equal(cart.cargo, false)
})

test('a scooter battery, a bike rack and a pedicab seat', async () => {
  const { sim, s, run } = await city(['p', 'q'])
  const c = street(sim),
    scooter = find(sim, 'E-scooter'),
    bike = find(sim, 'Bike'),
    cab = find(sim, 'Pedicab')
  street(sim, [scooter, bike, cab])
  place(sim, scooter, c, c.yaw)
  fit(sim, scooter, 'battery')
  seat(sim, 'p', scooter)
  run(600, { forward: 1 })
  assert.ok(scooter.speed > 12, 'faster than a stock scooter')
  scooter.driver = ''
  s.players.p.vehicle = ''
  // The rack takes one item from behind the bike.
  place(sim, bike, ahead(c, -30), c.yaw)
  fit(sim, bike, 'rack')
  const p = s.players.p
  p.carry = kitName.drybag
  Object.assign(p, { ...ahead(bike as Pos & { yaw: number }, -1.3), y: bike.y, roof: '', inside: '' })
  assert.equal(sim.prompt('p'), 'Strap the dry bag to the bike rack')
  run(1, { p: { use: true }, q: {} })
  assert.equal(bike.rack, kitName.drybag)
  assert.equal(p.carry, undefined)
  assert.equal(sim.prompt('p'), 'Take the dry bag from the bike rack')
  // From the flank it is still a bike.
  Object.assign(p, { ...ahead(bike as Pos & { yaw: number }, 0, 1) })
  assert.equal(sim.prompt('p'), 'Drive Bike')
  // A pedicab seat takes a second player, who can shoot.
  place(sim, cab, ahead(c, -60), c.yaw)
  fit(sim, cab, 'seat')
  seat(sim, 'q', cab)
  Object.assign(p, { ...ahead(cab as Pos & { yaw: number }, 0, 1.2), y: cab.y })
  assert.equal(sim.prompt('p'), 'Ride in the Pedicab')
  run(1, { p: { use: true }, q: {} })
  assert.equal(p.seat, cab.id)
})

test('fishing from a still kayak heals, and a dry bag keeps a kit through a capsize', async () => {
  const { sim, s, p, run } = await city()
  const kayak = find(sim, 'Kayak')
  fit(sim, kayak, 'tackle')
  seat(sim, 'p', kayak)
  run(1)
  p.hp = 40
  for (let i = 0; i < 60 * 31; i++) {
    p.hurt = 0
    sim.step({})
  }
  assert.ok(p.hp >= 70, 'a fish eaten')
  // Capsized with a kit: without a dry bag it sinks and goes back to its site.
  const tip = (sim as unknown as { sink: (q: unknown) => void }).sink.bind(sim)
  p.carry = kitName.grill
  tip(p)
  assert.equal(p.carry, undefined)
  assert.ok(s.resupply?.some((r) => r.name === kitName.grill))
  fit(sim, kayak, 'drybag')
  assert.ok(fitted(kayak, 'drybag'))
})

test('the pontoon bow gun fires from the bow and its grill draws a Gorger to the shore', async () => {
  const { sim, s, p, run } = await city()
  const boat = find(sim, 'Pontoon boat')
  fit(sim, boat, 'bowgun')
  fit(sim, boat, 'grill')
  seat(sim, 'p', boat)
  run(1, { fire: true })
  run(5, { fire: true })
  assert.ok(boat.gun!.ammo < gear.bowgun.mag, 'rounds away')
  assert.ok(s.shots.some((b) => b.owner === 'p' && b.name === 'M249'))
  run(1, { arm: 1 })
  run(1, { fire: true })
  run(1)
  assert.ok(boat.grill)
  const g = sim.spawn({ x: boat.x + 400, y: 0, z: boat.z }, '', 'gorger')
  run(70)
  assert.ok(Math.hypot(g.tx - boat.x, g.tz - boat.z) < 10, 'the Gorger comes for the smoke')
  // Belts from a crate load the gun.
  boat.driver = ''
  p.vehicle = ''
  const reserve = boat.gun!.reserve
  p.carry = batteryPack
  Object.assign(p, { x: boat.x + Math.cos(boat.yaw) * 2, y: -0.7, z: boat.z + Math.sin(boat.yaw) * 2 })
  assert.equal(sim.prompt('p'), 'Load belts into the bow gun')
  run(1, { use: true })
  assert.ok(boat.gun!.reserve > reserve)
})

test('the Grackle winch lifts a car and drops it on a crowd; a spare battery flies longer', async () => {
  const { sim, run } = await city()
  const c = street(sim),
    jet = find(sim, 'Grackle'),
    car = find(sim, 'Sedan')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  Object.assign(jet, { x: car.x, z: car.z, y: car.y + 12 })
  jet.air!.landed = false
  fit(sim, jet, 'winch')
  seat(sim, 'p', jet)
  run(1, { slot: 2 })
  assert.equal(jet.air!.arm, 'winch')
  run(1, { fire: true })
  run(1)
  assert.equal(jet.air!.sling?.id, car.id)
  run(60 * 3, { brake: true })
  assert.ok(car.y > sim.ground(car.x, car.z) + 5, 'lifted')
  assert.ok(Math.abs(jet.y - car.y - gear.winch.line) < 0.2)
  const under = sim.spawn({ x: car.x, y: sim.ground(car.x, car.z), z: car.z })
  under.speed = 0
  run(1, { fire: true })
  for (let i = 0; i < 180 && car.fall !== undefined; i++) {
    Object.assign(under, { x: car.x, z: car.z })
    run(1)
  }
  assert.equal(car.fall, undefined, 'landed')
  assert.ok(under.hp <= 0, 'crushed')
  const base = sim.flight(jet).endurance
  fit(sim, jet, 'cell')
  assert.ok(Math.abs(sim.flight(jet).endurance / base - gear.cell.endurance) < 1e-9)
  assert.ok(sim.flight(jet).speed < 28.3)
})

test('thermal draws on the battery and the loudspeaker calls the crowd to the sight', async () => {
  const { sim, s, run } = await city()
  const jet = find(sim, 'Grackle')
  const [x, z] = config.grackle.lawn
  Object.assign(jet, { x, z, y: sim.ground(x, z), yaw: 0.7 })
  jet.air!.base = 0.7
  fit(sim, jet, 'thermal')
  fit(sim, jet, 'speaker')
  seat(sim, 'p', jet)
  run(60 * 5, { brake: true })
  run(1, { slot: 2 })
  run(1, { fire: true })
  run(1)
  assert.ok(jet.air!.thermal)
  run(1, { slot: 3 })
  run(1, { fire: true, aim: true, pitch: -0.6 })
  run(1)
  const call = s.lures?.find((l) => l.kind === 'speaker')
  assert.ok(call, 'a call placed')
  assert.ok(Math.abs(call!.y - sim.support(call!.x, call!.z, call!.y + 1).y) < 0.6, 'on the surface under the sight')
  const m = sim.spawn({ x: call!.x + 200, y: sim.ground(call!.x + 200, call!.z), z: call!.z })
  run(40)
  assert.ok(Math.hypot(m.tx - call!.x, m.tz - call!.z) < 12, 'heading for the call')
})

test('paramotor flares, a spare can and the larger wing', async () => {
  const { sim, s, p, run } = await city()
  const wing = find(sim, 'Paramotor')
  fit(sim, wing, 'flares')
  fit(sim, wing, 'can')
  seat(sim, 'p', wing)
  run(60 * 8, { forward: 1 })
  assert.equal(wing.wing!.landed, false, 'airborne')
  // Fire is the pilot's own weapon until Arm picks the flares.
  run(1, { forward: 1, arm: 1 })
  assert.equal(wing.mode, 'flares')
  run(1, { forward: 1, fire: true })
  assert.equal(wing.flares, gear.flares.count - 1)
  run(90, { forward: 1, fire: true })
  assert.equal(wing.flares, gear.flares.count - 1, 'one flare a press')
  assert.ok(s.lures?.some((l) => l.kind === 'flare'))
  wing.wing!.fuel = 0
  run(1)
  assert.equal(wing.wing!.fuel > 0, true)
  assert.equal(wing.can, false)
  // Gliding with the motor off, the larger wing sinks less.
  const glide = async (big: boolean) => {
    const t = await city()
    const w = find(t.sim, 'Paramotor')
    if (big) fit(t.sim, w, 'wing')
    seat(t.sim, 'p', w)
    t.run(60 * 10, { forward: 1 })
    const y = w.y
    t.run(60 * 4)
    return y - w.y
  }
  const [small, large] = [await glide(false), await glide(true)]
  assert.ok(large < small * 0.9, 'less height lost: ' + large.toFixed(1) + ' vs ' + small.toFixed(1))
  void p
})

test('a wrecked vehicle leaves its kits at their sites; saves keep them and old saves gain the rest', async () => {
  const { sim, s, p } = await city()
  const car = find(sim, 'Police cruiser')
  fit(sim, car, 'bumper')
  fit(sim, car, 'lights')
  const saved = sim.save()
  ;(sim as unknown as { wreck: (v: Vehicle, p: unknown, n: number) => void }).wreck(car, p, 999)
  assert.equal(car.kits, undefined)
  for (const k of ['bumper', 'lights'] as Kit[]) assert.ok(s.resupply?.some((r) => r.name === kitName[k]), k)
  sim.load(saved)
  assert.ok(fitted(sim.state.vehicles.find((v) => v.id === car.id)!, 'bumper'))
  // A save from before every vehicle had kits gains them at their sites.
  const old = JSON.parse(saved)
  old.kitRevision = 1
  old.state.pickups = old.state.pickups.filter((a: { name: string }) => a.name !== kitName.hose)
  sim.load(JSON.stringify(old))
  assert.ok(sim.state.pickups.some((a) => a.name === kitName.hose))
})

test('the ice cream jingle pulls the crowd after the car, past a player standing nearer', async () => {
  const { sim, s, run } = await city(['p', 'q'])
  const c = street(sim),
    car = find(sim, 'Police cruiser')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  fit(sim, car, 'jingle')
  seat(sim, 'p', car)
  run(1, { p: { arm: 2 }, q: {} })
  assert.equal(car.mode, 'jingle')
  run(1, { p: { fire: true }, q: {} })
  run(1, { p: {}, q: {} })
  assert.ok(car.jingle)
  const spot = ahead(c, 200)
  const m = sim.spawn({ ...spot, y: sim.ground(spot.x, spot.z) })
  Object.assign(s.players.q, { x: spot.x + 18, y: m.y, z: spot.z, vehicle: '', roof: '', inside: '' })
  run(40, { p: {}, q: {} })
  assert.ok(Math.hypot(m.tx - car.x, m.tz - car.z) < 1, 'heading for the car, not the player beside it')
})

test('the fortress deck seats shooters on the roof, out of reach, boarded from a moving bus', async () => {
  const { sim, s, run } = await city(['d', 'r'])
  const c = street(sim),
    bus = find(sim, 'City bus')
  street(sim, [bus])
  place(sim, bus, c, c.yaw)
  fit(sim, bus, 'fortress')
  seat(sim, 'd', bus)
  assert.equal(seats(bus), 8, 'four on the deck and four in the saloon')
  run(60, { d: { forward: 0.4 }, r: {} })
  assert.ok(bus.speed > 1, 'rolling')
  const r = s.players.r
  Object.assign(r, { ...ahead(bus as Pos & { yaw: number }, 0, 1.45 + 2.3), y: bus.y, vehicle: '', roof: '', inside: '' })
  assert.equal(sim.prompt('r'), 'Ride in the City bus')
  run(1, { d: { forward: 0.4 }, r: { use: true } })
  assert.equal(r.seat, bus.id)
  assert.ok(Math.abs(r.y - bus.y - deck) < 0.01, 'on the deck')
  run(60, { d: { brake: true }, r: {} })
  // Infected at the side of the bus beat on it, never on the deck.
  const m = sim.spawn({ ...ahead(bus as Pos & { yaw: number }, 0, 2), y: bus.y })
  m.alert = 30
  const hp = bus.hp
  for (let i = 0; i < 300; i++) {
    r.hp = 100
    sim.step({ d: {}, r: {} })
    assert.equal(r.hurt, 0, 'never struck on the deck')
  }
  assert.ok(bus.hp < hp, 'the bus took the blows')
})

test('the ejector seat throws the driver clear under a canopy and the car drives on to explode', async () => {
  const { sim, s, p, run } = await city()
  const c = street(sim),
    car = find(sim, 'Sedan')
  street(sim, [car])
  place(sim, car, c, c.yaw)
  fit(sim, car, 'ejector')
  seat(sim, 'p', car)
  run(90, { forward: 1 })
  assert.equal(sim.prompt('p'), 'Eject')
  const m = sim.spawn({ ...ahead(car as Pos & { yaw: number }, 30), y: car.y })
  m.speed = 0
  run(1, { use: true })
  assert.equal(p.vehicle, '')
  assert.equal(p.rig?.phase, 'deploy')
  assert.ok(car.runaway !== undefined)
  const start = p.y
  let peak = p.y
  for (let i = 0; i < 60 * 12 && car.hp > 0; i++) {
    run(1)
    peak = Math.max(peak, p.y)
  }
  assert.equal(car.hp, 0, 'the car went up')
  for (let i = 0; i < 60 * 30 && p.rig; i++) {
    run(1)
    peak = Math.max(peak, p.y)
  }
  assert.ok(peak > start + 7, 'thrown well clear: ' + (peak - start).toFixed(1) + ' m')
  assert.equal(p.rig, undefined, 'down, the seat canopy is gone and the rig is as it was')
  assert.ok(p.hp > 0)
  void s
})

test('the crop duster lays a fuel line that a flare lights into a wall of fire', async () => {
  const { sim, s, run } = await city()
  const wing = find(sim, 'Paramotor')
  fit(sim, wing, 'duster')
  fit(sim, wing, 'flares')
  seat(sim, 'p', wing)
  run(60 * 8, { forward: 1 })
  assert.equal(wing.wing!.landed, false)
  // The flares come first round the switch, then the spray.
  run(1, { forward: 1, arm: 1 })
  run(1, { forward: 1, arm: 1 })
  assert.equal(wing.mode, 'duster')
  run(1, { forward: 1, fire: true })
  assert.ok(wing.dusting)
  // It runs on while the pilot is back on their own weapon.
  run(1, { forward: 1, arm: 1 })
  assert.equal(wing.mode, 'arms')
  run(60 * 6, { forward: 1 })
  const laid = (s.fuel ?? []).length
  assert.ok(laid > 15, 'a line of fuel: ' + laid)
  assert.ok((wing.dust ?? 0) < gear.duster.tank - 5)
  run(1, { forward: 1, arm: -1 })
  run(1, { forward: 1, fire: true })
  assert.equal(wing.dusting, false)
  // Light the oldest end with a flare dropped on it.
  const end = s.fuel![0]
  s.lures = [{ id: 'flare:t', kind: 'flare', x: end.x, y: end.y, z: end.z, left: 60, radius: 150, source: end }]
  run(60 * 8)
  const burning = (s.fires ?? []).filter((f) => f.kind === 'fuel').length
  assert.ok(burning > laid * 0.6, 'the fire ran the length of the line: ' + burning + ' of ' + laid)
})

test('a thrown mariachi speaker sets the infected dancing until it is shot', async () => {
  const { sim, s, p, run } = await city()
  const box = s.pickups.find((a) => a.name === mariachi)!
  assert.ok(box && Math.hypot(box.x + 271, box.z - 872) < 40, 'outside the Mexic-Arte Museum')
  Object.assign(p, { x: box.x + 1, y: box.y, z: box.z, roof: '', inside: '' })
  assert.equal(sim.prompt('p'), 'Take mariachi speaker')
  run(1, { use: true })
  assert.equal(p.carry, mariachi)
  // Throw it a few metres ahead onto the street.
  run(1, { pitch: -0.5, yaw: p.yaw })
  Object.assign(p, { x: p.x + 4, z: p.z + 4 })
  assert.equal(sim.prompt('p'), 'Throw the mariachi speaker')
  run(1, { use: true, pitch: -0.5, yaw: p.yaw })
  assert.equal(p.carry, undefined)
  for (let i = 0; i < 120 && !(s.speakers ?? []).length; i++) run(1, { pitch: -0.5, yaw: p.yaw })
  const sp = s.speakers![0]
  assert.ok(sp && dist(sp, p) < 20, 'landed and playing')
  const near = sim.spawn({ x: sp.x + 3, y: sp.y, z: sp.z })
  const far = sim.spawn({ x: sp.x + 60, y: sim.ground(sp.x + 60, sp.z), z: sp.z })
  for (let i = 0; i < 60; i++) {
    run(1)
    assert.equal(near.speed, 0, 'dancing in place')
  }
  assert.ok(Math.hypot(far.tx - sp.x, far.tz - sp.z) < 5, 'the crowd comes to the music')
  ;(sim as unknown as { blast: (q: unknown, a: Pos, n: string) => void }).blast(p, { ...sp }, 'Pipe bomb')
  assert.equal((s.speakers ?? []).length, 0, 'smashed')
  // Another waits at the museum in an hour.
  assert.ok(s.resupply?.some((r) => r.name === mariachi))
})
