import { capitolPoint } from './capitolPlan'
import { Batch, type V, random } from './mesh'
import type { Building } from './world'
import { cx, cz, radius, ring, collar, pavilionTop, houses } from './extensionPlan'
import data from './data/gardens.json'

type Ground = (x: number, z: number) => number
const granite = 0xbc8b76,
  trim = 0xe1b395,
  iron = 0x384640
const tau = Math.PI * 2
export function northCourt(ground: Ground) {
  const g = new Batch()
  const rim = ground(cx, cz)
  // The 2017 flight resolves the central drain, the lower balcony and
  // the plaza as three distinct surfaces. Work in metres above the lake.
  const gallery = 29.96
  const at = (a: number, r: number, h: number): V => [cx + Math.sin(a) * r, h, cz + Math.cos(a) * r]
  const strip = (a: number, b: number, r: number, h: number, R: number, H: number, c: number) =>
    g.quad(at(a, r, h), at(a, R, H), at(b, R, H), at(b, r, h), c)
  const arc = (r: number, h: number, R: number, H: number, color: number, n = 80) => {
    for (let i = 0; i < n; i++) strip((i * tau) / n, ((i + 1) * tau) / n, r, h, R, H, color)
  }
  const bronze = 0xa57841,
    charcoal = 0x493b34,
    pale = 0xe1c2a4
  const floor = (r: number) => 25.518 + 0.0179 * r
  g.cap(ring(0.18), floor(0.18), 0x493b34)
  // Polished paving rises gently outwards from the star drain.
  let edge = 0.18
  for (const [r, tint] of [
    [0.73, 0xa06b53],
    [1.82, 0xc18e73],
    [1.92, bronze],
    [2.02, charcoal],
    [2.78, pale],
    [2.85, bronze],
    [2.96, 0x62453a],
    [5.6, 0xb9856f],
    [5.78, pale],
    [6.37, 0xab7864],
    [6.48, charcoal],
    [6.66, pale],
    [radius + 0.08, 0x876455],
  ]) {
    for (let i = 0; i < 80; i++) {
      const a = (tau * i) / 80,
        b = a + tau / 80
      strip(a, b, edge, floor(edge), r, floor(r), tint)
      if (r > 2.96 && i % 2 === 0)
        strip(a, a + 0.0026, edge, floor(edge) + 0.006, r, floor(r) + 0.006, 0x714f42)
    }
    edge = r
  }
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI,
      b = a + Math.PI / 5
    const u = at(a, i % 2 ? 0.71 : 1.77, 25.57)
    const v = at(b, i % 2 ? 1.77 : 0.71, 25.57)
    const k = g.pos.length / 3
    for (const p of [u, v, at(0, 0, 25.55)]) g.vertex(...p, i % 2 ? 0x896337 : 0xbb925a)
    g.idx.push(k, k + 1, k + 2)
    const l = at(a, i % 2 ? 0.59 : 1.5, 25.585),
      m = at(b, i % 2 ? 1.5 : 0.59, 25.585)
    g.quad(l, m, at(b, 0.085, 25.585), at(a, 0.085, 25.585), charcoal)
  }
  g.cap(ring(0.14), 25.59, 0x231f18)
  // Bronze letters set tangentially into the cream ring.
  const forms = [
    [
      [0, 1, 1, 1],
      [0.5, 1, 0.5, 0],
    ],
    [
      [0, 1, 1, 1],
      [0, 1, 0, 0],
      [0, 0.5, 0.82, 0.5],
      [0, 0, 1, 0],
    ],
    [
      [0, 0, 1, 1],
      [0, 1, 1, 0],
    ],
    [
      [0, 0, 0.5, 1],
      [0.5, 1, 1, 0],
      [0.21, 0.4, 0.79, 0.4],
    ],
    [
      [0, 1, 1, 1],
      [0, 1, 0, 0.5],
      [0, 0.5, 1, 0.5],
      [1, 0.5, 1, 0],
      [0, 0, 1, 0],
    ],
  ]
  forms.forEach((glyph, i) => {
    const a = Math.PI - (tau * i) / 5
    const point = (x: number, y: number): V => {
      const r = 2.4 + (y - 0.5) * 0.53,
        u = (x - 0.5) * 0.43
      return [cx + Math.sin(a) * r - Math.cos(a) * u, 25.59, cz + Math.cos(a) * r + Math.sin(a) * u]
    }
    for (const [x, z, X, Z] of glyph) {
      const u = (Z - z) * 0.078,
        v = (x - X) * 0.061
      g.quad(point(x - u, z - v), point(X - u, Z - v), point(X + u, Z + v), point(x + u, z + v), 0x80512e)
    }
  })
  arc(radius, floor(radius), radius, rim, 0x3d5152)
  // Recessed glass in two galleries above the circular balcony.
  const mid = gallery + (rim - gallery) * 0.5
  for (const [base, top] of [
    [floor(radius), gallery],
    [gallery, mid],
    [mid, rim],
  ]) {
    const h = top - base
    for (let i = 0; i < 20; i++) {
      const a = (tau * i) / 20
      g.box(granite, ...at(a, radius - 0.1, base + h / 2), 0.59, h, 0.49, a)
      for (const [y, w] of [
        [base + 0.18, 0.78],
        [top - 0.27, 0.9],
      ])
        g.box(trim, ...at(a, radius - 0.19, y), w, 0.34, 0.52, a)
      for (let d = 1; d < 4; d++) {
        const b = a + (d * tau) / 80
        g.box(iron, ...at(b, radius - 0.048, base + h * 0.5), 0.074, h - 0.3, 0.13, b)
      }
    }
    arc(radius - 0.13, base, radius - 0.13, base + 0.18, granite)
    arc(radius - 0.13, base + 0.18, radius, base + 0.18, trim)
    arc(radius - 0.08, base + h * 0.68, radius - 0.08, base + h * 0.71, iron)
    arc(radius - 0.09, base + h * 0.71, radius - 0.09, top - 0.28, 0x809698)
    arc(radius - 0.35, top - 0.39, radius - 0.35, top - 0.1, granite)
    arc(radius - 0.35, top - 0.1, radius, top - 0.1, pale)
  }
  const balcony = 7.07
  arc(balcony + 0.08, gallery, radius, gallery, 0xc9a38b)
  arc(balcony, gallery - 0.46, radius, gallery - 0.46, 0x775642)
  arc(balcony, gallery - 0.46, balcony, gallery, granite)
  arc(balcony - 0.05, gallery - 0.16, balcony - 0.05, gallery, trim)
  arc(balcony - 0.05, gallery, balcony + 0.08, gallery, trim)
  for (let i = 0; i < 240; i++) {
    const major = i % 12 === 0,
      a = (i * tau) / 240
    g.box(iron, ...at(a, 7.19, gallery + 0.527), major ? 0.116 : 0.036, 1.06, major ? 0.116 : 0.038, a)
  }
  for (const y of [0.12, 0.88, 1.04]) {
    const h = gallery + y
    arc(7.15, h - 0.04, 7.15, h + 0.02, iron)
    arc(7.15, h + 0.02, 7.23, h + 0.02, iron)
    arc(7.23, h + 0.02, 7.23, h - 0.04, iron)
  }
  // Carry the circular terrace across the cut in the 10 m raster. Follow
  // the adjacent ground outside the flat inner landing.
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80,
      b = ((i + 1) * tau) / 80
    const edge = (u: number, r: number): V => {
      const [x, , z] = at(u, r, 0)
      return [x, ground(x, z) + 0.046, z]
    }
    for (const [r, R, color] of [
      [radius - 0.32, 9.93, trim],
      [9.93, 10.13, granite],
      [10.13, 13.72, 0xc3ac99],
      [13.72, 14.05, granite],
      [14.05, 17, 0xb9ac9b],
      [17, 21.5, 0xb9ac9b],
      [21.5, 22.2, 0xaf9782],
    ]) {
      g.quad(edge(a, r), edge(a, R), edge(b, R), edge(b, r), color, 1, 1, 1 - (i % 5) * 0.012)
    }
    const toe = (u: number): V => {
      const [x, y, z] = edge(u, 22.2)
      return [x, y - 0.2, z]
    }
    g.quad(edge(a, 22.2), toe(a), toe(b), edge(b, 22.2), 0xaf9782)
    if (i % 4 === 0) g.box(iron, ...at(a, 9.44, rim + 0.68), 0.124, 1.24, 0.124, a)
    for (let j = 0; j < 4; j++)
      g.box(iron, ...at(a + (tau * j) / 320, 9.44, rim + 0.63), 0.037, 0.97, 0.037, a)
  }
  // Raised pink granite collar along the upper terrace.
  arc(8.86, rim + 0.02, 8.86, rim + 0.24, granite)
  arc(8.86, rim + 0.24, collar, rim + 0.24, pale)
  arc(collar, rim + 0.24, collar, rim + 0.02, granite)
  for (const y of [0.29, 0.39, 1.07, 1.21]) {
    arc(9.4, rim + y, 9.4, rim + y + 0.065, iron)
    arc(9.4, rim + y + 0.065, 9.49, rim + y + 0.065, iron)
    arc(9.49, rim + y + 0.065, 9.49, rim + y, iron)
  }
  arc(radius - 0.32, rim - 0.16, radius - 0.32, rim + 0.046, granite)
  return g
}

// Two axial skylights and three pairs of lateral light courts. Short
// separate glass panes allow the frames to follow the surrounding grade.
export function lightCourts(g: Batch, ground: Ground) {
  const rng = random(32301)
  for (const c of data.courts) {
    const [a, b, d, e] = c.p
    const long = Math.hypot(e[0] - a[0], e[1] - a[1])
    const n = Math.ceil(long / 1.56)
    function line(s: number, t: number, h: number): V {
      const x = (a[0] * (1 - s) + e[0] * s) * (1 - t) + (b[0] * (1 - s) + d[0] * s) * t
      const z = (a[1] * (1 - s) + e[1] * s) * (1 - t) + (b[1] * (1 - s) + d[1] * s) * t
      return [x, ground(x, z) + h, z]
    }
    const axial = c.id === 93135773 || c.id === 269078410
    const peak = c.id === 269078410 ? 0.94 : axial ? 1.94 : 1.54
    for (let i = 0; i < n; i++) {
      const l = i / n,
        r = (i + 1) / n
      for (const side of [0, 1]) {
        const edge = side === 0 ? 0.042 : 0.958
        g.quad(
          line(l, side, -0.1),
          line(l, side, 0.55),
          line(r, side, 0.55),
          line(r, side, -0.1),
          granite
        )
        g.quad(line(l, side, 0.55), line(l, edge, 0.55), line(r, edge, 0.55), line(r, side, 0.55), trim)
        const pane = [0x668a91, 0x537982, 0x456575, 0x5b8189][Math.floor(rng() * 4)]
        const top = (t: number) => edge + (0.5 - edge) * t
        const face = (x: number, t: number, h = 0) => line(x, top(t), 0.55 + (peak - 0.55) * t + h)
        g.quad(face(l, 0), face(l, 1), face(r, 1), face(r, 0), pane)
        for (const u of [l, r - 0.036 / n])
          g.quad(
            face(u, 0, 0.022),
            face(u, 1, 0.022),
            face(u + 0.036 / n, 1, 0.022),
            face(u + 0.036 / n, 0, 0.022),
            iron
          )
        for (const t of [0, 0.48, 0.962])
          g.quad(
            face(l, t, 0.036),
            face(l, t + 0.038, 0.036),
            face(r, t + 0.038, 0.036),
            face(r, t, 0.036),
            iron
          )
        if (i === 0 || i === n - 1) {
          const s = i === 0 ? 0 : 1
          g.quad(
            line(s, side, -0.09),
            line(s, side, 0.56),
            line(s, 0.5, peak),
            line(s, 0.5, -0.09),
            granite
          )
        }
      }
    }
  }
  // Planting stays at the edges of the glass. Leave the transverse paths
  // unobstructed and vary the flowering groups along each bed.
  const flowers = [0x9974a6, 0xf5cc59, 0xc95537, 0xf9e7ce]
  // Clipped yew around the northernmost light well and the seasonal
  // beds facing the mall. Scatter in local space inside the path loop.
  const place = (u: number, v: number, h: number): V => {
    const [x, z] = capitolPoint(u, v)
    return [x, ground(x, z) + h, z]
  }
  for (let j = 0; j < 45; j++) {
    const u = j < 10 ? j - 5.81 : j % 2 ? -5.02 : 2.39
    const v = j < 10 ? -175.86 : -175.16 + (j - 10) * 0.53
    const h = 1.33 + 0.1 * rng()
    g.box(0x3a5129, ...place(u, v, h / 2), 1.1, h, 1.36, -0.32)
    for (let i = 0; i < 5; i++)
      g.oval(
        i % 2 ? 0x465d2c : 0x54662f,
        ...place(u + rng() - 0.5, v + rng() - 0.5, h - 0.037),
        0.412,
        0.16,
        0.383,
        0,
        0,
        0,
        true
      )
  }
  // Arched blades fill the lower layer. Drifts of smaller composite
  // flowers share the same stems, with the tallest plants in the center.
  const leaves = [0x5d733b, 0x7a8a42, 0x405829, 0x8d994b, 0x546b35, 0x677c36]
  for (let i = 0; i < 1260; i++) {
    const a = rng() * tau,
      r = Math.sqrt(rng())
    const u = -1.41 + 8.54 * Math.sin(a) * r,
      v = -180.51 + 3.93 * Math.cos(a) * r
    const [x, y, z] = place(u, v, -0.052)
    const h = (0.52 + 0.41 * rng()) * (1.25 - 0.78 * r * r)
    const coarse = Math.sin(u * 2.67) + Math.sin(v * 3.23) < 0.3
    const n = coarse ? 9 : 14
    for (let j = 0; j < n; j++) {
      const angle = j * 2.4 + rng() * 0.67
      const c = Math.cos(angle),
        s = Math.sin(angle),
        w = coarse ? 0.048 : 0.019
      const rise = h * (0.57 + 0.46 * rng())
      const reach = 0.14 + 0.361 * rng()
      const tint = leaves[Math.floor(rng() * leaves.length)]
      const blade = (t: number, d: number): V => [
        x + c * reach * t - s * w * d,
        y + rise * (1.76 * t - 0.93 * t * t),
        z + s * reach * t + c * w * d,
      ]
      const b = blade(0.47, -0.89),
        k = blade(0.47, 0.89)
      g.quad(blade(0.03, -0.44), blade(0.03, 0.44), k, b, coarse ? 0x435525 : 0x536433)
      g.quad(b, k, blade(1, 0.043), blade(1, -0.043), tint)
    }
    if (!coarse || i % 3 === 0) continue
    const c = flowers[Math.floor(12 + u * 0.8 + v * 1.22 + 250) % 4]
    for (let j = 0; j < 3; j++) {
      const X = x + (rng() - 0.5) * 0.41,
        Z = z + (rng() - 0.5) * 0.41,
        H = y + h * (0.81 + 0.47 * rng())
      g.quad([x - 0.008, y, z], [x + 0.008, y, z], [X + 0.006, H, Z], [X - 0.006, H, Z], 0x536938)
      const radius = 0.029 + 0.035 * rng()
      const petal = (a: number, r: number, dy: number): V => [
        X + Math.cos(a) * r * radius,
        H + dy * radius,
        Z + Math.sin(a) * r * radius,
      ]
      const phase = rng() * tau
      for (let k = 0; k < 6; k++) {
        const t = phase + (k * tau) / 6
        g.quad(
          petal(t - 0.44, 0.12, 0),
          petal(t - 0.52, 0.91, 0.37),
          petal(t, 0.99, 0.64),
          petal(t + 0.52, 0.91, 0.46),
          c
        )
      }
      g.quad(
        petal(0, 0.36, 0.21),
        petal(1.57, 0.36, 0.21),
        petal(3.14, 0.36, 0.21),
        petal(4.71, 0.36, 0.21),
        0xf3b63d
      )
    }
  }
  for (const [j, c] of data.courts.entries()) {
    const [a, b, d, e] = c.p
    const axial = c.id === 93135773 || c.id === 269078410
    for (const [p, q, opposite] of [
      [a, e, b],
      [b, d, a],
    ]) {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1])
      const dx = (q[0] - p[0]) / L,
        dz = (q[1] - p[1]) / L
      const side = (opposite[0] - p[0]) * dz - (opposite[1] - p[1]) * dx > 0 ? -1 : 1
      const theta = -Math.atan2(dz, dx)
      const v = (l: number, w: number, h: number): V => {
        const x = p[0] + l * dx + side * w * dz,
          z = p[1] + l * dz - side * w * dx
        return [x, ground(x, z) + h, z]
      }
      const span = axial ? 1.43 : 0.62
      for (let k = 1; k < L - 1; k++) {
        g.box(0x695648, ...v(k, span / 2, 0.084), 1.03, 0.18, span, theta)
        g.box(0xb18b70, ...v(k, span, 0.12), 1.03, 0.25, 0.13, theta)
        if (axial) g.box(0x4a5c2d, ...v(k, 0.39, 0.37), 1.01, 0.59, 0.72, theta)
        for (let i = 0; i < 5; i++) {
          const l = k - 0.5 + rng(),
            w = (axial ? 0.84 : 0.1) + rng() * (axial ? 0.44 : 0.31),
            h = 0.21 + rng() * 0.24
          g.oval(rng() < 0.48 ? 0x536229 : 0x708339, ...v(l, w, h), 0.25, 0.17, 0.21, 0, 0, 0, true)
          if (rng() < 0.73)
            g.oval(
              flowers[(j + Math.floor(k / 4)) % 4],
              ...v(l, w, h + 0.16),
              0.113,
              0.091,
              0.106,
              0,
              0,
              0,
              true
            )
        }
      }
    }
  }
}

export function pavilion(b: Building, y: number, g: Batch, near = true) {
  if (!houses.has(b.id)) return false
  const tall = b.id === '590681' || b.id === '676189'
  const eave = tall ? 42.21 : 40.7
  const x = b.p.reduce((s, p) => s + p[0], 0) / 4,
    z = b.p.reduce((s, p) => s + p[1], 0) / 4
  const roof = pavilionTop(b.id)
  // Rolled metal eaves below a short, ribbed hip. Interpolate the four
  // corners independently to preserve each survey outline and rotation.
  const rows = tall
    ? [
        [1.026, eave],
        [1.026, 42.49],
        [1.005, 43.04],
        [0.958, 43.43],
        [0.855, 43.77],
        [0.743, 43.82],
        [0.37, 44.26],
        [0.28, 44.58],
        [0.24, 45.47],
        [0.22, roof],
      ]
    : [
        [1.052, eave],
        [1.052, 40.86],
        [1.014, 41.18],
        [0.946, 41.31],
        [0.713, 41.44],
        [0.25, 42.14],
        [0.147, roof],
      ]
  for (let i = 0; i < 4; i++) {
    const [a, bz] = b.p[i],
      [c, d] = b.p[(i + 1) % 4]
    const L = Math.hypot(a - c, bz - d)
    const pt = (t: number, h: number, k = 1): V => [
      x + (a + (c - a) * t - x) * k,
      h,
      z + (bz + (d - bz) * t - z) * k,
    ]
    const wall = (from: number, to: number, low: number, high: number, color: number, k = 1) =>
      g.quad(pt(from, low, k), pt(to, low, k), pt(to, high, k), pt(from, high, k), color)
    wall(0, 1, y - 1.3, eave, granite)
    wall(0, 1, 37.11, 37.63, 0x906355, 1.016)
    wall(0, 1, eave - 0.64, eave - 0.27, trim, 1.018)
    wall(0, 1, eave - 0.27, eave, 0x855944, 1.031)
    if (near) {
      for (let j = 0; j < (tall ? 7 : 4); j++)
        wall(0, 1, 37.65 + j * 0.53, 37.68 + j * 0.53, 0xae7863, 1.004)
      for (const left of [0.023, 0.831]) {
        wall(left, left + 0.146, 37.56, eave - 0.61, 0xc8937d, 1.014)
        wall(left - 0.011, left + 0.155, eave - 0.96, eave - 0.63, trim, 1.027)
      }
    }
    if (Math.abs(a - c) > Math.abs(bz - d) || tall) {
      const half = (tall ? 1.48 : 1.086) / L,
        cap = tall ? 41.15 : 39.81
      wall(0.5 - half, 0.5 + half, 37.18, cap, 0x623f33, 1.019)
      wall(0.52 - half, 0.48 + half, 37.19, cap - 0.17, 0x25312f, 1.024)
      wall(0.492, 0.508, 37.19, cap - 0.13, 0x614e42, 1.031)
      wall(0.45 - half, 0.55 + half, cap, cap + 0.209, trim, 1.036)
    }
    for (let j = 1; j < rows.length; j++) {
      const [r, h] = rows[j - 1],
        [R, H] = rows[j]
      g.quad(
        pt(0, h, r),
        pt(1, h, r),
        pt(1, H, R),
        pt(0, H, R),
        j === 1 ? 0x292d2b : j === 5 ? 0x535950 : 0x454844
      )
      if (near)
        for (let n = 0; n < 24; n++) {
          const t = n / 24
          g.quad(
            pt(t, h, r + 0.003),
            pt(t + 0.004, h, r + 0.003),
            pt(t + 0.004, H, R + 0.003),
            pt(t, H, R + 0.003),
            0x71746a
          )
        }
    }
  }
  const r = rows[rows.length - 1][0]
  g.cap(
    b.p.map(([a, b]) => [x + r * (a - x), z + r * (b - z)]),
    roof,
    iron
  )
  return true
}
