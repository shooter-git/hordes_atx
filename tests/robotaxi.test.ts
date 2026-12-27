import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import config from '../src/data/districts.json'
import bayCars from '../src/data/bayCars.json'
import { City } from '../src/city'
import { cockpit, seats } from '../src/fleet'
import { createSim, electric, fitted, hulls, vehicles, type Simulation, type Vehicle } from '../src/sim'
import { capitolPoint } from '../src/capitolPlan'
import { wheelSpans } from '../src/settle'
import { kitBody, kitName } from '../src/upgrades'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const suv = 'State trooper SUV'
const fresh = ['Tesla Model 3', 'Tesla Model Y', 'Cybertruck', 'Cybercab', 'Waymo', 'Zoox', suv]
const named = (sim: Simulation, name: string) => sim.state.vehicles.filter((v) => v.name === name)

test('each new car has its catalog entry, hull, seat and wheels, and drives', async () => {
  const sim = await createSim(world, ['one'])
  const s = sim.state, p = s.players.one
  s.infiltration = false
  s.zombies = []
  for (const name of fresh) {
    assert.ok(vehicles[name] && hulls[name] && seats[name], name)
    const v = named(sim, name)[0]
    assert.ok(v, name + ' is somewhere in the city')
    assert.notDeepEqual(wheelSpans(v), wheelSpans({ ...v, name: 'Sedan' } as Vehicle))
    Object.assign(p, { x: v.x, y: v.y, z: v.z, inside: '', roof: '' })
    assert.equal(sim.prompt('one'), 'Drive ' + name)
    sim.step({ one: { use: true } })
    assert.equal(v.driver, 'one')
    const from = { x: v.x, z: v.z }
    // Whichever way is open: one waits nose to a wall.
    const gone = () => Math.hypot(v.x - from.x, v.z - from.z)
    for (const forward of [1, -1]) for (let i = 0; i < 90 && gone() < 3; i++) sim.step({ one: { forward } })
    assert.ok(gone() > 2, name)
    sim.step({ one: { use: true } })
    assert.equal(p.vehicle, '')
  }
})

test('cars with fixed places leave the numbered roster as it was and stand apart on the street', async () => {
  const sim = await createSim(world, ['one'])
  const rows = [...config.patrol, ...config.robotaxis, ...bayCars] as [string, string, number, number, number][]
  const city = new City(world)
  for (const [id, name, x, z] of rows) {
    const v = sim.state.vehicles.find((a) => a.id === id)!
    assert.deepEqual([v.name, v.x, v.z], [name, x, z])
    assert.ok(Math.abs(v.y - sim.ground(x, z)) < 1e-6)
    assert.ok(!city.wet(x, z))
    const [w, front, rear] = hulls[name]
    for (const [side, along] of [[-w, front], [w, front], [-w, -rear], [w, -rear], [0, 0]]) {
      const px = x + Math.cos(v.yaw) * side + Math.sin(v.yaw) * along
      const pz = z + Math.sin(v.yaw) * side - Math.cos(v.yaw) * along
      assert.ok(!city.blocked(px, pz, 0.1), id)
      assert.ok(sim.props.every((o) => Math.hypot(o.x - px, o.z - pz) > 0.3), id + ' street fixture')
    }
    for (const o of [...sim.state.vehicles, ...sim.state.pickups.filter((a) => !a.inside), ...sim.state.caches, ...sim.state.gas])
      if (o !== v) assert.ok(Math.hypot(o.x - x, o.z - z) > 4.5, id)
  }
  // The spawner's own numbers run on without a gap where these were added,
  // the paramotor, the balloon, the stadium's cart and the truck in the convention center's dig.
  const numbered = sim.state.vehicles.filter((v) => /^e\d+$/.test(v.id))
  assert.equal(numbered.length + rows.length + 4, sim.state.vehicles.length)
  // Some sedans were changed for newer cars where they stood; most remain.
  const swapped = numbered.filter((v) => fresh.includes(v.name)).length
  const sedans = numbered.filter((v) => v.name === 'Sedan').length
  assert.ok(swapped / (swapped + sedans) > 0.3 && swapped / (swapped + sedans) < 0.5, `${swapped} of ${swapped + sedans}`)
  // The troopers keep to the streets about the Capitol.
  const [x, z] = capitolPoint(0, 0)
  assert.equal(named(sim, suv).length, 3)
  for (const v of named(sim, suv)) assert.ok(Math.hypot(v.x - x, v.z - z) < 260)
})

test('an older save gains the troopers once and nothing else changes', async () => {
  const sim = await createSim(world, ['one'])
  const save = JSON.parse(sim.save())
  delete save.patrolRevision
  save.state.vehicles = save.state.vehicles.filter((v: Vehicle) => !/^(dps|cab|bay)-/.test(v.id))
  const before = structuredClone(save.state.vehicles)
  sim.load(JSON.stringify(save))
  assert.deepEqual(sim.state.vehicles.slice(0, before.length).map((v) => [v.id, v.name, v.x, v.z]), before.map((v: Vehicle) => [v.id, v.name, v.x, v.z]))
  assert.deepEqual(sim.state.vehicles.slice(before.length).map((v) => v.id), ['dps-1', 'dps-2', 'dps-3'])
  assert.equal(sim.state.serial, save.state.serial)
  sim.load(sim.save())
  assert.equal(named(sim, suv).length, 3)
})

test('an electric car draws the infected from nearer than an engine does', async () => {
  const chased = async (name: string, away: number) => {
    const sim = await createSim(world, ['one'])
    const s = sim.state, p = s.players.one
    s.infiltration = false
    const v = s.vehicles.find((a) => a.name === 'Police cruiser')!
    v.name = name
    const m = s.zombies.find((a) => a.kind === 'shambler' && !a.inside && !a.roof)!
    s.zombies = [m]
    v.driver = p.id
    Object.assign(p, { vehicle: v.id, x: v.x, y: v.y, z: v.z })
    const x = v.x + Math.sin(v.yaw) * away, z = v.z - Math.cos(v.yaw) * away
    Object.assign(m, { x, z, y: sim.ground(x, z), tx: x, tz: z, alert: 0 })
    sim.load(sim.save())
    const q = sim.state.zombies[0]
    for (let i = 0; i < 70; i++) sim.step({ one: {} })
    return Math.hypot(q.tx - sim.state.players.one.x, q.tz - sim.state.players.one.z) < 1
  }
  assert.ok(electric.has('Waymo') && !electric.has(suv))
  assert.equal(await chased('Sedan', 70), true)
  assert.equal(await chased('Waymo', 70), false)
  assert.equal(await chased('Waymo', 40), true)
})

test('patrol kits fit the troopers and sedan kits the family Teslas', async () => {
  const sim = await createSim(world, ['one'])
  const s = sim.state, p = s.players.one
  s.infiltration = false
  s.zombies = []
  assert.equal(kitBody('Cybercab'), 'Cybercab')
  for (const [name, kit] of [[suv, 'bumper'], ['Tesla Model 3', 'runflat']] as const) {
    const v = named(sim, name)[0]
    s.vehicles = s.vehicles.filter((a) => a === v || Math.hypot(a.x - v.x, a.z - v.z) > 12)
    const [w] = hulls[name]
    Object.assign(p, { x: v.x + Math.cos(v.yaw) * (w + 0.7), z: v.z + Math.sin(v.yaw) * (w + 0.7), y: v.y, carry: kitName[kit], inside: '', roof: '' })
    assert.equal(sim.prompt('one'), 'Fit ' + kitName[kit].toLowerCase())
    sim.step({ one: { use: true } })
    for (let i = 0; i < 60 * 13; i++) sim.step({ one: {} })
    assert.ok(fitted(v, kit), name)
  }
})

test('every road vehicle with a wheel seats its driver on the left', () => {
  for (const name of ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Tesla Model 3', 'Tesla Model Y', 'Cybertruck', 'Cybercab', 'Waymo', suv]) {
    const [, eye, right = 0] = seats[name]
    assert.ok(right < -0.25 && right > -hulls[name][0] + 0.25, name)
    assert.ok(eye > 1.3 && eye < 2.4)
  }
  // The view is laid out from that seat, so nothing else moves with it.
  assert.ok(cockpit('Sedan').getWorldPosition(new Vector3()).length() === 0)
})
