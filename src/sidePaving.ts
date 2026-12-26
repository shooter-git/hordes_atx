import { straddles } from './lamarPlan'
import { avenue, inAvenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import { inYard } from './substationPlan'
import { cutAtTerrace } from './unionPlan'
import type { Building, Point, Road } from './world'
import sheets from './data/sidePaving.json'

// The measured curb returns and new walk panels fully replace these two
// stretches of the older sidewalk layer. Clip through lines at the limits
// instead of discarding continuations outside the district.
const blocks = [
  [-281, -171, 892, 1325],
  [97, 206, 895, 1328],
]
export function sideWalks(walks: Road[]): Road[] {
  return clipWalks(walks, blocks)
}
export function clipWalks(walks: Road[], limits: number[][]): Road[] {
  // Most walks are nowhere near most boxes: find each one's extent once.
  const extents = new Map<Road, number[]>()
  function extent(r: Road) {
    let e = extents.get(r)
    if (!e) {
      e = [Infinity, -Infinity, Infinity, -Infinity]
      for (const [x, z] of r.p) {
        const [u, v] = inAvenue(x, z)
        e[0] = Math.min(e[0], u)
        e[1] = Math.max(e[1], u)
        e[2] = Math.min(e[2], v)
        e[3] = Math.max(e[3], v)
      }
      extents.set(r, e)
    }
    return e
  }
  function outside(r: Road, [l, h, n, s]: number[]) {
    const inside = (u: number, v: number) => u > l && u < h && v > n && v < s
    const points = r.p.map((p) => inAvenue(...p))
    const result: Road[] = []
    let run: Point[] = []
    let cut = false
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1],
        [c, d] = points[i]
      const [x, y] = r.p[i - 1],
        [X, Y] = r.p[i]
      const point = (t: number): Point => [x + (X - x) * t, y + (Y - y) * t]
      const stops = [0, 1]
      if (Math.max(a, c) > l && Math.min(a, c) < h && Math.max(b, d) > n && Math.min(b, d) < s) {
        for (const t of [(l - a) / (c - a), (h - a) / (c - a), (n - b) / (d - b), (s - b) / (d - b)])
          if (t > 0 && t < 1) stops.push(t)
        stops.sort((p, q) => p - q)
      }
      for (let j = 1; j < stops.length; j++) {
        const t = stops[j - 1],
          u = stops[j],
          mid = (u + t) / 2
        if (u - t < 1e-9) continue
        if (inside(a + (c - a) * mid, b + (d - b) * mid)) {
          cut = true
          if (run.length > 1) result.push({ ...r, p: run })
          run = []
        } else {
          if (!run.length) run.push(point(t))
          run.push(point(u))
        }
      }
    }
    if (!cut) return [r]
    if (run.length > 1) result.push({ ...r, p: run })
    return result
  }
  let parts = walks
  for (const box of limits) {
    const next: Road[] = []
    for (const r of parts) {
      const [u, U, v, V] = extent(r)
      if (U <= box[0] || u >= box[1] || V <= box[2] || v >= box[3]) next.push(r)
      else next.push(...outside(r, box))
    }
    parts = next
  }
  return parts
}

export type PavingGrade = (x: number, z: number) => number

// Each horizontal patch belongs to one persistent building. Centimetre
// vertices are shared across the driveway, service aisle and front walk.
// The same rise on both sides of a joint avoids gaps at material changes.
export function sidePaving(
  buildings: ReadonlyArray<Pick<Building, 'id'>>,
  walk: Batch,
  parking: Batch,
  paint: Batch,
  grade: PavingGrade
) {
  pavingSheets(buildings, walk, parking, grade, sheets, 885)
  const point = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  for (const { id } of buildings) {
    if (id !== '623539' && id !== '699336') continue
    // Keep both accesses and the through service alley open. The stall
    // pitch follows the post spacing of the Railyard canopy.
    function stripe(u: number, v: number, end: number) {
      const n = Math.ceil(Math.abs(end - v) / 1.5)
      for (let j = 0; j < n; j++) {
        const a = v + ((end - v) * j) / n,
          b = v + ((end - v) * (j + 1)) / n
        paint.quad(
          point(u, a, 0.077),
          point(u, b, 0.077),
          point(u + 0.084, b, 0.077),
          point(u + 0.084, a, 0.077),
          0xc7c3af
        )
      }
    }
    if (id === '699336') {
      for (let j = 0; j <= 13; j++) stripe(155 + j * 2.72, 952.8, 957.36)
      for (let j = 0; j <= 10; j++) stripe(157 + j * 2.72, 966.74, 971.44)
    }
    if (id === '623539')
      for (let j = 1; j < 28; j++) {
        const u = 109.17 + j * 2.965
        if (j % 2) stripe(u, 1047.04, 1052.17)
        else {
          stripe(u, 1047.04, 1049.47)
          stripe(u, 1050.15, 1052.17)
        }
      }
  }
}

type Patch = {
  kind: number
  p: number[]
  i: number[]
  rim: number[]
}
export function pavingSheets(
  buildings: ReadonlyArray<Pick<Building, 'id'>>,
  walk: Batch,
  parking: Batch,
  grade: PavingGrade,
  data: Record<string, Patch[]>,
  origin: number,
  lift = 0.054
) {
  const point = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  for (const { id } of buildings) {
    const patch = data[id]
    if (!patch) continue
    for (const { kind, p, i, rim } of patch) {
      const island = kind === 3
      // Asphalt beneath the median fan sits below both approach strips.
      const asphalt = kind === 1 || kind === 6
      const g = asphalt ? parking : walk
      const base = g.pos.length / 3
      const shade = [0xbeb6a6, 0xb0adaa, 0x98948c, 0xd4cdbb, 0xb7a48b, 0x838b4f, 0xe1dedc, 0x588557, 0xb59d7e][kind]
      for (let j = 0; j < p.length; j += 2) {
        const u = p[j] / 100,
          v = p[j + 1] / 100
        const [x, y, z] = point(u, v, island ? 0.226 : kind === 6 ? 0.009 : lift)
        if (asphalt) g.vertex(x, y, z, shade, x / 6, z / 6)
        else if (kind === 5 || kind === 7 || kind === 8) g.vertex(x, y, z, shade, u * 0.72, 32 + (v - origin) * 0.53)
        else g.vertex(x, y, z, shade, u * 0.72, (origin - v) * 0.53)
      }
      // The street has since been cut down between walls past one of these blocks,
      // and the substation lies on gravel.
      const spot = (j: number) => avenue(p[j * 2] / 100, p[j * 2 + 1] / 100)
      for (let j = 0; j < i.length; j += 3) {
        const [a, b, c] = [i[j], i[j + 1], i[j + 2]]
        const q = [spot(a), spot(b), spot(c)]
        if (straddles(q) || inYard((q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3)) continue
        // The plaza over Walter Seaholm Drive ends at a wall.
        const parts = cutAtTerrace(q)
        if (parts[0] === q) g.idx.push(base + a, base + b, base + c)
        else
          for (const part of parts) {
            const from = g.pos.length / 3
            for (const [x, z] of part) {
              const [u, v] = inAvenue(x, z)
              g.vertex(x, grade(x, z) + lift, z, shade, u * 0.72, (origin - v) * 0.53)
              if (g.pos.length / 3 > from + 2) g.triangle(from, g.pos.length / 3 - 2, g.pos.length / 3 - 1)
            }
          }
      }
      // Use exactly the same subdivision for deck and wall, including the
      // long tapered grade on César Chávez. A single chord cuts the crown.
      const at = (j: number, h: number) => point(p[j * 2] / 100, p[j * 2 + 1] / 100, h)
      for (let j = 0; j < rim.length; j += 2) {
        const a = rim[j],
          b = rim[j + 1]
        walk.quad(at(b, 0.022), at(a, 0.022), at(a, 0.226), at(b, 0.226), 0x999287)
      }
    }
  }
}
