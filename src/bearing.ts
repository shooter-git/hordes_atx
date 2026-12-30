// What a close body does over its walk: it reels the way a blow drove it, turns
// its head to whoever it is after, jerks, kneels to feed, and goes from one way
// of moving to another without a jump. src/horde.ts sets the pose beneath.
import { Bone, MathUtils, Quaternion } from 'three'
import { seeds } from './attacks'
import { turned } from './decoys'
import { watches } from './instinct'
import type { Player, Zombie } from './sim'

const clamp = MathUtils.clamp
const joints = 13
export type Mode = 'walk' | 'run' | 'crawl' | 'kneel' | 'knee' | 'scramble' | 'brace'

/** One body's own, kept from frame to frame. */
export class Bearing {
  /** The joints as last drawn, to go on from. */
  private last!: Float32Array
  private from!: Float32Array
  private known = false
  private mode?: Mode
  private melt = 1
  private span = 0.2
  // How far it is bent by what struck it (right, back), and how fast; the head trails.
  private bx = 0
  private bz = 0
  private vx = 0
  private vz = 0
  private hx = 0
  private hz = 0
  private turn = 0
  private hit = 0
  private part = ''
  private strength = 0
  private lasts = 0
  /** Seconds since it was last struck, and how much of the reeling is over. */
  since = 9
  // Where the head points against the way the body faces, where it wants to, and how firmly.
  private yaw = 0
  private pitch = 0
  private toYaw = 0
  private toPitch = 0
  private lock = 0
  private waited = 0
  private act = ''
  /** Seconds it has been at what it is doing. */
  spent = 0

  /** Every frame, near or far: what has just happened to it. */
  heed(z: Zombie, dt: number) {
    this.since += dt
    const act = z.act ?? ''
    this.spent = act === this.act ? this.spent + dt : 0
    this.act = act
    const hit = z.hp > 0 ? (z.hit ?? 0) : 0
    if (hit > this.hit + 1e-3) {
      const r = z.reel,
        a = (r?.a ?? z.yaw + Math.PI) - z.yaw,
        f = r?.f ?? 0.5
      // Added to what is left of the last blow, so quick ones build up.
      this.vx += Math.sin(a) * f * 27
      this.vz += -Math.cos(a) * f * 27
      this.turn = (seeds(z.id + r?.a) < 0.5 ? -1 : 1) * f
      this.part = r?.part ?? z.reaction ?? ''
      this.strength = f
      this.lasts = Math.max(0.22, r?.t ?? 0)
      this.since = 0
    }
    this.hit = hit
  }
  /** Reeling, from 0 as it is struck to 1 when it is over; undefined when it is not. */
  get reeling() {
    return this.since < this.lasts ? this.since / this.lasts : undefined
  }
  /** How far the hips sink: a struck leg gives, and a hard blow bends both. */
  get sink() {
    const u = this.reeling,
      crouch = 0.17 * ease(this.coil)
    if (u === undefined) return crouch
    const k = Math.sin(Math.PI * Math.min(1, u * 1.15)) * this.strength
    return crouch + k * (this.part === 'leg' ? 0.26 : 0.07)
  }

  /** Bend the way the blow went, and spring back once, a little too far. */
  reel(b: Bone[], dt: number, crawl: boolean) {
    const u = this.reeling
    // Off balance for as long as the simulation holds it there.
    const keep = u === undefined ? 0 : 0.42 * this.strength * (1 - u)
    const l = Math.hypot(this.bx, this.bz) || 1,
      tx = (this.bx / l) * keep,
      tz = (this.bz / l) * keep
    for (let t = Math.min(dt, 0.1); t > 1e-6; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120)
      this.vx += ((tx - this.bx) * 235 - this.vx * 13) * h
      this.vz += ((tz - this.bz) * 235 - this.vz * 13) * h
      this.bx = clamp(this.bx + this.vx * h, -1.2, 1.2)
      this.bz = clamp(this.bz + this.vz * h, -1.2, 1.2)
      const lag = 1 - Math.exp(-h * 24)
      this.hx += (this.bx - this.hx) * lag
      this.hz += (this.bz - this.hz) * lag
    }
    const x = this.bx,
      z = this.bz,
      m = Math.hypot(x, z)
    if (m < 0.004 && Math.abs(this.hz) < 0.004) return
    const k = crawl ? 0.4 : 1
    b[1].rotation.x += 0.56 * z * k
    b[1].rotation.z -= 0.46 * x * k
    b[1].rotation.y += 0.55 * m * Math.sign(this.turn) * k
    // The head stays behind for a moment, then goes further than the chest.
    b[2].rotation.x += (1.5 * this.hz - 0.8 * z) * (this.part === 'head' ? 1.5 : 1)
    b[2].rotation.z -= (1.3 * this.hx - 0.7 * x) * (this.part === 'head' ? 1.5 : 1)
    if (crawl) return
    for (const [i, s] of [[3, -1], [7, 1]]) {
      b[i].rotation.x += 0.75 * z
      b[i].rotation.z += s * 0.42 * m - 0.3 * x
      b[i + 1].rotation.x += 0.3 * m
    }
  }

  /** The head goes round to `mark`, in quick turns with rests between them. `open` is let through for the jaw. */
  look(b: Bone[], z: Zombie, mark: Player | undefined, dt: number, swing: number) {
    const d = mark ? Math.hypot(mark.x - z.x, mark.z - z.z) : 99
    const calm = !z.alert && !z.roused && !z.act && !z.attack && d > 2.2 && Math.abs(z.speed) < 0.62
    let keen = false,
      rel = 0
    // What it hears a long way off, before the rest of it turns there.
    const far = z.act === 'heed' && !z.dead ? { x: z.tx, y: z.y, z: z.tz } : undefined
    if (far) {
      rel = Math.atan2(far.x - z.x, z.z - far.z) - z.yaw
      rel = Math.atan2(Math.sin(rel), Math.cos(rel))
      keen = z.left! < 1.5 || Math.abs(rel) < 0.5
    }
    // One gone after a bang or a tune has no eyes for you.
    if (mark && d < 36 && !z.dead && z.act !== 'heed' && !turned(z, d)) {
      rel = Math.atan2(mark.x - z.x, z.z - mark.z) - z.yaw
      rel = Math.atan2(Math.sin(rel), Math.cos(rel))
      const caught = z.act === 'notice' || z.act === 'stare'
      keen = calm ? z.alert !== undefined && !z.meal && d < 26 && watches(z) && Math.abs(rel) < 1.9 : Math.abs(rel) < (caught ? 2.6 : 1.25)
    }
    // No two of a group turn at once.
    this.waited = keen ? this.waited + dt : 0
    const on = keen && this.waited > 0.05 + ((seeds(z.id) * 43) % 1) * (calm ? 0.5 : 0.22)
    this.lock = MathUtils.clamp(this.lock + (on ? dt / 0.07 : -dt / 0.4), 0, 1)
    if (on && (far || mark)) {
      const up = far ? 0.16 : Math.atan2(mark!.y + 1.6 - (z.y + 1.55), Math.max(0.6, d))
      const yaw = clamp(rel, -1.25, 1.25),
        pitch = clamp(up, -0.5, 0.6)
      // It holds still until you have moved some way, then its head is on you again.
      if (Math.abs(yaw - this.toYaw) > 0.13 || Math.abs(pitch - this.toPitch) > 0.1) {
        this.toYaw = yaw
        this.toPitch = pitch
      }
    }
    const step = dt * 11
    this.yaw += clamp(this.toYaw - this.yaw, -step, step)
    this.pitch += clamp(this.toPitch - this.pitch, -step, step)
    const w = this.lock * (1 - swing)
    if (w <= 0) return 0
    const body = b[0].rotation.y + b[1].rotation.y,
      bent = b[0].rotation.x + b[1].rotation.x
    b[2].rotation.y += (clamp(-this.yaw - body, -1.35, 1.35) - b[2].rotation.y) * w
    b[2].rotation.x += (clamp(this.pitch - bent, -0.5, 1.15) - b[2].rotation.x) * w
    // Its own tilt of the head, further over while it only looks.
    // One whose head hangs over already (src/wreck.ts) goes no further.
    if (z.act === 'notice' || z.act === 'stare' || calm) {
      const own = b[2].rotation.z
      b[2].rotation.z += (clamp(own + (((seeds(z.id) * 59) % 1) - 0.5 > 0 ? 0.3 : -0.3), Math.min(own, -0.8), Math.max(own, 0.8)) - own) * w
    }
    return w
  }

  /** How surely its head is on somebody, 0 to 1. */
  get firm() {
    return this.lock
  }
  // The arms fall slack while it looks; gathering itself it sinks and draws back.
  private slack = 0
  private coil = 0
  gather(b: Bone[], z: Zombie, dt: number) {
    const to = (v: number, on: boolean, up: number, down: number) => clamp(v + (on ? dt / up : -dt / down), 0, 1)
    this.slack = to(this.slack, z.act === 'notice' || z.act === 'stare' || z.act === 'heed', 0.18, 0.25)
    this.coil = to(this.coil, z.act === 'coil', 0.3, 0.14)
    const s = ease(this.slack),
      c = ease(this.coil)
    for (const i of [3, 7]) {
      b[i].rotation.x += (0.06 - b[i].rotation.x) * s * 0.85 - (b[i].rotation.x + 0.75) * c
      b[i + 1].rotation.x += (0.12 - b[i + 1].rotation.x) * s * 0.85 + (0.5 - b[i + 1].rotation.x) * c
      b[i].rotation.z += (i === 3 ? -1 : 1) * 0.3 * c
    }
    b[1].rotation.x -= 0.5 * c
    b[1].rotation.x += (-0.12 - b[1].rotation.x) * s * 0.5
  }
  /** The slope it lies on as it climbs, eased. True while there is any. */
  slope = 0
  tilt(to: number, dt: number) {
    this.slope += clamp(to - this.slope, -dt * 3.5, dt * 3.5)
    return this.slope > 0.001
  }

  /** A jerk of the head and one shoulder every few seconds; now and then three together. */
  twitch(b: Bone[], breath: number, seed: number, much: number) {
    const time = breath / 2.35,
      every = 3.6 + 6.5 * ((seed * 13) % 1),
      at = time / every + seed * 7,
      n = Math.floor(at),
      u = (at - n) * every
    const own = Math.abs(Math.sin(n * 91.7 + seed * 40)),
      three = own < 0.22
    const hold = three ? 0.05 : 0.1 + 0.25 * own
    const v = three && u < 0.42 ? u % 0.14 : u
    const k = v < 0.05 ? v / 0.05 : v < 0.05 + hold ? 1 : Math.max(0, 1 - (v - 0.05 - hold) / 0.2)
    if (!k || much <= 0) return
    const s = Math.sin(n * 17.3 + seed * 9) < 0 ? -1 : 1,
      a = k * much * (three ? 0.6 : 1)
    b[2].rotation.y += s * 0.52 * a
    b[2].rotation.z -= s * 0.44 * a
    b[2].rotation.x -= 0.14 * a
    b[s < 0 ? 3 : 7].rotation.x += 0.36 * a
    b[1].rotation.z += s * 0.08 * a
  }

  /**
   * Goes over from the last way of moving to this one.
   */
  settle(b: Bone[], mode: Mode, dt: number) {
    this.last ??= new Float32Array(joints * 4 + 3)
    this.from ??= new Float32Array(joints * 4 + 3)
    if (this.mode !== mode) {
      if (this.mode !== undefined && this.known) {
        this.from.set(this.last)
        this.melt = 0
        this.span = mode === 'crawl' ? 0.52 : this.mode === 'kneel' ? 0.6 : mode === 'kneel' ? 0.45 : mode === 'run' ? 0.16 : 0.24
      }
      this.mode = mode
    }
    if (this.melt < 1) {
      this.melt = Math.min(1, this.melt + dt / this.span)
      const o = joints * 4,
        t = this.melt
      // Its legs gone, it comes down on its knees and pitches over them onto its hands.
      const falls = mode === 'crawl' && this.from[o + 1] > 0.6
      if (falls && t < 0.5) kneeling(b)
      const k = ease(falls ? (t < 0.5 ? t * 2 : t * 2 - 1) : t),
        onKnees = falls && t >= 0.5
      for (let i = 0; i < joints; i++) {
        if (onKnees) from.fromArray(kneeled(), i * 4)
        else from.fromArray(this.from, i * 4)
        b[i].quaternion.copy(from.slerp(q.copy(b[i].quaternion), k))
      }
      const back = onKnees ? kneeled() : this.from
      b[0].position.set(
        MathUtils.lerp(back[o], b[0].position.x, k),
        MathUtils.lerp(back[o + 1], b[0].position.y, falls ? (onKnees ? (t * 2 - 1) ** 1.4 : (t * 2) ** 1.6) : k),
        MathUtils.lerp(back[o + 2], b[0].position.z, k)
      )
    }
    for (let i = 0; i < joints; i++) b[i].quaternion.toArray(this.last, i * 4)
    b[0].position.toArray(this.last, joints * 4)
    this.known = true
  }
  /** Whether it is on the way from one way of moving to another, and how far. */
  get changing() {
    return this.melt
  }
  /** Not drawn close by: there is nothing to go on from. */
  away() {
    this.known = false
    this.mode = undefined
    this.melt = 1
  }
  /** As it was last drawn alive. */
  recall(b: Bone[]) {
    if (!this.known) return
    for (let i = 0; i < joints; i++) b[i].quaternion.fromArray(this.last, i * 4)
    b[0].position.fromArray(this.last, joints * 4)
  }
}
const from = new Quaternion(),
  q = new Quaternion()
let shape: Float32Array | undefined
/** Down on both knees, falling forward. */
function kneeling(b: Bone[]) {
  b[0].position.set(0, 0.45, 0)
  b[0].rotation.set(-0.42, 0, 0.05)
  b[1].rotation.set(-0.4, 0.1, -0.08)
  b[2].rotation.set(0.1, 0, 0.1)
  for (const [i, s] of [[3, -1], [7, 1]]) {
    b[i].rotation.set(1.35 + 0.15 * s, 0, s * 0.25)
    b[i + 1].rotation.set(0.35, 0, 0)
  }
  down(b, 2)
  b[5].rotation.x = b[9].rotation.x = 0.72
}
/** The same, as numbers to go on from. */
function kneeled() {
  if (!shape) {
    const b = Array.from({ length: joints }, () => new Bone())
    kneeling(b)
    shape = new Float32Array(joints * 4 + 3)
    for (let i = 0; i < joints; i++) b[i].quaternion.toArray(shape, i * 4)
    b[0].position.toArray(shape, joints * 4)
  }
  return shape
}
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

/**
 * Feeding: down on one knee or both, bent into the body, both hands in it and
 * hauling, the head shaken at the top of each pull. `time` is its own clock.
 * `close`: over someone who can see it do it, it stays down in their face.
 */
export function kneel(b: Bone[], time: number, seed: number, close = false) {
  const both = (seed * 23) % 1 < 0.45,
    s = (seed * 11) % 1 < 0.5 ? 0 : 1
  const every = 1.15 + 0.8 * ((seed * 31) % 1),
    n = Math.floor(time / every + seed * 5),
    u = time / every + seed * 5 - n
  // Now and then it stops with its head up, and listens.
  const own = Math.abs(Math.sin(n * 57.3 + seed * 33)),
    up = own < 0.16 && !close ? Math.min(1, ease(u * 6), ease((1 - u) * 5)) : 0
  const pull = (close || u < 0.45 ? 0 : u < 0.72 ? ease((u - 0.45) / 0.27) : 1 - ease((u - 0.72) / 0.28)) * (1 - up)
  const shake = u > 0.62 && u < 0.98 ? Math.sin((u - 0.62) * every * 46) * (1 - up) * Math.sin(((u - 0.62) / 0.36) * Math.PI) : 0
  b[0].position.set(0, 0.475 + 0.02 * pull, 0.05 * pull)
  b[0].rotation.set(-0.1, 0, 0)
  b[1].rotation.set(-1.08 + 0.4 * pull + 0.34 * up, 0.12 * Math.sin(time * 1.7) + 0.16 * shake, 0.08 * Math.sin(seed * 50))
  b[2].rotation.set(-0.12 + 0.34 * pull + 0.95 * up, 0.42 * shake + up * (own < 0.08 ? 0.7 : -0.7), 0.3 * shake + 0.12)
  for (const [i, side] of [[3, -1], [7, 1]]) {
    const late = i === 3 ? 0 : 0.12
    const p = Math.max(0, pull - late)
    b[i].rotation.set(1.72 - 0.62 * p - 0.15 * up, -0.1 * side, -side * (0.1 - 0.16 * p))
    b[i + 1].rotation.set(0.32 + 1.25 * p, 0, 0)
  }
  if (close) b[2].rotation.x += 0.1
  down(b, both ? 2 : s)
}
/** On the knee of that side, or on both (2). The hips are 0.475 m up. */
function down(b: Bone[], knee: 0 | 1 | 2) {
  for (let i = 0; i < 2; i++) {
    const hip = 5 + 4 * i,
      side = i ? 1 : -1
    b[hip].position.y = -0.03
    if (knee === 2 || i === knee) {
      b[hip].rotation.set(0.42, 0, side * 0.2)
      b[hip + 1].rotation.set(-1.86, 0, 0)
      b[11 + i].rotation.set(-0.55, 0, 0)
    } else {
      b[hip].rotation.set(1.74, 0, side * 0.42)
      b[hip + 1].rotation.set(-1.66, 0, 0)
      b[11 + i].rotation.set(0.02, 0, -side * 0.4)
    }
  }
}

/** A Heavy brought down on one knee: a fist on the ground, the head hanging, then up at you. */
export function buckle(b: Bone[], spent: number) {
  const up = ease((spent - 0.5) / 0.35)
  b[0].position.set(0, 0.475, 0)
  b[0].rotation.set(-0.12, 0, 0)
  b[1].rotation.set(-0.86 + 0.34 * up, 0.24, -0.16)
  b[2].rotation.set(-0.25 + 1.0 * up, -0.1, 0.1)
  b[3].rotation.set(1.25, 0, -0.2)
  b[4].rotation.set(0.3 - 0.1 * up, 0, 0)
  b[7].rotation.set(0.7, 0, 0.34)
  b[8].rotation.set(0.9, 0, 0)
  down(b, 0)
}

/** Hauling itself up over the others, over the crawl beneath: the arms reach by turns and the legs kick. */
export function scramble(b: Bone[], t: number) {
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      up = Math.max(0, s * Math.sin(t)),
      arm = 3 + 4 * i
    b[arm].rotation.x = 2.35 + 0.75 * up
    b[arm].rotation.z = s * (0.14 + 0.22 * up)
    b[arm + 1].rotation.x = 0.95 - 0.8 * up
    b[arm + 2].rotation.set(0.15 + 0.95 * Math.max(0, -s * Math.sin(t + 0.4)), 0, s * 0.24)
    b[arm + 3].rotation.x = -0.35 - 1.15 * Math.max(0, -s * Math.sin(t + 0.4))
  }
  b[1].rotation.y += 0.2 * Math.sin(t)
  b[1].rotation.x += 0.1
  b[2].rotation.x = 0.95
  b[2].rotation.y += 0.25 * Math.sin(t * 0.7)
}

/** At the foot of a pile: bent under the ones above, both arms against the wall. */
export function brace(b: Bone[], t: number) {
  const heave = Math.sin(t)
  b[1].rotation.set(-0.62 + 0.09 * heave, 0.12 * Math.sin(t * 0.6), 0.1 * Math.sin(t * 0.8))
  b[2].rotation.set(0.7 + 0.12 * Math.sin(t * 1.3), 0.35 * Math.sin(t * 0.5), 0.2)
  for (const [i, s] of [[3, -1], [7, 1]]) {
    b[i].rotation.set(2.75 + 0.2 * s * heave, 0, s * 0.16)
    b[i + 1].rotation.set(0.35 - 0.25 * s * heave, 0, 0)
  }
}
/** The jaw while it takes you in: shut, then falling open as it is about to come. */
export function jaw(z: Zombie, spent: number, open: number) {
  if (z.act === 'notice') return spent < 0.3 ? 0.05 : Math.min(0.75, (spent - 0.3) * 2.2)
  if (z.act === 'stare') return 0.42
  if (z.act === 'coil') return Math.min(1, spent * 3)
  return z.act === 'burst' ? 0.9 : open
}
