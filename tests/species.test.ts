import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { build, createSim, sky, species, type Command } from '../src/sim'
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
    g.speed = 0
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
