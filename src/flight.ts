import * as T from 'three'
import { bomb, rocket } from './balloonKits'
import { missile } from './balloonModel'
import { pickup } from './gear'
import { Batch, lit } from './mesh'
import { thermiteGrenade } from './grackle'
import { launcher } from './launchers'
import { arms, thermite, thrown, type Player, type Shot, type Simulation } from './sim'

// Bodies slow enough to follow by eye, and the arc a held throwable would
// take. Rounds faster than this cross the screen inside a frame.
const visible = 120
const dots = 48
// Goggles tell a lamp by alpha (src/heatShade.ts). What only shows where a throw
// goes is none: it brings the alpha under it down with it.
const aid = { transparent: true, depthWrite: false, depthTest: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.SrcAlphaFactor } as const

// The simulation throws from the eye. On screen the thrower's own item leaves
// the hand, a little ahead, right and low, and joins its true path within a
// fifth of a second. Returns how much of that is left.
const joins = 0.2
export const flareGun = 'Flare gun'
// Let go of by hand, and not by a rack.
const tossed = (s: Shot) => s.name !== bomb && thrown(arms(s.name)!)
const ahead = new T.Vector3()
/** From somebody else's eye to their hand or the end of their barrel, as others see them. */
export type Leaves = (id: string, out: T.Vector3) => T.Vector3 | undefined
export function fromHand(s: Shot, p: Player, camera: T.Camera, out: T.Vector3, leaves?: Leaves) {
  out.set(s.x, s.y, s.z)
  const w = arms(s.name)
  if (s.owner !== p.id && s.age < joins && w && s.name !== bomb && s.name !== rocket && s.name !== thermite) {
    // Whatever another player lets go of leaves the thing they are seen to hold.
    const off = leaves?.(s.owner, ahead)
    if (off) out.addScaledVector(off, (1 - s.age / joins) ** 2)
    return 0
  }
  if (!w || s.owner !== p.id || s.age >= joins) return 0
  const left = (1 - s.age / joins) ** 2
  if (s.name === flareGun) {
    // It leaves the barrel, low and to the right unless the sights are up.
    out.add(ahead.set((p.aim ? 0 : 0.15) * left, (p.aim ? -0.05 : -0.12) * left, 0).applyQuaternion(camera.quaternion))
    return 0
  }
  if (launcher(s.name)) {
    // Out of the mouth of a tube on the shoulder, which the sights stand to the left of.
    out.add(ahead.set((p.aim ? 0.105 : 0.2) * left, (p.aim ? -0.05 : -0.125) * left, 0).applyQuaternion(camera.quaternion))
    return 0
  }
  if (!tossed(s)) return 0
  out.add(ahead.set(0.13 * left, -0.1 * left, -0.5 * left).applyQuaternion(camera.quaternion))
  return left
}

export class Flight extends T.Group {
  private bodies = new Map<string, T.Object3D>()
  // Drawn over the scene: the landing ring would otherwise sink into
  // paving that sits a few centimetres above the terrain.
  private arc = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: 0xfff1d6, opacity: 0.8, ...aid }),
    dots
  )
  private mark = new T.Mesh(
    new T.RingGeometry(0.8, 1, 40),
    new T.MeshBasicMaterial({ color: 0xffd38a, opacity: 0.9, side: T.DoubleSide, ...aid })
  )
  // Where a bomb would land: a thin ring as wide as its blast is deadly.
  private near = this.mark.geometry
  private zone = new T.RingGeometry(0.93, 1, 56)
  private dot = new T.Object3D()
  constructor() {
    super()
    this.arc.frustumCulled = false
    this.arc.renderOrder = this.mark.renderOrder = 10
    this.mark.rotation.x = -Math.PI / 2
    this.add(this.arc, this.mark)
  }
  /** gain: how far goggles turn the light up. What is only there to aim by is no light: most of that is taken back, and enough left for it to show on a pale street. */
  update(sim: Simulation, p: Player, camera: T.Camera, leaves?: Leaves, gain = 1) {
    const seen = new Set<string>()
    for (const s of sim.state.shots) {
      // Vehicle-mounted guns are not in the carried-weapon table.
      const w = arms(s.name)
      if (!w || s.inside !== p.inside || (!thrown(w) && w.speed > visible)) continue
      seen.add(s.id)
      let o = this.bodies.get(s.id)
      if (!o) {
        o = make(s)
        this.bodies.set(s.id, o)
        this.add(o)
      }
      o.scale.setScalar(1 - 0.45 * fromHand(s, p, camera, o.position, leaves))
      // Thrown stock tumbles end over end; bolts and flares point along the path.
      if (tossed(s) && s.fuse !== undefined) o.rotation.set(0, 1.1, 0)
      else if (tossed(s)) o.rotation.set(s.age * 11, Math.atan2(s.vx, s.vz), 0, 'YXZ')
      // A bottle swings off its hook and rolls slowly over as it drops.
      else if (s.name === bomb) o.rotation.set(Math.sin(s.age * 1.7) * 0.5 + s.age * s.age * 0.35, s.age * 1.3, 0.12, 'YXZ')
      else o.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz)
    }
    for (const [id, o] of this.bodies)
      if (!seen.has(id)) {
        this.remove(o)
        this.bodies.delete(id)
      }
    const drop = sim.predictDrop(p.id),
      path = drop?.path ?? sim.predictThrow(p.id)
    const less = Math.min(1, 5 / gain)
    ;(this.mark.material as T.MeshBasicMaterial).color.setHex(drop?.low ? 0xff4a34 : 0xffd38a).multiplyScalar(less)
    ;(this.arc.material as T.MeshBasicMaterial).color.setHex(0xfff1d6).multiplyScalar(less)
    this.arc.visible = this.mark.visible = !!path
    if (!path) return
    this.mark.geometry = drop ? this.zone : this.near
    // Skip the first points, which sit in front of the face.
    const shown = path.slice(drop ? 1 : 3, -1)
    const step = Math.max(1, shown.length / dots)
    let n = 0
    // Keep each dot a few pixels across, near or far.
    const eye = camera.position
    for (let i = 0; i < shown.length && n < dots; i += step) {
      const a = shown[Math.floor(i)]
      this.dot.position.set(a.x, a.y, a.z)
      this.dot.scale.setScalar(Math.min(0.12, Math.max(0.018, 0.0065 * eye.distanceTo(this.dot.position))))
      this.dot.updateMatrix()
      this.arc.setMatrixAt(n++, this.dot.matrix)
    }
    this.arc.count = n
    this.arc.instanceMatrix.needsUpdate = true
    const end = path.at(-1)!
    this.mark.position.set(end.x, end.y + 0.04, end.z)
    // As wide as a bomb's blast is deadly, or just wide enough to see.
    this.mark.scale.setScalar(Math.max(drop ? 5 : 0.42, 0.022 * eye.distanceTo(this.mark.position)))
  }
}

/** Which of its five colours a rocket is, the same for everyone who sees it. */
export const tone = (id: string) => (parseInt(id.replace(/\D/g, '') || '0', 10) % 5)
function make(s: Shot): T.Object3D {
  const group = new T.Group()
  if (s.name === bomb) group.add(missile('bomb', 0))
  else if (s.name === rocket) group.add(missile('rocket', tone(s.id)))
  else if (tossed(s)) {
    // Spin the resting model about its own middle.
    const model = pickup(s.name)
    const center = new T.Box3().setFromObject(model).getCenter(new T.Vector3())
    model.position.sub(center)
    group.add(model)
  } else if (s.name === thermite) {
    // A thermite grenade off the Grackle's rack, falling along its path.
    const can = thermiteGrenade()
    can.rotation.x = Math.PI / 2
    group.add(can)
  } else if (s.name === flareGun) {
    // The star out of a 26.5 mm cartridge, burning too bright to have a colour.
    const b = new Batch()
    b.oval(0xffe2d2, 0, 0, 0, 0.012, 0.012, 0.018)
    group.add(b.mesh(lit))
  } else if (launcher(s.name)) {
    // A rocket, nose along +z: a pointed head, a thin body and six fins that
    // sprang open as they left the tube.
    const b = new Batch(), a = Math.PI / 2
    b.oval(0x4b5038, 0, 0, 0.13, 0.033, 0.033, 0.15)
    b.cyl(0x4b5038, 0, 0, 0.09, 0.033, 0.1, a)
    b.cyl(0xb08a2c, 0, 0, 0.12, 0.0336, 0.012, a)
    b.oval(0x3f4430, 0, 0, 0.04, 0.033, 0.033, 0.07)
    b.cyl(0x3a3d31, 0, 0, -0.09, 0.019, 0.26, a)
    for (let i = 0; i < 6; i++) b.box(0x8b9094, Math.sin(i * 1.047) * 0.045, Math.cos(i * 1.047) * 0.045, -0.18, 0.003, 0.06, 0.07, 0, 0, -i * 1.047)
    group.add(b.mesh())
  } else {
    // A bolt or nail: shaft along +z with dark vanes at the tail.
    const b = new Batch()
    const nail = s.name === 'Nail gun'
    b.cyl(nail ? 0x9aa1a6 : 0x3a332b, 0, 0, 0, nail ? 0.003 : 0.005, nail ? 0.09 : 0.5, Math.PI / 2)
    if (!nail) for (const r of [0, Math.PI / 2]) b.box(0x1c1d1f, 0, 0, -0.21, 0.002, 0.04, 0.09, 0, 0, r)
    group.add(b.mesh())
  }
  return group
}
