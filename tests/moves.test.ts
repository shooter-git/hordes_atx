// How the infected move, react and die: thrown the way the blow drove them,
// apart from one another, still until they notice, and a heap that climbs.
import { strict as assert } from 'node:assert'
import test from 'node:test'
import type { Portal } from '@allthespaces/portal'
import { Together } from '../src/ats/together'
import { extraOf } from '../src/ats/wire'
import { carry, fateOf } from '../src/falls'
import { tempo } from '../src/gaits'
import { clamber, rows } from '../src/heap'
import { closest } from '../src/nearSet'
import { stands } from '../src/instinct'
import { createSim, type Kind, type Player, type Pos, type Zombie } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'shed', h: 5, p: [[20, 180], [40, 180], [40, 200], [20, 200]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const hunting = { alert: 60, roused: true, rests: 1e9 }
async function stage() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 200, yaw: 0, pitch: 0 })
  const spawn = (kind: Kind, x: number, z: number, more: Partial<Zombie> = {}) => Object.assign(sim.spawn({ x, y: 4, z }, '', kind), more)
  const hit = (m: Zombie, d: number, name: string, part = 'torso', from: Pos = p) =>
    (sim as unknown as { damage(m: Zombie, p: Player, d: number, part: string, name: string, from: Pos, force: number): void }).damage(m, p, d, part, name, from, 1)
  const run = (n: number, each?: () => void) => {
    for (let i = 0; i < n; i++) {
      p.hp = 100
      sim.step({ one: {} })
      each?.()
    }
  }
  return { sim, s, p, spawn, hit, run }
}

test('the dead are thrown the way the blow drove them, further by a heavier weapon', async () => {
  const far: number[] = []
  for (const name of ['Pistol', 'Shotgun', 'Double-barrel']) {
    const { spawn, hit, run } = await stage()
    const m = spawn('shambler', 0, 195, { yaw: Math.PI })
    hit(m, 999, name)
    run(150)
    assert.ok(Math.abs(m.x) < 0.05 && m.z < 195, name + ' drives it straight back')
    far.push(195 - m.z)
  }
  assert.ok(far[0] < 0.5 && far[1] > 0.9 && far[2] > far[1] && far[2] < 4, far.join())
})

test('a blast throws them away from its middle, not from whoever set it off', async () => {
  const { sim, p, spawn, run } = await stage()
  const a = spawn('shambler', -1.5, 190),
    b = spawn('shambler', 1.5, 190)
  a.hp = b.hp = 1
  ;(sim as unknown as { blast(p: Player, a: Pos, name: string): void }).blast(p, { x: 0, y: 4, z: 190 }, 'Pipe bomb')
  assert.ok(a.fell!.x < -2 && b.fell!.x > 2 && a.fell!.up > 1)
  assert.equal(fateOf(a), 'blown')
  run(150)
  assert.ok(a.x < -2.5 && b.x > 2.5 && Math.abs(a.z - 190) < 0.3)
})

test('a wall stops a thrown body', async () => {
  const { spawn, run } = await stage()
  const m = spawn('shambler', 18.6, 190, { hp: 0, dead: 1 / 60, fell: { x: 9, z: 0, up: 2, part: 'blast' } })
  run(150)
  assert.ok(m.x > 18.8 && m.x < 20, 'at ' + m.x)
  assert.equal(carry(m.fell!, 2.4), 0)
})

test('nobody stands inside anybody else, and they still come', async () => {
  const { s, p, spawn, run } = await stage()
  for (let i = 0; i < 24; i++) spawn('shambler', ((i * 7) % 5) - 2, 188 - (i % 4) * 0.4, { ...hunting })
  run(60 * 14)
  let least = 9
  for (const a of s.zombies) for (const b of s.zombies) if (a !== b) least = Math.min(least, Math.hypot(a.x - b.x, a.z - b.z))
  assert.ok(least > 0.38, 'the nearest two are ' + least)
  assert.ok(s.zombies.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) < 1.6).length >= 6)
})

test('a crowd pressed round someone stands: it does not shiver, and nobody is pushed into their face', async () => {
  const mixed: Kind[] = ['shambler', 'shambler', 'shambler', 'runner', 'heavy', 'crawler']
  for (const [n, kinds, most] of [[24, ['shambler'], 0.05], [60, ['shambler'], 0.05], [60, mixed, 0.08]] as [number, Kind[], number][]) {
    const { s, p, spawn, run } = await stage()
    for (let i = 0; i < n; i++) spawn(kinds[i % kinds.length], ((i * 7) % 11) - 5, 190 - (i % 6) - Math.floor(i / 24) * 6, { ...hunting, hp: 1e6 })
    run(60 * 20)
    const was = new Map<string, Pos>()
    let near = 9, path = 0, net = 0
    const start = new Map(s.zombies.map((m) => [m.id, { x: m.x, z: m.z }]))
    run(30, () => {
      for (const m of s.zombies) {
        const w = was.get(m.id)
        if (w) path += Math.hypot(m.x - w.x, m.z - w.z)
        was.set(m.id, { x: m.x, y: m.y, z: m.z })
        near = Math.min(near, Math.hypot(m.x - p.x, m.z - p.z))
      }
    })
    for (const m of s.zombies) net += Math.hypot(m.x - start.get(m.id)!.x, m.z - start.get(m.id)!.z)
    assert.ok(near > 0.95, 'the nearest is ' + near)
    assert.ok((path - net) / n < most, `${n} of ${kinds.length} kinds, to and fro: ${(path - net) / n}`)
  }
})

test('a run saved in the thick of a crowd goes on the same, whichever step it was saved at', async () => {
  const { sim, s, p, spawn } = await stage()
  for (let i = 0; i < 60; i++) spawn((['shambler', 'shambler', 'runner', 'heavy'] as const)[i % 4], Math.sin(i * 2.4) * (3 + i * 0.1), 200 + Math.cos(i * 2.4) * (3 + i * 0.1), { ...hunting })
  const told = (t: number) => ({ one: { yaw: t / 40, forward: t % 90 > 60 ? 1 : 0, shove: t % 70 === 0 } })
  let t = 0
  for (; t < 240; t++) { p.hp = 100; sim.step(told(t)) }
  for (let k = 0; k < 3; k++) {
    const saved = sim.save(), at = t, runs = [] as string[]
    for (let i = 0; i < 2; i++) {
      const copy = await createSim(field, ['one'])
      copy.load(saved)
      // The first goes a step further before it, too, is saved and loaded.
      let on = copy
      for (let j = 0; j < 90; j++) {
        if (i && j === 1) { on = await createSim(field, ['one']); on.load(copy.save()) }
        on.state.players.one.hp = 100
        on.step(told(at + j))
      }
      runs.push(JSON.stringify([on.state.zombies, on.state.players]))
    }
    assert.ok(runs[0] === runs[1], 'saved after ' + (at + 1))
    p.hp = 100
    sim.step(told(t++))
  }
  assert.ok(s.zombies.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) < 4).length > 20)
})

test('one that has just noticed forgets it when they are gone again', async () => {
  const { s, p, spawn, run } = await stage()
  for (let i = 0; i < 12; i++) spawn('shambler', i * 2 - 12, 176, { yaw: 0 })
  run(3)
  assert.ok(s.zombies.some((m) => m.act === 'notice'))
  p.z = 214
  run(60)
  assert.ok(s.zombies.every((m) => !m.act))
})

test('a blow does not land on someone who has got behind it', async () => {
  const { p, spawn, sim } = await stage()
  const m = spawn('heavy', 0, 198.7, { ...hunting, yaw: Math.PI })
  let blow = 0
  for (let i = 0; i < 200 && !m.blow; i++) sim.step({ one: {} })
  assert.ok(m.blow)
  p.hp = 100
  Object.assign(p, { x: m.x, z: m.z - 1.3 })
  for (let i = 0; i < 60 && m.blow; i++) for (const e of sim.step({ one: {} })) if (e.type === 'blow') blow += Number(e.name === 'miss')
  assert.equal(blow, 1)
  assert.equal(p.hp, 100)
})

test('calm ones mostly stand; one that notices stops before it comes', async () => {
  const { s, spawn, run } = await stage()
  for (let i = 0; i < 40; i++) spawn('shambler', (i % 8) * 4 - 14, 100 - Math.floor(i / 8) * 4)
  let still = 0
  run(1200, () => (still += s.zombies.filter((m) => m.speed < 0.05).length / 40))
  assert.ok(still / 1200 > 0.5 && still / 1200 < 0.95, 'standing ' + still / 1200)
  assert.ok(s.zombies.some((m) => !stands(m, s.tick)))

  const near = await stage()
  const m = near.spawn('shambler', 0, 190, { yaw: 0 })
  near.run(1)
  assert.equal(m.act, 'notice')
  const z = m.z
  near.run(20)
  assert.ok(m.speed === 0 && m.z === z, 'it holds still')
  near.run(120)
  assert.ok(!m.act && m.z > z + 0.6 && Math.abs(Math.sin(m.yaw)) < 0.3, 'then it comes')
})

test('with its legs shot away one goes down before it crawls on', async () => {
  const { spawn, hit, run } = await stage()
  const m = spawn('shambler', 0, 192, { ...hunting, hp: 400, yaw: Math.PI })
  hit(m, 60, 'Rifle', 'leg')
  assert.ok(m.kind === 'crawler' && m.topple! > 0.3)
  const z = m.z
  run(20)
  assert.equal(m.speed, 0)
  run(180)
  assert.ok(!m.topple && m.z > z + 0.3)
})

test('a Heavy goes down on one knee under enough of it, once', async () => {
  const { spawn, hit, run } = await stage()
  const m = spawn('heavy', 0, 186, { ...hunting, hp: 2000 })
  hit(m, 100, 'Shotgun')
  assert.ok(!m.act)
  Object.assign(m, { attack: 1, blow: true })
  hit(m, 100, 'Shotgun')
  assert.equal(m.act, 'knee')
  assert.ok(!m.blow && !m.attack, 'the swing it had begun is over')
  run(20)
  assert.equal(m.hit, 0)
  run(50)
  assert.ok(!m.act)
  hit(m, 400, 'Shotgun')
  assert.ok(!m.act && m.stun)
})

test('friends are sent how one fell and reeled; an old save has none of it', async () => {
  const { s, spawn, hit, run } = await stage()
  const m = spawn('shambler', 0, 194, { ...hunting, hp: 60 })
  hit(m, 10, 'Shotgun')
  assert.equal(extraOf(m)!.reel!.a, Math.round(m.reel!.a * 100) / 100)
  hit(m, 900, 'Shotgun')
  assert.deepEqual(extraOf(m)!.fell, m.fell)
  run(100)
  assert.equal(extraOf(m)?.fell, undefined)
  const saved = JSON.parse(JSON.stringify(s)) as typeof s
  for (const z of saved.zombies) for (const k of ['fell', 'reel', 'act', 'left', 'rests', 'roused', 'topple', 'sway', 'knelt'] as const) delete z[k]
  Object.assign(s, saved)
  run(60)
})

test("on a friend's page a body lies the way it fell, long after the throw is no longer sent", async () => {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  const portal = (id: string) => {
    ears.set(id, new Map())
    return {
      me: { id },
      session: {
        players: [{ id: 'one' }, { id: 'two' }],
        get: () => null,
        set: async () => {},
        onChange: () => {},
        onPlayers: () => {},
        on: (type: string, f: Hear) => ears.get(id)!.set(type, f),
        send: (type: string, body: unknown, to: string) => ears.get(to)?.get(type)?.(JSON.parse(JSON.stringify(body)), id),
      },
    } as unknown as Portal
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const { sim, s, p, spawn, hit } = await stage()
    const mine = new Together(portal('one'), () => 'runner'),
      theirs = new Together(portal('two'), () => 'runner'),
      copy = await createSim(field, ['two'])
    const m = spawn('shambler', 0, 194, { ...hunting })
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    const ways = new Set<string>()
    for (let i = 0; i < 260; i++) {
      p.hp = 100
      if (i === 40) hit(m, 900, 'Shotgun')
      mine.frame(sim, 'one', sim.step({ one: {} }), 1 / 60)
      theirs.frame(copy, 'two', [], 1 / 60)
      copy.step(theirs.commands(copy, 'two', {}))
      const seen = copy.state.zombies.find((z) => z.id === m.id)
      if (seen?.dead) ways.add(fateOf(seen))
    }
    assert.ok(m.dead > 3 && s.zombies.includes(m))
    assert.deepEqual([...ways], [fateOf(m)])
  } finally {
    delete page.document
  }
})

test('close-up bodies go to the living; the dead underfoot keep a few', () => {
  const list = [...Array.from({ length: 12 }, (_, i) => ({ id: 'dead' + i, d: 1 + i, still: true })), ...Array.from({ length: 6 }, (_, i) => ({ id: 'live' + i, d: 60 + i, still: false }))]
  const n = closest(list, (a) => a.d, (a) => a.still, () => false, 8, 400, 2)
  assert.equal(n, 8)
  assert.equal(list.slice(0, 8).filter((a) => !a.still).length, 6)
  assert.equal(new Set(list.map((a) => a.id)).size, 18)
  assert.equal(closest(list, (a) => a.d, (a) => a.still, () => false, 30, 400, 2), 18, 'with room for all, all have one')
})

test('one drawn close up stays so until another is a good deal nearer, or it is out of view', () => {
  // Nine for whom there is room, seven metres off, and a tenth further back.
  const whole = new Set(Array.from({ length: 9 }, (_, i) => 'old' + i)),
    list = [...whole, 'new'].map((id) => ({ id, d: id === 'new' ? 12 : 7 })),
    pick = () => {
      const n = closest(list, (a) => a.d ** 2, () => false, (a) => whole.has(a.id), 9, 225, 2)
      return list.slice(0, n).map((a) => a.id)
    },
    set = (id: string, d: number) => (list.find((a) => a.id === id)!.d = d)
  set('new', 4.5)
  assert.ok(!pick().includes('new'), 'two and a half metres nearer is not enough')
  set('new', 3.8)
  assert.ok(pick().includes('new'), 'three metres and more is')
  set('new', 9)
  set('old4', Infinity)
  assert.ok(pick().includes('new') && !pick().includes('old4'), 'behind the back nobody keeps one')
})

test('the heap is widest at the foot, leaves no gaps and is climbed, not jumped up', () => {
  for (let n = 1; n <= 30; n++)
    for (const h of [0, 1.4, 3.7, 6]) {
      const { up: r, behind } = rows(n, h)
      assert.equal(r.reduce((a, b) => a + b) + behind, n)
      assert.ok(r.every((v, i) => v > 0 && v <= 5 && (!i || v <= r[i - 1])), r.join())
      assert.ok(!behind || r[0] === 5)
      if (n > 12) assert.ok(r.length < 2 || h / (r.length - 1) < 0.86)
    }
  const pile = { x: 0, y: 4, z: 0, height: 3 }
  const members = Array.from({ length: 14 }, (_, i) => ({ id: 'e' + i, x: i * 0.1, y: 4, z: 1 }) as Zombie)
  for (let i = 0; i < 400; i++) {
    const was = members.map((m) => [m.x, m.y, m.z])
    clamber(members, pile, 0.4, 1 / 60)
    members.forEach((m, j) => assert.ok(Math.hypot(m.x - was[j][0], m.y - was[j][1], m.z - was[j][2]) < 1.21 / 60))
  }
  assert.ok(Math.abs(members[13].y - 7) < 0.01 && members[0].y === 4)
})

test('the walks differ in pace, the crowd as a whole does not', () => {
  const all = Array.from({ length: 4000 }, (_, i) => tempo({ id: 'e' + i, kind: 'shambler' }))
  assert.ok(new Set(all).size === 3 && Math.abs(all.reduce<number>((a, b) => a + b, 0) / all.length - 1) < 0.01)
})
