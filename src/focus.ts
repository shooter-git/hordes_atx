import { weapons, type Player } from './sim'
import { sightOf } from './sights'
import { stays } from './launchers'

// The camera and interface share one transition. Magnification refers to
// projected size at the center of the screen, independent of aspect ratio.
const base = Math.tan((35 * Math.PI) / 180)
export const fieldAngle = (scale: number) => (360 / Math.PI) * Math.atan(base / scale)
// The Grackle's gun sight is a stabilised day camera on the mount. The imager
// is the thermal camera in the hands, whose screen comes up to the eye.
export type FocusKind = 'wide' | 'round' | 'sight' | 'imager'
const levels = { wide: [1.5, 2, 3], round: [3, 5, 7], sight: [1.5, 3, 6], imager: [1, 2] }
// The step each opens at.
const first = { wide: 1, round: 1, sight: 0, imager: 0 }
export type ZoomStep = -1 | 0 | 1 | 'cycle'
const smooth = (v: number) => v * v * (3 - 2 * v)

export class CameraFocus {
  kind?: FocusKind
  progress = 0
  adjustable = false
  // Where the eye sits behind the glass, -1 to 1: off centre, the picture's
  // edge darkens on that side. The hands set it as they sway and recoil.
  readonly drift = { x: 0, y: 0 }
  private level = 1
  scale = 1
  private from = 1
  private target = 1
  private time = 1
  private duration = 0
  private owner?: Player

  reset() {
    this.kind = undefined
    this.level = 1
    this.adjustable = false
    this.owner = undefined
    this.progress = this.duration = 0
    this.from = this.scale = this.target = 1
    this.time = 1
  }
  /** Something held against the eye, with black all round its picture. */
  private get eyepiece() {
    return this.kind === 'round' || this.kind === 'imager'
  }
  // It is most of the way to the eye before its picture opens.
  get opacity() {
    if (this.progress > 0.9999) return 1
    return smooth(Math.min(1, this.eyepiece ? Math.max(0, this.progress - 0.62) / 0.38 : this.progress * 1.95))
  }
  get fov() {
    return fieldAngle(this.scale)
  }
  // The eyepiece fills the view, or the picture is the aircraft's own camera:
  // the hands and the gun are out of it. Other sights stay on the gun.
  get concealed() {
    return this.eyepiece ? this.opacity >= 1 : this.kind === 'sight' && this.progress >= 0.36
  }
  // Where the picture begins. Nothing stands close to the eye in a scope or on
  // the aircraft's mount, and beginning farther out tells a pane from its frame
  // at three hundred metres, where a magnified front would otherwise splinter.
  get near() {
    return !this.concealed ? 0.045 : this.kind === 'sight' ? 0.9 : 0.18
  }
  // The hands keep nearly the size they had as the street is magnified.
  get close() {
    return this.scale ** 0.3 / this.scale
  }
  // gunSight: the pilot is aiming the aircraft's mounted gun. own: aboard an
  // open craft, with their own gun in their hands.
  update(p: Player, dt: number, step: ZoomStep = 0, gunSight = false, own = false) {
    const seated = !!p.vehicle && !gunSight && !own
    if (p !== this.owner || seated || p.hp <= 0) {
      this.reset()
      this.owner = p
    }
    if (seated || p.hp <= 0) return
    const { name, ammo } = p.gear[p.slot]
    const sight = sightOf(name)
    const kind = gunSight ? 'sight' : sight.kind
    // A spent tube is on its way out of the hands: the eye has left its sight.
    const active = gunSight || (p.aim && p.reload <= 0 && !(weapons[name].single && ammo === 0 && p.cooldown < weapons[name].delay - stays)),
      fresh = kind !== this.kind
    if (fresh) {
      this.reset()
      this.owner = p
      this.kind = kind
    }
    this.adjustable = active && !!kind
    if (kind && (!active || fresh)) this.level = first[kind]
    if (active && kind && step) {
      const steps = levels[kind].length
      this.level = step === 'cycle' ? (this.level + 1) % steps : Math.min(steps - 1, Math.max(0, this.level + step))
    }
    const target = active ? (kind ? levels[kind][this.level] : sight.zoom) : 1
    if (target !== this.target) {
      this.target = target
      this.time = 0
      this.from = this.scale
      this.duration = target === 1 ? 0.16 : this.progress >= 1 ? 0.14 : gunSight ? 0.21 : sight.time
    }
    if (this.time < this.duration) {
      this.time = Math.min(this.duration, this.time + Math.max(0, dt))
      const t = smooth(this.time / this.duration)
      this.scale = this.time === this.duration ? this.target : this.from * (this.target / this.from) ** t
    }
    // The imager comes up without magnifying anything.
    if (kind === 'imager') this.progress = Math.min(1, Math.max(0, this.progress + (active ? dt : -dt) / sight.time))
    else this.progress = kind ? Math.min(1, Math.log(this.scale) / Math.log(levels[kind][0])) : 0
  }
}
