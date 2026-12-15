import type { Building, Point } from './world'
import { avenue as a, inAvenue } from './avenuePlan'
export const bank = '653216',
  post = '569034',
  sixTower = '626371'
export function isLavacaSixth(id: string) {
  return id === bank || id === post || id === sixTower
}
type Plate = [Point[], number | null, number]
function rect(u: number, v: number, U: number, V: number) {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function box(u: number, v: number, U: number, V: number, y: number, Y: number): Plate {
  return [rect(u, v, U, V), y, Y]
}
function cross(p: Point, q: Point, v: number): Point {
  const V = inAvenue(...p)[1],
    s = (v - V) / (inAvenue(...q)[1] - V)
  return [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]
}
// A single City outline includes two parking structures, the street
// crossing and a covered alley. Preserve the western overhang above it.
function split(p: Point[]): Plate[] {
  const west = cross(p[14], p[15], 843.78),
    east = cross(p[26], p[27], 844.29),
    end = cross(p[6], p[7], 841.52)
  const c = a(-221.57, 829.21),
    d = a(-210.23, 829.26),
    e = a(-210.27, 844.03)
  return [
    [[...p.slice(0, 5), c, ...p.slice(49)], null, 109.03],
    [[p[49], c, d, e, ...p.slice(38, 49)], null, 31.12],
    [[p[5], p[6], end, p[32], ...p.slice(33, 39), e], null, 35.88],
    [[west, ...p.slice(15, 27), east], null, 57.76],
    [[p[4], p[5], e, d, c], null, 21.89],
    [[end, ...p.slice(7, 15), west, east, ...p.slice(27, 33)], 29.46, 33.31],
    box(-262.29, 798.66, -224.28, 827.86, 109.03, 113.95),
    box(-260.13, 808.9, -225.14, 817.92, 113.95, 116.48),
    box(-244.31, 807.88, -229.18, 818.04, 116.48, 118.14),
    box(-253.53, 840.53, -240.35, 845.67, 35.88, 43.76),
    box(-313.58, 841.38, -297.39, 853.05, 57.76, 61.37),
    box(-337.18, 859.22, -303.68, 863.84, 57.76, 59.98),
    box(-364.39, 854.22, -354.61, 860.23, 57.76, 61.42),
  ]
}
function hall(p: Point[]): Plate[] {
  const edge = (t: number): Point => [
    p[0][0] + (p[13][0] - p[0][0]) * t,
    p[0][1] + (p[13][1] - p[0][1]) * t,
  ]
  const w = edge(0.115),
    e = edge(0.849)
  return [
    [[...p.slice(0, 5), w], null, 29.46],
    [[w, ...p.slice(4, 8), e], null, 33.19],
    [[...p.slice(7), e], null, 29.58],
    box(-257.87, 752.66, -225.99, 766.49, 33.19, 35.91),
    box(-256.63, 753.14, -227.32, 764.72, 35.91, 37.91),
  ]
}
export const openBase = 21.19,
  tip = openBase + 164.94,
  offices = 77.84,
  roof = tip - 20.52
function glass(p: Point[]): Plate[] {
  const q: Point = [p[3][0] + (p[4][0] - p[3][0]) * 0.021, p[3][1] + (p[4][1] - p[3][1]) * 0.021]
  // NW shade is open below. The upper plate overhangs its western lobby.
  return [
    [[p[0], q, ...p.slice(4)], null, offices],
    [[p[0], p[1], p[2], p[3], q], 33.46, 34.31],
    [
      [
        a(-232.96, 686.08),
        a(-233.32, 706.59),
        a(-219.35, 769.62),
        a(-180.56, 769.62),
        a(-180.35, 686.08),
      ],
      offices,
      roof,
    ],
    box(-220.18, 690.19, -192.38, 763.82, roof, roof + 10.4),
    box(-194.17, 688.62, -181.27, 765.36, roof, tip),
  ]
}
export function lavacaSixthPlates(b: Building): Plate[] {
  if (b.id === bank) return split(b.p)
  if (b.id === post) return hall(b.p)
  if (b.id === sixTower) return glass(b.p)
  return []
}
export const flowerbeds = [
  [
    [-266, 695.1],
    [-266.02, 716.63],
    [-263, 717.02],
    [-262.99, 695.33],
  ],
  [
    [-252.56, 719.02],
    [-263, 717.02],
    [-266.02, 716.63],
    [-265.65, 727.21],
    [-252.03, 726.1],
  ],
  [
    [-252.56, 719.02],
    [-252.03, 726.1],
    [-246.35, 725.52],
    [-247.88, 720.01],
  ],
  [
    [-247.88, 720.01],
    [-246.35, 725.52],
    [-232.89, 724.7],
    [-233.45, 723.04],
  ],
]
export const lawns = [
  [
    [-262.99, 695.33],
    [-262.94, 707.34],
    [-259.53, 706.99],
    [-239.37, 704.48],
    [-241.71, 696.53],
  ],
  [
    [-256.01, 710.08],
    [-255.87, 715.02],
    [-234.94, 719.56],
    [-238.14, 707.68],
  ],
]
export const seats = [
  [-260.9, 695.0],
  [-251.5, 695.3],
]
export function sixthFixtures(id: string): Building[] {
  if (id !== sixTower) return []
  const p = flowerbeds.map((r) => r.map(([u, v]) => a(u, v)))
  for (const [u, v] of seats) p.push(rect(u - 1.08, v - 0.293, u + 1.08, v + 0.293))
  return p.map((p, i) => ({ p, h: i === 2 ? 0.37 : i > 3 ? 0.54 : 0.62, id: 'sixth-bed-' + i }))
}
const ramp = (w: number) => Math.max(0, Math.min(1, w))
// OSM stair flights 972941835, 837 and 839. Flight endpoints and the
// intervening dry landing are graded between adjoining surveyed streets.
export function yardY(u: number, v: number) {
  const f = ramp((-u - 240) / 20)
  const a = 708.32 - 1.44 * f,
    b = 711.77 - 2.86 * f
  const level = 26.04 + 0.024 * f
  const end = 23.42 - 0.019 * (u + 250)
  return (
    level +
    0.71 * ramp((692.98 - v) / 5.66) -
    (1.07 + 0.074 * f) * ramp((v - a) / (b - a)) -
    (level - 1.07 - 0.074 * f - end) * ramp((v - 714.78) / 4.87)
  )
}
export function rampY(u: number) {
  const stations = [
    [-267, 19.34],
    [-263, 19.16],
    [-260, 18.76],
    [-256, 18.02],
    [-252, 17.31],
    [-246, 16.72],
  ]
  for (let j = 1; j < stations.length; j++) {
    const [x, h] = stations[j - 1],
      [X, H] = stations[j]
    if (u <= X) return h + (H - h) * ramp((u - x) / (X - x))
  }
  return 16.72
}
function grade(x: number, z: number, base: number, walk: boolean) {
  if (x < -524 || x > -416 || z < 565 || z > 747) return base
  const [u, v] = inAvenue(x, z)
  const weight = ramp(
    Math.min((u + 269.11) / 5.76, (-217.71 - u) / 2.93, (v - 684.22) / 3.14, (734.53 - v) / 4.06)
  )
  if (weight > 0) return base + (yardY(u, v) - (walk ? 0 : 0.12) - base) * weight
  const h = ramp(
    Math.min((u + 269.38) / 3.3, (-242.53 - u) / 2.71, (v - 825.61) / 3.22, (846.65 - v) / 3.49)
  )
  if (h > 0) return base + (rampY(u) - (walk ? 0 : 0.097) - base) * h
  return base
}
export function sixthGround(x: number, z: number, base: number) {
  return grade(x, z, base, false)
}
export function sixthWalk(x: number, z: number, base: number) {
  if (x > -477 && x < -442 && z > 653 && z < 670) {
    const [u, v] = inAvenue(x, z)
    if (u >= -252.6 && u <= -231.38 && v > 766 && v < 770.44)
      return 22.22 - 0.28 * ramp((v - 767.53) / 0.61) - 0.68 * ramp((v - 769.08) / 1.36)
  }
  return grade(x, z, base, true)
}
