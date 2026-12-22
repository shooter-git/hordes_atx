import { Matrix4, Quaternion, Vector3, type Bone } from 'three'

// Poses for the Spire and the Howler, solved at run time rather than played
// back: a stance says where the hips, the hands and the feet are, and the
// limbs find their own way there. Hands and feet therefore stay where they
// were put on a street, a wall or a ceiling, and any two stances blend.
//
// A stance is written in the creature's own space: y away from the surface it
// is on, -z ahead of it, metres. All of it is one flat array, so blending is a
// loop.

export type Skeleton = { names: string[]; parents: number[]; heads: number[] }

export const limbs = ['handL', 'handR', 'footL', 'footR'] as const
export type Limb = (typeof limbs)[number]
type V = readonly [number, number, number]
/** at: where the fingertips rest. out: which way the elbow or knee points.
 * dir: along the fingers. palm: the way the palm faces. rise: how far the last
 * long bone follows the limb (0) or stands up off the surface (1). grip: how
 * closed the fingers are. */
export type Reach = { at: V; out: V; dir: V; palm: V; rise: number; grip: number }
export type Stance = {
  hips: V
  /** Turns, in radians, about x (nose up), y and z. spine, neck: shared along their bones. */
  turn: V
  spine: V
  neck: V
  head: V
  jaw: number
  /** Shoulders: forward and up, left then right. */
  yoke: readonly [number, number, number, number]
  /** What only one creature has: the Howler's fill, opening and strings. */
  extra: readonly [number, number, number, number]
} & Record<Limb, Reach>

const order = ['hips', 'turn', 'spine', 'neck', 'head'] as const
const size = 3 * order.length + 1 + 4 + 4 + 4 * 14
export type Flat = Float32Array
export const blank = (): Flat => new Float32Array(size)
const limbStart = 24

export function flatten(s: Stance, out = blank()) {
  let i = 0
  for (const k of order) for (const v of s[k]) out[i++] = v
  out[i++] = s.jaw
  for (const v of s.yoke) out[i++] = v
  for (const v of s.extra) out[i++] = v
  for (const k of limbs) {
    const l = s[k]
    for (const list of [l.at, l.out, l.dir, l.palm]) for (const v of list) out[i++] = v
    out[i++] = l.rise
    out[i++] = l.grip
  }
  return out
}

export type Change = { [K in keyof Stance]?: K extends Limb ? Partial<Reach> : Stance[K] }
/** A stance with some of it changed. */
export function vary(s: Stance, c: Change): Stance {
  const out = { ...s, ...c } as Stance
  for (const k of limbs) if (c[k]) out[k] = { ...s[k], ...c[k] }
  return out
}
const flip = (v: V): V => [-v[0], v[1], v[2]]
const over = (r: Reach): Reach => ({ ...r, at: flip(r.at), out: flip(r.out), dir: flip(r.dir), palm: flip(r.palm) })
/** The same stance seen in a mirror. */
export const mirrored = (s: Stance): Stance => ({
  ...s,
  hips: flip(s.hips),
  turn: [s.turn[0], -s.turn[1], -s.turn[2]],
  spine: [s.spine[0], -s.spine[1], -s.spine[2]],
  neck: [s.neck[0], -s.neck[1], -s.neck[2]],
  head: [s.head[0], -s.head[1], -s.head[2]],
  yoke: [s.yoke[2], s.yoke[3], s.yoke[0], s.yoke[1]],
  handL: over(s.handR),
  handR: over(s.handL),
  footL: over(s.footR),
  footR: over(s.footL),
})

/** Moves a toward b by t, in place. */
export function mix(a: Flat, b: Flat, t: number) {
  if (t > 0) for (let i = 0; i < size; i++) a[i] += (b[i] - a[i]) * t
  return a
}

export type Clip = { length: number; loop?: boolean; keys: { t: number; pose: Flat }[] }
/** A clip from [seconds, what differs from the key before it]. */
export function clip(base: Stance, keys: [number, Change][], loop = false): Clip {
  let s = base
  const list = keys.map(([t, c]) => {
    s = vary(s, c)
    return { t, pose: flatten(s) }
  })
  return { length: keys[keys.length - 1][0], loop, keys: list }
}

/** The clip at t seconds, on a curve through its keys that never overshoots a held one. */
export function sample(c: Clip, t: number, out: Flat) {
  const k = c.keys,
    n = k.length
  if (c.loop) t = ((t % c.length) + c.length) % c.length
  if (t <= k[0].t || n === 1) return out.set(k[0].pose), out
  if (t >= k[n - 1].t) return out.set(k[n - 1].pose), out
  let i = 1
  while (k[i].t < t) i++
  const a = k[i - 1],
    b = k[i],
    before = k[i - 2] ?? (c.loop ? { t: a.t - (c.length - k[n - 2].t), pose: k[n - 2].pose } : a),
    after = k[i + 1] ?? (c.loop ? { t: b.t + k[1].t, pose: k[1].pose } : b)
  const h = b.t - a.t,
    u = (t - a.t) / h,
    u2 = u * u,
    u3 = u2 * u
  const w0 = 2 * u3 - 3 * u2 + 1,
    w1 = u3 - 2 * u2 + u,
    w2 = -2 * u3 + 3 * u2,
    w3 = u3 - u2
  for (let j = 0; j < size; j++) {
    const p = a.pose[j],
      q = b.pose[j],
      d = (q - p) / h
    const s0 = before === a ? 0 : (p - before.pose[j]) / (a.t - before.t),
      s1 = after === b ? 0 : (after.pose[j] - q) / (after.t - b.t)
    const m0 = s0 * d <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(s0 + d) / 2, 3 * Math.min(Math.abs(s0), Math.abs(d))),
      m1 = s1 * d <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(s1 + d) / 2, 3 * Math.min(Math.abs(s1), Math.abs(d)))
    out[j] = w0 * p + w1 * h * m0 + w2 * q + w3 * h * m1
  }
  return out
}

/** How a limb is built. bones: from the shoulder or hip to the hand or foot,
 * three of them, or four when the limb folds in three. curl: finger bones.
 * bend: which way the inside of its first joint faces as sculpted. dir, palm:
 * the hand's own bearing then. tip, height: from its joint to the fingertips. */
export type Build = { bones: string[]; curl: string[]; bend: V; palm: V; dir: V; tip: number; height: number }

const m = new Matrix4(),
  a = new Vector3(),
  b = new Vector3(),
  c = new Vector3(),
  d = new Vector3(),
  e = new Vector3(),
  hinge = new Vector3(),
  local = new Quaternion(),
  other = new Quaternion()

/** The turn that carries axis x to `along` and keeps `side` in the plane of x and y. */
function basis(along: Vector3, side: Vector3, out: Quaternion) {
  const x = along,
    z = e.crossVectors(x, side)
  if (z.lengthSq() < 1e-8) z.set(-x.y, x.x, 0.01)
  z.normalize()
  m.makeBasis(x, new Vector3().crossVectors(z, x), z)
  return out.setFromRotationMatrix(m)
}

type Solved = Build & { index: number[]; curlIndex: number[]; length: number[]; rest: Quaternion[]; hand: Quaternion; curlAxis: Vector3 }

export class Rig {
  /** World-from-bind turns and joint positions, in the creature's space. */
  readonly turn: Quaternion[]
  readonly place: Vector3[]
  private bind: Vector3[]
  private limbs: Solved[]
  private at: Map<string, number>
  private trunk: { spine: number[]; neck: number[] }
  constructor(
    readonly skeleton: Skeleton,
    builds: Record<Limb, Build>,
    trunk: { spine: string[]; neck: string[] }
  ) {
    const n = skeleton.names.length
    this.at = new Map(skeleton.names.map((s, i) => [s, i]))
    this.bind = Array.from({ length: n }, (_, i) => new Vector3().fromArray(skeleton.heads, i * 3))
    this.turn = this.bind.map(() => new Quaternion())
    this.place = this.bind.map((v) => v.clone())
    this.trunk = { spine: trunk.spine.map((s) => this.index(s)), neck: trunk.neck.map((s) => this.index(s)) }
    this.limbs = limbs.map((k) => {
      const l = builds[k],
        index = l.bones.map((s) => this.index(s)),
        curlIndex = l.curl.map((s) => this.index(s))
      const p = index.map((i) => this.bind[i])
      const length = p.slice(1).map((q, i) => q.distanceTo(p[i]))
      const bend = new Vector3(...l.bend)
      const first = new Vector3().subVectors(p[1], p[0]).normalize()
      const axis = new Vector3().crossVectors(first, bend).normalize()
      const rest = p.slice(1).map((q, i) => {
        const along = new Vector3().subVectors(q, p[i]).normalize()
        return basis(along, new Vector3().crossVectors(axis, along), new Quaternion()).invert()
      })
      const fingers = new Vector3(...l.dir).normalize()
      const palm = new Vector3(...l.palm)
      const hand = basis(fingers, palm, new Quaternion()).invert()
      return { ...l, index, curlIndex, length, rest, hand, curlAxis: new Vector3().crossVectors(fingers, palm).normalize() }
    })
  }
  index(name: string) {
    const i = this.at.get(name)
    if (i === undefined) throw new Error('No bone ' + name)
    return i
  }
  /** Carries bone i with its parent, turned by q (in its parent's frame) on the way. */
  carry(i: number, q?: Quaternion) {
    const p = this.skeleton.parents[i]
    a.subVectors(this.bind[i], this.bind[p]).applyQuaternion(this.turn[p])
    this.place[i].addVectors(this.place[p], a)
    this.turn[i].copy(this.turn[p])
    if (q) this.turn[i].multiply(q)
  }
  bend(name: string, x: number, y: number, z: number) {
    this.carry(this.index(name), other.setFromAxisAngle(a.set(0, 1, 0), y).multiply(local.setFromAxisAngle(b.set(1, 0, 0), x)).multiply(new Quaternion().setFromAxisAngle(c.set(0, 0, 1), z)))
  }
  /** Solves a stance. size: its scale; the stance's metres are the finished creature's. */
  solve(s: Flat) {
    const { turn, place } = this
    place[0].set(s[0], s[1], s[2])
    turn[0].setFromAxisAngle(a.set(0, 1, 0), s[4]).multiply(local.setFromAxisAngle(a.set(1, 0, 0), s[3])).multiply(local.setFromAxisAngle(a.set(0, 0, 1), s[5]))
    // Everything not driven below hangs from its parent.
    for (let i = 1; i < turn.length; i++) this.carry(i)
    const share = (list: number[], o: number) => {
      const k = 1 / list.length
      for (const i of list)
        this.carry(i, other.setFromAxisAngle(a.set(0, 1, 0), s[o + 1] * k).multiply(local.setFromAxisAngle(b.set(1, 0, 0), s[o] * k)).multiply(new Quaternion().setFromAxisAngle(c.set(0, 0, 1), s[o + 2] * k)))
    }
    share(this.trunk.spine, 6)
    share(this.trunk.neck, 9)
    this.bend('head', s[12], s[13], s[14])
    this.bend('jaw', -s[15], 0, 0)
    this.bend('collarL', 0, -s[16], -s[17])
    this.bend('collarR', 0, s[18], s[19])
    this.limbs.forEach((l, i) => this.reach(l, s, limbStart + i * 14))
  }
  private reach(l: Solved, s: Flat, o: number) {
    const { turn, place } = this
    this.carry(l.index[0])
    const root = place[l.index[0]]
    const dir = new Vector3(s[o + 6], s[o + 7], s[o + 8]).normalize(),
      palm = new Vector3(s[o + 9], s[o + 10], s[o + 11]).normalize()
    // The palm stands off the surface; the fingertips touch it.
    const hand = new Vector3(s[o], s[o + 1], s[o + 2]).addScaledVector(dir, -l.tip).addScaledVector(palm, -l.height)
    const pole = new Vector3(s[o + 3], s[o + 4], s[o + 5]).normalize()
    const wrist = hand.clone(),
      last = l.length.length === 3
    if (last) {
      const straight = b.subVectors(hand, root).normalize()
      const cannon = c.copy(dir).multiplyScalar(0.55).addScaledVector(palm, 0.84).normalize().lerp(straight, 1 - s[o + 12]).normalize()
      wrist.addScaledVector(cannon, -l.length[2])
    }
    const [l1, l2] = l.length
    const line = new Vector3().subVectors(wrist, root)
    let reach = line.length()
    const most = (l1 + l2) * 0.998,
      least = Math.abs(l1 - l2) + 0.02
    if (reach > most || reach < least) {
      const to = Math.min(most, Math.max(least, reach))
      line.multiplyScalar(to / Math.max(reach, 1e-5))
      reach = to
      wrist.addVectors(root, line)
    }
    line.divideScalar(reach)
    // The elbow lies in the plane of the limb and its pole.
    const up = d.copy(pole).addScaledVector(line, -pole.dot(line))
    if (up.lengthSq() < 1e-6) up.set(line.y, -line.x, 0.01)
    up.normalize()
    const cos = Math.min(1, Math.max(-1, (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach)))
    const elbow = new Vector3().copy(root).addScaledVector(line, cos * l1).addScaledVector(up, Math.sqrt(1 - cos * cos) * l1)
    hinge.crossVectors(line, a.copy(up).negate()).normalize()
    const joints = [root, elbow, wrist, hand]
    const h = hinge.clone()
    for (let i = 0; i < l.rest.length; i++) {
      const bone = l.index[i],
        parent = this.skeleton.parents[bone]
      if (i) {
        a.subVectors(this.bind[bone], this.bind[parent]).applyQuaternion(turn[parent])
        place[bone].addVectors(place[parent], a)
      }
      const along = new Vector3().subVectors(joints[i + 1], place[bone])
      if (along.lengthSq() < 1e-8) along.copy(line)
      along.normalize()
      basis(along, new Vector3().crossVectors(h, along), turn[bone]).multiply(l.rest[i])
    }
    const end = l.index[l.index.length - 1]
    this.carry(end)
    // A palm asked to face along the fingers keeps the limb's own facing.
    basis(dir, palm, turn[end]).multiply(l.hand)
    const curl = s[o + 13]
    for (const i of l.curlIndex) this.carry(i, local.setFromAxisAngle(l.curlAxis, curl))
  }
  /** Writes the solved pose to bones whose rest is the sculpt with no turns. */
  apply(bones: Bone[]) {
    for (let i = 0; i < bones.length; i++) {
      const p = this.skeleton.parents[i]
      if (p < 0) {
        bones[i].position.copy(this.place[i])
        bones[i].quaternion.copy(this.turn[i])
      } else bones[i].quaternion.copy(this.turn[p]).invert().multiply(this.turn[i])
    }
  }
}

/** Bones standing as sculpted, each at its joint. */
export function sprout(skeleton: Skeleton, make: () => Bone) {
  const bones = skeleton.names.map(make)
  skeleton.names.forEach((name, i) => {
    const p = skeleton.parents[i],
      h = skeleton.heads
    bones[i].name = name
    bones[i].position.set(h[i * 3], h[i * 3 + 1], h[i * 3 + 2])
    if (p >= 0) {
      bones[i].position.sub(new Vector3().fromArray(h, p * 3))
      bones[p].add(bones[i])
    }
  })
  return bones
}
