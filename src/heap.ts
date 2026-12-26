// The heap of infected against a wall. Bodies stand a head apart in height, the
// widest rows at the foot, and each one climbs to its place over the others.
import { seeds } from './attacks'
import type { Zombie } from './sim'

/** How far one row stands above the next, how far in, and how fast a body climbs. */
const rise = 0.85,
  inward = 0.16,
  widest = 5,
  scale = 1.2

/** Bodies to a row, from the foot up, for a heap this high, and how many still press in behind it. */
export function rows(count: number, height: number) {
  const up = Array<number>(Math.min(count, Math.ceil(height / rise) + 1)).fill(1)
  let left = count - up.length
  for (let top = Math.max(1, up.length - 1), put = 1; left > 0 && put; top = top > 1 ? top - 1 : Math.max(1, up.length - 1)) {
    put = 0
    for (let i = 0; i < top && left > 0; i++)
      if (up[i] < widest) {
        up[i]++
        left--
        put++
      }
  }
  return { up, behind: left }
}

/** Every body a step nearer its place. The first to come stand at the foot. */
export function clamber(members: Zombie[], pile: { x: number; y: number; z: number; height: number }, toward: number, dt: number) {
  const sin = Math.sin(toward),
    cos = Math.cos(toward),
    { up, behind } = rows(members.length, pile.height),
    step = up.length > 1 ? pile.height / (up.length - 1) : 0
  const depth = 0.3 + (up.length - 1) * inward
  let n = 0
  const row = (wide: number, y: number, back: number) => {
    for (let j = 0; j < wide; j++) {
      const m = members[n++],
        own = seeds(m.id),
        // One on its way up goes over the backs of the rest.
        over = Math.min(0.4, Math.max(0, y - m.y - 0.3) * 0.5),
        across = (j - (wide - 1) / 2) * 0.52 + (((own * 41) % 1) - 0.5) * 0.24,
        off = back + ((own * 73) % 1) * 0.14 + over
      const dx = pile.x + cos * across - sin * off - m.x,
        dy = y - m.y,
        dz = pile.z + sin * across + cos * off - m.z,
        k = Math.min(1, (scale * dt) / (Math.hypot(dx, dy, dz) || 1))
      m.x += dx * k
      m.y += dy * k
      m.z += dz * k
      m.climb = 1
      m.speed = 0
      m.yaw = toward + (((own * 19) % 1) - 0.5) * 0.7
    }
  }
  row(up[0] ?? 0, pile.y, depth)
  for (let left = behind, r = 1; left > 0; left -= widest, r++) row(Math.min(left, widest), pile.y, depth + 0.5 * r)
  for (let i = 1; i < up.length; i++) row(up[i], pile.y + i * step, depth - i * inward)
}

/** The one nearest the edge, once it is as high as the heap goes. */
export function topmost(members: Zombie[], pile: { y: number; height: number }) {
  const top = members.reduce((a, b) => (b.y > a.y ? b : a))
  return top.y >= pile.y + pile.height - 0.5 ? top : undefined
}
