// A shell is a handful of pellets in a widening pattern. One shot carries them
// all: at each body the share of the pattern that covers it is worked out from
// the distance, so nothing here needs nine rounds in flight or a dice roll.
// These are game figures chosen for play; none describes a real load.
export type Load = {
  // How many, and what each does to a body before the air has slowed it.
  pellets: number
  damage: number
  // The pattern's radius: at the muzzle, and more for every metre.
  choke: number
  open: number
}
export const loads: Record<string, Load> = {
  Shotgun: { pellets: 9, damage: 28, choke: 0.05, open: 0.035 },
  // Both barrels cut short: more lead, spread sooner.
  'Double-barrel': { pellets: 12, damage: 26, choke: 0.08, open: 0.048 },
}
// Full force to `near` metres, falling to `least` of it by `far`.
const near = 12, far = 32, least = 0.35
export const force = (d: number) => 1 - (1 - least) * Math.min(1, Math.max(0, (d - near) / (far - near)))
export const pattern = (l: Load, d: number) => l.choke + l.open * d
// A pellet to the head counts for more.
export const skull = 1.5
// Half the width a body offers, arms and all, and what a thumb is forgiven.
const half = 0.36, kind = 0.1

// The part of a disc, as a share of its area, on the near side of a chord x radii from its middle.
const strip = (x: number) => {
  const c = Math.min(1, Math.max(-1, x))
  return 0.5 + (c * Math.sqrt(1 - c * c) + Math.asin(c)) / Math.PI
}
// How much of a pattern of radius r falls between a and b, measured from its middle.
const band = (r: number, a: number, b: number) => strip(b / r) - strip(a / r)

/** The share of the pattern on a body `aside` metres off the line, whose feet and crown stand at these heights from it. */
export function cover(l: Load, d: number, aside: number, feet: number, crown: number, wide = 1, assist = false) {
  const r = pattern(l, d), off = Math.max(0, Math.abs(aside) - (assist ? kind + 0.032 * d : 0)), w = half * wide
  // A thumb is forgiven the height as well.
  const y = assist ? Math.min(0, crown) + Math.max(0, feet) : 0
  return band(r, off - w, off + w) * band(r, feet - y, crown - y)
}
/** What `left` pellets do to a body with this much health: how many stop in it, and the harm. The rest fly on. */
export function strike(l: Load, left: number, share: number, d: number, hp: number, more: number) {
  const each = l.damage * force(d) * more, enough = hp / each, used = Math.min(left * share, enough)
  return { used, damage: used < enough ? used * each : hp }
}
