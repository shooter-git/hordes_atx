import { blowAt, period, styleOf, swingAt } from './attacks'
import { cylinderHit } from './ballistics'
import { gaitOf, gaits, running } from './gaits'
import { look } from './scavenge'
import { build, type Kind, type Zombie } from './sim'
import { wreck } from './wreck'

// Where the head of a common infected is, as src/horde.ts draws it: a trunk that
// leans out over the hips, by its walk (src/gaits.ts), its own ruin (src/wreck.ts)
// and what it is doing, and the head level on top of it. The body ends where the
// head begins, so a round between them always strikes something.
// In metres on a body of the usual size: how high the hips are, the trunk's
// length, and from there to the middle of the head.
const hips = 0.91, trunk = 0.54, neck = 0.14
// The head on its knees over a body, flat on the road, and hauling itself up a pile.
const low = { fed: [0.85, 0.57], prone: [0.33, 0.68], heap: [0.77, 0] } as const
const part = (v: number) => Math.min(1, Math.max(0, v))
type P = { x: number; y: number; z: number }
type At = P & { yaw: number; kind: Kind; id: string } & Partial<Pick<Zombie, 'speed' | 'act' | 'left' | 'meal' | 'climb' | 'pile' | 'attack' | 'topple' | 'tx' | 'tz'>>
export type HeadAt = { x: number; z: number; y0: number; y1: number; r: number }
const common = new Set<Kind>(['shambler', 'runner', 'crawler', 'heavy'])
/** `aloft`: up on the backs of the others, at a wall. */
export function headOf(m: At, aloft = false): HeadAt | undefined {
  if (!common.has(m.kind)) return
  const { scale } = build(m), end = period(m.kind)
  const a = m.attack && !m.climb ? swingAt(styleOf(m), end - m.attack, blowAt(m), end) : undefined, w = a?.weight ?? 0
  // It steps into a blow, as far as there is room.
  const on = a ? Math.min(a.on, Math.max(0, Math.hypot((m.tx ?? m.x + 9) - m.x, (m.tz ?? m.z) - m.z) / scale - 0.86)) * w : 0
  const crawl = m.kind === 'crawler'
  let up: number, ahead: number, right = 0, sway = 0
  if (aloft) [up, ahead] = low.heap
  else if (crawl && !m.topple) [up, ahead] = [low.prone[0], low.prone[1] + on]
  else if (!crawl && m.meal && !m.climb && !((m.speed ?? 0) >= 0.05)) [up, ahead] = low.fed
  else if (m.act === 'knee') {
    // Bowed over its fist, then up at you.
    const k = part((0.42 - (m.left ?? 0)) / 0.25)
    up = 0.82 + 0.25 * k
    ahead = 0.6 - 0.25 * k
    right = 0.09
  } else {
    const walk = gaitOf(m, look({ id: m.id }) % 3), g = gaits[walk], own = wreck(m, walk)
    const stoop = 0.19 + (m.kind === 'runner' || m.act === 'burst' ? running.bend : g.bend)
    // As far as src/infected.ts lets a back bend, and straighter while it stares.
    let bend = own.bend < 0 ? Math.max(stoop, Math.min(0.67, stoop - own.bend)) : stoop - own.bend
    if (m.act === 'notice' || m.act === 'stare' || m.act === 'heed') bend += (0.12 - bend) / 2
    if (m.act === 'coil') bend += 0.5
    if (m.pile) bend = 0.62
    if (a) bend += (-a.chestX - bend) * w
    const lean = g.lean + own.lean
    up = hips - own.sink + trunk * Math.cos(bend) + neck
    ahead = on + trunk * Math.sin(bend) + 0.02 + own.poke
    right = -(trunk * lean + neck * (lean + 0.18 - (walk % 3) * 0.15 + own.tilt)) * (1 - w)
    // A long step and bent knees bring the hips down, a leap up.
    if (a) up += (a.hop - a.dip) * w - 0.45 * on * on
    if (m.act === 'coil') up -= 0.17
    // It surges and stalls as it goes, by so much either way.
    if ((m.speed ?? 0) > 0.3) sway = 0.07 * g.surge
    // Its legs gone, it is on the way down.
    if (crawl) {
      const k = part(m.topple! / 0.42)
      up = low.prone[0] + (up - low.prone[0]) * k
      ahead = low.prone[1] + (ahead - low.prone[1]) * k
    }
  }
  const sin = Math.sin(m.yaw) * scale, cos = Math.cos(m.yaw) * scale, floor = m.y + up * scale
  return { x: m.x + sin * ahead + cos * right, z: m.z - cos * ahead + sin * right, y0: floor - (crawl ? 0.14 : 0.19) * scale, y1: floor + 0.23 * scale, r: (0.17 + sway) * scale }
}
/**
 * Where a round flying from a to b meets a body, and on what part. `slack`
 * widens the body for aim assist and shells, `near` the head. Creatures with
 * parts of their own (`zoned` false) are one cylinder.
 */
export function bodyHit(a: P, b: P, m: At, girth: number, height: number, slack: number, near: number, zoned: boolean, aloft = false) {
  const h = zoned ? headOf(m, aloft) : undefined, prone = m.kind === 'crawler'
  const body = cylinderHit(a, b, m.x, m.z, girth + slack, m.y - 0.05 - slack, (h && !prone ? h.y0 : m.y + height + 0.2) + slack)
  const head = h && cylinderHit(a, b, h.x, h.z, h.r + near, h.y0, h.y1 + near)
  if (body === undefined && head === undefined) return
  const t = Math.min(body ?? 1, head ?? 1), y = a.y + (b.y - a.y) * t
  const top = h ? head !== undefined && (head === t || (!prone && y >= h.y0)) : y - m.y > height * 0.8
  return { t, part: top ? 'head' : !prone && y - m.y < height * 0.34 ? 'leg' : 'torso' }
}
// How much more a round does to the head. Shells have their own figure.
export const headshot = 2.5
// A swing finds the head only where the eye is on it, this far off at most.
const eyeline = 0.21, thumb = 0.34
/** Whether a line of sight from `a` along `dir` passes the head closely enough for a swing to land on it. */
export function onHead(m: At, a: P, dir: P, assist = false, aloft = false) {
  const h = headOf(m, aloft)
  if (!h) return false
  const x = h.x - a.x, y = (h.y0 + h.y1) / 2 - a.y, z = h.z - a.z
  const t = Math.max(0, x * dir.x + y * dir.y + z * dir.z)
  return Math.hypot(x - dir.x * t, y - dir.y * t, z - dir.z * t) < (assist ? thumb : eyeline)
}
