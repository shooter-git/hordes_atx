import { ball, basket } from './basket'
import { blown, gunnerEye, outside, stops, tied, trim, type Anchor, type Fans } from './balloonKits'
import { clamp, within } from './city'
import districts from './data/districts.json'
import { simulationHz } from './gridPower'
import { looking } from './openCraft'
import type { Command, Player, Pos, Simulation, Vehicle } from './sim'
import { gear } from './upgrades'
export { ball, basket } from './basket'

// The hot air balloon. It waits tethered on open grass; where, is this one
// entry. Nothing else here knows a place on the map.
export const mooring: { x: number; z: number; yaw: number } = districts.balloon
export const balloonName = 'Hot air balloon'

const dt = 1 / simulationHz
export const balloonSpec = {
  // One second of burner takes a litre of propane and adds this much lift.
  tank: 100,
  bottle: 35,
  burn: 0.11,
  vent: 0.2,
  // Lift left alone settles a little under neutral, in this many seconds.
  settle: -0.1,
  cooling: 15,
  lift: 4,
  drag: 0.08,
  ceiling: 460,
  riders: 3,
  // Metres a second with which the basket meets the ground unhurt.
  soft: 5.2,
  noise: 75,
  // A push to the pilot's left or right, metres a second through the air: more
  // than the wind by the ground, well under it aloft.
  push: 3.5,
  // How far above and below the pilot reads the wind.
  look: 50,
  // A hole for each hit; a full set brings the balloon down whatever is burnt.
  leak: 1 / 420,
  patch: 9,
  // Game hours alone and out of sight before its crew brings it home.
  adrift: 0.5,
}
export type Bag = {
  landed: boolean
  // Lift over weight: 0 floats, more climbs.
  lift: number
  vx: number
  vy: number
  vz: number
  fuel: number
  // 0 whole to 1 in ribbons.
  leak: number
  // The burner's flame and the vent's opening, 0 to 1, as they are drawn.
  flame: number
  vent: number
  strike: number
  // Where it was moored, so that an untouched one follows its config entry.
  home?: [number, number]
  // Seconds of patching so far, and by whom.
  patch?: number
  mender?: string
  // The hour everyone left it.
  left?: number
  // Its kits at work (src/balloonKits.ts). aim: where the gun on the rim
  // points. gunner: how far the pilot has stepped up to it, 0 to 1.
  anchor?: Anchor
  fans?: Fans
  aim?: { yaw: number; pitch: number }
  gunner?: number
}
export const moored = (): Bag => ({
  landed: true, lift: -0.1, vx: 0, vy: 0, vz: 0, fuel: balloonSpec.tank, leak: 0, flame: 0, vent: 0, strike: 0, home: [mooring.x, mooring.z],
})

// ---- The wind ----
// Slow near the ground and faster above, and it veers with height: every
// 400 m it goes once round the compass. So some height always blows any way
// a pilot wants to go. From the ground's south-easterly it swings through
// north; about 150 m up it blows east, over the lake to downtown.
const round = 400
export function wind(y: number, hours: number) {
  const h = Math.max(0, y - 8),
    speed = 1.4 + 8.4 * (1 - Math.exp(-h / 105)),
    // Through the day the layers slide up and down by some 20 m.
    toward = -0.79 + ((h + 20 * Math.sin(hours * 0.9)) / round) * Math.PI * 2
  return { x: Math.sin(toward) * speed, z: -Math.cos(toward) * speed, speed, toward }
}

// ---- Contacts ----
// Points of the ball at which it is tested against walls, as shares of its
// half width and half height.
const rings: [number, number][] = [[0.42, -0.98], [0.8, -0.62], [1, 0], [0.78, 0.63]]
const around = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)] as const)
type Press = { depth: number; nx: number; nz: number; over: boolean; cloth: boolean }
/** How far the balloon at x, y, z is pushed into what stands there, and which way out. */
export function pressed(sim: Simulation, v: Vehicle, x: number, y: number, z: number): Press | undefined {
  let depth = 0,
    nx = 0,
    nz = 0,
    over = false,
    cloth = false
  for (const [w, h] of rings)
    for (const [s, c] of around) {
      const dx = s * w * ball.r,
        dz = c * w * ball.r
      if (!sim.solid(x + dx, y + ball.y + h * ball.h, z + dz)) continue
      depth++
      nx -= s
      nz -= c
      cloth = true
    }
  if (sim.solid(x, y + ball.y + ball.h, z)) {
    depth++
    over = cloth = true
  }
  const sin = Math.sin(v.yaw),
    cos = Math.cos(v.yaw)
  for (const h of [0.42, 1.25, 2.5])
    for (const [u, w] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
      const a = u * basket.w,
        b = w * basket.d
      const dx = a * cos - b * sin,
        dz = a * sin + b * cos
      if (!sim.solid(x + dx, y + h, z + dz)) continue
      depth += 1.5
      nx -= dx
      nz -= dz
    }
  // Trees give at the edge of the crown and hold at the heart of it.
  for (const o of sim.trees(x, y, z, ball.r + 2)) {
    const d = Math.hypot(x - o.x, z - o.z)
    if (!o.w || !o.h) {
      // A lamp or sign post stops the basket.
      if (d >= o.r + 0.95 || y > o.y + 3) continue
      depth += 1.95 + o.r - d
      nx += (x - o.x) / (d || 1)
      nz += (z - o.z) / (d || 1)
      continue
    }
    const wide = o.w * 0.6,
      tall = o.h * 0.26,
      mid = o.y + o.h * 0.66
    const trunk = d < o.r + 1 && y < mid,
      low = (d / (wide + 1)) ** 2 + ((y + 0.6 - mid) / (tall + 0.6)) ** 2,
      high = (d / (wide + ball.r)) ** 2 + ((y + ball.y - mid) / (tall + ball.h)) ** 2
    const q = trunk ? 0 : Math.min(low, high)
    if (q >= 1) continue
    depth += 1 - q
    nx += (x - o.x) / (d || 1)
    nz += (z - o.z) / (d || 1)
    cloth ||= high < low
  }
  if (!depth) return
  const n = Math.hypot(nx, nz)
  return { depth, nx: n ? nx / n : 0, nz: n ? nz / n : 0, over, cloth }
}

const slew = (a: number, b: number, rate: number) => a + clamp(b - a, -dt * rate, dt * rate)
/** One tick of flight. c is absent when nobody is aboard. Gives the speed of a blow, if there was one. */
export function drift(sim: Simulation, v: Vehicle, c?: Command): { hit: number; cloth: boolean; edge: boolean; down: number } {
  const b = v.bag!,
    k = balloonSpec,
    side = clamp(c?.right ?? 0),
    // A thumb pushed sideways on the stick neither burns nor vents.
    f = Math.abs(side) > Math.abs(c?.forward ?? 0) ? 0 : clamp(c?.forward ?? 0),
    out = { hit: 0, cloth: false, edge: false, down: 0 }
  const burning = !!c && b.fuel > 0 && !!(c.power || f > 0.3),
    venting = !!c && !burning && !!(c.brake || c.jump || f < -0.3)
  b.flame = slew(b.flame, burning ? 1 : 0, burning ? 9 : 5)
  b.vent = slew(b.vent, venting ? 1 : 0, 3)
  b.strike = Math.max(0, b.strike - dt)
  if (burning) b.fuel = Math.max(0, b.fuel - dt)
  // On the anchor line the pilot light keeps it level by itself.
  const loss = (b.lift - k.settle) / k.cooling + b.leak * 0.13,
    held = b.anchor?.on ? b.anchor : undefined,
    pilot = held && c && !burning && !venting && b.fuel > 0 ? trim(b, loss, k.burn) : 0
  if (pilot) b.fuel = Math.max(0, b.fuel - gear.anchor.burn * dt)
  b.lift += dt * ((burning ? 1 : pilot) * k.burn - b.vent * k.vent - loss)
  // However torn, it comes down as a parachute would: never a fall.
  b.lift = clamp(b.lift, -0.34, 0.5)
  if (b.landed) {
    b.vx = b.vz = b.vy = v.speed = 0
    if (b.lift > 0.015) {
      b.landed = false
      b.vy = 0.1
    }
    return out
  }
  const air = wind(v.y, sim.state.hours)
  // The push goes across the way the pilot looks. It answers sooner than the wind.
  const facing = v.yaw + looking(c?.yaw ?? 0, Infinity),
    push = blown(b, v, side, facing, k.push) * side,
    lag = held ? 1.2 : 3.6 - 1.6 * Math.abs(side)
  const across = (wind: number, way: number, off: number) => (held ? tied(wind, way * push, off) : wind + way * push)
  b.vx += ((across(air.x, Math.cos(facing), v.x - (held?.x ?? 0)) - b.vx) * dt) / lag
  b.vz += ((across(air.z, Math.sin(facing), v.z - (held?.z ?? 0)) - b.vz) * dt) / lag
  b.vy += dt * (k.lift * b.lift - k.drag * b.vy * Math.abs(b.vy) - 0.12 * b.vy)
  // The line is only paid out under the burner, and only so far.
  if (held && b.vy > 0) {
    if (v.y >= held.y + gear.anchor.height) {
      b.vy = 0
      b.lift = Math.min(b.lift, 0.05)
    } else if (!burning) b.vy -= b.vy * dt * 2
  }
  const top = sim.ground(v.x, v.z) + k.ceiling
  if (v.y > top) b.vy = Math.min(b.vy, 0)

  // Across the ground: into nothing that presses harder than what it is in.
  let here: Press | undefined
  for (let i = 0; i < 2; i++) {
    const x = v.x + b.vx * dt,
      z = v.z + b.vz * dt
    if (!within(x, z, sim.boundary)) {
      // The edge of the map is still air: along it, or not at all.
      out.edge = true
      if (within(x, v.z, sim.boundary)) b.vz = 0
      else if (within(v.x, z, sim.boundary)) b.vx = 0
      else b.vx = b.vz = 0
      continue
    }
    const at = pressed(sim, v, x, v.y, z)
    if (!at || at.depth <= ((here ??= pressed(sim, v, v.x, v.y, v.z))?.depth ?? 0) + 1e-9) {
      v.x = x
      v.z = z
      break
    }
    // What meets it turns it aside: the way in is lost, the way along kept.
    const into = b.vx * at.nx + b.vz * at.nz
    if (!b.strike && into < -0.7) {
      out.hit = -into
      out.cloth = at.cloth
      b.strike = 0.9
    }
    if (into < 0) {
      b.vx -= at.nx * into * 1.25
      b.vz -= at.nz * into * 1.25
    } else if (!at.nx && !at.nz) b.vx = b.vz = 0
    else break
  }
  v.speed = Math.hypot(b.vx, b.vz)

  const y = v.y + b.vy * dt,
    floor = sim.support(v.x, v.z, v.y + 0.4)
  if (!floor.inside && y <= floor.y) {
    out.down = -b.vy
    v.y = floor.y
    // It stays down unless there is lift enough to go on.
    if (b.lift < 0.05) {
      b.landed = true
      b.vx = b.vz = v.speed = 0
    }
    b.vy = 0
    return out
  }
  const then = pressed(sim, v, v.x, y, v.z)
  if (then && then.depth > (pressed(sim, v, v.x, v.y, v.z)?.depth ?? 0) + 1e-9) {
    if (!b.strike && Math.abs(b.vy) > 1) {
      out.hit = Math.abs(b.vy) * 0.6
      out.cloth = then.cloth
      b.strike = 0.9
    }
    // Held under an eave or on a tree: whatever is left of the wind frees it.
    if (b.vy > 0) b.lift = Math.min(b.lift, 0.05)
    b.vy = 0
  } else v.y = y
  return out
}

// ---- The people in the basket ----
// Where each stands when they look level: the pilot under the burner, then
// up to three more, right and ahead of the middle.
const places: [number, number][] = [[-0.3, -0.12], [0.42, 0.3], [0.42, -0.36], [-0.45, 0.42]]
const placeOf = (v: Vehicle, id: string) => places[v.driver === id ? 0 : 1 + Math.max(0, v.riders?.indexOf(id) ?? 0)] ?? places[0]
const swing = (v: Vehicle, right: number, ahead: number): [number, number] => {
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw)
  return [v.x + right * c + ahead * s, v.z + right * s - ahead * c]
}
/** The floor under someone aboard. */
export function stood(v: Vehicle, id: string): Pos {
  const [x, z] = swing(v, ...placeOf(v, id))
  return { x, y: v.y + basket.floor, z }
}
/**
 * Their eyes. To look down they step to the rim and lean out over it, so that
 * neither the wicker nor the floor is in the way of a shot straight down.
 */
export function lookout(v: Vehicle, p: Player): Pos {
  const [r, a] = placeOf(v, p.id),
    turn = p.yaw - v.yaw,
    s = Math.sin(turn),
    c = Math.cos(turn)
  const t = clamp((-p.pitch - 0.12) / 0.6, 0),
    lean = t * t * (3 - 2 * t)
  const out = outside(v),
    reach = Math.min((basket.w + out) / Math.max(1e-3, Math.abs(s)), (basket.d + out) / Math.max(1e-3, Math.abs(c)))
  const [x, z] = swing(v, r + (s * reach - r) * lean, a + (c * reach - a) * lean),
    y = v.y + basket.floor + 1.62 - 0.13 * lean,
    man = v.driver === p.id ? (v.bag?.gunner ?? 0) : 0
  if (!man) return { x, y, z }
  // Up to the gun on the rim, or back from it.
  const eye = gunnerEye(v, p),
    m = man * man * (3 - 2 * man)
  return { x: x + (eye.x - x) * m, y: y + (eye.y - y) * m, z: z + (eye.z - z) * m }
}
/** Seats the pilot after a tick of flight. The gun on the rim has stops. */
export function aboard(v: Vehicle, p: Player, c: Command, gun = false) {
  Object.assign(p, stood(v, p.id), {
    speed: 0,
    yaw: v.yaw + looking(c.yaw ?? 0, Infinity),
    pitch: clamp(c.pitch ?? 0, gun ? stops.down : -1.49, gun ? stops.up : 1.49),
    aim: !!c.aim,
  })
}

/** Where a segment first meets the envelope, as a share of its length. */
export function envelopeHit(a: Pos, b: Pos, v: Vehicle): number | undefined {
  const ox = (a.x - v.x) / ball.r,
    oy = (a.y - v.y - ball.y) / ball.h,
    oz = (a.z - v.z) / ball.r
  const dx = (b.x - a.x) / ball.r,
    dy = (b.y - a.y) / ball.h,
    dz = (b.z - a.z) / ball.r
  const q = dx * dx + dy * dy + dz * dz,
    h = ox * dx + oy * dy + oz * dz,
    n = ox * ox + oy * oy + oz * oz - 1
  // From inside, the round leaves through the far wall.
  const root = h * h - q * n
  if (root < 0 || !q) return
  const t = (-h + (n < 0 ? 1 : -1) * Math.sqrt(root)) / q
  return t >= 0 && t <= 1 ? t : undefined
}
