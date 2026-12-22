import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { extraOf, packZombies, takeBeast, unpackZombies } from '../src/ats/wire'
import { begin, makeBeast, packBeast, roll, unpackBeast, type Move } from '../src/creatures/beast'
import { compile, mirror, sample } from '../src/creatures/clip'
import { arc } from '../src/creatures/fallout'
import { Rig } from '../src/creatures/rig'
import { createSim, type Command } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 300, yaw: 0, pitch: 0 })
  return { sim, s, p, run: (n: number, c: Command = {}) => { for (let i = 0; i < n; i++) sim.step({ one: c }) } }
}

test('a creature’s move, wounds and aim survive the wire and a save', async () => {
  const moves: Move[] = [{ name: 'idle', time: 0 }, { name: 'lunge', time: 2, hit: [0.8, 1] }]
  const { sim } = await setup()
  const m = sim.spawn({ x: 10, y: 4, z: 20 }, '', 'spire')
  m.beast = makeBeast(m.id)
  begin(m.beast, moves, 'lunge', 'player-7', { x: 14.5, y: 9, z: 3.2 })
  Object.assign(m.beast, { phase: 2, t: 1.37, gone: 5 })
  m.beast.wounds[3] = 0.6
  const text = packBeast(m.beast, m)
  assert.ok(text.length <= 28, 'compact: ' + text.length)
  const back = unpackBeast(text, m, m.id)
  assert.deepEqual([back.phase, back.move, back.t, back.gone, back.aim], [2, 1, 1.37, 5, 'player-7'])
  assert.ok(Math.abs(back.wounds[3] - 0.6) < 0.04 && !back.wounds[2])
  assert.ok(Math.hypot(back.to!.x - 14.5, back.to!.y - 9, back.to!.z - 3.2) < 0.1)
  // Through the table of records and their extras, as together.ts sends them.
  const [r] = unpackZombies(packZombies([m]))
  const copy: typeof m = { ...m, beast: undefined }
  takeBeast(copy, r, extraOf(m)!.beast)
  assert.equal((copy.beast as typeof m.beast)?.move, 1)
  takeBeast(copy, r, undefined)
  assert.equal(copy.beast, undefined)
  const kept = m.beast
  sim.load(sim.save())
  assert.deepEqual(sim.state.zombies.find((z) => z.id === m.id)!.beast, kept)
})

test('a creature has random numbers of its own, the same for the same creature', () => {
  const a = makeBeast('e12'), b = makeBeast('e12'), c = makeBeast('e13')
  const list = Array.from({ length: 50 }, () => roll(a))
  assert.deepEqual(list, Array.from({ length: 50 }, () => roll(b)))
  assert.notEqual(list[0], roll(c))
  assert.ok(Math.abs(list.reduce((x, y) => x + y) / 50 - 0.5) < 0.12)
})

test('a held player can’t walk, tears free by heaving, and is never held by nobody', async () => {
  const { sim, p, run } = await setup()
  const m = sim.spawn({ x: 0, y: 4, z: 298 }, '', 'spire')
  const at = { x: 0.5, y: 5.5, z: 299 }
  for (let i = 0; i < 20; i++) {
    sim.arena.hold(p, m, at)
    run(1, { forward: 1 })
  }
  assert.ok(Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < 0.05, 'pinned')
  assert.match(sim.prompt('one'), /Tear free/)
  let ticks = 0
  while (p.held!.grip < 1 && ticks < 600) {
    sim.arena.hold(p, m, at)
    run(1, { use: ticks++ % 2 === 0 })
  }
  assert.ok(ticks > 40 && ticks < 200, 'took ' + ticks)
  // The creature stops holding: the player is loose at once, and can walk.
  run(5)
  assert.equal(p.held, undefined)
  const z = p.z
  run(60, { forward: 1 })
  assert.ok(p.z < z - 2 && Math.abs(p.y - 4) < 0.2)
})

test('a thrown body arcs onto its mark, hurts whoever is there, and is left lying', async () => {
  const { sim, s, p, run } = await setup()
  const by = sim.spawn({ x: 0, y: 4, z: 270 }, '', 'spire')
  const from = { x: 0, y: 7, z: 272 }
  sim.arena.hurl({ by: by.id, what: 'body', look: 3, ...from, ...arc(from, { x: p.x, y: p.y + 0.9, z: p.z }, 16), hit: 20 })
  const hp = p.hp
  for (let i = 0; i < 200 && s.hurled!.length; i++) run(1)
  assert.ok(p.hp < hp && p.hp >= hp - 21, 'struck')
  Object.assign(p, { x: 40 })
  sim.arena.hurl({ by: by.id, what: 'body', look: 3, ...from, ...arc(from, { x: 0, y: 4, z: 300 }, 16), hit: 20 })
  for (let i = 0; i < 200 && s.hurled!.length; i++) run(1)
  const fallen = s.zombies.find((z) => z.hp <= 0 && z.look === 3)
  assert.ok(fallen && Math.hypot(fallen.x, fallen.z - 300) < 1.5, 'left where it fell')
})

test('a slick slows and burns those who stand in it, then dries', async () => {
  const { sim, s, p, run } = await setup()
  const walked = () => { const z = p.z; run(60, { forward: 1 }); return z - p.z }
  const dry = walked()
  sim.arena.slick({ x: p.x, y: p.y, z: p.z }, 12, 3, 'bile')
  const hp = p.hp
  assert.ok(walked() < dry * 0.7)
  assert.ok(p.hp < hp)
  run(60 * 3)
  assert.equal(s.slicks!.length, 0)
})

test('something big goes round a building and never into it', async () => {
  const { sim } = await setup()
  const m = sim.spawn({ x: -30, y: 4, z: 2 }, '', 'spire')
  let deepest = Infinity
  for (let i = 0; i < 900; i++) {
    sim.arena.stride(m, -0.05, 0, 1.4)
    // Metres clear of the hall's walls, by the nearest point on its rectangle.
    const dx = Math.max(-60 - m.x, m.x + 40, 0), dz = Math.max(-10 - m.z, m.z - 10, 0)
    deepest = Math.min(deepest, Math.hypot(dx, dz))
  }
  assert.ok(deepest > 1.3, 'kept its width from the wall: ' + deepest)
  assert.ok(deepest < 1.6, 'but came right up to it: ' + deepest)
  assert.ok(m.x < -61, 'and got past it: ' + m.x)
})

test('a clip passes through its keys without overshooting, and mirrors', () => {
  const c = compile({ time: 1, keys: [[0, { a: [0, 0, 0] }], [0.5, { a: [90, 0, 0] }], [1, { a: [90, 0, 0] }]] }, ['a'])
  const turn = new Float32Array(4), shift = new Float32Array(3)
  for (let t = 0; t <= 1; t += 0.05) {
    sample(c, t, turn, shift)
    const x = (2 * Math.asin(turn[0]) * 180) / Math.PI
    assert.ok(x > -0.01 && x < 90.01, String(x))
  }
  assert.deepEqual(mirror({ arm_l: [10, 20, 30], 'hips:at': [1, 2, 3], fin_r2: [1, 2, 3] }), { arm_r: [10, -20, -30], 'hips:at': [-1, 2, 3], fin_l2: [1, -2, -3] })
})

test('planted feet stay put while they stand, and step in turn', () => {
  const rig = new Rig(
    [
      { name: 'hips', parent: -1, at: [0, 1, 0] },
      ...['l', 'r'].flatMap((s, i) => {
        const x = i ? 0.2 : -0.2, k = 1 + i * 3
        return [
          { name: 'thigh_' + s, parent: 0, at: [x, 0, 0] as [number, number, number] },
          { name: 'shin_' + s, parent: k, at: [0, -0.48, -0.02] as [number, number, number] },
          { name: 'foot_' + s, parent: k + 1, at: [0, -0.46, 0.02] as [number, number, number] },
        ]
      }),
    ],
    {
      limbs: ['l', 'r'].map((s, i) => ({ name: s, bones: ['thigh_' + s, 'shin_' + s, 'foot_' + s], sole: [0, -0.06, 0], bend: [0, 0, -1], beat: i * 0.5 })),
      gait: { stride: [1.2, 2.2], speed: [1.2, 4], swing: [0.4, 0.5], lift: [0.1, 0.2] },
    }
  )
  rig.add('stand', compile({ time: 1, loop: true, keys: [[0, {}]] }, rig.names))
  rig.play('stand')
  const o = new T.Group(), v = new T.Vector3(0, 0, -1.3)
  const was = { l: new T.Vector3(), r: new T.Vector3() }, now = new T.Vector3()
  let falls = 0, slid = 0, still = 0
  for (let i = 0; i < 600; i++) {
    o.position.addScaledVector(v, 1 / 60)
    o.updateMatrixWorld(true)
    rig.update(o, 1 / 60, v, 0, (p) => void (p.y = 0))
    falls += rig.falls.length
    for (const s of ['l', 'r'] as const) {
      rig.world('foot_' + s, now, o, 0, -0.06, 0)
      if (i > 60 && now.y < 0.004 && was[s].y < 0.004) { still++; slid = Math.max(slid, now.distanceTo(was[s])) }
      was[s].copy(now)
    }
  }
  assert.ok(falls > 14 && falls < 26, falls + ' steps in 13 m')
  assert.ok(still > 300, 'stood for ' + still)
  assert.ok(slid < 0.012, 'slid ' + slid)
})
