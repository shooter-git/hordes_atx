// A creature's skeleton at work: clips that melt into one another, hands and
// feet that stay where they are put, a head that follows you, and flesh that
// swings behind the bones that carry it.
//
// Everything is worked out in the model's own space on plain arrays, parents
// before children, and written to three's bones once at the end.
import * as T from 'three'
import { sample, type Clip } from './clip'

export type BoneSpec = { name: string; parent: number; at: readonly [number, number, number] }

/** A leg or an arm that walks: the joint it hangs from, its elbow or knee, its end. */
export type LimbSpec = {
  name: string
  bones: readonly [upper: string, lower: string, end: string]
  /** The point of the end bone that touches, from that bone's joint (metres). */
  sole: readonly [number, number, number]
  /** Which way the middle joint bends when the limb is straight. */
  bend: readonly [number, number, number]
  /** Where in the stride this one leaves the ground, 0 to 1. */
  beat: number
  /** Where it stands, if not under its joint in the resting pose: x, z. */
  stand?: readonly [number, number]
}
export type GaitSpec = {
  /** Metres a full stride covers at a walk and at a run (model's own size). */
  stride: readonly [walk: number, run: number]
  /** Speeds those belong to, metres a second. */
  speed: readonly [walk: number, run: number]
  /** Share of the stride each limb spends in the air. */
  swing: readonly [walk: number, run: number]
  /** How high it lifts, metres. */
  lift: readonly [walk: number, run: number]
}
/** Something soft: its tip lags behind the bone that carries it. */
export type SwaySpec = {
  bone: string
  /** From the joint to the tip in the resting pose (metres). */
  tip: readonly [number, number, number]
  /** How fast it comes back (a second), how fast it settles, and how much it hangs. */
  spring: number
  damp: number
  droop?: number
  /** Metres its tip keeps off the ground. */
  clear?: number
}

type Limb = {
  spec: LimbSpec
  bones: [number, number, number]
  /** The end and every bone past it: what must stay out of the ground. */
  tips: number[]
  sole: T.Vector3
  home: T.Vector3
  /** Where it has been told to stand instead, from there. */
  off: T.Vector3
  bend: T.Vector3
  /** World: where it stands, where it left, and how far through its step it is (1 down). */
  at: T.Vector3
  from: T.Vector3
  to: T.Vector3
  air: number
  length: number
  /** 0 leaves the limb to the clip, 1 to the ground. */
  hold: number
  want: number
  ready: boolean
  turn: T.Quaternion
}
type Sway = { spec: SwaySpec; bone: number; rest: T.Vector3; at: T.Vector3; v: T.Vector3; ready: boolean }

const V = () => new T.Vector3(),
  Q = () => new T.Quaternion()
const v1 = V(),
  v2 = V(),
  v3 = V(),
  v4 = V(),
  v5 = V(),
  q1 = Q(),
  q2 = Q(),
  up = new T.Vector3(0, 1, 0)
const smooth = (x: number) => x * x * (3 - 2 * x)

export type Footfall = { limb: string; at: T.Vector3; force: number }
/** The ground (or wall) under a point in the world: moves the point onto it. */
export type Grip = (at: T.Vector3) => void

export class Rig {
  readonly names: string[]
  readonly bones: T.Bone[] = []
  readonly root = new T.Group()
  /** Each bone in the model's space, after the last update. */
  readonly pos: T.Vector3[] = []
  readonly rot: T.Quaternion[] = []
  /** Steps that landed in the last update, for sounds, dust and shaking. */
  readonly falls: Footfall[] = []
  private readonly parent: number[]
  private readonly rest: T.Vector3[]
  private readonly turn: Float32Array
  private readonly shift: Float32Array
  private readonly was: Float32Array
  private readonly wasShift: Float32Array
  private readonly gap: Float32Array
  private readonly gapShift: Float32Array
  private readonly extra: T.Quaternion[]
  private readonly kick: { a: T.Vector3; v: T.Vector3 }[]
  private readonly clips = new Map<string, Clip>()
  private readonly limbs: Limb[] = []
  private readonly sways: Sway[] = []
  private readonly gait?: GaitSpec
  private cycle = 0
  private melt = 1
  private meltTime = 0.2
  private over?: { clip: Clip; t: number; weight: number; want: number; rate: number }
  private readonly inverse = new T.Matrix4()
  private readonly look = { yaw: 0, pitch: 0 }
  private sinceIdle = 0
  private sunk = 0
  private started = false
  playing = ''
  time = 0

  constructor(spec: readonly BoneSpec[], options: { limbs?: LimbSpec[]; gait?: GaitSpec; sways?: SwaySpec[] } = {}) {
    const n = spec.length
    this.names = spec.map((b) => b.name)
    this.parent = spec.map((b) => b.parent)
    this.rest = spec.map((b) => new T.Vector3(...b.at))
    for (const [i, b] of spec.entries()) {
      const bone = new T.Bone()
      bone.name = b.name
      bone.position.copy(this.rest[i])
      ;(b.parent < 0 ? this.root : this.bones[b.parent]).add(bone)
      this.bones.push(bone)
      this.pos.push(V())
      this.rot.push(Q())
    }
    this.turn = new Float32Array(n * 4)
    this.shift = new Float32Array(n * 3)
    this.was = new Float32Array(n * 4)
    this.wasShift = new Float32Array(n * 3)
    this.gap = new Float32Array(n * 4)
    this.gapShift = new Float32Array(n * 3)
    this.extra = spec.map(Q)
    this.kick = spec.map(() => ({ a: V(), v: V() }))
    for (let i = 0; i < n; i++) this.was[i * 4 + 3] = this.gap[i * 4 + 3] = 1
    this.clear()
    this.solve(0)
    this.gait = options.gait
    for (const l of options.limbs ?? []) {
      const bones = l.bones.map((b) => this.index(b)) as [number, number, number]
      const sole = new T.Vector3(...l.sole),
        home = V().copy(this.pos[bones[2]]).add(sole)
      if (l.stand) home.set(l.stand[0], 0, l.stand[1])
      home.y = 0
      const tips = spec.flatMap((_, i) => {
        let p = i
        while (p > bones[2]) p = spec[p].parent
        return p === bones[2] ? [i] : []
      })
      this.limbs.push({
        spec: l, bones, tips, sole, home, off: V(), bend: new T.Vector3(...l.bend).normalize(), at: V(), from: V(), to: V(), air: 1,
        length: this.pos[bones[0]].distanceTo(this.pos[bones[1]]) + this.pos[bones[1]].distanceTo(this.pos[bones[2]]),
        hold: 1, want: 1, ready: false, turn: Q(),
      })
    }
    for (const s of options.sways ?? [])
      this.sways.push({ spec: s, bone: this.index(s.bone), rest: new T.Vector3(...s.tip), at: V(), v: V(), ready: false })
  }
  index(name: string) {
    const i = this.names.indexOf(name)
    if (i < 0) throw new Error('No bone called ' + name)
    return i
  }
  add(name: string, clip: Clip) {
    this.clips.set(name, clip)
  }
  has(name: string) {
    return this.clips.has(name)
  }
  length(name: string) {
    return this.clips.get(name)?.time ?? 0
  }
  /** Goes over to another clip, melting out of the present pose. Nothing if it is already on. */
  play(name: string, fade = 0.22, at = 0) {
    if (this.playing === name) return
    if (!this.clips.has(name)) throw new Error('No clip called ' + name)
    this.playing = name
    this.time = at
    if (this.started) {
      this.melt = 0
      this.meltTime = Math.max(0.01, fade)
    }
  }
  /** The present clip again from the start. */
  replay(fade = 0.12) {
    this.time = 0
    this.melt = 0
    this.meltTime = fade
  }
  /** Lays a clip that moves only some bones over the main one: a gesture while walking. */
  overlay(name: string | undefined, weight = 1, rate = 1) {
    if (!name) {
      if (this.over) this.over.want = 0
      return
    }
    const clip = this.clips.get(name)
    if (!clip) throw new Error('No clip called ' + name)
    if (this.over?.clip !== clip) this.over = { clip, t: 0, weight: 0, want: weight, rate }
    this.over.want = weight
  }
  /** Knocks a bone; it springs back. Radians a second about the model's axes. */
  jolt(bone: string, x: number, y: number, z: number) {
    this.kick[this.index(bone)].v.add(v1.set(x, y, z))
  }
  /** An extra turn on top of the clip for this update only (degrees). */
  tilt(bone: string, x: number, y: number, z: number) {
    const i = this.index(bone)
    this.extra[i].multiply(q1.setFromEuler(euler.set(x * rad, y * rad, z * rad, 'YXZ')))
  }
  /** Which limbs stand on the ground (1) and which the clip has (0). */
  plant(name: string, hold: number) {
    const l = this.limbs.find((a) => a.spec.name === name)
    if (!l) return
    l.want = hold
    l.off.set(0, 0, 0)
  }
  /** Brings a limb down hard on a spot away from its usual one (metres, the model's own size: x, z). */
  stamp(name: string, x: number, z: number) {
    const l = this.limbs.find((a) => a.spec.name === name)
    if (!l) return
    l.want = 1
    l.hold = Math.max(l.hold, 0.35)
    l.off.set(x, 0, z)
  }

  private clear() {
    this.turn.fill(0)
    for (let i = 3; i < this.turn.length; i += 4) this.turn[i] = 1
    this.shift.fill(0)
  }
  // The bones' places from `first` on, from the local turns.
  private solve(first: number) {
    for (let i = first; i < this.bones.length; i++) {
      const p = this.parent[i]
      const at = this.pos[i].set(this.rest[i].x + this.shift[i * 3], this.rest[i].y + this.shift[i * 3 + 1], this.rest[i].z + this.shift[i * 3 + 2])
      this.rot[i].fromArray(this.turn, i * 4)
      if (p >= 0) {
        at.applyQuaternion(this.rot[p]).add(this.pos[p])
        this.rot[i].premultiply(this.rot[p])
      }
    }
  }
  // Turns a bone by a rotation given in the model's space, and carries its children.
  private swing(i: number, by: T.Quaternion) {
    const p = this.parent[i]
    q1.copy(by).multiply(this.rot[i])
    if (p >= 0) q1.premultiply(q2.copy(this.rot[p]).invert())
    q1.normalize().toArray(this.turn, i * 4)
    this.solve(i)
  }

  /**
   * One frame. `object` is where the creature stands, its matrixWorld up to
   * date; `velocity` and `spin` its movement in the world. `still` skips the
   * fine work for one that is far off.
   */
  update(object: T.Object3D, dt: number, velocity: T.Vector3, spin: number, grip?: Grip, still = false) {
    this.falls.length = 0
    this.time += dt
    const clip = this.clips.get(this.playing)
    this.clear()
    if (clip) sample(clip, this.time, this.turn, this.shift)
    if (this.over) {
      const o = this.over
      o.t += dt * o.rate
      o.weight += (o.want - o.weight) * Math.min(1, dt * 9)
      if (!o.want && o.weight < 0.01) this.over = undefined
      else sample(o.clip, o.t, this.turn, this.shift, o.weight)
    }
    this.blend(dt)
    for (let i = 0; i < this.bones.length; i++) {
      const k = this.kick[i]
      if (k.v.lengthSq() + k.a.lengthSq() > 1e-7) {
        k.v.addScaledVector(k.a, -190 * dt).multiplyScalar(Math.exp(-13 * dt))
        k.a.addScaledVector(k.v, dt).clampLength(0, 0.7)
        q1.setFromEuler(euler.set(k.a.x, k.a.y, k.a.z, 'YXZ'))
        q2.fromArray(this.turn, i * 4).multiply(q1).toArray(this.turn, i * 4)
      }
      if (this.extra[i].w !== 1) {
        q2.fromArray(this.turn, i * 4).multiply(this.extra[i]).toArray(this.turn, i * 4)
        this.extra[i].identity()
      }
    }
    this.solve(0)
    this.inverse.copy(object.matrixWorld).invert()
    if (!still) {
      if (this.limbs.length && grip) this.walk(object, dt, velocity, spin, grip)
      for (const s of this.sways) this.trail(s, object, dt)
    }
    this.write()
    this.started = true
  }
  private blend(dt: number) {
    // Inertial blending: remember how far the old pose was from the new one at
    // the moment of change and let that difference die away.
    if (this.melt === 0) {
      for (let i = 0; i < this.bones.length; i++) {
        q1.fromArray(this.turn, i * 4).invert()
        q2.fromArray(this.was, i * 4).multiply(q1).toArray(this.gap, i * 4)
        for (let a = 0; a < 3; a++) this.gapShift[i * 3 + a] = this.wasShift[i * 3 + a] - this.shift[i * 3 + a]
      }
    }
    if (this.melt < 1) {
      this.melt = Math.min(1, this.melt + dt / this.meltTime)
      const left = 1 - smooth(this.melt)
      for (let i = 0; i < this.bones.length; i++) {
        q1.identity().slerp(q2.fromArray(this.gap, i * 4), left)
        q2.fromArray(this.turn, i * 4)
        q1.multiply(q2).toArray(this.turn, i * 4)
        for (let a = 0; a < 3; a++) this.shift[i * 3 + a] += this.gapShift[i * 3 + a] * left
      }
    }
    this.was.set(this.turn)
    this.wasShift.set(this.shift)
  }

  /**
   * Turns a chain of bones so the last one faces a point in the world, each
   * taking its share, no further than the limits (degrees) and no faster than
   * `speed` (degrees a second). Call after update; follow with settle().
   */
  face(chain: readonly (readonly [bone: string, share: number])[], target: T.Vector3 | undefined, dt: number, limit: readonly [yaw: number, pitch: number], speed: number, weight = 1) {
    const last = this.index(chain[chain.length - 1][0])
    let yaw = 0,
      pitch = 0
    if (target) {
      const to = v1.copy(target).applyMatrix4(this.inverse).sub(this.pos[last])
      // Against the way the head is already facing in the clip.
      const ahead = v2.set(0, 0, -1).applyQuaternion(this.rot[last])
      yaw = wrap(Math.atan2(-to.x, -to.z) - Math.atan2(-ahead.x, -ahead.z))
      pitch = Math.atan2(to.y, Math.hypot(to.x, to.z)) - Math.asin(T.MathUtils.clamp(ahead.y, -1, 1))
      if (Math.abs(yaw) > limit[0] * rad * 1.5) yaw = pitch = 0
      yaw = T.MathUtils.clamp(yaw, -limit[0] * rad, limit[0] * rad) * weight
      pitch = T.MathUtils.clamp(pitch, -limit[1] * rad, limit[1] * rad) * weight
    }
    const most = speed * rad * dt
    this.look.yaw += T.MathUtils.clamp(yaw - this.look.yaw, -most, most)
    this.look.pitch += T.MathUtils.clamp(pitch - this.look.pitch, -most, most)
    if (Math.abs(this.look.yaw) + Math.abs(this.look.pitch) < 1e-4) return
    for (const [bone, share] of chain) {
      const side = v3.set(1, 0, 0).applyAxisAngle(up, this.look.yaw * share)
      this.swing(this.index(bone), q3.setFromAxisAngle(up, this.look.yaw * share).premultiply(q4.setFromAxisAngle(side, this.look.pitch * share)))
    }
  }
  /** Reaches a limb's end for a point in the world (a hand to what it grabs). */
  reach(name: string, target: T.Vector3, weight: number, grip = 0) {
    const l = this.limbs.find((a) => a.spec.name === name)
    if (!l || weight <= 0) return
    v5.copy(target).applyMatrix4(this.inverse)
    this.bend(l, v5.lerp(this.pos[l.bones[2]], 1 - weight), grip * weight)
    if (!grip) return
    // Fingers over the edge, whichever way the arm comes to it.
    const hand = l.bones[2]
    this.swing(hand, q3.identity().slerp(q2.setFromUnitVectors(v1.set(0, -1, 0).applyQuaternion(this.rot[hand]), v2.set(0, -0.62, -0.78)), grip * weight))
  }
  settle() {
    this.write()
  }
  /** Where a point on a bone is in the world after the last update. */
  world(bone: string, out: T.Vector3, object: T.Object3D, x = 0, y = 0, z = 0) {
    const i = this.index(bone)
    return out.set(x, y, z).applyQuaternion(this.rot[i]).add(this.pos[i]).applyMatrix4(object.matrixWorld)
  }

  private write() {
    for (let i = 0; i < this.bones.length; i++) {
      this.bones[i].quaternion.fromArray(this.turn, i * 4)
      this.bones[i].position.set(this.rest[i].x + this.shift[i * 3], this.rest[i].y + this.shift[i * 3 + 1], this.rest[i].z + this.shift[i * 3 + 2])
    }
  }

  // Each limb stands where it was put until its turn in the stride, or until
  // the body has moved too far from it, then steps to where it will be needed.
  private walk(object: T.Object3D, dt: number, velocity: T.Vector3, spin: number, grip: Grip) {
    const g = this.gait!,
      size = object.scale.y,
      speed = velocity.length() / size
    const k = T.MathUtils.clamp((speed - g.speed[0]) / Math.max(0.01, g.speed[1] - g.speed[0]), 0, 1)
    const mix = (a: readonly [number, number]) => a[0] + (a[1] - a[0]) * k
    const swing = mix(g.swing),
      lift = mix(g.lift)
    const moving = speed > 0.08 || Math.abs(spin) > 0.25
    const pace = Math.max(speed, Math.abs(spin) * 0.6)
    const stride = Math.min(mix(g.stride), g.stride[0] * (0.35 + 0.65 * Math.min(1, pace / g.speed[0])) + 10 * k)
    const rate = moving ? Math.max(0.35, pace / stride) : 0
    this.cycle = (this.cycle + rate * dt) % 1
    this.sinceIdle = moving ? 0 : this.sinceIdle + dt
    let drop = 0
    for (const l of this.limbs) {
      l.hold += T.MathUtils.clamp(l.want - l.hold, -dt * 7, dt * 5)
      // Where the clip leaves the sole, in the world.
      const free = v1.copy(l.sole).applyQuaternion(this.rot[l.bones[2]]).add(this.pos[l.bones[2]]).applyMatrix4(object.matrixWorld)
      if (l.hold <= 0.02 || !l.ready) {
        l.at.copy(l.ready ? free : v2.copy(l.home).applyMatrix4(object.matrixWorld))
        if (!l.ready) grip(l.at)
        l.from.copy(l.at)
        l.ready = true
        l.air = l.hold <= 0.02 ? 0.999 : 1
        l.to.copy(l.at)
        if (l.hold <= 0.02) continue
      }
      // Its place under the body now, and by the middle of its next stand.
      const home = v2.copy(l.home).add(l.off).applyMatrix4(object.matrixWorld)
      const beat = (this.cycle - l.spec.beat + 1) % 1
      if (l.air >= 1) {
        const far = Math.hypot(l.at.x - home.x, l.at.z - home.z) / size
        const due = moving && beat < swing
        const lost = far > g.stride[1] * 0.62 || (!moving && this.sinceIdle > 0.15 && far > 0.12 * g.stride[0] && !this.limbs.some((o) => o !== l && o.hold > 0.02 && o.air < 1))
        if (due || lost) {
          l.air = 0
          l.from.copy(l.at)
        }
      }
      if (l.air < 1) {
        const time = moving ? Math.max(0.12, swing / Math.max(0.5, rate)) : 0.42
        l.air = Math.min(1, l.air + dt / time)
        const ahead = (1 - l.air) * time + (moving ? ((1 - swing) / Math.max(0.35, rate)) * 0.5 : 0)
        l.to.copy(home).addScaledVector(velocity, ahead)
        if (spin && moving) l.to.sub(object.position).applyAxisAngle(up, -spin * ahead * 0.6).add(object.position)
        grip(l.to)
        const u = smooth(l.air)
        l.at.lerpVectors(l.from, l.to, u)
        l.at.y += Math.sin(Math.PI * Math.pow(l.air, 0.8)) * lift * size * (moving ? 1 : 0.5) + Math.max(0, l.to.y - l.from.y) * Math.sin(Math.PI * u) * 0.4
        if (l.air >= 1) {
          l.at.copy(l.to)
          if (l.hold > 0.5) this.falls.push({ limb: l.spec.name, at: l.at.clone(), force: size * (0.5 + 0.5 * k) })
        }
      }
      // How far the body must sink for this limb to reach.
      const joint = this.pos[l.bones[0]],
        goal = this.goal(l)
      const long = joint.distanceTo(goal)
      if (l.hold > 0.6 && l.air >= 1) drop = Math.max(drop, long - l.length * 0.985)
    }
    // Down at once for a limb that would come short, up again in its own time.
    this.sunk += (Math.min(drop, 0.45) - this.sunk) * Math.min(1, dt * (drop > this.sunk ? 24 : 6))
    if (this.sunk > 0.001) {
      this.shift[1] -= this.sunk
      this.solve(0)
    }
    let raise = 0
    for (const l of this.limbs) {
      if (l.hold <= 0.02) {
        raise = Math.max(raise, this.dig(l, object, grip))
        continue
      }
      const goal = this.goal(l)
      if (l.hold < 1) goal.lerp(this.pos[l.bones[2]], 1 - smooth(l.hold))
      q5.copy(this.rot[l.bones[2]])
      this.bend(l, goal)
      // The hand or foot keeps the clip's own angle, flatter the firmer it stands.
      const flat = l.hold * (l.air >= 1 ? 1 : 0.4)
      l.turn.copy(q5).slerp(q6.setFromAxisAngle(up, Math.atan2(-v4.set(0, 0, -1).applyQuaternion(q5).x, 1) * 0.5), flat * 0.75)
      const p = this.parent[l.bones[2]]
      q1.copy(this.rot[p]).invert().multiply(l.turn).normalize().toArray(this.turn, l.bones[2] * 4)
      this.solve(l.bones[2])
      if (l.hold < 0.95 && l.want < 1) raise = Math.max(raise, this.dig(l, object, grip))
    }
    if (raise > 0.01) {
      this.shift[1] += raise
      this.solve(0)
    }
  }
  // A limb free of the ground still never goes through it: the arm folds, and
  // what folding cannot take up is returned, to lift the whole body by.
  private dig(l: Limb, object: T.Object3D, grip: Grip) {
    const floor = v2.copy(this.pos[l.bones[2]]).applyMatrix4(object.matrixWorld)
    grip(floor)
    const low = v2.applyMatrix4(this.inverse).y
    let under = 0
    for (let i = 0; i < 4; i++) {
      under = low - this.depth(l)
      if (under < 0.01) return 0
      this.bend(l, v5.copy(this.pos[l.bones[2]]).setY(this.pos[l.bones[2]].y + under))
    }
    return Math.min(low - this.depth(l), 0.9)
  }
  // The lowest point of a hand and its fingers, in the model's space.
  private depth(l: Limb) {
    let low = v1.copy(l.sole).applyQuaternion(this.rot[l.bones[2]]).add(this.pos[l.bones[2]]).y
    // A fingertip hangs past its last joint about as far as the palm is deep.
    for (const i of l.tips) low = Math.min(low, this.pos[i].y - l.length * 0.09)
    return low
  }
  // Where the end joint has to be for the sole to touch its spot.
  private goal(l: Limb) {
    return v5.copy(l.at).applyMatrix4(this.inverse).sub(v4.copy(l.sole))
  }
  // Two links to a goal in the model's space, the middle joint kept on the side it is already on.
  private bend(l: Limb, goal: T.Vector3, back = 0) {
    const [a, b, c] = l.bones
    const from = v1.copy(this.pos[a]),
      mid = v2.copy(this.pos[b]),
      l1 = from.distanceTo(mid),
      l2 = mid.distanceTo(this.pos[c])
    const to = v3.copy(goal).sub(from)
    const d = T.MathUtils.clamp(to.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.003)
    to.normalize()
    const side = v4.copy(mid).sub(from)
    side.addScaledVector(to, -side.dot(to))
    side.addScaledVector(l.bend, l1 * (0.35 + 0.9 * back))
    side.z += l1 * 1.4 * back // elbow kept on its own side of whatever it holds
    side.addScaledVector(to, -side.dot(to)).normalize()
    const along = (l1 * l1 + d * d - l2 * l2) / (2 * d),
      out = Math.sqrt(Math.max(0, l1 * l1 - along * along))
    const knee = side.multiplyScalar(out).addScaledVector(to, along)
    this.swing(a, q3.setFromUnitVectors(mid.sub(from).normalize(), v6.copy(knee).normalize()))
    const now = v2.copy(this.pos[c]).sub(this.pos[b]).normalize()
    const want = v6.copy(from).addScaledVector(to, d).sub(this.pos[b]).normalize()
    this.swing(b, q3.setFromUnitVectors(now, want))
  }
  // A soft part's tip chases where the bone would carry it.
  private trail(s: Sway, object: T.Object3D, dt: number) {
    const i = s.bone,
      size = object.scale.y
    const joint = v1.copy(this.pos[i]).applyMatrix4(object.matrixWorld)
    const want = v2.copy(s.rest).applyQuaternion(this.rot[i]).add(this.pos[i]).applyMatrix4(object.matrixWorld)
    want.y -= (s.spec.droop ?? 0) * s.rest.length() * size
    if (!s.ready || s.at.distanceTo(want) > s.rest.length() * size * 2.5) {
      s.at.copy(want)
      s.v.set(0, 0, 0)
      s.ready = true
    }
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 60) {
      const h = Math.min(left, 1 / 60)
      s.v.addScaledVector(v3.subVectors(want, s.at), s.spec.spring * h).multiplyScalar(Math.exp(-s.spec.damp * h))
      s.at.addScaledVector(s.v, h)
    }
    const from = v3.copy(s.rest).applyQuaternion(this.rot[i]).normalize()
    const to = v4.copy(s.at).sub(joint).transformDirection(this.inverse)
    q3.setFromUnitVectors(from, to)
    // Never past about seventy degrees, however hard it is thrown.
    const angle = 2 * Math.acos(Math.min(1, Math.abs(q3.w)))
    if (angle > 1.2) q3.slerp(q4.identity(), 1 - 1.2 / angle)
    this.swing(i, q3)
    if (s.spec.clear === undefined) return
    // A bag brought low lies along the street instead of sinking in it.
    const long = s.rest.length(),
      ground = v1.copy(object.position).applyMatrix4(this.inverse).y + s.spec.clear
    const now = v3.copy(s.rest).applyQuaternion(this.rot[i]).normalize()
    if (this.pos[i].y + now.y * long >= ground) return
    const rise = T.MathUtils.clamp((ground - this.pos[i].y) / long, -1, 0.85),
      flat = Math.hypot(now.x, now.z)
    if (flat < 0.05) v4.set(0, 0, -1)
    else v4.set(now.x / flat, 0, now.z / flat)
    v4.multiplyScalar(Math.sqrt(1 - rise * rise)).setY(rise)
    this.swing(i, q3.setFromUnitVectors(now, v4))
  }
}
const rad = Math.PI / 180
const euler = new T.Euler()
const v6 = V(),
  q3 = Q(),
  q4 = Q(),
  q5 = Q(),
  q6 = Q()
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
