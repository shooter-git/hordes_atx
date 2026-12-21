import { firstStairs, firstStairY, firstStairD } from './firstStairs'
import {
  firstAt,
  firstLocal,
  firstStart,
  firstEnd,
  firstRoadHalf,
  firstRoadY,
  firstWalkY,
} from './firstPlan'
import { firstColumns, firstPiers } from './firstSites'

const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t)
export function byFirst(x: number, z: number) {
  return x >= -892 && x <= -635 && z >= 1140 && z <= 1560
}

// Preserve the low path where the trail passes underneath the road.
// A query with no foot height (e.g. a vehicle spawn) takes the top surface.
export function firstDeck(x: number, z: number, level?: number) {
  if (!byFirst(x, z)) return
  const { s, d } = firstLocal(x, z)
  if (s > 194) {
    const stair = firstStairY(s, d)
    if (stair !== undefined) return stair
  }
  if (s < firstStart - 1e-6 || s > firstEnd + 1e-6 || Math.abs(d) > firstAt(s).w / 2) return
  const h = Math.abs(d) <= firstRoadHalf(s) ? firstRoadY(s, d) : firstWalkY(s, d)
  if (level === undefined || level > 5.95 || s >= 242) return h
}

export function firstBarrier(x: number, z: number, y: number, r: number) {
  if (!byFirst(x, z)) return false
  const { s, d } = firstLocal(x, z)
  if (s < firstStart || s > 310) return false
  const offset = Math.abs(d)
  const { join, w, profile } = firstStairs[d < 0 ? 0 : 1]
  const landing = s >= join[0] + r && s <= join[1] - r
  if (s >= 220.75 && s <= profile[profile.length - 1][0]) {
    const lateral = (d - firstStairD(s, d)) * Math.sign(d)
    if (Math.abs(lateral - w / 2 + 0.087) < r || (!landing && Math.abs(lateral + w / 2 - 0.087) < r))
      return true
  }
  if (s > firstEnd) return false
  if (y < 5.95) {
    if (offset > 12 + r) return false
    return firstPiers.some(
      (t) => Math.abs(t - s) < 0.66 + r && firstColumns.some((c) => Math.abs(c - d) < 0.62 + r)
    )
  }
  return Math.abs(offset - firstRoadHalf(s)) < r || (!landing && Math.abs(offset - firstAt(s).w / 2) < r)
}

// The approaches turn apart above the north abutment. Fit the outer
// edges of the two curved asphalt strips in bridge coordinates.
export function forkEdge(s: number, side: number) {
  const t = Math.max(0, -19 - s)
  return (
    14.8 + (side < 0 ? t * (0.32 + t * (0.018 + 0.00048 * t)) : t * (0.3 + t * (0.014 + 0.00027 * t)))
  )
}

// Recess the visible soil behind the concrete wall. The 1 m mesh
// cannot represent its vertical face or the narrow sidewalk curb.
export function firstSoil(x: number, z: number, grade: number) {
  if (z > 1250) return grade
  const { s, d } = firstLocal(x, z)
  if (s < -48 || s > -17.8) return grade
  const a = Math.abs(d),
    gap = a - forkEdge(s, d)
  const curb = mix(
    grade,
    Math.min(grade, 8.5 + (-19 - s) * 0.069),
    clamp((gap + 1.35) / 1.3) * clamp((5 - gap) / 1.5)
  )
  return mix(curb, 2.12, clamp((s + 20.7) / 1.3) * clamp((18.75 - a) / 0.85))
}

// East and west abutments share a retaining line on the north bank.
// The City DEM blends the raised street into the path. Reconstruct the
// hidden trail from ground returns on either side of the shadow.
export function firstGround(x: number, z: number, bare: number) {
  const { s, d } = firstLocal(x, z),
    a = Math.abs(d)
  if (s < -56 || s > 320 || a > 74) return bare
  if (s < 18) {
    const reach = clamp((56 - a) / 14)
    const t = clamp((-19 - s) / 21)
    const half = forkEdge(s, d)
    const edge = 9.83 + 0.26 * t
    const top = mix(
      edge + 0.1 * (1 - clamp(a / half)) + 0.39 * t * (1 - clamp(a / 12)),
      8.69 + 1.35 * t,
      (a - half) / 0.65
    )
    const upper = mix(bare, top, clamp((s + 56) / 16) * clamp((half + 9 - a) / 4))
    const trail = 2.19 + 0.00175 * d
    const floor = mix(bare, trail, clamp((s + 25) / 6) * clamp((-1 - s) / 7) * reach)
    const weight = clamp((-17.8 - s) / 1.2) * clamp((half + 9 - a) / 4)
    // Close the steep bank behind the underpass. Cut the old high strip
    // over the lake so no earth rises through the low paths.
    const shore = mix(
      floor,
      Math.min(floor, mix(trail, -1.55, (s + 7) / 12)),
      clamp((17 - s) / 10) * clamp((28 - a) / 10)
    )
    return mix(shore, upper, weight)
  }
  if (s < 195) return bare
  // Recess the old 8.5 m plateau under both walks and blend back into
  // the South First approach after the two low walks finish climbing.
  const side = firstWalkY(s, d)
  const top = mix(firstRoadY(s, d), side, (a - 11.1) / 0.7)
  let ground = bare
  if (s <= firstEnd) {
    const cap = mix(bare, top - 0.22, clamp((s - 218) / 12) * clamp((18 - a) / 3))
    ground = mix(cap, top, clamp((s - 269) / 5) * clamp((18 - a) / 3))
  } else ground = mix(bare, top, clamp((320 - s) / 30) * clamp((18 - a) / 3))

  // Preserve the outside ramp trenches and grade the last few metres
  // back onto the bank. Stair landings bridge above the embankment.
  const { profile } = firstStairs[d < 0 ? 0 : 1]
  const start = profile[0][0],
    end = profile[profile.length - 1][0]
  const t = Math.min(end, Math.max(start, s)),
    axis = firstStairD(t, d)
  const h = firstStairY(t, axis)!
  const blend = clamp((s - start + 4) / 4) * clamp((end + 10 - s) / 10)
  const reach = clamp((6 - Math.abs(d - axis)) / 4.5) * clamp((a - 14.8) / 0.8)
  const shoulder = h - 1.7 * clamp((s - 220) / 8) * clamp((268 - s) / 26)
  return mix(ground, shoulder, blend * reach)
}

// Legacy craft and swimmers can start inside a newly modelled pier.
// Search along the bridge axis, preserving lateral position and depth.
export function recoverFirstWater(
  x: number,
  z: number,
  r: number,
  water: (x: number, z: number) => boolean
) {
  if (!firstBarrier(x, z, 0, r)) return
  const { dx, dz } = firstAt(0)
  for (let i = 1; i <= 80; i++)
    for (const sign of [-1, 1]) {
      const a = x + dx * i * 0.125 * sign,
        b = z + dz * i * 0.125 * sign
      if (water(a, b) && !firstBarrier(a, b, 0, r + 0.09)) return { x: a, z: b }
    }
}
