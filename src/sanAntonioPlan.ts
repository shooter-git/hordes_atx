import { garagePoint, inGarage } from './garagePlan'
import type { Point } from './world'

// The street side of the county garage, in the garage's own axes: u runs east
// across San Antonio, v runs south from Tenth. Curbs, walks and the drives keep
// their surveyed lines. Street views the owner supplied set the arrangement of
// the planted bed, the grass and the corner; their sizes are estimated to fit
// between those lines.

// The bed stands open to the sidewalk at the back. A low wall holds the lawn
// on its other three sides and turns back to the walk at both ends.
export const bedRim: Point[] = [
  [33.25, -4.75],
  [36.95, -6.15],
  [36.95, -13.2],
  [33.25, -16.4],
]
export const bedWall = { width: 0.24, lip: 0.12, h: 0.56 }
export const bedTree: Point = [35.05, -8.6]
const inside = (rim: readonly Point[], u: number, v: number) =>
  rim.every(([a, b], i) => {
    const [c, d] = rim[(i + 1) % rim.length]
    return (c - a) * (v - b) - (d - b) * (u - a) <= 0
  })
export const inBed = (u: number, v: number) => inside(bedRim, u, v)
// How far the lawn stands above the sloping street grade. It is flush with the
// walk and nearly level across to the front wall.
export function bedRise(u: number) {
  return 0.03 + 0.37 * Math.max(0, Math.min(1, (u - 33.25) / 3.7))
}
export function lawnRise(x: number, z: number) {
  if (x < -600 || x > -582 || z < 188 || z > 206) return 0
  const [u, v] = inGarage(x, z)
  return inBed(u, v) ? bedRise(u) : 0
}
// Three straight runs of wall, front corners shared.
export const bedWalls = bedRim.slice(1).map((b, i) => {
  const a = bedRim[i],
    n = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ox = (-(b[1] - a[1]) / n) * bedWall.width,
    oy = ((b[0] - a[0]) / n) * bedWall.width
  return {
    id: 'civic-bed',
    h: bedWall.h,
    p: [a, b, [b[0] - ox, b[1] - oy], [a[0] - ox, a[1] - oy]].map(([u, v]) => garagePoint(u, v)),
  }
})

export const hydrant: Point = [36.35, -17.75]
export const cornerLight: Point = [33.3, -22.5]
export const cornerLightHeight = 9.1
export function atCornerLight([x, , z]: readonly number[]) {
  const [a, b] = garagePoint(...cornerLight)
  return Math.hypot(x - a, z - b) < 0.6
}
// Both mark the wrong way into the one-way block of Tenth.
export const wrongWay: Point[] = [
  [29.42, -23.62],
  [31.2, -37.33],
]
export function sanAntonioPosts() {
  return [
    [...bedTree, 0.5],
    [...hydrant, 0.17],
    [...cornerLight, 0.14],
  ].map(([u, v, r]) => {
    const [x, z] = garagePoint(u, v)
    return { x, z, r }
  })
}
