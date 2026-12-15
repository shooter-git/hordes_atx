import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const isTenthEast = (id: string) => id === '626468'
function mix(a: Point, b: Point, k: number): Point {
  return [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])]
}
function rectangle(u: number, v: number, U: number, V: number) {
  return [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)]
}

// Split the garage into two broad deck levels. Keep the short links
// across the alley out of its ground polygon. Returns exist beneath both.
export function tenthEastPlates(b: Building): [Point[], number | null, number][] {
  if (!isTenthEast(b.id)) return []
  const p = b.p
  const back = mix(p[15], p[0], 0.147),
    joint = mix(back, p[10], 0.25)
  const left = mix(p[4], p[5], 0.615),
    right = mix(back, p[10], 0.508)
  return [
    [[p[0], p[1], p[4], left, right, joint, back], null, 46.04],
    [[left, p[5], p[8], p[9], p[10], right], null, 47.4],
    [[joint, right, p[10], p[11], p[12], p[13], p[14]], null, 39.55],
    [[back, joint, p[14], p[15]], null, 35.45],
    [p.slice(1, 5), 36.94, 39.87],
    [p.slice(5, 9), 38.53, 41.57],
    [rectangle(40.61, 298.31, 43.88, 304.85), 46.04, 48.89],
    [rectangle(40.2, 332.39, 43.95, 336.79), 47.4, 50.19],
  ]
}
