// How the infected strike: a wind-up that can be seen and heard, a fast blow,
// and a recovery. The simulation takes from here when a blow lands, the crowd
// its poses and the sound its cues, so all three agree. Which attack one of
// them makes comes from its id, so every page of a shared run shows the same.
import type { Kind, Zombie } from './sim'

export type Style = 'claw' | 'grab' | 'swipe' | 'leap' | 'rake' | 'snatch' | 'smash' | 'tear'

/** Seconds from one blow to the next while someone stays in reach. */
export const period = (kind: Kind) => (kind === 'runner' ? 0.86 : 1.26)
// Seconds from the first move to the blow. `Zombie.attack` counts down from
// `period`, so what is left of it says how far along an attack is.
const lands: Record<Style, number> = { claw: 0.56, grab: 0.62, swipe: 0.54, leap: 0.42, rake: 0.38, snatch: 0.56, smash: 0.76, tear: 0.6 }
// How long the strike itself takes, before it lands.
export const strike: Record<Style, number> = { claw: 0.13, grab: 0.16, swipe: 0.15, leap: 0.17, rake: 0.11, snatch: 0.13, smash: 0.14, tear: 0.2 }
/** A runner jumps at people from this far off (metres). */
export const leaps = 1.8
/** A stagger longer than this breaks off a wind-up (seconds). */
export const reels = 0.12

/** One number, 0 to 1, that is this one's own on every page. */
export const seeds = (id: string) => {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}
type One = Pick<Zombie, 'id' | 'kind'> & Partial<Pick<Zombie, 'meal'>>
/** The attack this one makes. */
export function styleOf(m: One): Style {
  if (m.meal) return 'tear'
  if (m.kind === 'crawler') return 'snatch'
  const own = seeds(m.id)
  if (m.kind === 'heavy') return own < 0.7 ? 'smash' : 'swipe'
  if (m.kind === 'runner' || m.kind === 'spire' || m.kind === 'howler') return own < 0.6 ? 'leap' : 'rake'
  return own < 0.4 ? 'claw' : own < 0.72 ? 'grab' : 'swipe'
}
/** Which hand leads: -1 left, 1 right. */
export const handOf = (m: Pick<Zombie, 'id'>) => ((seeds(m.id) * 53) % 1 < 0.36 ? -1 : 1)
/** Seconds from the start of this one's attack to its blow. No two in a crowd quite agree. */
export const blowAt = (m: One) => {
  const s = styleOf(m)
  return (m.kind === 'heavy' && s === 'swipe' ? 0.68 : lands[s]) + (((seeds(m.id) * 29) % 1) - 0.5) * 0.07
}
/** It strikes only at what is in front of it (radians to either side). */
export const front = 1.15
/**
 * How fast it turns on its feet with someone in reach (radians a second), half
 * that once it has begun to swing: a dash round the side gets clear of the blow.
 */
export const swivel = (m: Pick<Zombie, 'kind' | 'blow'>) => (m.kind === 'runner' ? 7.3 : m.kind === 'heavy' ? 2.8 : 4.2) * (m.blow ? 0.5 : 1)
/** How far off its own heading something lies (radians, negative to its left). */
export function aside(m: Pick<Zombie, 'x' | 'z' | 'yaw'>, to: { x: number; z: number }) {
  const a = Math.atan2(to.x - m.x, m.z - to.z) - m.yaw
  return Math.atan2(Math.sin(a), Math.cos(a))
}
/** How fast one in the middle of a wind-up goes after a target out of reach, against its usual pace. */
export function lunging(m: Zombie) {
  const left = blowAt(m) - (period(m.kind) - m.attack)
  // A runner throws itself the last of the way: a walk doesn't outrun it, a
  // sprint or a step in time does. The rest lean into it.
  if (m.kind === 'runner') return left > strike.leap ? 1 : 1.45
  return m.kind === 'heavy' ? 0.6 : left > strike.grab ? 0.8 : 1.5
}

// ---- Poses -----------------------------------------------------------------
// The leading arm is A, the other B: shoulder (raise, twist, spread) and elbow,
// in radians. Turns are toward the leading arm's own side when negative. The
// body steps in by `on` metres, sinks by `dip` and leaves the ground by `hop`.
const names = [
  'chestX', 'chestY', 'chestZ', 'headX', 'headY', 'headZ',
  'aX', 'aY', 'aZ', 'aE', 'bX', 'bY', 'bZ', 'bE',
  'hip', 'on', 'dip', 'hop', 'jaw', 'open',
] as const
type Joint = (typeof names)[number]
export type Swing = Record<Joint, number> & {
  /** How much of the body the attack has: 0 leaves it as it was. */
  weight: number
}
type Key = Partial<Record<Joint, number>>
// Wound up, at the blow, and past it.
const keys: Record<Style, [Key, Key, Key]> = {
  // One arm thrown up behind the head, then brought down across.
  claw: [
    { chestX: 0.14, chestY: -0.6, chestZ: -0.12, headX: 0.12, headY: 0.5, aX: 3.05, aZ: 0.42, aE: 0.75, bX: 1.15, bZ: 0.22, bE: 0.5, hip: -0.24, on: -0.12, dip: 0.03, jaw: 0.5, open: 1 },
    { chestX: -0.5, chestY: 0.45, chestZ: 0.12, headX: 0.5, headY: -0.36, aX: 2.12, aZ: -0.02, aE: 0.18, bX: -0.2, bZ: 0.4, bE: 0.9, hip: 0.26, on: 0.42, dip: 0.08, jaw: 1, open: 1 },
    { chestX: -0.72, chestY: 0.78, chestZ: 0.18, headX: 0.55, headY: -0.55, aX: 0.45, aZ: -0.5, aE: 0.5, bX: -0.45, bZ: 0.45, bE: 0.9, hip: 0.3, on: 0.46, dip: 0.12, jaw: 0.6, open: 0.3 },
  ],
  // Arms flung wide, then both hands and the teeth together.
  grab: [
    { chestX: 0.2, headX: 0.38, headZ: 0.16, aX: 1.45, aZ: 1.15, aE: 0.55, bX: 1.45, bZ: 1.15, bE: 0.55, on: -0.14, dip: 0.06, jaw: 0.65, open: 1 },
    { chestX: -0.62, headX: 0.72, aX: 1.95, aZ: -0.02, aE: 0.3, bX: 1.95, bZ: -0.02, bE: 0.3, on: 0.48, dip: 0.09, jaw: 1, open: 1 },
    { chestX: -0.7, headX: 0.44, headZ: -0.3, aX: 1.5, aZ: -0.1, aE: 1.35, bX: 1.5, bZ: -0.1, bE: 1.35, on: 0.55, dip: 0.13, jaw: 0, open: -0.4 },
  ],
  // The whole trunk wound round and let go, the arm out flat.
  swipe: [
    { chestX: -0.02, chestY: -0.95, chestZ: -0.1, headX: 0.15, headY: 0.78, aX: 1.35, aZ: 1.5, aE: 0.35, bX: 0.7, bZ: -0.1, bE: 1.3, hip: -0.32, on: -0.06, dip: 0.07, jaw: 0.4, open: 1 },
    { chestX: -0.32, chestY: 0.42, chestZ: 0.08, headX: 0.32, headY: -0.32, aX: 1.98, aZ: 0.25, aE: 0.2, bX: 0.1, bZ: 0.7, bE: 0.8, hip: 0.28, on: 0.36, dip: 0.07, jaw: 1, open: 1 },
    { chestX: -0.42, chestY: 1.05, chestZ: 0.2, headX: 0.36, headY: -0.8, aX: 1.75, aZ: -0.7, aE: 0.55, bX: -0.2, bZ: 0.85, bE: 0.7, hip: 0.34, on: 0.38, dip: 0.09, jaw: 0.55, open: 0.4 },
  ],
  // Down on its haunches with its arms behind it, then off the ground.
  leap: [
    { chestX: -0.85, headX: 0.95, aX: -0.75, aZ: 0.4, aE: 0.7, bX: -0.75, bZ: 0.4, bE: 0.7, on: -0.12, dip: 0.27, jaw: 0.35, open: 0.6 },
    { chestX: -0.5, headX: 0.6, aX: 2.05, aZ: 0.12, aE: 0.12, bX: 1.95, bZ: 0.16, bE: 0.2, on: 0.62, hop: 0.27, jaw: 1, open: 1 },
    { chestX: -0.55, headX: 0.6, aX: 1.35, aZ: -0.1, aE: 0.8, bX: 1.3, bZ: -0.1, bE: 0.9, on: 0.4, dip: 0.09, jaw: 0.3, open: -0.2 },
  ],
  // The claw at a run: shorter, faster, further forward.
  rake: [
    { chestX: -0.12, chestY: -0.7, chestZ: -0.12, headX: 0.32, headY: 0.55, aX: 2.95, aZ: 0.55, aE: 1.05, bX: 1.1, bZ: 0.1, bE: 0.8, hip: -0.26, on: -0.04, dip: 0.12, jaw: 0.5, open: 1 },
    { chestX: -0.62, chestY: 0.5, chestZ: 0.1, headX: 0.55, headY: -0.4, aX: 2.2, aZ: -0.02, aE: 0.15, bX: -0.4, bZ: 0.4, bE: 0.9, hip: 0.28, on: 0.56, dip: 0.1, jaw: 1, open: 1 },
    { chestX: -0.85, chestY: 0.85, chestZ: 0.16, headX: 0.66, headY: -0.6, aX: 0.5, aZ: -0.5, aE: 0.5, bX: -0.5, bZ: 0.4, bE: 0.9, hip: 0.3, on: 0.58, dip: 0.15, jaw: 0.5, open: 0.3 },
  ],
  // Prone, and it stays low: rolled onto one shoulder with the other arm drawn
  // back and out, then raked forward along the ground at the ankles.
  snatch: [
    { chestX: 0.06, chestY: -0.72, headX: 0.95, headY: 0.42, aX: 2.75, aZ: 1.25, aE: 0.75, on: -0.1, jaw: 0.6, open: 1 },
    { chestX: -0.06, chestY: 0.22, headX: 1.0, headY: -0.12, aX: 2.86, aZ: 0.1, aE: 0.06, on: 0.42, jaw: 1, open: 1 },
    { chestX: -0.12, chestY: 0.34, headX: 0.85, headY: -0.2, aX: 2.55, aZ: -0.2, aE: 0.7, on: 0.36, jaw: 0.35, open: -0.6 },
  ],
  // Both fists as high as they go, held there, then all its weight.
  smash: [
    { chestX: 0.3, headX: 0.1, aX: 2.85, aZ: 0.1, aE: 0.5, bX: 2.85, bZ: 0.1, bE: 0.5, on: -0.16, dip: 0.0, jaw: 0.55, open: -0.5 },
    { chestX: -0.72, headX: 0.66, aX: 2.25, aZ: -0.06, aE: 0.12, bX: 2.25, bZ: -0.06, bE: 0.12, on: 0.42, dip: 0.17, jaw: 1, open: -0.6 },
    { chestX: -1.0, headX: 0.9, aX: 1.0, aZ: -0.1, aE: 0.2, bX: 1.0, bZ: -0.1, bE: 0.2, on: 0.44, dip: 0.25, jaw: 0.7, open: -0.6 },
  ],
  // Feeding: bent to the body at its feet, pulling.
  tear: [
    { chestX: -1.15, headX: 0.1, aX: 1.25, aZ: 0, aE: 0.35, bX: 1.25, bZ: 0, bE: 0.35, dip: 0.34, jaw: 0.5, open: 0.6 },
    { chestX: -1.3, chestY: 0.15, headX: -0.25, aX: 1.3, aZ: -0.1, aE: 0.2, bX: 1.3, bZ: -0.1, bE: 0.2, dip: 0.36, jaw: 1, open: -0.4 },
    { chestX: -0.95, chestY: -0.25, headX: 0.35, headZ: 0.3, aX: 1.3, aZ: 0, aE: 1.1, bX: 1.3, bZ: 0, bE: 0.9, dip: 0.3, jaw: 0.1, open: -0.6 },
  ],
}
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const none: Key = {}
const swing = { weight: 0 } as Swing
for (const n of names) swing[n] = 0

/**
 * The body `into` seconds after an attack of this kind began, landing at `at`
 * and over at `end`. The same object every time: read it before asking again.
 */
export function swingAt(style: Style, into: number, at: number, end: number): Swing {
  const [wound, blow, past] = keys[style]
  const go = at - strike[style],
    after = at + 0.12
  // Up quickly, a moment held (a heavy's is longest), down fast, on through,
  // and slowly back to a walk.
  const up = into / (go * (style === 'smash' ? 0.72 : 0.82))
  const down = Math.min(1, Math.max(0, (into - go) / strike[style]))
  let from = none,
    to = wound,
    k = 1
  if (into < go) k = smooth(up)
  else if (into < at) {
    from = wound
    to = blow
    k = down * down * (2 - down)
  } else if (into < after) {
    from = blow
    to = past
    k = 1 - (1 - (into - at) / 0.12) ** 2
  } else to = past
  for (const n of names) {
    const a = from === none ? (to[n] ?? 0) : (from[n] ?? 0)
    swing[n] = a + ((to[n] ?? 0) - a) * k
  }
  const back = smooth((into - after) / Math.max(0.05, end - after))
  swing.weight = into <= 0 || into >= end ? 0 : into < go ? smooth(up) : 1 - back
  // It strains against the top of the wind-up.
  if (into < go && up > 1) swing.chestX += 0.03 * Math.sin(into * 70)
  return swing
}
