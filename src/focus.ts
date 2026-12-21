import type { Player } from './sim'

// The camera and interface share one transition. Magnification refers to
// projected size at the center of the screen, independent of aspect ratio.
const base = Math.tan((35 * Math.PI) / 180)
export const fieldAngle = (scale: number) => (360 / Math.PI) * Math.atan(base / scale)
const ordinary = base / Math.tan((24 * Math.PI) / 180)
// The Grackle's gun sight is a stabilised day camera on the mount.
export type FocusKind = 'wide' | 'round' | 'sight'
const levels = { wide: [1.5, 2, 3], round: [3, 5, 7], sight: [1.5, 3, 6] }
export type ZoomStep = -1 | 0 | 1 | 'cycle'
const smooth = (v: number) => v * v * (3 - 2 * v)

export class CameraFocus {
  kind?: FocusKind
  progress = 0
  adjustable = false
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
  get opacity() {
    return smooth(Math.min(1, this.progress * 1.95))
  }
  get fov() {
    return fieldAngle(this.scale)
  }
  get concealed() {
    return !!this.kind && this.progress >= 0.36
  }
  // gunSight: the pilot is aiming the aircraft's mounted gun.
  update(p: Player, dt: number, step: ZoomStep = 0, gunSight = false) {
    const seated = !!p.vehicle && !gunSight
    if (p !== this.owner || seated || p.hp <= 0) {
      this.reset()
      this.owner = p
    }
    if (seated || p.hp <= 0) return
    const name = p.gear[p.slot].name
    const kind = gunSight ? 'sight' : name === 'Rifle' ? 'wide' : name === 'Scoped rifle' ? 'round' : undefined
    const active = gunSight || (p.aim && p.reload <= 0)
    if (kind !== this.kind) {
      this.reset()
      this.owner = p
      this.kind = kind
      // The gun sight opens wide; zoom in from there.
      if (kind === 'sight') this.level = 0
    }
    this.adjustable = active && !!kind
    if (!active) this.level = 1
    else if (kind && step) {
      this.level = step === 'cycle' ? (this.level + 1) % 3 : Math.min(2, Math.max(0, this.level + step))
    }
    const target = active ? (kind ? levels[kind][this.level] : ordinary) : 1
    if (target !== this.target) {
      this.target = target
      this.time = 0
      this.from = this.scale
      this.duration = target === 1 ? 0.16 : this.progress >= 1 ? 0.14 : kind === 'round' ? 0.29 : 0.21
    }
    if (this.time < this.duration) {
      this.time = Math.min(this.duration, this.time + Math.max(0, dt))
      const t = smooth(this.time / this.duration)
      this.scale = this.time === this.duration ? this.target : this.from * (this.target / this.from) ** t
    }
    this.progress = kind ? Math.min(1, Math.log(this.scale) / Math.log(levels[kind][0])) : 0
  }
}
