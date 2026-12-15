import type { Point } from './world'

const c = Math.cos(0.306),
  s = Math.sin(0.306)
export const avenue = (u: number, v: number): Point => [c * u - s * v, s * u + c * v]
export const inAvenue = (x: number, z: number): Point => [c * x + s * z, -s * x + c * z]
export const artsBlock = '697547',
  sampson = '633923'
export const terraceFloor = 33.98,
  parapet = 34.92,
  canopy = 41.5,
  eave = 25.53
export const towerDepth = 12.2,
  podium = 26.35
// Absolute elevations from classified returns in USGS 3097433c1. Rear
// changes of level are independent of the party lines at the street.
export const shopsWest = [
  { number: 722, end: 588.6, top: 31.71, split: -76.53, back: 35.7, finish: 0xe8dfcf },
  { number: 720, end: 592.9, top: 30.61, finish: 0x9c684f },
  { number: 718, end: 600, top: 32.15, finish: 0xd8bf9b },
  { number: 716, end: 606.9, top: 33.95, split: -80, back: 30.9, finish: 0xceae91 },
  { number: 714, end: 613.9, top: 32.3, split: -80, back: 31.19, finish: 0xab7061 },
  { number: 710, end: 628.5, top: 39.61, finish: 0xdcd0bd },
  { number: 708, end: 635.1, top: 30.53, split: -85.35, back: 32.5, finish: 0xe6e1d7 },
  { number: 706, end: 642.3, top: 31.2, split: -62, back: 36.4, finish: 0xe0cfb2 },
  { number: 704, end: 649.2, top: 30.55, split: -72.2, back: 27.05, finish: 0xb49981 },
  { number: 700, end: 662.6, top: terraceFloor, split: -96, back: 38.4, finish: 0xf0ece4 },
]
// Ground returns distinguish the façades from projecting balconies, roofs
// and canopies. The projections remain in the municipal roof register.
const fronts = [-53.1, -53.36, -53.3, -53.31, -53.34, -53.26, -53.24, -53.32, -53.44, -53.45]
export function westWall(p: Point[]) {
  const street = shopsWest
    .map(({ end }, i) => [
      avenue(fronts[i], i === 9 ? 662.72 : end),
      avenue(fronts[i], i === 0 ? 577.41 : shopsWest[i - 1].end),
    ])
    .reverse()
    .flat()
  return [p[0], ...street, ...p.slice(14)]
}
export function westTop(u: number, v: number, y: number) {
  const lot = shopsWest.find((row) => v < row.end) ?? shopsWest[shopsWest.length - 1]
  if (lot.number === 706 && u < -85.55) return 30
  if (u >= -100.7 && u <= -97.5 && v >= 650.3 && v <= 653.2) return 42.9
  if (lot.number === 700 && u >= -96) {
    if (y >= 40.99 && u <= -53.63 && v <= 662.22 && v >= 649.34) return canopy
    return u > -53.73 || v > 662.39 || v < 649.42 ? parapet : terraceFloor
  }
  return lot.split !== undefined && u < lot.split ? lot.back! : lot.top
}
// Clip the original polygon to parallel surveyed lines. Keep exact shared
// vertices on both sides of each cut, including non-square rear parcels.
export function divide(ring: Point[], axis: 0 | 1, value: number) {
  const lo: Point[] = [],
    hi: Point[] = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    const x = a[axis] - value,
      z = b[axis] - value
    if (x <= 0) lo.push(a)
    if (x >= 0) hi.push(a)
    if (x * z < 0) {
      const t = x / (x - z)
      const p: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      p[axis] = value
      lo.push(p)
      hi.push(p)
    }
  }
  return [lo, hi]
}
export function westLots(p: Point[]) {
  // Cut only the rear. Build the two front corners independently to
  // avoid doubled vertices when adjacent storefronts have different depths.
  let ring = [p[0], p[13], ...p.slice(14)].map(([x, z]) => inAvenue(x, z))
  ring.splice(1, 1, [-53.45, 662.72], [-53.1, 577.41])
  return shopsWest.map((row, i) => {
    const [lot, next] = i + 1 === shopsWest.length ? [ring, []] : divide(ring, 1, row.end)
    ring = next
    const north = i === 0 ? 577.41 : shopsWest[i - 1].end
    const u = fronts[i]
    const outline: Point[] = lot.map(([x, z]) => [x > -55 ? u : x, z])
    const [rear, front] = row.split === undefined ? [[], outline] : divide(outline, 0, row.split)
    const [lower, upper] = row.number === 706 ? divide(rear, 0, -85.55) : [[], rear]
    return { ...row, north, u, front, rear: upper, lower }
  })
}

export function sampsonTop(u: number, v: number) {
  if (Math.abs(u + 67.75) < 1.45 && Math.abs(v - 695.51) < 1.2) return 39.13
  return sampsonSlope(u)
}
export const sampsonSlope = (u: number) => 36.1 + (u + 102) * 0.0169
export const clockPost = avenue(-51.41, 577.675)

export function stonePiers() {
  const lot = shopsWest.findIndex((r) => r.number === 710)
  const { end } = shopsWest[lot],
    north = shopsWest[lot - 1].end
  return Array.from({ length: 6 }, (_, i) => {
    const v = end - ((end - north) * i) / 5,
      r = i === 0 || i === 5 ? 0.26 : 0.185
    return {
      id: artsBlock,
      h: 4.12,
      p: [
        avenue(fronts[lot], v - r),
        avenue(-52.95 + r, v - r),
        avenue(-52.95 + r, v + r),
        avenue(fronts[lot], v + r),
      ],
    }
  })
}
// Retain the along-street stations of the four west-side City trees.
// Align their grates to the furnishing strip on the 800 block.
export function eighthTree([x, z]: Point): Point | undefined {
  if (x === -195.6 && z === 471.8) return [-196.96, 471.36]
  if (x === -199.1 && z === 485.1) return [-201.24, 484.4]
  if (x === -202.8 && z === 496) return [-204.83, 495.33]
  if (x === -205.7 && z === 507.2) return [-208.43, 506.3]
}

// Keep the source inventory intact. Move four trees into the furnishing strip
// where the rendered trunks and branches otherwise intersect the awnings.
// Snap the Brazos and Fourth Street rows to the City's mapped sidewalk
// wells. Use the same stations for shadows, clearance and rendering.
export function fourthTree([x, z]: Point): Point | undefined {
  if (x === -249.3 && z === 980.7) return avenue(57.71, 1011.69)
  if (x === -239 && z === 983.6) return avenue(68.41, 1011.75)
  if (x === -451.7 && z === 888.6) return avenue(-163.53, 983.39)
  if (x === -194.9 && z === 915) return avenue(89.13, 930.24)
  if (x === -192.7 && z === 908.5) return avenue(89.28, 923.69)
  if (x === -191 && z === 902.3) return avenue(89.31, 916.93)
  if (x === -188.8 && z === 895.8) return avenue(89.36, 910.35)
  if (x === -278.3 && z === 954.3) return avenue(18.9, 993.39)
  if (x === -272.3 && z === 956.6) return avenue(26.24, 993.39)
  return undefined
}
export function treeByShop(p: Point): Point {
  const [x, z] = p
  const planter = eighthTree(p) ?? fourthTree(p)
  if (planter) return planter
  if (x === -228.8 && z === 573) return [-230.47, 572.45]
  if (x === -248 && z === 614.7) return [-245.2, 615.6]
  if (x === -238.4 && z === 595.2) return [-237.2, 595.6]
  if (x === -245.1 && z === 607.9) return [-241.8, 609]
  return p
}
