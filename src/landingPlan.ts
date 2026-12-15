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

// Keep the City street centerline. The three survey strips give a carriageway
// about 18.4 m wide and two walks just over 3 m each.
export function bridgeWidth(r: Road) {
  return congressDeck(r) ? 24.55 : r.w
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

export function trailDeck(x: number, z: number) {
  if (x < -84 || x > -23 || z < 1559 || z > 1577) return
  for (const r of crossing) {
    const t = (x - r.x) * r.u + (z - r.z) * r.v
    const d = (x - r.x) * r.v - (z - r.z) * r.u
    if (t >= -0.04 && t <= r.l + 0.04 && Math.abs(d) < 1.32) return r.high(t)
  }
}

export const bankLevel = 0.28
export const onBank = (x: number, z: number) => x >= -280 && x <= -151 && z >= 1540 && z <= 1658

// The low Butler path crosses the south end of Congress on land.
export const underCongress = (x: number, z: number) => x > -560 && x < -508 && z > 1532 && z < 1568
