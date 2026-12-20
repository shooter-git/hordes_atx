import { avenue, inAvenue } from './avenuePlan'
import type { Building } from './world'
import type { Plates } from './lavacaDetails'
import type { Rect, Roof, XY } from './ninthSouthPlan'

export const casa = '654890',
  brick = '549899',
  bungalow = '507407',
  half = '613590',
  office = '697018',
  annex = '549823',
  garage = '622909',
  shed = '548389',
  studio = '675644',
  court = '653305'
type Plan = {
  origin: XY
  skew: number
  floor: number
  trim: number
  finish: number
  tin: number
  wing: [Rect, number][]
  roofs: Roof[]
  stacks: [Rect, number, number][]
  porches: Rect[]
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
// City survey in a separate bearing for each building. y is absolute.
// The two fragments of the former lane are private drives at different elevations.
export const plans: Record<string, Plan> = {
  [casa]: {
    origin: [-729.8, 538.35],
    skew: 0.016,
    floor: 21.63,
    finish: 0xe3bc75,
    trim: 0x9fa970,
    tin: 0xa75639,
    wing: [
      [[-745.04, 531.48, -730.29, 542.15], 27.78],
      [[-730.29, 531.48, -728.49, 536.94], 27.78],
      [[-740.48, 542.15, -734.28, 543.53], 24.81],
    ],
    roofs: [
      roof(-745.56, 530.94, -729.8, 542.65, 27.74, 30.64, -742.29, 537.64, -735.38, 537.64),
      roof(-735.71, 530.91, -727.87, 537.4, 27.66, 29.37, -732.03, 534.49, -731.32),
      roof(-740.89, 536.51, -733.92, 542.68, 27.71, 29.48, -737.74, 539.79, -736.91),
      roof(-740.32, 530.94, -735.24, 538.12, 27.71, 30.51, -737.7, 534.21, -737.7, 536.99),
    ],
    stacks: [
      [[-740.89, 542.12, -733.92, 543.98], 24.73, 24.97],
      [[-733.12, 531.85, -732.36, 532.78], 27.64, 31.5],
      [[-740.47, 529.29, -735.13, 531.51], 24.04, 24.31],
    ],
    porches: [
      [-730.29, 537.27, -728.94, 539.56],
      [-740.31, 529.29, -735.31, 531.48],
    ],
  },
  [brick]: {
    origin: [-726.94, 518.24],
    skew: 0.033,
    floor: 22.1,
    finish: 0x92584a,
    trim: 0xd3c8ad,
    tin: 0x535c64,
    wing: [
      [[-748.43, 511.95, -730.91, 522.42], 24.96],
      [[-730.91, 511.62, -728.69, 515.87], 24.96],
      [[-748.43, 522.42, -738.58, 524.36], 24.94],
      [[-744.6, 509.54, -740.09, 511.95], 24.72],
    ],
    roofs: [
      roof(-748.84, 511.16, -728.25, 522.8, 24.91, 28.28, -746.37, 517.96, -733.37),
      roof(-748.8, 516.43, -738.19, 524.76, 24.87, 27.69, -744.35, 519.18, -742.71),
      roof(-734.18, 515.65, -726.89, 522.8, 24.93, 26.93, -734.18, 519.24, -726.89),
    ],
    stacks: [
      [[-744.93, 509.26, -739.76, 511.96], 24.51, 24.84],
      [[-739.77, 508.37, -733.65, 511.97], 24.37, 24.57],
      [[-732.63, 511.69, -732.04, 512.36], 24.7, 28.89],
    ],
    porches: [
      [-730.91, 515.98, -727.21, 522.46],
      [-749.74, 518.89, -748.43, 521.41],
    ],
  },
  [bungalow]: {
    origin: [-806.23, 528.49],
    skew: 0.0049,
    floor: 16.37,
    finish: 0xb5b399,
    trim: 0xf8f3df,
    tin: 0x606262,
    wing: [
      [[-803.81, 523.03, -792.39, 531.26], 19.65],
      [[-805.91, 523.03, -803.81, 527.33], 19.65],
    ],
    roofs: [
      roof(-806.26, 522.66, -792.01, 531.62, 19.61, 22.2, -806.26, 527.69, -792.01),
      roof(-806.23, 522.75, -802.27, 527.61, 19.57, 21.3, -806.23, 525.16, -802.27),
    ],
    stacks: [],
    porches: [
      [-806.03, 527.33, -803.81, 531.37],
      [-792.39, 523.58, -789.19, 525.62],
    ],
  },
  [half]: {
    origin: [-806.25, 518.41],
    skew: 0.004,
    floor: 16.49,
    finish: 0xe9e6d9,
    trim: 0xfffef5,
    tin: 0x827f77,
    wing: [
      [[-803.78, 512.27, -791.97, 520.6], 19.78],
      [[-805.88, 512.27, -803.78, 516.96], 19.78],
    ],
    roofs: [
      roof(-806.26, 511.91, -791.65, 520.99, 19.71, 22.41, -802.19, 517.39, -794.49),
      roof(-806.26, 515.52, -802.23, 520.96, 19.73, 21.21, -806.26, 518.26, -802.23),
    ],
    stacks: [],
    porches: [[-806.11, 516.96, -803.78, 520.68]],
  },
  [office]: {
    origin: [-803.63, 541.26],
    skew: 0.011,
    floor: 15.79,
    finish: 0xd9bd9e,
    trim: 0xf2dcc0,
    tin: 0xaaa79d,
    wing: [
      [[-803.38, 533.9, -779.58, 538.74], 21.38],
      [[-783.34, 530.36, -777.71, 533.9], 18.24],
    ],
    roofs: [roof(-783.73, 529.95, -777.31, 534.11, 18.18, 18.98, -783.73, 532.04, -777.31)],
    stacks: [[[-803.63, 533.64, -779.37, 541.26], 18.36, 21.69]],
    porches: [],
  },
  [annex]: {
    origin: [-774, 547.3],
    skew: -0.014,
    floor: 18.99,
    finish: 0xe1c097,
    trim: 0x61927d,
    tin: 0x9d9c92,
    wing: [[[-777.93, 536.21, -768.37, 543.33], 21.68]],
    roofs: [
      roof(-778.21, 535.86, -768.1, 543.94, 21.69, 23.79, -778.21, 540.86, -768.1),
      roof(-774.71, 543.46, -768.1, 547.3, 21.63, 22.14, -774.71, 543.46, -768.1, 543.46),
    ],
    stacks: [[[-774.71, 543.33, -768.1, 547.3], 18.79, 21.65]],
    porches: [[-779.18, 537.4, -777.93, 538.86]],
  },
  [garage]: {
    origin: [-782, 520],
    skew: -0.045,
    floor: 16.11,
    finish: 0x8c9087,
    trim: 0xd2d6c9,
    tin: 0x535553,
    wing: [[[-783.57, 516.89, -780.18, 522.96], 18.49]],
    roofs: [roof(-783.75, 516.65, -779.93, 523.19, 18.45, 19.32, -781.85, 516.65, -781.85, 523.19)],
    stacks: [],
    porches: [],
  },
  [shed]: {
    origin: [-770, 531],
    skew: -0.056,
    floor: 16.66,
    finish: 0xa8a396,
    trim: 0xe0ddcb,
    tin: 0x83776c,
    wing: [[[-771.52, 530.02, -768.78, 533.28], 18.88]],
    roofs: [roof(-771.65, 529.82, -768.52, 533.44, 18.85, 19.36, -770.14, 529.82, -770.14, 533.44)],
    stacks: [],
    porches: [],
  },
  [studio]: {
    origin: [-757.5, 518],
    skew: 0.017,
    floor: 21.7,
    finish: 0xb8a899,
    trim: 0xe7e1d2,
    tin: 0x62615f,
    wing: [
      [[-760.39, 508.84, -754.58, 516.32], 24.84],
      [[-760.39, 516.32, -754.58, 519.96], 23.94],
    ],
    roofs: [roof(-760.81, 508.47, -754.19, 516.84, 24.81, 26.42, -757.53, 512.17, -757.53, 513.44)],
    stacks: [[[-760.78, 516.3, -754.17, 520.24], 23.86, 24.11]],
    porches: [],
  },
  [court]: {
    origin: [-751.25, 530.24],
    skew: -0.026,
    floor: 20.84,
    finish: 0xd8ba81,
    trim: 0x988d74,
    tin: 0xafa999,
    wing: [[[-754.22, 528.51, -748.36, 532.02], 23.81]],
    roofs: [],
    stacks: [[[-754.44, 528.31, -748.19, 532.22], 23.68, 23.86]],
    porches: [],
  },
}
export const isWestEighthSouth = (id: string) => Object.hasOwn(plans, id)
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
  { id: casa, u: -728.94, v: 538.37, side: 2, w: 1.87, d: 1.47, n: 5, y: 20.71 },
  { id: casa, u: -737.68, v: 529.29, side: 3, w: 1.41, d: 0.89, n: 3, y: 21.11 },
  { id: brick, u: -727.21, v: 518.21, side: 2, w: 2.11, d: 1.95, n: 6, y: 21.04 },
  { id: brick, u: -749.74, v: 520.05, side: 0, w: 1.32, d: 1.36, n: 4, y: 21.44 },
  { id: bungalow, u: -806.03, v: 528.49, side: 0, w: 1.38, d: 1.61, n: 6, y: 15.35 },
  { id: bungalow, u: -789.19, v: 524.51, side: 2, w: 1.25, d: 1.44, n: 5, y: 15.51 },
  { id: half, u: -806.11, v: 518.41, side: 0, w: 1.67, d: 1.48, n: 5, y: 15.56 },
  { id: annex, u: -778.56, v: 538.86, side: 1, w: 1.18, d: 4.42, n: 17, y: 15.81 },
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
  [casa]: [
    [-723.49, 533.5, -723.36, 536.77],
    [-723.49, 539.84, -723.36, 551.87],
    [-741.3, 551.74, -723.49, 551.87],
  ],
  [brick]: [
    [-725.97, 514.98, -725.42, 516.85],
    [-726.45, 519.79, -725.91, 522.95],
  ],
}
export const pillars: Record<string, XY[]> = {
  [brick]: [
    [-727.55, 516.34],
    [-727.55, 522.07],
  ],
  [casa]: [
    [-740.13, 529.48],
    [-735.54, 529.48],
  ],
  [bungalow]: [
    [-805.84, 527.55],
    [-805.84, 531.14],
  ],
  [half]: [
    [-805.92, 517.16],
    [-805.92, 520.46],
  ],
  [office]: [-803.37, -799.45, -795.59, -791.63, -787.74, -783.73, -779.69].map((u) => [u, 541.01]),
  [annex]: [
    [-774.47, 547.04],
    [-768.38, 547.04],
  ],
}
export function westEighthSouthWalk(x: number, z: number, h: number) {
  const [U, V] = inAvenue(x, z)
  if (U < -809 || U > -724 || V < 515 || V > 544) return h
  const id = U < -786 ? (V < 522 ? half : bungalow) : U < -758 ? annex : V < 525 ? brick : casa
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
// Shared by the curved portico and narrow roof contacts across its arch.
export const porticoY = (t: number) =>
  24.31 + (0.371 * (1 + Math.cos(Math.PI * Math.min(1, Math.abs(t / 0.841))))) / 2
export const chimney = (id: string, k: number) => (id === brick && k === 2) || (id === casa && k === 1)
export const coping = ([w, n, e, s]: Rect): Rect => [w - 0.04, n - 0.04, e + 0.04, s + 0.04]
export const drip = (id: string, [w, n, e, s]: Rect): Rect | undefined =>
  id === casa || id === studio ? [w - 0.021, n - 0.021, e + 0.021, s + 0.021] : undefined
export function westEighthSouthPlates(b: Building): Plates {
  const id = b.id
  if (!isWestEighthSouth(id)) return []
  const { wing, stacks, roofs } = plans[id]
  const out: Plates = wing.map(([r, h]) => [ring(id, r), null, h])
  for (const [k, [r, y, h]] of stacks.entries()) {
    out.push([ring(id, r), y, h])
    if (chimney(id, k)) out.push([ring(id, coping(r)), h - 0.124, h])
  }
  if (id === casa) {
    // Projecting cap above the perforated screen on the main entry.
    out.push([ring(id, [-729.8835, 537.2855, -729.5885, 539.4545]), 24.662, 25.357])
    for (let i = 0; i < 8; i++) {
      const v = 537.189 + (2.362 * i) / 8,
        V = v + 2.362 / 8,
        top = porticoY((v + V) / 2 - 538.37)
      out.push([ring(id, [-730.29, v, -728.644, V]), top - 0.179, top])
    }
  }
  for (const [r, c, y, Y] of roofs) {
    const n = Math.ceil((Y - y) / 0.38)
    // The sloping timber rake projects 196 mm beyond a gable wall.
    // Carry only vertical gable ends out to its lip. A hip or shed edge
    // keeps its original surveyed extent.
    const lip = (i: number) =>
      c[i] === r[i] && c[(i + 1) % 4] === c[(i + 3) % 4] ? (i < 2 ? -0.196 : 0.196) : 0
    out.push([
      ring(id, drip(id, r) ?? [r[0] + lip(0), r[1] + lip(1), r[2] + lip(2), r[3] + lip(3)]),
      y - 0.19,
      y,
    ])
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
export function westEighthSouthPosts(b: Building) {
  const id = b.id,
    out: { x: number; z: number; r: number }[] = []
  if (!isWestEighthSouth(id)) return out
  function put(u: number, v: number, r: number) {
    const [x, z] = groundPoint(id, u, v)
    out.push({ x, z, r })
  }
  function line([u, v]: XY, [U, V]: XY, r = 0.051) {
    const count = Math.max(1, Math.ceil(Math.hypot(U - u, V - v) / 0.288))
    for (let j = 0; j <= count; j++) put(u + ((U - u) * j) / count, v + ((V - v) * j) / count, r)
  }
  for (const p of pillars[id] ?? []) put(...p, id === brick ? 0.235 : 0.105)
  for (const [w, n, e, s] of walls[id] ?? []) {
    if (e - w > s - n) line([w, (n + s) / 2], [e, (n + s) / 2], (s - n) / 2)
    else line([(w + e) / 2, n], [(w + e) / 2, s], (e - w) / 2)
  }
  for (const r of plans[id].porches) for (const [a, b] of edges(id, r)) line(a, b)
  for (const s of stages)
    if (s.id === id) for (const t of [-s.w / 2, s.w / 2]) line(stageLocal(s, t, 0), stageLocal(s, t, s.d))
  if (id === brick) for (const u of [-739.544, -733.876]) put(u, 508.516, 0.04)
  if (id === annex) {
    // Both the upper landing and low ground need contacts across
    // this three-metre change of level.
    for (const d of [-0.012, 0.012]) {
      line([-779.18 + d, 537.4], [-779.18 + d, 539.81])
      line([-779.18, 537.4 + d], [-777.93, 537.4 + d])
      line([-777.93 + d, 537.4], [-777.93 + d, 539.81])
    }
  }
  return out
}
