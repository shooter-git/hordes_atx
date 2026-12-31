import * as T from 'three'
import { model } from './gear'
import { bazooka, rocketLauncher } from './launchers'

// The shoulder tubes: metres from the mouth to the open back.
export const tubes: Record<string, number> = { [rocketLauncher]: 0.91, [bazooka]: 1.43 }

type Thrown = { body: T.Group; long: number; v: T.Vector3; w: T.Vector3; floor: number; age: number; struck: number; rest: boolean }
const spare = 2, lies = 40, wide = 0.055
const axis = new T.Vector3(), turn = new T.Quaternion(), level = new T.Quaternion()

// A tube flung away after its one shot: it strikes with one end, rocks over onto
// the other and lies there for a while. No more than two at once.
export class SpentTubes extends T.Group {
  private list: Thrown[] = []
  constructor(private landed: (at: T.Vector3, hard: number) => void) {
    super()
  }
  get live() {
    return this.list.length
  }
  // at: where the weapon's own origin is, which is over its grip.
  toss(name: string, at: T.Vector3, turned: T.Quaternion, out: T.Vector3, floor: number) {
    const long = tubes[name], held = model(name, 'low'), body = new T.Group()
    if (!long) return
    // About the middle of the tube, so that it turns over like one.
    const ends = held.userData.pivots as Record<string, { at?: number[] }> | undefined, mouth = ends?.muzzle?.at, back = ends?.breech?.at
    if (mouth && back) held.position.set(-(mouth[0] + back[0]) / 2, -(mouth[1] + back[1]) / 2, -(mouth[2] + back[2]) / 2)
    for (const m of held.children) if (m.name === 'load') m.visible = false
    body.add(held)
    body.quaternion.copy(turned)
    body.position.copy(held.position).negate().applyQuaternion(turned).add(at)
    // It has fallen for a moment already, and may have come below a kerb.
    body.position.y = Math.max(body.position.y, floor + wide)
    if (this.list.length >= spare) this.drop(this.list[0])
    this.list.push({ body, long, v: out.clone(), w: new T.Vector3(0.4, 1.8, 0.6).applyQuaternion(turned), floor, age: 0, struck: 0, rest: false })
    this.add(body)
  }
  empty() {
    while (this.list.length) this.drop(this.list[0])
  }
  private drop(t: Thrown) {
    this.remove(t.body)
    this.list.splice(this.list.indexOf(t), 1)
  }
  update(dt: number) {
    for (const t of [...this.list]) {
      t.age += dt
      if (t.age > lies) {
        this.drop(t)
        continue
      }
      // Shrinks away in its last half second, as all litter does.
      t.body.scale.setScalar(Math.min(1, (lies - t.age) * 2 + 0.01))
      if (!t.rest) this.fall(t, dt)
    }
  }
  private fall(t: Thrown, dt: number) {
    const { body, v, w } = t, speed = w.length()
    v.y -= 9.81 * dt
    body.position.addScaledVector(v, dt)
    if (speed > 0.01) body.quaternion.premultiply(turn.setFromAxisAngle(axis.copy(w).divideScalar(speed), speed * dt))
    axis.set(0, 0, 1).applyQuaternion(body.quaternion)
    const low = t.floor + wide + (Math.abs(axis.y) * t.long) / 2
    if (body.position.y > low || v.y > 0) return
    const hard = -v.y
    body.position.y = low
    if (hard > 0.6 && t.struck++ < 4) this.landed(body.position, hard)
    v.multiplyScalar(0.6).setY(hard * 0.3)
    // The end that is still up comes down next.
    const tip = axis.y, spin = w.y * 0.6
    w.copy(axis.set(axis.z, 0, -axis.x).normalize()).multiplyScalar(tip * 6).setY(spin)
    if (Math.abs(tip) > 0.04 || hard > 0.6) return
    // Flat along whichever way it points.
    axis.set(0, 0, 1).applyQuaternion(body.quaternion)
    level.setFromUnitVectors(axis, axis.clone().setY(0).normalize())
    body.quaternion.premultiply(level)
    body.position.y = t.floor + wide
    t.rest = true
  }
}
