// How a body goes down. The simulation works out, from the weapon and where it
// struck, how fast the dead are thrown and carries them along the ground, where
// walls and cars stop them. The crowd (src/tumble.ts) adds only how the body
// turns over on the way, so nothing is counted twice.
import { seeds } from './attacks'
import type { Zombie } from './sim'

/** Metres a second a body is thrown at as it dies, on the map's axes, and what was struck. */
export type Fell = { x: number; z: number; up: number; part: string }

// The speed a killing blow gives a body that was standing still.
const launch: Record<string, number> = {
  'Nail gun': 0.5, Chainsaw: 0.7, Machete: 0.8, Pistol: 0.8, 'Flare gun': 1, Rifle: 1.2, 'Compound bow': 1.4, Crossbow: 1.6,
  Crowbar: 1.9, 'Fire axe': 2.1, Revolver: 2.2, 'Golf club': 2.3, Guitar: 2.5, Shovel: 2.5, 'Lever-action': 2.6, 'Road sign': 3.1,
  'Baseball bat': 3.3, 'Cinder block': 3.5, 'Scoped rifle': 4, Sledgehammer: 5, Shotgun: 5.6, 'Double-barrel': 7,
}
const firm: Partial<Record<Zombie['kind'], number>> = { heavy: 0.45, crawler: 0.4 }
const round = (v: number) => Math.round(v * 100) / 100

/**
 * The throw of a killing blow. `from` is where it came from: the muzzle, the
 * hands or the middle of the blast. `force` is how much of the weapon reached
 * it, 0 to 1. A body on the move keeps most of its own speed.
 */
export function fling(m: Zombie, part: string, name: string, from: { x: number; z: number }, force: number, damage: number): Fell {
  const x = m.x - from.x,
    z = m.z - from.z,
    r = Math.hypot(x, z) || 1
  let v = (launch[name] ?? 0.4) * force,
    up = 0
  if (part === 'blast') {
    v = 2 + 6 * force
    up = 1.2 + 2.8 * force
  } else if (part === 'ram') {
    v = Math.min(9, damage / 45)
    up = Math.min(2.2, v * 0.28)
  }
  // Through the head or a knee it drops where it is.
  else if (part === 'head') v *= 0.45
  else if (part === 'leg') v *= 0.3
  v *= firm[m.kind] ?? 1
  up *= firm[m.kind] ?? 1
  const own = m.climb ? 0 : m.speed * 0.85
  return { x: round((x / r) * v + Math.sin(m.yaw) * own), z: round((z / r) * v - Math.cos(m.yaw) * own), up: round(up), part }
}

/** Seconds until a body comes down where it was thrown to. */
export const airborne = (f: Fell) => 0.16 + (f.up * 2) / 9.81
/** The share of its throw a body still has `t` seconds on: all of it in the air, then it skids to a stop. */
export function carry(f: Fell, t: number) {
  const air = airborne(f)
  const k = t < air ? 1 : Math.exp((air - t) / 0.19)
  return k < 0.02 ? 0 : k
}
/** Seconds until carry() is nothing: the body lies where it will stay. */
export const lands = (f: Fell) => airborne(f) + 0.19 * Math.log(50)

/** The last blow one lived through: which way it was driven (a heading), how hard from 0 to 1, for how long and where. */
export type Reel = { a: number; f: number; t: number; part: string }
export const reelOf = (m: Zombie, part: string, stagger: number, from: { x: number; z: number }): Reel => ({
  a: round(Math.atan2(m.x - from.x, from.z - m.z)),
  f: round(Math.min(1, 0.36 + stagger) * (m.kind === 'heavy' ? 0.7 : 1)),
  t: round(Math.max(m.stun ?? 0, 0.22)),
  part,
})

/** Seconds after which nothing moves any more. */
export const settled = 2.5

export type Fate = 'limp' | 'knees' | 'spun' | 'thrown' | 'headlong' | 'blown'
/**
 * Which of the ways to die this one gets. ahead is the part of the throw that
 * goes the way it was facing.
 */
export function fateOf(m: Pick<Zombie, 'id' | 'yaw' | 'fell'>): Fate {
  const f = m.fell,
    own = (seeds(m.id) * 71) % 1
  if (!f) return own < 0.5 ? 'knees' : 'limp'
  const v = Math.hypot(f.x, f.z),
    ahead = f.x * Math.sin(m.yaw) - f.z * Math.cos(m.yaw)
  if (f.up > 0.9) return 'blown'
  if (ahead > 1.5) return 'headlong'
  if (f.part === 'head') return 'limp'
  if (f.part === 'leg') return 'headlong'
  if (v > 2.6) return own < 0.3 ? 'spun' : 'thrown'
  if (v > 0.6 && own < 0.42) return 'spun'
  return own < 0.75 ? 'knees' : 'limp'
}
