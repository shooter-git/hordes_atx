// How one of the infected gets round what stands in its way: a parked car, a
// wall, a rack of bicycles. It looks a few metres along both sides and takes the
// shorter way round, turns only as far as it has to, keeps to that side, and comes back to its line as the way
// opens. Before this it threw itself a quarter turn round at every step it
// couldn't take, and whoever was caught behind something shook on the spot.
export type Skirt = {
  /** 1 to its right, -1 to its left. */
  side: number
  /** How far off its line it goes (radians). */
  lean: number
  /** The step it took up this side, and the last one on which something was in the way. */
  since: number
  held: number
  /** How often it has changed over. */
  turns: number
}
const notch = 0.2
/** As far round as it turns: all but back the way it came. */
export const widest = 2.9
/** Steps with nothing in the way before it forgets which side it was on. */
const memory = 60 * 1.5
// A wall can go on for longer than one side is worth. Each time it changes over
// it goes twice as far as before, so it finds the end of any wall in the end and
// never strays far from it first.
const patience = (r: Skirt) => 60 * 4 * 2 ** Math.min(r.turns, 4)

type Free = (off: number) => boolean
const opening = (side: number, from: number, free: Free) => {
  for (let lean = from; lean <= widest; lean += notch) if (free(side * lean)) return lean
}
// The same, to within three degrees.
const exact = (side: number, free: Free) => {
  const lean = opening(side, notch, free)
  if (lean === undefined) return Infinity
  for (let less = lean - notch + 0.05; less < lean; less += 0.05) if (free(side * less)) return less
  return lean
}

/**
 * It could not take its step. Gives the side and how far round, or nothing when
 * it is shut in. `free` says whether there is a way at so many radians off its
 * line; `strides` how many it takes on that side until its line lies open again,
 * as far as it can see; `liking` is the side it takes when both are as good.
 */
export function blocked(was: Skirt | undefined, tick: number, liking: number, free: Free, strides: (side: number) => number = () => Infinity): Skirt | undefined {
  if (was && tick - was.since < patience(was)) {
    const lean = opening(was.side, Math.max(notch, was.lean - notch), free) ?? opening(was.side, notch, free)
    if (lean !== undefined) {
      was.lean = lean
      was.held = tick
      return was
    }
  }
  const right = exact(1, free),
    left = exact(-1, free)
  if (right === Infinity && left === Infinity) return
  let side = right === Infinity ? -1 : left === Infinity ? 1 : 0
  if (!side) {
    const r = strides(1),
      l = strides(-1),
      seen = Math.min(r, l) < Infinity
    // To the end it can see, the nearer of the two. Where it sees none, whoever has
    // tried one side goes for the other, and the rest turn as little as they can.
    if (seen && Math.abs(r - l) > 1) side = r < l ? 1 : -1
    else if (was) side = -was.side
    else side = Math.abs(right - left) < 0.04 ? liking : right < left ? 1 : -1
  }
  return { side, lean: side > 0 ? right : left, since: tick, held: tick, turns: was ? was.turns + 1 : 0 }
}

/** It is on its way: back toward its line a notch at a time, as soon as there is room. False once it is past. */
export function onward(r: Skirt, tick: number, free: Free) {
  if (r.lean > 0) {
    const less = Math.max(0, r.lean - notch)
    if (free(r.side * less)) r.lean = less
    else r.held = tick
  }
  return r.lean > 0 || tick - r.held < memory
}
