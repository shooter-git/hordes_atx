import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
export const bankers = '726444',
  thompson = '732706',
  ninthGarage = '734968'
export function isLavacaTenth(id: string) {
  return id === bankers || id === thompson || id === ninthGarage
}
type Plate = [Point[], number | null, number]
function cut(p: Point, q: Point, u: number, axis = 0): Point {
  const x = inAvenue(...p)[axis],
    f = (u - x) / (inAvenue(...q)[axis] - x)
  return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1])]
}
function box(u: number, v: number, U: number, V: number, h: number | null, H: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], h, H]
}
export const lobby = 40.36
function arcade(p: Point[]): Plate[] {
  const west = cut(p[5], p[0], -255.91),
    east = cut(p[5], p[0], -214.29)
  const q: Plate[] = [
    [[...p, east, a(-214.32, 364.24), a(-255.94, 363.91), west], null, lobby],
    [p, lobby, 66.52],
    // Ninth-floor terrace uses the angled line of the published roof plan.
    [[a(-214.19, 359.96), a(-234.69, 392.37), a(-205.97, 392.66), a(-205.81, 360.01)], 66.52, 72.32],
    box(-249.73, 376.19, -246.51, 383.83, 66.52, 70.02),
  ]
  for (let i = 0; i < 6; i++) {
    const u = -252.87 + 6.863 * i,
      v = 359.63 + i * 0.054
    q.push(box(u - 0.426, v, u + 0.426, v + 1.22, null, lobby))
  }
  return q
}
function tribune(p: Point[]): Plate[] {
  const f = cut(p[11], p[12], 390.76, 1),
    r = cut(p[3], p[4], 390.59, 1)
  const m = cut(r, f, -186.45)
  return [
    [[p[0], p[1], p[2], p[3], r, f, ...p.slice(12)], null, 68.54],
    [[r, p[4], p[5], m], null, 36.08],
    [[m, ...p.slice(5, 12), f], null, 42.39],
    [
      [
        a(-197.56, 360.29),
        a(-197.94, 378.66),
        a(-181.75, 378.83),
        a(-181.58, 361.84),
        a(-182.97, 360.31),
      ],
      68.54,
      71.79,
    ],
    box(-197.58, 365.41, -190.45, 375.08, 71.79, 78.42),
    box(-196.95, 370.22, -194.23, 373.07, 78.42, 80.14),
    box(-196.48, 383.01, -190.91, 386.53, 68.54, 72.78),
  ]
}
export function lavacaTenthPlates(b: Building): Plate[] {
  const p = b.p
  if (b.id === bankers) return arcade(p)
  if (b.id === thompson) return tribune(p)
  if (b.id === ninthGarage) {
    const w = cut(p[0], p[1], 424.67, 1),
      e = cut(p[3], p[2], 424.91, 1)
    return [
      [[p[0], w, e, p[3]], null, 54.53],
      [[w, p[1], p[2], e], null, 53.02],
      box(-238.39, 437.52, -232.98, 443.45, 53.02, 60.11),
      box(-225.97, 404.79, -222.38, 410.67, 54.53, 58.24),
    ]
  }
  return []
}
// Opposing slopes meet on a common flat landing beside Lavaca.
export function deckY(u: number, north: boolean) {
  const r = Math.max(0, Math.min(26.61, u + 255.18))
  return 53.795 + (north ? 0.058 : -0.056) * r
}
