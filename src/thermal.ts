// What a thermal camera sees: how warm each body is, and the city round it.
// It is all worked out from what every page and every save already has, so
// nothing is sent or kept for it. No three.js here: the drawing is elsewhere.
import { seeds } from './attacks'
import type { Zombie } from './sim'

/** The handheld one, as firefighters carry. */
export const imager = {
  name: 'Thermal imager',
  // Seconds of looking from full, and to fill it again in the seat of a
  // working motor vehicle or beside a charging pad with power.
  last: 120,
  refill: 90,
  // The charge on the item goes in steps of so many per cent, so that two
  // pages of one run agree on it nearly all the time.
  step: 5,
}
/**
 * The one a player carries, beside the charge in their gear. spent: seconds
 * looked since the last whole step went, below 0 once it is filling again.
 * black: the greys are turned round, so that what is hot is black. on: it was
 * working at their eye a tick ago. trigger: Fire was down then.
 */
export type Lens = { spent: number; black?: boolean; on?: boolean; trigger?: boolean }

/**
 * The scale of the picture: 0 is the black of the sky, 1 the white of a fire.
 * A body's warmth is how far it stands out between its surroundings (0) and
 * the hottest body (1). These are the same scale, for everything else warm.
 */
export const heats = { survivor: 0.9, engine: 0.7, brake: 0.55, tyre: 0.35, wreck: 0.95, fire: 1 }

/** Seconds until the dead are as cold as the street: about as long as they lie there. */
export const cooling = 240

type Range = readonly [least: number, most: number]
const fresh: Range = [0.75, 1],
  middling: Range = [0.35, 0.6],
  // A degree or two over the street. A careful eye finds them.
  old: Range = [0.04, 0.15]
// What share of a kind is fresh, and what share fresh or middling. The rest
// are old. Only the newly turned can run, and what has crawled this far has
// been at it for long. A Heavy is too big to go cold.
const shares: Partial<Record<Zombie['kind'], readonly [number, number]>> = {
  shambler: [1 / 3, 2 / 3],
  crawler: [0.08, 0.28],
  heavy: [0.3, 1],
}
const kinds: Partial<Record<Zombie['kind'], Range>> = {
  runner: [0.85, 1],
  brood: [0.95, 0.95],
  gorger: [0.9, 0.9],
  howler: [0.48, 0.48],
  spire: [0.12, 0.12],
  // As cold as the lake it lives in: draw it at `lake`, on the shore as well.
  drowned: [0, 0],
}
export type Warm = Pick<Zombie, 'id' | 'kind'> & Partial<Pick<Zombie, 'mother' | 'burn' | 'hp' | 'dead'>>
/** How warm it was before anything happened to it, 0 to 1. */
export function born(m: Pick<Warm, 'id' | 'kind' | 'mother'>) {
  // Two throws from the one id: which of the three it is, and where in that.
  const own = seeds(m.id),
    lot = (own * 97) % 1,
    [some, most] = shares[m.kind] ?? [1, 1],
    [a, b] = m.mother ? fresh : (kinds[m.kind] ?? (lot < some ? fresh : lot < most ? middling : old))
  return a + (b - a) * ((own * 1009) % 1)
}
/** How warm a body is, 0 (its surroundings) to 1. The same on every page of a run. */
export function warmth(m: Warm) {
  const own = m.burn ? 1 : born(m)
  return m.hp === undefined || m.hp > 0 ? own : own * Math.max(0, 1 - (m.dead ?? 0) / cooling) ** 2
}

export type Surroundings = {
  /** Paving and walls, roofs and trees, and the lake, on the picture's scale. */
  street: number
  wall: number
  roof: number
  lake: number
  /** How far bodies stand out against it, 0 to 1. */
  contrast: number
}
// The warmest and the coldest hour. It warms faster than it cools.
const hottest = 17,
  coldest = 6
/** How much of the day's heat is left at an hour, 0 to 1, for something that runs `late` hours behind the air. */
function held(hour: number, late: number) {
  const t = (((hour - late - coldest) % 24) + 24) % 24,
    rise = hottest - coldest
  return t < rise ? (1 - Math.cos((Math.PI * t) / rise)) / 2 : (1 + Math.cos((Math.PI * (t - rise)) / (24 - rise))) / 2
}
/** The city by the hour (0 to 24, or the run's hours) and how wet it is, 0 to 1. */
export function surroundings(hour: number, wet = 0): Surroundings {
  // Stone and asphalt hold the day after dark; a roof under the open sky does not.
  const street = held(hour, 1),
    dull = 1 - 0.35 * wet
  return {
    street: 0.12 + 0.17 * street * dull,
    wall: 0.13 + 0.15 * held(hour, 3) * dull,
    roof: 0.08 + 0.15 * held(hour, 0) * dull,
    lake: 0.05,
    contrast: (1 - 0.18 * street) * (1 - 0.14 * wet),
  }
}
