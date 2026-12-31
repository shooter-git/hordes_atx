import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { period } from '../src/attacks'
import { Horde } from '../src/horde'
import { sculptedBones } from '../src/infected'
import { cover, force, loads, pattern, strike } from '../src/pellets'
import { bodyHit, headOf } from '../src/headZone'
import { push } from '../src/shove'
import { campus, deputy, officer, trooper } from '../src/posts'
import { armed, box, carries, finds, load, look, pocket } from '../src/scavenge'
import { hash } from '../src/mesh'
import { best, HitMark } from '../src/hitMark'
import { Scars, scarCaps, pools } from '../src/scars'
import { feelOf } from '../src/recoil'
import { createSim, supplied, weapons, type Command, type Kind, type Player, type Sfx, type Simulation, type Zombie } from '../src/sim'
import { packCommand, unpackCommand } from '../src/ats/wire'
import { Together } from '../src/ats/together'
import type { Portal } from '@allthespaces/portal'
import type { World } from '../src/world'

const field: World = {
  buildings: [],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(...gear: string[]) {
  const sim = await createSim(field, ['one'])
  const s = sim.state, p = s.players.one
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, slot: 0, cooldown: 0, reload: 0 })
  p.gear = gear.map((name) => ({ name, ammo: weapons[name].mag, reserve: weapons[name].mag }))
  // Still and facing the player, so that what is measured is the shot.
  const put = (z: number, x = 0, kind: Kind = 'shambler') => {
    const m = sim.spawn({ x, y: 4, z: 100 - z }, '', kind)
    Object.assign(m, { yaw: Math.PI, stun: 99 })
    return m
  }
  const run = (n: number, c: Command = {}) => {
    const all: Sfx[] = []
    for (let i = 0; i < n; i++) all.push(...sim.step({ one: c }))
    return all
  }
  const once = (c: Command, n = 60) => {
    p.cooldown = 0
    const all = [...sim.step({ one: c })]
    delete p.recoil
    return all.concat(run(n, { yaw: c.yaw, pitch: c.pitch }))
  }
  return { sim, s, p, put, run, once }
}
// The pitch that looks from the eye at a height this far off.
const at = (y: number, z: number) => Math.atan2(y - 1.62, z)

test('the pattern opens with distance and never counts a pellet twice', () => {
  for (const [name, l] of Object.entries(loads)) {
    let last = 1.01
    for (const d of [1, 4, 8, 14, 22, 32, 45]) {
      const share = cover(l, d, 0, -1.2, 0.6)
      assert.ok(share > 0 && share <= 1 && share <= last + 1e-9, `${name} at ${d}: ${share}`)
      last = share
      // Two bodies side by side that touch take no more than the whole of it.
      const w = 0.36
      assert.ok(cover(l, d, w, -1.2, 0.6) + cover(l, d, -w, -1.2, 0.6) <= 1 + 1e-9)
    }
    assert.ok(pattern(l, 25) > 0.8)
  }
  assert.equal(force(5), 1)
  assert.ok(force(25) < 0.65 && force(60) >= 0.35)
  // What kills leaves nothing on its feet, and what is over flies on.
  const kill = strike(loads.Shotgun, 9, 1, 3, 70, 1)
  assert.equal(kill.damage, 70)
  assert.ok(kill.used < 3)
})

test('a shell kills one or two up close, and wounds and staggers beyond 25 m', async () => {
  const shell = async (d: number, n: number) => {
    const { p, put, once } = await setup('Shotgun')
    const row = Array.from({ length: n }, (_, i) => put(d + i * 0.8, (i % 2 ? 0.25 : -0.25) * (n > 1 ? 1 : 0)))
    const events = once({ fire: true, aim: true, pitch: at(1.2, d) })
    assert.ok(p.kills <= 3, `${p.kills} at ${d}`)
    return { kills: p.kills, hits: new Set(events.filter((e) => e.type === 'hit').map((e) => e.id)).size, row }
  }
  const near = await shell(4, 6), far = await shell(28, 6)
  assert.ok(near.kills >= 1 && near.kills <= 3, `near ${near.kills}`)
  assert.equal(far.kills, 0)
  assert.ok(far.hits >= 1, 'nobody was touched')
  assert.ok(far.row.some((m, i) => m.hp > 0 && m.z < 100 - 28 - i * 0.8 - 0.05), 'nobody was knocked back')
  assert.equal((await shell(4, 1)).kills, 1)
})

test('a thumb still lands a shell a little wide', async () => {
  for (const assist of [false, true]) {
    const { put, once } = await setup('Shotgun')
    const m = put(9, 0.75), hp = m.hp
    once({ fire: true, aim: true, assist, pitch: at(1.2, 9) })
    assert.equal(m.hp < hp, assist, `assist ${assist}`)
  }
})

test('there is no gap between the body and the head', () => {
  // Enough of them for every walk and stoop.
  for (const kind of ['shambler', 'runner', 'heavy', 'crawler'] as const) for (let i = 0; i < 40; i++) {
    const m = { x: 0, y: 0, z: 0, yaw: Math.PI, kind, id: 'e' + i }, h = headOf(m)!
    const seen: string[] = []
    // Down the middle, a finger's width at a time.
    for (let y = 0.05; y < h.y1 - 0.02; y += 0.02) {
      const hit = bodyHit({ x: h.x, y, z: 8 }, { x: h.x, y, z: -8 }, m, 0.39, kind === 'crawler' ? 0.45 : h.y1 - 0.02, 0, 0, true)
      assert.ok(hit, `${kind} at ${y.toFixed(2)}`)
      seen.push(hit.part)
    }
    const first = seen.indexOf('head')
    assert.ok(first > 0 && seen.slice(first).every((s) => s === 'head'), kind)
    // Over the shoulder is a miss.
    if (kind !== 'crawler') assert.equal(bodyHit({ x: h.x + 0.33, y: h.y1 - 0.1, z: 8 }, { x: h.x + 0.33, y: h.y1 - 0.1, z: -8 }, m, 0.39, 1.7, 0, 0, true), undefined)
  }
})

test('a round at the head that is drawn is a round to the head, whatever they are at', () => {
  const standing = () => {
    const bones = sculptedBones(0.205), mesh = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial())
    mesh.add(bones[0])
    mesh.bind(new T.Skeleton(bones))
    mesh.userData = { shoulder: 0.205, dyes: [], sculpted: true }
    return mesh
  }
  const viewer = { id: 'v', x: 0, y: 0, z: 9, yaw: 0, pitch: 0, hp: 100 }, at = new T.Vector3()
  // Coming on, standing, taking you in, striking, over a body, on one knee, up on a pile.
  const states: [string, Kind[], Partial<Zombie>][] = [
    ['coming', ['shambler', 'runner', 'heavy', 'crawler'], { speed: 1.4, alert: 9 }], ['standing', ['shambler', 'runner', 'heavy'], {}],
    ['noticing', ['shambler', 'heavy'], { act: 'notice', alert: 9 }], ['striking', ['shambler', 'runner', 'heavy', 'crawler'], { alert: 9 }],
    ['feeding', ['shambler', 'runner'], { meal: 'x' }], ['down on a knee', ['heavy'], { act: 'knee' }], ['climbing', ['shambler'], { pile: 'p', climb: 1, y: 1.5 }],
  ]
  for (const [state, kinds, o] of states) for (const kind of kinds) {
    const horde = new Horde()
    ;(horde as unknown as { figure: typeof standing }).figure = standing
    const zombies = Array.from({ length: 24 }, (_, i) => ({ id: 'e' + (i + 1), kind, x: ((i % 8) - 3.5) * 2, y: 0, z: -2 * Math.floor(i / 8), yaw: Math.PI, hp: 50, speed: 0, phase: i * 0.7, dead: 0, attack: 0, climb: 0, alert: 0, hit: 0, ...o }) as Zombie)
    const sim = { state: { zombies, players: { v: viewer } }, ground: () => 0, access: [] } as unknown as Simulation
    let seen = 0, front = 0, side = 0
    for (let n = 0; n < 60; n++) {
      for (const m of zombies) {
        m.z += m.speed / 60
        if (state === 'striking') m.attack = Math.max(0, period(kind) - n / 60)
        if (m.act === 'knee') m.left = 0.95 - n / 60
      }
      horde.update(sim, viewer as unknown as Player, 3, 1 / 60)
      if (n < 24 || n % 6) continue
      horde.updateMatrixWorld(true)
      for (const mesh of horde.children) {
        if (!(mesh instanceof T.SkinnedMesh) || !mesh.visible) continue
        const m = zombies.reduce((a, b) => (Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z) < Math.hypot(a.x - mesh.position.x, a.z - mesh.position.z) ? b : a))
        // The middle of the skull, on its bone.
        const { x, y, z } = at.set(0, 0.14, -0.02).applyMatrix4(mesh.skeleton.bones[2].matrixWorld)
        const part = (dx: number, dz: number) => bodyHit({ x: x + dx, y, z: z + dz }, { x: x - dx, y, z: z - dz }, m, 0.39, 1.64, 0, 0, true, state === 'climbing')?.part
        seen++
        if (part(0, 5) === 'head') front++
        if (part(5, 0) === 'head') side++
      }
    }
    assert.ok(seen > 100, `${kind} ${state}: ${seen}`)
    assert.ok(front > seen * 0.95 && side > seen * 0.95, `${kind} ${state}: ${front} from ahead and ${side} from the side of ${seen}`)
  }
})

test('one pistol round to the head kills, and not one to the body', async () => {
  for (const [y, dead] of [[1.6, true], [1.15, false]] as const) {
    const { put, once } = await setup('Pistol')
    const m = put(8)
    const hits = once({ fire: true, aim: true, pitch: at(y, 8) }).filter((e) => e.type === 'hit')
    assert.equal(m.hp <= 0, dead, `${y}: ${m.hp}`)
    assert.equal(hits[0].name, dead ? 'head' : 'torso')
    assert.equal(!!hits[0].kill, dead)
    assert.equal(hits[0].by, 'one')
    assert.ok(Math.abs(hits[0].spot![1] - 4 - y) < 0.12)
  }
})

test('a swing goes to the one under the eye, and only that head counts', async () => {
  const { p, put, once } = await setup('Baseball bat')
  const beside = put(1, -0.75), front = put(1.5)
  for (const m of [beside, front]) m.hp = 500
  const hits = once({ fire: true, pitch: at(1.6, 1.5) }).filter((e) => e.type === 'hit')
  assert.equal(hits[0].id, front.id)
  assert.deepEqual(hits.map((e) => e.name === 'head'), hits.map((_, i) => i === 0))
  assert.ok(500 - front.hp > 500 - beside.hp)
  assert.ok(p.gear[0].ammo > 0)
})

test('no tool beats another at everything', () => {
  const tools = Object.keys(weapons).filter((n) => weapons[n].kind === 'melee' && n !== 'Chainsaw')
  assert.ok(tools.length >= 8)
  const marks = (n: string) => {
    const w = weapons[n], f = feelOf(n)
    const pace = 1 / w.delay
    return [w.damage * pace, w.damage * (f.skull ?? 1.6), w.damage * pace * Math.min(4, f.cleave), f.cleave, (f.stagger ?? 0) * pace, w.range, pace, w.mag]
  }
  for (const a of tools)
    for (const b of tools)
      if (a !== b) assert.ok(marks(a).some((v, i) => v > marks(b)[i] + 1e-9), `${b} is better than ${a} at everything`)
})

test('a shove breaks off a blow, makes room and does no harm', async () => {
  const { p, put, run } = await setup('Pistol')
  const near = put(1), wide = put(0.2, 1.3), behind = put(-1), far = put(3), hp = near.hp
  const start = [near, wide, behind, far].map((m) => ({ x: m.x, z: m.z }))
  for (const m of [near, wide, behind, far]) delete m.stun
  const events = run(1, { shove: true })
  assert.equal(events.find((e) => e.type === 'shove')?.name, 'body')
  assert.ok(near.stun! > 0.7 && !behind.stun && !far.stun)
  assert.equal(near.hp, hp)
  run(12)
  assert.ok(start[0].z - near.z > 0.5, 'it did not go back')
  assert.ok(p.brace)
})

test('one shove after another tires the arms, and a reload waits for it', async () => {
  const { p, run } = await setup('Pistol')
  const at: number[] = []
  for (let i = 0; i < 600; i++) for (const e of run(1, { shove: true })) if (e.type === 'shove') at.push(i)
  const gaps = at.slice(1).map((t, i) => t - at[i])
  assert.ok(gaps[0] >= 54 - 2 && gaps.every((g, i) => !i || g >= gaps[i - 1] - 1), String(gaps))
  assert.ok(gaps.at(-1)! > gaps[0] * 1.8)
  run(900)
  assert.equal(p.brace, undefined)
  p.gear[0].ammo = 1
  run(2, { reload: true })
  const left = p.reload
  assert.ok(left > 0)
  run(1, { shove: true })
  run(10)
  assert.ok(left - p.reload < 0.05, 'it went on reloading')
  run(200)
  assert.equal(p.gear[0].ammo, weapons.Pistol.mag)
})

test('aim is a shove with a tool in hand and a sight with a gun', async () => {
  for (const [gear, shoves] of [['Machete', 1], ['Pistol', 0]] as const) {
    const { run } = await setup(gear)
    assert.equal(run(30, { aim: true }).filter((e) => e.type === 'shove').length, shoves, gear)
  }
})

test('the shove travels to the owner of a shared run', () => {
  assert.ok(push.reach < 2)
  const sent = unpackCommand(packCommand({ shove: true, yaw: 1, pitch: 0 }))
  assert.equal(sent.shove, true)
  assert.ok(!unpackCommand(packCommand({ yaw: 1, pitch: 0 })).shove)
})

test('what a body carries follows from its looks and its name', () => {
  const of = (id: string, more: Partial<Zombie> = {}) => ({ id, kind: 'shambler', hp: 0, ...more }) as Zombie
  let some = 0, uniform = 0, uniformed = 0
  for (let i = 0; i < 8000; i++) {
    const m = of('z' + i)
    assert.equal(look(m), hash(m.id) % 24)
    const has = carries(m)
    if (armed.has(look(m))) { uniformed++; if (has) uniform++ } else if (has) some++
  }
  assert.ok(Math.abs(some / (8000 - uniformed) - finds.common) < 0.02, String(some))
  assert.ok(Math.abs(uniform / uniformed - finds.uniform) < 0.08, String(uniform / uniformed))
  // Everyone with a holster, whether by chance or by post.
  for (const own of [officer, deputy, trooper, campus]) {
    let n = 0
    for (let i = 0; i < 2000; i++) n += Number(carries(of('z' + i, { look: own })))
    assert.ok(Math.abs(n / 2000 - finds.uniform) < 0.05, `${own}: ${n}`)
  }
  assert.equal(carries(of('z1', { kind: 'gorger' })), false)
})

test('loose rounds go to the gun that needs them, and do not lie for ever', async () => {
  const { s, p, put, run } = await setup('Pistol', 'Shotgun')
  p.gear[1].ammo = p.gear[1].reserve = 0
  p.gear[1].reserve = 0
  // Somebody who has some, killed a few steps off.
  let m = put(6)
  while (!carries(m)) { s.zombies = []; m = put(6) }
  m.hp = 1
  p.pitch = at(1.1, 6)
  run(1, { fire: true, aim: true, pitch: at(1.1, 6) })
  // Nothing while the body is still going down.
  run(30, { pitch: at(1.1, 6) })
  assert.ok(m.hp <= 0 && !s.pickups.length)
  run(60)
  const lying = s.pickups.filter((a) => a.name === box)
  assert.equal(lying.length, 1)
  // Beside where the body has come to rest, not in it.
  const off = Math.hypot(lying[0].x - m.x, lying[0].z - m.z)
  assert.ok(off > 0.85 && off < finds.reach, String(off))
  assert.ok(JSON.parse(JSON.stringify(s)).pickups.some((a: { until?: number }) => a.until))
  Object.assign(p, { x: m.x, z: m.z })
  const said = run(2).find((e) => e.type === 'pickup')
  assert.equal(said?.name, 'Rounds:5 shells')
  assert.equal(p.gear[1].reserve, 5)
  assert.equal(s.pickups.length, 0)
  s.pickups.push({ id: 'r1', name: box, x: 40, y: 4, z: 40, inside: '', until: s.tick + 30 })
  run(130)
  assert.equal(s.pickups.length, 0)
  // Full pockets leave it lying.
  for (const g of p.gear) g.reserve = weapons[g.name].mag * 8
  assert.equal(pocket(p), undefined)
})

test('a last search says what it found, whatever the gun takes', () => {
  for (const [name, w] of Object.entries(weapons)) if (supplied(w)) assert.match(load(name), /^(One|\d+) [a-z]/, name)
  assert.equal(load('Crossbow'), 'One bolt')
  assert.equal(load('Double-barrel'), '2 shells')
  assert.equal(load('Pistol'), weapons.Pistol.mag + ' pistol rounds')
})

test('rounds go with a body a bomb throws, and are not left where it stood', async () => {
  const { sim, s, p, put, run } = await setup('Pistol')
  let m = put(12)
  while (!carries(m)) { s.zombies = []; m = put(12) }
  const from = { x: m.x, z: m.z }
  ;(sim as unknown as { blast(p: Player, a: { x: number; y: number; z: number }, name: string): void }).blast(p, { x: m.x, y: 4, z: m.z + 1 }, 'Pipe bomb')
  run(30)
  assert.ok(m.hp <= 0 && m.fell!.up > 1 && !s.pickups.length)
  run(120)
  const [a] = s.pickups
  assert.ok(Math.hypot(m.x - from.x, m.z - from.z) > 2.5)
  assert.ok(Math.hypot(a.x - m.x, a.z - m.z) < finds.reach)
})

test('a pipe bomb draws them to where it lies and then goes off', async () => {
  const { s, p, put, run } = await setup('Pipe bomb')
  const crowd = [-6, -3, 3, 6].map((x) => put(24, x))
  for (const m of crowd) { delete m.stun; m.alert = 20 }
  run(1, { fire: true, pitch: -0.05 })
  let landed: { x: number; z: number } | undefined, blew = 0
  const off = () => crowd.map((m) => Math.hypot(m.x - landed!.x, m.z - landed!.z))
  let first: number[] = [], last: number[] = []
  for (let i = 0; i < 420; i++) {
    const events = run(1)
    const b = s.shots.find((b) => b.fuse !== undefined)
    if (b && !landed) { landed = { x: b.x, z: b.z }; first = off() }
    if (b) last = off()
    if (events.some((e) => e.type === 'blast')) blew ||= i
  }
  assert.ok(landed && blew > 200, 'it went off at once')
  assert.ok(last.every((d, i) => d < first[i] - 1.5), `not everyone went to it: ${first} ${last}`)
  assert.ok(crowd.filter((m) => m.hp <= 0).length >= 2)
  assert.ok(p.hp === 100)
})

test('a throw is quiet and the bang is not', async () => {
  const { put, run } = await setup('Pipe bomb')
  const m = put(60, 40)
  delete m.stun
  m.alert = 0
  run(100, { yaw: Math.PI / 2 * 3, pitch: 0.1 })
  run(1, { fire: true, yaw: Math.PI / 2 * 3, pitch: 0.1 })
  run(60)
  assert.equal(m.alert, 0)
  run(420)
  assert.ok(m.alert > 0)
})

test('whatever kills says how the body goes down, and a shove how it reels', async () => {
  // A shell in the chest throws it, a round through the head drops it where it stands.
  for (const [gun, part, y] of [['Shotgun', 'torso', 1.1], ['Pistol', 'head', 0]] as const) {
    const { put, once } = await setup(gun)
    const m = put(4), h = headOf(m)!
    once({ fire: true, aim: true, pitch: at(y || (h.y0 + h.y1) / 2 - 4, 4) }, 2)
    assert.ok(m.dead > 0, gun)
    assert.equal(m.fell?.part, part)
    assert.ok(part === 'head' ? Math.abs(m.fell!.z) < 1 : m.fell!.z < -3, `${gun}: ${m.fell!.z}`)
  }
  // A bang throws the near ones up and away, and rocks whoever lives through it.
  const { sim, s, put, run } = await setup('Pistol')
  const near = put(6), far = put(9.4, 0.3), heavy = put(7.4, -1, 'heavy')
  far.hp = heavy.hp = 5000
  s.shots.push({ id: 'b', owner: 'one', name: 'Pipe bomb', x: 0, y: 4, z: 95.2, vx: 0, vy: 0, vz: 0, travel: 0, age: 0, inside: '', roof: '', hits: [], cone: 0, fuse: 0.05 })
  run(6)
  assert.equal(near.fell?.part, 'blast')
  assert.ok(near.fell!.z < -3 && near.fell!.up > 1.5, JSON.stringify(near.fell))
  for (const m of [far, heavy]) {
    assert.ok(m.hp > 0 && !m.fell, m.kind)
    assert.equal(m.reel?.part, 'blast')
  }
  assert.ok(far.reel!.f > 0.9 && Math.abs(far.reel!.a) < 0.3, JSON.stringify(far.reel))
  // A shove drives it back from the hands.
  s.zombies = []
  const m = sim.spawn({ x: 0, y: 4, z: 98.9 }, '', 'shambler')
  Object.assign(m, { yaw: Math.PI, alert: 9, roused: true })
  run(1, { shove: true })
  assert.equal(m.reel?.part, 'shove')
  assert.ok(m.reel!.f > 0.5 && m.reel!.t >= 0.5 && Math.abs(m.reel!.a) < 0.3, JSON.stringify(m.reel))
})

test('one that never saw you goes to the bomb without stopping to take you in', async () => {
  const { s, put, run } = await setup('Pipe bomb')
  const them = [put(20), put(22, 3), put(24, -3), put(21, -5)]
  for (const m of them) Object.assign(m, { stun: 0, alert: 0 })
  run(1, { fire: true, pitch: -0.05 })
  const seen = new Set<string>()
  let lured = 0
  for (let i = 0; i < 280; i++) {
    run(1)
    if (!s.shots.some((b) => b.fuse !== undefined) || !them.every((m) => m.drawn)) continue
    lured++
    for (const m of them) seen.add(m.speed ? (m.act ?? '') : 'still')
  }
  assert.ok(lured > 100, `${lured}`)
  assert.deepEqual([...seen], [''])
})

test('only your own hits show, and a kill outranks the rest', () => {
  const hit = (o: Partial<Sfx>) => ({ type: 'hit', id: 'a', name: 'torso', x: 0, y: 0, z: 0, by: 'one', ...o }) as Sfx
  assert.equal(best([hit({ by: 'two', kill: true })], 'one'), undefined)
  assert.equal(best([hit({}), hit({ name: 'head' })], 'one'), 'head')
  assert.equal(best([hit({ kill: true }), hit({ name: 'head' })], 'one'), 'kill')
  const mark = new HitMark(), me = { id: 'one' }
  assert.equal(mark.update([], me, 0.016), '')
  assert.match(mark.update([hit({ kill: true })], me, 0.016), /class="kill"/)
  assert.match(mark.update([hit({})], me, 0.016), /class="kill"/)
  for (let i = 0; i < 30; i++) mark.update([], me, 0.016)
  assert.equal(mark.update([], me, 0.016), '')
})

test('blood under the dead outlasts bullet holes', () => {
  const scars = new Scars()
  scars.setQuality(0)
  for (let i = 0; i < 12; i++) scars.stamp(0x4a0605, { x: i, size: 1.2, life: pools.life, keep: true, dry: pools.dry })
  for (let i = 0; i < 300; i++) scars.stamp(0xffffff, { x: 50 + (i % 9), size: 0.1, life: 45 })
  scars.update(1 / 60)
  const kept = () => (scars as unknown as { pool: { keep: boolean; x: number; age: number; life: number }[] }).pool.filter((s) => s.keep && s.age < s.life)
  assert.equal(kept().length, 12)
  // However many die, there is room left for the rest, and the near ones stay.
  scars.eye = { x: 0, z: 0 }
  for (let i = 0; i < 200; i++) scars.stamp(0x4a0605, { x: i, size: 1.2, life: pools.life, keep: true, dry: pools.dry })
  assert.ok(kept().length <= Math.ceil(scarCaps[0] * pools.share), String(kept().length))
  assert.ok(kept().some((s) => s.x < 4))
  scars.update(1 / 60)
  assert.ok(scars.count <= scarCaps[0])
})

// ---- Found on a second look ----
test('after a jump, with the canopy not yet packed, a shove and loose rounds still work', async () => {
  for (const [phase, works] of [['spent', true], ['canopy', false]] as const) {
    const { s, p, put, sim } = await setup('Pistol')
    p.gear[0].reserve = 0
    put(1)
    p.rig = { phase, t: 0, vx: 0, vz: 0, heading: 0, speed: 0, left: 0, right: 0, bank: 0, stall: 0 }
    s.pickups.push({ id: 'r1', name: box, x: p.x, y: p.y, z: p.z, inside: '', until: s.tick + 600 })
    const said = sim.step({ one: { shove: true } }).map((e) => e.type)
    assert.equal(said.includes('shove'), works, phase)
    assert.equal(p.gear[0].reserve > 0, works, phase)
  }
})

test('fireworks draw a crowd and sting it, but the box alone kills nobody who came', async () => {
  const { p, put, run } = await setup('Fireworks')
  const crowd = [-9, -7, 7, 9].map((x) => put(26, x))
  for (const m of crowd) { delete m.stun; m.alert = 20 }
  const events = run(1, { fire: true, pitch: -0.05 }).concat(run(780))
  const stung = new Set(events.filter((e) => e.type === 'hit' && e.name === 'snap').map((e) => e.id))
  assert.ok(stung.size >= 2, `${stung.size} came near enough`)
  assert.equal(p.kills, 0)
  assert.equal(best(events.filter((e) => e.name === 'snap'), 'one'), undefined)
})

const town: World = { ...field, buildings: [{ id: 'hall', h: 50, p: [[-30, 60], [-10, 60], [-10, 80], [-30, 80]] }] }
test('a pipe bomb left in a lobby works on that room, wherever its thrower has gone', async () => {
  const sim = await createSim(town, ['one']), s = sim.state, p = s.players.one
  const room = sim.access[0]
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  const within = sim.spawn({ x: room.x + 4, y: 0, z: room.z - 4 }, room.id), without = sim.spawn({ x: room.x, y: 4, z: room.z }, '')
  for (const m of [within, without]) Object.assign(m, { alert: 20, tx: m.x, tz: m.z })
  without.stun = 99
  Object.assign(p, { x: room.x, z: room.z + 200, y: 4, inside: '', roof: '' })
  const y = within.y
  s.shots.push({ id: 'b', owner: 'one', name: 'Pipe bomb', x: room.x, y, z: room.z, vx: 0, vy: 0, vz: 0, travel: 0, age: 0, inside: room.id, roof: '', hits: [], cone: 0, fuse: 3 })
  s.lures = [{ id: 'bomb:b', kind: 'bomb', x: room.x, y, z: room.z, left: 3.5, radius: 35, source: { x: room.x, y, z: room.z }, owner: 'one', inside: room.id }]
  const far = Math.hypot(within.x - room.x, within.z - room.z)
  for (let i = 0; i < 170; i++) sim.step({ one: {} })
  assert.equal(within.inside, room.id)
  assert.ok(Math.hypot(within.x - room.x, within.z - room.z) < far - 2, 'it did not go to the bomb')
  for (let i = 0; i < 30; i++) sim.step({ one: {} })
  assert.ok(within.hp <= 0 && without.hp > 0, `${within.hp} ${without.hp}`)
})

// Two pages joined by nothing but their messages, six ticks each way.
async function pair() {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>(), wire: { at: number; go: () => void }[] = []
  const now = { t: 0, snap: '' }
  performance.now = () => (now.t * 1000) / 60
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
        send: (type: string, body: unknown, to: string) => {
          const text = JSON.stringify(body)
          if (type === 'snap') now.snap = text
          wire.push({ at: now.t + 6, go: () => ears.get(to)?.get(type)?.(JSON.parse(text), id) })
        },
      },
    } as unknown as Portal
  }
  const mine = new Together(portal('one'), () => 'runner'), theirs = new Together(portal('two'), () => 'runner')
  const [sim, copy] = await Promise.all([createSim(field, ['one', 'two']), createSim(field, ['one', 'two'])])
  for (const s of [sim, copy]) {
    Object.assign(s.state, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
    Object.assign(s.state.players.one, { x: 60, y: 4, z: 100, inside: '', roof: '' })
  }
  mine.own(sim)
  theirs.run = mine.run
  theirs.follow(copy, mine.run!)
  // What each page is told of what happened.
  const heard = { one: [] as Sfx[], two: [] as Sfx[] }
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++, now.t++) {
      for (const m of wire.splice(0).filter((m) => (m.at <= now.t ? (m.go(), false) : true))) wire.push(m)
      const b = [...copy.step(theirs.commands(copy, 'two', i ? { yaw: c.yaw, pitch: c.pitch, forward: c.forward } : c))]
      theirs.frame(copy, 'two', b, 1 / 60)
      heard.two.push(...b)
      const a = [...sim.step(mine.commands(sim, 'one', {}))]
      mine.frame(sim, 'one', a, 1 / 60)
      heard.one.push(...a)
    }
  }
  // Joining puts them beside the other; from there to somewhere of their own.
  run(30)
  for (const { state } of [sim, copy]) {
    Object.assign(state.players.two, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, inside: '', roof: '', slot: 0 })
    state.players.two.gear = ['Shotgun', 'Pipe bomb', 'Pistol'].map((name) => ({ name, ammo: weapons[name].mag, reserve: 0 }))
  }
  run(30)
  return { sim, copy, run, heard, now }
}
test("whoever a friend shoots falls once on that friend's page, and gets up only if the shot missed", async () => {
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const { sim, copy, run } = await pair()
    for (const really of [true, false]) {
      const m = sim.spawn({ x: 0, y: 4, z: 92 }, '', 'shambler')
      Object.assign(m, { yaw: Math.PI, stun: 99 })
      run(40)
      const body = () => copy.state.zombies.find((z) => z.id === m.id)!
      // For the host it stands elsewhere by the time the shot comes.
      if (!really) Object.assign(m, { x: 30 })
      run(1, { fire: true, pitch: at(1.2, 8) })
      const up: boolean[] = [], dead: number[] = []
      for (let i = 0; i < 60; i++) {
        run(1, { pitch: at(1.2, 8) })
        up.push(body().hp > 0)
        dead.push(body().dead)
      }
      const fell = up.indexOf(false)
      assert.ok(fell >= 0 && fell < 6, `it fell after ${fell} ticks`)
      if (really) {
        assert.ok(m.hp <= 0)
        assert.ok(!up.slice(fell).includes(true), 'it got up again')
        assert.ok(dead.slice(fell).every((d, i, all) => !i || d >= all[i - 1]), 'it fell twice')
        assert.ok(dead.at(-1)! > 0.6)
      } else {
        assert.ok(m.hp > 0)
        assert.ok(up.at(-1), 'it lies there though nothing hit it')
        assert.ok(up.lastIndexOf(false) - fell < 40)
      }
    }
  } finally {
    delete page.document
  }
})
test("a friend's page: their own hits, shove, rounds and bomb, each of them once", async () => {
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const { sim, copy, run, heard, now } = await pair()
    const m = sim.spawn({ x: 0, y: 4, z: 95 }, '', 'shambler')
    Object.assign(m, { yaw: Math.PI, stun: 99 })
    run(40)
    assert.ok(copy.state.zombies.some((z) => z.id === m.id))
    run(1, { fire: true, pitch: at(1.2, 5) })
    run(50, { pitch: at(1.2, 5) })
    assert.ok(m.hp <= 0)
    const hits = heard.two.filter((e) => e.type === 'hit' && e.id === m.id)
    assert.equal(hits.length, 1)
    assert.ok(hits[0].kill && hits[0].by === 'two' && hits[0].spot?.length === 3)
    assert.equal(best(heard.two, 'two'), 'kill')
    // The other hears and sees it, and has no mark for it.
    assert.ok(heard.one.some((e) => e.type === 'hit'))
    assert.equal(best(heard.one, 'one'), undefined)
    // A shove: felt at once, and done once in the run itself.
    const near = sim.spawn({ x: 0, y: 4, z: 98.9 }, '', 'shambler')
    near.stun = 0.5
    run(14)
    const z = near.z
    run(1, { shove: true })
    run(30)
    assert.equal(heard.two.filter((e) => e.type === 'shove').length, 1)
    assert.equal(heard.one.filter((e) => e.type === 'shove').length, 1)
    assert.ok(z - near.z > 0.6, `${z} ${near.z}`)
    // A box of rounds in their way goes into one pocket, once.
    near.hp = 0
    const gun = () => sim.state.players.two.gear.reduce((n, g) => n + g.reserve, 0)
    const had = gun(), p = sim.state.players.two
    sim.state.pickups.push({ id: 'r9', name: box, x: p.x, y: p.y, z: p.z - 4, inside: '', until: sim.state.tick + 6000 })
    run(20)
    run(90, { forward: 1 })
    run(20)
    assert.ok(gun() > had)
    assert.equal(sim.state.pickups.length + copy.state.pickups.length, 0)
    assert.deepEqual(copy.state.players.two.gear, p.gear)
    assert.equal(heard.two.filter((e) => e.name.startsWith('Rounds:')).length, 1)
    // A bomb lies there on both pages, and goes off once on each.
    run(1, { slot: 1 })
    run(1, { fire: true, pitch: -0.1 })
    run(120, { pitch: -0.1 })
    assert.ok(sim.state.shots.some((b) => b.fuse) && copy.state.shots.filter((b) => b.fuse).length === 1)
    assert.equal(copy.state.lures?.length, 1)
    run(200)
    for (const who of ['one', 'two'] as const) assert.equal(heard[who].filter((e) => e.type === 'blast').length, 1, who)
    // However much lies about, a crowd still fits in what is sent.
    for (let i = 0; i < 180; i++) sim.spawn({ x: (i % 20) * 2 - 20, y: 4, z: 60 - Math.floor(i / 20) * 3 }, '', 'shambler').stun = 99
    run(20)
    const bare = JSON.parse(now.snap).z.length
    for (let i = 0; i < finds.cap; i++) sim.state.pickups.push({ id: 'r' + (100 + i), name: box, x: 3 + (i % 8), y: 4, z: 80 + i / 2, inside: '', until: sim.state.tick + 6000 })
    run(20)
    assert.ok(JSON.parse(now.snap).z.length > bare * 0.8, `${JSON.parse(now.snap).z.length} of ${bare}`)
  } finally {
    delete page.document
  }
})
