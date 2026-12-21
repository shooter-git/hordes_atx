// Playing together inside All the Spaces (src/ats): the simulation's side of
// it (players arriving and leaving mid-run, a puppet copy) and the compact
// forms the run's owner and the others exchange.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, type Zombie } from '../src/sim'
import type { World } from '../src/world'
import { held, packCommand, packZombies, unpackCommand, unpackZombies } from '../src/ats/wire'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('a player joins a run beside another, and leaves it out of any seat', async () => {
  const sim = await createSim(world, ['owner'], 'runner')
  const owner = sim.state.players.owner
  const guest = sim.join('guest', 'marksman', 'owner')
  assert.equal(sim.state.players.guest, guest)
  assert.equal(guest.role, 'marksman')
  assert.equal(guest.hp, 100)
  assert.ok(Math.hypot(guest.x - owner.x, guest.z - owner.z) < 5)
  const car = sim.state.vehicles[0]
  car.driver = 'guest'
  guest.vehicle = car.id
  sim.leave('guest')
  assert.equal(sim.state.players.guest, undefined)
  assert.equal(car.driver, '')
  // Coming back after a death: a fresh player in the same place in the list.
  sim.join('guest', 'runner').hp = 0
  assert.equal(sim.join('guest', 'runner').hp, 100)
})

test('a puppet copy moves only the players it is given', async () => {
  const sim = await createSim(world, ['owner', 'guest'], 'runner')
  sim.puppet = true
  const zombies = JSON.stringify(sim.state.zombies.slice(0, 50))
  const { hours, waves } = sim.state
  const guest = { ...sim.state.players.guest }
  const start = { ...sim.state.players.owner }
  for (let i = 0; i < 120; i++) sim.step({ owner: { forward: 1 } })
  const owner = sim.state.players.owner
  assert.ok(Math.hypot(owner.x - start.x, owner.z - start.z) > 3)
  assert.equal(sim.state.players.guest.x, guest.x)
  assert.equal(sim.state.players.guest.z, guest.z)
  assert.equal(JSON.stringify(sim.state.zombies.slice(0, 50)), zombies)
  assert.equal(sim.state.waves, waves)
  assert.ok(sim.state.hours > hours, 'the clock still advances between the owner’s snapshots')
})

test('commands survive their compact form; a held command presses nothing again', () => {
  const c = { forward: 0.5, right: -1, yaw: 1.23456, pitch: -0.2, fire: true, use: true, jump: true, cycle: 1, slot: 2 }
  const back = unpackCommand(packCommand(c))
  assert.deepEqual(back, { ...c, yaw: 1.2346 })
  assert.deepEqual(unpackCommand(packCommand({})), {})
  const again = held(back)
  assert.equal(again.fire, true)
  assert.equal(again.use, undefined)
  assert.equal(again.jump, undefined)
  assert.equal(again.cycle, undefined)
})

test('the infected survive their compact form closely enough to draw', async () => {
  const sim = await createSim(world, ['owner'], 'runner')
  const list: Zombie[] = sim.state.zombies.slice(0, 200)
  Object.assign(list[0], { hp: -5, dead: 3.25, attack: 1.26, climb: 2.2, alert: 30, hit: 0.22, speed: 7.5, yaw: -1 })
  const text = packZombies(list)
  assert.ok(text.length < 200 * 44, 'about 43 characters each')
  const back = unpackZombies(text)
  assert.equal(back.length, list.length)
  for (const [i, r] of back.entries()) {
    const m = list[i]
    assert.equal(r.id, m.id)
    assert.equal(r.kind, m.kind)
    assert.equal(r.hp, Math.round(m.hp))
    assert.ok(Math.abs(r.x - m.x) < 1e-3 && Math.abs(r.y - m.y) < 1e-3 && Math.abs(r.z - m.z) < 1e-3)
    assert.ok(Math.abs(Math.atan2(Math.sin(r.yaw - m.yaw), Math.cos(r.yaw - m.yaw))) < 1e-3)
  }
  const first = back[0]
  assert.ok(Math.abs(first.dead - 3.25) <= 0.05)
  assert.ok(Math.abs(first.attack - 1.26) < 0.01 && Math.abs(first.climb - 2.2) < 0.02 && first.alert === 30)
  assert.ok(Math.abs(first.hit - 0.22) < 0.002 && first.speed === 7.5)
})
