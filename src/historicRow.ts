import { ShapeUtils, Vector2 } from 'three'
import { random, hash, type Batch, type V } from './mesh'
import type { Point, Building } from './world'

// Approximate party walls and frontage proportions, in metres along the
// surveyed north frontage, from the two East Sixth studies in tests/views.
// The strips share the original footprint and the highest roof datum.
// Neither row has a lobby, observation deck or playable roof.
type Treatment =
  'limestone' | 'graphite' | 'azure' | 'buff' | 'awning' | 'iron' | 'arcade' | 'terra' | 'slate' | 'porch'
type Section = [number, number, number, Treatment, number]
const sections: Record<string, Section[]> = {
  '734425': [
    [0, 5.86, 0xc6ab81, 'limestone', 5],
    [6.96, 5.05, 0x474242, 'graphite', 2],
    [12.11, 9.24, 0x468cc0, 'azure', 4],
    [23.63, 5.08, 0xbb967a, 'buff', 2],
    [30.96, 4.68, 0xba9169, 'awning', 2],
    [38.34, 5.35, 0x855042, 'iron', 2],
  ],
  '641304': [
    [-12.74, 7.91, 0xcda594, 'porch', 3],
    [-5.55, 6.31, 0x965140, 'terra', 2],
    [0, 7.79, 0xb89b79, 'porch', 4],
    [12.95, 6.25, 0xb79972, 'buff', 4],
    [22.73, 7.18, 0xbaa17d, 'limestone', 4],
    [31.88, 5.96, 0xbda581, 'buff', 3],
    [37.16, 9.15, 0x77a0b8, 'slate', 3],
    [42.16, 8.77, 0x393637, 'graphite', 2],
    [50.42, 7.79, 0xdcc5a0, 'arcade', 4],
    [61.27, 6.44, 0x947c6a, 'iron', 1],
  ],
}

export function customFront(id: string) {
  return !!sections[id]
}

type Plane = (x: number, y: number, out: number) => V
const dark = 0x222529,
  cream = 0xf0dfbf,
  bronze = 0x6c573e,
  shadow = 0x413b39

// Clip triangles and wall segments by the same vertical planes so the
// stepped parapets remain sealed even where rear wings turn a corner.
export function historicRow(
  b: Building,
  base: number,
  ground: (x: number, z: number) => number,
  g: Batch
): boolean {
  const sectionsForRow = sections[b.id]
  if (!sectionsForRow) return false
  const index = b.id === '734425' ? 9 : 8
  const [x, z] = b.p[index],
    [X, Z] = b.p[index + 1]
  const len = Math.hypot(X - x, Z - z),
    u = (X - x) / len,
    v = (Z - z) / len
  const heading = -Math.atan2(v, u)
  const at: Plane = (a, y, d) => [x + u * a - v * d, y, z + v * a + u * d]
  const local: Point[] = b.p.map(([a, c]) => [(a - x) * u + (c - z) * v, (c - z) * u - (a - x) * v])
  const triangles = ShapeUtils.triangulateShape(
    local.map((p) => new Vector2(...p)),
    []
  )
  const end = Math.max(...local.map((p) => p[0]))
  function cross(a: Point, c: Point, t: number): Point {
    return [t, a[1] + ((c[1] - a[1]) * (t - a[0])) / (c[0] - a[0])]
  }
  function clip(poly: Point[], t: number, s: number) {
    const result: Point[] = []
    for (let j = 0; j < poly.length; j++) {
      const a = poly[j],
        c = poly[(j + 1) % poly.length]
      if (s * (a[0] - t) >= 0) result.push(a)
      if ((a[0] - t) * (c[0] - t) < 0) result.push(cross(a, c, t))
    }
    return result
  }
  const yAt = (a: Point) => {
    const [xx, , zz] = at(a[0], 0, a[1])
    return ground(xx, zz)
  }
  for (const [i, [start, height, color, style, n]] of sectionsForRow.entries()) {
    const lo = i === 0 ? -100 : start,
      hi = sectionsForRow[i + 1]?.[0] ?? 100
    const stop = Math.min(end, hi)
    const roof = base + Math.min(b.h, height)
    const side = style === 'azure' ? 0xbb6751 : color
    const wall = (a: Point, c: Point, bottom: number, tint: number) => {
      if (roof <= bottom || Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.001) return
      g.quad(
        at(a[0], bottom, a[1]),
        at(c[0], bottom, c[1]),
        at(c[0], roof, c[1]),
        at(a[0], roof, a[1]),
        tint,
        1,
        1,
        0.71
      )
    }
    for (const triangle of triangles) {
      const face = clip(
        clip(
          triangle.map((j) => local[j]),
          lo,
          1
        ),
        hi,
        -1
      )
      if (face.length < 3) continue
      g.cap(
        face.map(([a, d]) => [x + u * a - v * d, z + v * a + u * d]),
        roof,
        0x988d80
      )
      for (let j = 0; j < face.length; j++) {
        const a = face[j],
          c = face[(j + 1) % face.length]
        if (a[0] === lo && c[0] === lo && i > 0) wall(a, c, base + sectionsForRow[i - 1][1], side)
        if (a[0] === hi && c[0] === hi && i + 1 < sectionsForRow.length)
          wall(a, c, base + sectionsForRow[i + 1][1], side)
      }
    }
    for (let j = 0; j < local.length; j++) {
      let a = local[j],
        c = local[(j + 1) % local.length]
      if (a[0] > c[0]) [a, c] = [c, a]
      if (a[0] >= hi || c[0] < lo) continue
      if (a[0] < lo) a = cross(a, c, lo)
      if (c[0] > hi) c = cross(a, c, hi)
      wall(a, c, Math.min(yAt(a), yAt(c), base) - 1, color)
    }
    const out = index === 9 ? 0 : [0.027, 1.753, 0, 0, 0, 0, 0, -1.66, -0.3, -2.965][i]
    const center = (start + stop) / 2
    const grade = yAt([center, out])
    const frame: Plane = (a, y, d) => at(center + a, grade + y, d + out)
    front(g, frame, heading, (stop - start) / 2, roof - grade, color, style, n, hash(b.id + '-' + i))
    // Exposed returns of the upper storeys. Local depth runs back from
    // Sixth. End all coping, vents and pipes just below the original datum.
    if (style === 'azure' || style === 'slate' || style === 'arcade') {
      const blue = style === 'azure'
      const depth = blue ? 23.32 : style === 'slate' ? 1.63 : 2.52
      const foot = blue ? base + 5.1 : grade + 0.18
      const point = (d: number, y: number, h: number) => at(stop + h, y, out - d)
      const strip = (a: number, b: number, y: number, Y: number, h: number, c: number) =>
        g.quad(point(a, y, h), point(b, y, h), point(b, Y, h), point(a, Y, h), c)
      const coping = blue ? 0xe6aa84 : style === 'slate' ? 0x9db5bc : 0xd1b89a
      strip(0, depth, roof - 0.29, roof - 0.027, 0.034, coping)
      strip(0, depth, roof - 0.47, roof - 0.292, 0.037, blue ? 0x90523d : shadow)
      strip(0, depth, foot, foot + 0.45, 0.038, blue ? 0x9f5545 : 0x76685c)
      const n = blue ? 5 : 1
      for (let j = 0; j < n; j++) {
        const d = 0.21 + ((depth - 0.37) * j) / n
        strip(d - 0.082, d + 0.152, foot + 0.46, roof - 0.48, 0.042, blue ? 0xad5d47 : coping)
        strip(d - 0.064, d + 0.056, foot + 0.46, roof - 0.48, 0.055, coping)
      }
      if (blue) {
        // Short lengths of uneven mortar and weathering, avoiding a full
        // brick tessellation on a narrow receding face.
        for (let k = 0; k < 17; k++) {
          const d = 0.73 + ((k * 3.16) % 8)
          strip(
            d,
            d + 0.47 + (k % 4) * 0.423,
            foot + 0.52 + k * 0.18,
            foot + 0.56 + k * 0.18,
            0.035,
            0xa25745
          )
        }
        for (const d of [4.43, 9.16, 13.37]) {
          strip(d - 0.45, d + 0.45, roof - 2.18, roof - 0.99, 0.051, 0x815144)
          strip(d - 0.366, d + 0.366, roof - 2.071, roof - 1.09, 0.071, 0x494340)
          for (let r = 0; r < 5; r++)
            strip(d - 0.34, d + 0.34, roof - 1.24 - 0.174 * r, roof - 1.18 - 0.174 * r, 0.086, 0x85776c)
        }
      } else {
        for (let j = 0; j < 3; j++) {
          const y = foot + 1.11 + 0.85 * j
          strip(0.57, depth - 0.17, y, y + 0.766, 0.054, [0x774648, 0xceb68b, 0x456371][j])
          strip(0.67, depth - 0.27, y + 0.545, y + 0.669, 0.072, j === 1 ? dark : cream)
          strip(0.67, depth - 0.46, y + 0.21, y + 0.306, 0.072, j === 1 ? dark : cream)
        }
      }
      g.cyl(
        0x837b6f,
        ...point(depth - 0.257, (roof + foot) / 2, 0.118),
        0.091,
        roof - foot - 0.1,
        0,
        0,
        8
      )
    }
  }
  return true
}

function front(
  g: Batch,
  at: Plane,
  yaw: number,
  w: number,
  h: number,
  paint: number,
  style: Treatment,
  n: number,
  seed: number
) {
  const rng = random(seed)
  const blue = style === 'azure',
    black = style === 'graphite',
    slate = style === 'slate'
  const stone = style === 'limestone' || style === 'buff' || style === 'arcade'
  const upper = blue || slate || style === 'porch'
  const trim = blue ? 0xffd096 : slate ? 0x9bb8c7 : black ? 0x625956 : stone ? 0xd9bd96 : 0x926b53
  const panel = (
    a: number,
    b: number,
    low: number,
    high: number,
    d: number,
    color: number,
    shade = 1
  ) => {
    g.quad(at(a, low, d), at(b, low, d), at(b, high, d), at(a, high, d), color, 1, 1, shade)
  }
  const bar = (x: number, y: number, d: number, width: number, rise: number, depth: number, c: number) =>
    g.box(c, ...at(x, y, d), width, rise, depth, yaw)
  const top = upper ? h * 0.496 : h - 0.87
  const step = (2 * w - 0.45) / n
  panel(-w, w, -0.68, h - 0.03, 0.038, paint, 0.76)
  panel(-w, w, -0.47, 0.39, 0.069, black ? dark : bronze)
  if (stone) {
    // Broken courses of warm limestone. Unequal lengths keep joints staggered.
    for (let y = 0.41; y < h - 0.28; y += 0.249) {
      for (let a = -w + 0.015; a < w - 0.18;) {
        const width = Math.min(w - 0.014 - a, 0.28 + rng() * 0.64)
        const factor = 0.865 + rng() * 0.268
        const c =
          (((paint >> 16) * factor) << 16) +
          ((((paint >> 8) & 255) * factor) << 8) +
          Math.floor((paint & 255) * factor)
        panel(a, a + width - 0.015, y, y + 0.231, 0.054, c, 0.89)
        a += width
      }
    }
  }
  if (blue) {
    // Original flat painted color panels, no depiction of a tenant mural.
    panel(-w, w, 0.48, top - 0.43, 0.071, 0x2474a4)
    panel(-w, w, top - 0.4, top - 0.09, 0.079, 0x3c5695)
    for (const sign of [-1, 1]) {
      const a = sign * (w - 0.52)
      panel(a - 0.45, a + 0.45, 0.1, h - 0.21, 0.084, 0x3c7699)
      panel(a - 0.185, a + 0.185, 0.8, h - 0.61, 0.097, 0x85bbcc)
    }
    bar(0, h - 0.124, 0.213, 2 * w, 0.203, 0.48, 0xe59b74)
    bar(0, h - 0.354, 0.167, 2 * w, 0.103, 0.313, 0x874c3c)
  } else {
    bar(0, h - 0.167, 0.123, 2 * w, 0.205, 0.461, trim)
    bar(0, h - 0.323, 0.088, 2 * w, 0.109, 0.337, shadow)
    if (style === 'limestone') {
      bar(0, h - 0.068, 0.033, w * 0.86, 0.891, 0.383, paint)
      for (let j = 0; j < 4; j++) {
        const width = w * (1.44 - j * 0.309)
        bar(0, h - 0.26 + j * 0.203, 0.082, width, 0.298, 0.401, paint)
        bar(0, h - 0.1 + j * 0.203, 0.142, width + 0.193, 0.089, 0.508, trim)
      }
    } else if (black || slate) {
      for (let i = 0; i < 2 * n + 1; i++)
        bar((i / n - 1) * (w - 0.137), h - 0.529, 0.126, 0.19, 0.37, 0.376, trim)
      bar(0, h - 0.748, 0.137, 2 * w, 0.104, 0.379, trim)
    }
  }
  const opening = (
    x: number,
    r: number,
    low: number,
    high: number,
    arch: number,
    edge: number,
    upperWindow = false
  ) => {
    const join = high - arch * r
    const warm = rng() < (upperWindow ? 0.23 : 0.52)
    const glass = upperWindow ? (warm ? 0xad896b : 0x7a99ab) : warm ? 0x92765d : 0x657b82
    panel(x - r - 0.059, x + r + 0.059, low - 0.055, join, 0.108, shadow)
    panel(x - r, x + r, low, join, 0.125, glass, 0.35)
    // Static reflections are broken at the center mullion. The changing
    // sill line suggests the opposite block, with shaded interiors below.
    const apron = low + (join - low) * (0.34 + 0.13 * rng())
    const c = warm ? 0xa19781 : 0x98adb2
    for (const s of [-1, 1]) {
      const a = x + s * 0.029,
        b = x + s * (r - 0.04)
      const h0 = apron + rng() * 0.23,
        h1 = h0 + s * 0.153
      g.quad(
        at(a, h0, 0.133),
        at(b, h1, 0.133),
        at(b, join - 0.487, 0.133),
        at(a, join - 0.487, 0.133),
        c,
        1,
        1,
        0.59
      )
      const dx = x + s * r * (0.44 + rng() * 0.31)
      panel(dx - 0.035, dx + 0.029, h0 + 0.085, join - 0.531, 0.142, warm ? 0x796558 : 0x596672)
    }
    if (upperWindow) {
      const y = join - 0.48 - 0.49 * rng()
      panel(x - r, x + r, y, join - 0.077, 0.143, warm ? 0xc9ab84 : 0x93a2a8)
      panel(x - r, x + r, y - 0.071, y, 0.148, shadow)
      panel(x - r, x + r, low + 0.41, low + 0.506, 0.148, edge)
    } else {
      const shelf = Math.min(1.16, apron - 0.073)
      panel(x - r, x + r, shelf - 0.17, shelf, 0.142, 0x544334)
      if (warm) {
        const d = x - r * 0.45
        panel(d - 0.019, d + 0.019, join - 0.945, join - 0.49, 0.147, shadow)
        g.quad(
          at(d - 0.19, join - 1.063, 0.152),
          at(d + 0.19, join - 1.063, 0.152),
          at(d + 0.058, join - 0.904, 0.152),
          at(d - 0.058, join - 0.904, 0.152),
          0xc08c4a
        )
        panel(d - 0.152, d + 0.152, join - 1.118, join - 1.063, 0.156, 0xffdfa3)
      } else {
        for (let j = 0; j < 3; j++) {
          const a = x - r * 0.72 + j * r * 0.19
          panel(a, a + 0.089, shelf, shelf + 0.124 + 0.179 * rng(), 0.147, j === 1 ? 0x859376 : 0x876249)
        }
      }
    }
    if (arch) {
      const arc = (k: number, R: number, d: number) =>
        at(x + Math.cos((k * Math.PI) / 12) * R, join + Math.sin((k * Math.PI) / 12) * R * arch, d)
      for (let j = 0; j < 12; j++) {
        const a = x + r * Math.cos(((j + 1) * Math.PI) / 12),
          b = x + r * Math.cos((j * Math.PI) / 12)
        g.quad(at(a, join, 0.125), at(b, join, 0.125), arc(j, r, 0.125), arc(j + 1, r, 0.125), glass)
        const R = blue ? r + 0.178 : r + 0.143
        g.quad(arc(j, r, 0.171), arc(j, R, 0.171), arc(j + 1, R, 0.171), arc(j + 1, r, 0.171), edge)
        if (blue)
          g.quad(
            arc(j, R, 0.166),
            arc(j, R + 0.13, 0.166),
            arc(j + 1, R + 0.13, 0.166),
            arc(j + 1, R, 0.166),
            0xb14a36
          )
      }
      if (!blue) panel(x - 0.089, x + 0.089, high - 0.103, high + 0.19, 0.197, trim)
    }
    for (const s of [-1, 1]) {
      const dx = x + s * (r + 0.046)
      panel(dx - 0.055, dx + 0.055, low, join, 0.166, edge)
      panel(dx - 0.13, dx + 0.13, join - 0.089, join + 0.051, 0.186, edge)
    }
    panel(x - r, x + r, join - 0.49, join - 0.071, 0.135, upperWindow ? 0x829397 : 0x655d59)
    panel(x - r, x + r, join - 0.069, join + 0.031, 0.145, edge)
    panel(x - 0.043, x + 0.043, low, join, 0.158, edge)
    if (upperWindow) bar(x, low - 0.071, 0.146, 2 * r + 0.328, 0.139, 0.372, trim)
    else {
      panel(x - r, x + r, 0.39, 0.51, 0.141, edge)
      panel(x + 0.096, x + 0.152, 1.03, 1.64, 0.184, 0xafae9f)
      if (style === 'arcade' || slate) {
        for (let j = 0; j < 3; j++) {
          const a = x - r + 0.08 + (j * (2 * r - 0.14)) / 3
          const palette = [0x928173, 0x663735, 0x4a5e73, 0xad9c66]
          panel(a, a + r * 0.51, 0.665, 1.311, 0.185, palette[Math.floor(rng() * 4)])
          panel(a + 0.038, a + r * 0.458, 1.148, 1.226, 0.199, cream)
        }
      }
    }
  }
  for (let j = 0; j < n; j++) {
    const x = -w + 0.225 + (j + 0.5) * step
    const arched = blue || style === 'arcade' || style === 'limestone'
    const r = step * (blue ? 0.34 : style === 'buff' ? 0.303 : arched ? 0.38 : 0.409)
    opening(
      x,
      r,
      0.097,
      top - 0.24,
      arched ? (blue ? 0.85 : 1) : 0,
      blue ? 0xe8b475 : style === 'limestone' ? 0x567697 : dark
    )
    if (upper)
      opening(
        x,
        step * (blue ? 0.226 : 0.253),
        top + 0.48,
        h - (slate ? 0.99 : 0.78),
        blue || slate ? 0.49 : 0,
        slate ? 0x425769 : shadow,
        true
      )
    if (style === 'awning' || style === 'iron') {
      for (let k = 0; k < 10; k++) panel(x - r, x + r, 0.59 + 0.22 * k, 0.627 + 0.22 * k, 0.175, 0x343636)
    }
  }
  if (upper && !blue) {
    bar(0, top + 0.033, 0.184, 2 * w, 0.19, 0.54, trim)
    bar(0, top - 0.13, 0.18, 2 * w, 0.105, 0.464, dark)
  }
  if (style === 'awning' || style === 'terra' || style === 'buff' || style === 'porch') {
    const c =
      style === 'awning'
        ? 0x28493e
        : style === 'terra'
          ? 0x993e2e
          : style === 'porch'
            ? 0xb05f34
            : 0x513b38
    const y = Math.min(3.62, top - 0.15)
    const reach = style === 'buff' ? 0.838 : 1.55
    g.quad(at(-w, y, 0.177), at(-w, y - 0.483, reach), at(w, y - 0.483, reach), at(w, y, 0.177), c)
    panel(-w, w, y - 0.701, y - 0.478, reach, c)
    for (const s of [-1, 1]) bar(s * (w - 0.102), y - 0.548, reach * 0.5, 0.084, 0.113, reach, shadow)
  }
  if (black || slate || style === 'buff') {
    const side = slate ? 1 : -1,
      x = (w - 0.48) * side,
      y = Math.min(h - 1.31, 4.492)
    const fascia = black ? dark : slate ? 0x42627d : 0x3c3939
    bar(x, y, 0.92, 0.11, 0.09, 1.72, dark)
    bar(x, y - 0.716, 1.19, 0.21, 1.31, 1.22, cream)
    bar(x, y - 0.716, 1.19, 0.241, 1.153, 1.08, fascia)
    // Double-sided, unlettered prints on the two narrow sign faces.
    for (const s of [-1, 1]) {
      const mark = (u: number, v: number, d = 0.15) => at(x + s * d, y - 0.716 + v, 1.19 + u)
      const line = (a: number, b: number, low: number, hi: number, color: number) => {
        g.quad(mark(a, low), mark(b, low), mark(b, hi), mark(a, hi), color)
      }
      const accent = slate ? 0xe4a65f : black ? 0xae5851 : 0x7cb2bb
      line(-0.484, 0.484, 0.408, 0.477, cream)
      line(-0.484, 0.223, -0.468, -0.428, cream)
      line(-0.484, 0.393, -0.388, -0.355, cream)
      for (let i = 0; i < 6; i++) {
        const a = -0.41 + i * 0.139
        const h = 0.216 + 0.072 * Math.sin(seed + i * 2.4)
        g.quad(
          mark(a - 0.063, -0.249, 0.163),
          mark(a + 0.041, -0.249, 0.163),
          mark(a + 0.172, h, 0.163),
          mark(a + 0.074, h, 0.163),
          i === 2 || i === 5 ? cream : accent
        )
      }
    }
    if (slate) {
      g.box(trim, ...at(x, y - 0.716, 1.19), 0.271, 0.527, 0.527, yaw, 0.785)
      g.box(cream, ...at(x, y - 0.716, 1.19), 0.285, 0.206, 0.206, yaw, 0.785)
    } else {
      for (let j = 0; j < 3; j++)
        bar(x, y - 0.501 - 0.193 * j, 1.19, 0.274, j === 1 ? 0.076 : 0.038, j === 1 ? 0.74 : 0.477, trim)
    }
  }
  if (black && h > 7.4) {
    bar(0, 4.48, 0.71, 2 * w, 0.24, 1.49, dark)
    for (let j = 0; j < 18; j++) bar((j / 17 - 0.5) * w * 1.94, 5.05, 1.324, 0.057, 1.036, 0.071, dark)
    bar(0, 5.55, 1.324, 2 * w, 0.087, 0.105, shadow)
  }
}
