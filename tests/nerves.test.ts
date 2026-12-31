import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { epitaph } from '../src/epitaph'
import { kneel } from '../src/bearing'
import { dying, dyingAway, Nerves, nerves } from '../src/nerves'
import { Pulse } from '../src/pulse'
import { createSim, type Player, type Sfx, type Simulation, type Vehicle, type Zombie } from '../src/sim'
import { afloat } from '../src/springsGround'
import { swimLevel } from '../src/springsPlan'

const step = 1 / 60
const body = (more = {}) => ({ id: 'p', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, speed: 0, vy: 0, vehicle: '', gear: [{ name: 'Pistol' }], slot: 0, ...more }) as unknown as Player
const dead = (more = {}) => ({ id: 'z', kind: 'shambler', x: 1, y: 0, z: 0, yaw: 0, hp: 40, speed: 0, inside: undefined, alert: 1, ...more }) as unknown as Zombie
function world(p: Player, zombies: Zombie[] = []) {
  return {
    state: { zombies, players: { p }, vehicles: [], tick: 0 }, active: zombies, water: () => false,
    lost: () => p.hp <= 0 && !p.down, support: () => ({ y: 0, id: '', inside: false }),
  } as unknown as Simulation
}
const fx = (type: Sfx['type'], at: { id: string; x: number; z: number }, name: string) => ({ type, id: at.id, name, x: at.x, y: 0, z: at.z }) as Sfx
const flat = { height: (_x: number, _z: number, y: number) => y }

test('A blow throws the view away from it, never the aim, and it comes home', () => {
  for (const [x, z, side, ahead] of [[1, 0, 1, 0], [-1, 0, -1, 0], [0, -1, 0, 1], [0, 1, 0, -1]]) {
    const n = new Nerves(), p = body(), m = dead({ x, z }), s = world(p, [m])
    n.update(s, p, [], step)
    n.update(s, p, [fx('blow', m, 'hit'), fx('hurt', p, 'shambler')], step)
    assert.equal(n.marks.length, 1)
    assert.ok(Math.abs(Math.sin(n.marks[0].bearing) - side) < 1e-6 && Math.abs(Math.cos(n.marks[0].bearing) - ahead) < 1e-6)
    let roll = 0, pitch = 0, right = 0
    for (let i = 0; i < 12; i++) {
      n.update(s, p, [], step)
      if (Math.abs(n.view.roll) > Math.abs(roll)) roll = n.view.roll
      if (Math.abs(n.view.pitch) > Math.abs(pitch)) pitch = n.view.pitch
      if (Math.abs(n.view.right) > Math.abs(right)) right = n.view.right
    }
    if (side) {
      assert.equal(Math.sign(roll), side)
      assert.equal(Math.sign(right), -side)
      assert.ok(Math.abs(roll) > 0.02 && Math.abs(roll) < 0.08, 'roll ' + roll)
    } else assert.equal(Math.sign(pitch), ahead)
    for (let i = 0; i < 60; i++) n.update(s, p, [], step)
    assert.ok(Math.abs(n.view.roll) < 0.002 && Math.abs(n.view.pitch) < 0.002)
    assert.equal(p.yaw, 0)
  }
})
test('The view is quite still again a good half second after a blow, so that Low can keep the street it has drawn', () => {
  for (const kept of [true, false]) {
    const n = new Nerves(), p = body({ hp: 30 }), m = dead(), s = world(p, [m])
    n.kept = kept
    n.update(s, p, [fx('blow', m, 'hit'), fx('hurt', p, 'shambler')], step)
    for (let i = 0; i < 36; i++) n.update(s, p, [], step)
    const at = new Set<string>()
    for (let i = 0; i < 120; i++) {
      n.update(s, p, [], step)
      at.add(JSON.stringify(n.view))
    }
    assert.ok(n.wind > 0.3, 'out of breath')
    // Above Low and Medium the breath lifts the eye a little all the time.
    if (kept) assert.equal(at.size, 1)
    else assert.ok(at.size > 100)
  }
})
test('A blast throws the view from where it was, and the back of a shoulder tube from the tube, or from behind whoever fired', () => {
  const thrown = (...frames: Sfx[][]) => {
    const n = new Nerves(), p = body(), s = world(p)
    n.update(s, p, [], step)
    for (const events of frames) n.update(s, p, events, step)
    let pitch = 0, right = 0
    for (let i = 0; i < 12; i++) {
      n.update(s, p, [], step)
      if (Math.abs(n.view.pitch) > Math.abs(pitch)) pitch = n.view.pitch
      if (Math.abs(n.view.right) > Math.abs(right)) right = n.view.right
    }
    assert.equal(n.marks.length, 0)
    return { pitch, right }
  }
  const me = { id: 'p', x: 0, z: 0 }, friend = { id: 'q', x: 3, z: 0 }, hurt = fx('hurt', me, 'Blast')
  // Ahead, a rocket of one's own that came down too near.
  assert.ok(thrown([fx('blast', { id: 'p', x: 0, z: -4 }, 'Bazooka'), hurt]).pitch > 0.01)
  // A friend to the right fires away from here.
  assert.ok(thrown([fx('shot', friend, 'Bazooka'), hurt]).right < -0.01)
  // One's own, off a wall: at once, or as whoever runs the game says so a moment later.
  assert.ok(thrown([fx('shot', me, 'Rocket launcher'), hurt]).pitch < -0.01)
  assert.ok(thrown([fx('shot', me, 'Rocket launcher')], [], [], [hurt]).pitch < -0.01)
  // Any other shot has nothing to do with it.
  assert.deepEqual(thrown([fx('shot', me, 'Pistol'), hurt]), { pitch: 0, right: 0 })
})
test('A mauling staggers the view within a limit, and a Heavy is worse', () => {
  const most = (kind: string, every: number) => {
    const n = new Nerves(), p = body(), m = dead({ kind }), s = world(p, [m])
    let far = 0
    for (let i = 0; i < 240; i++) {
      n.update(s, p, i % every ? [] : [fx('blow', m, 'hit'), fx('hurt', p, kind)], step)
      far = Math.max(far, Math.abs(n.view.roll))
    }
    return far
  }
  const one = most('shambler', 999), crowd = most('shambler', 5), heavy = most('heavy', 999)
  assert.ok(crowd < 0.0815, 'crowd ' + crowd)
  assert.ok(heavy > one * 1.5 && heavy < 0.131, one + ' then ' + heavy)
})
test('A blow on a door down the street has stopped shaking the ground within half a second', () => {
  // Twenty-four metres off: until it has, the whole street is drawn anew.
  let shake = 0.12 / 4,
    frames = 0
  for (; shake && frames < 6000; frames++) shake = dyingAway(shake, step)
  assert.ok(frames > 4 && frames < 30, frames + ' pictures')
})
test('With the shake turned off nothing moves, and turned down it is less', () => {
  const far = (motion: number) => {
    const n = new Nerves(), p = body(), m = dead(), s = world(p, [m])
    n.motion = motion
    let most = 0
    for (let i = 0; i < 40; i++) {
      n.update(s, p, i ? [] : [fx('blow', m, 'hit'), fx('hurt', p, 'shambler')], step)
      most = Math.max(most, Math.abs(n.view.roll) + Math.abs(n.view.yaw) + Math.abs(n.view.right) + n.jolt)
    }
    return most
  }
  assert.equal(far(0), 0)
  assert.ok(far(0.4) < 0.5 * far(1))
})
test('With the shake turned off a fast car does not widen the view either', () => {
  const wide = (motion: number) => {
    const n = new Nerves(), p = body({ vehicle: 'v' }), s = world(p)
    n.motion = motion
    const v = { id: 'v', name: 'Sedan', x: 0, y: 0, z: 0, yaw: 0, speed: 30, hp: 100 } as unknown as Vehicle
    for (let i = 0; i < 180; i++) n.update(s, p, [], step, v)
    return n.view.wide
  }
  assert.equal(wide(0), 0)
  assert.ok(wide(1) > 5 && Math.abs(wide(0.4) - 0.4 * wide(1)) < 1e-9)
})
test('On a friend\u2019s page, where the pain comes first and without a name, each blow still has its side', () => {
  const n = new Nerves(), p = body(), right = dead({ x: 1.1, z: 0 }), behind = dead({ id: 'b', kind: 'heavy', x: 0, z: 1.2 }), theirs = dead({ id: 't', x: 0, z: -2.2 })
  const s = world(p, [right, behind, theirs])
  Object.assign(s.state.players, { q: body({ id: 'q', z: -3 }) })
  n.update(s, p, [], step)
  n.update(s, p, [fx('hurt', p, ''), fx('blow', theirs, 'hit'), fx('blow', behind, 'hit'), fx('blow', right, 'hit')], step)
  assert.deepEqual(n.marks.map((m) => +m.bearing.toFixed(2)), [3.14, 1.57])
  assert.ok(n.marks[0].power > n.marks[1].power)
  // One told of too late to matter falls back on whoever is nearest.
  n.marks.length = 0
  for (let i = 0; i < 60; i++) n.update(s, p, [], step)
  n.update(s, p, [fx('hurt', p, '')], step)
  assert.equal(+n.marks[0].bearing.toFixed(2), 1.57)
})
test('Fire and falls leave no claw marks', () => {
  const n = new Nerves(), p = body(), s = world(p, [dead()])
  n.update(s, p, [fx('hurt', p, 'Fire')], step)
  n.update(s, p, [fx('hurt', p, 'Landing')], step)
  assert.equal(n.marks.length, 0)
})
test('Breath and heart are silent at rest, come with danger, and go again', () => {
  const n = new Nerves(), p = body(), s = world(p)
  for (let i = 0; i < 600; i++) n.update(s, p, [], step)
  assert.equal(n.pound, 0)
  assert.ok(n.wind < 0.1)
  p.hp = 12
  for (let i = 0; i < 120; i++) n.update(s, p, [], step)
  assert.ok(n.pound > 0.9 && n.wind > 0.6)
  const { beats } = n
  for (let i = 0; i < 600; i++) n.update(s, p, [], step)
  assert.ok(n.beats - beats >= 15 && n.beats - beats <= 24, 'beats in ten seconds ' + (n.beats - beats))
  p.hp = 100
  for (let i = 0; i < 900; i++) n.update(s, p, [], step)
  assert.equal(n.pound, 0)
  // A long run is heard.
  const runner = new Nerves(), q = body({ speed: 7 }), road = world(q)
  let loud = 0
  for (let i = 0; i < 900; i++) {
    runner.update(road, q, [], step)
    loud = Math.max(loud, runner.wind)
  }
  assert.ok(loud > 0.35, 'running ' + loud)
  for (let i = 0; i < 3600; i++) runner.update(road, q, [], step)
  assert.ok(runner.wind < 0.14, 'after a minute ' + runner.wind)
})
test('Breath and heart take voices like any other sound, and the breath is held for one right behind', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} })
  const node = () => ({ gain: param(), frequency: param(), Q: param(), playbackRate: param(), connect: (to: unknown) => to, disconnect() {}, start() {} })
  const c = { currentTime: 0, createGain: node, createBiquadFilter: node, createBufferSource: node } as unknown as AudioContext
  const ends: number[] = [], pulse = new Pulse(c, node() as unknown as AudioNode, 1, (_from, end) => ends.push(end))
  const clip = [{ duration: 1 }] as unknown as AudioBuffer[]
  nerves.reset()
  nerves.wind = 0.8
  nerves.breaths = { in: 1, out: 0, relief: 0 }
  pulse.update(1, () => clip)
  assert.equal(ends.length, 1)
  assert.ok(ends[0] > 1.4 && ends[0] < 2.1)
  pulse.hold(4)
  nerves.breaths = { in: 1, out: 1, relief: 0 }
  pulse.update(2, () => clip)
  assert.equal(ends.length, 1, 'held')
  // The heart goes on: two sounds to a beat.
  nerves.beats++
  nerves.pound = 1
  pulse.update(3, () => clip)
  assert.equal(ends.length, 3)
  nerves.breaths = { in: 2, out: 1, relief: 0 }
  pulse.update(5, () => clip)
  assert.equal(ends.length, 4)
  nerves.reset()
})
test('A new danger is heard in the chest at once, and lets the street through again within twelve seconds', () => {
  const said: { to: string; volume: number; t: number }[] = []
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime: (v: number, t: number) => v > 0.001 && said.push({ to: '', volume: v, t }) })
  const node = () => ({ gain: param(), frequency: param(), Q: param(), playbackRate: param(), connect: (to: unknown) => to, disconnect() {}, start() {} })
  const c = { currentTime: 0, createGain: node, createBiquadFilter: node, createBufferSource: node } as unknown as AudioContext
  const pulse = new Pulse(c, node() as unknown as AudioNode, 1)
  const clips = { 'beast-breath': [{ duration: 1 }], 'body-fall': [{ duration: 0.4 }] } as unknown as Record<string, AudioBuffer[]>
  const p = body(), s = world(p)
  let t = 0
  /** The loudest of the heart and of the breath, in this many seconds. */
  const listen = (seconds: number, key: string, events: Sfx[] = []) => {
    said.length = 0
    for (let i = 0; i < seconds * 60; i++) {
      nerves.update(s, p, i ? [] : events, step)
      pulse.update((t += step), (k) => (k === key ? clips[k] : undefined))
    }
    return Math.max(0, ...said.map((a) => a.volume))
  }
  nerves.reset()
  pulse.update(t, () => undefined)
  assert.equal(listen(3, 'body-fall') + listen(3, 'beast-breath'), 0)
  for (const danger of [() => (p.hp = 11), () => Object.assign(p, { hp: 100, held: { by: 'x' } }), () => Object.assign(p, { held: undefined, hp: 0, down: 60 })]) {
    danger()
    const fresh = listen(4, 'body-fall')
    assert.ok(fresh > 0.4 && fresh < 0.65, 'at first ' + fresh)
    listen(10, '')
    const old = listen(4, 'body-fall')
    assert.ok(old < 0.62 * fresh && old > 0.4 * fresh, `${fresh} and later ${old}`)
    // One more blow, and it is all there again.
    const again = listen(2, 'body-fall', [fx('hurt', p, 'Fire')])
    assert.ok(again > 0.95 * fresh, `${fresh} and again ${again}`)
    p.hp = 100
    delete p.down
    listen(20, '')
  }
  p.held = undefined
  p.hp = 11
  const gasp = listen(4, 'beast-breath')
  listen(12, '')
  assert.ok(listen(4, 'beast-breath') < 0.65 * gasp)
  // Out of breath from running alone, nothing is taken away.
  p.hp = 100
  nerves.reset()
  Object.assign(nerves, { wind: 0.6, lungs: 0.6, breaths: { in: 0, out: 1, relief: 0 } })
  said.length = 0
  pulse.update((t += 1), (k) => clips[k])
  assert.ok(said[0].volume > 0.1, 'running ' + said[0].volume)
  nerves.reset()
})
test('Blood from a kill at arm\u2019s length dries, wears off, and comes off in water', () => {
  const n = new Nerves(), p = body(), s = world(p)
  n.update(s, p, [fx('death', { id: 'z', x: 0.5, z: -1 }, 'shambler')], step)
  assert.ok(n.soak > 0.04 && n.wet > 0.99 && n.stain(p) > 0.06)
  n.update(s, p, [fx('death', { id: 'y', x: 0, z: -20 }, 'shambler')], step)
  assert.ok(n.soak < 0.13)
  for (let i = 0; i < 60 * 50; i++) n.update(s, p, [], step)
  assert.equal(n.wet, 0)
  // A tool in somebody wets it, a firecracker going off beside them does not.
  n.update(s, p, [fx('hit', { id: 'z', x: 0.5, z: -1 }, 'snap')], step)
  assert.equal(n.wet, 0)
  n.update(s, p, [fx('hit', { id: 'z', x: 0.5, z: -1 }, 'torso')], step)
  assert.ok(n.wet > 0.99)
  for (let i = 0; i < 24; i++) n.update(s, p, [fx('death', { id: 'z' + i, x: 0.5, z: -1 }, 'shambler')], step)
  assert.ok(n.soak > 0.99)
  p.y = -0.7
  ;(s as unknown as { water: () => boolean }).water = () => true
  for (let i = 0; i < 60 * 6; i++) n.update(s, p, [], step)
  assert.equal(n.soak, 0)
  assert.equal(n.stain(p), 0)
  // And in the pool, which lies higher than the lake and is no part of it.
  ;(s as unknown as { water: () => boolean }).water = () => false
  Object.assign(p, { x: -2900, y: swimLevel, z: 1200 })
  assert.ok(afloat(p.x, p.z), 'over deep water')
  for (let i = 0; i < 24; i++) n.update(s, p, [fx('death', { id: 'w' + i, x: p.x + 0.5, z: p.z - 1 }, 'shambler')], step)
  // On the walk beside it nothing comes off.
  p.y = swimLevel + 1.2
  for (let i = 0; i < 60 * 6; i++) n.update(s, p, [], step)
  assert.ok(n.soak > 0.95)
  p.y = swimLevel
  for (let i = 0; i < 60 * 6; i++) n.update(s, p, [], step)
  assert.equal(n.soak, 0)
})
test('The one that did it comes to the fallen, the rest keep out of the eye, and the run is left as it was', () => {
  const p = body({ hp: 0 }), by = dead({ x: 0.9, z: -0.3 }), other = dead({ id: 'o', x: 0, z: -0.7 }), late = dead({ id: 'l', hp: 0, x: 0.1, z: 0.1 })
  const s = world(p, [by, other, late]), n = new Nerves()
  const before = JSON.stringify(s.state)
  p.hp = 5
  n.update(s, p, [], step)
  p.hp = 0
  n.update(s, p, [fx('blow', by, 'hit'), fx('hurt', p, 'shambler')], step)
  assert.equal(n.ending?.by, 'z')
  assert.equal(n.ending?.name, 'shambler')
  const cam = new T.PerspectiveCamera(), look = new T.Vector3()
  let black = 0
  for (let i = 0; i < 60 * dying.over; i++) {
    n.update(s, p, [], step)
    cam.position.set(0, 1.62, 0)
    cam.rotation.set(0, 0, 0, 'YXZ')
    n.move(cam, 0, p, flat)
    assert.ok(cam.position.y > 0.2)
    const back = n.stage(s, p)!
    if (n.ending!.t > 0.45) for (const m of [by, other, late]) assert.ok(Math.hypot(m.x, m.z) > 0.85, m.id + ' at ' + Math.hypot(m.x, m.z))
    if (n.ending!.t > 1.6 && n.dark < 1) {
      // In the middle of the view.
      cam.getWorldDirection(look)
      const way = Math.atan2(by.x, -by.z) - Math.atan2(look.x, -look.z)
      assert.ok(Math.abs(way) < 0.15, 'off by ' + way)
    }
    back()
    if (n.dark >= 1) black++
  }
  assert.ok(black > 20)
  p.hp = 0
  assert.equal(JSON.stringify(s.state), before)
})
test('Killed in a shop after a shot, one still looks up at what did it, though by then it has made for the door', async () => {
  const sim = await createSim({
    buildings: [{ id: 'shed', h: 5, p: [[220, -10], [240, -10], [240, 10], [220, 10]] }],
    terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
    water: [], roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
  }, ['p'])
  const s = sim.state, p = s.players.p, room = sim.access.find((a) => a.id === 'shed')!, n = new Nerves()
  Object.assign(s, { zombies: [], vehicles: [], infiltration: false })
  Object.assign(p, { x: room.x, y: room.y, z: room.z + room.d / 2 - 2.5, yaw: 0, hp: 5, inside: room.id })
  sim.spawn({ x: p.x, y: p.y, z: p.z - 1 }, room.id, 'shambler')
  const [m] = s.zombies
  m.alert = 20
  n.update(sim, p, sim.step({}), step)
  for (let i = 0; i < 300 && p.hp > 0; i++) n.update(sim, p, sim.step({}), step)
  assert.equal(n.ending?.by, m.id)
  let left = 0
  while (n.ending!.t < dying.black) {
    n.update(sim, p, sim.step({}), step)
    if (!m.inside) left++
    const before = JSON.stringify(m), back = n.stage(sim, p)!
    if (n.ending!.t > 1.6) assert.ok(m.inside === room.id && Math.hypot(m.x - p.x, m.z - p.z) < 1.6 && Math.abs(m.y - p.y) < 0.3 && !m.climb, 'gone at ' + n.ending!.t)
    back()
    assert.equal(JSON.stringify(m), before)
  }
  assert.ok(left > 30, 'it never left')
})
test('A crawler stays flat and in front, a Gorger comes and is looked in the face, and one shot meanwhile just falls', () => {
  const end = (by: Zombie) => {
    const p = body({ hp: 5 }), s = world(p, [by]), n = new Nerves()
    n.update(s, p, [], step)
    p.hp = 0
    n.update(s, p, [fx('blow', by, 'hit'), fx('hurt', p, by.kind)], step)
    const cam = new T.PerspectiveCamera(), seen: { t: number; y: number; off: number; meal?: string; attack: number; up: number; eye: number }[] = []
    while (n.ending!.t < dying.black) {
      n.update(s, p, [], step)
      cam.position.set(0, 1.62, 0)
      cam.rotation.set(0, 0, 0, 'YXZ')
      n.move(cam, 0, p, flat)
      const back = n.stage(s, p)!
      seen.push({ t: n.ending!.t, y: by.y, off: Math.hypot(by.x, by.z), meal: by.meal, attack: by.attack, up: cam.rotation.x, eye: cam.position.y })
      back()
      if (by.kind === 'drowned') by.y -= 0.01
    }
    return seen
  }
  const low = end(dead({ kind: 'crawler', x: 0, z: -0.8 }))
  assert.ok(low.every((q) => !q.meal && q.off > 0.75))
  assert.ok(low.at(-1)!.attack > 0 && low.at(-1)!.off > 1.2)
  const big = end(dead({ kind: 'gorger', x: 0, z: -3.2 })), last = big.at(-1)!
  assert.ok(Math.abs(big[0].off - 3.2) < 0.05 && Math.abs(last.off - 2.1) < 0.05, `from ${big[0].off} to ${last.off}`)
  const face = last.eye + Math.tan(last.up) * last.off
  assert.ok(face > 1.6 && face < 2.3, 'looks ' + face + ' m up')
  for (let i = 1; i < big.length; i++) assert.ok(Math.abs(big[i].off - big[i - 1].off) < 0.03, 'jumped')
  // The Drowned goes under again by its own rules, and stays to be seen.
  assert.ok(end(dead({ kind: 'drowned', x: 0, y: -1.2, z: -2 })).every((q) => q.y === -1.2))
  assert.ok(end(dead({ hp: 1 })).at(-1)!.meal === 'you')
})
test('One that killed from the pile stands clear of it, and stays down in the face to the end', () => {
  const p = body({ hp: 5 }), by = dead({ x: 0, z: -0.9, pile: 'a' }), s = world(p, [by]), n = new Nerves()
  n.update(s, p, [], step)
  p.hp = 0
  n.update(s, p, [fx('blow', by, 'hit'), fx('hurt', p, 'shambler')], step)
  const back = n.stage(s, p)!
  assert.equal(by.pile, undefined)
  back()
  assert.equal(by.pile, 'a')
  // Whatever its own way of feeding is, it does not rear up while it can be seen.
  const bones = Array.from({ length: 13 }, () => new T.Bone())
  for (let k = 0; k < 40; k++) for (let t = 0; t < 5; t += 0.05) {
    kneel(bones, t, k / 40, true)
    assert.ok(bones[1].rotation.x < -1.05 && Math.abs(bones[2].rotation.x) < 0.1, `reared at ${t}`)
  }
})
test('What hurt long ago is not blamed, and the end of a car is', () => {
  const s = world(body({ hp: 60 }), []), p = s.state.players.p, n = new Nerves()
  const v = { id: 'v', name: 'Sedan', x: 0, y: 0, z: 0, yaw: 0, speed: 0, hp: 20 } as unknown as Vehicle
  s.state.vehicles.push(v)
  n.update(s, p, [fx('hurt', p, 'crawler')], step)
  for (let i = 0; i < 300; i++) n.update(s, p, [], step)
  Object.assign(p, { hp: 0 })
  n.update(s, p, [], step)
  assert.equal(n.ending?.name, '')
  // Up again, into a car, and out of what is left of it.
  Object.assign(p, { hp: 30, vehicle: 'v' })
  n.update(s, p, [], step, v)
  Object.assign(p, { hp: 0, vehicle: '' })
  v.hp = 0
  n.update(s, p, [], step)
  assert.equal(n.ending?.name, 'Wreck')
})
test('A life is timed from when it began, not from when the run did', () => {
  const p = body(), s = world(p), n = new Nerves(), { state } = s
  const live = (ticks: number) => { for (let i = 0; i < ticks; i++) { state.tick++; n.update(s, p, [], step) } }
  state.tick = 3600
  live(60)
  assert.equal(Math.round(n.lived), 61)
  // A friend arrives, and is given the clock of a run 40 minutes old.
  const late = { ...s, puppet: true, state: { ...state, tick: 5 } } as unknown as Simulation
  n.update(late, p, [], step)
  late.state.tick = 40 * 3600
  for (let i = 0; i < 120; i++) { late.state.tick++; n.update(late, p, [], step) }
  assert.ok(n.lived < 3, 'lived ' + n.lived)
  // Died and brought back beside the others.
  p.hp = 0
  late.state.tick++
  n.update(late, p, [], step)
  p.hp = 100
  late.state.tick++
  n.update(late, p, [], step)
  assert.equal(n.lived, 0)
})
test('The last moments pass by themselves, or sooner for a new press', () => {
  const n = new Nerves()
  assert.equal(n.passed(1000, false), false)
  assert.equal(n.passed(3900, false), false)
  assert.equal(n.passed(4200, false), true)
  // A trigger held since the fight does not skip it; letting go and pulling again does.
  assert.equal(n.passed(10000, true), false)
  assert.equal(n.passed(11500, true), false)
  assert.equal(n.passed(11600, false), false)
  assert.equal(n.passed(11700, true), true)
  assert.equal(n.passed(20000, true), false)
  assert.equal(n.passed(20500, true, 20400), false)
  assert.equal(n.passed(21200, true, 21150), true)
  // Back from waiting for friends who never answered: it has been black long enough.
  const p = body({ hp: 0 }), s = world(p), late = new Nerves()
  for (let i = 0; i < 60 * 5; i++) late.update(s, p, [], step)
  assert.equal(late.passed(30000, false), true)
})
test('A car throws its driver forward under the brakes, outward in a turn, and hard in a crash', () => {
  const n = new Nerves(), p = body({ vehicle: 'v' }), s = world(p)
  const v = { id: 'v', name: 'Sedan', x: 0, y: 0, z: 0, yaw: 0, speed: 20, hp: 100 } as unknown as Vehicle
  const run = (ticks: number, each: () => void, events: Sfx[] = []) => {
    let pitch = 0, roll = 0
    for (let i = 0; i < ticks; i++) {
      each()
      n.update(s, p, i ? [] : events, step, v)
      if (Math.abs(n.view.pitch) > Math.abs(pitch)) pitch = n.view.pitch
      if (Math.abs(n.view.roll) > Math.abs(roll)) roll = n.view.roll
    }
    return { pitch, roll }
  }
  run(60, () => {})
  const brakes = run(30, () => (v.speed *= 0.95))
  assert.ok(brakes.pitch < -0.015 && brakes.pitch > -0.09, 'brakes ' + brakes.pitch)
  v.speed = 14
  n.reset()
  run(60, () => {})
  const turn = run(60, () => (v.yaw += 0.012))
  assert.ok(turn.roll > 0.015 && turn.roll < 0.08, 'turn ' + turn.roll)
  run(120, () => {})
  v.speed = -4
  const crash = run(30, () => {}, [{ type: 'crash', id: 'v', name: 'Sedan', x: 0, y: 0, z: 0, gain: 0.8 } as Sfx])
  assert.ok(crash.pitch < -0.05, 'crash ' + crash.pitch)
  assert.ok(n.ring > 0)
})

test('The end of a run says who did it, where, when and how long it lasted', () => {
  const kept = new Map<string, string>()
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) } })
  const run = { tick: 0, hours: 22.5, players: {}, zombies: [], vehicles: [], sectors: [{ name: 'Rainey', x: 900, z: 900 }, { name: 'Congress', x: 5, z: 5 }] }
  const p = body(), sim = { state: run, active: [], lost: () => false, support: () => ({ y: 0 }), water: () => false } as unknown as Simulation
  const of = (minutes: number, kills: number) => {
    run.tick = minutes * 3600
    nerves.reset()
    Object.assign(nerves, { run: undefined })
    nerves.update(sim, p, [], step)
    return epitaph(sim, { ...p, kills } as Player)
  }
  assert.equal(of(0.5, 1).who, 'The infected got you on Congress at 22:30.')
  assert.equal(of(0.4, 1).tally, '1 kill in under a minute.')
  assert.equal(of(12, 30).tally, '30 kills in 12 min.')
  assert.equal(of(5, 4).tally, '4 kills in 5 min. Your longest run is 12 min.')
  assert.equal(of(75, 210).tally, '210 kills in 1 h 15 min. Your longest run yet.')
})
test('Whoever was held for the others, or had a crowd on them, is told so at the end', () => {
  const said = (kind: string, others: number, hold?: object, ago = 1) => {
    const p = body(), m = dead({ kind }), more = Array.from({ length: others }, (_, i) => dead({ id: 'o' + i, z: 1 + i * 0.2 }))
    const s = world(p, [m, ...more])
    Object.assign(s.state, { hours: 21.12, sectors: [{ name: 'Republic Square', x: 0, z: 0 }] })
    nerves.reset()
    Object.assign(nerves, { run: undefined })
    if (hold) p.held = { by: 'z', at: { x: 0, y: 0, z: 0 }, grip: 0, until: 90, ...hold } as Player['held']
    nerves.update(s, p, [], step)
    delete p.held
    for (let i = 0; i < ago * 60; i++) nerves.update(s, p, i < more.length ? [fx('blow', more[i], 'hit'), fx('hurt', p, more[i].kind)] : [], step)
    p.hp = 0
    nerves.update(s, p, [fx('blow', m, 'hit'), fx('hurt', p, kind)], step)
    return epitaph(s, p).who.replace(' at Republic Square at 21:07.', '')
  }
  assert.equal(said('runner', 2, {}), 'A runner held you for the others')
  assert.equal(said('shambler', 1, {}), 'A shambler held you for the others')
  assert.equal(said('runner', 0, {}), 'A runner got you', 'there were no others')
  assert.equal(said('runner', 2, {}, 4), 'A runner got you', 'that was a while ago')
  assert.equal(said('shambler', 3), 'A crowd got you')
  assert.equal(said('runner', 3), 'A pack of runners got you')
  assert.equal(said('shambler', 2), 'A shambler got you')
  // The Spire's hold is its own, and so is what is said of it.
  assert.equal(said('spire', 5, {}), 'The Spire got you')
  assert.equal(said('spire', 2, { ledge: 1 }), 'The Spire got you')
  nerves.reset()
})
test('Every district reads as a place in the sentence', () => {
  const said = (name: string) => epitaph({ state: { tick: 0, hours: 1, sectors: [{ name, x: 0, z: 0 }] } } as never, { x: 0, z: 0, kills: 0 } as never).who
  assert.equal(said('Capitol'), 'The infected got you at the Capitol at 01:00.')
  assert.equal(said('Warehouse'), 'The infected got you in the Warehouse District at 01:00.')
  assert.equal(said('SoCo'), 'The infected got you in SoCo at 01:00.')
})
