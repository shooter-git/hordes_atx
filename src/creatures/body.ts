// A creature's body as drawn: its rig, a mesh for each level of detail on the
// one skeleton, its own skin, and the pieces that have come off it.
import * as T from 'three'
import type { FleshUniforms } from './flesh'
import type { Form, Model, Skin } from './model'
import { Rig, type GaitSpec, type LimbSpec, type SwaySpec } from './rig'
import type { Clip } from './clip'

export type Anatomy = {
  limbs?: LimbSpec[]
  gait?: GaitSpec
  sways?: SwaySpec[]
  clips: Map<string, Clip>
  /** The part (0 to 7) each tearable bone starts, for the piece that falls. */
  tears?: { [part: number]: string }
}

const bone = new T.Matrix4()
export class Body {
  readonly object = new T.Group()
  readonly rig: Rig
  readonly skin: FleshUniforms
  readonly meshes: T.SkinnedMesh[] = []
  readonly form: Form
  private readonly dress: Skin
  private level = 0
  private pieces: Piece[] = []
  private lost = 0
  constructor(
    private readonly model: Model,
    form: string,
    private readonly anatomy: Anatomy
  ) {
    this.form = model.forms.get(form)!
    this.rig = new Rig(this.form.bones, anatomy)
    for (const [name, clip] of anatomy.clips) this.rig.add(name, clip)
    this.dress = model.dress(form)
    const { material, uniforms } = this.dress
    this.skin = uniforms
    this.object.add(this.rig.root)
    this.rig.root.updateMatrixWorld(true)
    const skeleton = new T.Skeleton(this.rig.bones)
    for (const [i, g] of this.form.levels.entries()) {
      const mesh = new T.SkinnedMesh(g, material)
      // Positions are packed to -1..1; the bind matrix gives them their size.
      mesh.bind(skeleton, bone.makeScale(this.form.scale, this.form.scale, this.form.scale))
      mesh.frustumCulled = false
      mesh.castShadow = i < 2
      mesh.receiveShadow = true
      mesh.visible = false
      this.meshes.push(mesh)
      this.object.add(mesh)
    }
  }
  /** Picks the level to draw: 0 the finest there is. */
  detail(level: number) {
    this.level = Math.min(level, this.meshes.length - 1)
    this.meshes.forEach((m, i) => (m.visible = i === this.level))
  }
  /** Shows what is torn off, and drops each new piece from where it was. */
  tear(gone: number, world: T.Object3D, velocity: T.Vector3) {
    const fresh = gone & ~this.lost
    this.lost = this.skin.gone.value = gone
    if (!fresh) return
    for (let part = 0; part < 8; part++) {
      const from = this.anatomy.tears?.[part]
      if (!(fresh & (1 << part)) || !from) continue
      const piece = new Piece(this.model, this, part, from, velocity)
      world.add(piece.object)
      this.pieces.push(piece)
    }
  }
  /** Marks parts as long gone: nothing falls for them. */
  without(gone: number) {
    this.lost = this.skin.gone.value = gone
  }
  settle(dt: number, floor: (p: T.Vector3) => number) {
    this.pieces = this.pieces.filter((p) => {
      if (p.update(dt, floor)) return true
      p.dispose()
      return false
    })
  }
  dispose() {
    this.object.removeFromParent()
    for (const m of this.meshes) m.skeleton.dispose()
    this.model.undress(this.form.name, this.dress)
    for (const p of this.pieces) p.dispose()
    this.pieces = []
  }
}

/** What a piece needs to know of the body it came off. */
export type Whole = {
  meshes: T.SkinnedMesh[]
  form: Form
  skin: FleshUniforms
  object: T.Object3D
  /** Bones by name, and where their joints are in the body's own space. */
  rig: { root: T.Object3D; names: readonly string[]; pos: readonly T.Vector3[]; index(name: string): number }
}
// A part on its own: the same mesh with everything else left out, its pose
// frozen as it was torn, thrown and left to lie.
export class Piece {
  readonly object = new T.Group()
  private readonly mesh: T.SkinnedMesh
  private readonly velocity: T.Vector3
  private readonly spin: T.Vector3
  private age = 0
  private resting = false
  private readonly dress: Skin
  constructor(private readonly model: Model, private readonly body: Whole, part: number, from: string, velocity: T.Vector3) {
    const source = body.meshes[Math.min(1, body.meshes.length - 1)]
    this.dress = model.dress(body.form.name)
    const { material, uniforms } = this.dress
    uniforms.gone.value = 0xff & ~(1 << part)
    uniforms.wound.value.set(body.skin.wound.value)
    // Only the torn part's own triangles, so nothing else needs hiding.
    const g = source.geometry,
      parts = g.getAttribute('part'),
      index = g.index!
    const keep: number[] = []
    for (let i = 0; i < index.count; i += 3) if (Math.round(parts.getX(index.getX(i))) === part) keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
    const own = new T.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) own.setAttribute(name, a)
    own.setIndex(keep)
    const root = body.rig.root.clone(true)
    const bones: T.Bone[] = []
    root.traverse((o) => {
      if ((o as T.Bone).isBone) bones.push(o as T.Bone)
    })
    const byName = new Map(bones.map((b) => [b.name, b]))
    const skeleton = new T.Skeleton(
      body.rig.names.map((n) => byName.get(n)!),
      source.skeleton.boneInverses
    )
    this.mesh = new T.SkinnedMesh(own, material)
    const pivot = body.rig.pos[body.rig.index(from)]
    const inner = new T.Group()
    inner.position.copy(pivot).negate()
    inner.add(root, this.mesh)
    this.object.add(inner)
    this.mesh.bind(skeleton, source.bindMatrix)
    this.mesh.frustumCulled = false
    this.mesh.castShadow = true
    this.object.scale.copy(body.object.scale)
    this.object.quaternion.copy(body.object.quaternion)
    this.object.position.copy(pivot).applyMatrix4(body.object.matrixWorld)
    this.velocity = velocity.clone().add(new T.Vector3(Math.random() - 0.5, 2.4, Math.random() - 0.5))
    this.spin = new T.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(7)
  }
  update(dt: number, floor: (p: T.Vector3) => number) {
    this.age += dt
    const o = this.object
    if (!this.resting) {
      this.velocity.y -= 9.81 * dt
      o.position.addScaledVector(this.velocity, dt)
      o.rotateX(this.spin.x * dt).rotateY(this.spin.y * dt).rotateZ(this.spin.z * dt)
      const y = floor(o.position) + 0.16 * o.scale.y
      if (o.position.y < y) {
        o.position.y = y
        this.velocity.multiplyScalar(0.4)
        this.velocity.y = Math.abs(this.velocity.y) * 0.5
        this.spin.multiplyScalar(0.35)
        this.resting = this.velocity.length() < 0.5
      }
    } else if (this.age > 40) o.position.y -= dt * 0.1
    return this.age < 46
  }
  dispose() {
    this.object.removeFromParent()
    this.mesh.skeleton.dispose()
    // Its vertices belong to the body's own geometry: leave them on the card.
    this.model.undress(this.body.form.name, this.dress)
  }
}
