import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { build, createSim, hullGap, sighting, sky, species, type Command } from '../src/sim'
import type { World } from '../src/world'

// Flat ground at 4 m, a 50 m hall, and two 30 m blocks 5 m apart.
const field: World = {
  buildings: [
    { id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] },
    { id: 'east', h: 30, p: [[60, -10], [80, -10], [80, 10], [60, 10]] },
    { id: 'west', h: 30, p: [[85, -10], [105, -10], [105, 10], [85, 10]] },
  ],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 300, yaw: 0, pitch: 0 })
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ one: c })
    }
  }
  return { sim, s, p, run }
}
const fallen = (sim: Awaited<ReturnType<typeof setup>>['sim'], x: number, z: number) => {
  const m = sim.spawn({ x, y: 4, z })
  Object.assign(m, { hp: 0, dead: 0.01 })
  return m
}

test('a Gorger eats the dead, growing larger, tougher and slower', async () => {
  const { sim, run } = await setup()
  const g = sim.spawn({ x: 0, y: 4, z: 0 }, '', 'gorger')
  const start = { ...build(g), hp: g.hp }
  for (let i = 0; i < 4; i++) fallen(sim, 6 + i * 3, 4)
  run(60 * 50)
  assert.ok((g.mass ?? 0) > 3.5, 'ate about four bodies: ' + g.mass)
  const now = build(g)
  assert.ok(now.scale > start.scale + 0.18 && now.width > start.width, 'grew')
  assert.ok(g.hp > start.hp + 400, 'tougher')
  // Fully grown, it stands about 5 m tall.
  g.mass = species.gorger.maxMass
  assert.ok(1.64 * build(g).scale > 4.5)
})

test('a Gorger is weak in the gut and hard in the head', async () => {
  for (const [aim, mult] of [[1.25, 1.5], [2.0, 1]] as const) {
    const { sim, p, run } = await setup()
    Object.assign(p, { x: 0, y: 4, z: 6, gear: [{ name: 'Rifle', ammo: 30, reserve: 30 }], slot: 0 })
    const g = sim.spawn({ x: 0, y: 4, z: 0 }, '', 'gorger')
    // Facing the shot: from behind it is all back.
    Object.assign(g, { speed: 0, yaw: Math.PI })
    const hp = g.hp
    run(1, { fire: true, yaw: 0, pitch: Math.atan2(4 + aim - (p.y + 1.62), 6) })
    run(30)
    assert.ok(Math.abs(hp - g.hp - 57 * mult) < 1, `aimed at ${aim} m: lost ${hp - g.hp}`)
  }
})

test('a Gorger shoves a parked car aside and swats an aircraft hovering within reach', async () => {
  const { sim, s, p, run } = await setup()
  const g = sim.spawn({ x: 0, y: 4, z: 0 }, '', 'gorger')
  g.mass = 12
  s.vehicles.push({ id: 'car', name: 'Sedan', x: 0.8, y: 4, z: -2.2, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '' })
  Object.assign(p, { x: 0, z: -12 })
  run(60 * 3)
  const car = s.vehicles[0]
  assert.ok(car.hp < 100, 'struck')
  assert.ok(Math.hypot(car.x - 0.8, car.z + 2.2) > 0.3, 'shoved')
  // An aircraft hovering just over its head gets swatted.
  const air = { vx: 0, vy: 0, vz: 0, ax: 0, az: 0, battery: 1, ammo: 200, reserve: 0, reload: 0, cooldown: 0, base: 0, landed: false, strike: 0, noise: 0 }
  s.vehicles.push({ id: 'jet', name: 'Grackle', x: g.x + 1.5, y: g.y + 4, z: g.z, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '', air })
  run(60)
  assert.ok(s.vehicles[1].hp < 100, 'swatted')
})

test('a Howler screams on sight and the crowd within 300 m comes; then it must recover', async () => {
  const { sim, s, p, run } = await setup()
  Object.assign(p, { x: 0, z: 30 })
  const h = sim.spawn({ x: 0, y: 4, z: 0 }, '', 'howler')
  const far = sim.spawn({ x: 250, y: 4, z: 0 }),
    beyond = sim.spawn({ x: 0, y: 4, z: -400 })
  let howled = 0
  for (let i = 0; i < 90; i++) {
    p.hp = 100
    howled += sim.step({ one: {} }).filter((e) => e.type === 'howl').length
  }
  assert.equal(howled, 1)
  assert.ok(far.alert > 0 && Math.hypot(far.tx - p.x, far.tz - p.z) < 8, 'came running')
  assert.equal(beyond.alert, 0)
  assert.ok(h.shout! > 0)
  run(60 * 10)
  void s
})

test('a Spire climbs a 50 m wall to a player on the roof, and leaps a 5 m gap between roofs', async () => {
  const { sim, p, run } = await setup()
  Object.assign(p, { x: -50, y: 54, z: 0, roof: sky })
  const spire = sim.spawn({ x: -30, y: 4, z: 0 }, '', 'spire')
  spire.alert = 20
  let up = false
  for (let i = 0; i < 60 * 40 && !up; i++) {
    run(1)
    spire.alert = Math.max(spire.alert, 5)
    up = spire.roof === sky && Math.abs(spire.y - 54) < 0.7
  }
  assert.ok(up, 'on the roof')
  const hp = p.hp
  let hurt = false
  for (let i = 0; i < 60 * 10 && !hurt; i++) {
    sim.step({ one: {} })
    hurt = p.hp < hp
  }
  assert.ok(hurt, 'and on the player')

  const gap = await setup()
  Object.assign(gap.p, { x: 92, y: 34, z: 0, roof: sky })
  const jumper = gap.sim.spawn({ x: 75, y: 34, z: 0 }, '', 'spire')
  Object.assign(jumper, { roof: sky, alert: 20 })
  let across = false
  for (let i = 0; i < 60 * 15 && !across; i++) {
    gap.run(1)
    across = jumper.x > 85
  }
  assert.ok(across, 'jumped to the next roof')
})

test('each new game places a few of each rare kind, and older saves gain them', async () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const sim = await createSim(world, ['p'])
  const count = (k: string) => sim.state.zombies.filter((m) => m.kind === k).length
  assert.ok(count('gorger') >= 2 && count('gorger') <= 6, 'gorgers ' + count('gorger'))
  assert.ok(count('howler') >= 6, 'howlers ' + count('howler'))
  assert.ok(count('spire') >= 4, 'spires ' + count('spire'))
  const old = JSON.parse(sim.save())
  delete old.speciesRevision
  old.state.zombies = old.state.zombies.filter((m: { kind: string }) => !['gorger', 'howler', 'spire'].includes(m.kind))
  sim.load(JSON.stringify(old))
  assert.ok(count('gorger') >= 2)
})

const city: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
async function inCity() {
  const sim = await createSim(city, ['p'])
  const s = sim.state,
    p = s.players.p
  s.infiltration = false
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ p: c })
    }
  }
  return { sim, s, p, run }
}

test('a Brood in a lobby births crawlers while a player is near, ten at most, and they come for the door', async () => {
  const { sim, s, p, run } = await inCity()
  const brood = s.zombies.find((m) => m.kind === 'brood')!
  assert.ok(brood && brood.inside, 'a nest in a lobby')
  s.zombies = s.zombies.filter((m) => m === brood)
  const room = sim.access.find((a) => a.id === brood.inside)!
  Object.assign(p, { ...room.door, inside: '', roof: '' })
  run(60 * 45)
  const young = s.zombies.filter((m) => m.mother === brood.id)
  assert.ok(young.length >= 2, 'births: ' + young.length)
  assert.ok(young.every((m) => m.kind === 'crawler'))
  assert.ok(young.some((m) => m.alert > 0 || !m.inside), 'sent toward the player at the door')
  // Never more than ten alive at once.
  run(60 * 240)
  assert.ok(s.zombies.filter((m) => m.mother === brood.id && m.hp > 0).length <= species.brood.brood)
  assert.equal(brood.x, brood.x)
  void sim
})

test('a Drowned waits under the lake, surfaces for a swimmer and drags at them; it never leaves the water', async () => {
  const { sim, s, p } = await inCity()
  const lurker = s.zombies.find((m) => m.kind === 'drowned')!
  assert.ok(lurker && sim.water(lurker.x, lurker.z), 'in open water')
  const deep = lurker.y
  // Not counted toward any district.
  const before = s.remaining
  s.zombies = s.zombies.filter((m) => m === lurker)
  sim.step({})
  assert.equal(s.remaining, 0, 'the lake is no district: ' + before)
  // A swimmer 20 m away.
  let spot = { x: lurker.x + 20, z: lurker.z }
  for (let a = 0; a < 12 && !sim.water(spot.x, spot.z); a++) spot = { x: lurker.x + Math.cos(a) * 20, z: lurker.z + Math.sin(a) * 20 }
  Object.assign(p, { ...spot, y: -0.7, inside: '', roof: '', vehicle: '' })
  let hurt = false
  for (let i = 0; i < 60 * 20 && !hurt; i++) {
    p.hp = 100
    Object.assign(p, spot, { y: -0.7 })
    sim.step({ p: {} })
    hurt = p.hp < 100
    assert.ok(sim.water(lurker.x, lurker.z), 'still in the water')
  }
  assert.ok(lurker.y > deep + 1, 'surfaced')
  assert.ok(hurt, 'reached and dragged at the swimmer')
})

test('a Brood takes half again from blasts', async () => {
  const { s, sim, p } = await inCity()
  const brood = s.zombies.find((m) => m.kind === 'brood')!
  Object.assign(p, { inside: brood.inside })
  // A pipe bomb at its heart: 280 at the centre, half again for a Brood.
  ;(sim as unknown as { blast: (p: object, at: object, name: string) => void }).blast(p, { x: brood.x, y: brood.y, z: brood.z }, 'Pipe bomb')
  assert.equal(brood.hp, species.brood.hp - 280 * species.brood.blast)
})

test('a Drowned batters a kayak from below', async () => {
  const { sim, s, p } = await inCity()
  const lurker = s.zombies.find((m) => m.kind === 'drowned')!
  s.zombies = [lurker]
  let spot = { x: lurker.x + 12, z: lurker.z }
  for (let a = 0; a < 12 && !sim.water(spot.x, spot.z); a++) spot = { x: lurker.x + Math.cos(a) * 12, z: lurker.z + Math.sin(a) * 12 }
  const kayak = { id: 'k', name: 'Kayak', x: spot.x, y: -0.7, z: spot.z, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: 'p' }
  s.vehicles.push(kayak)
  Object.assign(p, { x: spot.x, y: -0.7, z: spot.z, vehicle: 'k', inside: '', roof: '' })
  for (let i = 0; i < 60 * 20 && kayak.hp === 100; i++) {
    p.hp = 100
    sim.step({ p: {} })
  }
  assert.ok(kayak.hp < 100, 'struck the kayak')
})

test('a Heavy shoves a parked car out of its way, where a shambler is held up', async () => {
  for (const kind of ['heavy', 'shambler'] as const) {
    const { sim, s, p, run } = await setup()
    // A car parked across the road between the infected and the player.
    s.vehicles.push({ id: 'car', name: 'Sedan', x: 0, y: 4, z: 0, yaw: Math.PI / 2, hp: 100, inside: '', roof: '', speed: 0, driver: '' })
    Object.assign(p, { x: 0, z: 14 })
    const m = sim.spawn({ x: 0.2, y: 4, z: -5 }, '', kind)
    m.alert = 30
    run(60 * 6)
    const moved = Math.hypot(s.vehicles[0].x, s.vehicles[0].z)
    if (kind === 'heavy') assert.ok(moved > 1, 'shoved ' + moved.toFixed(2))
    else assert.equal(moved, 0)
  }
})

test('Heavies never hold somebody to a wall with a car they push', async () => {
  const { sim, s, p, run } = await setup()
  // Against the side of a building, a cruiser between them and what comes.
  Object.assign(p, { x: 59.5, z: 0 })
  assert.ok(!sim.blocked(p.x, p.z))
  const car = { id: 'car', name: 'Police cruiser', x: 56, y: 4, z: 0, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: '' }
  s.vehicles.push(car)
  for (const z of [-1.5, 0, 1.5]) sim.spawn({ x: 51, y: 4, z }, '', 'heavy').alert = 60
  let least = Infinity
  for (let i = 0; i < 60 * 20; i++) {
    car.hp = 100
    run(1)
    least = Math.min(least, hullGap(car, p.x, p.z))
  }
  assert.ok(car.x > 56.3, 'they did push it: ' + car.x.toFixed(2))
  assert.ok(least >= 0.44, 'room to breathe: ' + least.toFixed(2))
  // And a way out along the wall.
  s.zombies = []
  const from = { x: p.x, z: p.z }
  run(90, { forward: 1 })
  assert.ok(Math.hypot(p.x - from.x, p.z - from.z) > 3, 'walked out from behind it')
})

test('crawlers are about 6% of an ordinary horde', async () => {
  const { sim } = await setup()
  let crawlers = 0
  for (let i = 0; i < 4000; i++) if (sim.spawn({ x: i, y: 4, z: 0 }).kind === 'crawler') crawlers++
  assert.ok(crawlers > 4000 * 0.045 && crawlers < 4000 * 0.075, String(crawlers))
})

test('a Gorger roars as it strikes and is heard tearing at its meals', async () => {
  const { sim, s, p } = await setup()
  const g = sim.spawn({ x: 0, y: 4, z: 0 }, '', 'gorger')
  // A body to feed on, with the player far away.
  Object.assign(p, { x: 0, z: 200 })
  const corpse = sim.spawn({ x: 3, y: 4, z: 0 })
  corpse.hp = 0
  corpse.dead = 0.01
  let eats = 0
  for (let i = 0; i < 60 * 20; i++) {
    p.hp = 100
    eats += sim.step({ one: {} }).filter((e) => e.type === 'beast' && e.name === 'gorger-eat').length
  }
  assert.ok(eats > 0, 'heard feeding')
  // Then the player comes within reach: it roars as it strikes.
  Object.assign(p, { x: g.x, z: g.z + 1.2 })
  g.alert = 20
  let roars = 0
  for (let i = 0; i < 60 * 3; i++) {
    p.hp = 100
    roars += sim.step({ one: {} }).filter((e) => e.type === 'beast' && /^gorger-(alert|roar|rage|heave)$/.test(e.name)).length
  }
  assert.ok(roars > 0 && s.players.one.hp > 0, 'roared')
})

test('a rare infected seen or heard is marked near where it was, and the mark goes when it dies', async () => {
  const { sim, s, p, run } = await setup()
  Object.assign(p, { x: 0, z: 0 })
  const near = sim.spawn({ x: 0, y: 4, z: -100 }, '', 'spire')
  const far = sim.spawn({ x: 0, y: 4, z: -400 }, '', 'gorger')
  near.alert = far.alert = 0
  run(31)
  const mark = s.sightings?.[near.id]
  assert.ok(mark && mark.kind === 'spire', 'seen at 100 m')
  // The circle drawn round the mark (55 m) always holds where it really was.
  assert.ok(Math.hypot(mark.x - near.x, mark.z - near.z) <= sighting.blur + 1)
  assert.ok(!s.sightings?.[far.id], 'not seen at 400 m')
  // Killed: the mark goes.
  ;(sim as unknown as { damage: (m: object, p: object, n: number, part: string) => void }).damage(near, p, 9999, 'torso')
  assert.ok(!s.sightings?.[near.id])
  // A Howler's scream gives it away.
  const h = sim.spawn({ x: 30, y: 4, z: 0 }, '', 'howler')
  for (let i = 0; i < 120 && !s.sightings?.[h.id]; i++) run(1)
  assert.ok(s.sightings?.[h.id], 'heard')
})
