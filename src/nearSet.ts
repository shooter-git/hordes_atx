// Who gets the close-up bodies: there are only so many. The living and the
// just fallen come first; the dead that lie still get what is left, except for
// the few right at your feet.
type Spot = { a: unknown; d: number; still: boolean }
/** Close enough to look down at, squared. */
const underfoot = 6 ** 2
/** More than this and the far crowd leaves out the last, so they go by distance too. */
const many = 2000
// Used again every frame.
const spots: Spot[] = [],
  near: Spot[] = [],
  lying: Spot[] = [],
  rest: Spot[] = []
const nearer = (a: Spot, b: Spot) => a.d - b.d
const kept = (a: Spot, b: Spot) => Number(b.still) - Number(a.still) || a.d - b.d

/**
 * Sorts `list` so that the ones to draw whole come first, and says how many.
 * score: squared distance as seen. still: dead and settled. feet: how many of
 * the still ones near your feet keep a body whatever happens.
 */
export function closest<X>(list: X[], score: (a: X) => number, still: (a: X) => boolean, had: (a: X) => boolean, most: number, reach: number, feet: number) {
  near.length = lying.length = rest.length = 0
  for (const [i, a] of list.entries()) {
    const s = (spots[i] ??= { a, d: 0, still: false })
    s.a = a
    s.d = score(a)
    s.still = still(a)
    // One that has a body keeps it a little longer, so that none flickers.
    if (s.still && s.d < reach * 1.4 && had(a)) s.d *= 0.72
    // Nor does a living one close by change under your eyes: another must be three
    // metres nearer to take its place.
    else if (!s.still && s.d < reach && had(a)) s.d = Math.max(0, Math.sqrt(s.d) - (s.d < 81 ? 3 : 1.2)) ** 2
    ;(s.d >= reach ? rest : s.still ? lying : near).push(s)
  }
  lying.sort(nearer)
  let n = 0
  while (n < feet && n < lying.length && lying[n].d < underfoot) n++
  near.push(...lying.splice(0, n))
  // The kept ones must not fall off the end of a full list.
  near.sort(near.length > most ? kept : nearer)
  if (list.length > many) rest.sort(nearer)
  const count = Math.min(most, near.length + lying.length)
  let i = 0
  for (const group of [near, lying, rest]) for (const s of group) list[i++] = s.a as X
  // Nothing here may hold on to a run that is over.
  for (const s of spots) s.a = undefined
  return count
}
