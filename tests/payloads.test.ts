import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ammoCrate, createSim, kitName, kitSites, payload, thermite, type Command } from '../src/sim'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'
import config from '../src/data/districts.json'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
// With Zilker Park, where the balloon's kits wait.
const whole = joinZilker(structuredClone(world), await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))

async function aboard() {
  const sim = await createSim(world, ['p'])
  const s = sim.state,
    p = s.players.p,
    jet = s.vehicles.find((v) => v.name === 'Grackle')!
  s.infiltration = false
  s.zombies = []
  // On open grass, where the infected can walk up to it.
  const [x, z] = config.grackle.lawn
  Object.assign(jet, { x, z, y: sim.ground(x, z), yaw: 0.7 })
  jet.air!.base = 0.7
  Object.assign(p, { x: jet.x + 1.5, y: jet.y, z: jet.z, roof: '' })
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, jet.id)
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ p: c })
    }
  }
  return { sim, s, p, jet, run }
}

test('Fire starts on the gun; the thermite rack is standard and kits add to the list', async () => {
  const { sim, jet, run } = await aboard()
  const a = jet.air!
  assert.deepEqual(sim.payloadList(a), ['gun', 'thermite'])
  run(1, { slot: 1 })
  assert.equal(a.arm, 'thermite')
  run(1, { arm: 1 })
  assert.equal(a.arm, 'gun')
  a.kits = { flame: true, pod: true }
  assert.deepEqual(sim.payloadList(a), ['gun', 'thermite', 'flame', 'light', 'siren'])
  run(1, { slot: 4 })
  assert.equal(a.arm, 'siren')
})

test('a thermite grenade falls from the hover, burns 40 s and kills the crowd standing in it', async () => {
  const { sim, s, jet, run } = await aboard()
  run(60 * 6, { brake: true })
  const ground = sim.support(jet.x, jet.z, jet.y + 0.3)
  assert.ok(jet.y - ground.y > 20, 'airborne')
  // Hover hands-off, then put a knot of infected right under the rack.
  run(120)
  const under = sim.support(jet.x, jet.z, jet.y + 0.3)
  const crowd = [0, 1, 2, 3].map((i) => sim.spawn({ x: jet.x + (i % 2) - 0.5, y: under.y, z: jet.z + (i > 1 ? 0.6 : -0.6) }))
  for (const m of crowd) m.speed = 0
  run(1, { slot: 1 })
  run(1, { fire: true })
  run(1)
  assert.equal(jet.air!.rack, payload.rack - 1)
  assert.ok(s.shots.some((b) => b.name === thermite), 'falling')
  let n = 0
  while (!(s.fires ?? []).length && n++ < 600) {
    for (const m of crowd) Object.assign(m, { x: m.x, z: m.z })
    run(1)
  }
  const fire = s.fires![0]
  assert.equal(fire.kind, 'thermite')
  assert.ok(Math.hypot(fire.x - jet.x, fire.z - jet.z) < 2, 'lands under the aircraft')
  assert.ok(Math.abs(fire.y - under.y) < 0.6)
  run(60 * 6)
  assert.ok(crowd.every((m) => m.hp <= 0), 'the infected in the fire burn')
  run(60 * 36)
  assert.equal(s.fires!.length, 0, 'burnt out after about 40 s')
})

test('upgrade kits wait at their real sites, are carried to the Grackle and fitted in 20 s', async () => {
  const { sim, s, p, jet, run } = await aboard()
  const { pickups } = (await createSim(whole, ['p'])).state
  for (const [kit, x, z] of kitSites) {
    const found = pickups.find((a) => a.name === kitName[kit])!
    assert.ok(found, kitName[kit])
    assert.ok(Math.hypot(found.x - x, found.z - z) < 40, kitName[kit] + ' sits by its site')
  }
  // Out of the aircraft: carry the flamethrower kit over.
  sim.step({ p: { use: true } })
  assert.equal(p.vehicle, '')
  const kit = s.pickups.find((a) => a.name === kitName.flame)!
  Object.assign(p, { x: kit.x + 1, y: kit.y, z: kit.z, roof: '' })
  assert.equal(sim.prompt('p'), 'Take flamethrower kit')
  run(1, { use: true })
  assert.equal(p.carry, kitName.flame)
  Object.assign(p, { x: jet.x + 1.6, y: jet.y, z: jet.z })
  assert.equal(sim.prompt('p'), 'Fit flamethrower kit')
  run(1, { use: true })
  run(60 * 10)
  assert.equal(sim.prompt('p'), 'Fitting 50%')
  assert.equal(sim.actionable('p'), false)
  run(60 * 10 + 2)
  assert.ok(jet.air!.kits?.flame)
  assert.equal(jet.air!.fuel, payload.flame.fuel)
  assert.equal(p.carry, undefined)
})

test('the flamethrower burns infected within about 7.6 m along the gun line and uses fuel', async () => {
  const { sim, s, jet, run } = await aboard()
  const a = jet.air!
  a.kits = { flame: true }
  a.fuel = payload.flame.fuel
  // Infected 4 m ahead of the parked aircraft, one 12 m out of reach.
  const ahead = (d: number) => ({ x: jet.x + Math.sin(jet.yaw) * d, y: jet.y, z: jet.z - Math.cos(jet.yaw) * d })
  const near = sim.spawn(ahead(4)),
    far = sim.spawn(ahead(12))
  near.speed = far.speed = 0
  run(1, { slot: 2 })
  assert.equal(a.arm, 'flame')
  run(60 * 2, { fire: true })
  assert.ok(Math.abs(a.fuel - (payload.flame.fuel - 2)) < 0.1, 'fuel ' + a.fuel)
  assert.ok(near.hp <= 0 || near.burn! > 0, 'near one burns')
  assert.ok(far.hp > 0 && !far.burn, 'out of reach')
  assert.ok((s.fires ?? []).some((f) => f.kind === 'fuel'), 'fuel burns on the ground')
  // Dry, it sends no flame and lights nothing new.
  a.fuel = 0
  const fires = (s.fires ?? []).length
  for (let i = 0; i < 30; i++) assert.ok(!sim.step({ p: { fire: true } }).some((e) => e.type === 'flame' || e.type === 'ignite'))
  assert.ok((s.fires ?? []).length <= fires)
})

test('the searchlight draws on the battery and the siren pulls the crowd from hundreds of metres', async () => {
  const { sim, jet, run } = await aboard()
  const a = jet.air!
  a.kits = { pod: true }
  run(60 * 4, { brake: true })
  run(60)
  const drain = (c: Command) => {
    const before = a.battery
    run(600, c)
    return before - a.battery
  }
  const plain = drain({})
  // With only the pod fitted the order is gun, thermite, light, siren.
  run(1, { slot: 2 })
  run(1, { fire: true })
  run(1)
  assert.equal(a.light, true)
  const lit = drain({})
  assert.ok(lit > plain * 1.02 && lit < plain * 1.1, 'lamp costs a few percent: ' + lit / plain)
  // A sleeper 300 m away turns toward the siren within a second.
  const far = sim.spawn({ x: jet.x + 300, y: sim.ground(jet.x + 300, jet.z), z: jet.z })
  run(1, { slot: 3 })
  run(1, { fire: true })
  run(61)
  assert.equal(a.siren, true)
  assert.ok(far.alert > 0)
  assert.ok(Math.hypot(far.tx - jet.x, far.tz - jet.z) < 8)
})

test('drops restock the rack and the fuel, and a rebuilt Grackle leaves its kits to be found again', async () => {
  const { sim, s, jet, run } = await aboard()
  const a = jet.air!
  a.kits = { flame: true, pod: true }
  a.rack = 1
  a.fuel = 3
  s.pickups = s.pickups.filter((p) => !Object.values(kitName).includes(p.name))
  const crate = s.pickups.find((c) => c.name === ammoCrate && Math.hypot(c.x - jet.x, c.z - jet.z) < 120)!
  Object.assign(jet, { x: crate.x, y: crate.y + 1, z: crate.z })
  a.landed = false
  run(2)
  assert.equal(a.rack, payload.rack)
  assert.equal(a.fuel, payload.flame.fuel)
  // Shot down and rebuilt: the kits went with the wreck and come back to their sites.
  const p = s.players.p
  sim.step({ p: { use: true } })
  Object.assign(jet, { hp: 0, driver: '' })
  p.vehicle = ''
  a.salvage = s.hours
  run(2)
  assert.equal(jet.air!.kits, undefined)
  s.hours += 0.1
  run(62)
  for (const kit of ['flame', 'pod'] as const) assert.ok(s.pickups.some((x) => x.name === kitName[kit]), kitName[kit] + ' back')
})
