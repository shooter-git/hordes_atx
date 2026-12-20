import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const yellow = '507697',
  white = '653326',
  brick = '732931',
  craft = '655063',
  blue = '593943',
  shed = '661156',
  cream = '551727',
  garage = '592609'
// Each roof is a rectangle at the eave and a line or small flat at its
// crest. Repeating an extent on both levels produces a vertical gable.
export type Cover = [
  w: number,
  n: number,
  e: number,
  s: number,
  base: number,
  h: number,
  l: number,
  t: number,
  r: number,
  b: number,
]
const hip = (
  w: number,
  n: number,
  e: number,
  s: number,
  base: number,
  h: number,
  u: number,
  v: number,
  U = u,
  V = v
): Cover => [w, n, e, s, base, h, u, v, U, V]
export const rect = (w: number, n: number, e: number, s: number) => [a(w, n), a(w, s), a(e, s), a(e, n)]
export const forms: Record<
  string,
  {
    finish: number
    trim: number
    color: number
    floor: number
    soffit: number
    walls: number
    covers: Cover[]
  }
> = {
  [yellow]: {
    finish: 0xdab55f,
    trim: 0xf2eee0,
    color: 0x675c56,
    floor: 26.23,
    soffit: 32.02,
    walls: 2,
    covers: [
      hip(-805.89, 246.11, -786.51, 256.85, 32.06, 35.47, -800.62, 252.42, -792.19),
      hip(-798.53, 256.21, -796.71, 257.24, 32.07, 32.45, -798.53, 256.21, -796.71),
      hip(-797.23, 251.41, -786.77, 259.93, 32.09, 35.51, -792.23, 251.41, -792.23, 254.66),
      hip(-799.36, 245.08, -793.27, 250.33, 32.28, 33.85, -796.26, 248.44, -796.26, 250.33),
      hip(-797.18, 259.21, -786.41, 262.58, 28.39, 29.65, -793.1, 259.21, -789.12, 260.05),
      hip(-791.99, 260.05, -785.44, 268.55, 28.03, 29.11, -788.82, 260.05, -788.82, 268.55),
    ],
  },
  [white]: {
    finish: 0xdedfd8,
    trim: 0xf3eee4,
    color: 0x554f50,
    floor: 26.21,
    soffit: 28.85,
    walls: 1,
    covers: [
      hip(-806.28, 270.53, -790.93, 278.09, 28.96, 30.87, -806.28, 274.79, -790.93),
      hip(-803.79, 271.83, -792.37, 281.63, 29.08, 31.68, -803.79, 276.91, -792.37),
      hip(-792.66, 270.87, -789.34, 278.04, 29.05, 29.21, -792.66, 270.87, -789.34, 270.87),
    ],
  },
  [brick]: {
    finish: 0xcbab82,
    trim: 0x52574e,
    color: 0x916d57,
    floor: 26.82,
    soffit: 33.01,
    walls: 2,
    covers: [
      hip(-780.97, 247.68, -765.31, 267.69, 33.13, 36.21, -773.93, 256.44, -773.93, 260.17),
      hip(-782.31, 260.83, -777.09, 267.59, 33.13, 34.27, -779.13, 263.54, -777.09, 264.51),
      hip(-775.38, 246.01, -770.67, 248.49, 29.69, 29.95, -775.38, 246.01, -770.67, 248.49),
    ],
  },
  [craft]: {
    finish: 0xad947c,
    trim: 0xe6e3da,
    color: 0x574f4b,
    floor: 27.02,
    soffit: 29.33,
    walls: 1,
    covers: [
      hip(-763.34, 249.01, -750.47, 263.67, 29.45, 32.55, -757.03, 255.64, -757.03, 258.32),
      hip(-762.26, 245.81, -754.63, 255.92, 29.55, 31.52, -758.49, 245.81, -758.49, 255.92),
      hip(-757.63, 258.1, -750.77, 267.48, 29.54, 31.29, -754.15, 258.1, -754.15, 264.72),
    ],
  },
  [blue]: {
    finish: 0x819bad,
    trim: 0xebe9de,
    color: 0x717278,
    floor: 27.11,
    soffit: 33.61,
    walls: 2,
    covers: [
      hip(-740.69, 246.88, -735.32, 253.98, 33.82, 34.97, -738.14, 249.88, -738.14, 253.98),
      hip(-741.29, 251.64, -731.32, 264.56, 33.71, 35.31, -736.18, 251.64, -736.18, 264.56),
      hip(-736.91, 247.72, -726.61, 255.65, 33.59, 35.32, -736.91, 252.51, -726.61),
      hip(-736.72, 256.08, -726.58, 262.06, 33.68, 34.99, -736.72, 260.06, -726.58),
      hip(-741.06, 253.11, -726.71, 259.03, 33.75, 34.24, -736.18, 255.8, -726.71),
      hip(-742.4, 252.97, -738.16, 257.81, 33.2, 34.3, -742.4, 255.55, -738.16),
      hip(-727.08, 248.28, -723.73, 262.06, 29.57, 30.46, -727.08, 248.28, -727.08, 262.06),
      hip(-729.26, 255, -723.53, 258.01, 29.76, 30.55, -729.26, 256.48, -723.53),
      hip(-735.58, 259.13, -729.78, 264.19, 33.82, 35, -732.86, 259.13, -732.86, 261.81),
    ],
  },
  [cream]: {
    finish: 0xd9cfae,
    trim: 0x354949,
    color: 0xaba9a6,
    floor: 26.98,
    soffit: 32.79,
    walls: 2,
    covers: [
      hip(-742.91, 272.44, -737.72, 275.07, 32.81, 33.51, -742.91, 275.07, -737.72),
      hip(-742.91, 273.81, -729.48, 283.13, 32.81, 35.23, -738.04, 278.82, -734.39),
      hip(-746.53, 274.48, -738.09, 282.35, 32.41, 34.32, -743.26, 279.24, -738.09),
      hip(-738.22, 271.34, -729.51, 274.85, 30.06, 30.73, -738.22, 274.85, -729.51),
      hip(-730.38, 273.14, -727.53, 280.42, 29.92, 30.48, -730.38, 273.14, -730.38, 280.42),
      hip(-732.58, 276.41, -729.34, 278.82, 33.93, 34.37, -732.58, 276.41, -729.34, 278.82),
    ],
  },
  [garage]: {
    finish: 0xd0bd9f,
    trim: 0xede8dd,
    color: 0x665f59,
    floor: 26.37,
    soffit: 31.27,
    walls: 2,
    covers: [
      hip(-764.59, 279.13, -754.8, 286.39, 31.32, 33.04, -764.59, 283.53, -754.8),
      hip(-760.83, 278.07, -757.89, 280.73, 31.11, 31.49, -760.83, 280.73, -757.89),
    ],
  },
  [shed]: {
    finish: 0xb6aa97,
    trim: 0x756e65,
    color: 0xbdb9b1,
    floor: 26.49,
    soffit: 28.53,
    walls: 1,
    covers: [hip(-747.54, 263.53, -744.11, 266.46, 28.62, 29.02, -747.54, 264.96, -744.11)],
  },
}
export const isWestTenthNorth = (id: string) => Object.hasOwn(forms, id)
// A single local frame for the porch, approach steps, and their guards.
// At d=0 the public face meets the landing. Positive d is streetward.
export type Entry = {
  u: number
  v: number
  dx: number
  dz: number
  back: number
  width: number
  run: number
  toe: number
  n: number
}
export const entries: Record<string, Entry> = {
  [yellow]: {
    u: -805.55,
    v: 251.56,
    dx: -1,
    dz: 0,
    back: 2.68,
    width: 1.94,
    run: 1.67,
    toe: 25.23,
    n: 6,
  },
  [white]: { u: -806.03, v: 274.16, dx: -1, dz: 0, back: 2.69, width: 1.53, run: 1.21, toe: 25.54, n: 4 },
  [brick]: { u: -772.99, v: 246.27, dx: 0, dz: -1, back: 1.97, width: 2.44, run: 1.48, toe: 25.98, n: 5 },
  [craft]: { u: -757.39, v: 246.14, dx: 0, dz: -1, back: 3.22, width: 1.83, run: 1.26, toe: 26.35, n: 4 },
  [blue]: { u: -724.03, v: 256.18, dx: 1, dz: 0, back: 3.05, width: 2.12, run: 1.06, toe: 26.5, n: 4 },
  [cream]: { u: -728.78, v: 280.67, dx: 1, dz: 0, back: 1.12, width: 1.06, run: 1.06, toe: 26.3, n: 4 },
}
export const decks: Record<string, [number, number]> = {
  [yellow]: [-5.18, 4.53],
  [white]: [-3.57, 3.58],
  [brick]: [-2.17, 2.17],
  [craft]: [-2.51, 4.51],
  [blue]: [-5.61, 7.58],
  [cream]: [-0.55, 0.54],
}
export function entryPoint(s: Entry, t: number, d: number) {
  return a(s.u + s.dx * d + s.dz * t, s.v + s.dz * d - s.dx * t)
}
export function mass(b: Building) {
  const p = b.p.slice()
  const set = (i: number, u: number, v: number) => (p[i] = a(u, v))
  switch (b.id) {
    case yellow:
      set(8, -803.15, 246.36)
      set(9, -803.15, 256.1)
      return [
        { p: [a(-786.9, 259.31), ...p.slice(3, 14)], high: 32.02 },
        { p: [p[0], p[1], p[2], a(-786.9, 259.31), ...p.slice(13)], high: 28.16 },
      ]
    case white:
      set(2, -803.45, 270.59)
      set(3, -803.45, 277.74)
      break
    case craft:
      return [{ p: [p[2], ...p.slice(3, 10)], high: 29.33 }]
    case blue:
      set(11, -726.93, 261.8)
      set(12, -726.94, 247.91)
      p.splice(13, 2)
      break
    case cream: {
      const q = a(-737.96, 273.94),
        z = a(-729.96, 273.9)
      return [
        { p: [...p.slice(1, 10), z, q], high: 32.79 },
        { p: [p[9], p[10], p[11], p[12]], high: 29.88 },
        { p: [p[0], q, z, p[13], p[14], p[15]], high: 30.03 },
      ]
    }
  }
  return [{ p, high: forms[b.id].soffit }]
}
export const chimneys: Record<string, number[][]> = {
  [yellow]: [[-798.22, 253.01, 0.65, 0.57, 36.04]],
  [blue]: [
    [-735.11, 252.68, 0.71, 0.72, 36.81],
    [-735.25, 262.85, 0.71, 0.77, 36.38],
  ],
  [cream]: [[-737.8, 273.86, 0.63, 0.76, 35.59]],
  [craft]: [[-754.05, 263.3, 0.96, 0.84, 33.07]],
}
export function westTenthNorthPlates(b: Building): Plates {
  if (!isWestTenthNorth(b.id)) return []
  const parts: Plates = mass(b).map(({ p, high }) => [p, null, high])
  if (b.id === yellow) parts.push([rect(-805.61, 246.38, -803.13, 256.09), 29.017, 29.201])
  if (b.id === cream) parts.push([rect(-732.52, 276.56, -729.77, 278.68), 32.79, 33.96])
  for (const [w, n, e, s, base, h, l, t, r, z] of forms[b.id].covers) {
    const steps = Math.ceil((h - base) / 0.57)
    parts.push([rect(w, n, e, s), base - 0.27, base])
    for (let i = 0; i < steps; i++) {
      const k = (i + 0.5) / steps,
        d = (h - base) / steps
      parts.push([
        rect(w + k * (l - w), n + k * (t - n), e + k * (r - e), s + k * (z - s)),
        base + i * d,
        base + (i + 1) * d,
      ])
    }
  }
  for (const [u, v, w, d, h] of chimneys[b.id] ?? [])
    parts.push([rect(u - w / 2, v - d / 2, u + w / 2, v + d / 2), forms[b.id].soffit, h])
  return parts
}
const paths = Object.entries(entries)
export function westTenthNorthWalk(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  for (const [id, s] of paths) {
    const d = (u - s.u) * s.dx + (v - s.v) * s.dz,
      t = (u - s.u) * s.dz - (v - s.v) * s.dx
    if (d < -s.back || d > s.run) continue
    const [l, r] = decks[id]
    if (d <= 0 && t >= l && t <= r) return Math.max(h, forms[id].floor)
    if (Math.abs(t) > s.width * 0.5) continue
    const k = Math.max(0, Math.floor((d * s.n) / s.run))
    return Math.max(h, forms[id].floor - ((forms[id].floor - s.toe) * k) / s.n)
  }
  return h
}
export function westTenthNorthPosts(b: Building) {
  const s = entries[b.id],
    list: { x: number; z: number; r: number }[] = []
  if (!s) return list
  const [l, r] = decks[b.id]
  const chain = (t: number, d: number, T: number, D: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(T - t, D - d) / 0.27))
    for (let i = 0; i <= n; i++) {
      const [x, z] = entryPoint(s, t + ((T - t) * i) / n, d + ((D - d) * i) / n)
      list.push({ x, z, r: 0.053 })
    }
  }
  for (const end of [l, r]) {
    const side = Math.sign(end) * (s.width / 2 + 0.004)
    chain(end, -s.back, end, 0)
    chain(end, 0, side, 0)
    chain(side, 0, side, s.run)
  }
  return list
}
