// What each class can do, alone and with friends, and that it stays theirs
// however a run is joined, left or handed over.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, helpUp, patchUp, rescue, trades, weapons, type Command, type Role, type Simulation, type Vehicle } from '../src/sim'
import gear from '../src/data/gear.json'
import { isMessage, plain, sizes, type Json } from '../src/friends/protocol'
import { beside, calm, party, Room, run, spot, world } from './room'

const roles = Object.keys(gear.roles) as Role[]
const added: Role[] = ['medic', 'mechanic', 'demolitionist']
/** Someone of a class, alone in the street with nobody about. */
async function alone(role: Role) {
  const sim = await createSim(world, ['a'], role),
    a = sim.state.players.a
  calm(sim)
  Object.assign(a, { ...spot(sim), inside: '', roof: '' })
  run(sim, 0.1)
  return { sim, s: sim.state, a }
}
/** A car of theirs, parked an arm's length away. */
const parked = (sim: Simulation, id: string, hp: number, name = 'Sedan') => {
  const v = sim.state.vehicles.find((c) => c.name === name && !c.driver)!,
    p = sim.state.players[id]
  sim.state.vehicles = [v]
  Object.assign(v, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, hp, speed: 0 })
  Object.assign(p, { x: p.x + 1.8 })
  return v
}

test('every class starts with a kit of its own that exists', async () => {
  assert.deepEqual(roles, ['runner', 'marksman', 'clearer', ...added])
  assert.deepEqual(gear.roles.runner, ['Pistol', 'Baseball bat', 'Fireworks'])
  assert.deepEqual(gear.roles.marksman, ['Scoped rifle', 'Rifle', 'Crowbar'])
  assert.deepEqual(gear.roles.clearer, ['Shotgun', 'Pistol', 'Machete'])
  assert.equal(new Set(Object.values(gear.roles).map(String)).size, roles.length)
  for (const role of roles) {
    const { a } = await alone(role)
    assert.equal(a.role, role)
    assert.deepEqual(a.gear.map((g) => g.name), gear.roles[role])
    assert.ok(a.gear.every((g) => weapons[g.name] && g.ammo > 0) && !('perk' in a && a.perk))
  }
})

test('a class from another version of the game counts as a runner', async () => {
  const { sim, a } = await alone('medic')
  for (const role of ['wizard', 'constructor', undefined] as unknown as Role[]) {
    const b = sim.join('b', role, 'a')
    assert.ok(b.role === 'runner' && b.gear.length === 3)
    sim.restore('b', { who: 'b', id: 'b', role, hp: 50, gear: a.gear, slot: 0, kills: 1, perk: undefined, carry: undefined })
    assert.ok(sim.state.players.b.role === 'runner' && sim.state.players.b.hp === 50)
  }
})

// ---- Medic ---------------------------------------------------------------------

test('a medic’s own wounds close sooner and faster than anyone else’s', async () => {
  const after = async (role: Role, seconds: number) => {
    const { sim, a } = await alone(role)
    Object.assign(a, { hp: 20, hurt: 4 })
    run(sim, seconds)
    return a.hp
  }
  assert.equal(await after('medic', 1.9), 20)
  assert.ok((await after('medic', 3.5)) > 30)
  assert.equal(await after('runner', 3.5), 20)
  const [medic, runner] = [await after('medic', 8), await after('runner', 8)]
  assert.ok(medic >= 78 && medic <= 82 && runner >= 38 && runner <= 42, medic + ' and ' + runner)
})

test('a medic gets someone up in half the time and in better shape', async () => {
  const up = async (role: Role) => {
    const { sim, a, b } = await party('a', 'b')
    a.role = role
    b.hp = 0
    run(sim, 0.1)
    assert.equal(sim.prompt('a'), helpUp)
    let ticks = 0
    while (b.hp <= 0 && ticks++ < 600) sim.step({ a: { hold: true } })
    return [ticks / 60, b.hp]
  }
  const [quick, well] = await up('medic'),
    [slow, poorly] = await up('clearer')
  assert.ok(Math.abs(quick - rescue.hold / 2) < 0.1 && well === trades.medic.hp, quick + ' s')
  assert.ok(Math.abs(slow - rescue.hold) < 0.1 && poorly === rescue.hp, slow + ' s')
})

test('a medic patches up a friend by holding Use, and stops when they are well', async () => {
  const { sim, a, b, c } = await party('a', 'b', 'c')
  c.x += 60
  a.role = 'medic'
  Object.assign(b, { hp: 30, hurt: 4 })
  assert.ok(sim.prompt('a') === patchUp && sim.actionable('a'))
  assert.notEqual(sim.prompt('c'), patchUp)
  run(sim, 1)
  assert.ok(b.hp === 30, 'not without holding')
  b.hurt = 4
  run(sim, 2, { a: { hold: true, aim: true } })
  assert.ok(a.helping === 'b' && !a.aim && b.hp >= 53 && b.hp <= 55, String(b.hp))
  run(sim, 6, { a: { hold: true } })
  assert.equal(b.hp + 0, 100)
  assert.ok(!a.helping && sim.prompt('a') !== patchUp)
  // Not while shooting, not from afar, and nobody else can.
  const tries = (what: string, command: Command) => {
    Object.assign(b, { hp: 30, hurt: 4 })
    run(sim, 1, { a: command })
    assert.ok(b.hp === 30 && !a.helping, what)
  }
  tries('shooting', { hold: true, fire: true })
  a.role = 'runner'
  tries('a runner', { hold: true })
  a.role = 'medic'
  a.x = b.x + rescue.reach + 0.5
  tries('too far', { hold: true })
})

test('someone down comes before someone hurt', async () => {
  const { sim, a, b, c } = await party('a', 'b', 'c')
  a.role = 'medic'
  beside(b, a)
  beside(c, a)
  Object.assign(b, { hp: 40, hurt: 4 })
  c.hp = 0
  run(sim, 0.5, { a: { hold: true, yaw: Math.PI / 2 } })
  assert.ok(a.helping === 'c' && c.help! > 0.5)
})

// ---- Mechanic ------------------------------------------------------------------

test('a mechanic mends the vehicle they stand beside, and nobody else does', async () => {
  for (const role of ['mechanic', 'runner'] as Role[]) {
    const { sim, a } = await alone(role)
    const v = parked(sim, 'a', 40)
    run(sim, 0.1)
    assert.match(sim.prompt('a'), role === 'mechanic' ? /^Drive Sedan . repairing 4\d%$/ : /^Drive Sedan$/)
    assert.ok(sim.actionable('a'))
    run(sim, 4)
    if (role === 'runner') assert.equal(v.hp, 40)
    else {
      assert.ok(v.hp >= 59 && v.hp <= 62, String(v.hp))
      // Not from across the street, and not with an infected at them.
      const { hp } = v
      a.hurt = 4
      run(sim, 0.4)
      assert.equal(v.hp, hp)
      a.x += 12
      run(sim, 4)
      assert.equal(v.hp, hp)
    }
  }
})

test('a mechanic raises a wreck, which then drives', async () => {
  const { sim, a } = await alone('mechanic')
  const v = parked(sim, 'a', 0)
  run(sim, trades.mechanic.wreck / 2)
  assert.match(sim.prompt('a'), /repairing the wreck [45]\d%$/)
  assert.ok(!sim.actionable('a') && v.hp === 0)
  run(sim, trades.mechanic.wreck / 2 + 0.2)
  assert.ok(v.hp >= trades.mechanic.hull && !('mend' in v))
  sim.step({ a: { use: true } })
  assert.equal(a.vehicle, v.id)
})

test('what a mechanic rides in takes less damage', async () => {
  const hit = (sim: Simulation, v: Vehicle) => {
    v.hp = 100
    ;(sim as unknown as { wreck(v: Vehicle, p: unknown, n: number): void }).wreck(v, sim.state.players.a, 40)
    return 100 - v.hp
  }
  const { sim, a, b } = await party('a', 'b')
  const v = parked(sim, 'a', 100)
  v.driver = 'a'
  a.vehicle = v.id
  assert.equal(hit(sim, v), 40)
  a.role = 'mechanic'
  assert.equal(hit(sim, v), 40 * trades.mechanic.damage)
  a.role = 'runner'
  Object.assign(b, { role: 'mechanic', seat: v.id })
  v.riders = ['b']
  assert.equal(hit(sim, v), 40 * trades.mechanic.damage)
})

// ---- Demolitionist -------------------------------------------------------------

test('a demolitionist’s blasts reach farther', async () => {
  const reach = async (role: Role) => {
    const { sim, s, a } = await alone(role)
    const far = weapons['Pipe bomb'].radius! + 1
    const m = sim.spawn({ x: a.x + far, y: a.y, z: a.z }, '', 'shambler')
    Object.assign(m, { x: a.x + far, y: a.y, z: a.z, hp: 5000 })
    s.zombies = [m]
    ;(sim as unknown as { blast(p: unknown, at: unknown, name: string): void }).blast(a, { x: a.x, y: a.y, z: a.z }, 'Pipe bomb')
    return 5000 - m.hp
  }
  assert.equal(await reach('runner'), 0)
  assert.ok((await reach('demolitionist')) > 10)
})

test('a demolitionist starts with six pipe bombs and is never out for long', async () => {
  const { sim, a } = await alone('demolitionist')
  const most = trades.demolitionist.carry,
    bombs = () => a.gear.find((g) => g.name === 'Pipe bomb')?.ammo ?? 0
  assert.equal(bombs(), most)
  run(sim, trades.demolitionist.every + 0.1)
  assert.equal(bombs(), most)
  a.gear = a.gear.filter((g) => g.name !== 'Pipe bomb')
  a.slot = 0
  run(sim, trades.demolitionist.every)
  assert.equal(bombs(), 1)
  assert.equal(a.slot, 0)
  run(sim, trades.demolitionist.every)
  assert.equal(bombs(), 2)
})

test('sprinting: a runner leads, a demolitionist trails, the rest keep up', async () => {
  const pace = async (role: Role) => {
    const { sim, a } = await alone(role)
    let top = 0
    for (let i = 0; i < 90; i++) {
      sim.step({ a: { forward: 1, sprint: true } })
      top = Math.max(top, a.speed)
    }
    return top
  }
  const [runner, medic, mechanic, demolitionist] = [await pace('runner'), await pace('medic'), await pace('mechanic'), await pace('demolitionist')]
  assert.ok(runner > medic && Math.max(medic, mechanic) > demolitionist, [runner, medic, mechanic, demolitionist].join(' '))
})

// ---- Between pages -------------------------------------------------------------

for (const role of added)
  test('a friend stays a ' + role + ' on joining, on coming back and when the run changes hands', async () => {
    const room = new Room()
    await room.enter('p1', 'Red Grackle')
    calm(room.at('p1').sim)
    await room.enter('p2', 'Blue Heron', undefined, role)
    const kit = gear.roles[role]
    const is = (id: string, where: string) => {
      const p = room.at(where).s.players[id]
      assert.ok(p?.role === role, `${id} on the page of ${where}: ${p?.role}`)
      assert.deepEqual(p.gear.map((g) => g.name), kit)
    }
    is('p2', 'p1')
    is('p2', 'p2')
    room.at('p1').s.players.p2.kills = 9
    await room.go(20)
    // The line drops, and they come back having picked something else since.
    await room.quit('p2')
    await room.enter('p2', 'Blue Heron', undefined, 'runner')
    is('p2', 'p1')
    is('p2', 'p2')
    assert.equal(room.at('p2').p.kills, 9)
    // The owner goes: the run is theirs to keep now.
    await room.quit('p1')
    await room.go(60)
    assert.equal(room.owner, 'p2')
    is('p2', 'p2')
    assert.ok(room.snaps.every((text) => plain(text) && text.length <= sizes.snap && isMessage('snap', JSON.parse(text) as Json)))
  })

test('a friend’s medic heals through the owner, and still does once they keep the run', async () => {
  const room = new Room()
  await room.enter('p1', 'Red Grackle')
  calm(room.at('p1').sim)
  await room.enter('p2', 'Blue Heron', undefined, 'medic')
  await room.enter('p3', 'Green Heron')
  const hurt = async (id: string) => {
    const { s } = room.at(room.owner)
    beside(s.players.p2, s.players[id])
    for (const other of Object.values(s.players)) if (other.id !== id && other.id !== 'p2') other.x = s.players[id].x + 40
    Object.assign(s.players[id], { hp: 20, hurt: 4 })
    await room.go(30)
    assert.equal(room.at('p2').sim.prompt('p2'), patchUp)
    const { hp } = s.players[id]
    await room.go(60, { p2: { hold: true } })
    assert.ok(s.players[id].hp > hp + 8, `${hp} to ${s.players[id].hp}`)
    await room.go(20)
    assert.ok(room.at(id).p.hp > hp + 8, 'their own page shows it')
  }
  await hurt('p1')
  await room.quit('p1')
  await room.go(60)
  assert.equal(room.owner, 'p2')
  await hurt('p3')
})

test('a friend’s mechanic mends a car for everyone', async () => {
  const room = new Room()
  await room.enter('p1', 'Red Grackle')
  calm(room.at('p1').sim)
  await room.enter('p2', 'Blue Heron', undefined, 'mechanic')
  const { s, sim } = room.at('p1')
  const v = parked(sim, 'p2', 0)
  await room.go(60 * (trades.mechanic.wreck + 2))
  assert.ok(v.hp > trades.mechanic.hull)
  await room.go(20)
  assert.ok(Math.abs(room.at('p2').s.vehicles.find((c) => c.id === v.id)!.hp - v.hp) < 5)
  assert.equal(s.players.p2.role, 'mechanic')
})
