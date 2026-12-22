import { strict as assert } from 'node:assert'
import test from 'node:test'
import { begin, makeBeast } from '../src/creatures/beast'
import { drownedMoves, isBurst, lake } from '../src/creatures/drownedMind'
import { createSim, type Command, type Zombie } from '../src/sim'
import type { World } from '../src/world'

// A lake with a flat bank at 0.6 m beside it.
const field: World = {
  buildings: [],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [0.6, 0.6, 0.6, 0.6] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(x = -1350, z = 1325) {
  const sim = await createSim(field, ['one'])
  const s = sim.state,
    p = s.players.one
  const boats = s.vehicles.filter((v) => v.name === 'Kayak' || v.name === 'Pontoon boat')
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  Object.assign(p, { x, z, y: -0.7, yaw: 0, pitch: 0, inside: '', roof: '', hp: 100 })
  const m = sim.spawn({ x: x + 8, y: lake.under, z }, '', 'drowned')
  m.beast = makeBeast(m.id)
  const run = (n: number, c: Command = {}, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      sim.step({ one: c })
      each?.()
    }
  }
  const start = (move: string) => begin(m.beast!, drownedMoves, move, 'one', { x: p.x, y: 0, z: p.z })
  return { sim, s, p, m, run, start, boats }
}
const named = (m: Zombie) => drownedMoves[m.beast!.move].name

test('one of the Drowned closes in, circles and only then strikes', async () => {
  const { p, m, run } = await setup()
  const order: string[] = []
  run(60 * 16, {}, () => {
    if (order.at(-1) !== named(m)) order.push(named(m))
    p.hp = 100
  })
  const at = (n: string) => order.indexOf(n)
  assert.ok(at('stalk') >= 0 && at('circle') > at('stalk') && at('coil') > at('circle') && at('lunge') > at('coil'), order.join())
})

test('being pulled under can be fought off, and never drowns anybody in good health', async () => {
  for (const fights of [false, true]) {
    const { p, m, run, start } = await setup()
    Object.assign(m, { x: p.x + 1, y: lake.up, z: p.z, yaw: -Math.PI / 2 })
    start('drag')
    let held = 0,
      press = false
    for (let i = 0; i < 60 * 8 && (held < 5 || p.held); i++) {
      press = !press
      run(1, { jump: fights && press })
      if (p.held) held++
    }
    assert.ok(held > 5, 'held')
    assert.ok(p.hp > (fights ? 88 : 70), `left with ${p.hp}`)
    assert.ok(fights ? held < 60 * 2 : held < 60 * (lake.hold + 1), held / 60 + ' s')
    run(30)
    assert.ok(p.y > -0.8, 'back at the surface')
  }
})

test('it throws itself a little way up the bank, and always goes back', async () => {
  const { p, m, run } = await setup(-1350, 1246)
  Object.assign(p, { y: 0.6 })
  Object.assign(m, { x: -1350, z: 1253, y: lake.under })
  let farthest = 0,
    out = false,
    back = false,
    worst = 0
  run(60 * 25, {}, () => {
    worst = Math.max(worst, 100 - p.hp)
    p.hp = 100
    Object.assign(p, { x: -1350, z: 1246.5 })
    if (['bank', 'crawl'].includes(named(m))) {
      out = true
      farthest = Math.max(farthest, 1250 - m.z)
    } else if (out && m.z > 1250 && m.y < 0) back = true
  })
  assert.ok(out, 'came out')
  assert.ok(farthest > 0.5 && farthest <= lake.bankReach + 1.5, farthest + ' m')
  assert.ok(back, 'went back')
  assert.ok(worst <= lake.bank + 1)
})

test('burst floats keep it at the surface', async () => {
  const { p, m, run } = await setup()
  m.beast!.wounds[2] = 0.99
  Object.assign(m, { x: p.x, z: p.z - 4, y: lake.up, yaw: 0 })
  // From behind it, into what hangs outside its back.
  Object.assign(p, { gear: [{ name: 'Rifle', ammo: 30, reserve: 30 }], slot: 0 })
  m.hp = 500
  m.beast!.gone = 3
  run(60 * 6, {}, () => (p.hp = 100))
  assert.ok(isBurst(m.beast!))
  assert.equal(m.beast!.phase, 2)
  assert.ok(m.y > lake.up - 0.05, 'cannot go under: ' + m.y)
})

test('a boat under way leaves it behind, and one that dawdles is climbed', async () => {
  const { sim, s, p, m, run, boats } = await setup()
  const boat = structuredClone(boats.find((b) => b.name === 'Pontoon boat'))
  if (!boat) return
  Object.assign(boat, { x: p.x, z: p.z, y: 0, yaw: 0, speed: 0, driver: 'one', hp: 400 })
  s.vehicles.push(boat)
  Object.assign(p, { vehicle: boat.id, y: 0 })
  Object.assign(m, { x: p.x + 6 })
  const seen = new Set<string>()
  run(60 * 30, {}, () => {
    p.hp = 100
    boat.hp = 400
    seen.add(named(m))
  })
  assert.ok(seen.has('hand') && seen.has('board'), [...seen].join())
  assert.ok(sim.state.players.one.vehicle, 'still aboard')
})
