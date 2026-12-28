import * as T from 'three'
import { clamp } from './city'
import { profiles } from './fit'
import { glove } from './gloves'
import type { Player } from './sim'

// Down beside a friend: what the one helping sees. The camera comes in to
// where the others see them kneel (src/survivors.ts), and both hands press on
// the friend's chest, or a medic's on the shoulders of one still standing.

const beside = 0.66
// How steeply the hands lie against someone standing.
const lean = 1.15
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (v: number) => v * v * (3 - 2 * v)

// The hand sculpted to lie under a barrel, its fingers laid out straight again
// but for a little curl, and its arm brought round behind it: that one reaches
// under a gun from the side, further than a wrist would go here.
export function flatHand(side: number) {
  const mesh = glove(side, undefined, 'low', 0.6),
    { position, normal, panelIndex } = mesh.geometry.attributes
  // src/fit.ts bends every finger round this corner, then turns the glove.
  const { width: a, depth: b, offset } = profiles.low,
    round = 0.0168,
    wide = 0.19
  const wrist = new T.Vector3(0.042 * side, offset - 0.063, 0.07),
    v3 = new T.Vector3(),
    // Up and back to the shoulder, on the axes `laid` puts the hand on.
    along = new T.Vector3(0.84 * side, -0.52, -0.02).normalize(),
    arm = new T.Quaternion().setFromUnitVectors(new T.Vector3(0.58 * side, -0.36, 0.77).normalize(), along)
  for (let i = 0; i < position.count; i++) {
    if (panelIndex.getX(i) === 3) {
      v3.fromBufferAttribute(position, i).sub(wrist).applyQuaternion(arm)
      // No wider toward the elbow than an arm in a sleeve.
      const far = v3.dot(along),
        slim = 1 / (1 + 0.95 * Math.max(0, far - 0.12))
      v3.addScaledVector(along, -far).multiplyScalar(slim).addScaledVector(along, far).add(wrist)
      position.setXYZ(i, v3.x, v3.y, v3.z)
      v3.fromBufferAttribute(normal, i).applyQuaternion(arm)
      normal.setXYZ(i, v3.x, v3.y, v3.z)
    }
    if (panelIndex.getX(i) !== 1) continue
    const u = offset - position.getY(i) - a,
      v = -(position.getX(i) * side + b)
    if (v <= 0) continue
    const bend = u >= 0 ? Math.atan2(v, u) : Math.PI / 2,
      out = (u >= 0 ? Math.hypot(u, v) : v) - round,
      now = (round * bend + Math.max(0, -u)) / wide
    position.setXY(
      i,
      -(b + (wide + out) * Math.sin(now)) * side,
      offset - (a + round - wide * (1 - Math.cos(now)) + out * Math.cos(now))
    )
    // Lit as it now lies.
    const c = Math.cos(now - bend),
      s = Math.sin(now - bend),
      nx = -normal.getY(i),
      nw = -normal.getX(i) * side
    normal.setXY(i, -(nx * s + nw * c) * side, -(nx * c - nw * s))
  }
  mesh.geometry.computeBoundingSphere()
  return mesh
}
// The palm turned down and the fingers ahead, a little inward, the forearm
// coming back to its own shoulder: fingers, palm and thumb onto the world's axes.
export const laid = (side: number, inward: number) =>
  new T.Quaternion()
    .setFromAxisAngle(new T.Vector3(0, 1, 0), inward * side)
    .multiply(
      new T.Quaternion().setFromRotationMatrix(
        new T.Matrix4().makeBasis(new T.Vector3(0, 0, side), new T.Vector3(0, -1, 0), new T.Vector3(side, 0, 0))
      )
    )

export class Tending extends T.Group {
  /** 0 on their feet and away, 1 at it. */
  amount = 0
  private hands?: T.Mesh[]
  private chest = new T.Vector3()
  private at = new T.Vector3()
  private flat = true
  private facing = 0
  private bearing = 0
  private time = 0
  private friend = ''
  constructor() {
    super()
    this.visible = false
  }
  /**
   * Moves the eye in beside them. `heart` is the middle of the friend's chest,
   * where the figure drawn for them has it. Returns how far to look down.
   */
  update(p: Player, friend: Player | undefined, heart: T.Vector3 | undefined, dt: number, eye: T.Vector3) {
    const on = !!friend && p.hp > 0
    this.amount = clamp(this.amount + (on ? dt / 0.45 : -dt / 0.35), 0, 1)
    this.visible = this.amount > 0
    if (!this.visible) return 0
    if (on) {
      this.flat = friend.down !== undefined
      this.chest.copy(heart ?? this.at.set(friend.x, friend.y + (this.flat ? 0.24 : 1.25), friend.z))
      const dx = p.x - this.chest.x,
        dz = p.z - this.chest.z,
        from = wrap((Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, -dz) : p.yaw + Math.PI) - friend.yaw)
      // Never at the head or the feet of someone lying down.
      const to = this.flat ? (from < 0 ? -1 : 1) * clamp(Math.abs(from), 0.95, 1.7) : from
      if (this.friend !== friend.id) this.bearing = to
      this.bearing += wrap(to - this.bearing) * (1 - Math.exp(-dt * 6))
      this.facing = friend.yaw
      this.friend = friend.id
    } else this.friend = ''
    this.time += dt
    const k = ease(this.amount),
      way = this.facing + this.bearing
    eye.x += (this.chest.x + Math.sin(way) * beside - eye.x) * k
    eye.z += (this.chest.z - Math.cos(way) * beside - eye.z) * k
    // The weight goes on and off the hands, twice for every breath.
    const press = this.flat ? 0.5 + 0.5 * Math.sin(this.time * 5.2) : 0
    if (this.flat) eye.y += (this.chest.y + 0.76 - 0.022 * press - eye.y) * k
    this.hands ??= [1, -1].map((side) => {
      const h = flatHand(side)
      h.quaternion.copy(laid(side, 0.3))
      this.add(h)
      return h
    })
    this.position.copy(this.chest)
    // They face the friend: ahead is the other way from where they kneel.
    this.rotation.set(this.flat ? 0.12 : lean, -(way + Math.PI), 0, 'YXZ')
    // Someone standing is held by both shoulders, or from beside them by the
    // near one and the arm under it. The chest is drawn from its front.
    const beyond = Math.sin(this.bearing),
      flank = beyond * beyond
    if (!this.flat) {
      this.position.x -= Math.sin(this.facing) * 0.13
      this.position.z += Math.cos(this.facing) * 0.13
    }
    for (const [i, h] of this.hands.entries()) {
      const side = i ? -1 : 1
      if (this.flat) h.position.set(side * 0.085, 0.115 - 0.028 * press, 0.05 + (i ? -0.035 : 0))
      else {
        // The hand on the side of their back goes up on the shoulder, clear of
        // the pack, and from behind both go over the top of it.
        const top = side * beyond < 0,
          behind = Math.max(0, -Math.cos(this.bearing)) * (1 - flank),
          up = (0.06 + 0.08 * behind) * (1 - flank) + (top ? 0.1 : -0.06) * flank,
          out = 0.2 - 0.05 * flank - 0.05 * behind
        h.position.set(side * (0.11 - 0.062 * flank) + 0.07 * beyond * flank, up * Math.cos(lean) + out * Math.sin(lean), out * Math.cos(lean) - up * Math.sin(lean))
      }
      h.position.y += 0.35 * (1 - k)
      h.position.z += 0.25 * (1 - k)
    }
    return this.flat ? -0.44 * k * (1 - ease(clamp((p.pitch + 0.15) / 0.6, 0, 1))) * (1 - ease(clamp((-p.pitch - 0.35) / 0.4, 0, 1))) : 0
  }
}
