import * as T from 'three'
import { modelled } from './filling'
import { batteryPack, type Player } from './sim'
import { kitByName, mariachi } from './upgrades'

// A kit, a battery pack or the speaker on its way to where it is needed: slung
// from the left shoulder, so that both hands stay free to shoot.
const modelOf = (name: string) => {
  const kit = kitByName.get(name)
  return kit ? 'Kit ' + kit : name === batteryPack ? 'Flight battery' : name === mariachi ? mariachi : undefined
}
const webbing = new T.MeshStandardMaterial({ color: 0x34383a, roughness: 0.95 })
const tape = new T.BoxGeometry(0.045, 1, 0.004)
const up = new T.Vector3(0, 1, 0)

export class Burden extends T.Group {
  private held = ''
  private at = new T.Vector2()
  private yaw = 0
  private phase = 0
  private lift = 0
  // `afar`: a friend's, hung on their hips (src/survivors.ts).
  constructor(private afar = false) {
    super()
    this.visible = false
  }
  /** Shows what is carried, or nothing. False while there is nothing to show. */
  carry(name = '') {
    if (name !== this.held) {
      const model = modelOf(name),
        made = model && modelled(model, this.afar ? 'low' : 'full')
      // Its file may still be on the way: asked again next frame.
      if (model && !made) return (this.visible = false)
      this.held = name
      this.clear()
      if (made) {
        // Its long side runs fore and aft, its name to the outside.
        made.rotation.y = -Math.PI / 2
        this.add(made)
        const long = name === mariachi ? 0.25 : name === batteryPack ? 0.2 : 0.32,
          high = name === mariachi ? 0.25 : 0.17
        // To the shoulder: a friend's is above it, one's own is behind the eye.
        const shoulder = this.afar ? new T.Vector3(0.24, 0.9, 0) : new T.Vector3(-0.05, 0.5, 0.95)
        for (const s of [-1, 1]) this.add(this.strap(new T.Vector3(0, high, s * long), shoulder.clone().setZ(shoulder.z + s * 0.03)))
        // What has no case under it is held a little higher, to be seen.
        this.lift = model.startsWith('Kit') ? 0 : 0.13
      }
    }
    return (this.visible = !!name && this.children.length > 0)
  }
  private strap(a: T.Vector3, b: T.Vector3) {
    const m = new T.Mesh(tape, webbing)
    m.position.lerpVectors(a, b, 0.5)
    m.scale.y = a.distanceTo(b)
    m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    return m
  }
  /** The player's own, low on the left of the view. It sways with their stride. */
  update(p: Player, dt: number, aim: number, aspect: number) {
    if (!this.carry(p.hp > 0 && !p.vehicle && !p.seat ? p.carry : '')) return
    const turn = Math.atan2(Math.sin(p.yaw - this.yaw), Math.cos(p.yaw - this.yaw))
    this.yaw = p.yaw
    this.phase += dt * (2 + 1.5 * Math.min(8, p.speed ?? 0))
    const stride = Math.min(1, (p.speed ?? 0) / 5)
    this.at.x = T.MathUtils.damp(this.at.x, T.MathUtils.clamp(turn * 1.6, -0.12, 0.12) + 0.012 * stride * Math.sin(this.phase), 9, dt)
    this.at.y = T.MathUtils.damp(this.at.y, 0.016 * stride * Math.abs(Math.cos(this.phase)), 14, dt)
    // A narrow view crops the sides: bring it in.
    const wide = T.MathUtils.clamp((aspect - 0.5) / 1.1, 0, 1)
    this.position.set(-0.3 - 0.27 * wide + this.at.x, -0.71 + this.lift - 0.34 * aim + this.at.y, -0.74)
    this.rotation.set(0.1, 0.42 + this.at.x * 0.7, -0.05 + this.at.x * 0.6, 'YXZ')
  }
}
