import { strict as assert } from 'node:assert'
import test from 'node:test'
import { every, makeBeast, roll } from '../src/creatures/beast'
import { blank, sample } from '../src/creatures/limbs'
import { on, spireMind, spireMoves, spireTune } from '../src/creatures/spireMind'
import { spireClips, spireGait } from '../src/creatures/spireMoves'
import { createSim, type Command, type Player } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(at: Partial<Player> = {}) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 300, yaw: 0, pitch: 0 }, at)
  const add = (x: number, z: number, more = {}) => Object.assign(sim.spawn({ x, y: 4, z }, '', 'spire'), more)
  return { sim, s, p, add, run: (n: number, c: Command = {}) => { for (let i = 0; i < n; i++) sim.step({ one: c }) } }
}
const doing = (m: { beast?: { move: number } }) => spireMoves[m.beast!.move].name

test('every timed Spire move has a clip of its own length, and the gait never leaves the ground', () => {
  for (const m of spireMoves) {
    if (m.name === 'creep' || m.name === 'run') continue
    const clip = spireClips[m.name as keyof typeof spireClips]
    assert.ok(clip, m.name)
    if (m.time) assert.ok(Math.abs(clip.length - m.time) < 0.02, `${m.name}: ${clip.length} for ${m.time}`)
    const pose = blank()
    for (let t = 0; t <= clip.length; t += 0.05) assert.ok(sample(clip, t, pose).every(Number.isFinite), m.name)
  }
  const pose = blank()
  for (const pace of [0, 0.5, 1])
    for (let i = 0; i < 40; i++) {
      spireGait(i / 40, pace, 0, pose)
      const heights = [0, 1, 2, 3].map((l) => pose[24 + l * 14 + 1])
      assert.ok(Math.min(...heights) > -0.01, 'nothing under the street')
      if (!pace) assert.ok(heights.filter((h) => h < 0.02).length >= 2, 'creeping, it always has hold')
    }
})

test('a Spire far from anyone is already up on a wall, and stays folded there', async () => {
  const { s, p, add, run } = await setup()
  const m = add(-34, 0)
  run(60)
  assert.equal(m.beast!.phase, on.wall)
  assert.ok(m.y > 7 && Math.abs(m.x + 40) < 0.6, `on the face at ${m.x}, ${m.y}`)
  const y = m.y
  run(600)
  assert.ok(Math.abs(m.y - y) < 0.01)
  assert.ok(['roost', 'feel'].includes(doing(m)))
  // It pounces on someone who walks by, but gives them its tell first.
  Object.assign(p, { x: -34, z: 0 })
  let told = 0
  for (let i = 0; i < 60 * 25 && p.hp === 100; i++) {
    run(1)
    if (doing(m) === 'coil') told++
  }
  assert.ok(p.hp < 100, 'it came')
  assert.ok(told >= 50, 'told for ' + told)
  assert.ok(p.hp > 60, 'and one pounce is not death')
  assert.ok(s.zombies.includes(m))
})

test('looked at, it goes still; unwatched, it comes on', async () => {
  const at = { x: -20, z: 0, yaw: -Math.PI / 2, pitch: 0.55 }
  const move = async (look: Partial<Player>) => {
    const { p, add, run } = await setup({ x: 300, z: 300 })
    const m = add(-34, 0)
    run(5)
    Object.assign(p, at, look)
    p.pitch = look.yaw === undefined ? Math.atan2(m.y + 1 - p.y - 1.6, Math.hypot(m.x - p.x, m.z - p.z)) : 0
    if (look.yaw === undefined) p.yaw = Math.atan2(m.x - p.x, p.z - m.z)
    m.alert = 20
    const from = [m.x, m.y, m.z]
    for (let i = 0; i < 90; i++) {
      Object.assign(p, { x: at.x, z: at.z })
      run(1)
    }
    return Math.hypot(m.x - from[0], m.y - from[1], m.z - from[2])
  }
  const seen = await move({}),
    unseen = await move({ yaw: Math.PI / 2 })
  assert.ok(seen < 0.4, 'watched, it moved ' + seen)
  assert.ok(unseen > 1.2, 'unwatched, it moved ' + unseen)
})

test('shoved off a roof you catch the edge: heave and you are up, wait and you fall', async () => {
  for (const heave of [true, false]) {
    const { p, add, run } = await setup({ x: -41, y: 54, z: 0, roof: 'sky' })
    const m = add(-43.5, 0, { y: 54, roof: 'sky', alert: 20 })
    let hung = 0
    for (let i = 0; i < 60 * 40 && !hung; i++) {
      Object.assign(p, { x: -41, y: 54, z: 0, hp: 100 })
      run(1)
      if (p.held?.ledge) hung = i
    }
    assert.ok(hung, 'over the edge')
    assert.equal(p.held!.by, m.id)
    for (let i = 0; i < 60 * 7 && p.held; i++) run(1, heave ? { use: i % 6 === 0 } : {})
    assert.ok(!p.held)
    if (heave) assert.ok(p.roof && Math.abs(p.y - 54) < 1.2 && p.x < -40, 'back on the roof')
    else {
      assert.ok(p.rig || p.y < 53, 'falling')
    }
  }
})

test('a Spire staggers to hard blows, loses its arm, and killed on a wall falls to the street', async () => {
  const { sim, p, add, run } = await setup()
  const m = add(-34, 0)
  run(5)
  assert.equal(m.beast!.phase, on.wall)
  Object.assign(p, { x: -20, z: 0 })
  const high = m.y
  for (let i = 0; i < 8; i++) spireMind.struck!(sim.arena, m, { damage: 40, part: 'left arm', by: p })
  assert.equal(m.beast!.gone & 1, 1)
  assert.equal(m.beast!.phase, on.air, 'knocked off')
  run(150)
  assert.ok(m.y < high - 3)
  const other = add(-34, 4)
  Object.assign(p, { x: 300, z: 300 })
  run(5)
  assert.equal(other.beast!.phase, on.wall)
  other.hp = 0
  const top = other.y
  spireMind.died!(sim.arena, other, { damage: 300, part: 'torso', by: p })
  assert.ok(Math.abs(other.y - 4) < 0.1 && Math.abs(other.beast!.to!.y - top) < 0.1)
})

test('it rides a moving car, and hard driving throws it', async () => {
  const { s, p, add, run } = await setup({ x: 0, z: 200 })
  s.vehicles.push({ id: 'car', name: 'Sedan', x: 0, y: 4, z: 200, yaw: 0, hp: 100, inside: '', roof: '', speed: 0, driver: p.id })
  const car = s.vehicles[0]
  p.vehicle = car.id
  const m = add(0, 199, { alert: 20 })
  m.beast = Object.assign(makeBeast(m.id), { phase: on.ride, aim: car.id })
  m.beast.move = spireMoves.findIndex((x) => x.name === 'ride')
  Object.assign(m.beast.mind, { born: 1, will: 2, rx: 0, rz: 0, ry: 1.4, on: 1, spd: car.speed, ryaw: car.yaw, ridden: 0 })
  const hp = car.hp
  run(90)
  assert.equal(m.beast.phase, on.ride)
  assert.ok(car.hp < hp, 'it beats on the roof')
  let off = 0
  for (let i = 0; i < 240 && !off; i++) {
    car.speed = i % 12 < 6 ? 16 : 4
    run(1)
    if (m.beast.phase !== on.ride) off = i + 1
  }
  assert.ok(off && off < 200, 'thrown after ' + off)
})

test('a Spire fights the same fight twice, and a save in the middle of it changes nothing', async () => {
  const fight = async (save: boolean) => {
    const { sim, add, run } = await setup({ x: -30, z: 4 })
    const { id } = add(-24, 30, { alert: 20 })
    run(400)
    if (save) sim.load(sim.save())
    run(500)
    const m = sim.state.zombies.find((z) => z.id === id)!
    return JSON.stringify([m.x, m.y, m.z, m.beast, sim.state.players.one.hp])
  }
  const a = await fight(false)
  assert.equal(a, await fight(false))
  assert.equal(a, await fight(true))
  assert.ok(spireTune.hp > 0)
})

test('killed while you hang, it gives you back the roof', async () => {
  const { sim, p, add, run } = await setup({ x: -41, y: 54, z: 0, roof: 'sky' })
  const m = add(-43.5, 0, { y: 54, roof: 'sky', alert: 20 })
  for (let i = 0; i < 60 * 40 && !p.held; i++) run(1)
  assert.ok(p.held?.ledge)
  m.hp = 0
  spireMind.died!(sim.arena, m, { damage: 300, part: 'torso', by: p })
  run(3)
  assert.ok(!p.held && p.roof && Math.abs(p.y - 54) < 0.3 && p.x < -40, `${p.x} ${p.y}`)
})

test('something that rolls every tick still gets its turn to look', () => {
  for (const id of ['a', 'b', 'spire-7', 'x12']) {
    const b = makeBeast(id)
    let turns = 0
    for (let tick = 0; tick < 600; tick++) {
      roll(b)
      if (every(b, tick, 6)) turns++
    }
    assert.equal(turns, 100, id)
  }
})

test('off a roof it goes over the edge and round, and comes back up another way', async () => {
  const { s, p, add, run } = await setup()
  Object.assign(p, { x: -50, y: 54, z: 0, roof: 'sky' })
  const m = add(-44, 0, { y: 54, roof: 'sky', alert: 20 })
  run(2)
  Object.assign(m.beast!.mind, { will: 2, blows: 4 })
  let away = 0, up = 0
  for (let i = 0; i < 60 * 40 && !up; i++) {
    p.hp = 100
    run(1)
    if (!away && m.beast!.phase === on.wall && m.y < p.y - 5) away = i
    if (away && doing(m) === 'peer') up = i
  }
  assert.ok(away && away < 60 * 6, `over the edge at ${away}`)
  assert.ok(up > away + 120, `back at the parapet at ${up}`)
  assert.ok(s.zombies.includes(m))
})
