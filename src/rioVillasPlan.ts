import type { Building, Point } from './world'
import { avenue as a, inAvenue } from './avenuePlan'
import type { Plates } from './lavacaDetails'

export const queen = '507823',
  prairie = '588678',
  hatzfeld = '699100',
  modern = '502450',
  duplex = '486760',
  bungalow = '700214',
  cottage = '614706',
  service = '506281'

// A pitched pair on either axis gives a gable. Both pairs form a hip,
// and the level strip between the two limits accommodates a flat crest.
type Pitch = [slope: number, low: number, high: number]
export type Roof = [
  west: number,
  north: number,
  east: number,
  south: number,
  peak: number,
  x: Pitch | null,
  z: Pitch | null,
  base?: number,
]
export type Form = { sill: number; eave: number; roofs: Roof[] }
export const villas: Record<string, Form> = {
  [queen]: {
    sill: 26.91,
    eave: 30.53,
    roofs: [
      [-694.56, 194.9, -677.06, 208.69, 30.772, null, null],
      [-694.53, 207.62, -680.92, 213.96, 30.783, null, null],
      [
        -694.58,
        195.4,
        -680.77,
        211.3,
        36.083,
        [0.812, -687.635, -687.635],
        [0.833, 202.797, 203.67],
      ],
      [-694.48, 194.91, -688.96, 202.44, 33.118, [0.813, -691.291, -691.291], null],
      [-695.35, 201.32, -691.21, 207.54, 32.695, null, [0.75, 205.2, 205.2]],
      [-694.276, 202.62, -684.55, 215.11, 34.686, [0.831, -689.413, -689.413], null],
      [-689.36, 211.91, -680.68, 215.32, 30.84, null, null],
    ],
  },
  [prairie]: {
    sill: 25.1,
    eave: 28.19,
    roofs: [
      [-657.11, 202.49, -644.44, 217.96, 28.268, null, null],
      [-647.92, 204.26, -641.2, 215.1, 28.324, null, null],
      [
        -656.26,
        203.27,
        -644.8,
        215.83,
        32.89,
        [0.417, -650.901, -650.901],
        [0.347, 210.093, 210.959],
        30.51,
      ],
      [
        -650.73,
        203.55,
        -641.24,
        211.66,
        32.203,
        [0.395, -650.73, -644.284],
        [0.398, 208.664, 208.937],
        30.52,
      ],
      [
        -652.73,
        211.21,
        -649.09,
        215.66,
        32.716,
        [0.416, -651.105, -650.839],
        [0.234, 211.947, 213.666],
        31.1,
      ],
    ],
  },
  [hatzfeld]: {
    sill: 24.72,
    eave: 30.88,
    roofs: [
      [
        -674.22,
        188.28,
        -664.36,
        199.06,
        32.489,
        [0.385, -671.09, -668.21],
        [0.397, 193.137, 193.137],
      ],
      [
        -673.04,
        193.07,
        -664.47,
        202.04,
        32.588,
        [0.407, -668.353, -668.353],
        [0.346, 197.37, 198.45],
      ],
      [-670.32, 201.2, -656.69, 208.66, 29.009, null, [0.47, 204.78, 204.78], 27.21],
      [-662.746, 204.64, -661.8, 205.504, 29.71, null, null, 28.28],
    ],
  },
  [modern]: {
    sill: 23.55,
    eave: 29.81,
    roofs: [
      [-633.52, 205.81, -621.31, 217.82, 29.972, null, null],
      [-621.95, 205.85, -618.81, 210.49, 29.957, null, null],
      [-633.42, 217.47, -624.72, 220.08, 30.036, null, null],
      [-629.83, 209.22, -626.36, 219.42, 31.196, null, null],
      [-627.78, 214.25, -627.04, 218.89, 31.477, null, null],
      [-626.4, 211.19, -624.03, 213.78, 31.232, null, null],
    ],
  },
  [duplex]: {
    sill: 23.88,
    eave: 29.01,
    roofs: [
      [-627.53, 174.49, -613.02, 184.67, 31.918, null, [0.487, 180.797, 180.797]],
      [-625.77, 183.46, -617.68, 190.84, 30.82, [0.05, -624.04, -623.016], null],
      [-627.89, 188.58, -613.1, 197.72, 31.875, null, [0.572, 194.269, 194.269]],
      [-627.92, 189.21, -617.28, 199.02, 32.1, null, [0.492, 194.892, 194.892]],
    ],
  },
  [bungalow]: {
    sill: 27.84,
    eave: 30.04,
    roofs: [
      [
        -698.39,
        172.99,
        -688.08,
        179.65,
        32.89,
        [1.072, -694.83, -691.265],
        [0.943, 177.459, 177.459],
      ],
      [-697.62, 176.81, -694.22, 179.93, 31.586, [0.934, -695.92, -695.92], null],
    ],
  },
  [cottage]: {
    sill: 26.94,
    eave: 29.08,
    roofs: [
      [
        -685.42,
        179.27,
        -677.72,
        189.74,
        32.071,
        [0.973, -681.353, -681.353],
        [0.973, 184.148, 187.225],
      ],
      [-687.04, 180.4, -683.24, 187.04, 29.23, null, null],
      [-687.13, 180.2, -683.5, 182.65, 30.111, null, [0.931, 181.425, 181.425]],
    ],
  },
  [service]: {
    sill: 25.09,
    eave: 31.12,
    roofs: [
      [-665.43, 174.4, -660.18, 184.06, 31.43, null, null],
      [-668.49, 176.01, -665.09, 182.82, 31.348, null, null],
    ],
  },
}
export const isRioVilla = (id: string) => Object.hasOwn(villas, id)
export function rectangle(l: number, n: number, r: number, s: number): Point[] {
  return [a(l, n), a(l, s), a(r, s), a(r, n)]
}
// Survey feature 620707 is tagged as open decking, yet the 2017 flight
// has two slopes above it. Photo 13 confirms the missing one-storey front.
export const original = rectangle(-669.98, 201.54, -656.94, 208.31)
export const link = rectangle(-672.62, 198.64, -664.78, 201.61)
// Fill the masonry deck behind the east return so spawn tests also
// reject the pocket enclosed by its railing and the angled house wall.
export const porchBase = rectangle(-652.21, 214.998, -646.103, 217.778)
export const upper = rectangle(-655.82, 203.66, -645.28, 215.41)
export const well: Point = [-662.49, 210.7]

export function rioVillaPlates(b: Building): Plates {
  if (!isRioVilla(b.id)) return []
  const { eave, roofs } = villas[b.id]
  const plates: Plates = [[b.p, null, eave]]
  if (b.id === hatzfeld) plates.push([original, null, 27.21], [link, null, 30.91])
  if (b.id === prairie)
    plates.push(
      [porchBase, null, 25.06],
      [upper, 28.18, 30.51],
      [rectangle(-647.05, 204.63, -642.1, 211.04), 28.18, 30.52],
      [rectangle(-652.779, 215.66, -649.041, 216.067), 32.493, 32.604]
    )
  for (const [u, v, U, V, h, x, z, base = eave] of roofs) {
    // At 602 the upper hips project beyond their walls over the lower
    // porch roof. Keep the soffit open below the actual fascia.
    if (base > eave) plates.push([rectangle(u, v, U, V), base - 0.178, base + 0.026])
    const n = Math.max(1, Math.ceil((h - base) / 0.76))
    for (let i = 1; i <= n; i++) {
      const top = base + ((h - base) * i) / n,
        d = h - top + ((h - base) * 0.5) / n
      const l = x ? Math.max(u, x[1] - d / x[0]) : u,
        r = x ? Math.min(U, x[2] + d / x[0]) : U
      const t = z ? Math.max(v, z[1] - d / z[0]) : v,
        bottom = z ? Math.min(V, z[2] + d / z[0]) : V
      plates.push([rectangle(l, t, r, bottom), base, top])
    }
  }
  return plates
}

// All three stepped walks rise northwards from Eleventh. The central
// paths remain clear between pairs of posts along the sloped rails.
export const stoops: Record<string, number[]> = {
  [queen]: [-687.47, 214.8, 3.14, 0.87, 1.84, 25.91, 6],
  [prairie]: [-653.53, 217.49, 2.76, 0.97, 1.71, 24.08, 6],
  [modern]: [-626.55, 218.42, 2.17, 2.61, 0.92, 23.1, 3],
}
const walks = Object.entries(stoops)
export function rioVillaWalk(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  if (v < 214 || v > 223) return h
  for (const [id, [cx, start, w, d, run, toe]] of walks) {
    const t = v - start,
      l = Math.abs(u - cx)
    if (t < -0.22 || t > d + run + 0.24 || l > w / 2 + 0.17) continue
    const top = villas[id].sill
    const profile = top + (toe - top) * Math.min(1, Math.max(0, (t - d) / run))
    return (
      h +
      (profile - h) *
        Math.min(1, (w / 2 + 0.17 - l) / 0.24, (d + run + 0.24 - t) / 0.24, (t + 0.22) / 0.22)
    )
  }
  return h
}
export function rioVillaPosts(b: Building) {
  const posts: { x: number; z: number; r: number }[] = []
  const post = (u: number, v: number, r = 0.05) => {
    const [x, z] = a(u, v)
    posts.push({ x, z, r })
  }
  if (stoops[b.id]) {
    const [cx, v, w, d, run] = stoops[b.id],
      n = Math.ceil((d + run) / 0.24)
    for (const side of [-1, 1])
      for (let i = 0; i <= n; i++) post(cx + side * (w / 2 - 0.052), v + (i * (d + run)) / n)
  }
  // Keep the entry stairs open. The porch returns span beyond each flight.
  function row(left: number, right: number, v: number, r: number) {
    const n = Math.ceil((right - left) / 0.28)
    for (let i = 0; i <= n; i++) post(left + ((right - left) * i) / n, v, r)
  }
  if (b.id === queen) row(-685.9, -681.26, 215.3, 0.112)
  if (b.id === prairie) {
    post(-655.705, 217.88, 0.417)
    post(-647.523, 217.88, 0.417)
    row(-652.148, -645.99, 217.83, 0.233)
    for (let j = 0; j < 9; j++) post(-646.21, 215.492 + j * 0.265, 0.132)
  }
  if (b.id === modern) for (let j = 0; j < 6; j++) post(-625.109, 218.68 + j * 0.272, 0.215)
  if (b.id === hatzfeld) post(...well, 0.84)
  return posts
}
