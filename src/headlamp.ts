import * as T from 'three'
import { beamUniforms, darkUniforms } from './darkness'

// The lamp you wear, and the lights of the car you are in: one spotlight for
// both, so the number of lights in the scene never changes. It lights what you
// look at and leaves the rest dark. How it falls off is in src/darkness.ts.

/** Half the width of the beam to where nothing is left of it, how far it goes, and its strength; then what spills round your feet, and how far. */
export const worn = { angle: 0.75, soft: 1, reach: 46, power: 480, spill: 0.09, near: 8, lift: 0.4 }
/** A car's, wider and longer. Both lamps are drawn as one, just ahead of the nose. */
export const carLamps = { angle: 0.75, soft: 1, reach: 62, power: 620, spill: 0.12, near: 6, lift: 0.42 }
export type Beam = typeof worn
/** The small lamp on the goggles, a sixth as strong: nobody sees it without a pair of their own. */
export const infrared: Beam = { ...worn, power: 80, reach: 60 }
/** Put out, beside a car's that burns. */
export const unlit: Beam = { ...worn, power: 0, spill: 0 }
/** Where a car's lamps are, and where they point: a direction on the map, and down. */
export type CarLamps = { x: number; y: number; z: number; yaw: number; dip: number; power: number }

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const to = new T.Vector3(),
  at = new T.Vector3(),
  own = new T.Vector3(),
  eye = new T.Matrix4()

export class Headlamp extends T.SpotLight {
  /** How much of it is on: what the rain and the kept street picture go by. */
  strength = 0
  private aim = new T.Vector3(0, 0, -1)
  private from = new T.Vector3()
  // 0 on the head, 1 on the car.
  private car = 0
  private fresh = true
  constructor() {
    super(0xffecd0, 0, worn.reach, worn.angle, worn.soft, -1)
  }
  /** need: 0 to 1, by how dark it is. zoom: how far the view is magnified. lamp: the one you wear. */
  follow(camera: T.PerspectiveCamera, need: number, dt: number, zoom = 1, car?: CarLamps, lamp: Beam = worn) {
    camera.getWorldDirection(to)
    own.setFromMatrixPosition(camera.matrixWorld)
    // From the brow, a little to the left, so that a gun held in front of you
    // has a lit side and a dark one.
    at.set(-0.09, 0.13, 0.02).applyQuaternion(camera.quaternion).add(own)
    // Look out of a car's side window and it is your own lamp that helps.
    const away = car ? Math.abs(wrap(Math.atan2(to.x, -to.z) - car.yaw)) : 0,
      want = car ? 1 - Math.max(0, Math.min(1, (away - 0.75) / 0.3)) : 0
    this.car += Math.max(-dt * 5, Math.min(dt * 5, want - this.car))
    if (this.fresh || !car) this.car = want
    const k = car ? this.car : 0
    if (car && k > 0) {
      const flat = Math.cos(car.dip)
      to.lerp(own.set(Math.sin(car.yaw) * flat, -Math.sin(car.dip), -Math.cos(car.yaw) * flat), k).normalize()
      at.lerp(own.set(car.x, car.y, car.z), k)
    }
    // It trails the head by some 70 ms, and is exactly still once that is:
    // Low and Medium keep a picture of the street while nothing moves.
    const gap = this.aim.distanceTo(to)
    if (this.fresh || gap < 0.0006 || gap > 0.9 || dt <= 0) this.aim.copy(to)
    else this.aim.lerp(to, 1 - Math.exp(-dt / 0.07)).normalize()
    this.fresh = false
    this.from.copy(at)
    const mix = (key: keyof Beam) => lamp[key] + (carLamps[key] - lamp[key]) * k,
      tight = 1 + (Math.max(1, zoom) - 1) * (1 - k)
    // Down a scope it narrows to what the scope shows, and carries further.
    this.angle = mix('angle') / tight ** 0.55
    this.penumbra = mix('soft')
    // For the lighting: whose lamp it is (src/darkness.ts).
    this.decay = -1 - k
    this.distance = Math.min(130, mix('reach') * tight ** 0.55)
    this.strength = need
    this.intensity = need * mix('power') * tight ** 0.8 * (car ? 1 + (car.power - 1) * k : 1)
    const soft = darkUniforms.lampSoft.value
    soft[0] = mix('spill') / tight ** 0.8
    soft[1] = mix('near')
    soft[3] = mix('lift')
    this.position.copy(this.from)
    this.target.position.copy(this.from).add(this.aim)
    this.updateMatrixWorld()
    this.target.updateMatrixWorld()
    // The same lamp for what has shaders of its own, as the eye has it.
    const { beamAt, beamWay, beamHue, beamSoft } = beamUniforms
    eye.copy(camera.matrixWorld).invert()
    at.copy(this.from).applyMatrix4(eye).toArray(beamAt.value)
    beamAt.value[3] = Math.cos(this.angle)
    at.copy(this.aim).transformDirection(eye).toArray(beamWay.value)
    beamWay.value[3] = this.distance
    // Of what faces the lamp or doesn't, about this much.
    this.color.toArray(beamHue.value).forEach((v, i) => (beamHue.value[i] = v * this.intensity * 0.2))
    beamSoft.value[0] = soft[0]
    beamSoft.value[1] = soft[1]
  }
  /**
   * What a kept picture of the street depends on. The strength goes by coarse
   * steps, or nightfall would have the street drawn anew several times a second.
   */
  get key() {
    return [Math.round(this.intensity / 10), this.distance.toFixed(1), ...this.from.toArray().map((v) => v.toFixed(3)), ...this.aim.toArray().map((v) => v.toFixed(4))].join()
  }
}
