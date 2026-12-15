import { riverFor } from './riverPlan'
import type { Point, Road } from './world'
import data from './data/landings.json'
export const landings = data as unknown as {
  docks: { id: number; p: Point[] }[]
  bank: Point[]
  woods: Point[][]
  walks: Record<string, Point[]>
}

export function congressDeck(r: Road) {
  return r.bridge === 13.1 && (r.name === 'S CONGRESS AVE' || r.name === 'CONGRESS AVE')
}

// Boardwalk Trail access spurs and main route. The 8 and 14 foot
// sections come from the City plan, pending field checks for exceptions.
const spurs = new Set([
  '489.8,2845.1',
  '520.9,2953.6',
  '503.1,2884.9',
  '466.4,2835.5',
  '-41.8,2546.9',
  '-86,2565.2',
])
// Out-to-out measured deck width. Source routing keeps its original centerline.
export function bridgeWidth(r: Road) {
  if (r.name === 'Boardwalk Trail' && r.bridge !== undefined)
    return (spurs.has(String(r.p[0])) ? 8 : 14) * 0.3048
  return riverFor(r)?.width ?? r.w
}

export function pierLevel(id: number, x: number, z: number) {
  // The inland end of the main gangway clears the high ground on the bank.
  // Use a single plane so both sides of every triangulation diagonal
  // agree with the simulation, even over the long inshore ramp.
  return id === 736523 ? 0.94 + 0.0108 * (x + 222 - (z - 1564)) : 0.5
}

export const crossing = [1518521971, 1355259849, 1503654938].map((key, i) => {
  const [[x, z], [a, b]] = landings.walks[key]
  const l = Math.hypot(a - x, b - z),
    u = (a - x) / l,
    v = (b - z) / l
  const levels = [7.87, 6.61, 6.05, 7.04]
  return { x, z, a, b, l, u, v, high: (t: number) => levels[i] + ((levels[i + 1] - levels[i]) * t) / l }
})

export const bankLevel = 0.28
export const onBank = (x: number, z: number) => x >= -280 && x <= -151 && z >= 1540 && z <= 1658

// The low Butler path crosses the south end of Congress on land.
export const underCongress = (x: number, z: number) => x > -560 && x < -508 && z > 1532 && z < 1568
