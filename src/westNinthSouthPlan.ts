import { avenue, inAvenue } from './avenuePlan'
import type { Building } from './world'
import type { Plates } from './lavacaDetails'
import type { Rect, Roof, XY } from './ninthSouthPlan'

export const tudor = '512961',
  garden = '533823',
  green = '677493',
  craftsman = '502986',
  miller = '512859',
  store = '663096'
type Plan = {
  origin: XY
  skew: number
  floor: number
  finish: number
  trim: number
  tin: number
  wing: [Rect, number][]
  roofs: Roof[]
  porches: Rect[]
  stacks: [Rect, number, number][]
}
const roof = (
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
// Independent bearings of the six City outlines. y is absolute in game space.
// The old West Avenue roof is excluded where an additional storey was built.
export const plans: Record<string, Plan> = {
  [tudor]: {
    origin: [-807.42, 408],
    skew: -0.019,
    floor: 22.42,
    finish: 0xe6e1d4,
    trim: 0xfffcf4,
    tin: 0x514f50,
    wing: [
      [[-803.5, 400.3, -793.16, 413.63], 25.46],
      [[-806.95, 400.82, -803.5, 406.01], 25.4],
      [[-793.16, 398.79, -786.1, 405.72], 25.03],
      [[-793.16, 405.72, -791.11, 411.24], 25.12],
    ],
    porches: [[-807.48, 406.45, -803.5, 413.92]],
    roofs: [
      roof(-803.86, 399.96, -792.82, 414.01, 25.41, 28.97, -799.85, 402.1, -799.85, 410.73),
      roof(-807.32, 400.44, -797.45, 406.43, 25.35, 28.66, -807.32, 404.14, -797.45),
      roof(-797.76, 402.04, -792.92, 414.01, 25.38, 30.06, -794.92, 407.52, -794.92, 414.01),
      roof(-794.94, 398.43, -785.75, 406.06, 24.97, 26.38, -792.73, 404.56, -785.75),
      roof(-793.35, 405.89, -790.73, 411.62, 25.07, 26.18, -793.35, 405.89, -793.35, 411.62),
    ],
    stacks: [],
  },
  [garden]: {
    origin: [-804.11, 423.85],
    skew: 0.003,
    floor: 20.97,
    finish: 0x886a51,
    trim: 0xf9f7ee,
    tin: 0x939598,
    wing: [
      [[-801.96, 416, -790.46, 428.4], 26.28],
      [[-803.74, 416, -801.96, 421.3], 26.28],
      [[-790.46, 415.42, -787.53, 428.4], 26.28],
      [[-801.96, 428.4, -794.5, 431.4], 24.2],
      [[-794.5, 428.4, -790.44, 435.17], 24.01],
    ],
    porches: [[-803.99, 421.3, -801.96, 431.4]],
    roofs: [
      roof(-804.12, 415.6, -794.6, 421.68, 26.27, 29.49, -804.12, 418.6, -794.6),
      roof(-802.38, 415.6, -790.1, 428.78, 26.27, 29.57, -796.01, 415.6, -796.01, 428.78),
      roof(-792.36, 415.04, -787.13, 428.77, 26.23, 28.69, -789.75, 415.04, -789.75, 428.77),
      roof(-804.15, 421.36, -801.22, 431.82, 23.98, 26.56, -801.22, 421.36, -801.22, 431.82),
      roof(-804.15, 425.03, -799.25, 428.56, 26.24, 28.31, -804.15, 426.83, -799.25),
      roof(-802.25, 428.38, -790.1, 431.81, 24.15, 26.33, -802.25, 428.38, -790.1, 428.38),
    ],
    stacks: [],
  },
  [green]: {
    origin: [-778.09, 434.3],
    skew: -0.04,
    floor: 23.65,
    finish: 0xe1ded2,
    trim: 0xfffbef,
    tin: 0x446e69,
    wing: [[[-783.36, 417.72, -771.42, 431.54], 27.31]],
    porches: [
      [-783.5, 431.54, -771.26, 434.14],
      [-779.81, 416.74, -777.98, 417.72],
    ],
    roofs: [
      roof(-783.77, 417.3, -771.03, 434.31, 27.24, 31.08, -777.33, 425.22, -777.33, 429.26),
      roof(-779.02, 428.28, -775.73, 431.77, 29.13, 30.73, -777.37, 428.28, -777.37, 431.77),
      roof(-775.04, 420.33, -770.39, 426.43, 27.28, 29.56, -775.04, 423.51, -770.39),
    ],
    stacks: [[[-779.71, 425.75, -779.09, 426.34], 27.57, 31.36]],
  },
  [craftsman]: {
    origin: [-726.42, 407.03],
    skew: -0.019,
    floor: 24.68,
    finish: 0x858c7a,
    trim: 0xddd9c4,
    tin: 0x515456,
    wing: [
      [[-746.82, 400.61, -729.22, 410.69], 27.96],
      [[-746.82, 410.69, -735.24, 415.13], 27.96],
    ],
    porches: [[-729.22, 400.47, -726.79, 410.78]],
    roofs: [
      roof(-747.29, 400.16, -726.43, 411.1, 27.89, 30.4, -741.12, 407.19, -730.97, 407.19),
      roof(-747.29, 400.2, -734.78, 415.6, 27.89, 30.66, -741.1, 407.46, -741.1, 410.29),
      roof(-735.34, 410.78, -734.02, 412.86, 27.87, 28.1, -735.34, 410.78, -735.34, 412.86),
    ],
    stacks: [[[-736.55, 405.27, -735.71, 406.55], 28.12, 31.66]],
  },
  [miller]: {
    origin: [-724.16, 428.38],
    skew: 0.02,
    floor: 23.93,
    finish: 0xe9e9e1,
    trim: 0xfffdf6,
    tin: 0xc69e82,
    wing: [
      [[-736.05, 423.13, -726.57, 434.3], 27.33],
      [[-726.57, 423.23, -724.22, 427.41], 27.33],
      [[-739.68, 423.56, -736.05, 430.23], 26.78],
    ],
    porches: [
      [-726.57, 427.51, -724.34, 434.46],
      [-736.18, 434.3, -728.88, 436.33],
    ],
    roofs: [
      roof(-736.58, 422.83, -726.19, 434.76, 27.28, 31.98, -731.07, 428.86, -731.07, 431.05),
      roof(-736.52, 422.72, -730.29, 427.81, 27.3, 30.62, -732.79, 422.72, -732.79, 427.81),
      roof(-731.64, 422.92, -723.83, 427.61, 27.34, 29.99, -731.64, 425.86, -723.83),
      roof(-736.41, 430.32, -728.62, 436.52, 27.29, 31.2, -731.91, 430.32, -731.91, 436.52),
      roof(-726.67, 427.52, -724.17, 434.7, 26.92, 27.62, -726.67, 427.52, -726.67, 434.7),
      roof(-740.11, 423.22, -736.02, 430.67, 26.61, 27.24, -736.02, 423.22, -736.02, 430.67),
    ],
    stacks: [[[-733.3, 431.13, -732.62, 431.86], 27.64, 32.4]],
  },
  [store]: {
    origin: [-743, 422],
    skew: -0.018,
    floor: 23.92,
    finish: 0xd3cfc3,
    trim: 0xf8f6ef,
    tin: 0xa69984,
    wing: [[[-745.1, 420.12, -741.14, 424.68], 26.71]],
    porches: [],
    roofs: [roof(-745.3, 419.91, -740.93, 424.9, 26.68, 27.61, -743.1, 419.91, -743.1, 424.9)],
    stacks: [],
  },
}
export const isWestNinthSouth = (id: string) => Object.hasOwn(plans, id)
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
// Face order W, S, E, N. t increases from left to right as seen from the street.
export const stages = [
  { id: tudor, u: -807.48, v: 407.97, side: 0, w: 1.42, n: 14, d: 3.46, y: 20.038 },
  { id: garden, u: -803.99, v: 423.85, side: 0, w: 1.48, n: 6, d: 1.71, y: 19.766 },
  { id: green, u: -778.17, v: 434.14, side: 1, w: 2.2, n: 6, d: 2, y: 22.56 },
  { id: green, u: -778.86, v: 416.74, side: 3, w: 1.42, n: 7, d: 1.83, y: 22.437 },
  { id: craftsman, u: -726.79, v: 407.05, side: 2, w: 2.62, n: 6, d: 2.35, y: 23.568 },
  { id: miller, u: -724.34, v: 428.49, side: 2, w: 1.64, n: 5, d: 1.75, y: 22.955 },
]
export type Stage = (typeof stages)[number]
const du = [0, 1, 0, -1],
  dv = [1, 0, -1, 0]
export const stageLocal = (s: Stage, t: number, d: number): XY => [
  s.u + t * du[s.side] - d * dv[s.side],
  s.v + t * dv[s.side] + d * du[s.side],
]
export const stagePoint = (s: Stage, t: number, d: number) => groundPoint(s.id, ...stageLocal(s, t, d))
export const stageY = (s: Stage, i: number) => plans[s.id].floor - ((plans[s.id].floor - s.y) * i) / s.n
export const walls: Record<string, Rect[]> = {
  [miller]: [
    [-739.8, 440.07, -722.35, 440.31],
    [-722.58, 429.65, -722.35, 440.07],
    [-722.58, 420.37, -722.35, 427.28],
    [-739.8, 420.37, -725.77, 420.61],
  ],
  [tudor]: [
    [-809.36, 399.14, -809.03, 406.96],
    [-809.36, 409.02, -809.03, 413.88],
  ],
  [garden]: [
    [-810.31, 425.02, -810.1, 437.36],
    [-810.1, 437.15, -795.62, 437.36],
  ],
  [craftsman]: [[-724.22, 408.58, -723.96, 415.02]],
}
export const pillars: Record<string, XY[]> = {
  [miller]: [
    ...[427.61, 429.46, 431.96, 434.27].map((v): XY => [-724.52, v]),
    ...[-735.96, -732.55, -729.12].map((u): XY => [u, 436.14]),
  ],
  [green]: [-783.24, -780.71, -779.41, -776.91, -774.45, -771.55].map((u) => [u, 433.93]),
  [garden]: [421.45, 422.83, 424.9, 427.99, 431.22].map((v) => [-803.81, v]),
  [craftsman]: [400.82, 403.15, 405.33, 408.82, 410.43].map((v) => [-727.08, v]),
}
export const bay: XY[] = [
  [-771.42, 421.37],
  [-771.42, 425.72],
  [-770.84, 424.39],
  [-770.84, 422.71],
]
export const terrace: Rect = [-794.85, 431.77, -790.12, 435.53]
export const guard: Rect[] = [
  [-794.85, 431.77, -794.72, 435.53],
  [-790.25, 431.77, -790.12, 435.53],
  [-794.72, 435.4, -790.25, 435.53],
]
export function westNinthSouthWalk(x: number, z: number, h: number) {
  const [U, V] = inAvenue(x, z)
  if (U < -812 || U > -722 || V < 399 || V > 437) return h
  const id = U < -787 ? (V < 415 ? tudor : garden) : U < -760 ? green : V < 416 ? craftsman : miller
  const [u, v] = align(id, U, V, true)
  for (const [w, n, e, s] of plans[id].porches)
    if (u >= w && u <= e && v >= n && v <= s) return Math.max(h, plans[id].floor)
  for (const q of stages)
    if (q.id === id) {
      const i = q.side,
        t = (u - q.u) * du[i] + (v - q.v) * dv[i],
        d = (v - q.v) * du[i] - (u - q.u) * dv[i]
      if (Math.abs(t) <= q.w / 2 && d >= 0 && d <= q.d)
        return Math.max(h, stageY(q, Math.min(q.n - 1, Math.floor((d * q.n) / q.d))))
    }
  return h
}
export const copingDepth = 0.142
export function chimneyCap([w, n, e, s]: Rect): Rect {
  return [w - 0.054, n - 0.054, e + 0.054, s + 0.054]
}
export function westNinthSouthPlates(b: Building): Plates {
  const id = b.id
  if (!isWestNinthSouth(id)) return []
  const { wing, stacks, roofs } = plans[id]
  const out: Plates = wing.map(([r, h]) => [ring(id, r), null, h])
  for (const [r, y, h] of stacks) {
    out.push([ring(id, r), y, h - copingDepth])
    out.push([ring(id, chimneyCap(r)), h - copingDepth, h])
  }
  if (id === green) out.push([bay.map((p) => groundPoint(id, ...p)), null, 27.32])
  if (id === garden) {
    out.push([ring(id, terrace), 23.83, 24.12])
    for (const r of guard) out.push([ring(id, r), 24.12, 25.22])
  }
  for (const [r, c, y, Y] of roofs) {
    const n = Math.ceil((Y - y) / 0.38)
    // The sloping timber rake projects 196 mm beyond a gable wall.
    // Carry only vertical gable ends out to its lip. A hip or shed edge
    // keeps its original surveyed extent.
    const lip = (i: number) =>
      c[i] === r[i] && c[(i + 1) % 4] === c[(i + 3) % 4] ? (i < 2 ? -0.196 : 0.196) : 0
    out.push([ring(id, [r[0] + lip(0), r[1] + lip(1), r[2] + lip(2), r[3] + lip(3)]), y - 0.19, y])
    for (let j = 0; j < n; j++) {
      const value = (i: number) => r[i] + lip(i) + ((c[i] - r[i]) * (j + 0.5)) / n
      out.push([
        ring(id, [value(0), value(1), value(2), value(3)]),
        y + ((Y - y) * j) / n,
        y + ((Y - y) * (j + 1)) / n,
      ])
    }
  }
  return out
}
export function edges(id: string, r: Rect) {
  const c = corners(r),
    out: [XY, XY, number][] = []
  for (let i = 0; i < 4; i++) {
    const a = c[i],
      b = c[(i + 1) % 4]
    const stage = stages.find((s) => s.id === id && s.side === i && (i % 2 ? s.v === a[1] : s.u === a[0]))
    if (stage) {
      out.push([a, stageLocal(stage, -stage.w / 2, 0), i], [stageLocal(stage, stage.w / 2, 0), b, i])
    } else out.push([a, b, i])
  }
  return out
}
export function westNinthSouthPosts(b: Building) {
  const id = b.id,
    out: { x: number; z: number; r: number }[] = []
  if (!isWestNinthSouth(id)) return out
  function put(u: number, v: number, r: number) {
    const [x, z] = groundPoint(id, u, v)
    out.push({ x, z, r })
  }
  function line([u, v]: XY, [U, V]: XY, r = 0.051) {
    const count = Math.max(1, Math.ceil(Math.hypot(U - u, V - v) / 0.288))
    for (let j = 0; j <= count; j++) put(u + ((U - u) * j) / count, v + ((V - v) * j) / count, r)
  }
  for (const p of pillars[id] ?? []) put(...p, id === craftsman ? 0.244 : 0.11)
  for (const [w, n, e, s] of walls[id] ?? []) {
    if (e - w > s - n) line([w, (n + s) / 2], [e, (n + s) / 2], (s - n) / 2)
    else line([(w + e) / 2, n], [(w + e) / 2, s], (e - w) / 2)
  }
  for (const r of plans[id].porches) for (const [a, b] of edges(id, r)) line(a, b)
  for (const s of stages)
    if (s.id === id) for (const t of [-s.w / 2, s.w / 2]) line(stageLocal(s, t, 0), stageLocal(s, t, s.d))
  return out
}
