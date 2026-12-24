import type { Player, Pos, Vehicle } from './sim'

// Where passengers sit, besides whoever drives. Each place is
// [metres ahead of the vehicle's centre, height of the eye, metres right of
// the centre line], as the driver's is in src/fleet.ts, measured from the
// modelled seats (pipeline/fleet).
export type Berth = {
  at: readonly [ahead: number, eye: number, aside: number]
  /** How far they lean out of their window to shoot from it. */
  lean?: number
  /** Not under the vehicle's own roof: drawn, and looking, from outside it. */
  open?: boolean
  /**
   * Where their body is drawn, when not right under the eye: metres ahead,
   * height of what they sit on, metres right. Behind the front seats the eye
   * is at the door's window, and the body back in the seat, under the roof.
   */
  body?: readonly [ahead: number, height: number, aside: number]
}
/** Eyes above the feet of a player standing up: `Player.y` is that far below them. */
export const stature = 1.62

/** How high off the ground someone sits whose eye is that high, clear of a low car's roof. */
export const cushion = (name: string, eye: number) => (name === 'Pontoon boat' ? 0.92 : eye - (eye < 1.5 && name !== 'Golf cart' && name !== 'Zoox' ? 0.98 : 0.86))

// low: how high the back seat is, under the slope of the roof.
const car = (eye: number, aside: number, low = eye - 1.02): Berth[] => [
  { at: [0, eye, aside], lean: 0.42, body: [0, cushion('', eye), aside] },
  ...[-1, 1].map((side): Berth => ({ at: [-0.6, eye, side * aside], lean: 0.42, body: [-0.8, low, side * 0.34] })),
]
const pair = (ahead: number, eye: number, aside: number, more: Partial<Berth> = {}): Berth[] => [-aside, aside].map((x) => ({ at: [ahead, eye, x], ...more }))

const ordinary: Record<string, Berth[]> = {
  Sedan: car(1.46, 0.37),
  'Police cruiser': car(1.46, 0.37),
  'Tesla Model 3': car(1.44, 0.37),
  'Tesla Model Y': car(1.62, 0.37),
  Cybertruck: car(1.62, 0.42),
  Waymo: car(1.5, 0.37),
  'State trooper SUV': car(1.78, 0.44),
  Cybercab: car(1.4, 0.37).slice(0, 1),
  // A cab for two, and two more sitting in the bed.
  Pickup: [{ at: [0, 1.5, 0.42], lean: 0.36 }, ...pair(-1.35, 1.75, 0.5, { open: true })],
  'Fire truck': [{ at: [3.43, 2.1, 0.55], lean: 0.55 }, ...pair(2.3, 2.1, 0.85, { lean: 0.3 })],
  'Golf cart': [{ at: [0, 1.46, 0.29], lean: 0.3, open: true }],
  // Whoever drives kneels in the middle of the front bench.
  Zoox: [...[-1, 1].map((side): Berth => ({ at: [-0.45, 1.42, side * 0.36], lean: 0.4, body: [-0.84, 0.68, side * 0.34] })), { at: [0.45, 1.42, 0.46], lean: 0.3, body: [0.8, 0.68, 0.44] }],
  // Window seats in the saloon.
  'City bus': [...pair(2.18, 2.2, 0.92, { lean: 0.2 }), ...pair(-1.92, 2.2, 0.92, { lean: 0.2 })],
  'Pontoon boat': [{ at: [1.45, 1.8, 0.8], open: true }, ...pair(-1.52, 1.8, 0.8, { open: true })],
  Pedicab: [-1, 1].map((side): Berth => ({ at: [-0.98, 1.5, side * 0.23], lean: 0.44, open: true, body: [-1.02, 0.76, side * 0.23] })),
}
/** The pedicab's extra seat, up between the other two. */
const jump: Berth = { at: [-0.72, 1.5, 0], open: true, body: [-0.76, 0.82, 0] }
/** The fortress deck: four railed places along the bus's roof. */
export const deck = 3.45
const railed: Berth[] = [0, 1, 2, 3].map((i) => ({ at: [3.2 - 2.6 * Math.floor(i / 2), deck + stature, i % 2 ? 0.7 : -0.7], open: true, body: [3.2 - 2.6 * Math.floor(i / 2), deck, i % 2 ? 0.7 : -0.7] }))

const none: Berth[] = []
const plans = new Map<string, Berth[]>()
/** Every passenger's place, in an order that kits only ever add to. */
export function berths(v: Vehicle): readonly Berth[] {
  const base = ordinary[v.name] ?? none,
    extra = v.kits?.fortress ? railed : v.kits?.seat ? [jump] : none
  if (!extra.length) return base
  const key = v.name + (extra === railed ? '+deck' : '+seat')
  let plan = plans.get(key)
  if (!plan) plans.set(key, (plan = [...base, ...extra]))
  return plan
}

/** Which place a passenger has. */
export const placeIn = (v: Vehicle, p: Player) => p.berth ?? Math.max(0, v.riders?.indexOf(p.id) ?? 0)
export const berthOf = (v: Vehicle, p: Player): Berth | undefined => {
  const plan = berths(v)
  return plan[Math.min(placeIn(v, p), plan.length - 1)]
}
/** Where a passenger's body is drawn: metres ahead, height, metres right. */
export function lap(v: Vehicle, p: Player) {
  const b = berthOf(v, p)
  return b && (b.body ?? [b.at[0], cushion(v.name, b.at[1]), b.at[2]])
}
/** Under the vehicle's roof with its cabin all round them. */
export const cabined = (v: Vehicle | undefined, p: Player) => !!v && p.seat === v.id && !v.bag && !berthOf(v, p)?.open
export const spot = (v: Vehicle, ahead: number, aside: number): Pos => {
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw)
  return { x: v.x + ahead * s + aside * c, y: v.y, z: v.z - ahead * c + aside * s }
}
/** The free place nearest to somebody getting in; the roof deck goes first. */
export function vacancy(v: Vehicle, from: Pos, players: Record<string, Player>): number | undefined {
  const taken = new Set((v.riders ?? []).map((id) => players[id]).filter(Boolean).map((p) => placeIn(v, p)))
  let best: number | undefined,
    near = Infinity
  berths(v).forEach((b, i) => {
    if (taken.has(i)) return
    const a = spot(v, b.at[0], b.at[2]),
      d = Math.hypot(a.x - from.x, a.z - from.z) - (b.body?.[1] === deck ? 100 : 0)
    if (d < near) {
      near = d
      best = i
    }
  })
  return best
}
/**
 * Where a passenger is: under their own eyes, which lean out of the window on
 * the side they look to. The picture is drawn from there and shots leave from
 * there, clear of the door.
 */
export function seated(v: Vehicle, p: Player): Pos {
  const b = berthOf(v, p)
  if (!b) return { x: v.x, y: v.y, z: v.z }
  const [ahead, eye, aside] = b.at,
    side = Math.sign(aside),
    out = (b.lean ?? 0) * Math.max(0, Math.sin(p.yaw - v.yaw) * side)
  return { ...spot(v, ahead, aside + side * out), y: v.y + eye - stature }
}
