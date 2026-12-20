import type { Point } from './world'
import { countyPoint as p } from './civicGrade'

// The City's roof outline spans the whole plaza. The lower west wing
// of Sweatt starts beyond the return, leaving ground below the connector.
export function sweattFoot(polygon: Point[]) {
  return [p(35.46, -12.85), p(35.46, 21.21), ...polygon.slice(22, 40)]
}
export const crossingStart = 1.08,
  turn = 26.3
export const northEdge = (u: number) => -17.58 + u * 0.0156
export const southEdge = (u: number) => northEdge(u) + 3.18
export const spanHeight = (u: number) => (u <= 15 ? 38.607 - 0.00654 * u : 38.509 - 0.01531 * (u - 15))
export const bend: Point[] = [
  [turn, -17.18],
  [turn, -5.18],
  [35.62, -5.18],
  [35.62, -11.02],
  [30.46, -17.18],
]
export function returnHeight(u: number, v: number) {
  return Math.max(37.65, Math.min(39.8, 39.8 - (u - 30.5) * 0.53, 39.8 - (v + 11.1) * 0.686))
}
export const crossing = [
  {
    id: 'woodmansee-span',
    underside: 35,
    h: 38.61,
    p: [
      p(crossingStart, northEdge(crossingStart)),
      p(crossingStart, southEdge(crossingStart)),
      p(turn, southEdge(turn)),
      p(turn, northEdge(turn)),
    ],
  },
  { id: 'woodmansee-return', underside: 35, h: 39.8, p: bend.map(([u, v]) => p(u, v)) },
]
