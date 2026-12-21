import { avenue, inAvenue } from './avenuePlan'
import { ashton, congress100, rampPortal } from './firstWestPlan'
import type { Building, Point } from './world'

const floor: Point[] = [
  [1282.2, 10.27],
  [1286, 10.69],
  [1294, 11.5],
  [1297, 11.82],
  [1300, 12.105],
  [1303, 12.235],
  [1309, 12.382],
  [1313, 12.49],
  [1316, 12.5],
]
const alley: Point[] = [
  [1256, 13.45],
  [1272, 13.665],
  [1279, 13.61],
  [1286, 13.49],
  [1297, 13.17],
  [1306, 12.83],
  [1312, 12.67],
  [1316, 12.5],
]
const west: Point[] = [
  [1256, 13.49],
  [1273, 13.72],
  [1282, 13.7],
  [1289, 13.54],
  [1292, 13.33],
  [1296, 12.78],
  [1303, 12.64],
  [1316, 12.5],
]
function profile(samples: Point[], v: number) {
  for (let i = 1; i < samples.length; i++) {
    const [V, Y] = samples[i]
    if (v > V) continue
    const [a, h] = samples[i - 1]
    return h + (Y - h) * Math.max(0, (v - a) / (V - a))
  }
  return samples[samples.length - 1][1]
}
export function rampY(v: number) {
  return profile(floor, v)
}
export function rampSideY(u: number, v: number) {
  const t = Math.max(0, Math.min(1, (u + 121.14) / 8.8))
  const h = profile(west, v) * (1 - t) + profile(alley, v) * t
  return h + (rampY(v) - h) * smooth((v - 1311.05) / 2.47)
}
function smooth(t: number) {
  const s = Math.min(1, Math.max(0, t))
  return s * s * (3 - 2 * s)
}

// The only discontinuities are inside the closed walls. Mesh generation
// uses the continuous profiles on either side of each wall independently.
export const rampWalls = [
  [-121.38, -120.94, 1313.53],
  [-112.55, -112.03, 1314.54],
] as const
export function firstRampGround(x: number, z: number, base: number) {
  if (x < -524 || x > -426 || z < 1160 || z > 1234) return base
  const [u, v] = inAvenue(x, z)
  if (u > -128 && u < -101 && v > 1255 && v < 1318) {
    const strength = smooth(Math.min((u + 128) / 4, (-101 - u) / 4, (v - 1255) / 9, (1318 - v) / 4))
    const low = u > -121.16 && u < -112.29 && v > rampPortal.v
    const y = low ? rampY(v) : rampSideY(u, v)
    return base + (y - base) * strength
  }
  if (u > -80 && u < -54 && v > 1251 && v < 1295) {
    // Upper forecourt falls east. Ease the outer lip into both side
    // approaches while retaining the raised grade under the planted tip.
    const y = 13.38 + (-57 - u) * 0.0162 - 0.005 * Math.max(0, Math.abs(v - 1273) - 3)
    const edge = -57.08 - 1.86 * smooth((Math.abs(v - 1273) - 4.1) / 3.4)
    const strength = smooth(
      Math.min((u + 80) / 4, (v - 1251) / 8, (1295 - v) / 8, (edge + 2.23 - u) / 2.23)
    )
    return base + (y - base) * strength
  }
  return base
}

// Paired tree beds inside the diagonal path, with a low wedge of
// planting between the outward arms. Coordinates follow the edging,
// not the centres of the larger overhanging crowns.
const north: Point[] = [
  [-70.18, 1266.6],
  [-69.84, 1269.68],
  [-67.37, 1270.11],
  [-60.31, 1263.14],
  [-61.95, 1260.31],
  [-63.68, 1260.53],
]
export const forecourtBeds: Point[][] = [
  north,
  north.map(([u, v]): Point => [u, 2546 - v]).reverse(),
  [
    [-64.16, 1273],
    [-57.13, 1280.14],
    [-57.13, 1265.86],
  ],
]

function box(id: string, u: number, v: number, U: number, V: number, h: number): Building {
  return { id: 'first-ramp-' + id, p: [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], h }
}
export function firstRampObstacles(id: string): Building[] {
  if (id === ashton)
    return [
      box('portal', -122.05, 1281.716, -111.95, 1282.45, 4.68),
      ...rampWalls.map(([u, U, V], i) => box('wall-' + i, u, 1282, U, V, i === 0 ? 0.92 : 1.27)),
      box('canopy', -161.156, 1230.65, -160.222, 1231.544, 4.12),
    ]
  if (id === congress100)
    return [
      ...forecourtBeds.map((bed, i) => ({
        id: 'first-ramp-planter-' + i,
        h: 0.42,
        p: bed.map(([u, v]) => avenue(u, v)),
      })),
      box('drum', -75.54, 1271.35, -74.46, 1274.04, 3.05),
    ]
  return []
}

export function rampWallTop(i: number, v: number) {
  const [u, U] = rampWalls[i]
  const rise = i === 0 ? 0.74 * Math.max(0, Math.min(1, (1309 - v) / 10)) + 0.205 : 1.077
  return rampSideY((u + U) / 2, v) + rise
}
// Ground-relative heights work on the plaza. Inside a retaining wall
// the terrain on the other side of the same polygon may be 3 m lower.
export function firstRampBlocks(id: string, x: number, z: number, y: number, ground: number, h: number) {
  if (id === 'first-ramp-portal') return y < rampPortal.top
  if (id === 'first-ramp-wall-0' || id === 'first-ramp-wall-1')
    return y < rampWallTop(id === 'first-ramp-wall-0' ? 0 : 1, inAvenue(x, z)[1])
  return y < ground + h
}
