import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim, struck, type Command } from '../src/sim'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World

async function pair(name: string) {
  const sim = await createSim(world, ['a', 'b'], 'runner'),
    s = sim.state
  s.infiltration = false
  s.zombies = []
  const v = s.vehicles.find((o) => o.name === name)!
  const { a, b } = s.players
  const beside = (p: typeof a, d: number) =>
    Object.assign(p, { x: v.x + Math.cos(v.yaw) * d, z: v.z + Math.sin(v.yaw) * d, y: v.y, inside: '', roof: '', vehicle: '' })
  const step = (c: Record<string, Command> = {}) => sim.step(c)
  return { sim, s, v, a, b, beside, step }
}

test('both reaching for one car: one drives, the other is left standing', async () => {
  const { v, a, b, beside, step } = await pair('Sedan')
  beside(a, 2)
  beside(b, -2)
  step({ a: { use: true }, b: { use: true } })
  assert.equal(v.driver, 'a')
  assert.equal(a.vehicle, v.id)
  assert.equal(b.vehicle, '')
})

test('a car whose driver died can be taken by someone else', async () => {
  const { v, a, b, beside, step } = await pair('Sedan')
  beside(a, 2)
  step({ a: { use: true } })
  assert.equal(v.driver, 'a')
  a.hp = 0
  step()
  assert.equal(v.driver, '')
  assert.equal(a.vehicle, '')
  beside(b, -2)
  step({ b: { use: true } })
  assert.equal(v.driver, 'b')
})

test('a Grackle whose pilot died comes down by itself, whole', async () => {
  const { v, a, step } = await pair('Grackle')
  Object.assign(a, { x: v.x, y: v.y, z: v.z, vehicle: v.id, inside: '', roof: '' })
  v.driver = 'a'
  for (let i = 0; i < 60 * 8; i++) step({ a: { brake: true } })
  const top = v.y
  assert.ok(!v.air!.landed, 'in the air')
  a.hp = 0
  for (let i = 0; i < 60 * 40 && !v.air!.landed; i++) step()
  assert.equal(v.driver, '')
  assert.ok(v.air!.landed && v.y < top && v.hp > 0)
})

test('alone, a run ends in the seat it ended in', async () => {
  const { s, v, a, beside, step } = await pair('Sedan')
  delete s.players.b
  beside(a, 2)
  step({ a: { use: true } })
  a.hp = 0
  step()
  assert.equal(v.driver, 'a')
})

test('a crash sounds as hard as it was', () => {
  assert.ok(struck(3) < struck(9) && struck(9) < struck(17))
  assert.equal(struck(60), 1)
})
