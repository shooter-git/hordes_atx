import type { Point } from './world'
import type { Plates } from './lavacaDetails'

// A plan frame squared to one site: u runs along the street, v away from it
// to the south. Distances are metres. Every City outline runs one way round,
// so rings made here are turned to match and their walls face outwards.
export function siteFrame([ox, oz]: Point, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const point = (u: number, v: number): Point => [ox + u * c - v * s, oz + u * s + v * c]
  const local = (x: number, z: number): Point => [
    (x - ox) * c + (z - oz) * s,
    (z - oz) * c - (x - ox) * s,
  ]
  const rect = (u: number, v: number, U: number, V: number): Point[] => [
    point(u, v),
    point(u, V),
    point(U, V),
    point(U, v),
  ]
  return { point, local, rect, angle }
}
export const signedArea = (p: Point[]) =>
  p.reduce((sum, [x, z], i) => {
    const [a, b] = p[(i + 1) % p.length]
    return sum + (x * b - z * a) / 2
  }, 0)
export const outward = (p: Point[]) => (signedArea(p) > 0 ? [...p].reverse() : p)
export const lerp = ([a, b]: Point, [c, d]: Point, t: number): Point => [a + (c - a) * t, b + (d - b) * t]
export const solid = (p: Point[], top: number, underside: number | null = null): Plates[number] => [
  outward(p),
  underside,
  top,
]
// A straight wall between two points of the plan, given its thickness.
export function band([a, b]: Point, [c, d]: Point, width: number): Point[] {
  const l = Math.hypot(c - a, d - b),
    x = ((d - b) / l) * width * 0.5,
    z = ((c - a) / l) * width * 0.5
  return [
    [a + x, b - z],
    [a - x, b + z],
    [c - x, d + z],
    [c + x, d - z],
  ]
}
// Whether (u, v) lies in a plan polygon, edges included on one side only.
export function inside(u: number, v: number, p: readonly (readonly [number, number])[]) {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
