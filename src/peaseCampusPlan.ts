import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { avenue as a, inAvenue } from './avenuePlan'

export const school = '622559',
  gym = '734780'
export const outbuildings: Record<string, number> = {
  '506126': 28.21,
  '590374': 28.31,
}
export const isPeaseCampus = (id: string) =>
  id === school || id === gym || id === '677951' || Object.hasOwn(outbuildings, id)

function rect(w: number, n: number, e: number, s: number): Point[] {
  return [a(w, n), a(w, s), a(e, s), a(e, n)]
}

// USGS elevations in the game's vertical datum. Keep the rear cold store
// and low auxiliary wings separate from the tall classroom and gym volumes.
export function peaseCampusPlates(b: Building): Plates {
  const p = b.p
  if (b.id === school) {
    const high = [p[0], p[1], ...p.slice(5)]
    return [
      [high, null, 41.32],
      [p.slice(1, 6), null, 30.73],
      [rect(-765.55, 169.6, -758.31, 171.99), 41.32, 44.63],
      [rect(-758.31, 169.61, -755.5, 171.92), 41.32, 44.16],
      [rect(-778.83, 147.45, -776.58, 156.12), 30.31, 30.52],
      [rect(-778.83, 156.12, -767.65, 159.08), 30.31, 30.52],
      [rect(-735.98, 165.86, -733.58, 172.8), 31.38, 32.53],
    ]
  }
  if (b.id === gym) {
    const plates: Plates = gymSlopes(b).map(({ p, high }) => {
      const Y = p.map((t) => gymHeight(...inAvenue(...t), high))
      return [p, null, (Math.min(...Y) + Math.max(...Y)) / 2]
    })
    plates.push([p.slice(5, 9), 29.02, 29.44])
    return plates
  }
  return Object.hasOwn(outbuildings, b.id) ? [[p, null, outbuildings[b.id]]] : []
}

// Measured descending stair footprints. The flight starts at the west
// landing and descends towards +u. Individual risers are interpolated.
export const escapes = [
  {
    inside: -743.93,
    end: 158.99,
    west: -745.41,
    top: -742.92,
    east: -736.68,
    v: 154.61,
    w: 1.43,
    base: 28.48,
    y: 31.74,
    n: 19,
  },
  {
    inside: -743.59,
    end: 179.53,
    west: -745.11,
    top: -742.87,
    east: -736.27,
    v: 184.04,
    w: 1.52,
    base: 28.315,
    y: 31.74,
    n: 20,
  },
  {
    inside: -755.86,
    end: 179.86,
    west: -762.25,
    top: -755.86,
    east: -751.1,
    v: 182.29,
    w: 1.47,
    base: 27.72,
    y: 31.74,
    n: 23,
  },
]
export const eastSteps = [
  { edge: -733.68, y: 28.645 },
  { edge: -733.1, y: 28.521 },
  { edge: -732.49, y: 28.431 },
]
export const columns = [
  [-778.66, 149.82],
  [-776.74, 149.82],
  [-778.66, 155.89],
  [-776.74, 155.89],
  [-774.12, 156.25],
  [-767.84, 156.25],
  [-767.84, 158.86],
]

export function peaseWalk(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  if (u > -736.17 && v >= 167.19 && v <= 171.5)
    for (const { edge, y } of eastSteps) if (u <= edge) return Math.max(h, y)
  for (const s of escapes) {
    if (u < s.west || u > s.east) continue
    if (u <= s.inside && (v - s.v) * (v - s.end) <= 0) return Math.max(h, s.y)
    if (Math.abs(v - s.v) > s.w * 0.5) continue
    const k = Math.max(0, Math.floor(((u - s.top) * s.n) / (s.east - s.top)))
    return Math.max(h, s.y - (k * (s.y - s.base)) / s.n)
  }
  return h
}
export function peasePosts(b: Building) {
  const result: { x: number; z: number; r: number }[] = []
  if (b.id !== school) return result
  const post = (u: number, v: number, r: number) => {
    const [x, z] = a(u, v)
    result.push({ x, z, r })
  }
  for (const [u, v] of columns) post(u, v, 0.089)
  for (const v of [166.5, 172.17]) for (let i = 0; i < 6; i++) post(-735.66 + i * 0.34, v, 0.51)
  for (const s of escapes) {
    // Collision posts sample support at their own x,z. Place one just
    // inside and one just outside each high guard to stop both the climber
    // and a walker approaching at courtyard grade.
    const d = Math.sign(s.end - s.v),
      outer = s.v - (d * s.w) / 2,
      inner = s.v + (d * s.w) / 2
    function edge(u: number, v: number, U: number, V: number) {
      const n = Math.ceil(Math.hypot(U - u, V - v) / 0.3)
      for (let i = 0; i <= n; i++)
        for (const side of [-0.039, 0.039]) {
          post(
            u + ((U - u) * i) / n + (U === u ? side : 0),
            v + ((V - v) * i) / n + (V === v ? side : 0),
            0.048
          )
        }
    }
    edge(s.west, outer, s.east, outer)
    edge(s.inside, inner, s.east, inner)
    edge(s.west, outer, s.west, s.end)
    edge(s.inside, inner, s.inside, s.end)
  }
  return result
}

// The gym has a broad, shallow ridge and two much steeper lean-tos.
// Clip the actual outline rather than squaring off the diagonal shade link.
export function gymHeight(u: number, v: number, high: boolean) {
  return high
    ? 35.105 - 0.061 * Math.abs(u + 793.91)
    : 31.215 - Math.max(0, (u + 784.01) * 0.332, (v - 141.73) * 0.283)
}
function split(p: Point[], distance: (u: number, v: number) => number) {
  const A: Point[] = [],
    B: Point[] = []
  for (let i = 0; i < p.length; i++) {
    const t = p[i],
      s = p[(i + 1) % p.length],
      d = distance(...inAvenue(...t)),
      D = distance(...inAvenue(...s))
    if (d <= 0.00001) A.push(t)
    if (d >= -0.00001) B.push(t)
    if (d * D < 0 && Math.min(Math.abs(d), Math.abs(D)) > 0.00001) {
      const h = d / (d - D)
      const r: Point = [t[0] + (s[0] - t[0]) * h, t[1] + (s[1] - t[1]) * h]
      A.push(r)
      B.push(r)
    }
  }
  return [A, B]
}
export function gymParts(b: Building) {
  const p = b.p,
    q = a(-784.01, 141.73)
  const tall = [p[0], p[1], q, p[11], p[12]],
    low = [p[1], p[2], p[3], p[4], p[5], p[8], p[9], p[10], p[11], q]
  return { tall, low }
}
export function gymSlopes(b: Building) {
  const { tall, low } = gymParts(b)
  const [south, east] = split(low, (u, v) => (u + 784.01) * 0.332 - (v - 141.73) * 0.283)
  const bands = [...split(tall, (u) => u + 793.91)]
  const panels = bands.map((p) => ({ p, high: true }))
  for (const p of [south, east]) {
    const [lower, upper] = split(p, (u, v) => gymHeight(u, v, false) - 30.38)
    panels.push({ p: lower, high: false }, { p: upper, high: false })
  }
  return panels
}
