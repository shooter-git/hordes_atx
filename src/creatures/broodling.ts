// A Brood's crawler as drawn: on its hands and the ends of its own ribs, over
// the floor, up the wall and out along the web. The moves are chosen in
// src/creatures/broodlingMind.ts; see docs/brood.md.
import * as T from 'three'
import { blowAt, period } from '../attacks'
import type { Access, Zombie } from '../sim'
import { Body, type Anatomy } from './body'
import { broodlingMoves } from './broodlingMind'
import { nest } from './broodMind'
import { compile, mix, type ClipSpec, type Pose } from './clip'
import type { CreatureView, Scene } from './menagerie'
import type { Model } from './model'

const stand: Pose = { body: [0, 0, 0], chest: [4, 0, 0], neck: [6, 0, 0], head: [2, 0, 0], jaw: [-6, 0, 0], leg0: [0, 0, 0], leg1: [0, 0, 0], leg2: [0, 0, 0], leg3: [0, 0, 0], tailA: [0, 0, 0], tailB: [0, 0, 0] }
const p = (...more: Pose[]) => {
  const pose = mix(stand, ...more)
  // Sculpted with the jaw thirty-eight degrees open; the poses count from nearly shut.
  const jaw = pose.jaw as readonly number[] | undefined
  return jaw ? { ...pose, jaw: [26 + jaw[0] * 1.1, jaw[1], jaw[2]] as [number, number, number] } : pose
}
// The rib legs fold up over the back, or curl under it.
const legs = (lift: number, sweep = 0): Pose => ({ leg0: [0, -sweep, lift], leg1: [0, sweep, lift], leg2: [0, sweep, -lift], leg3: [0, -sweep, -lift] })
const specs: Record<string, ClipSpec> = {
  // Out of its mother folded in half, and it opens a joint at a time, too fast between and too still after.
  unfold: {
    time: 1.6,
    keys: [
      [0, p(legs(-62), { 'body:at': [0, -0.24, 0.1], body: [34, 0, 20], chest: [-74, 0, 0], neck: [-50, 0, 0], head: [-40, 0, 0], jaw: [0, 0, 0], tailA: [60, 0, 0] })],
      [0.3, p(legs(-56), { 'body:at': [0, -0.24, 0], body: [20, 0, 14], chest: [-70, 0, 0], neck: [-46, 0, 0], head: [-38, 20, 0], tailA: [40, 0, 0] })],
      [0.42, p({ leg0: [0, 10, 24], leg1: [0, 0, -50], leg2: [0, 0, 50], leg3: [0, 0, 40], 'body:at': [0, -0.2, 0], body: [8, 0, -12], chest: [-56, 0, 0], neck: [-40, 0, 0], head: [-30, -10, 0] })],
      [0.62, p({ leg0: [0, 6, 10], leg1: [0, 0, -40], leg2: [0, -8, -28], leg3: [0, 0, 30], 'body:at': [0, -0.16, 0], body: [4, 0, 8], chest: [-40, 0, 0], neck: [-40, 0, 0], head: [-30, 14, 0] })],
      [0.8, p(legs(4, 6), { 'body:at': [0, -0.08, 0], body: [0, 0, 0], chest: [-30, 0, 0], neck: [-34, 0, 0], head: [-30, 0, 0] })],
      [1.12, p({ 'body:at': [0, -0.04, 0], chest: [-14, 0, 0], neck: [-30, 0, 0], head: [-30, 0, 0] })],
      [1.22, p({ chest: [14, 0, 0], neck: [20, 0, 0], head: [20, 0, 24], jaw: [-52, 0, 0] })],
      [1.6, p({ chest: [6, 0, 0], neck: [10, 0, 0], head: [4, 0, 8], jaw: [-20, 0, 0] })],
    ],
  },
  idle: {
    time: 3.2, loop: true,
    keys: [
      [0, p({ 'body:at': [0, 0, 0], head: [2, 0, -14] })],
      [1.1, p({ 'body:at': [0, -0.03, 0], chest: [8, 0, 0], head: [6, 0, 18], jaw: [-20, 0, 0] })],
      [1.24, p({ 'body:at': [0, -0.03, 0], chest: [8, 0, 0], head: [4, 16, -22], jaw: [-8, 0, 0] })],
      [3.2, p({ 'body:at': [0, 0, 0], head: [2, 0, -14] })],
    ],
  },
  // A gallop on four rib-ends under two hands, the spine whipping behind.
  run: {
    time: 0.62, loop: true,
    keys: [
      [0, p({ 'body:at': [0, 0.02, 0], body: [4, 0, 3], chest: [-4, 0, 4], leg0: [0, 34, 0], leg1: [0, -22, 14], leg2: [0, 26, -14], leg3: [0, -30, 0], tailA: [0, 18, 0], tailB: [0, -26, 0], jaw: [-16, 0, 0] })],
      [0.155, p({ 'body:at': [0, 0.06, 0], body: [-2, 0, 0], chest: [6, 0, 0], leg0: [0, 4, 20], leg1: [0, 6, 0], leg2: [0, -4, 0], leg3: [0, -4, -20], tailA: [6, 0, 0], tailB: [4, 0, 0], jaw: [-26, 0, 0] })],
      [0.31, p({ 'body:at': [0, 0.02, 0], body: [4, 0, -3], chest: [-4, 0, -4], leg0: [0, -26, 14], leg1: [0, 30, 0], leg2: [0, -34, 0], leg3: [0, 22, -14], tailA: [0, -18, 0], tailB: [0, 26, 0], jaw: [-16, 0, 0] })],
      [0.465, p({ 'body:at': [0, 0.06, 0], body: [-2, 0, 0], chest: [6, 0, 0], leg0: [0, 4, 0], leg1: [0, 4, 20], leg2: [0, -4, -20], leg3: [0, -6, 0], tailA: [6, 0, 0], tailB: [4, 0, 0], jaw: [-26, 0, 0] })],
      [0.62, p({ 'body:at': [0, 0.02, 0], body: [4, 0, 3], chest: [-4, 0, 4], leg0: [0, 34, 0], leg1: [0, -22, 14], leg2: [0, 26, -14], leg3: [0, -30, 0], tailA: [0, 18, 0], tailB: [0, -26, 0], jaw: [-16, 0, 0] })],
    ],
  },
  // From the web by its ribs, chest and arms let down, the face turned the right way up to look at you.
  hang: {
    time: 4.4, loop: true,
    keys: [
      [0, p(legs(6), { body: [22, 0, 3], chest: [46, 0, 0], neck: [20, 0, 0], head: [10, 0, 0], upperR: [70, 0, 20], foreR: [40, 0, 0], upperL: [64, 0, -16], foreL: [46, 0, 0], tailA: [30, 0, 0] })],
      [2.2, p(legs(6), { body: [22, 0, -3], chest: [50, 0, 4], neck: [20, 0, 0], head: [10, 0, 34], upperR: [64, 0, 22], foreR: [48, 0, 0], upperL: [72, 0, -14], foreL: [38, 0, 0], tailA: [34, 0, 6], jaw: [-18, 0, 0] })],
      [4.4, p(legs(6), { body: [22, 0, 3], chest: [46, 0, 0], neck: [20, 0, 0], head: [10, 0, 0], upperR: [70, 0, 20], foreR: [40, 0, 0], upperL: [64, 0, -16], foreL: [46, 0, 0], tailA: [30, 0, 0] })],
    ],
  },
  shake: {
    time: 0.9,
    keys: [
      [0, p(legs(6), { body: [22, 0, 0], chest: [48, 0, 0], neck: [20, 0, 0], upperR: [70, 0, 20], foreR: [40, 0, 0], upperL: [66, 0, -16], foreL: [46, 0, 0] })],
      [0.12, p({ leg0: [0, 20, 60], leg1: [0, 0, 6], leg2: [0, 0, -6], leg3: [0, 0, -6], body: [20, 0, 16], chest: [54, 10, 0], neck: [24, 0, 0], jaw: [-50, 0, 0], upperR: [90, 0, 50], foreR: [10, 0, 0], upperL: [86, 0, -46], foreL: [14, 0, 0] })],
      [0.45, p({ leg0: [0, 20, 66], leg1: [0, 0, 6], leg2: [0, 0, -6], leg3: [0, -14, -60], body: [18, 0, -8], chest: [58, -10, 0], neck: [26, 0, 0], jaw: [-56, 0, 0], upperR: [96, 0, 56], foreR: [6, 0, 0], upperL: [92, 0, -54], foreL: [8, 0, 0] })],
      [0.9, p({ leg0: [0, 20, 70], leg1: [0, 10, 40], leg2: [0, 0, -10], leg3: [0, -14, -66], body: [10, 0, -20], chest: [60, 0, 0], neck: [26, 0, 0], jaw: [-60, 0, 0], upperR: [100, 0, 60], foreR: [4, 0, 0], upperL: [96, 0, -58], foreL: [6, 0, 0] })],
    ],
  },
  fall: { time: 0.4, keys: [[0, p(legs(60, 20), { chest: [30, 0, 0], neck: [20, 0, 0], jaw: [-60, 0, 0], upperR: [80, 0, 50], upperL: [80, 0, -50] })], [0.4, p(legs(24, 30), { chest: [10, 0, 0], neck: [24, 0, 0], jaw: [-60, 0, 0], upperR: [30, 0, 30], upperL: [30, 0, -30] })]] },
  land: {
    time: 0.7,
    keys: [
      [0, p(legs(24, 30), { chest: [6, 0, 0], jaw: [-60, 0, 0] })],
      [0.1, p(legs(40, 34), { 'body:at': [0, -0.25, 0], chest: [-14, 0, 0], neck: [20, 0, 0], jaw: [-20, 0, 0] })],
      [0.42, p(legs(8, 10), { 'body:at': [0, 0.03, 0], chest: [12, 0, 0], neck: [12, 0, 0], jaw: [-44, 0, 0] })],
      [0.7, p()],
    ],
  },
  // The ribs close on it, as they would on a spider.
  'die-curl': {
    time: 1.4,
    keys: [
      [0, p({ jaw: [-50, 0, 0] })],
      [0.16, p(legs(46, 20), { 'body:at': [0, -0.06, 0], chest: [26, 0, 10], neck: [26, 0, 0], head: [20, 0, 20], jaw: [-60, 0, 0] })],
      [0.55, p(legs(-20), { 'body:at': [0, -0.26, 0], body: [0, 0, 40], chest: [-10, 0, 14], neck: [-20, 0, 0], jaw: [-26, 0, 0] })],
      [1.4, p(legs(-66), { 'body:at': [0.05, -0.28, 0], body: [0, 0, 74], chest: [-34, 0, 10], neck: [-34, 0, 0], head: [-24, 0, 14], jaw: [-30, 0, 0], tailA: [-24, 0, 0] })],
    ],
  },
}

const chain = [['neck', 0.45], ['head', 0.55]] as const
const v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  basis = new T.Matrix4(),
  ahead = new T.Vector3(),
  up = new T.Vector3(),
  right = new T.Vector3()
let anatomy: Anatomy | undefined
function build(model: Model): Anatomy {
  const names = model.forms.get('whole')!.bones.map((b) => b.name)
  return {
    limbs: [
      { name: 'R', bones: ['upperR', 'foreR', 'handR'], sole: [0, 0.01, -0.05], bend: [1, 0.5, 0.35], beat: 0, stand: [0.34, -0.52] },
      { name: 'L', bones: ['upperL', 'foreL', 'handL'], sole: [0, 0.01, -0.05], bend: [-1, 0.5, 0.35], beat: 0.5, stand: [-0.34, -0.46] },
    ],
    gait: { stride: [0.6, 1.15], speed: [0.8, 2.6], swing: [0.36, 0.46], lift: [0.12, 0.22] },
    sways: [{ bone: 'tailB', tip: [0, -0.06, 0.44], spring: 60, damp: 5 }],
    clips: new Map(Object.entries(specs).map(([n, s]) => [n, compile(s, names, 'broodling ' + n)])),
  }
}

export class BroodlingView implements CreatureView {
  readonly object = new T.Group()
  private readonly body: Body
  private readonly was = new T.Vector3()
  private readonly turn = new T.Quaternion()
  private readonly velocity = new T.Vector3()
  private yaw = 0
  private known = false
  private wet = 1
  private beat = Math.random() * 9
  constructor(model: Model, m: Zombie) {
    this.body = new Body(model, 'whole', (anatomy ??= build(model)))
    this.object.add(this.body.object)
    // No two came out the same size.
    this.body.object.scale.setScalar(0.94 + 0.16 * (((m.beast?.seed ?? 0) % 100) / 100))
    if (m.speed || m.attack) this.wet = 0.6
  }
  update(m: Zombie, s: Scene) {
    const { rig, skin } = this.body,
      o = this.body.object,
      b = m.beast,
      dt = s.dt,
      dead = m.hp <= 0
    const move = b ? (broodlingMoves[b.move]?.name ?? 'hunt') : 'hunt'
    if (!this.known) {
      this.was.set(m.x, m.y, m.z)
      this.yaw = m.yaw
    }
    this.velocity.set(m.x - this.was.x, m.y - this.was.y, m.z - this.was.z).divideScalar(Math.max(dt, 1e-3))
    if (this.velocity.length() > 16) this.velocity.set(0, 0, 0)
    this.was.set(m.x, m.y, m.z)
    const speed = this.velocity.length()
    this.beat += dt
    // Which way is down for it: the floor, a wall, or the web overhead.
    const room = m.inside ? this.room(m, s) : undefined
    const climbing = !dead && !!room && (move === 'climb' || move === 'hang' || move === 'shake')
    const floor = s.floor(m)
    let face: 'floor' | 'wall' | 'web' = 'floor'
    if (climbing) face = m.y >= room!.y + nest.ceiling - 0.66 ? 'web' : m.y > floor + 0.06 ? 'wall' : 'floor'
    const spin = Math.atan2(Math.sin(m.yaw - this.yaw), Math.cos(m.yaw - this.yaw))
    this.yaw += spin * Math.min(1, dt * 11)
    ahead.set(Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    up.set(0, 1, 0)
    v.set(m.x, m.y, m.z)
    if (face === 'wall') {
      const side = Math.sign(m.x - room!.x) || 1
      up.set(-side, 0, 0)
      ahead.set(0, 1, 0)
      v.x = room!.x + side * (room!.w / 2 - 0.22)
    } else if (face === 'web') {
      up.set(0, -1, 0)
      v.y = room!.y + nest.ceiling - 0.05
    } else if (!m.inside && !dead) v.y = Math.abs(floor - m.y) < 0.6 ? floor : m.y
    else if (dead) v.y += (floor - v.y) * Math.min(1, m.dead * 6)
    right.crossVectors(ahead, up).normalize()
    q.setFromRotationMatrix(basis.makeBasis(right, up, w.copy(ahead).negate()))
    if (!this.known) this.turn.copy(q)
    this.turn.slerp(q, Math.min(1, dt * (move === 'fall' ? 13 : 8)))
    o.quaternion.copy(this.turn)
    o.position.copy(v)
    o.updateMatrixWorld(true)
    const far = o.position.distanceTo(s.eye)
    this.body.detail(far > (s.quality > 1 ? 20 : 12) ? 2 : far > (s.quality > 1 ? 6 : 3.5) || !s.quality ? 1 : 0)

    let clip = 'idle'
    if (dead) clip = 'die-curl'
    else if (move === 'climb' || move === 'hunt') clip = speed > 0.35 ? 'run' : 'idle'
    else clip = move
    if (rig.playing !== clip) rig.play(clip, clip === 'run' || clip === 'idle' ? 0.16 : 0.09, dead && !this.known ? 9 : 0)
    if (clip === 'run') rig.time += dt * (Math.max(0.5, speed / 2.1) - 1)
    else if (b && !dead && clip === move && clip !== 'hang') rig.time = Math.max(rig.time, b.t - dt)
    const arms = clip === 'run' || clip === 'idle' || clip === 'land' || clip === 'unfold' ? 1 : 0
    // The ordinary walker's attack: it rears on one hand, the other drawn up
    // and its jaw dropping, then rakes down as the blow lands.
    const into = !dead && m.attack > 0 ? period(m.kind) - m.attack : 0,
      at = blowAt(m),
      down = T.MathUtils.smoothstep(into, at - 0.13, at),
      rear = into ? T.MathUtils.smoothstep(into, 0, at * 0.65) * (1 - down) : 0,
      rake = down * (1 - T.MathUtils.smoothstep(into, at + 0.12, period(m.kind)))
    rig.plant('R', rear + rake > 0.15 ? 0 : arms)
    rig.plant('L', arms)
    if (rear + rake) {
      rig.tilt('jaw', -34 * rear - 52 * rake, 0, 0)
      rig.tilt('chest', 26 * rear - 8 * rake, 0, 0)
      rig.tilt('neck', 10 * rear + 14 * rake, 0, 0)
      rig.tilt('upperR', 118 * rear + 52 * rake, 0, 30 * rear)
      rig.tilt('foreR', 24 * rear, 0, 0)
    }
    if (m.hit > 0.14 && !dead) rig.jolt('chest', 3 * (Math.random() - 0.2), 4 * (Math.random() - 0.5), 4 * (Math.random() - 0.5))
    // It cannot keep its head still: it shivers, stops, shivers.
    const tic = Math.max(0, Math.sin(this.beat * 1.9 + ((b?.seed ?? 0) % 7))) ** 8
    if (!dead) rig.tilt('head', 0, 9 * tic * Math.sin(this.beat * 41), 7 * tic * Math.sin(this.beat * 33))
    const wall = v.x
    rig.update(o, dt, this.velocity, spin / Math.max(dt, 1e-3) / 8, (at) => {
      if (face === 'wall') at.x = wall
      else if (face === 'web') at.y = room!.y + nest.ceiling - 0.05
      else at.y = s.floor({ x: at.x, y: at.y + 0.4, z: at.z })
    }, far > 40)
    const prey = b?.aim ? (s.sim.state.players[b.aim] ?? s.player) : s.player
    const see = !dead && prey.inside === m.inside && clip !== 'unfold' && far < 40
    rig.face(chain, see ? (prey.id === s.player.id ? v.copy(s.eye) : v.set(prey.x, prey.y + 1.5, prey.z)) : undefined, dt, [80, 60], 260, clip === 'run' ? 0.7 : 1)
    rig.settle()

    if (b) for (let i = 0; i < 8; i++) skin.wound.value[i] = b.wounds[i] ?? 0
    // Born wet; the street dries it.
    this.wet = Math.max(m.inside ? 0.7 : 0.35, this.wet - dt / 40)
    skin.wet.value = this.wet
    skin.drained.value = dead ? T.MathUtils.smoothstep(m.dead, 1, 8) : 0
    skin.pulse.value = dead ? 0 : 0.4 + 0.3 * Math.sin(this.beat * 6)
    this.known = true
  }
  private at?: Access
  private room(m: Zombie, s: Scene) {
    if (this.at?.id !== m.inside) this.at = s.sim.access.find((a) => a.id === m.inside)
    return this.at
  }
  dispose() {
    this.object.removeFromParent()
    this.body.dispose()
  }
}
export const broodlingSpecies = { file: 'broodling', make: (model: Model, m: Zombie) => new BroodlingView(model, m) }
