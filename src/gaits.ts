// The ways the infected walk. Each is a row of figures the leg solve in
// src/horde.ts turns into planted feet, so a new walk cannot make them slide:
// a foot on the ground always goes back exactly as fast as the body goes on.
import { seeds } from './attacks'
import type { Zombie } from './sim'

type Pair = readonly [left: number, right: number]
export type Gait = {
  /** Metres covered in one cycle of two steps. */
  pace: number
  /** The share of the cycle each foot is down. */
  stance: Pair
  /** How high each foot comes, how far ahead of the hips it works, and how far it is turned out. */
  lift: Pair
  ahead: Pair
  out: Pair
  /** How far the heel comes up as the toe is dragged (radians). */
  scrape: Pair
  /** Surge and stall once a cycle, 0 for an even pace, 0.9 for nearly stopping. */
  surge: number
  /** The hips drop this far as the weight comes onto each foot (metres). */
  drop: Pair
  // How the upper body goes with it: bent forward, leaning to one side,
  // rolling with each step, the arms raised, held out, and the elbows bent.
  bend: number
  lean: number
  roll: number
  arms: number
  wide: number
  elbow: number
}
const g = (o: Partial<Gait>): Gait => ({
  pace: 1.23, stance: [0.5, 0.5], lift: [0.135, 0.135], ahead: [0, 0], out: [0, 0], scrape: [0, 0], surge: 0, drop: [0, 0],
  bend: 0, lean: 0, roll: 0.069, arms: 0.34, wide: 0.18, elbow: 0.43, ...o,
})
/** The first three shuffle; the others are worse off, or worse. */
export const gaits: readonly Gait[] = [
  g({}),
  g({ pace: 1.04, lift: [0.135, 0.064], drop: [0.037, 0], lean: 0.107, arms: 0.53 }),
  g({ pace: 1.34, arms: 0.72 }),
  // One leg is dead: a step with the good one, then the other is hauled after
  // it, turned out, on the toe, the whole body thrown over to do it.
  g({ pace: 0.98, stance: [0.62, 0.5], lift: [0.12, 0.05], ahead: [0.1, -0.24], out: [0.1, -0.95], scrape: [0, 0.75], surge: 0.6, drop: [0, 0.07], bend: 0.16, lean: 0.06, roll: 0.24, arms: 0.16, wide: 0.24, elbow: 0.3 }),
  // Falls forward and catches itself: two quick steps, then nearly nothing.
  g({ pace: 1.42, stance: [0.5, 0.5], lift: [0.19, 0.15], out: [0.24, -0.3], surge: 0.86, drop: [0.05, 0], bend: 0.5, lean: 0.06, roll: 0.13, arms: 0.95, wide: 0.1, elbow: 0.15 }),
  // A Heavy: short, wide and slow, its weight thrown from one foot to the other.
  g({ pace: 1.22, stance: [0.56, 0.56], lift: [0.1, 0.1], out: [0.22, -0.22], drop: [0.05, 0.05], bend: 0.36, roll: 0.17, arms: 0.46, wide: 0.4, elbow: 0.42 }),
]
/** Long, low, reaching strides. */
export const running = g({ pace: 2.5, stance: [0.32, 0.32], lift: [0.3, 0.3], bend: 0.21, roll: 0.052, elbow: 1.22 })

const share = (m: Pick<Zombie, 'id'>) => (seeds(m.id) * 31) % 1
/** Which of them one walks with. `usual` is the shuffle that goes with its look. */
export function gaitOf(m: Pick<Zombie, 'id' | 'kind'>, usual: number) {
  if (m.kind === 'heavy') return 5
  if (m.kind !== 'shambler') return usual
  const own = share(m)
  return own < 0.2 ? 3 : own < 0.42 ? 4 : usual
}
/** How fast one gets along against its kind: the whole crowd's pace stays as it was. */
export function tempo(m: Pick<Zombie, 'id' | 'kind'>) {
  if (m.kind !== 'shambler') return 1
  const own = share(m)
  return own < 0.2 ? 0.8 : own < 0.42 ? 1.12 : 1.024
}
/** The stride runs ahead of the ground and falls back; the hips go with it, so the feet stay put. */
export const hurried = (t: number, gait: Gait, weight: number) => t + gait.surge * weight * Math.sin(t)
export const surge = (t: number, gait: Gait, weight: number) => (gait.surge * weight * Math.sin(t) * gait.pace) / (Math.PI * 2)
