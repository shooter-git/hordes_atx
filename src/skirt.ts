// How one of the infected gets round what stands in its way: a parked car, a
// wall, a rack of bicycles. It picks a side, turns only as far as it has to,
// keeps to that side, and comes back to its line as the way opens. Before this
// it threw itself a quarter turn round at every step it couldn't take, and
// whoever was caught behind something shook on the spot.
export type Skirt = {
  /** 1 to its right, -1 to its left. */
  side: number
  /** How far off its line it goes (radians). */
  lean: number
  /** The step it took up this side, and the last one on which something was in the way. */
  since: number
  held: number
}
const notch = 0.2
const widest = 2.9
/** Steps on one side before it tries the other: a wall can be longer than its patience. */
const patience = 60 * 20
/** Steps with nothing in the way before it forgets which side it was on. */
const memory = 60 * 1.5

const opening = (side: number, from: number, free: (off: number) => boolean) => {
  for (let lean = from; lean <= widest; lean += notch) if (free(side * lean)) return lean
}

/**
 * It could not take its step. Gives the side and how far round, or nothing when
 * it is shut in. `free` says whether there is a way at so many radians off its
 * line; `liking` is the side it takes when both are as good.
 */
export function blocked(was: Skirt | undefined, tick: number, liking: number, free: (off: number) => boolean): Skirt | undefined {
  if (was && tick - was.since < patience) {
    const lean = opening(was.side, Math.max(notch, was.lean - notch), free) ?? opening(was.side, notch, free)
    if (lean !== undefined) {
      was.lean = lean
      was.held = tick
      return was
    }
  }
  const sides = was ? [-was.side, was.side] : [liking, -liking]
  const [first, second] = sides.map((side) => opening(side, notch, free))
  if (first === undefined && second === undefined) return
  // Whoever has tried one side goes for the other; the rest take the shorter way.
  const other = first === undefined || (!was && second !== undefined && second < first - notch * 1.5)
  return { side: other ? sides[1] : sides[0], lean: (other ? second : first)!, since: tick, held: tick }
}

/** It is on its way: back toward its line a notch at a time, as soon as there is room. False once it is past. */
export function onward(r: Skirt, tick: number, free: (off: number) => boolean) {
  if (r.lean > 0) {
    const less = Math.max(0, r.lean - notch)
    if (free(r.side * less)) r.lean = less
    else r.held = tick
  }
  return r.lean > 0 || tick - r.held < memory
}
