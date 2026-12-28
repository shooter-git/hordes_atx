import { lampsAt } from './fleetModel'
import type { CarLamps } from './headlamp'
import type { Simulation, Vehicle } from './sim'

/** What the lamps of the vehicle you are in are doing: where they are, whether they still work. */
export class DrivingLamps {
  private speed = 0
  private last = ''
  // Seconds a knock keeps them out.
  private out = 0
  at(sim: Simulation, v: Vehicle | undefined, dt: number): CarLamps | undefined {
    const head = v && !v.air && !v.bag && !v.wing && v.hp > 0 ? lampsAt[v.name]?.head : undefined
    if (!v || !head) {
      this.last = ''
      return
    }
    if (this.last !== v.id) {
      this.last = v.id
      this.out = 0
    } else if (Math.abs(v.speed - this.speed) > 9) this.out = 0.4
    this.speed = v.speed
    this.out -= dt
    const s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      [side, up, front] = head,
      two = side > 0.1,
      // Badly bent, one of the two has gone; near its end the other fails now and then.
      lame = two && v.hp < 50,
      tick = sim.state.tick,
      blink = v.hp < 25 && ((tick >> 3) * 7919) % 23 < 4,
      ahead = 0.4 - front,
      right = lame ? side : 0,
      x = v.x + s * ahead + c * right,
      z = v.z - c * ahead + s * right,
      far = 14
    // The road goes up and down, and the car with it.
    const fall = v.y - sim.ground(v.x + s * far, v.z - c * far, v.y + 1)
    return {
      x, y: v.y + up, z, yaw: v.yaw,
      dip: Math.atan2(Math.max(-3, Math.min(3, fall)), far) + 0.05,
      power: (this.out > 0 || blink ? 0.04 : 1) * (lame ? 0.6 : two ? 1 : 0.7),
    }
  }
}
