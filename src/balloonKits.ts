import type { Bag } from './balloon'
import { basket } from './basket'
import { clamp } from './city'
import { simulationHz } from './gridPower'
import { gear } from './upgrades'
import type { Player, Pos, Vehicle } from './sim'

// What the balloon's kits do. Places are in the model's metres: right, up and
// ahead of the middle of the ground under the basket.
const dt = 1 / simulationHz
// Dropped from the rack, and fired from the battery.
export const bomb = 'Propane bomb'
export const rocket = 'Sky rocket'
const slew = (a: number, b: number, rate: number) => a + clamp(b - a, -dt * rate, dt * rate)

/** A place that far right, up and ahead of the basket, in the world. */
export function placed(v: Pos & { yaw: number }, [right, up, ahead]: readonly [number, number, number]): Pos {
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw)
  return { x: v.x + right * c + ahead * s, y: v.y + up, z: v.z + right * s - ahead * c }
}

// ---- The gun's rail ----
// It runs round the outside of the rim, clear of the racks below it, and the
// gun rolls along it to whichever side the pilot looks. So its rounds always
// leave outward, and the stops on its pitch keep them under the cloth.
export const rail = { w: basket.w + 0.4, d: basket.d + 0.4, y: basket.rim + 0.1 }
export const stops = { up: 0.87, down: -1.4 }
const pivot = rail.y + 0.15,
  barrel = 0.72
/** Metres from the middle to the rail, that far round from the basket's front. */
export const railAt = (turn: number) => (Math.abs(Math.sin(turn) / rail.w) ** 5 + Math.abs(Math.cos(turn) / rail.d) ** 5) ** -0.2
/** A point that far along the gun's barrel from its pivot, and above it. */
export function gunAt(v: Pos & { yaw: number }, yaw: number, pitch: number, along = barrel, above = 0): Pos {
  const t = yaw - v.yaw,
    r = railAt(t),
    out = Math.cos(pitch) * along - Math.sin(pitch) * above,
    p = placed(v, [Math.sin(t) * r, pivot + Math.sin(pitch) * along + Math.cos(pitch) * above, Math.cos(t) * r])
  return { x: p.x + Math.sin(yaw) * out, y: p.y, z: p.z - Math.cos(yaw) * out }
}
/** Behind the gun, along its sights. */
export const gunnerEye = (v: Vehicle, p: Pick<Player, 'yaw' | 'pitch'>) => gunAt(v, p.yaw, clamp(p.pitch, stops.down, stops.up), -0.62, 0.23)

// ---- The racks ----
/** Where the nth bomb hangs: four to a side, let go from alternate sides. */
export const hung = (n: number): [number, number, number] => [(n % 2 ? 1 : -1) * (basket.w + 0.2), 0.5, 0.51 - (n >> 1) * 0.34]
/** The mouth of the nth of the five tubes at the basket's front (1) or back (-1). */
export const tube = (n: number, side: number): [number, number, number] => [(n - 2) * 0.2, 0.98, side * (basket.d + 0.27)]
/** Metres the people aboard must lean out to see past what hangs on the basket. */
export const outside = (v: Vehicle) => (v.kits?.rimgun || v.kits?.bombs || v.kits?.fireworks ? 0.58 : 0.26)

// ---- The fans ----
export type Fans = { spin: number; to: number }
/** Runs the fans toward the push, on the burner's propane, and gives its strength. */
export function blown(b: Bag, v: Vehicle, side: number, facing: number, still: number) {
  if (!v.kits?.fans) return still
  const k = gear.fans,
    on = !!side && b.fuel > 0 && !b.landed,
    f = (b.fans ??= { spin: 0, to: v.yaw + Math.PI / 2 })
  f.spin = slew(f.spin, on ? Math.abs(side) : 0, 2.5)
  if (!on) return b.fuel > 0 ? k.push : still
  const want = facing + (side > 0 ? Math.PI / 2 : -Math.PI / 2)
  f.to += clamp(Math.atan2(Math.sin(want - f.to), Math.cos(want - f.to)), -dt * 7, dt * 7)
  b.fuel = Math.max(0, b.fuel - k.burn * Math.abs(side) * dt)
  return k.push
}

// ---- The anchor line ----
// It runs out straight down and holds the balloon over the spot it bites on.
// line: metres of it that are out. up: it is being wound in.
export type Anchor = Pos & { line: number; on?: boolean; up?: boolean }
type Floor = (x: number, z: number, y: number) => { y: number; inside: boolean }
/** One tick of the line: held as it bites, lost where it finds or keeps no hold. */
export function reel(b: Bag, v: Vehicle, floor: Floor): 'held' | 'lost' | undefined {
  const a = b.anchor,
    k = gear.anchor
  if (!a) return
  if (b.landed) {
    delete b.anchor
    return
  }
  if (a.up) {
    a.on = false
    if ((a.line -= k.pay * 1.5 * dt) <= 0) delete b.anchor
    return
  }
  if (a.on) {
    a.line = Math.hypot(v.x - a.x, v.y - a.y, v.z - a.z)
    // Below what it holds, or dragged far off it, the hook slips.
    if (v.y < a.y - 2 || Math.hypot(v.x - a.x, v.z - a.z) > k.slack) a.up = true
    return a.up ? 'lost' : undefined
  }
  a.line += k.pay * dt
  const at = floor(v.x, v.z, v.y + 0.4)
  Object.assign(a, { x: v.x, y: v.y - a.line, z: v.z })
  if (at.inside || a.line > k.height + 8) {
    a.up = true
    return 'lost'
  }
  if (a.y > at.y) return
  Object.assign(a, { y: at.y, line: v.y - at.y, on: true })
  return 'held'
}
/** Metres a second a held balloon moves: the wind and the push only lean on the line. */
export const tied = (wind: number, push: number, off: number) => wind * 0.12 + push * 0.4 - off * 0.45
/** The share of a full burn that keeps a held balloon level. */
export const trim = (b: Bag, loss: number, burn: number) => clamp((loss - b.lift / 1.5 - b.vy * 0.12) / burn, 0)

// ---- What Fire works ----
/** How far below the basket something is still too near to bomb. */
export const tooLow = (height: number) => height < gear.bombs.safe
// Left alone the gun hangs muzzle down at the back right corner, by an upright.
const rest = { turn: 2.28, pitch: -1.15 }
export const parked = (v: { yaw: number }) => ({ yaw: v.yaw + rest.turn, pitch: rest.pitch })
/** Rolls the gun round to where its pilot looks as they take hold of it, and back. */
export function manned(v: Vehicle, b: Bag, p?: Player, on = false) {
  const at = slew(b.gunner ?? 0, on ? 1 : 0, 5)
  if (!at || !p) {
    delete b.gunner
    delete b.aim
    return
  }
  b.gunner = at
  const from = parked(v),
    m = at * at * (3 - 2 * at),
    round = p.yaw - from.yaw
  b.aim = { yaw: from.yaw + Math.atan2(Math.sin(round), Math.cos(round)) * m, pitch: from.pitch + (clamp(p.pitch, stops.down, stops.up) - from.pitch) * m }
}
