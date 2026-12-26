// What is wrong with each body: how tall it is, which way it hangs, how it
// stands and what it has lost. All of it follows from the id, so the
// simulation and every page of a shared run agree without being told.
import { handOf, styleOf } from './attacks'
import type { Kind, Zombie } from './sim'

type One = Pick<Zombie, 'id'> & { kind: Kind }

// A stream of its own, apart from the attacks' and the looks'.
const seeds = (id: string) => {
  let h = 0x811c9dc5 ^ 0x5bd1e995
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193)
  return h >>> 0
}
const roll = (seed: number, n: number) => {
  let h = Math.imul(seed ^ Math.imul(n + 1, 0x9e3779b1), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** How tall this one is against others of its kind. Not the heavies and the rare ones, who have sizes of their own. No smaller, or a thin one looks like a child. */
export const stature = (m: { id?: string; kind: Kind }) =>
  m.id && (m.kind === 'shambler' || m.kind === 'runner' || m.kind === 'crawler') ? 0.94 + 0.14 * roll(seeds(m.id), 0) : 1

/** What can be gone, as bits: the first six in the order of src/crowd.ts's stumps. */
export const gone = { leftForearm: 1, rightForearm: 2, leftShin: 4, rightShin: 8, leftLeg: 16, rightLeg: 32, leftHand: 64, rightHand: 128 } as const

/** Which eyes have gone milky, by a body's own seed: none (black), both, or its right. */
export const milky = (seed: number) => {
  const own = (seed * 29.3) % 1
  return own < 0.4 ? 0 : own < 0.8 ? 1 : 2
}

function losses(m: One, seed: number) {
  if (m.kind !== 'shambler' && m.kind !== 'runner' && m.kind !== 'crawler') return 0
  // Never an arm its attack needs, so the blow that hurts is always seen: only
  // those who swipe with one hand, or would on their feet. The same for all
  // three kinds, or an arm would grow back when the legs are shot away.
  const a = roll(seed, 28),
    right = handOf(m) < 0
  const arm = styleOf({ id: m.id, kind: 'shambler' }) !== 'swipe' || a > 0.56 ? 0 : a < 0.33 ? (right ? gone.rightForearm : gone.leftForearm) : right ? gone.rightHand : gone.leftHand
  if (m.kind !== 'crawler') return arm
  // Nobody crawls on two good legs.
  const r = roll(seed, 1),
    left = roll(seed, 2) < 0.5
  if (r < 0.62) return arm | gone.leftShin | gone.rightShin
  const leg = left ? gone.leftLeg : gone.rightLeg,
    shin = left ? gone.leftShin : gone.rightShin,
    other = left ? gone.rightShin : gone.leftShin
  return arm | (r < 0.75 ? leg | other : r < 0.88 ? leg : shin)
}

export type Wreck = {
  kind: Kind
  seed: number
  lost: number
  /** Head: toward the left shoulder (radians), up, turned. */
  tilt: number
  lift: number
  turn: number
  /** Trunk: leaned left, bent back, twisted. */
  lean: number
  bend: number
  twist: number
  /** Metres each shoulder has dropped, and the neck has gone forward and down. */
  drop: [number, number]
  poke: number
  sink: number
  /** How far the jaw hangs, and how far aside. */
  slack: number
  skew: number
  /** Metres each upper arm and forearm is too long, and how thin they are. */
  reach: [number, number]
  thin: number
  /** The arm that hangs dead (0 left, 1 right), one broken at the elbow, or both held out. */
  dead?: number
  broken?: number
  held: boolean
  /** Where the feet stand at rest (metres ahead), and how far each is turned out. */
  feet: [number, number]
  toes: [number, number]
  /** The skull's width, height and depth. */
  skull: [number, number, number]
}

/**
 * How one body holds itself. `gait` is its walk (src/horde.ts), in threes: each
 * walk leans its own way, as the distant crowd's does (`slump`), so nobody
 * changes posture on coming near.
 */
export function wreck(m: One, gait: number): Wreck {
  gait %= 3
  const seed = seeds(m.id),
    r = (n: number) => roll(seed, n),
    u = r(3),
    v = r(4),
    how = r(5)
  const b: Wreck = {
    kind: m.kind,
    seed: r(6),
    lost: losses(m, seed),
    tilt: (r(7) - 0.5) * 0.16,
    lift: 0,
    turn: 0,
    lean: (r(8) - 0.5) * 0.1,
    bend: 0,
    twist: (r(9) - 0.5) * 0.24,
    drop: [0, 0],
    poke: 0.012,
    sink: 0,
    slack: 0.22 * r(10) ** 2,
    skew: r(11) < 0.2 ? (r(12) < 0.5 ? -0.16 : 0.16) : 0,
    reach: [0.008 + 0.03 * r(13), 0.008 + 0.03 * r(14)],
    thin: 0.74 + 0.18 * r(15),
    held: false,
    feet: [0, 0],
    toes: [0.1 * r(16), 0.1 * r(17)],
    skull: [0.955 + 0.09 * r(18), 0.96 + 0.08 * r(19), 0.965 + 0.07 * r(20)],
  }
  const ahead = r(21) < 0.5 ? 0 : 1
  b.feet[ahead] = 0.03 + 0.06 * u
  b.feet[1 - ahead] = -0.02 - 0.05 * v
  // One foot in three drags, turned well out or in.
  if (r(22) < 0.35) b.toes[1 - ahead] = r(23) < 0.65 ? 0.4 + 0.35 * u : -0.3 - 0.15 * u
  if (m.kind === 'heavy') {
    // No neck: the head sits down between the shoulders.
    b.sink = 0.026 + 0.012 * u
    b.poke = 0.03
    b.bend = -0.1
    b.thin = 1
    b.reach = [0.01, 0.01]
    b.drop = [-0.014, -0.014 + 0.03 * v]
    return b
  }
  const stoops = [0, 0.5, 0][gait],
    hangs = stoops + [0.45, 0.22, 0.18][gait],
    thrown = hangs + [0.15, 0.06, 0.4][gait]
  if (m.kind === 'runner') {
    // Low and pitched forward, the head loose.
    b.bend = -0.1 - 0.08 * u
    b.lift = 0.16 + 0.08 * u
    b.poke = 0.03
    if (how < 0.4) {
      const side = r(24) < 0.5 ? 1 : -1
      b.tilt = side * (0.26 + 0.2 * v)
      b.lean = -side * 0.05
    }
  } else if (how < stoops) {
    // Bent double, head craned up at you.
    b.bend = -0.22 - 0.13 * u
    b.lift = 0.32 + 0.12 * u
    b.tilt = -0.12 - 0.12 * v
    b.poke = 0.035
  } else if (how < hangs) {
    // The neck is broken and the head lies over on one shoulder.
    const side = gait === 1 ? -1 : gait === 0 || r(24) < 0.5 ? 1 : -1
    b.tilt = side * (0.36 + 0.32 * u)
    b.lift = 0.09
    b.turn = -side * 0.16
    // The trunk goes a little the other way, as one off balance would, which
    // also keeps the head over the feet, where a shot at it counts.
    b.lean = -side * (0.02 + 0.07 * v)
    b.poke = 0.02
    b.drop[side > 0 ? 0 : 1] = 0.034 + 0.028 * v
    b.drop[side > 0 ? 1 : 0] = -0.01
  } else if (how < thrown) {
    // Thrown back, mouth open to the sky.
    b.lift = 0.22 + 0.2 * u
    b.tilt = (v - 0.5) * 0.36
    b.bend = 0.07
    b.slack = 0.2 + 0.14 * v
  } else if (how > 0.93) {
    // Chin on the chest, looking out from under the brow.
    b.lift = -0.22 - 0.1 * u
    b.poke = 0.03
  }
  // The rest hold still and nearly straight, which is worse.
  if (!b.drop[0] && !b.drop[1]) b.drop[r(25) < 0.5 ? 0 : 1] = 0.012 + 0.03 * r(26)
  const off = handOf(m) > 0 ? 0 : 1,
    arms = r(27)
  if (arms < 0.28) b.dead = off
  else if (arms < 0.38 && !b.lost) b.broken = off
  else if (arms < (gait === 2 ? 0.75 : 0.5)) b.held = m.kind !== 'runner'
  return b
}
