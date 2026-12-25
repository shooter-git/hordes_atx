import { dome, roof } from './lbjPlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { stripSites } from './eastAvenuePlan'

// Collision and sight volumes of the buildings that have their own model, and
// the plan geometry the models share. Nothing here may import the renderer.
const signed = (p: Point[]) => p.reduce((s, [x, z], i) => s + x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0], 0)
/** The outline in the winding the facade frame expects. */
export const outline = (b: Building): Point[] => (signed(b.p) > 0 ? [...b.p].reverse() : b.p)
/** Move each edge of a convex ring inwards by its own distance. */
export function inset(p: Point[], by: number | number[]): Point[] {
  const n = p.length,
    s = signed(p) > 0 ? 1 : -1
  const lines = p.map(([x, z], i) => {
    const [X, Z] = p[(i + 1) % n],
      l = Math.hypot(X - x, Z - z),
      d = typeof by === 'number' ? by : by[i],
      ux = (X - x) / l,
      uz = (Z - z) / l
    return [x - uz * d * s, z + ux * d * s, ux, uz]
  })
  return lines.map(([x, z, ux, uz], i) => {
    const [X, Z, vx, vz] = lines[(i + n - 1) % n],
      k = vx * uz - vz * ux,
      t = Math.abs(k) < 1e-6 ? 0 : ((x - X) * uz - (z - Z) * ux) / k
    return [X + vx * t, Z + vz * t]
  })
}
/** The part of a ring on the left of the line from a to b. */
export function clip(p: Point[], [ax, az]: Point, [bx, bz]: Point): Point[] {
  const side = ([x, z]: Point) => (bx - ax) * (z - az) - (bz - az) * (x - ax),
    out: Point[] = []
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length],
      a = side(q),
      b = side(r)
    if (a <= 0) out.push(q)
    if (a < 0 !== b < 0 && a !== b) {
      const t = a / (a - b)
      out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t])
    }
  })
  return out
}
export const round = (x: number, z: number, r: number, n = 10): Point[] =>
  Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), z - r * Math.sin((i * 2 * Math.PI) / n)])

// Blanton Museum of Art. The City traces the roof edge; the walls stand 2.8 m
// behind it and the arcades a further 3.4 m, both read from photographs.
export const blanton = {
  smith: '592266',
  michener: '568540',
  eave: 44.4,
  head: 36.6,
  spring: 33.9,
  overhang: 2.8,
  walk: 3.4,
}
/** Edges with an open arcade: those facing the plaza and the boulevard. */
export function arcades(b: Building) {
  const p = outline(b),
    c = b.p.reduce((s, q) => s + q[0], 0) / b.p.length
  return p.map(([x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length],
      mx = (x + X) / 2,
      mz = (z + Z) / 2
    if (Math.abs(X - x) > Math.abs(Z - z)) return mz > -700
    return b.id === blanton.smith ? mx > c : mx < c
  })
}
export const museumWall = (b: Building) => inset(outline(b), blanton.overhang)
export const museumCore = (b: Building) => inset(outline(b), arcades(b).map((open) => blanton.overhang + (open ? blanton.walk : 0)))
export const bay = 4.7
export function museumColumns(b: Building): Point[] {
  const p = museumWall(b),
    open = arcades(b),
    out: Point[] = []
  p.forEach(([x, z], i) => {
    if (!open[i]) return
    const [X, Z] = p[(i + 1) % p.length],
      l = Math.hypot(X - x, Z - z),
      n = Math.round(l / bay)
    for (let k = 0; k <= n; k++) {
      const t = (Math.min(l - 0.62, Math.max(0.62, (k * l) / n))) / l,
        nx = -(Z - z) / l,
        nz = (X - x) / l
      out.push([x + (X - x) * t - nx * 0.62, z + (Z - z) * t - nz * 0.62])
    }
  })
  return out.filter(([x, z], i) => out.findIndex(([a, c]) => Math.hypot(a - x, c - z) < 0.9) === i)
}
// Twelve petal canopies: [x, z, height, radius]. Their count and form follow
// photographs; the places are fitted to the plaza and inferred.
export const petals: [number, number, number, number][] = [
  [188.8, -678, 10.2, 4.7],
  [198.6, -674.4, 11.4, 4.9],
  [194.8, -687.4, 11.8, 5],
  [204, -682.8, 9.8, 4.1],
  [192.9, -697.2, 9.8, 4.2],
  [202.8, -692.4, 11.2, 4.7],
  [200.2, -703.2, 10.4, 4.6],
  [196.6, -712.4, 9.4, 4],
  [205.8, -711.6, 10.6, 4.3],
  [201.2, -721.4, 10, 4.2],
  [208.4, -728.6, 9.4, 3.6],
  [203.6, -736.6, 9.8, 3.9],
]
/** Planting removed for the plaza under them. */
const plazaRing: Point[] = [[180, -681], [184, -676], [207, -668], [214, -743], [199, -743]]
export const inPlaza = (x: number, z: number) => {
  let hit = false
  for (let i = 0, j = plazaRing.length - 1; i < plazaRing.length; j = i++) {
    const [a, b] = plazaRing[i],
      [c, d] = plazaRing[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
// "Austin": two barrel vaults crossing at the centre, with a round north end.
export const chapel = { id: '570651', x: 210.6, z: -778.2, turn: 0.0862, half: 3.68, south: 14.3, east: 9.7, west: 9.7, north: 5.8, top: 8.55 }

// The state offices. Lidar has none for the two buildings opened since 2022;
// their storeys come from published floor counts at 4.35 m each.
export const jordan = { id: '463088', high: 98.8, low: 92.4 }
export const bush = { id: '570925', high: 91.5, low: 57 }
const split = (p: Point[], a: Point, b: Point) => [clip(p, a, b), clip(p, b, a)]
export const jordanParts = (b: Building) => split(outline(b), [156.1, -361.3], [136.0 + (174.1 - 136) * 0.66, -430.6 + 11.9 * 0.66])
export const bushParts = (b: Building) => split(outline(b), [226.6, -531.5], [255.5, -620])

// Royal-Memorial Stadium. Terraces follow measured sections through the 2017
// flight, at right angles to each side of the field.
export const bowl = {
  id: '655373',
  a: [675, -930] as Point,
  b: [686, -1056] as Point,
  c: [761, -1052] as Point,
  d: [750, -923] as Point,
  terrace: 61.5,
}
export type Rib = { x: number; z: number; dx: number; dz: number; west: number; deck: boolean }
export function ribs(): Rib[] {
  const out: Rib[] = [],
    { a, b, c, d } = bowl
  const t = 0.0785
  const dir = (deg: number) => {
    // 0 faces west, 90 north, 180 east, in the frame of the field.
    const r = (deg * Math.PI) / 180
    return [-Math.cos(t) * Math.cos(r) + Math.sin(t) * Math.sin(r), -Math.sin(t) * Math.cos(r) - Math.cos(t) * Math.sin(r)]
  }
  const run = (p: Point, q: Point, n: number, deg: number, west: number) => {
    for (let i = 0; i <= n; i++) out.push({ x: p[0] + ((q[0] - p[0]) * i) / n, z: p[1] + ((q[1] - p[1]) * i) / n, dx: dir(deg)[0], dz: dir(deg)[1], west, deck: true })
  }
  const fan = (p: Point, from: number, to: number, west: (k: number) => number, deck: (d: number) => boolean) => {
    for (let k = 1; k < 7; k++) {
      const deg = from + ((to - from) * k) / 7
      out.push({ x: p[0], z: p[1], dx: dir(deg)[0], dz: dir(deg)[1], west: west(k / 7), deck: deck(deg) })
    }
  }
  run(a, b, 10, 0, 1)
  fan(b, 0, 90, (k) => Math.max(0, 1 - k * 1.6), (deg) => deg < 27 || deg > 62)
  run(b, c, 6, 90, 0)
  fan(c, 90, 180, () => 0, () => true)
  run(c, d, 10, 180, 0)
  return out
}
/** Section through the terraces: distance from the field edge and height. */
export function section(r: Rib) {
  const w = r.west,
    m = (a: number, b: number) => a + (b - a) * w
  return { foot: 32, step: m(50, 41), low: m(49.6, 45.4), front: m(62, 58.6), rim: m(68.5, 77), top: r.deck ? m(72.2, 80) : m(63, 60) }
}

// Moody Center: a dark drum behind glass below one tilted oval roof.
export const arena = { id: '726134', high: 62.5, low: 52.5, wall: 51.5, set: 9 }
/** Draw a rounded ring towards its middle by a fixed distance. */
export function shrink(p: Point[], by: number): Point[] {
  const x = p.reduce((s, q) => s + q[0], 0) / p.length,
    z = p.reduce((s, q) => s + q[1], 0) / p.length
  return p.map(([a, b]) => {
    const k = 1 - by / Math.hypot(a - x, b - z)
    return [x + (a - x) * k, z + (b - z) * k]
  })
}
// The athletics block that closed the south end of the stadium in 2021. No
// flight has seen it: 57 m keeps its roof below the decks, as in photographs.
export const southEnd = { id: '504014', top: 57 }
export const library = { id: '590259' }
export const portals = ['615315', '625636', '724584', '552406', '573939', '702962', '531887', '531548', '468112']

export const sites: Record<string, (b: Building, y: number) => Plates> = {
  [blanton.smith]: museum,
  [blanton.michener]: museum,
  [chapel.id]: (b, y) => [[b.p, null, y + 5.2]],
  [jordan.id]: (b) => jordanParts(b).map((p, i) => [p, null, i ? jordan.high : jordan.low]),
  [bush.id]: (b) => bushParts(b).map((p, i) => [p, null, i ? bush.low : bush.high]),
  [bowl.id]: (b) => [[b.p, null, 49]],
  [southEnd.id]: (b) => [[b.p, null, southEnd.top]],
  [library.id]: (b) => [
    [b.p, null, roof],
    [dome.ring, roof, dome.top],
  ],
  [arena.id]: (b) => {
    const p = outline(b)
    return [
      [shrink(p, arena.set), null, arena.wall],
      [p, arena.wall, arena.low],
    ]
  },
}
function museum(b: Building): Plates {
  const core = museumCore(b),
    plates: Plates = [
      [core, null, blanton.head],
      [museumWall(b), blanton.head - 0.2, blanton.eave],
      [outline(b), blanton.eave - 0.3, blanton.eave + 2.5],
    ]
  for (const [x, z] of museumColumns(b)) plates.push([round(x, z, 0.6, 8), null, blanton.head])
  if (b.id === blanton.michener) for (const [x, z, h] of petals) plates.push([round(x, z, 0.5, 8), null, 30 + h * 0.7])
  return plates
}
export const special = (b: Building, y: number) => (sites[b.id] ?? stripSites[b.id])?.(b, y)
