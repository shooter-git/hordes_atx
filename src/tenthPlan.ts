import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const offices = '734453'
export const bakery = '593966'
export const porchPosts = [311.33, 313.24, 315.15, 317.06]

// Local u runs across Congress to the east. The second coordinate
// increases south along the street. Heights are metres above the lake.
export const rect = (u: number, v: number, U: number, V: number) => [
  avenue(u, v),
  avenue(u, V),
  avenue(U, V),
  avenue(U, v),
]
export function tenthLots({ id, p }: Building) {
  if (id === bakery) {
    // The projection over the walk is the gallery rather than another
    // enclosed bay. The rear wing runs uphill toward Colorado.
    return {
      shop: { top: 35.9, p: [p[0], p[1], p[2], p[9], p[10], p[11], p[14], p[15]] },
      back: { top: 34.98, p: [p[2], ...p.slice(3, 10)] },
      porch: { top: 30.92, p: [p[11], p[12], p[13], p[14]] },
    }
  }
  const foot = avenue(-15.66, 324.72),
    elbow = avenue(5.05, 324.85)
  const inside = avenue(5.1, 318.91),
    east = avenue(34.14, 319.1)
  const mid = avenue(34.16, 325)
  return {
    tower: { top: 63.49, p: [p[0], p[1], p[2], p[5], foot, elbow, inside, east] },
    corner: { top: 41.55, p: [foot, p[6], p[7], mid, elbow] },
    inset: { top: 38.33, p: [inside, elbow, mid, p[8], east] },
    entry: { top: 29.58, p: p.slice(2, 6) },
    plant: { top: 68.48, p: rect(-8.85, 300.44, 12.84, 315.27) },
    service: { top: 67.08, p: rect(-3.2, 318.05, 2.84, 321.32) },
    stair: { top: 43.65, p: rect(-0.8, 325.4, 4.35, 329.4) },
  }
}
export function tenthObstacles(b: Building): Building[] {
  const lots = tenthLots(b)
  const parts = Object.entries(lots).flatMap(([name, lot]) =>
    name === 'porch' || name === 'entry' ? [] : [{ id: b.id, p: lot.p, h: lot.top }]
  )
  if (b.id === bakery)
    for (const v of porchPosts)
      parts.push({ id: bakery, h: 30.92, p: rect(-48.47, v - 0.09, -48.29, v + 0.09) })
  return parts
}

export function tenthPlates(b: Building): [Point[], number | null, number][] {
  return Object.entries(tenthLots(b)).map(([name, lot]) => {
    const base =
      name === 'plant' || name === 'service'
        ? 63.49
        : name === 'stair'
          ? 41.55
          : name === 'entry'
            ? 29.28
            : name === 'porch'
              ? 30.64
              : null
    return [lot.p, base, lot.top]
  })
}
