import canopy from './data/speedwayTrees.json'
import { wall } from './frontage'
import { campusLibrary as map, rotation, lamps, bollards, studyTables } from './libraryPlan'
import type { Batch, V } from './mesh'
const edge = 0xb09c81,
  pale = 0xd0bea2,
  iron = 0x44433c,
  base = 0x605a4e
type Grade = (x: number, z: number) => number
// The overhead crossing follows OSM 129733853. Its north landing
// terminates at the diagonal face of the business school.
function crossing(g: Batch, near: boolean) {
  const vertex = (u: number, v: number, y: number): V => {
    const [x, z] = map(u, v)
    return [x, y, z]
  }
  const span = (
    l: number,
    r: number,
    start: number,
    end: number,
    h: number,
    bottom: number,
    tone: number
  ) => {
    const a = vertex(l, start, h),
      b = vertex(r, start, h),
      c = vertex(r, end, h),
      d = vertex(l, end, h)
    const p = vertex(l, start, bottom),
      q = vertex(r, start, bottom),
      s = vertex(r, end, bottom),
      t = vertex(l, end, bottom)
    g.quad(a, b, c, d, tone)
    g.quad(p, t, s, q, base)
    g.quad(a, d, t, p, tone)
    g.quad(b, c, s, q, tone)
    g.quad(a, p, q, b, base)
    g.quad(c, s, t, d, base)
  }
  span(39.25, 45.42, 1.72, -25.91, 42.8, 42.31, base)
  for (const [i, j] of [
    [39.25, 41.7],
    [43.45, 45.42],
  ])
    span(i, j, -25.91, -46.25, 42.8, 42.31, base)
  for (const u of [39.26, 45.41]) {
    span(u - 0.18, u + 0.18, 0.62, -46.25, 43.96, 42.32, 0x655e4e)
    span(u - 0.183, u + 0.183, 0.59, -46.25, 42.89, 42.48, 0x433c34)
    span(u - 0.209, u + 0.209, 0.85, -46.25, 44.01, 43.92, pale)
    if (near)
      for (let j = 0; j < 16; j++) {
        span(u - 0.19, u + 0.19, -j * 2.7, -j * 2.7 - 0.049, 43.92, 42.42, 0x3b3932)
      }
  }
  for (const v of [-4.95, -23.45]) {
    g.cyl(pale, ...vertex(42.33, v, 39.13), 0.524, 6.49, 0, 0, near ? 20 : 10)
    g.box(edge, ...vertex(42.33, v, 42.02), 5.72, 0.64, 1.33, -rotation)
  }
  for (let j = 0; j < 25; j++) {
    const top = 42.8 - j * 0.176
    span(41.68, 43.47, -25.91 - j * 0.36, -26.28 - j * 0.36, top, j >= 10 ? 36.92 : top - 0.473, edge)
  }
  span(41.65, 43.49, -34.9, -46.25, 38.55, 37.94, base)
}
// Sample both paving and planting directly on the same grade as the
// camera. No triangle crosses the gap to the lower court.
export function librarySite(g: Batch, grade: Grade, near: boolean, night?: Batch) {
  crossing(g, near)
  const vertex = (u: number, v: number, d = 0.027): V => {
    const [x, z] = map(u, v)
    return [x, grade(x, z) + d, z]
  }
  const low = (u: number, v: number): V => {
    const [x, z] = map(u, v)
    return [x, 30.61 + 0.008 * (u - 70), z]
  }
  const cut = (a: number, b: number, c: number, d: number) => {
    const t = vertex(a, b, 0.25),
      s = vertex(c, d, 0.25)
    g.quad(t, s, low(c, d), low(a, b), edge)
    const mid = (t[1] + s[1]) / 2
    const f = wall(g, map(a, b), map(c, d), mid)
    const angle = Math.atan2(s[1] - t[1], f.length)
    f.box(pale, f.m, 0.012, 0, f.length + 0.14, 0.148, 0.537, 0, angle)
    if (near) {
      const count = Math.ceil(f.length / 0.174)
      for (let k = 0; k <= count; k++)
        f.box(
          iron,
          (k * f.length) / count,
          (k / count - 0.5) * (s[1] - t[1]) + 0.434,
          0,
          0.027,
          0.831,
          0.039
        )
    }
    f.box(iron, f.m, 0.86, 0, f.length + 0.124, 0.073, 0.083, 0, angle)
  }
  for (let j = 0; j < 8; j++) {
    const a = 70 + j * 3.1,
      b = a + 3.1
    cut(a, a - 61.5, b, b - 61.5)
    g.quad(low(a, a - 51), low(a, a - 61.5), low(b, b - 61.5), low(b, b - 51), 0x958875)
  }
  for (const u of [70, 94.8]) cut(u, u - 61.5, u, u - 51.8)
  // Follow the diagonal with the far edge of the last paving strip.
  // Clamping each corner to an integer grid leaves a row of triangular gaps.
  // Approximate canopy and furniture contact darkening per vertex.
  const shade = (u: number, v: number) => {
    let k = 1
    for (const [x, z, h] of canopy) {
      const d = (u - x) * (u - x) + (v - z) * (v - z)
      if (d < h * h * 0.17) k = Math.min(k, 0.41 + 0.59 * Math.sqrt(d / (h * h * 0.17)))
    }
    for (const [x, z] of studyTables) {
      const d = (u - x) * (u - x) + (v - z) * (v - z)
      if (d < 2.2) k = Math.min(k, 0.36 + d * 0.29)
    }
    return k
  }
  for (let u = 51; u < 141; u++) {
    const edge = (x: number) =>
      u < 56 ? 4.4 : u < 70 ? x - 52.13 : u < 95 ? x - 61.5 : u < 131 ? 43 : 51
    const left = edge(u)
    for (let v = -5; v < left; v++) {
      const upper = v + 1 >= left
      const far = (x: number) => vertex(x, upper ? edge(x) : v + 1, 0.044)
      const tint =
        v < 0 || u >= 132
          ? (u + v) % 2
            ? 0x8f8883
            : 0x86827c
          : u > 91 && v > 15
            ? (u + v) % 2
              ? 0xb4997c
              : 0xb09981
            : (u + 2 * v) % 3
              ? 0xa59c94
              : 0xa79e97
      g.quad(vertex(u, v, 0.044), vertex(u + 1, v, 0.044), far(u + 1), far(u), tint)
      const shadows = [shade(u, v), shade(u + 1, v), shade(u + 1, v + 1), shade(u, v + 1)]
      for (let j = 0; j < 12; j++) g.rgb[g.rgb.length - 12 + j] *= shadows[Math.floor(j / 3)]
      g.uv.splice(-8, 8, 3000 + u, v, 3001 + u, v, 3001 + u, v + 1, 3000 + u, v + 1)
    }
  }
  for (let u = 131; u < 141; u++)
    for (let v = 74; v < 101; v++) {
      g.quad(
        vertex(u, v),
        vertex(u + 1, v),
        vertex(u + 1, v + 1),
        vertex(u, v + 1),
        (u + v) % 2 ? 0xbaa898 : 0xb5a69b
      )
    }
  // Footway continues to the mapped curbs on 21st and Speedway.
  const curb = (u: number) => -12.3 + 0.0213 * (u - 148.7) + 3.02
  for (let i = 0; i < 116; i++) {
    const u = 30 + i,
      V = u + 1
    const north = curb(u),
      end = u >= 141 ? 48 : u < 51 ? -1.5 : -5
    const n = Math.ceil(end - north)
    const at = (x: number, j: number) => vertex(x, curb(x) + ((end - curb(x)) * j) / n, 0.059)
    for (let j = 0; j < n; j++) {
      g.quad(
        at(u, j),
        at(V, j),
        at(V, j + 1),
        at(u, j + 1),
        j === 0 ? 0x868078 : (j + i) % 3 ? 0x8f8981 : 0x969089
      )
      g.uv.splice(-8, 8, 3000 + i, j, 3001 + i, j, 3001 + i, j + 1, 3000 + i, j + 1)
    }
  }
  // Flush, ochre brick walk at the corner.
  for (let i = 0; i < 31; i++)
    for (let j = 0; j < 4; j++) {
      const u = 130 + i,
        v = curb(u) - 4 + j
      const top = (x: number, z: number) => vertex(x, z, 0.111)
      g.quad(
        top(u, v),
        top(u + 1, v + 0.0213),
        top(u + 1, v + 1.0213),
        top(u, v + 1),
        (i + j) % 2 ? 0xbe9c71 : 0xc09f73
      )
      const x = 1050 + i * 4,
        y = j * 8
      g.uv.splice(-8, 8, x, y, x + 4, y, x + 4, y + 8, x, y + 8)
    }
  // The Speedway pedestrian mall meets the crossing and the eastern
  // walk. Keep the dark border continuous across the change in pitch.
  for (let i = 0; i < 15; i++) {
    const x = 146 + i
    const lane = i < 6
    const end = lane ? 108 : i > 12 ? 15 : 9
    const n = Math.ceil(end - curb(x))
    const at = (u: number, j: number) => vertex(u, curb(u) + ((end - curb(u)) * j) / n, 0.116)
    for (let j = 0; j < n; j++) {
      const tone =
        i === 0 || i === 5
          ? 0x716559
          : lane
            ? (i + j) % 3
              ? 0xb99e79
              : 0xb69b76
            : j < 3 || i > 12
              ? 0x948e84
              : 0x918982
      g.quad(at(x, j), at(x + 1, j), at(x + 1, j + 1), at(x, j + 1), tone)
      const a = lane ? 1080 + i * 4 : 3000 + i
      const b = lane ? j * 8 : j
      const c = lane ? a + 4 : a + 1
      const d = lane ? b + 8 : b + 1
      g.uv.splice(-8, 8, a, b, c, b, c, d, a, d)
    }
  }
  if (!near) return
  for (const [u, v] of canopy) {
    if (v < -2.4) continue
    for (let j = 0; j < 12; j++) {
      const rim = (k: number, r: number) =>
        vertex(u + Math.cos((k * Math.PI) / 6) * r, v + Math.sin((k * Math.PI) / 6) * r, 0.079)
      g.quad(rim(j, 0), rim(j, 0.685), rim(j + 1, 0.685), rim(j + 1, 0.01), 0x4c4639)
      g.quad(rim(j, 0.668), rim(j, 0.752), rim(j + 1, 0.752), rim(j + 1, 0.668), 0x6e6551)
    }
  }
  const box = (c: number, u: number, v: number, h: number, w: number, H: number, d: number, angle = 0) =>
    g.box(c, ...vertex(u, v, h), w, H, d, angle - rotation)
  // Book return by the west entrance, with two shaded slots.
  box(0x4b504d, 101.72, 38.74, 0.638, 1.45, 1.24, 0.86)
  box(0x737d79, 101.72, 38.74, 1.29, 1.54, 0.105, 0.94)
  for (const u of [101.37, 102.07]) {
    box(0x171d1d, u, 38.29, 1.058, 0.563, 0.13, 0.04)
    box(0xabb2ad, u, 38.23, 1.144, 0.61, 0.033, 0.16)
    box(0x878f89, u, 38.295, 0.469, 0.592, 0.647, 0.03)
  }
  for (const [i, [u, v]] of studyTables.entries()) {
    g.cyl(0x53605b, ...vertex(u, v, 0.416), 0.071, 0.891, 0, 0, 8)
    g.cyl(0x7d847a, ...vertex(u, v, 0.84), 0.681, 0.079, 0, 0, 24)
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3 + i * 0.82
      const x = u + Math.sin(a) * 0.924,
        z = v + Math.cos(a) * 0.924
      box(iron, x, z, 0.477, 0.458, 0.058, 0.42, a)
      for (const side of [-1, 1]) {
        for (const end of [-1, 1])
          box(
            iron,
            x + side * 0.193 * Math.cos(a) + end * 0.161 * Math.sin(a),
            z - side * 0.193 * Math.sin(a) + end * 0.161 * Math.cos(a),
            0.256,
            0.039,
            0.51,
            0.039,
            a
          )
        box(
          iron,
          x + side * 0.21 * Math.cos(a) + 0.19 * Math.sin(a),
          z - side * 0.21 * Math.sin(a) + 0.19 * Math.cos(a),
          0.71,
          0.036,
          0.47,
          0.036,
          a
        )
      }
      for (const y of [0.72, 0.84, 0.94])
        box(0x7a624a, x + 0.19 * Math.sin(a), z + 0.19 * Math.cos(a), y, 0.45, 0.074, 0.037, a)
    }
    if (i % 2) continue
    g.cyl(0x514e45, ...vertex(u, v, 1.72), 0.035, 1.96, 0, 0, 8)
    const rim = (k: number, d: number, h: number): V => {
      const a = (k * Math.PI) / 5
      const [x, y, z] = vertex(u, v, h)
      return [x + Math.sin(a) * d, y, z + Math.cos(a) * d]
    }
    for (let k = 0; k < 10; k++) {
      const tone = k % 2 ? 0xb9683c : 0xc37b4a
      g.quad(
        rim(k, 0.04, 2.72),
        rim(k + 1, 0.04, 2.72),
        rim(k + 1, 1.469, 2.23),
        rim(k, 1.469, 2.23),
        tone
      )
      g.quad(
        rim(k, 1.469, 2.23),
        rim(k + 1, 1.469, 2.23),
        rim(k + 1, 1.469, 2.127),
        rim(k, 1.469, 2.127),
        tone
      )
    }
  }
  for (const u of bollards) {
    const x = vertex(u, 32.3)
    g.cyl(iron, x[0], x[1] + 0.441, x[2], 0.105, 0.884, 0, 0, 9)
    g.cyl(0xd1bd9c, x[0], x[1] + 0.786, x[2], 0.112, 0.056, 0, 0, 9)
  }
  for (const [u, v] of lamps) {
    const x = vertex(u, v)
    g.cyl(iron, x[0], x[1] + 1.91, x[2], 0.081, 3.97, 0, 0, 9)
    g.cyl(iron, x[0], x[1] + 0.36, x[2], 0.178, 0.73, 0, 0, 10)
    ;(night ?? g).oval(0xf5e6c3, x[0], x[1] + 4.16, x[2], 0.228, 0.336, 0.228)
    g.cyl(iron, x[0], x[1] + 4.432, x[2], 0.181, 0.084, 0, 0, 10)
  }
}
