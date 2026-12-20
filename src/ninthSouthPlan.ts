import { avenue, inAvenue } from './avenuePlan'
import type { Building } from './world'
import type { Plates } from './lavacaDetails'

export const moore = '548475',
  boardman = '570153',
  bungalow = '653380',
  flat = '653657',
  duplex = '714028'
export type Rect = [west: number, north: number, east: number, south: number]
export type XY = [u: number, v: number]
export type Roof = [eaves: Rect, crest: Rect, sill: number, ridge: number]
type Wing = [rect: Rect, eave: number]
type Stack = [rect: Rect, base: number, cap: number]
type GroundPlan = {
  origin: XY
  skew: number
  floor: number
  finish: number
  trim: number
  tin: number
  wing: Wing[]
  porches: Rect[]
  roofs: Roof[]
  stacks: Stack[]
}
const hip = (
  w: number,
  n: number,
  e: number,
  s: number,
  y: number,
  h: number,
  x: number,
  z: number,
  X = x,
  Z = z
): Roof => [[w, n, e, s], [x, z, X, Z], y, h]

// Coordinates in each house's own frame. Preserve the separate survey
// bearings, especially the rotation of the small garage on the alley.
export const plans: Record<string, GroundPlan> = {
  [moore]: {
    origin: [-685.5, 435],
    skew: -0.0117,
    floor: 22.47,
    finish: 0xd6d5ce,
    trim: 0xfffdf0,
    tin: 0x8d918f,
    wing: [
      [[-692.32, 427.89, -676.29, 436.66], 29.26],
      [[-687.09, 422.84, -676.29, 427.89], 29.21],
      [[-683.65, 420.09, -676.29, 422.84], 29.18],
      [[-680.11, 419.08, -676.29, 420.09], 29.16],
    ],
    porches: [
      [-695.37, 436.66, -676.21, 439.68],
      [-695.37, 427.71, -692.32, 436.66],
    ],
    roofs: [
      hip(-695.67, 427.38, -692.04, 436.84, 29.1, 29.35, -692.04, 427.38, -692.04, 436.84),
      hip(-695.67, 436.47, -675.84, 440.03, 29.09, 29.31, -692.27, 436.47, -675.84, 436.47),
      hip(-692.82, 427.37, -681.39, 436.99, 29.27, 31.83, -688.65, 432.26, -682.12),
      hip(-693.66, 427.4, -687.45, 432.31, 29.31, 30.48, -693.66, 429.84, -687.45),
      hip(-687.52, 422.44, -675.84, 436.74, 29.32, 31.55, -684.35, 426.36, -679.89, 432.01),
      hip(-684.07, 419.65, -675.84, 428.54, 29.31, 31.58, -679.89, 424.05, -679.89, 428.54),
      hip(-680.46, 418.73, -675.84, 423.25, 29.28, 30.62, -678.84, 420.33, -678.84, 423.25),
    ],
    stacks: [[[-687.94, 433.22, -686.97, 434.11], 29.24, 33.16]],
  },
  [boardman]: {
    origin: [-643.5, 431],
    skew: -0.01844,
    floor: 23.18,
    finish: 0xe2e0d6,
    trim: 0xfbf9ee,
    tin: 0xb2b4b0,
    wing: [
      [[-650.02, 428.19, -636.82, 434.46], 29.98],
      [[-647.52, 417.74, -642.8, 428.19], 25.79],
      [[-650.02, 424.51, -647.52, 428.19], 25.79],
      [[-641.87, 425.55, -636.82, 428.19], 25.79],
      [[-650.02, 434.46, -646.35, 435.51], 29.98],
    ],
    porches: [
      [-646.35, 434.46, -637.31, 436.68],
      [-642.8, 418.13, -641.87, 428.19],
    ],
    roofs: [
      hip(-650.45, 427.862, -636.39, 434.92, 30.06, 31.56, -648.08, 431.16, -639.31, 431.39),
      hip(-650.45, 431.17, -645.85, 436.34, 30.02, 31.56, -648.06, 431.17, -648.06, 433.68),
      hip(-646.67, 434.13, -637.05, 437.02, 29.26, 29.61, -646.67, 434.13, -637.05, 434.13),
      hip(-649.68, 435.11, -646.14, 437.02, 26.18, 26.56, -649.68, 435.11, -646.14, 435.11),
      hip(-647.98, 417.31, -641.97, 428.43, 25.86, 27.28, -645.23, 417.31, -645.23, 427.89),
      hip(-650.45, 424.16, -645.63, 428.39, 25.82, 25.99, -645.63, 424.16, -645.63, 428.39),
      hip(-643.25, 425.08, -636.39, 428.42, 25.8, 25.95, -643.25, 428.42, -636.39, 428.42),
    ],
    stacks: [
      [[-640.48, 430.47, -639.68, 431.11], 29.93, 33.05],
      [[-648.87, 430.49, -648.14, 431.14], 29.95, 32.98],
      [[-650.46, 433.15, -649.83, 434.07], 22.04, 32.59],
    ],
  },
  [bungalow]: {
    origin: [-624, 427],
    skew: -0.0615,
    floor: 21.93,
    finish: 0xbfc2b2,
    trim: 0xf4f0e0,
    tin: 0x666866,
    wing: [
      [[-629.87, 420.63, -618.95, 432.93], 24.49],
      [[-628.14, 417.66, -620.09, 420.63], 24.29],
      [[-632.53, 420.18, -629.87, 424.07], 24.49],
    ],
    porches: [[-629.84, 432.93, -618.98, 436.16]],
    roofs: [
      // The main ridge crosses the house. A flatter apron runs out
      // above the porch and meets the smaller projecting front gable.
      hip(-630.33, 421.57, -618.45, 434.16, 24.65, 28.02, -630.33, 427.83, -618.45),
      hip(-628.49, 417.25, -619.7, 424.41, 24.29, 26.68, -624.84, 422.37, -624.46, 424.41),
      hip(-632.9, 419.78, -623.74, 424.48, 24.46, 25.84, -632.9, 423.17, -623.74),
      hip(-626.98, 429.68, -618.58, 436.57, 24.69, 26.82, -622.53, 429.68, -622.53, 436.57),
      hip(-630.31, 420.1, -618.42, 422.56, 24.41, 24.95, -630.31, 422.56, -618.42, 422.56),
      hip(-630.28, 432.74, -618.66, 436.57, 24.65, 25.18, -630.28, 432.74, -618.66, 432.74),
    ],
    stacks: [],
  },
  [flat]: {
    origin: [-615.5, 403.1],
    skew: -0.0863,
    floor: 23.01,
    finish: 0xe0e0d9,
    trim: 0xf9f7ee,
    tin: 0x8c908b,
    wing: [[[-617.87, 400.97, -613.39, 405.08], 25.74]],
    porches: [[-613.39, 404.06, -612.19, 405.29]],
    roofs: [hip(-618.04, 400.72, -613.1, 405.31, 25.81, 27.09, -617.12, 403.82, -616.04)],
    stacks: [],
  },
  [duplex]: {
    origin: [-662, 429],
    skew: -0.0405,
    floor: 22.37,
    finish: 0x918e83,
    trim: 0xf2ece0,
    tin: 0x52504f,
    wing: [
      [[-667.51, 419.64, -655.93, 434.99], 24.82],
      [[-663.94, 419.64, -659.87, 425.99], 27.51],
    ],
    porches: [
      [-666.34, 434.99, -662.74, 437.33],
      [-661.31, 434.99, -657.27, 437.6],
    ],
    roofs: [
      hip(-667.91, 419.23, -655.51, 435.3, 24.91, 27.52, -661.97, 419.23, -661.97, 432.79),
      hip(-664.08, 419.3, -659.71, 426.59, 27.55, 28.02, -661.94, 419.3, -661.94, 426.59),
      hip(-667.91, 429.62, -655.51, 435.69, 24.96, 27.61, -667.91, 432.59, -655.51),
      hip(-666.63, 432.29, -662.47, 437.61, 24.94, 26.55, -664.55, 432.29, -664.55, 437.61),
      hip(-661.56, 432.29, -657.01, 437.89, 24.94, 26.63, -659.28, 432.29, -659.28, 437.89),
    ],
    stacks: [[[-663.11, 425.49, -662.43, 426.19], 27.31, 30.47]],
  },
}
export const isNinthSouth = (id: string) => Object.hasOwn(plans, id)
export function align(id: string, u: number, v: number, inverse = false): XY {
  const {
      origin: [x, z],
      skew,
    } = plans[id],
    c = Math.cos(skew),
    s = Math.sin(skew) * (inverse ? -1 : 1)
  return [x + c * (u - x) - s * (v - z), z + s * (u - x) + c * (v - z)]
}
export const groundPoint = (id: string, u: number, v: number) => avenue(...align(id, u, v))
export const corners = ([w, n, e, s]: Rect): XY[] => [
  [w, n],
  [w, s],
  [e, s],
  [e, n],
]
export const ring = (id: string, r: Rect) => corners(r).map((p) => groundPoint(id, ...p))
export const bay: XY[] = [
  [-649.78, 435.51],
  [-649.78, 435.96],
  [-648.95, 436.79],
  [-647.47, 436.79],
  [-646.64, 435.96],
  [-646.64, 435.51],
]
export const stages = [
  { id: moore, u: -683.46, v: 439.68, w: 2.55, d: 1.63, n: 5, y: 21.5 },
  { id: boardman, u: -645.31, v: 436.68, w: 1.46, d: 1.56, n: 5, y: 22.32 },
  { id: bungalow, u: -625.05, v: 436.16, w: 2.41, d: 1.77, n: 6, y: 20.837 },
  { id: flat, u: -612.79, v: 404.06, w: 1.2, d: 3.45, n: 16, y: 20.035 },
  { id: duplex, u: -665.23, v: 437.33, w: 1.28, d: 1.44, n: 5, y: 21.535 },
  { id: duplex, u: -659.87, v: 437.6, w: 1.28, d: 1.26, n: 4, y: 21.63 },
]
export type Stage = (typeof stages)[number]
export const stagePoint = (s: Stage, t: number, d: number) =>
  groundPoint(s.id, s.u + t, s.v + (s.id === flat ? -d : d))
export const stageY = (s: Stage, i: number) => plans[s.id].floor - ((plans[s.id].floor - s.y) * i) / s.n
export const posts: Record<string, XY[]> = {
  [moore]: [
    ...[-695.02, -691.63, -688.24, -685.06, -681.86, -678.91, -676.52].map((u): XY => [u, 439.38]),
    ...[428.13, 431.88, 435.63].map((v): XY => [-695.02, v]),
  ],
  [boardman]: [
    [-646.21, 436.51],
    [-643.42, 436.51],
    [-640.47, 436.51],
    [-637.54, 436.51],
    [-642.04, 418.26],
    [-642.04, 421.39],
    [-642.04, 425.35],
  ],
  [bungalow]: [
    [-629.57, 435.78],
    [-626.55, 435.78],
    [-623.56, 435.78],
    [-619.36, 435.78],
  ],
  [flat]: [],
  [duplex]: [
    [-666.14, 437.12],
    [-662.93, 437.12],
    [-661.08, 437.4],
    [-657.5, 437.4],
  ],
}
// Low retaining stonework at the west corner and clipped shrubs either side of the Boardman walk.
export const borders: Record<string, Rect[]> = {
  [moore]: [
    [-695.95, 441.06, -684.8, 441.31],
    [-682.1, 441.06, -676.09, 441.31],
    [-695.95, 427.7, -695.7, 441.06],
  ],
  [boardman]: [
    [-650.11, 440.55, -646.41, 441.36],
    [-644.76, 440.55, -636.89, 441.36],
  ],
}
export function ninthSouthWalk(x: number, z: number, h: number) {
  const [U, V] = inAvenue(x, z)
  if (U < -697 || U > -611 || V < 400 || V > 442) return h
  const id = U < -672 ? moore : U < -653 ? duplex : U < -635 ? boardman : V < 410 ? flat : bungalow
  const [u, v] = align(id, U, V, true)
  for (const [w, n, e, s] of plans[id].porches)
    if (u >= w && u <= e && v >= n && v <= s) return Math.max(h, plans[id].floor)
  for (const q of stages) {
    if (q.id !== id || Math.abs(u - q.u) > q.w / 2) continue
    const d = (v - q.v) * (id === flat ? -1 : 1)
    if (d >= 0 && d <= q.d) return Math.max(h, stageY(q, Math.min(q.n - 1, Math.floor((d * q.n) / q.d))))
  }
  return h
}
export function ninthSouthPlates(b: Building): Plates {
  const id = b.id
  if (!isNinthSouth(id)) return []
  const { wing, stacks, roofs, porches } = plans[id]
  const out: Plates = wing.map(([r, y]) => [ring(id, r), null, y])
  for (const [r, y, h] of stacks) out.push([ring(id, r), y, h])
  if (id === boardman) out.push([bay.map((x) => groundPoint(id, ...x)), null, 26.16])
  if (id === moore || id === boardman) {
    const h = id === moore ? 25.77 : 26.25
    for (const r of porches.slice(0, id === moore ? 2 : 1)) out.push([ring(id, r), h - 0.25, h])
  }
  for (const [r, c, y, Y] of roofs) {
    const n = Math.ceil((Y - y) / 0.38)
    out.push([ring(id, r), y - 0.19, y])
    for (let j = 0; j < n; j++) {
      const value = (i: number) => r[i] + ((c[i] - r[i]) * (j + 0.5)) / n
      out.push([
        ring(id, [value(0), value(1), value(2), value(3)]),
        y + ((Y - y) * j) / n,
        y + ((Y - y) * (j + 1)) / n,
      ])
    }
  }
  return out
}
export function ninthSouthPosts(b: Building) {
  const id = b.id,
    arr: { x: number; z: number; r: number }[] = []
  if (!isNinthSouth(id)) return arr
  const put = (u: number, v: number, r = 0.054) => {
    const [x, z] = groundPoint(id, u, v)
    arr.push({ x, z, r })
  }
  const line = (u: number, v: number, U: number, V: number, r = 0.054) => {
    const count = Math.ceil(Math.hypot(U - u, V - v) / Math.max(0.28, r))
    for (let i = 0; i <= count; i++) put(u + ((U - u) * i) / count, v + ((V - v) * i) / count, r)
  }
  for (const [u, v] of posts[id]) put(u, v, id === moore || id === bungalow ? 0.187 : 0.105)
  for (const [w, n, e, s] of borders[id] ?? []) {
    if (e - w > s - n) line(w, (n + s) / 2, e, (n + s) / 2, Math.min(0.3, (s - n) / 2))
    else line((e + w) / 2, n, (e + w) / 2, s, (e - w) / 2)
  }
  for (const [w, n, e, s] of plans[id].porches) {
    const steps = stages.find((k) => k.id === id && k.u > w && k.u < e && k.v === s)
    if (steps) {
      line(w, s, steps.u - steps.w / 2, s)
      line(steps.u + steps.w / 2, s, e, s)
    } else if (id === flat) {
      // The landing sits nearly 3 m above the alley. Each guard needs
      // contacts on both sides of the support boundary because movement
      // ignores posts at another floor, more than 2.5 m away vertically.
      line(w, s + 0.012, e, s + 0.012)
      line(w + 0.02, s - 0.018, e - 0.018, s - 0.018)
      line(e - 0.018, n - 0.94, e - 0.018, s - 0.018)
    }
    if (id !== flat) line(w, n, w, s)
    if (id !== moore || s === 439.68) line(e + 0.013, n, e + 0.013, s)
    if ((id === moore && n < 429) || (id === boardman && n < 420)) line(w, n, e, n)
  }
  for (const q of stages)
    if (q.id === id) {
      for (const sign of [-1, 1]) {
        const u = q.u + (q.w / 2 + 0.01) * sign
        line(u, q.v, u, q.v + (id === flat ? -q.d : q.d))
      }
    }
  return arr
}
