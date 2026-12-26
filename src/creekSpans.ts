import { Batch, type V } from './mesh'
import type { Road } from './world'

// USGS 2017 3DEP transects at five City trail bridge records. Non-withheld
// class 13 deck and class 2 bank returns, metres above 130.42039489746094
// NAVD88. Each section is [station, lateral center, deck, terrain below].
// Ground beneath the opaque decks is interpolated between visible banks.
// Materials and rail forms use return heights and © OpenStreetMap
// contributors (ODbL) where covered. Member sizes and finishes are estimates.
type Section = [number, number, number, number]
type Span = {
  id: number
  x: number
  z: number
  dx: number
  dz: number
  width: number
  sections: Section[]
  endX: number
  endZ: number
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}
function span(
  id: number,
  x: number,
  z: number,
  endX: number,
  endZ: number,
  width: number,
  sections: Section[]
): Span {
  const length = Math.hypot(endX - x, endZ - z)
  sections[sections.length - 1][0] = length
  return {
    id,
    x,
    z,
    endX,
    endZ,
    dx: (endX - x) / length,
    dz: (endZ - z) / length,
    width,
    sections,
    minX: Math.min(x, endX) - 17,
    maxX: Math.max(x, endX) + 17,
    minZ: Math.min(z, endZ) - 17,
    maxZ: Math.max(z, endZ) + 17,
  }
}

// City 1058. The cast concrete Butler walk is carried by the north
// West Riverside Drive span, OSM 206156689 next to 30957012/206156678.
const riverside = span(1058, -1440.6, 1201.6, -1414.4, 1216.1, 2.96, [
  [0, 0, 4.19, 4.19],
  [1.91, -0.77, 4.19, 4.19],
  [3.2, -1.42, 4.2, 4.2],
  [5, -1.36, 4.21, 1.96],
  [10, -1.2, 4.22, 1.91],
  [16, -1.02, 4.2, 1.92],
  [20, -0.88, 4.21, 1.93],
  [22.6, -0.72, 4.2, 4.2],
  [25.11, 1.1, 4.18, 4.18],
  [27.58, 0.98, 4.16, 4.16],
  [29.94, 0, 4.18, 4.18],
])
const spans = [
  // Waller Creek, OSM 127249121. Distinct from the parallel rail decks.
  span(2161, 316.9, 1165.2, 346.5, 1175, 4.12, [
    [-4.2, -0.18, 10.78, 10.78],
    [0, -0.16, 10.89, 9.3],
    [4, -0.16, 11.03, 8.48],
    [8, -0.15, 11.14, 5.19],
    [12, -0.14, 11.2, 4.65],
    [16, -0.14, 11.23, 4.6],
    [20, -0.13, 11.23, 4.94],
    [24, -0.12, 11.19, 6.8],
    [26, -0.12, 11.16, 9.41],
    [28, -0.12, 11.11, 11.11],
    [31.18, 0, 11.02, 11.02],
  ]),
  // West 3rd Street over Shoal Creek. OSM 36976040 has a wood deck.
  span(2327, -1017.3, 829.2, -978.7, 841.3, 3.6, [
    [0, -0.08, 12.83, 12.83],
    [2, -0.11, 12.84, 12.29],
    [4, -0.14, 12.84, 8.13],
    [8, -0.18, 12.86, 7.68],
    [10, -0.21, 12.87, 4.13],
    [14, -0.26, 12.88, 3.39],
    [20, -0.31, 12.89, 2.9],
    [26, -0.36, 12.89, 3.11],
    [30, -0.4, 12.88, 3.9],
    [34, -0.44, 12.87, 5.59],
    [38, -0.48, 12.86, 9.46],
    [40.45, -0.49, 12.86, 12.86],
  ]),
  // Rio Grande and West 4th, OSM 400101943. The rail lines are offset
  // to the right of the City's trail centerline by about 1.5 m.
  span(906, -990.7, 731.7, -1011.7, 747.2, 3.86, [
    [0, 1.5, 10.62, 10.62],
    [2, 1.52, 10.7, 9.29],
    [6, 1.54, 10.68, 5.19],
    [10, 1.54, 10.64, 4.2],
    [15, 1.54, 10.6, 3.78],
    [18, 1.54, 10.57, 3.7],
    [22, 1.53, 10.53, 4.8],
    [24.4, 1.5, 10.49, 10.49],
    [26.1, 0.63, 10.37, 10.37],
  ]),
  riverside,
  // Pease District Park. A short arch with a 0.9 m rise at midspan.
  span(1080, -1059.4, -694.3, -1025.3, -698.2, 2.82, [
    [0, -0.45, 15.59, 15.59],
    [2, -0.73, 15.65, 15.65],
    [5.4, -1.22, 15.8, 15.8],
    [8, -1.2, 16, 13.73],
    [12, -1.2, 16.41, 12.21],
    [16, -1.19, 16.69, 11.49],
    [19, -1.18, 16.76, 11.45],
    [22, -1.17, 16.69, 11.92],
    [26, -1.15, 16.42, 13.05],
    [30, -1.14, 16.03, 15.11],
    [32.2, -1.14, 15.84, 15.84],
    [34.32, -0.4, 15.82, 15.82],
  ]),
]

const wooden = spans.findIndex((p) => p.id === 2327)
const along = (p: Span, x: number, z: number) => (x - p.x) * p.dx + (z - p.z) * p.dz
const offset = (p: Span, x: number, z: number) => (x - p.x) * p.dz - (z - p.z) * p.dx
const nearby = (p: Span, x: number, z: number) => x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ
const clamp = (t: number) => Math.min(1, Math.max(0, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t)
const last = (p: Span) => p.sections[p.sections.length - 1][0]
function value(p: Span, s: number, k: 1 | 2 | 3) {
  const q = p.sections
  for (let j = 1; j < q.length; j++) {
    const a = q[j - 1],
      b = q[j]
    if (s <= b[0]) return mix(a[k], b[k], (s - a[0]) / (b[0] - a[0]))
  }
  return q[q.length - 1][k]
}

export function isCreekSpan(road: Road) {
  if (!road.foot || road.p.length < 2) return false
  const a = road.p[0],
    b = road.p[road.p.length - 1]
  return spans.some((p) => p.x === a[0] && p.z === a[1] && p.endX === b[0] && p.endZ === b[1])
}

export function creekDeck(x: number, z: number, level?: number): number | undefined {
  for (const p of spans) {
    if (!nearby(p, x, z)) continue
    const s = along(p, x, z)
    if (s < p.sections[0][0] - 1e-6 || s > last(p) + 1e-6) continue
    if (Math.abs(offset(p, x, z) - value(p, s, 1)) > p.width / 2 + 1e-6) continue
    const y = value(p, s, 2)
    if (level !== undefined && level < y - 1.1 && value(p, s, 3) < y - 0.85) return
    return y
  }
}
/** On the boards of West 3rd Street's bridge, the one timber deck of the five. */
export function onBoards(x: number, z: number, y: number) {
  const p = spans[wooden]
  return nearby(p, x, z) && Math.abs((creekDeck(x, z, y) ?? Infinity) - y) < 0.6
}
export const onCreekSpan = (x: number, z: number) => creekDeck(x, z) !== undefined

// W Riverside crosses on two decks. Signed offsets are relative to the
// Butler walk's City chord. The street record gives both directions 16 m
// apiece, overlapping the sidewalk. Taper the mapped strips into the two
// observed carriageways on the approach fills outside the creek.
const byRoad = (x: number, z: number) => x >= -1478 && x <= -1393 && z >= 1184 && z <= 1256
export function onCreekRoad(x: number, z: number) {
  if (!byRoad(x, z)) return false
  const s = along(riverside, x, z),
    d = offset(riverside, x, z)
  return s >= -10 && s <= 36 && d >= -32 && d <= 6
}
function roadEdges(s: number) {
  const outer = mix(-29.5, -23.3, (s + 14) / 17)
  const a = mix(outer, -21.45, (s - 3) / 20)
  const b = mix(a, -19.95, (s - 23) / 17)
  const west = mix(-15.1, -16.45, (s + 14) / 17)
  const split = mix(west, -14.7, (s - 3) / 20)
  const inner = mix(split, -9.9, (s - 23) / 17)
  const curb = mix(
    value(riverside, Math.max(3.2, Math.min(22.6, s)), 1) - riverside.width / 2,
    s < 0 ? 1.4 : 4.27,
    Math.max((3.2 - s) / 17.2, (s - 22.6) / 17.4)
  )
  return [b, inner, inner + 3.9, curb]
}
function roadHeight(s: number, d: number) {
  const [outer, median, start, end] = roadEdges(s)
  const crown = s < 0 ? mix(4.25, 4.06, (s + 14) / 14) : mix(4.06, 4.26, (s - 23) / 17)
  const upper = mix(4.56, 4.25, (s + 14) / 18) + 0.13 * clamp((s - 23) / 17)
  const west = mix(upper + 0.05, upper - 0.05, (d - outer) / (median - outer))
  const east = mix(crown + 0.06, crown - 0.06, (d - start) / (end - start))
  if (d < median) return west
  if (d > start) return east
  return mix(west, east, (d - median) / (start - median)) + 0.13
}
export function creekRoad(x: number, z: number, level?: number) {
  if (!byRoad(x, z)) return
  const s = along(riverside, x, z),
    d = offset(riverside, x, z)
  if (s < -14 || s > 40) return
  const edges = roadEdges(s)
  if (d < edges[0] || d > edges[3]) return
  const y = roadHeight(s, d)
  if (level !== undefined && level < y - 1.1 && s > 3.2 && s < 22.6) return
  return y
}

export function creekGround(x: number, z: number, bare: number) {
  if (byRoad(x, z)) {
    const s = along(riverside, x, z),
      d = offset(riverside, x, z)
    if (s > -23 && s < 49 && d > -34 && d < 6) {
      const e = roadEdges(s)
      if (
        d <= e[3] &&
        (s < 0 || s > last(riverside) || d < value(riverside, s, 1) - riverside.width / 2)
      ) {
        const edge = Math.min((d - e[0] + 4) / 4, (s + 23) / 9, (49 - s) / 9)
        const h = mix(roadHeight(s, d) - 0.08, 1.89, Math.min((s - 3.2) / 2, (22.6 - s) / 2))
        return mix(bare, h, edge)
      }
    }
  }
  for (const p of spans) {
    if (!nearby(p, x, z)) continue
    const s = along(p, x, z)
    const d = Math.abs(offset(p, x, z) - value(p, s, 1))
    const gap = Math.max(p.sections[0][0] - s, s - last(p), 0)
    const weight = clamp(1 - gap / 14) * clamp((p.width / 2 + 5.2 - d) / 3.5)
    if (!weight) continue
    const bank = value(p, s, 3)
    return mix(bare, bank, weight)
  }
  return bare
}

const cement = 0xbdb8a9,
  edge = 0xd2ccba,
  soffit = 0x746f65,
  iron = 0x514d47

function point(p: Span, s: number, d: number, y: number): V {
  return [p.x + s * p.dx + d * p.dz, y, p.z + s * p.dz - d * p.dx]
}

function member(g: Batch, a: V, b: V, w: number, h: number, tint: number) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  g.box(
    tint,
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    (a[2] + b[2]) / 2,
    w,
    h,
    Math.hypot(x, y, z) + 0.012,
    Math.atan2(x, z),
    -Math.atan2(y, Math.hypot(x, z))
  )
}

function footbridge(g: Batch, p: Span) {
  const wood = p.id === 2327
  const shared = p === riverside
  const start = p.sections[0][0],
    end = last(p)
  const a = shared ? 3.2 : p.id === 1080 ? 5.4 : p.id === 2161 ? 0 : start
  const b = shared ? 22.6 : p.id === 1080 ? 32.2 : p.id === 906 ? 24.4 : p.id === 2161 ? 27.45 : end
  const r = p.width / 2,
    angle = Math.atan2(p.dx, p.dz)
  const at = (s: number, d: number, h: number) => point(p, s, value(p, s, 1) + d, value(p, s, 2) + h)
  const tone = wood ? 0x735842 : p.id === 1080 ? 0x67574a : cement
  const metal = p.id === 906 ? 0x605346 : p.id === 2161 ? 0x596260 : iron
  // Let the timber boards follow the grade. Concrete expansion grooves
  // are recessed in color and kept separate from the load-bearing faces.
  for (let i = 1; i < p.sections.length; i++) {
    // Extend only the mesh at the two approach seams. Float32 projection
    // otherwise rounds some end vertices just behind the adjoining path.
    const s = p.sections[i - 1][0] - (i === 1 ? 0.035 : 0)
    const t = p.sections[i][0] + (i === p.sections.length - 1 ? 0.035 : 0)
    const n = wood ? Math.ceil((t - s) / 0.245) : 1
    for (let k = 0; k < n; k++) {
      const x = s + ((t - s) * k) / n,
        y = s + ((t - s) * (k + 1)) / n
      const shade = wood ? [tone, 0x836549, 0x806349, 0x76583e][(i + k) % 4] : tone
      g.quad(at(x, -r, 0), at(y, -r, 0), at(y, r, 0), at(x, r, 0), shade)
    }
    g.quad(at(s, r, -0.29), at(t, r, -0.29), at(t, -r, -0.29), at(s, -r, -0.29), soffit)
    for (const side of [-1, 1]) {
      const d = side * r
      const left = side > 0 ? s : t,
        right = side > 0 ? t : s
      g.quad(at(left, d, 0), at(right, d, 0), at(right, d, -0.29), at(left, d, -0.29), soffit)
      if (!shared) member(g, at(s, d * 0.85, -0.39), at(t, d * 0.85, -0.39), 0.16, 0.34, metal)
    }
  }
  if (!wood)
    for (let s = a + 2.44; s < b - 0.2; s += 2.44)
      g.quad(at(s, -r, 0.007), at(s + 0.019, -r, 0.007), at(s + 0.019, r, 0.007), at(s, r, 0.007), soffit)
  for (const s of [a, b]) {
    const y = value(p, s, 2)
    const c = value(p, s, 1)
    g.box(soffit, ...point(p, s, c, y - 1.09), p.width + 0.22, 2.1, 0.53, angle)
    g.box(cement, ...point(p, s, c, y - 0.31), p.width + 0.36, 0.44, 0.68, angle)
  }
  // The Waller and Rio Grande rail returns trace a shallow bow. The
  // concrete walk at Riverside has a single outer rail beside the curb.
  const n = Math.ceil((b - a) / (shared ? 2.15 : 1.94))
  const bow = (s: number) => {
    const u = (s - a) / (b - a),
      arc = 4 * u * (1 - u)
    if (p.id === 906) return 1.1 + 1.24 * arc
    if (p.id === 2161) return 1.45 + 0.52 * arc
    return shared ? 1.07 : 1.36
  }
  for (const side of shared ? [1] : [-1, 1]) {
    const d = side * (r - 0.065)
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n,
        t = a + ((b - a) * (i + 1)) / n
      const h = bow(s),
        w = shared ? 0.14 : 0.088
      g.box(metal, ...at(s, d, h * 0.5), w, h, w, angle)
      if (i === n) continue
      member(g, at(s, d, h), at(t, d, bow(t)), 0.141, 0.097, metal)
      member(g, at(s, d, 0.11), at(t, d, 0.11), 0.105, 0.092, metal)
      if (!shared) {
        member(g, at(s, d, 0.99), at(t, d, 0.99), 0.077, 0.071, metal)
        const dy = bow(t)
        if (p.id === 2161 || p.id === 906 || wood)
          member(g, at(s, d, i % 2 ? h : 0.13), at(t, d, i % 2 ? 0.13 : dy), 0.059, 0.068, metal)
        for (const rise of [0.33, 0.54, 0.76])
          member(g, at(s, d, rise), at(t, d, rise), 0.029, 0.028, soffit)
      } else {
        member(g, at(s, d, 0.48), at(t, d, 0.48), 0.093, 0.08, metal)
      }
    }
  }
}

// West Riverside Drive, world roads 580 and 591. Keep the measured footway higher
// than the road surface. The outer ends overlap the standard street mesh.
function roadBridges(g: Batch) {
  const p = riverside
  const at = (s: number, d: number, h = 0) => point(p, s, d, roadHeight(s, d) + h)
  const stations = [-14, -10, -6, -2, 0, 3.2, 5, 10, 16, 20, 22.6, 26, 30, 34, 38, 40]
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1],
      b = stations[i],
      u = roadEdges(a),
      v = roadEdges(b)
    for (const lane of [0, 2]) {
      const edgeY = lane === 0 ? 0.05 : 0.06
      const surf = (s: number, edges: number[], f: number, h = 0) => {
        const d = mix(edges[lane], edges[lane + 1], f)
        const center = roadHeight(s, (edges[lane] + edges[lane + 1]) / 2)
        return point(p, s, d, center + edgeY * (1 - 2 * f) + h)
      }
      const strip = (l: number, r: number, c: number, h = 0) =>
        g.quad(surf(a, u, l, h), surf(b, v, l, h), surf(b, v, r, h), surf(a, u, r, h), c)
      strip(0, 1, 0x575858)
      strip(0.013, 0.028, lane === 0 ? 0xe2e1d9 : 0xd9ae59, 0.012)
      strip(0.972, 0.987, lane === 0 ? 0xd9ae59 : 0xe2e1d9, 0.012)
      if (i % 2 === 0) strip(0.49, 0.51, 0xeeeadd, 0.013)
      if (a >= 3.2 && b <= 22.6) {
        for (const f of [0, 1]) {
          member(g, surf(a, u, f, -0.24), surf(b, v, f, -0.24), 0.185, 0.48, soffit)
          if (lane === 2 && f === 1) continue
          member(g, surf(a, u, f, 0.22), surf(b, v, f, 0.22), 0.18, 0.44, cement)
          member(g, surf(a, u, f, 0.7), surf(b, v, f, 0.7), 0.115, 0.1, iron)
        }
        g.quad(
          surf(a, u, 1, -0.42),
          surf(b, v, 1, -0.42),
          surf(b, v, 0, -0.42),
          surf(a, u, 0, -0.42),
          soffit
        )
      }
    }
    // A raised median runs between the two carriageways.
    const median = (s: number, row: number[], side: number) => at(s, row[side])
    g.quad(median(a, u, 1), median(b, v, 1), median(b, v, 2), median(a, u, 2), cement)
    for (const j of [1, 2]) member(g, at(a, u[j], -0.065), at(b, v[j], -0.065), 0.16, 0.14, edge)
  }
  for (const s of [3.2, 22.6]) {
    const [l, , , r] = roadEdges(s)
    g.box(soffit, ...point(p, s, (l + r) / 2, 2.77), r - l, 2.65, 0.6, Math.atan2(p.dx, p.dz))
  }
}

export function creekCrossings() {
  return spans.map((p) => {
    const g = new Batch()
    footbridge(g, p)
    if (p === riverside) roadBridges(g)
    const mesh = g.mesh()
    mesh.name = 'Creek crossing ' + p.id
    mesh.geometry.computeBoundingSphere()
    return mesh
  })
}
