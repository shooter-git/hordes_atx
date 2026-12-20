import { avenue, inAvenue } from './avenuePlan'
import type { Building } from './world'
import type { Plates } from './lavacaDetails'
import type { Rect, Roof, XY } from './ninthSouthPlan'

export const prairie = '486149',
  macken = '567170',
  craft = '611644',
  mcneal = '623281'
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

// Absolute heights, in the separate bearing of each surveyed eave.
// The lower roofs on both ends of 706 follow the drop off toward West.
export const plans: Record<string, Plan> = {
  [prairie]: {
    origin: [-730.82, 644.87],
    skew: 0.025,
    floor: 18.43,
    trim: 0xe8e9e4,
    finish: 0xe3e1d8,
    tin: 0x624b41,
    wing: [
      [[-748.49, 641.47, -734.09, 651.31], 24.15],
      [[-734.09, 648.12, -731.49, 651.31], 24.15],
      [[-745.14, 651.31, -734.89, 654.31], 24.15],
      [[-746.07, 651.31, -745.14, 653.1], 24.15],
    ],
    roofs: [
      roof(-748.97, 640.97, -730.78, 651.82, 24.11, 26.78, -744.49, 646.24, -735.99),
      roof(-745.63, 646.26, -734.48, 654.82, 24.06, 26.77, -739.66, 646.26, -739.66, 650.15),
      roof(-742.68, 640.97, -737.05, 646.24, 24.06, 26.08, -739.84, 642.41, -739.84, 645.09),
    ],
    stacks: [
      [[-734.09, 641.47, -731.49, 648.12], 21.04, 24.15],
      [[-746.37, 651.31, -745.14, 653.41], 23.99, 24.19],
    ],
    porches: [
      [-734.09, 641.47, -731.49, 648.12],
      [-734.89, 651.31, -732.95, 654.1],
    ],
  },
  [macken]: {
    origin: [-733.04, 625.62],
    skew: 0.021,
    floor: 18.95,
    trim: 0xf6efe0,
    finish: 0xa9a092,
    tin: 0x9b4241,
    wing: [
      [[-743.66, 617.86, -736.49, 631.67], 26.8],
      [[-736.49, 617.86, -733.86, 623.44], 26.8],
      [[-749.94, 617.86, -743.66, 622.18], 26.13],
      [[-750.02, 622.18, -743.66, 626.08], 26.81],
      [[-748.38, 626.08, -743.66, 629.81], 26.72],
      [[-733.86, 619.11, -732.99, 622.25], 22.84],
    ],
    roofs: [
      roof(-744.08, 617.44, -736.03, 632.05, 26.72, 29.07, -743.36, 618.16, -736.75, 631.33),
      roof(-744.08, 617.44, -733.04, 623.88, 26.712, 29.07, -743.36, 618.16, -733.76, 623.16),
      roof(-750.39, 621.71, -740.73, 626.49, 26.705, 29.08, -749.66, 622.44, -741.46, 625.76),
      roof(-750.34, 617.44, -743.66, 622.42, 26.12, 26.48, -749.85, 618.04, -744.41, 621.61),
      roof(-743.36, 618.16, -736.75, 631.33, 29.053, 29.51, -740.11, 621.39, -740.11, 628.12),
      roof(-743.36, 618.16, -733.76, 623.16, 29.065, 29.39, -740.28, 620.61, -735.78),
      roof(-749.66, 622.44, -741.46, 625.76, 29.078, 29.27, -748.06, 624.1, -742.97),
      roof(-734.63, 619.1, -732.99, 622.26, 26.71, 29.42, -734.63, 620.68, -732.99),
    ],
    stacks: [
      [[-736.49, 623.44, -733.16, 631.98], 22.51, 22.84],
      [[-748.77, 625.77, -743.35, 630.18], 26.57, 26.78],
      [[-733.86, 619.04, -732.89, 622.32], 22.71, 22.96],
      [[-733.86, 619.48, -732.87, 621.88], 25.99, 26.21],
      [[-741.98, 616.91, -739.22, 617.86], 22.78, 22.99],
      [[-741.98, 616.91, -739.22, 617.86], 26.02, 26.24],
      [[-751.01, 622.85, -750.02, 625.41], 21.61, 21.87],
      // Ledge east of the red shingles over the gallery.
      [[-736.49, 623.44, -735.098, 631.97], 26.48, 26.731],
      [[-733.86, 619.001, -732.793, 622.359], 26.512, 26.739],
    ],
    porches: [
      [-736.49, 623.44, -733.44, 631.75],
      [-751.29, 622.67, -750.02, 625.59],
    ],
  },
  [craft]: {
    origin: [-733.03, 606.85],
    skew: -0.045,
    floor: 19.15,
    trim: 0xfcf3df,
    finish: 0xe5ddd1,
    tin: 0x777672,
    wing: [[[-746.79, 602.78, -733.42, 613.66], 22.33]],
    roofs: [
      roof(-747.14, 602.36, -732.96, 613.97, 22.24, 25.53, -747.14, 608.02, -737.79),
      roof(-741.91, 602.36, -732.96, 613.97, 22.49, 25.83, -737.09, 602.36, -737.09, 613.97),
    ],
    stacks: [[[-737.47, 603.61, -736.92, 604.23], 24.67, 26.44]],
    porches: [[-733.42, 605.29, -732.39, 608.41]],
  },
  [mcneal]: {
    origin: [-733.28, 594.04],
    skew: -0.002,
    floor: 19.37,
    trim: 0xf2eee0,
    finish: 0xd4d0bf,
    tin: 0x8e8d85,
    wing: [
      [[-750.59, 587.81, -736.48, 600.97], 23.37],
      [[-754.16, 587.81, -750.59, 591.81], 22.52],
      [[-753.54, 591.81, -750.59, 599.67], 22.07],
      [[-760.14, 591.93, -753.54, 598.61], 19.74],
    ],
    roofs: [
      roof(-750.91, 587.54, -733.22, 601.19, 23.36, 23.65, -748.09, 594.22, -735.49),
      roof(-754.51, 587.54, -750.52, 591.93, 22.44, 22.94, -754.51, 591.93, -750.52),
      roof(-753.79, 591.64, -750.52, 600, 22.01, 22.21, -750.52, 591.64, -750.52, 600),
      roof(-760.39, 591.64, -753.5, 598.83, 19.73, 20.31, -760.39, 595.19, -753.5),
    ],
    stacks: [],
    porches: [[-736.48, 587.92, -733.56, 600.86]],
  },
}
export const isWestSeventhHillSouth = (id: string) => Object.hasOwn(plans, id)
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
  { id: prairie, u: -731.49, v: 644.85, side: 2, w: 2.14, d: 0.93, n: 3, y: 17.92 },
  { id: prairie, u: -732.95, v: 652.44, side: 2, w: 1.31, d: 0.93, n: 3, y: 17.94 },
  { id: macken, u: -733.44, v: 625.66, side: 2, w: 1.84, d: 1.14, n: 4, y: 18.24 },
  { id: macken, u: -751.29, v: 624.13, side: 0, w: 2.11, d: 2.04, n: 7, y: 17.72 },
  { id: craft, u: -732.39, v: 606.85, side: 2, w: 2.31, d: 1.2, n: 4, y: 18.48 },
  { id: mcneal, u: -733.56, v: 594.03, side: 2, w: 1.77, d: 1.25, n: 4, y: 18.66 },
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

export const pillars: Record<string, XY[]> = {
  [prairie]: [641.69, 646.02].map((v) => [-731.73, v]),
  [macken]: [623.76, 626.98, 629.21, 631.57].map((v) => [-733.64, v]),
  [mcneal]: [588.12, 590.44, 592.87, 595.17, 597.78, 600.64].map((v) => [-733.87, v]),
}
export const walls: Record<string, Rect[]> = {
  [prairie]: [[-729.49, 646.57, -729.415, 651.21]],
  [mcneal]: [
    [-733.61, 588.21, -732.96, 592.82],
    [-733.61, 595.24, -732.96, 600.57],
  ],
  [craft]: [[-732.91, 608.9, -732.41, 613.12]],
}
// South faceted bay, two full stories and its own continuation of the mansard.
export const dormers = [626.077, 629.298]
export const bay: XY[] = [
  [-743.66, 631.67],
  [-741.64, 633.49],
  [-739.47, 633.49],
  [-737.54, 631.67],
]
export const baySection = (t: number): XY[] =>
  bay.map(([u, v]) => [u + (-740.57 - u) * t * 0.21, v - (v - 630.01) * t * 0.207])
export function westSeventhHillSouthWalk(x: number, z: number, h: number) {
  const [U, V] = inAvenue(x, z)

  if (U < -754 || U > -730 || V < 586 || V > 655) return h
  const id = V < 602 ? mcneal : V < 616 ? craft : V < 637 ? macken : prairie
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
export function westSeventhHillSouthPlates(b: Building): Plates {
  const id = b.id
  if (!isWestSeventhHillSouth(id)) return []
  const { wing, stacks, roofs } = plans[id]
  const out: Plates = wing.map(([r, h]) => [ring(id, r), null, h])

  for (const [r, y, h] of stacks) out.push([ring(id, r), y, h])
  if (id === macken) {
    // Two bands carry each pitched dormer cap out to its projecting rake.
    for (const [w, h] of [
      [0.617, 28.284],
      [0.305, 28.499],
    ]) {
      for (const v of dormers) out.push([ring(id, [-736.811, v - w, -735.9235, v + w]), 26.72, h])
      out.push([ring(id, [-740.555 - w, 632.709, -740.555 + w, 633.5965]), 26.72, h])
    }
    const polygon = (t: number) => baySection(t).map((q) => groundPoint(id, ...q))
    out.push([polygon(0), null, 26.72])
    for (let i = 0; i < 8; i++)
      out.push([polygon((i + 0.5) / 8), 26.72 + (i * 2.35) / 8, 26.72 + ((i + 1) * 2.35) / 8])
  }
  for (const [r, c, y, Y] of roofs) {
    const n = Math.ceil((Y - y) / 0.33)
    // The sloping timber rake projects 196 mm beyond a gable wall.
    // Carry only vertical gable ends out to its lip. A hip or shed edge
    // keeps its original surveyed extent.
    const lip = (i: number) =>
      c[i] === r[i] && c[(i + 1) % 4] === c[(i + 3) % 4] ? (i < 2 ? -0.196 : 0.196) : 0
    // A shed has one pitch and a vertical return at its high end.
    // The 155 mm rake in ninthDetails straddles that end plane. Include
    // its outer half only over the projecting trim, not across the roof.
    for (let i = 0; i < 4; i++)
      if (lip(i)) {
        for (const j of [(i + 1) % 4, (i + 3) % 4]) {
          if (c[j] !== r[j]) continue
          const end: Rect = [...c]
          end[i] = r[i] + lip(i)
          end[(i + 2) % 4] = r[i] + (i < 2 ? 0.002 : -0.002)
          end[j] += j < 2 ? -0.0775 : 0.0775
          out.push([ring(id, end), y - 0.0395, Y + 0.0395])
        }
      }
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
export function westSeventhHillSouthPosts(b: Building) {
  const id = b.id,
    out: { x: number; z: number; r: number }[] = []
  if (!isWestSeventhHillSouth(id)) return out
  function put(u: number, v: number, r: number) {
    const [x, z] = groundPoint(id, u, v)
    out.push({ x, z, r })
  }
  function line([u, v]: XY, [U, V]: XY, r = 0.051) {
    const count = Math.max(1, Math.ceil(Math.hypot(U - u, V - v) / 0.288))
    for (let j = 0; j <= count; j++) put(u + ((U - u) * j) / count, v + ((V - v) * j) / count, r)
  }
  for (const p of pillars[id] ?? []) put(...p, id === prairie ? 0.23 : 0.117)
  for (const [w, n, e, s] of walls[id] ?? []) {
    if (e - w > s - n) line([w, (n + s) / 2], [e, (n + s) / 2], (s - n) / 2)
    else line([(w + e) / 2, n], [(w + e) / 2, s], (e - w) / 2)
  }
  for (const r of plans[id].porches) for (const [a, b] of edges(id, r)) line(a, b)
  for (const s of stages)
    if (s.id === id) for (const t of [-s.w / 2, s.w / 2]) line(stageLocal(s, t, 0), stageLocal(s, t, s.d))

  return out
}
