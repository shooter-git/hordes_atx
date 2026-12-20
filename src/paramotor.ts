import { clamp, within } from './city'
import { simulationHz } from './gridPower'
import type { Command, Player, Simulation, Vehicle } from './sim'

export const shores = { x: -1007, z: 1460, yaw: 0.2 }
export const packedWing = () => ({
  landed: true,
  inflation: 0,
  throttle: 0,
  bank: 0,
  brake: 0,
  vy: 0,
  fuel: 8,
  phase: 0,
  strike: 0,
})
export type Wing = ReturnType<typeof packedWing>

const dt = 1 / simulationHz
const slew = (a: number, b: number, rate: number) => a + clamp(b - a, -dt * rate, dt * rate)

// The propeller adds energy, not vertical thrust. The wing returns to trim
// speed on its own. Excess power buys height; braking trades speed for a
// brief reduction in sink, then loses lift as the canopy approaches stall.
export function powerWing(sim: Simulation, v: Vehicle, p: Player, c: Command) {
  const w = v.wing!
  const f = clamp(c.forward ?? 0),
    turn = clamp(c.right ?? 0)
  const brake = c.brake ? 1 : Math.max(0, -f)
  const power = w.fuel > 0 && brake < 0.2 ? (c.fire ? 1 : Math.max(0, f)) : 0
  w.throttle = slew(w.throttle, power, power > w.throttle ? 1.65 : 2.5)
  w.fuel = Math.max(0, w.fuel - (dt * w.throttle * (1.2 + 2.8 * w.throttle)) / 3600)
  w.brake = slew(w.brake, brake, 2)
  w.strike = Math.max(0, w.strike - dt)
  if (w.landed) {
    w.bank = slew(w.bank, 0, 1.5)
    v.yaw += turn * dt * (1.45 - 0.12 * v.speed)
    v.speed = slew(v.speed, 8 * w.throttle * (1 - w.brake), power > 0.1 ? 3.9 : 6)
    w.inflation = slew(w.inflation, Math.min(1, v.speed / 4), 0.67)
    if (v.speed > 6.6 && w.inflation > 0.94 && w.throttle > 0.8) {
      w.landed = false
      w.vy = 1.1
    }
  } else {
    w.bank += (turn * 0.56 - w.bank) * dt * 2.25
    v.yaw += (dt * 9.81 * Math.tan(w.bank)) / Math.max(7, v.speed)
    const trim = 10.8 + w.throttle * 0.8 - 5.9 * w.brake
    const flare = Math.max(v.speed - trim, 0) * 0.36
    v.speed += dt * (trim - v.speed) * 1.24
    const stall = Math.max(0, 7.4 - v.speed) * w.brake
    let climb = 4.5 * w.throttle - 1.32 + flare - 2 * w.bank * w.bank - stall * 1.5
    if (v.y > 330) climb = Math.min(climb, 0)
    w.vy = slew(w.vy, climb, 4.5)
  }
  w.phase = (w.phase + dt * v.speed * 1.53) % (Math.PI * 2)
  let damage = 0
  const sin = Math.sin(v.yaw),
    cos = Math.cos(v.yaw)
  const x = v.x + v.speed * sin * dt,
    z = v.z - v.speed * cos * dt
  const support = sim.support(x, z, v.y + 0.36)
  const edge = !within(x, z, sim.boundary)
  // Probe both the suspended pilot and the curved fabric. A strike sheds
  // speed and forces a heading change; the boundary itself is a soft limit.
  const obstructed =
    support.inside ||
    support.y > v.y + 0.36 ||
    [-0.64, 0.64].some((u) => sim.solid(x + cos * u, v.y + 1.12, z + sin * u)) ||
    (w.inflation > 0.8 &&
      [-4.6, -2.3, 0, 2.3, 4.6].some((u) =>
        sim.solid(x + cos * u, v.y + 7.95 - 0.075 * u * u - u * Math.sin(w.bank), z + sin * u)
      ))
  if (edge || obstructed) {
    if (!edge && !w.strike && v.speed > 3) damage = v.speed * 2.5
    if (v.speed > 0.4 && !w.strike) v.yaw += Math.PI
    w.strike = 0.4
    v.speed = 0
    w.vy = Math.min(w.vy, 0)
  } else {
    v.x = x
    v.z = z
  }
  const floor = edge || obstructed ? sim.support(v.x, v.z, v.y + 0.36) : support
  if (w.landed && v.y - floor.y > 0.45) w.landed = false
  if (w.landed || v.y + w.vy * dt <= floor.y) {
    if (!w.landed) {
      damage += Math.max(0, -w.vy - 2.65) * 11
      v.speed = Math.min(v.speed, 5)
    }
    w.landed = true
    w.vy = 0
    v.y = floor.y
    if (floor.y <= 0.01 && sim.wet(v.x, v.z)) damage = 100
  } else v.y += w.vy * dt
  Object.assign(p, {
    x: v.x,
    y: v.y,
    z: v.z,
    speed: v.speed,
    yaw: v.yaw + (c.yaw ?? 0),
    pitch: clamp(c.pitch ?? 0, -1.46, 1.46),
    aim: false,
  })
  return damage
}
