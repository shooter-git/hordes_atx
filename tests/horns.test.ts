import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { held, packCommand, unpackCommand } from '../src/ats/wire'
import { dist } from '../src/city'
import { cycles, horns } from '../src/horns'
import { createSim, gear, vehicles, type Command, type Sfx, type Simulation } from '../src/sim'
import bank from '../src/data/sfx.json'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World,
  await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer)
)
// One player at the wheel on Congress Avenue, and another beside the road.
async function street(name: string, ids = ['p']) {
  const sim = await createSim(world, ids),
    s = sim.state,
    c = s.sectors.find((a) => a.name === 'Congress')!,
    car = s.vehicles.find((v) => v.name === name)!
  s.infiltration = false
  s.zombies = []
  s.vehicles = [car]
  Object.assign(car, { x: c.x, z: c.z, y: sim.ground(c.x, c.z), yaw: c.yaw, speed: 0, hp: 100, driver: 'p' })
  Object.assign(s.players.p, { x: car.x, y: car.y, z: car.z, vehicle: car.id, inside: '', roof: '' })
  const heard: Sfx[] = []
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      for (const p of Object.values(s.players)) p.hp = 100
      heard.push(...sim.step({ p: c }).filter((e) => e.type === 'horn'))
    }
  }
  // One of them this far up the avenue, facing away and at rest.
  const at = (d: number, side = 0) => {
    const x = car.x + d * Math.sin(car.yaw) + side * Math.cos(car.yaw),
      z = car.z - d * Math.cos(car.yaw) + side * Math.sin(car.yaw)
    return sim.spawn({ x, z, y: sim.ground(x, z) })
  }
  return { sim, s, car, run, at, heard }
}
const bound = (m: { tx: number; tz: number }, a: { x: number; z: number }) => Math.hypot(m.tx - a.x, m.tz - a.z) < 1

test('a held horn brings those within its reach to the car, and only them', async () => {
  const { car, run, at, heard } = await street('Sedan')
  const near = at(horns.Sedan!.reach - 10),
    far = at(horns.Sedan!.reach + 25)
  run(20)
  assert.ok(!near.alert && !far.alert, 'neither knows yet')
  run(1, { horn: true })
  assert.ok(near.alert > 0 && bound(near, car), 'answered on the step it is pressed')
  assert.ok(!far.alert, 'out of earshot')
  assert.equal(heard.length, 1)
  assert.deepEqual([heard[0].id, heard[0].name], [car.id, 'Sedan'])
  const before = dist(near, car)
  run(360, { horn: true })
  assert.ok(dist(near, car) < before - 4, 'on its way')
  const n = heard.length
  assert.ok(n > 55 && n < 65, 'ten pulses a second keep it sounding: ' + n)
  run(60)
  assert.equal(heard.length, n, 'silent once let go')
})

test('the horn draws them off a friend, and a herd off its way', async () => {
  const { s, car, run, at } = await street('City bus', ['p', 'q'])
  const m = at(150)
  Object.assign(s.players.q, { x: m.x + 18, y: m.y, z: m.z, vehicle: '', roof: '', inside: '' })
  const trekker = at(120, 3)
  trekker.trek = { x: trekker.x + 400, z: trekker.z }
  run(30)
  assert.ok(bound(trekker, trekker.trek), 'bound for the next district')
  run(40, { horn: true })
  assert.ok(bound(m, car), 'for the bus, not the friend beside it')
  assert.ok(bound(trekker, car), 'the herd turns')
  assert.ok(trekker.trek, 'and goes on afterwards')
})

test('only what has a horn sounds one, and a wreck does not', async () => {
  for (const name of ['Bike', 'Kayak']) {
    const { run, at, heard } = await street(name)
    const m = at(40)
    m.alert = 0
    run(2, { horn: true })
    assert.equal(heard.length, 0, name)
  }
  const { car, run, heard } = await street('Sedan')
  car.hp = 0
  run(5, { horn: true })
  assert.equal(heard.length, 0, 'wrecked')
})

test('a horn stays short of the kits that call them, and each has its notes', () => {
  for (const [name, h] of Object.entries(horns)) {
    assert.ok(name in vehicles, name)
    assert.ok(h!.reach < gear.jingle.radius && (h!.reach < gear.lights.radius || h!.reach > 200), name)
    for (const [take, rate] of h!.notes) assert.ok(cycles[take - 1] && take <= bank.horn && rate > 0.5 && rate < 1.3, name)
  }
})

test("a friend's horn reaches the player running the game, and lasts through a stall", async () => {
  const c = unpackCommand(packCommand({ forward: 0.5, horn: true }))
  assert.equal(c.horn, true)
  assert.equal(held(c).horn, true)
  assert.equal(unpackCommand(packCommand({ forward: 0.5 })).horn, undefined)
  // Their own copy makes the sound, and leaves the infected to the other.
  const { sim, run, at, heard } = await street('Sedan')
  const m = at(60)
  ;(sim as Simulation).puppet = true
  run(1, { horn: true })
  assert.equal(heard.length, 1)
  assert.ok(!m.alert)
})
