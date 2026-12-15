import type { Building, Point } from './world'

export const greer = '613025'
export const isGreer = (id: string) => id === greer || id === '593895'

type Plate = [Point[], number | null, number]

// Local axes span the actual municipal frontage and the west elevation.
// The flight's roof returns are displaced roughly one metre east and south
// relative to the City ring. Keep the setbacks relative to the street walls.
export function greerPlates(b: Building): Plate[] {
  const p = b.p
  if (b.id === '593895') return [[p, null, 32.25]]
  if (b.id !== greer) return []
  function at(x: number, t: number): Point {
    const a = x / 38.4,
      d = t / 31.1
    return [
      p[2][0] + a * (p[13][0] - p[2][0]) + d * (p[3][0] - p[2][0]),
      p[2][1] + a * (p[13][1] - p[2][1]) + d * (p[3][1] - p[2][1]),
    ]
  }
  function roof(x: number, t: number, X: number, T: number): Point[] {
    return [at(X, t), at(x, t), at(x, T), at(X, T)]
  }
  return [
    [[...p.slice(0, 10), ...p.slice(12)], null, 41.4],
    [p.slice(9, 13), null, 35.24],
    [roof(0.125, 5.69, 38.275, 25.23), 41.4, 58.25],
    [roof(5.64, 5.69, 32.76, 25.23), 58.25, 62.23],
    [roof(11.16, 11.01, 27.24, 20.12), 62.23, 67.45],
  ]
}
