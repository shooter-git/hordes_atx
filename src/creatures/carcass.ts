// The Spire's and the Howler's bodies as drawn. Their poses are solved against
// whatever surface they are on (limbs.ts), so a carcass has an up of its own:
// a street, a wall, a car's roof. It melts one move into the next, hides the
// simulation's jumps from floor to wall, and lets what hangs, hang.
import * as T from 'three'
import type { Zombie } from '../sim'
import { Piece, type Whole } from './body'
import type { FleshUniforms } from './flesh'
import { blank, mix, Rig, sprout, type Build, type Flat, type Limb, type Skeleton } from './limbs'
import type { Scene } from './menagerie'
import type { Form, Model, Skin } from './model'

const size = new T.Matrix4(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  q = new T.Quaternion(),
  back = new T.Quaternion()

/** Bones that hang: a rope, a cable, hair. bones: from the one it hangs by.
 * tail: where the last one ends as sculpted. stiff: how hard it keeps its shape (a second). */
export type Hanging = { bones: string[]; tail: readonly [number, number, number]; stiff?: number; drag?: number }
type Chain = { spec: Hanging; index: number[]; bind: T.Vector3[]; at: T.Vector3[]; was: T.Vector3[]; length: number[] }

export type Design = {
  builds: Record<Limb, Build>
  trunk: { spine: string[]; neck: string[] }
  hanging?: Hanging[]
  tears?: { [part: number]: string }
}

export class Carcass {
  readonly object = new T.Group()
  readonly rig: Rig
  readonly bones: T.Bone[]
  readonly skin: FleshUniforms
  readonly meshes: T.SkinnedMesh[] = []
  readonly form: Form
  /** The pose drawn last. */
  readonly pose = blank()
  private readonly from = blank()
  private readonly dress: Skin
  private readonly chains: Chain[]
  private readonly whole: Whole
  private pieces: Piece[] = []
  private lost?: number
  private showing = ''
  private fade = 1
  private fadeTime = 0.2
  private slide = 1
  private readonly slideFrom = new T.Vector3()
  private readonly turnFrom = new T.Quaternion()
  private placed = false
  constructor(private readonly model: Model, form: string, private readonly design: Design) {
    this.form = model.forms.get(form)!
    const specs = this.form.bones,
      heads: number[] = []
    // The file gives each joint from its parent; the solver wants them where they stand.
    specs.forEach((b, i) => {
      for (let k = 0; k < 3; k++) heads.push(b.at[k] + (b.parent < 0 ? 0 : heads[b.parent * 3 + k]))
      if (b.parent >= i) throw new Error('Bones out of order')
    })
    const skeleton: Skeleton = { names: specs.map((b) => b.name), parents: specs.map((b) => b.parent), heads }
    this.rig = new Rig(skeleton, design.builds, design.trunk)
    this.bones = sprout(skeleton, () => new T.Bone())
    const root = new T.Group()
    root.add(this.bones[0])
    this.object.add(root)
    root.updateMatrixWorld(true)
    this.dress = model.dress(form)
    this.skin = this.dress.uniforms
    const joints = new T.Skeleton(this.bones)
    for (const [i, g] of this.form.levels.entries()) {
      const mesh = new T.SkinnedMesh(g, this.dress.material)
      mesh.bind(joints, size.makeScale(this.form.scale, this.form.scale, this.form.scale))
      mesh.frustumCulled = false
      mesh.castShadow = i < 2
      mesh.receiveShadow = true
      mesh.visible = false
      this.meshes.push(mesh)
      this.object.add(mesh)
    }
    this.whole = { meshes: this.meshes, form: this.form, skin: this.skin, object: this.object, rig: { root, names: skeleton.names, pos: this.rig.place, index: (n) => this.rig.index(n) } }
    this.chains = (design.hanging ?? []).map((spec) => {
      const index = spec.bones.map((n) => this.rig.index(n))
      const bind = [...index.map((i) => new T.Vector3().fromArray(heads, i * 3)), new T.Vector3(...spec.tail)]
      return { spec, index, bind, at: [], was: [], length: bind.slice(1).map((p, i) => p.distanceTo(bind[i])) }
    })
  }
  /** The level of detail for how far off it is. */
  detail(d: number, quality: number) {
    const near = [5, 9, 15, 22][quality] ?? 15,
      mid = [20, 32, 48, 64][quality] ?? 48
    const level = Math.min(d < near ? 0 : d < mid ? 1 : 2, this.meshes.length - 1)
    this.meshes.forEach((m, i) => (m.visible = i === level))
    return level
  }
  /** Moves the pose toward `target`, melting from the last one when `name` changes. */
  play(name: string, target: Flat, dt: number, over = 0.2) {
    if (this.showing !== name) {
      this.from.set(this.pose)
      this.fade = this.showing ? 0 : 1
      this.fadeTime = over
      this.showing = name
    }
    this.fade = Math.min(1, this.fade + dt / this.fadeTime)
    const k = this.fade * this.fade * (3 - 2 * this.fade)
    this.pose.set(target)
    if (k < 1) mix(this.pose, this.from, 1 - k)
  }
  /** Puts it somewhere. leap: the simulation has jumped it (floor to wall); show it going. */
  stand(at: T.Vector3, turn: T.Quaternion, dt: number, leap = false) {
    const o = this.object
    if (!this.placed || o.position.distanceTo(at) > 12) this.slide = 1
    else if (leap) {
      this.slide = 0
      this.slideFrom.copy(o.position)
      this.turnFrom.copy(o.quaternion)
    }
    this.placed = true
    this.slide = Math.min(1, this.slide + dt / 0.32)
    const k = this.slide * this.slide * (3 - 2 * this.slide)
    if (k < 1) {
      o.position.lerpVectors(this.slideFrom, at, k)
      o.quaternion.slerpQuaternions(this.turnFrom, turn, k)
    } else {
      o.position.copy(at)
      o.quaternion.slerp(turn, 1 - Math.exp(-dt * 14))
    }
  }
  /** Solves the pose. after: changes to the solved turns before they reach the bones. */
  draw(dt: number, after?: () => void) {
    this.rig.solve(this.pose)
    after?.()
    this.object.updateMatrix()
    this.object.matrixWorld.copy(this.object.matrix)
    for (const c of this.chains) this.hang(c, dt)
    this.rig.apply(this.bones)
  }
  // Points joined by lengths, in the world, so that they trail and settle.
  private hang(c: Chain, dt: number) {
    const { rig, object } = this,
      root = c.index[0]
    rig.carry(root)
    const n = c.bind.length,
      parent = rig.skeleton.parents[root]
    // Where each point would be if it were stiff.
    const rest = (i: number, out: T.Vector3) => out.subVectors(c.bind[i], c.bind[0]).applyQuaternion(rig.turn[parent]).add(rig.place[root]).applyQuaternion(object.quaternion).add(object.position)
    if (c.at.length !== n || rest(0, v).distanceTo(c.at[0]) > 1.5) {
      c.at = c.bind.map((_, i) => rest(i, new T.Vector3()))
      c.was = c.at.map((p) => p.clone())
    }
    const h = Math.min(dt, 1 / 30),
      hold = 1 - Math.exp(-(c.spec.stiff ?? 0) * h),
      keep = Math.exp(-(c.spec.drag ?? 1.6) * h)
    rest(0, c.at[0])
    for (let i = 1; i < n; i++) {
      const p = c.at[i],
        o = c.was[i]
      v.subVectors(p, o).multiplyScalar(keep)
      o.copy(p)
      p.add(v)
      p.y -= 9.81 * h * h
      if (hold) p.lerp(rest(i, w), hold)
    }
    for (let k = 0; k < 4; k++)
      for (let i = 1; i < n; i++) {
        const a = c.at[i - 1],
          b = c.at[i]
        v.subVectors(b, a)
        const d = Math.max(v.length(), 1e-5),
          fix = (d - c.length[i - 1]) / d
        if (i === 1) b.addScaledVector(v, -fix)
        else {
          a.addScaledVector(v, fix * 0.5)
          b.addScaledVector(v, -fix * 0.5)
        }
        // It lies on the surface its owner is on, and never goes through it.
        w.set(0, 1, 0).applyQuaternion(object.quaternion)
        const under = v.subVectors(b, object.position).dot(w) - 0.03
        if (under < 0) b.addScaledVector(w, -under)
      }
    back.copy(object.quaternion).invert()
    c.index.forEach((bone, i) => {
      if (i) rig.carry(bone)
      const want = new T.Vector3().subVectors(c.at[i + 1], c.at[i]).applyQuaternion(back).normalize()
      v.subVectors(c.bind[i + 1], c.bind[i]).applyQuaternion(rig.turn[bone]).normalize()
      rig.turn[bone].premultiply(q.setFromUnitVectors(v, want))
    })
  }
  bone(name: string) {
    return this.bones[this.rig.index(name)]
  }
  /** Where a joint is in the world. */
  joint(name: string, out: T.Vector3) {
    return out.copy(this.rig.place[this.rig.index(name)]).applyQuaternion(this.object.quaternion).add(this.object.position)
  }
  /** Wounds, losses and death as the skin shows them. */
  wear(m: Zombie, s: Scene, velocity: T.Vector3) {
    const b = m.beast,
      u = this.skin
    if (b) for (let i = 0; i < b.wounds.length; i++) u.wound.value[i] += (b.wounds[i] * worst - u.wound.value[i]) * Math.min(1, s.dt * 9)
    const gone = b?.gone ?? 0
    // One met with an arm already missing doesn't drop it again.
    const fresh = this.lost === undefined ? 0 : gone & ~this.lost
    this.lost = u.gone.value = gone
    for (let part = 0; part < 8; part++) {
      const from = this.design.tears?.[part]
      if (!(fresh & (1 << part)) || !from) continue
      const piece = new Piece(this.model, this.whole, part, from, velocity)
      s.world.add(piece.object)
      this.pieces.push(piece)
    }
    this.pieces = this.pieces.filter((p) => {
      if (p.update(s.dt, (at) => s.floor(at))) return true
      p.dispose()
      return false
    })
    u.drained.value = m.hp <= 0 ? Math.min(1, Math.max(0, m.dead - 1.5) / 7) : 0
  }
  dispose() {
    this.object.removeFromParent()
    this.meshes[0]?.skeleton.dispose()
    this.model.undress(this.form.name, this.dress)
    for (const p of this.pieces) p.dispose()
    this.pieces = []
  }
}

/** The way someone is, in a carcass's own space: left is positive yaw, up positive pitch. */
export function bearing(o: T.Object3D, from: T.Vector3, to: T.Vector3) {
  v.subVectors(to, from).applyQuaternion(q.copy(o.quaternion).invert())
  return { yaw: Math.atan2(-v.x, -v.z), pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)), far: v.length() }
}
/** How far open the worst wound is drawn: some skin is always left round it. */
const worst = 0.62
export const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt))
