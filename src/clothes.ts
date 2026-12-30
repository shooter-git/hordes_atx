// Nobody beside their own double: where a scene or a crowd is put together, out
// of sight, whoever wears what somebody next to them has on is given something
// else. The looks are src/infected.ts's.
import { armed, look, styles } from './scavenge'
import type { Zombie } from './sim'

// What the eye finds first: a patient's gown, hi-vis, a turnout coat, scrubs.
const bright = new Set([12, 13, 15, 20, 21])
/** How far from its like anybody stands, in metres. */
export const apart = (worn: number) => (bright.has(worn) ? 8 : 4)

/** Clothes `m` as nobody of `others` near it is. A uniform it was given stays, and nobody is given one: they belong to a place. */
export function dress(m: Zombie, others: Iterable<Zombie>) {
  const own = look(m)
  if (m.look !== undefined && armed.has(own)) return
  const near = [...others].filter((o) => o !== m && Math.abs(o.x - m.x) < 8 && Math.abs(o.z - m.z) < 8).map((o) => ({ worn: look(o), d: Math.hypot(o.x - m.x, o.z - m.z) })),
    free = (worn: number) => near.every((o) => o.worn !== worn || o.d > apart(worn))
  if (free(own)) return
  for (let i = 1; i < styles; i++) {
    const other = (own + i * 7) % styles
    if (armed.has(other) || !free(other)) continue
    m.look = other
    return
  }
}
