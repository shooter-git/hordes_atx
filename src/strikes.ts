import * as T from 'three'
import { feelOf } from './recoil'

// Where a held item is through a swing or a throw, in the camera's space:
// the grip's place, the way the shaft points and the way its working edge
// leads. The simulation lands the blow at the feel's contact time.
type V3 = [number, number, number]
type Key = { p: V3; d: V3; e: V3 }
export type Stance = { pos: T.Vector3; quat: T.Quaternion }
type Style = {
  rest: Key
  // One after another while the player keeps swinging.
  swings: ('fore' | 'back' | 'over' | 'slash' | 'rise')[]
  // Which side of the model does the work: its -x edge, or its +z face.
  face?: boolean
  hands: 1 | 2
  heft: number
}
const one: Key = { p: [0.25, -0.2, -0.43], d: [-0.12, 0.72, -0.68], e: [-0.9, -0.1, -0.35] }
const two: Key = { p: [0.2, -0.25, -0.43], d: [-0.36, 0.74, -0.57], e: [-0.85, -0.45, -0.2] }
const style = (hands: 1 | 2, heft: number, swings: Style['swings'], more: Partial<Style> = {}): Style => ({
  rest: hands === 2 ? two : one, swings, hands, heft, ...more,
})
export const styles: Record<string, Style> = {
  'Baseball bat': style(2, 0.45, ['fore', 'back', 'over']),
  Crowbar: style(1, 0.35, ['slash', 'back', 'over']),
  'Fire axe': style(2, 0.75, ['over', 'slash']),
  Machete: style(1, 0.15, ['slash', 'back', 'over', 'back']),
  'Golf club': style(2, 0.3, ['slash', 'rise'], { face: true }),
  Guitar: style(2, 0.5, ['over', 'fore']),
  'Road sign': style(2, 0.7, ['fore', 'over'], { face: true }),
  Sledgehammer: style(2, 1, ['over', 'slash']),
  Shovel: style(2, 0.5, ['fore', 'over', 'back'], { face: true }),
}
export const styleOf = (name: string) => styles[name] ?? styles.Crowbar

const cuts: Record<Style['swings'][number], { wind: Key; hit: Key; end: Key }> = {
  // Right to left across the body.
  fore: {
    wind: { p: [0.34, -0.12, -0.33], d: [0.78, 0.5, 0.38], e: [-0.25, 0.1, -0.96] },
    hit: { p: [0.12, -0.17, -0.52], d: [0.02, 0.22, -0.97], e: [-1, 0, 0] },
    end: { p: [-0.2, -0.24, -0.42], d: [-0.93, 0.02, -0.36], e: [-0.3, -0.1, 0.95] },
  },
  // The return, from the left.
  back: {
    wind: { p: [-0.13, -0.13, -0.36], d: [-0.86, 0.44, 0.24], e: [0.2, 0.1, -0.97] },
    hit: { p: [0.06, -0.16, -0.52], d: [-0.02, 0.16, -0.98], e: [1, 0, 0] },
    end: { p: [0.36, -0.2, -0.42], d: [0.92, 0.12, -0.36], e: [0.3, 0, 0.95] },
  },
  // Up over the right shoulder and down.
  over: {
    wind: { p: [0.17, 0.03, -0.3], d: [0.24, 0.8, 0.55], e: [-0.1, 0.55, -0.83] },
    hit: { p: [0.07, -0.13, -0.53], d: [-0.05, 0.1, -0.99], e: [-0.12, -0.99, 0] },
    end: { p: [-0.03, -0.31, -0.46], d: [-0.2, -0.42, -0.88], e: [-0.1, -0.88, 0.42] },
  },
  // High right to low left.
  slash: {
    wind: { p: [0.33, 0, -0.31], d: [0.6, 0.72, 0.34], e: [-0.45, 0.3, -0.84] },
    hit: { p: [0.12, -0.13, -0.53], d: [0.02, 0.14, -0.99], e: [-0.76, -0.64, 0] },
    end: { p: [-0.17, -0.27, -0.45], d: [-0.76, -0.2, -0.62], e: [-0.45, -0.5, 0.73] },
  },
  // Low left to high right.
  rise: {
    wind: { p: [-0.08, -0.32, -0.36], d: [-0.72, -0.4, 0.2], e: [0.3, -0.5, -0.8] },
    hit: { p: [0.07, -0.2, -0.52], d: [0, -0.02, -1], e: [0.8, 0.6, 0] },
    end: { p: [0.33, -0.04, -0.42], d: [0.62, 0.74, -0.25], e: [0.35, 0.3, 0.88] },
  },
}
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4()
function stance(k: Key, face = false, out: Stance = { pos: new T.Vector3(), quat: new T.Quaternion() }) {
  Y.set(...k.d).normalize()
  Z.set(...k.e)
  Z.addScaledVector(Y, -Z.dot(Y)).normalize()
  if (face) X.crossVectors(Y, Z)
  else {
    X.copy(Z).negate()
    Z.crossVectors(X, Y)
  }
  out.pos.set(...k.p)
  out.quat.setFromRotationMatrix(M.makeBasis(X, Y, Z))
  return out
}
const ease = (t: number) => t * t * (3 - 2 * t)
const span = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))

export class Swing {
  readonly rest: Stance
  now: Stance = { pos: new T.Vector3(), quat: new T.Quaternion() }
  private from: Stance = { pos: new T.Vector3(), quat: new T.Quaternion() }
  private keys: [Stance, Stance, Stance]
  private order = 0
  private t = Infinity
  private since = Infinity
  // Frozen for a moment as the blow connects, then dragging through.
  private stop = 0
  private drag = 0
  constructor(readonly name: string, private delay: number) {
    this.rest = stance(styleOf(name).rest)
    this.keys = this.cut()
    this.now.pos.copy(this.rest.pos)
    this.now.quat.copy(this.rest.quat)
  }
  private cut(): [Stance, Stance, Stance] {
    const s = styleOf(this.name)
    const c = cuts[s.swings[this.order % s.swings.length]]
    return [stance(c.wind, s.face), stance(c.hit, s.face), stance(c.end, s.face)]
  }
  get active() {
    return this.t < this.delay * 1.25
  }
  // How far the current blow is past its contact, or before it (seconds).
  get past() {
    return this.t - feelOf(this.name).contact
  }
  begin() {
    // A pause between swings starts the set again from its first.
    this.order = this.since > this.delay + 0.35 ? 0 : this.order + 1
    this.keys = this.cut()
    this.from.pos.copy(this.now.pos)
    this.from.quat.copy(this.now.quat)
    this.t = this.since = this.stop = this.drag = 0
  }
  connect() {
    if (this.stop || this.drag) return
    const heft = styleOf(this.name).heft
    this.stop = 0.035 + 0.045 * heft
    this.drag = 0.14 + 0.1 * heft
  }
  update(dt: number) {
    this.since += dt
    if (this.stop > 0) {
      this.stop = Math.max(0, this.stop - dt)
      if (this.stop) return this.now
      dt = 0
    }
    if (this.drag > 0) {
      this.drag = Math.max(0, this.drag - dt)
      dt *= 0.55
    }
    this.t += dt
    const contact = feelOf(this.name).contact, heft = styleOf(this.name).heft
    const wind = contact * 0.58, end = contact + 0.1 + 0.07 * heft, home = Math.max(end + 0.14, this.delay * 1.18)
    const [w, h, e] = this.keys
    const mix = (a: Stance, b: Stance, k: number) => {
      this.now.pos.lerpVectors(a.pos, b.pos, k)
      this.now.quat.slerpQuaternions(a.quat, b.quat, k)
    }
    const t = this.t
    if (t >= home) mix(this.rest, this.rest, 0)
    else if (t < wind) mix(this.from, w, ease(span(t, 0, wind)))
    // The head lags, then whips through.
    else if (t < contact) mix(w, h, span(t, wind, contact) ** 1.7)
    else if (t < end) mix(h, e, 1 - (1 - span(t, contact, end)) ** 2)
    else mix(e, this.rest, ease(span(t, end + 0.03 * heft, home)))
    return this.now
  }
}

// A throw: drawn back, let go at the contact time, and followed through.
// Returns the arm's offset from its resting pose and whether the hand is empty.
export function toss(t: number, contact: number, delay: number, paired: boolean, more: boolean) {
  const back = ease(span(t, 0, contact * 0.62)) * (1 - span(t, contact * 0.62, contact) ** 1.6)
  const out = span(t, contact * 0.62, contact) ** 1.6 * (1 - ease(span(t, contact + 0.04, contact + 0.26)))
  // The next one comes up from the bag.
  const away = t < contact ? 0 : more ? ease(span(t, contact + 0.05, contact + 0.24)) * (1 - ease(span(t, delay - 0.3, delay))) : ease(span(t, contact + 0.05, contact + 0.24))
  const held = t < contact || (more && t > Math.max(contact + 0.24, delay - 0.32))
  return paired
    ? { x: -0.02 * back, y: -0.16 * back + 0.17 * out - 0.5 * away, z: 0.13 * back - 0.24 * out, rx: 0.5 * back + 0.25 * out + 0.2 * away, ry: 0, rz: 0, held }
    : { x: 0.1 * back - 0.15 * out, y: 0.13 * back + 0.05 * out - 0.5 * away, z: 0.24 * back - 0.26 * out, rx: 0.95 * back + 0.2 * out + 0.3 * away, ry: -0.25 * back + 0.3 * out, rz: -0.35 * back + 0.25 * out, held }
}
