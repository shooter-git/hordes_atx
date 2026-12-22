import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { begin, makeBeast, roll } from '../src/creatures/beast'
import { broodMoves, nest, sacAt, stageAt } from '../src/creatures/broodMind'
import { broodling, broodlingMoves } from '../src/creatures/broodlingMind'
import { lobbyGrowth } from '../src/creatures/lair'
import { createSim, lobbyY, type Command, type Zombie } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -12], [-40, -12], [-40, 12], [-60, 12]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(distance = 5) {
  const sim = await createSim(field, ['one'])
  const s = sim.state,
    p = s.players.one,
    room = sim.access.find((a) => a.id === 'hall')!
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const z = room.z - room.d * 0.32
  const m = sim.spawn({ x: room.x, y: lobbyY(room, z), z }, room.id, 'brood')
  m.yaw = Math.PI
  m.beast = makeBeast(m.id)
  Object.assign(p, { x: room.x, z: z + distance, y: lobbyY(room, z + distance), inside: room.id, roof: '', yaw: 0, pitch: 0, hp: 100 })
  const run = (n: number, c: Command = {}, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      sim.step({ one: c })
      each?.()
    }
  }
  // Starts one move at the player, as if it had just been chosen.
  const start = (move: string) => begin(m.beast!, broodMoves, move, 'one', { x: p.x, y: p.y, z: p.z })
  return { sim, s, p, room, m, run, start }
}
const named = (m: Zombie) => broodMoves[m.beast!.move].name

test('a Brood notices, then fights with its limbs, and never kills from full health in one blow', async () => {
  const { p, m, run } = await setup(5)
  const seen = new Set<string>()
  let worst = 0,
    was = p.hp
  run(60 * 30, {}, () => {
    seen.add(named(m))
    worst = Math.max(worst, was - p.hp)
    p.hp = was = 100
  })
  assert.ok(seen.has('notice'))
  assert.ok(seen.has('slam') || seen.has('sweep'))
  assert.ok(worst > 0 && worst <= 34, 'the worst moment: ' + worst)
})

test('a slam lands where you stood when it locked, and a step aside is enough', async () => {
  for (const [aside, hit] of [[0, true], [1.2, false]] as const) {
    const { p, run, start } = await setup(5)
    start('slam')
    run(Math.ceil(nest.slam.lock * 60) + 3)
    p.x += aside
    run(30)
    assert.equal(p.hp < 100, hit, aside + ' m aside')
  }
})

test('a sweep is jumped', async () => {
  for (const jumps of [false, true]) {
    const { p, m, run, start } = await setup(4.5)
    start('sweep')
    run(1)
    const floor = p.y
    for (let i = 0; i < 100 && named(m) === 'sweep'; i++) run(1, { jump: jumps && m.beast!.t > 1.02 && m.beast!.t < 1.1 })
    assert.equal(p.hp < 100, !jumps, 'jumped: ' + jumps + ' from ' + floor)
  }
})

test('a snatch pulls, and enough damage or distance breaks it', async () => {
  const { sim, p, m, run, start } = await setup(10)
  start('snatch')
  run(84)
  assert.equal(named(m), 'haul')
  const from = Math.hypot(p.x - m.x, p.z - m.z)
  run(40)
  assert.ok(Math.hypot(p.x - m.x, p.z - m.z) < from - 0.8, 'dragged')
  m.beast!.mind.hurt = nest.haul.breaks + 1
  run(2)
  assert.notEqual(named(m), 'haul')
  assert.ok(sim.state.players.one.hp > 80)
})

test('a sac shot early burns the Brood and its young, and only the ones beneath it', async () => {
  const { sim, p, room, m, run } = await setup(6)
  const wall = Array.from({ length: nest.sacs }, (_, i) => sacAt(i, room, m.id, lobbyY)).findIndex((a) => a.on === 'wall')
  const q = sacAt(wall, room, m.id, lobbyY)
  const near = sim.spawn({ x: q.x, y: lobbyY(room, q.z), z: q.z + 0.4 }, room.id, 'crawler')
  near.mother = m.id
  near.hp = 40
  // Aimed from across the hall.
  Object.assign(p, { x: q.x - Math.sign(q.x - room.x) * 5, z: q.z, y: lobbyY(room, q.z), gear: [{ name: 'Rifle', ammo: 30, reserve: 30 }], slot: 0 })
  const dx = q.x - p.x,
    hp = m.hp
  run(8, { fire: true, yaw: Math.atan2(dx, 0), pitch: Math.atan2(q.y - p.y - 1.62, Math.abs(dx)) })
  assert.ok(m.beast!.gone & (1 << wall), 'burst')
  assert.equal(m.hp, hp - nest.sac.hurts)
  assert.ok(near.hp <= 0)
  assert.equal(p.hp, 100)
})

test('its stages come with its wounds, and its core opens for the last', async () => {
  assert.deepEqual([1, 0.6, 0.2].map(stageAt), [0, 1, 2])
  const { m, run } = await setup(6)
  m.hp = 500
  run(2)
  assert.equal(m.beast!.phase, 1)
  assert.equal(named(m), 'open')
  m.hp = 200
  run(2)
  assert.equal(m.beast!.phase, 2)
})

test('nobody walks through it, and both ways out stay open', async () => {
  const { p, room, m, run } = await setup(4)
  run(60 * 4, { forward: 1, yaw: 0 }, () => (p.hp = 100))
  assert.ok(Math.hypot(p.x - m.x, p.z - m.z) > nest.body - 0.05, 'stopped at the mass')
  assert.ok(room.w / 2 - 0.4 - nest.body > 0.7, 'room to pass beside it')
})

test('its crawlers unfold before they move, may drop on you, and die when it does', async () => {
  const { sim, p, m, run } = await setup(7)
  m.birth = 0.01
  let child: Zombie | undefined
  run(60 * 8, {}, () => {
    p.hp = 100
    child ??= sim.state.zombies.find((c) => c.mother === m.id)
  })
  assert.ok(child, 'born')
  const c = sim.spawn({ x: m.x, y: m.y, z: m.z + 3 }, m.inside, 'crawler')
  c.mother = m.id
  c.beast = makeBeast(c.id)
  begin(c.beast, broodlingMoves, 'unfold')
  const at = { x: c.x, z: c.z }
  run(60, {}, () => (p.hp = 100))
  assert.ok(Math.hypot(c.x - at.x, c.z - at.z) < 0.6, 'still unfolding')
  m.hp = 1
  // Shot in the crown.
  Object.assign(p, { gear: [{ name: 'Rifle', ammo: 30, reserve: 30 }], slot: 0 })
  run(20, { fire: true, yaw: 0, pitch: Math.atan2(m.y + 1.6 - p.y - 1.62, 7) }, () => (p.hp = 100))
  assert.ok(m.hp <= 0, 'killed')
  assert.ok(named(m).startsWith('die'))
  run(60 * 5, {}, () => (p.hp = 100))
  assert.equal(sim.state.zombies.filter((k) => k.mother === m.id && k.hp > 0 && k.inside === m.inside).length, 0)
  // And the husk stays in its room.
  run(60 * 30, {}, () => (p.hp = 100))
  assert.ok(sim.state.zombies.includes(m))
})

test('a drop from the web is told and hurts no more than a blow', async () => {
  const { sim, p, m, room, run } = await setup(9)
  m.beast!.mind.cool = 1e6
  const c = sim.spawn({ x: p.x, y: room.y + nest.ceiling - broodling.hang, z: p.z }, room.id, 'crawler')
  c.mother = m.id
  c.beast = makeBeast(c.id)
  begin(c.beast, broodlingMoves, 'hang')
  run(20)
  assert.equal(broodlingMoves[c.beast.move].name, 'shake')
  assert.equal(p.hp, 100)
  run(50)
  p.hp = 100
  run(30)
  assert.ok(p.hp >= 100 - broodling.hit - 9)
  assert.ok(c.y < room.y + 3, 'down')
})

test('an old save’s Brood takes up its new life where it stood', async () => {
  const { sim, m, run } = await setup(6)
  delete m.beast
  m.hp = 640
  const old = JSON.stringify({ version: 1, state: sim.state })
  sim.load(old)
  const b = sim.state.zombies.find((k) => k.kind === 'brood')!
  assert.equal(b.hp, 640)
  run(120)
  assert.ok(b.beast && broodMoves[b.beast.move])
  assert.ok(roll(b.beast) >= 0)
})

test('its growth fits every lobby in the city and leaves the street door clear', async () => {
  const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
  const sim = await createSim(world, ['one'])
  const rooms = sim.access.filter((r) => r.name !== 'garage')
  assert.ok(rooms.length > 50)
  for (const r of rooms) {
    const sacs = Array.from({ length: nest.sacs }, (_, i) => sacAt(i, r, 'one', lobbyY))
    const g = lobbyGrowth(r, sacs, 7)
    const p = g.attributes.position
    assert.ok(g.index!.count / 3 < 24000, `${r.id}: ${g.index!.count / 3} triangles`)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      if (!Number.isFinite(x + y + z)) assert.fail(`${r.id}: a point nowhere`)
      if (Math.abs(x) > r.w / 2 + 0.05 || Math.abs(z) > r.d / 2 + 0.05) assert.fail(`${r.id}: out through a wall at ${x}, ${y}, ${z}`)
      if (Math.abs(x) < 0.9 && z > r.d / 2 - 1.2 && y > 0.2 && y < 2) assert.fail(`${r.id}: across the door at ${x}, ${y}, ${z}`)
    }
    g.dispose()
  }
})
