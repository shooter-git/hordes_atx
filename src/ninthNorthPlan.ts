import { avenue as a } from './avenuePlan'
import type { Plates } from './lavacaDetails'
import type { Building, Point } from './world'

export const celia = '484770',
  pediment = '655319',
  hood = '592634',
  twins = '485552',
  timber = '675400',
  bay = '623370'
const eaves: Record<string, number> = {
  [celia]: 36.59,
  [pediment]: 28.38,
  [hood]: 27.39,
  [twins]: 25.94,
  [timber]: 25.16,
  [bay]: 30.11,
}
export const isNinthNorth = (id: string) => Object.hasOwn(eaves, id)
export const eave = (id: string) => eaves[id]
export function rectangle(x: number, z: number, X: number, Z: number): Point[] {
  return [a(x, z), a(x, Z), a(X, Z), a(X, z)]
}
// Roof heights in lake metres, fitted to the intersections of the long
// east-west and north-south ridges. Use only the low gallery over the bay.
export function ninthTop(id: string, u: number, v: number) {
  if (id === hood)
    return Math.max(
      27.39,
      30.16 - 0.962 * Math.abs(v - 363.77),
      30.14 - 0.53 * Math.abs(u + 691.12),
      29.59 - 0.905 * Math.abs(v - 371.06)
    )
  if (id === twins)
    return Math.max(
      25.94,
      28.64 - 0.906 * Math.abs(u + 670.62),
      28.53 - 0.844 * Math.abs(u + 674.64),
      28.56 - 0.994 * Math.abs(v - 363.84)
    )
  if (id === timber) return Math.max(25.16, 26.97 - 0.456 * Math.abs(v - 379.12))
  if (id === pediment)
    return (
      29.6 -
      0.18 * Math.min(Math.abs(u + 654.1), 6.65) -
      0.195 * Math.max(0, v - 373.72 - Math.abs(u + 654.1))
    )
  if (id === bay) {
    const main = 33.1 - 0.956 * Math.min(Math.abs(v - 379.9), Math.abs(u + 688.94))
    return Math.max(30.11, Math.min(main, Math.max(31.23 - 0.19 * (u + 683.8), 31.49 - 0.91 * (u + 684))))
  }
  return eaves[id]
}
export const gallery: Point[] = [
  [-694.05, 382.7],
  [-694.32, 390.94],
  [-687.06, 391.02],
  [-687.04, 389.78],
  [-691.03, 389.78],
  [-691.03, 382.7],
]
export const rear: Point[] = [
  [-676.6, 384.1],
  [-676.52, 376.64],
  [-679.54, 376.6],
  [-679.6, 383.44],
  [-682.55, 383.41],
  [-682.57, 384.68],
  [-683.33, 384.67],
  [-683.33, 385.16],
  [-677.71, 385.34],
]
export const galleryH = 24.54,
  rearH = 23.21
export const chimney = (id: string) =>
  id === hood ? [-695.26, 363.19, 30.66] : [-678.74, 361.164, 28.61]
export const equipment = [
  [-633, 361, 7, 1],
  [-638, 372.7, 4, 0],
  [-638, 380.3, 3, 0],
  [-619, 378, 5, 0],
]
export function ninthNorthPlates(b: Building): Plates {
  if (b.id === bay) {
    const p = b.p.slice()
    p.splice(4, 2, a(-694.05, 382.7), a(-691.03, 382.7), a(-691.03, 389.78), a(-687.04, 389.78))
    return [
      [p, null, eaves[bay]],
      [gallery.map((q) => a(...q)), 27.33, 27.66],
    ]
  }
  if (b.id === hood || b.id === twins) {
    const [x, v, y] = chimney(b.id)
    return [
      [b.p, null, eaves[b.id]],
      [rectangle(x - 0.4195, v - 0.535, x + 0.4195, v + 0.535), eaves[b.id] - 0.001, y + 0.2785],
    ]
  }
  if (b.id === celia) {
    const roofs: Plates = [
      [b.p, null, eaves[celia]],
      [rectangle(-633.18, 368.09, -623.72, 382.88), 36.58, 38.03],
      [rectangle(-623.8, 371.1, -620.98, 374.23), 36.58, 37.36],
    ]
    for (const [u, v, n, horizontal] of equipment)
      for (let j = 0; j < n; j++) {
        const x = u + horizontal * j * 1.55,
          z = v + (1 - horizontal) * j * 1.55
        roofs.push([rectangle(x - 0.56, z - 0.585, x + 0.56, z + 0.585), 36.58, 37.71])
      }
    return roofs
  }
  return [[b.p, null, eaves[b.id]]]
}
// Each flight includes the landing nearest its doorway. The width and
// run follow the public walk where available, otherwise they are estimates.
export const flights = [
  { id: celia, u: -622.07, v: 355.68, dx: 0, dz: -1, w: 1.91, n: 6, run: 1.36, top: 22.54, base: 21.31 },
  {
    id: pediment,
    u: -654.16,
    v: 361.24,
    dx: 0,
    dz: -1,
    w: 3.48,
    n: 3,
    run: 1.06,
    top: 22.66,
    base: 22.14,
  },
  { id: hood, u: -691.46, v: 359.61, dx: 0, dz: -1, w: 1.85, n: 3, run: 1.11, top: 24.76, base: 24.28 },
  { id: twins, u: -676.3, v: 360.28, dx: 0, dz: -1, w: 1.84, n: 3, run: 1.13, top: 23.83, base: 23.3 },
  { id: bay, u: -693.98, v: 383.46, dx: -1, dz: 0, w: 1.62, n: 5, run: 1.38, top: galleryH, base: 23.8 },
  { id: bay, u: -676.57, v: 382.07, dx: 1, dz: 0, w: 1.42, n: 5, run: 1.68, top: rearH, base: 22.41 },
]
export type Flight = (typeof flights)[number]
export function stairPoint(s: Flight, t: number, d: number) {
  return a(s.u + s.dx * d - s.dz * t, s.v + s.dz * d + s.dx * t)
}
export const height = (s: Flight, i: number) => s.top - ((s.top - s.base) * i) / s.n
function onDeck(u: number, v: number, ring: Point[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x, z] = ring[i],
      [X, Z] = ring[j]
    if (v < z !== v < Z && u < x + ((X - x) * (v - z)) / (Z - z)) inside = !inside
  }
  return inside
}
export function ninthNorthWalk(u: number, v: number, h: number) {
  if (v > 376 && v < 392) {
    if (onDeck(u, v, gallery)) return galleryH
    if (onDeck(u, v, rear)) return rearH
  }
  if (u > -658.34 && u < -649.91 && v >= 361.24 && v < 362.67) return 22.66
  if (u >= -623.03 && u <= -621.11 && v > 355.68 && v < 356.61) return 22.54
  if (u >= -644.08 && u <= -623.02 && v >= 354.95 && v <= 356.54) return 22.54
  for (const s of flights) {
    const x = u - s.u,
      z = v - s.v,
      d = x * s.dx + z * s.dz
    if (d < -0.15 || d >= s.run || Math.abs(x * s.dz - z * s.dx) > s.w / 2) continue
    return height(s, Math.max(0, Math.floor((d * s.n) / s.run)))
  }
  return h
}
export function ninthNorthPosts(b: Building) {
  const posts: { x: number; z: number; r: number }[] = []
  function add(u: number, v: number, r: number) {
    const [x, z] = a(u, v)
    posts.push({ x, z, r })
  }
  function edge(u: number, v: number, U: number, V: number, r = 0.058) {
    const n = Math.ceil(Math.hypot(U - u, V - v) / 0.36)
    for (let i = 0; i <= n; i++) add(u + ((U - u) * i) / n, v + ((V - v) * i) / n, r)
  }
  if (b.id === celia) {
    add(-614.79, 379.855, 0.11)
    add(-614.79, 386.335, 0.11)
    edge(-644.08, 354.95, -623.02, 354.95)
    edge(-644.08, 354.95, -644.08, 356.51)
  }
  if (b.id === pediment) {
    for (const sign of [-1, 1]) add(-654.16 + 1.88 * sign, 361.46, 0.149)
    edge(-651.61, 361.8, -650.13, 361.8, 0.24)
  }
  if (b.id === bay) {
    for (const v of [384.47, 387.1, 390.74]) add(-694.04, v, 0.122)
    edge(-694.22, 384.36, -694.22, 390.8)
    edge(-694.27, 390.8, -687.17, 390.91)
    for (let i = 0; i < rear.length; i++) {
      if (i === 0 || i === 2 || i === 4) continue
      edge(...rear[i], ...rear[(i + 1) % rear.length])
    }
    edge(-676.53, 376.64, -676.57, 381.35)
    edge(-676.57, 382.78, -676.6, 384.1)
  }
  for (const s of flights)
    if (s.id === b.id && s.n > 3) {
      for (const dir of [-1, 1]) {
        const t = (s.w / 2) * dir
        for (let i = 0; i <= s.n; i++) {
          const [x, z] = stairPoint(s, t, (s.run * i) / s.n)
          posts.push({ x, z, r: 0.047 })
        }
      }
    }
  return posts
}
