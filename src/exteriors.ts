import { roofTone } from './roofTones'
import { ShapeUtils, Vector2 } from 'three'
import styles from './data/exteriors.json'
import frontages from './data/frontage.json'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

type Exterior = { use: string; roof?: string; paint?: string; tile?: string }
const families: Record<string, number> = {
  civic: 4,
  deck: 5,
  residential: 6,
  worship: 7,
  shop: 8,
  venue: 9,
  office: 10,
}
const fronts: Record<string, number[][]> = frontages
export function exterior(b: Building) {
  return (styles as Record<string, Exterior>)[b.id]
}
export function family(b: Building, fallback: number) {
  return families[exterior(b)?.use] ?? fallback
}

// Tessellate inside the surveyed eaves. Use the nearest eave to determine
// slope so that recesses, courtyard walls and L corners form valleys.
export function pitched(g: Batch, b: Building, y: number, rise: number) {
  const tint = roofTone(b.id) ?? parseInt((exterior(b).tile ?? '#945849').slice(1), 16)
  const start = g.pos.length / 3
  const row = (a: Point, c: Point, t: number): Point => [
    a[0] + (c[0] - a[0]) * t,
    a[1] + (c[1] - a[1]) * t,
  ]
  const peak = rise / 0.4
  const vertex = ([x, z]: Point): V => {
    let d = peak
    for (let i = 0; i < b.p.length; i++) {
      const [u, v] = b.p[i],
        [h, k] = b.p[(i + 1) % b.p.length]
      const dx = h - u,
        dz = k - v
      const t = Math.min(
        1,
        Math.max(0, ((x - u) * dx + (z - v) * dz) / Math.max(0.0001, dx * dx + dz * dz))
      )
      d = Math.min(d, Math.hypot(x - u - t * dx, z - v - t * dz))
    }
    return [x, y + d * 0.4, z]
  }
  const n = b.p.length === 4 ? 24 : 12
  for (const [a, c, d] of ShapeUtils.triangulateShape(
    b.p.map((p) => new Vector2(...p)),
    []
  )) {
    for (let i = 0; i <= n; i++) {
      const left = row(b.p[a], b.p[d], i / n),
        right = row(b.p[c], b.p[d], i / n)
      for (let j = 0; j <= n - i; j++) {
        const v = g.pos.length / 3
        g.vertex(...vertex(row(left, right, j / Math.max(1, n - i))), tint)
        if (i === n || j === n - i) continue
        const next = v + n - i + 1
        g.idx.push(v, v + 1, next)
        if (j < n - i - 1) g.idx.push(v + 1, next + 1, next)
      }
    }
  }
  return g.pos.length / 3 - start
}

export function trim(
  g: Batch,
  b: Building,
  edge: number,
  x: number,
  z: number,
  dx: number,
  dz: number,
  y: number,
  h: number,
  floors: number,
  bays: number,
  style: number,
  color: number
) {
  if (!fronts[b.id]?.some(([i]) => i === edge) || h < 5) return
  const yaw = -Math.atan2(dz, dx),
    length = Math.hypot(dx, dz)
  const bar = (u: number, v: number, w: number, r: number, d: number, c: number) =>
    g.box(c, x + u * dx, y + v, z + u * dz, w, r, d, yaw)
  const tower = style === 2 || style === 3 || style === 10
  const stone = style === 4 || style === 7
  const sill = tower ? 0x596468 : stone ? 0xe3cda6 : 0xcdbda3
  bar(0.5, h - 0.22, length + 0.25, 0.38, 0.72, sill)
  bar(0.5, h - 0.58, length + 0.18, 0.14, 0.44, 0x665953)
  const base = Math.min(h - 0.98, h / floors + 0.12)
  bar(0.5, base, length + 0.25, 0.22, 0.67, sill)
  if (style === 5 || style === 6 || (tower && h < 80)) {
    for (let k = 2; k < floors; k++)
      bar(0.5, (k * h) / floors, length + 0.2, style === 5 ? 0.54 : 0.18, style === 6 ? 0.94 : 0.5, sill)
  }
  if (style !== 6 && length > 6) {
    const count = Math.min(18, Math.ceil(bays / (tower ? 3 : 2)))
    for (let j = 0; j <= count; j++)
      bar(j / count, h * 0.5, tower ? 0.23 : 0.41, h - 0.64, tower ? 0.49 : 0.7, tower ? sill : color)
  }
  if (stone || style === 8 || style === 9) {
    for (let k = 1; k < Math.min(7, floors); k++)
      for (let j = 0; j < Math.min(16, bays); j++)
        bar((j + 0.5) / bays, ((k + 0.15) * h) / floors, (length / bays) * 0.76, 0.16, 0.63, sill)
  }
}
