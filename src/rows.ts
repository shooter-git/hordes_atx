// Whether a place lies inside outlines of many corners, the lake's or the
// city's edge. Only the few sides that pass the place's own row are gone
// through, so it answers exactly as within() in src/city.ts does with no margin.
import type { Point } from './world'

// Metres a row.
const tall = 8

export class Rows {
  private readonly rows = new Map<number, number[]>()
  constructor(rings: readonly Point[][]) {
    for (const p of rings)
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [a, b] = p[i],
          [c, d] = p[j]
        for (let k = Math.floor(Math.min(b, d) / tall); k <= Math.floor(Math.max(b, d) / tall); k++) {
          const row = this.rows.get(k)
          if (row) row.push(a, b, c, d)
          else this.rows.set(k, [a, b, c, d])
        }
      }
  }
  has(x: number, z: number) {
    const row = this.rows.get(Math.floor(z / tall))
    let inside = false
    if (row)
      for (let i = 0; i < row.length; i += 4) {
        const b = row[i + 1],
          d = row[i + 3]
        if (b > z !== d > z && x < ((row[i + 2] - row[i]) * (z - b)) / (d - b) + row[i]) inside = !inside
      }
    return inside
  }
}
