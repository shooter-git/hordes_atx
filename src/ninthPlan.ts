import type { Building, Point } from './world'

export const ninthWest = '548575'
export const lerp = (a: Point, b: Point, t: number): Point => [
  a[0] + t * (b[0] - a[0]),
  a[1] + t * (b[1] - a[1]),
]

// Split the single municipal outline on party walls. Shared cuts end on
// the original edges, including the doglegs along the alley. See ninth-west.md.
export function sections(p: Point[]) {
  const a = (i: number) => lerp(p[2], p[3], i / 5)
  const b = lerp(p[26], p[25], 0.358),
    c = lerp(p[26], p[25], 0.68),
    d = lerp(p[22], p[21], 0.32)
  const south = lerp(p[7], p[13], 0.585),
    north = lerp(p[10], p[11], 0.5)
  return [
    [p[0], p[1], p[2], p[26], p[27], p[28]],
    [p[2], a(1), b, p[26]],
    [a(1), a(2), c, b],
    [a(2), a(3), p[25], c],
    [a(3), a(4), d, p[22], p[23], p[24], p[25]],
    [a(4), p[3], p[18], p[19], p[20], p[21], d],
    [p[4], p[5], p[6], p[16], p[17], p[18], p[3]],
    [p[6], lerp(p[6], p[7], 0.49), p[14], p[15], p[16]],
    [lerp(p[6], p[7], 0.49), p[7], south, p[13], p[14]],
    [p[8], p[9], p[10], north, south, p[7]],
    [north, p[11], p[12], p[13], south],
  ]
}
// Mean roof planes and street parapets are separate measurements above lake datum.
export const roofs = [44.9, 34.76, 34.56, 34.64, 34.58, 34.59, 34.02, 34.67, 33.95, 30.43, 36.45]

export function ninthPlates(b: Building): [Point[], number | null, number][] {
  const p = sections(b.p)
  const out: [Point[], number | null, number][] = p.map((q, i) => [q, null, roofs[i]])
  const add = (i: number, start: number, end: number, offset: number, depth: number, top: number) => {
    const [a, b] = p[i],
      x = b[0] - a[0],
      z = b[1] - a[1],
      k = Math.hypot(x, z)
    const at = (t: number, d: number): Point => [a[0] + (t * x + d * z) / k, a[1] + (t * z - d * x) / k]
    out.push([[at(start, offset), at(end, offset), at(end, depth), at(start, depth)], roofs[i], top])
  }
  add(0, 5.71, 13.37, 22.385, 38.6, 49.11)
  add(0, 16.585, 20.075, 6.71, 12.05, 47.715)
  add(0, 0, 21.83, 0, 0.46, 48.14)
  add(0, 0, 0.46, 0.46, 23.4, 48.14)
  add(6, 0.06, 7.51, 0.13, 13.73, 37.41)
  add(8, 0.04, 4.32, 4.015, 13.225, 37)
  add(0, 5.71, 13.37, 38.6, 43.6, 48.25)
  add(0, 15.8, 18.2, 35.3, 37.1, 46.8)
  add(0, 21.4, 21.77, 28.65, 48.7, 45.71)
  return out
}
