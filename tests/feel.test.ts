import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { createSim, weapons, type Command, type Player, type Sfx } from '../src/sim'
import { feelOf, feels, kick, legless, scatter, settle, sightLine } from '../src/recoil'
import { rocketLauncher } from '../src/launchers'
import { beats, kinds, reload, strokes } from '../src/reloads'
import { Hands } from '../src/hands'
import { Swing, styles } from '../src/strikes'
import { Puffs, caps, glow, look } from '../src/puffs'
import { Scars, scarCaps } from '../src/scars'
import { Litter, caseCaps, chip } from '../src/litter'
import { Bowstring, Chain } from '../src/flex'
import { sights } from '../src/sights'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[20, 15], [40, 15], [40, 35], [20, 35]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup(name: string, ammo = 9) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, slot: 0, cooldown: 0, reload: 0 })
  p.gear = [{ name, ammo, reserve: 90 }]
  const step = (n: number, c: Command = {}) => {
    const events: Sfx[] = []
    for (let i = 0; i < n; i++) events.push(...sim.step({ one: { yaw: 0, pitch: 0, ...c } }))
    return events
  }
  const body = (z: number, more = {}) => Object.assign(sim.spawn({ x: 0, y: 4, z }), { kind: 'shambler', hp: 100, alert: 9 }, more)
  return { sim, s, p, step, body }
}

test('every weapon has a feel, and every gun sights to bring up', () => {
  for (const name of Object.keys(weapons)) assert.ok(feels[name], name)
  for (const name of Object.keys(kinds)) assert.ok(sights[name], name)
})

test('a shot lifts the view, a string climbs, and it comes back down on its own', async () => {
  const { p, step } = await setup('Rifle', 30)
  step(1, { fire: true, aim: true })
  const one = sightLine(p).pitch
  assert.ok(one > 0.004 && one < 0.02)
  let held = 0
  for (let i = 0; i < 60; i++) {
    step(1, { fire: true, aim: true })
    held = Math.max(held, sightLine(p).pitch)
  }
  assert.ok(held > one * 1.4 && held < 0.09, String(held))
  step(120)
  assert.equal(p.recoil, undefined)
})

test('scatter grows with movement and fire and closes down on the sights', async () => {
  const { p } = await setup('Rifle')
  p.aim = false
  const hip = scatter(p)
  p.speed = 4.6
  const walking = scatter(p)
  p.recoil = { up: 0, side: 0, heat: 1.5 }
  const spraying = scatter(p)
  Object.assign(p, { aim: true, speed: 0 })
  delete p.recoil
  assert.ok(scatter(p) < hip / 4 && hip < walking && walking < spraying)
})

test('the same commands give the same shots', async () => {
  const run = async () => {
    const { s, step, body } = await setup('Rifle', 30)
    body(70)
    step(90, { fire: true })
    return JSON.stringify([s.players.one, s.zombies, s.shots])
  }
  assert.equal(await run(), await run())
})

test('a blow lands at its contact time, not when the button goes down', async () => {
  for (const name of ['Machete', 'Sledgehammer']) {
    const { step, body } = await setup(name)
    const m = body(98.6, { hp: 1000 })
    const wait = Math.floor(feelOf(name).contact * 60)
    const early = step(wait - 1, { fire: true })
    assert.ok(early.some((e) => e.type === 'shot') && m.hp === 1000, name)
    step(4)
    assert.ok(m.hp < 1000, name)
  }
})

test('heavy hits throw a walker back and off balance; a Gorger does not notice', async () => {
  const { step, body, p } = await setup('Shotgun')
  const m = body(96, { hp: 5000 }), at = m.z
  step(1, { fire: true, aim: true })
  step(4)
  assert.ok(m.stun! > 0.2)
  step(20)
  assert.ok(at - m.z > 0.25, 'driven back ' + (at - m.z))
  const big = body(92, { kind: 'gorger', hp: 5000 })
  m.hp = 0
  p.cooldown = 0
  step(1, { fire: true, aim: true })
  step(6)
  assert.ok(!big.stun && !big.shove)
})

test('legs shot away leave it crawling', async () => {
  const { step, body, p } = await setup('Rifle', 30)
  const m = body(94, { hp: 5000, climb: 1e9 })
  const pitch = -Math.atan2(1.62 - 0.4, 6)
  for (let i = 0; i < 12 && m.kind !== 'crawler'; i++) {
    Object.assign(p, { cooldown: 0 })
    delete p.recoil
    step(1, { fire: true, aim: true, pitch })
    step(8, { aim: true, pitch })
  }
  assert.equal(m.kind, 'crawler')
  assert.ok(m.legs! >= legless)
})

test('the last bottle stays in the hand until it is thrown, then leaves a burning pool', async () => {
  const { s, p, step } = await setup('Molotov', 1)
  p.gear = [{ name: 'Molotov', ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 9, reserve: 9 }]
  step(1, { fire: true, pitch: -0.3 })
  assert.equal(p.gear[p.slot].name, 'Molotov')
  const events = step(120, { pitch: -0.3 })
  assert.ok(events.some((e) => e.type === 'blast' && e.name === 'Molotov'))
  assert.deepEqual(p.gear.map((g) => g.name), ['Pistol'])
  assert.equal(s.fires?.length, 1)
  step(400)
  assert.equal(s.fires?.length ?? 0, 0)
})

test('every reload runs its course: the hand goes out, and all is back in place at the end', () => {
  const well = { x: 0, y: -0.1, z: -0.12, slant: 0.18 }
  for (const [name, kind] of Object.entries(kinds))
    for (const empty of [true, false]) {
      const job = (u: number) => reload(kind, { u, time: weapons[name].reload, empty, rounds: 4, well, long: true, has: () => true })
      let far = 0, last = job(0)
      for (let u = 0; u <= 1.0001; u += 1 / 240) {
        const w = job(Math.min(1, u))
        for (const m of [w.gun, w.left, w.right, ...w.parts.values()])
          for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const) assert.ok(Number.isFinite(m[k]) && Math.abs(m[k]) < 3, name)
        // Nothing jumps from one drawn frame to the next. A tube is swung about at
        // up to 3 metres a second.
        const most = Math.max(0.02, (3 * weapons[name].reload) / 240)
        assert.ok(Math.hypot(w.gun.x - last.gun.x, w.gun.y - last.gun.y, w.gun.z - last.gun.z) < most, name + ' ' + u)
        far = Math.max(far, w.leftFree, w.rightFree)
        last = w
      }
      assert.equal(far, 1, name)
      if (kind !== 'gate') assert.ok(Math.hypot(last.gun.x, last.gun.y, last.gun.z, last.gun.rx, last.gun.rz) < 1e-6, name)
      for (const m of last.parts.values()) assert.ok(!m.hide && Math.hypot(m.x, m.y, m.z, m.rx) < 1e-6, name)
      const at = beats[kind]({ empty }).map((b) => b[0])
      assert.deepEqual(at, [...at].sort((a, b) => a - b))
    }
  for (const [name, s] of Object.entries(strokes)) assert.ok(s.to <= weapons[name].delay + 0.02, name + ' is ready before it can fire')
})

test('a spent tube is let go before the next thing comes up, and handed on once', () => {
  const hands = new Hands(), h = hands.handling
  const p = { id: 'p', gear: [{ name: rocketLauncher, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 5, reserve: 5 }], slot: 0, hp: 100, speed: 0, yaw: 0, reload: 0, cooldown: 0, aim: true } as unknown as Player
  for (let i = 0; i < 60; i++) hands.update(p, 1 / 60, [])
  assert.ok(h.aim === 1 && !h.work.parts.get('load')?.hide)
  p.gear[0].ammo = 0
  let loose = 0, tossed = 0, away = 0, aimed = 0
  for (let t = 0; t < 1.6; t += 1 / 60) {
    // As the rules do it: gone from the bag once its delay is over.
    if (t > weapons[rocketLauncher].delay && p.gear.length > 1) p.gear.shift()
    hands.update(p, 1 / 60, t ? [] : [{ type: 'shot', id: 'p', name: rocketLauncher, x: 0, y: 0, z: 0 }])
    if (h.name === rocketLauncher) assert.ok(h.work.parts.get('load')?.hide, 'the round is out of it')
    // The sights stay on what it was fired at until it has struck, and nothing
    // crosses the middle of the view on the way down.
    if (h.name === rocketLauncher) {
      if (h.aim === 1) aimed = t
      hands.updateWorldMatrix(true, false)
      const mouth = hands.localToWorld(hands.muzzle.clone())
      if (t > 0.6) assert.ok(mouth.z > 0 || mouth.y < 0.12 * mouth.z, `${t}: ${mouth.toArray()}`)
    }
    if (h.loose) {
      loose++
      away = Math.max(away, h.loose.position.length())
    }
    if (h.tossed) {
      tossed++
      assert.equal(h.tossed.name, rocketLauncher)
      assert.ok(h.tossed.out.length() > 1.5)
    }
  }
  assert.ok(aimed > 0.4 && aimed < 0.5, `${aimed} s`)
  assert.ok(loose > 5 && away > 0.12, `${loose} frames, ${away} m`)
  assert.equal(tossed, 1)
  assert.ok(!h.loose && h.name === 'Pistol')
})

test('the next rocket stays in the hand that brings it until it is in the tube', () => {
  const well = { x: 0, y: 0.075, z: 0.69, slant: 0 }, turn = new T.Quaternion(), e = new T.Euler()
  let held = 0, was = 9
  for (let u = 0; u <= 1; u += 1 / 240) {
    const { round, left, parts } = reload('rear', { u, time: 4.2, empty: true, rounds: 1, well, long: true, has: () => true })
    // Either in the hand or in the tube, never both and never neither once it is there.
    assert.ok(!round || parts.get('load')?.hide, String(u))
    if (u > 0.62) assert.ok(!round && !parts.get('load')?.hide, String(u))
    if (!round || u > 0.46) continue
    const way = new T.Vector3(0, 0, 1).applyQuaternion(turn.setFromEuler(e.set(round.rx, round.ry, round.rz, 'YXZ')))
    // The middle of the closed fist, on the line through the rocket.
    const palm = new T.Vector3(left.x - round.x, left.y - 0.07 - round.y, left.z - round.z)
    assert.ok(palm.distanceTo(way.multiplyScalar(palm.dot(way))) < 0.004, `${u}: ${palm.toArray()}`)
    held++
    if (u > 0.35) assert.ok(round.z <= was + 1e-9 && Math.hypot(round.x, round.y - well.y) < 1e-6, `${u}: straight in`)
    was = round.z
  }
  assert.ok(held > 60)
})

test('swings wind up, meet at the contact time and stop short on a hit', () => {
  for (const name of Object.keys(styles)) {
    const s = new Swing(name, weapons[name].delay), at = () => s.update(1 / 120).pos.clone()
    s.begin()
    const { contact } = feelOf(name)
    let now = at()
    while (s.past < 0) now = at()
    assert.ok(now.z < -0.48, name + ' reaches out')
    s.connect()
    const held = at()
    assert.ok(at().distanceTo(held) < 1e-9, name + ' bites')
    for (let i = 0; i < 400; i++) now = at()
    assert.ok(now.distanceTo(s.rest.pos) < 1e-6 && !s.active, name)
    assert.ok(contact < weapons[name].delay)
  }
})

test('the pools never pass their caps, at any quality, however much is asked', () => {
  const camera = new T.PerspectiveCamera(70, 1.6, 0.05, 1000)
  const puffs = new Puffs(), scars = new Scars(), litter = new Litter(chip(), new T.MeshBasicMaterial(), caseCaps, true)
  for (const q of [3, 2, 1, 0]) {
    for (const pool of [puffs, scars, litter]) pool.setQuality(q)
    for (let i = 0; i < 3000; i++) {
      puffs.emit(0xffffff, { x: i % 7, y: 1, z: -5, size: 0.4, life: 5, look: look.smoke })
      scars.stamp(0xffffff, { x: i, size: 1 })
      litter.toss(new T.Vector3(0, 1, 0), new T.Vector3(1, 2, 0), 0xffffff, 0.02, 0, 9)
    }
    for (let i = 0; i < 900; i++) puffs.now(0xffffff, { size: 1, look: look.glow, mode: glow })
    puffs.update(1 / 60, camera)
    scars.update(1 / 60)
    litter.update(1 / 60)
    assert.ok(puffs.live <= caps[q] && puffs.geometry.instanceCount <= caps[q] + 250)
    assert.ok(scars.count <= scarCaps[q] && litter.count <= caseCaps[q])
  }
  for (const a of ['at', 'tint', 'along', 'kind']) assert.ok(puffs.geometry.getAttribute(a).array.every(Number.isFinite))
})

test('smoke that would fill the screen is thinned to a budget', () => {
  const camera = new T.PerspectiveCamera(70, 1.6, 0.05, 1000), puffs = new Puffs()
  puffs.setQuality(0)
  for (let i = 0; i < 100; i++) puffs.emit(0xffffff, { z: -2, size: 3, life: 5, look: look.smoke })
  puffs.update(1 / 60, camera)
  assert.ok(puffs.geometry.instanceCount < 12, String(puffs.geometry.instanceCount))
})

test('a case bounces, comes to rest on its side and is heard once', () => {
  let heard = 0
  const cases = new Litter(chip(), new T.MeshBasicMaterial(), caseCaps, true, () => heard++)
  const b = cases.toss(new T.Vector3(0, 1.4, 0), new T.Vector3(1.5, 2, 0), 0xffffff, new T.Vector3(0.01, 0.01, 0.02), 0, 12)
  for (let i = 0; i < 300; i++) cases.update(1 / 60)
  assert.equal(heard, 1)
  assert.ok(b.rest && b.p.y < 0.01 && b.p.x > 0.5)
  assert.ok(Math.abs(new T.Vector3(0, 0, 1).applyQuaternion(b.q).y) < 1e-6)
})

test('a string bends at its nock only, and a chain keeps its length going round', () => {
  const line = (n: number, f: (k: number) => [number, number, number]) =>
    new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => f(i / (n - 1))).flat()), 3)))
  const string = line(41, (k) => [0, -0.4 + 0.8 * k, 0.19])
  new Bowstring(string, 1, 0, 0.4).move(0.3)
  const p = string.geometry.getAttribute('position')
  assert.ok(Math.abs(p.getZ(20) - 0.49) < 1e-6 && Math.abs(p.getZ(0) - 0.19) < 1e-6 && Math.abs(p.getZ(40) - 0.19) < 1e-6)
  const r = 0.04, top = line(30, (k) => [0, 0.02 + r, -0.3 - 0.39 * k]), chain = new Chain(top, -0.26, -0.69, 0.02, r)
  for (const run of [0, 0.1, 0.5, 0.9, 7.3]) {
    chain.move(run)
    const q = top.geometry.getAttribute('position')
    for (let i = 0; i < q.count; i++) {
      const z = Math.max(-0.69, Math.min(-0.26, q.getZ(i)))
      assert.ok(Math.abs(Math.hypot(q.getY(i) - 0.02, q.getZ(i) - z) - r) < 1e-5)
    }
  }
})

test('a heavy tool drops an ordinary body in one blow, wherever it lands', () => {
  const ordinary = 90
  for (const name of ['Fire axe', 'Sledgehammer']) assert.ok(weapons[name].damage * 0.8 >= ordinary, name + ' to the legs')
})

test('the rifle is tight for the first shots and opens up when held down from the hip', () => {
  const p = { id: 'p', speed: 0, vy: 0, aim: false, gear: [{ name: 'Rifle', ammo: 30, reserve: 90 }], slot: 0 } as unknown as Player
  const first = scatter(p)
  for (let i = 0; i < 12; i++) {
    kick(p, 'Rifle', [0.5, 0.5])
    for (let k = 0; k < 7; k++) settle(p, 1 / 60)
  }
  assert.ok(first < 0.015 && scatter(p) > first * 2.5, 'from the hip')
  p.aim = true
  assert.ok(scatter(p) < 0.006, 'down the sights')
})

test('the saw leaves its bar in view, and the lever-action turns its gate to the eye', () => {
  const h = new Hands(), at = new T.Vector3()
  const hold = (name: string, more: object) => {
    const p = { id: 'p', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, speed: 0, hp: 100, vehicle: '', aim: false, reload: 0, gear: [{ name, ammo: 3, reserve: 9 }], slot: 0 } as unknown as Player
    for (let i = 0; i < 60; i++) h.update(p, 1 / 60, [])
    Object.assign(p, more)
    for (let i = 0; i < 30; i++) h.update(p, 1 / 60, [])
    h.updateMatrixWorld(true)
  }
  hold('Chainsaw', {})
  // The bar's middle is left of and above the hand on the front handle.
  const bar = h.localToWorld(new T.Vector3(0.05, 0.02, -0.5)).clone(), hand = h.localToWorld(at.set(-0.014, 0.137, -0.217)).clone()
  assert.ok(bar.x / -bar.z < hand.x / -hand.z - 0.15 && bar.y / -bar.z > hand.y / -hand.z)
  hold('Lever-action', { reload: 0.3 })
  // The receiver's right side is turned to the eye, not away from it.
  const side = at.set(1, 0, 0).transformDirection(h.matrixWorld)
  const eye = h.localToWorld(new T.Vector3(0.02, 0.01, -0.11)).negate().normalize()
  assert.ok(side.dot(eye) > 0.1, 'gate ' + side.dot(eye))
})
