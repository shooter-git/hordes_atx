import { avenue as a, inAvenue } from './avenuePlan'
import type { Building } from './world'
import type { Plates } from './lavacaDetails'

export const manor = '591686',
  lodge = '528401',
  coach = '485237'
export const isSampsonHouse = (id: string) => id === manor || id === lodge || id === coach
export const first = 26.76,
  second = 30.77
export type Rect = [west: number, north: number, east: number, south: number]
export const ring = ([w, n, e, s]: Rect) => [a(w, n), a(w, s), a(e, s), a(e, n)]
export type Wall = [rect: Rect, base: number | null, top: number]
// HABS TX-3546 sheets 2–8. Align the roof outlines to the City survey,
// then inset the actual limestone walls and leave the galleries open.
export const walls: Record<string, Wall[]> = {
  [manor]: [
    [[-692.31, 307.59, -675.94, 316.7], null, 35.56],
    [[-692.31, 316.7, -686.59, 319.47], null, 35.56],
    [[-675.94, 307.98, -672.68, 311.25], null, 34.41],
    [[-692.22, 304.79, -687.94, 307.59], null, 30.19],
    [[-684.89, 304.22, -681.88, 307.59], null, 34.43],
    [[-681.88, 301.88, -676.07, 307.59], null, 33.32],
    [[-697.45, 307.62, -692.31, 312.64], 29.77, 35.56],
  ],
  [lodge]: [
    [[-671.31, 289.31, -663.09, 294.62], null, 28.54],
    [[-663.09, 289.56, -661.31, 294.33], null, 27.86],
    [[-661.31, 289.58, -660.45, 292.22], null, 27.86],
  ],
  [coach]: [
    [[-661.12, 312.09, -656.45, 322.37], null, 27.56],
    [[-661.02, 308.58, -656.46, 312.09], null, 25.99],
  ],
}
export const piers: Rect[] = [
  [-697.45, 307.62, -696.43, 308.61],
  [-697.45, 311.65, -696.43, 312.64],
  [-693.53, 307.62, -692.31, 308.61],
  [-693.53, 311.65, -692.31, 312.64],
]
// Arch spring and crown are shared by the inner and outer stone rings.
// Each local t axis advances along the front, d into the passage.
export const arches = [
  { u: -697.45, v: 310.13, du: 0, dv: 1, span: 3.04, depth: 1.02, spring: 28.25 },
  { u: -694.98, v: 307.62, du: -1, dv: 0, span: 2.9, depth: 0.99, spring: 28.32 },
  { u: -694.98, v: 312.64, du: 1, dv: 0, span: 2.9, depth: 0.99, spring: 28.32 },
]
export type Arch = (typeof arches)[number]
export const archPoint = (p: Arch, t: number, d: number) =>
  a(p.u + t * p.du + d * p.dv, p.v + t * p.dv - d * p.du)
export type Roof = [eaves: Rect, crest: Rect, base: number, peak: number]
export const roofs: Record<string, Roof[]> = {
  [manor]: [
    [[-697.89, 307.02, -691.63, 313.32], [-697.89, 310.49, -691.63, 310.49], 35.69, 36.14],
    [[-697.39, 311.86, -692.37, 314.14], [-697.39, 311.86, -692.37, 311.86], 35.69, 35.99],
    [[-692.79, 306.96, -675.54, 317.7], [-688.16, 312.52, -680.07, 312.52], 35.73, 36.57],
    [[-692.78, 312.24, -686.98, 319.94], [-689.47, 312.24, -689.47, 316.38], 35.68, 36.43],
    [[-686.98, 315.96, -672.02, 320.51], [-686.98, 315.96, -675.64, 315.96], 34.48, 34.87],
    [[-676.28, 307.72, -672.03, 317.25], [-676.28, 307.72, -676.28, 317.25], 34.46, 34.94],
    [[-692.43, 304.51, -687.76, 307.68], [-692.43, 307.68, -687.76, 307.68], 30.25, 30.61],
    [[-685.41, 303.93, -681.43, 307.77], [-685.41, 307.77, -681.43, 307.77], 34.46, 34.59],
    [[-683.23, 301.43, -675.85, 307.76], [-679.81, 305.73, -678.67, 305.73], 33.49, 33.88],
    [[-676.19, 302.84, -674.4, 307.66], [-676.19, 302.84, -676.19, 307.66], 30.24, 30.56],
  ],
  [lodge]: [
    [[-671.58, 289.03, -662.81, 294.92], [-668.72, 292.37, -665.43, 292.37], 28.69, 29.83],
    [[-670.99, 294.37, -663.19, 296.88], [-670.99, 294.37, -663.19, 294.37], 28.05, 28.38],
    [[-663.38, 289.22, -660.24, 292.56], [-662.37, 291, -661.3, 291], 28.01, 28.39],
    [[-663.41, 291.62, -661.09, 294.51], [-662.53, 292.52, -662.14, 292.52], 28.04, 28.32],
  ],
  [coach]: [
    [[-661.32, 311.89, -656.23, 322.58], [-658.69, 311.89, -658.69, 322.58], 27.62, 29.34],
    [[-661.25, 308.31, -656.24, 312.45], [-659.13, 310.11, -658.51, 310.11], 26.07, 26.49],
  ],
}
export const chimney: Rect = [-682.81, 314.53, -681.89, 315.42]
export const balconies: Rect[] = [
  [-686.59, 316.7, -672.74, 319.94],
  [-675.94, 311.25, -672.74, 316.7],
]
export const decks: Record<string, [Rect, number][]> = {
  [manor]: [
    ...balconies.map((r): [Rect, number] => [r, first]),
    [[-676.07, 302.98, -674.48, 307.46], 26.51],
  ],
  [lodge]: [[[-670.84, 294.62, -663.32, 296.69], 25.75]],
  [coach]: [],
}
// At d=0 the last step meets its deck. Positive d is downhill.
// West-facing entry steps stay clear of the north–south carriage lane.
export const steps = [
  {
    id: manor,
    u: -685.23,
    v: 319.94,
    dx: 0,
    dz: 1,
    width: 1.839,
    run: 1.92,
    n: 6,
    bottom: 25.68,
    top: first,
  },
  {
    id: manor,
    u: -692.31,
    v: 310.13,
    dx: -1,
    dz: 0,
    width: 2.47,
    run: 1.28,
    n: 4,
    bottom: 26.06,
    top: first,
  },
  {
    id: manor,
    u: -674.48,
    v: 304.97,
    dx: 1,
    dz: 0,
    width: 1.124,
    run: 2.144,
    n: 8,
    bottom: 25.23,
    top: 26.51,
  },
  {
    id: lodge,
    u: -667.39,
    v: 296.69,
    dx: 0,
    dz: 1,
    width: 1.839,
    run: 1.15,
    n: 4,
    bottom: 25.148,
    top: 25.75,
  },
]
export type Step = (typeof steps)[number]
export const stepPoint = (s: Step, t: number, d: number) =>
  a(s.u + s.dx * d + s.dz * t, s.v + s.dz * d - s.dx * t)
export const stepLevel = (s: Step, i: number) => s.top - ((s.top - s.bottom) * i) / s.n
// The entrance landing is deep enough to meet the door at player radius.
export const stepDistance = (s: Step, i: number) =>
  s.dx === -1 && i > 0 ? 0.468 + ((s.run - 0.468) * (i - 1)) / (s.n - 1) : (i * s.run) / s.n
export function sampsonHouseWalk(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  if (u < -698 || v < 294 || v > 322 || u > -663) return h
  for (const id of [manor, lodge])
    for (const [[w, n, e, s], y] of decks[id])
      if (u >= w && u <= e && v >= n && v <= s) return Math.max(y, h)
  for (const s of steps) {
    const d = (u - s.u) * s.dx + (v - s.v) * s.dz
    if (d < 0 || d > s.run || Math.abs((u - s.u) * s.dz - (v - s.v) * s.dx) > s.width * 0.5) continue
    for (let i = 0; i < s.n; i++) if (d <= stepDistance(s, i + 1)) return Math.max(h, stepLevel(s, i))
  }
  return h
}
export function sampsonHousePlates(b: Building): Plates {
  if (!isSampsonHouse(b.id)) return []
  const plates: Plates = walls[b.id].map(([r, y, h]) => [ring(r), y, h])
  if (b.id === manor) {
    for (const r of piers) plates.push([ring(r), null, 29.77])
    for (const r of balconies) plates.push([ring(r), second - 0.34, second])
    plates.push([ring(chimney), 35.54, 38.34])
    for (const p of arches) {
      const r = p.span / 2
      for (const sign of [-1, 1])
        for (let j = 0; j < 5; j++) {
          const lo = sign * r * Math.sin((j * Math.PI) / 10),
            hi = sign * r * Math.sin(((j + 1) * Math.PI) / 10)
          const a = Math.min(lo, hi),
            b = Math.max(lo, hi)
          const y = p.spring + r * Math.cos(((j + 0.5) * Math.PI) / 10)
          plates.push([
            [archPoint(p, a, 0), archPoint(p, b, 0), archPoint(p, b, p.depth), archPoint(p, a, p.depth)],
            y,
            29.77,
          ])
        }
    }
  }
  for (const [r, c, y, h] of roofs[b.id]) {
    const count = Math.ceil((h - y) / 0.42)
    plates.push([ring(r), y - 0.23, y])
    for (let j = 0; j < count; j++) {
      const interp = (i: number) => r[i] + ((c[i] - r[i]) * (j + 0.5)) / count
      plates.push([
        ring([interp(0), interp(1), interp(2), interp(3)]),
        y + (j * (h - y)) / count,
        y + ((j + 1) * (h - y)) / count,
      ])
    }
  }
  return plates
}
export const southColumns = [-686.56, -683.76, -681.09, -678.41, -675.74, -672.97]
export const eastColumns = [311.51, 314.42, 317.03]
export const lodgeColumns = [-670.68, -668.43, -666.35, -663.51]
export function sampsonHousePosts(b: Building) {
  const posts: { x: number; z: number; r: number }[] = []
  const add = (u: number, v: number, r: number) => {
    const [x, z] = a(u, v)
    posts.push({ x, z, r })
  }
  function chain(u: number, v: number, U: number, V: number) {
    const n = Math.ceil(Math.hypot(U - u, V - v) / 0.25)
    for (let i = 0; i <= n; i++) add(u + ((U - u) * i) / n, v + ((V - v) * i) / n, 0.05)
  }
  if (b.id === manor) {
    for (const u of southColumns) add(u, 319.72, 0.194)
    for (const v of eastColumns) add(-672.97, v, 0.194)
    chain(-686.59, 319.92, -686.15, 319.92)
    chain(-684.31, 319.92, -672.76, 319.92)
    chain(-672.76, 319.92, -672.76, 311.25)
    chain(-674.49, 302.99, -674.49, 304.41)
    chain(-674.49, 305.53, -674.49, 307.45)
    for (const v of [302.99, 307.45]) chain(-676.07, v, -674.49, v)
  }
  if (b.id === lodge) {
    for (const u of lodgeColumns) add(u, 296.51, 0.089)
    chain(-670.82, 296.67, -668.31, 296.67)
    chain(-666.47, 296.67, -663.34, 296.67)
    for (const u of [-670.82, -663.34]) chain(u, 294.62, u, 296.67)
  }
  for (const s of steps)
    if (s.id === b.id)
      for (const k of [-1, 1]) {
        const t = (k * s.width) / 2
        const u = s.u + s.dz * t,
          v = s.v - s.dx * t
        chain(u, v, u + s.dx * s.run, v + s.dz * s.run)
      }
  return posts
}
