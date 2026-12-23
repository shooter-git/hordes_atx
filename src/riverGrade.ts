import {trailBarrier} from './butlerPlan'
import { butlerGrade } from './butlerGrade'
import { riverPlans, riverLocal, riverAt, type RiverPlan } from './riverPlan'
import { riverPiers } from './riverSites'

const clamp = (t: number) => Math.min(1, Math.max(0, t))
const blend = (a: number, b: number, t: number) => a + (b - a) * clamp(t)
const [lamar, congress] = riverPlans
const piers = new Map(riverPlans.map((p) => [p, riverPiers(p)]))
export function byRiver(x: number, z: number) {
  if (x >= -1690 && x < -1460 && z > 765 && z < 1160) return lamar
  if (x > -610 && (x < -398 || (x < -365 && z >= 1350 && z < 1420)) && z > 1220 && z < 1670) return congress
}
export function riverDeck(x: number, z: number, level?: number) {
  const p = byRiver(x, z)
  if (!p) return
  const { s, d } = riverLocal(p, x, z)
  if (s < p.start - 1e-6 || s > p.end + 1e-6 || Math.abs(d) > p.width / 2 + 1e-6) return
  if (
    level !== undefined &&
    level < (p === lamar ? 5.4 : 8.3) &&
    s > p.deckStart - 0.5 &&
    s < p.deckEnd + 0.5
  )
    return
  return p.grade(s, d)
}
export function riverBarrier(x: number, z: number, y: number, r: number) {
  const p = byRiver(x, z)
  if (!p) return false
  const { s, d } = riverLocal(p, x, z)
  if (p===congress && trailBarrier(x,z,y,r)) return true
  if (s < p.deckStart || s > p.deckEnd) return false
  if (y < (p === lamar ? 5.4 : 8.3)) {
    return piers.get(p)!.some((t) => Math.abs(s - t.s) < t.l / 2 + r && Math.abs(d - t.d) < t.w / 2 + r)
  }
  return Math.abs(Math.abs(d) - p.width / 2) < r + 0.08
}

// Before the length correction, the City road graph supplied one level
// for the entire approach. Preserve old positions except where the new
// edge or a support occupies the saved footprint.
export function recoverRiver(
  x: number,
  z: number,
  y: number,
  r: number,
  water: (x: number, z: number) => boolean,
  vehicle = false
) {
  const p = byRiver(x, z)
  if (!p) return
  const { s, d } = riverLocal(p, x, z)
  if (y <= 0 && riverBarrier(x, z, y, r)) {
    for (let i = 1; i <= 75; i++)
      for (const sign of [-1, 1]) {
        const a = x + 0.125 * i * sign * p.dx,
          b = z + 0.125 * i * sign * p.dz
        if (water(a, b) && !riverBarrier(a, b, y, r + 0.1)) return { x: a, z: b, y }
      }
  }
  const old = p === lamar ? 8 : 13.1
  if (s < p.start || s > p.end || Math.abs(d) > p.width / 2 + 4 || y < old - 1.05 || y > old + 2) return
  const limit = Math.max(0.1, vehicle ? p.half - r - 0.12 : p.width / 2 - r - 0.28)
  return riverAt(p, s, Math.max(-limit, Math.min(limit, d)))
}

const chavez = [
  [-90, 3.16],
  [-80, 3.02],
  [-70, 2.82],
  [-60, 2.6],
  [-50, 2.32],
  [-40, 2.06],
  [-30, 1.82],
  [-20, 1.62],
  [-10, 1.42],
  [-7, 1.39],
  [0, 1.32],
  [7, 1.26],
  [10, 1.29],
  [20, 1.56],
  [30, 1.94],
  [40, 2.37],
  [50, 2.83],
  [60, 3.21],
  [70, 3.57],
]
const chavezPlan = [
  [-1645.2, 857.9],
  [-1608.9, 884.4],
  [-1580.9, 901.6],
  [-1566.8, 906.5],
  [-1552.8, 911],
  [-1526.5, 915.6],
  [-1495.3, 919.1],
].map(([x, z]) => {
  const { s, d } = riverLocal(lamar, x, z)
  return [d, s]
})
function interpolate(points: number[][], t: number) {
  for (let i = 1; i < points.length; i++) {
    const [a, y] = points[i - 1],
      [b, h] = points[i]
    if (t <= b) return blend(y, h, (t - a) / (b - a))
  }
  return points[points.length - 1][1]
}

function belowLamar(s: number, d: number, bare: number) {
  const a = Math.abs(d)
  if (s < -105 || s > 255) return bare
  if (s >= 145) {
    const grade = lamar.grade(s, d)
    return blend(bare, grade, clamp((s - 186) / 10) * clamp((249 - s) / 13) * clamp((15 - a) / 6))
  }
  if (s > 40) return bare
  // The lower east-west road, bikeway and trail together occupy the
  // north bank below the first arch. The street crosses at station zero.
  const along = s - interpolate(chavezPlan, d)
  const h = interpolate(chavez, d)
  // The street's fill ends at the abutment, and the bed takes over in the lake.
  const approach = blend(
    bare,
    lamar.grade(s, d) + 0.0036 * Math.min(0, s + 27),
    clamp((s + 105) / 38) * clamp((19 - a) / 8) * clamp((25 - s) / 4)
  )
  const bank = blend(
    approach,
    h,
    clamp((along + 22) / 10) * clamp((22 - along) / 11) * clamp((94 - a) / 23)
  )
  const ground = blend(
    bank,
    Math.min(bank, blend(h, -1.6, (s - 12) / 10)),
    clamp((s + 17) / 4) * clamp((33 - a) / 11)
  )
  return s < -14
    ? ground
    : blend(
        ground,
        Math.min(ground, 1.58 + 0.003 * d),
        clamp((s + 14) / 2) * clamp((17 - s) / 4) * clamp((14 - a) / 5)
      )
}

export function riverGround(x: number, z: number, bare: number) {
  const p = byRiver(x, z)
  if (!p) return bare
  const { s, d } = riverLocal(p, x, z)
  if (p === lamar) return belowLamar(s, d, bare)
  bare = butlerGrade(x, z, bare)
  const a = Math.abs(d)
  if (s < -12 || s > 415 || a > 44) return bare
  if (s >= 295 && s < 330) {
    // Class 2 ground on the visible margins of the south underpass.
    const y = 2.08 + 0.005 * d
    return blend(bare, y, clamp((7 - Math.abs(s - 309.48)) / 4) * clamp((29 - a) / 11))
  }
  // Keep the shoreline below the elevated trail, matching the landings
  // before the first arch. Historic returns under the deck are occluded.
  if (s > 83 && s < 118) {
    const trail = clamp((8 - Math.abs(s - 99)) / 4) * clamp((21 - a) / 6)
    bare = blend(bare, Math.min(1.95, bare), trail)
  }
  const h = p.grade(s, d)
  const weight = clamp((18 - a) / 5)
  if (s < 90) return blend(bare, h, weight * clamp((s + 12) / 12) * clamp((90 - s) / 5))
  if (s > 374) return blend(bare, h, weight * clamp((415 - s) / 12) * clamp((s - 374) / 6))
  return bare
}

export function riverShade(p: RiverPlan, x: number, z: number) {
  const { s, d } = riverLocal(p, x, z)
  return (
    1 -
    0.47 *
      clamp((p.width / 2 + 3 - Math.abs(d)) / 6) *
      clamp((s - p.deckStart) / 2) *
      clamp((p.deckEnd - s) / 2)
  )
}
