import { clamp, within } from './city'
import { simulationHz } from './gridPower'
import type { Command, Player, Simulation, Vehicle } from './sim'
import { gear } from './upgrades'
import { garagePoint } from './garagePlan'
import { looking, swing, type Sway } from './openCraft'

// The paramotor waits on the top deck of the county garage at San Antonio and
// West 10th, at the flat west end, facing east down the garage's length: about
// 60 m of open deck, of which a launch needs under 10.
const [padX, padZ] = garagePoint(-24, 10),
  [eastX, eastZ] = garagePoint(1, 0)
export const pad = { x: padX, z: padZ, yaw: Math.atan2(eastX - garagePoint(0, 0)[0], garagePoint(0, 0)[1] - eastZ) }
// Where it waited before, on the Auditorium Shores lawn. Saves that left it
// parked there find it on the garage.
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
  out: 0,
  gun: false,
  asked: 0,
})
// out, gun, asked: the pilot's hands between the brakes and the gun (changeOver).
// sway: the pilot swinging on the lines after a shot.
// mechanic, repair: who is putting a wreck back together, and the seconds spent on it.
export type Wing = ReturnType<typeof packedWing> & { sway?: Sway; mechanic?: string; repair?: number }

const dt = 1 / simulationHz
const slew = (a: number, b: number, rate: number) => a + clamp(b - a, -dt * rate, dt * rate)

// A narrow trunk under an ellipsoidal crown. Test the pilot and cage
// separately from the arched foil, which rises from behind during launch.
function treeContact(sim: Simulation, v: Vehicle, x: number, z: number, sin: number, cos: number) {
  const trees = sim.nearWing(x, v.y, z)
  if (!trees) return false
  const w = v.wing!,
    fill = w.inflation
  const spread = 0.44 + 0.56 * fill,
    half = 4.81 * spread
  const tilt = (1 - fill) * 1.55,
    up = Math.cos(tilt),
    back = Math.sin(tilt)
  for (const tree of trees) {
    if (!tree.h || !tree.w) continue
    const level = v.y - tree.y
    if (level > tree.h || level + 8.6 < 0) continue
    const dx = tree.x - x,
      dz = tree.z - z
    const lateral = dx * cos + dz * sin,
      aft = dz * cos - dx * sin
    const distance = dx * dx + dz * dz
    const trunk = tree.r + 0.71
    // Ignore existing penetrations when turning away from a contact.
    if (w.strike > 0 && aft > 0 && distance > (tree.x - v.x) ** 2 + (tree.z - v.z) ** 2) continue
    if (distance < trunk * trunk && level + 1.7 >= 0) return true
    const center = 0.68 * tree.h,
      ry = 0.32 * tree.h
    const gap = Math.max(0, Math.sqrt(distance) - 0.71)
    const vertical = Math.max(0, level - center, center - level - 1.7)
    if ((gap / tree.w) ** 2 + (vertical / ry) ** 2 < 1) return true
    if (fill < 0.1) continue
    const u = clamp(lateral, -half, half),
      s = u / half
    const arc = (6.76 - 1.78 * s * s) * spread
    const height = level + 0.118 + 1.072 * fill + arc * up - u * Math.sin(w.bank * 0.55)
    if (height < 0 || height > tree.h) continue
    const front = 0.49 * (1 - fill) + back * arc + 0.66 * s * s * fill
    const chord = 1.39 * Math.sqrt(1 - 0.9 * s * s) * fill
    const depth = Math.max(0, Math.abs(aft - front) - chord)
    const d = (lateral - u) ** 2 + depth * depth
    if (d < tree.r ** 2 || d / tree.w ** 2 + ((height - center) / ry) ** 2 < 1) return true
  }
  return false
}

// The propeller adds energy, not vertical thrust. The wing returns to trim
// speed on its own. Excess power buys height; braking trades speed for a
// brief reduction in sink, then loses lift as the canopy approaches stall.
export function powerWing(sim: Simulation, v: Vehicle, p: Player, c: Command) {
  const w = v.wing!
  // A larger wing kit: less sink and a softer landing, slower in roll.
  const big = !!v.kits?.wing,
    k = gear.wing
  const f = clamp(c.forward ?? 0),
    turn = clamp(c.right ?? 0)
  const brake = c.brake ? 1 : Math.max(0, -f)
  const power = w.fuel > 0 && brake < 0.2 ? (c.power ? 1 : Math.max(0, f)) : 0
  w.throttle = slew(w.throttle, power, power > w.throttle ? 1.65 : 2.5)
  w.fuel = Math.max(0, w.fuel - (dt * w.throttle * (1.2 + 2.8 * w.throttle)) / 3600)
  w.brake = slew(w.brake, brake, 2)
  w.strike = Math.max(0, w.strike - dt)
  swing(v, dt)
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
    w.bank += (turn * 0.56 * (big ? k.roll : 1) - w.bank) * dt * 2.25 * (big ? k.roll : 1)
    v.yaw += (dt * 9.81 * Math.tan(w.bank)) / Math.max(7, v.speed)
    const trim = 10.8 + (big ? k.trim : 0) + w.throttle * 0.8 - 5.9 * w.brake
    const flare = Math.max(v.speed - trim, 0) * 0.36
    v.speed += dt * (trim - v.speed) * 1.24
    const stall = Math.max(0, 7.4 - v.speed) * w.brake
    let climb = 4.5 * w.throttle - 1.32 * (big ? 1 - k.sink : 1) + flare - 2 * w.bank * w.bank - stall * 1.5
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
    treeContact(sim, v, x, z, sin, cos) ||
    [-0.64, 0.64].some((u) => sim.solid(x + cos * u, v.y + 1.12, z + sin * u)) ||
    (w.inflation > 0.8 &&
      [-4.6, -2.3, 0, 2.3, 4.6].some((u) =>
        sim.solid(x + cos * u, v.y + 7.95 - 0.075 * u * u - u * Math.sin(w.bank), z + sin * u)
      ))
  if (edge || obstructed) {
    if (!edge && !w.strike && v.speed > 3) damage = v.speed * 2.5
    if (v.speed > 0.4 && !w.strike) v.yaw += Math.PI
    // A running pilot needs a moment to pull the fallen wing away from
    // the trunk. Do not bounce back into it as the fabric rises behind.
    w.strike = w.landed ? 1.5 : 0.4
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
      damage += Math.max(0, -w.vy - 2.65 * (big ? k.landing : 1)) * 11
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
    yaw: v.yaw + looking(c.yaw ?? 0),
    pitch: clamp(c.pitch ?? 0, -1.46, 1.46),
    aim: !!c.aim,
  })
  return damage
}
