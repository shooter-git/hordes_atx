import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import type { Point, Building } from './world'
import {
  face,
  pier,
  shelf,
  arch,
  sillLevel,
  stone,
  windows,
  type Pass,
  type Ground,
} from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { avenue } from './avenuePlan'
import {
  profiles,
  rearStair,
  tucker,
  ranch,
  clinic,
  shed,
  bungalow,
  blueHouse,
  steps,
  isNuecesEast,
  type Cover,
} from './nuecesEastPlan'
import { lettering } from './rioLetters'

const ivory = 0xece5d4,
  corner = 0x4b555b,
  metal = 0x626765,
  black = 0x252932,
  slate = 0x565964,
  trim = 0xd6d4c9,
  ochre = 0xc59e72,
  cream = 0xd1bd95,
  sand = 0xb49879,
  concrete = 0x9b948a
type Plane = (x: number, z: number) => number
function tri(g: Batch, a: V, b: V, c: V, col: number) {
  const i = g.pos.length / 3
  for (const v of [a, b, c]) g.vertex(...v, col)
  g.idx.push(i, i + 1, i + 2)
}
function rod(g: Batch, a: V, b: V, w: number, c: number) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  g.cyl(
    c,
    a[0] + x / 2,
    a[1] + y / 2,
    a[2] + z / 2,
    w,
    Math.hypot(x, y, z),
    Math.atan2(z, y),
    -Math.atan2(x, Math.hypot(y, z)),
    5
  )
}
// Clip each slope against the others to form clean valleys and hips.
// For a cross-gable two independently closed roof sections overlap.
function roof(o: Pass, [l, a, r, b, h, x, z]: Cover, color: number) {
  const { g, b: building } = o
  const slopes: Plane[] = []
  if (x)
    slopes.push(
      (u) => h + (u - x[1]) * x[0],
      (u) => h - (u - x[2]) * x[0]
    )
  if (z)
    slopes.push(
      (_, v) => h + (v - z[1]) * z[0],
      (_, v) => h - (v - z[2]) * z[0]
    )
  if (!slopes.length || (x && x[2] > x[1]) || (z && z[2] > z[1])) slopes.push(() => h)
  const frame: Point[] = [
    [l, a],
    [l, b],
    [r, b],
    [r, a],
  ]
  for (const p of slopes) {
    let path = frame
    for (const q of slopes)
      if (q !== p) {
        const poly: Point[] = []
        for (let j = 0; j < path.length; j++) {
          const A = path[j],
            B = path[(j + 1) % path.length]
          const m = p(...A) - q(...A),
            n = p(...B) - q(...B)
          if (m <= 1e-6) poly.push(A)
          if ((m < -1e-6 && n > 1e-6) || (m > 1e-6 && n < -1e-6)) {
            const t = m / (m - n)
            poly.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t])
          }
        }
        path = poly
      }
    if (path.length < 3) continue
    const Y = (u: number, v: number) => Math.max(profiles[building.id].eave + 0.026, p(u, v))
    const at = (u: number, v: number): V => {
      const [X, Z] = avenue(u, v)
      return [X, Y(u, v), Z]
    }
    const corners = path.map((q) => at(...q))
    for (let j = 2; j < corners.length; j++) tri(g, corners[0], corners[j - 1], corners[j], color)
    for (let j = 0; j < path.length; j++) {
      const k = (j + 1) % path.length,
        [u, v] = path[j],
        [U, V] = path[k]
      if (Math.hypot(u - U, v - V) < 0.003) continue
      const edge =
        (Math.abs(u - U) < 0.0001 && (u === l || u === r)) ||
        (Math.abs(v - V) < 0.0001 && (v === a || v === b))
      if (!edge) continue
      if (building.id === tucker && l < -587.6 && u === l && U === l) {
        // Keep the projecting hood above the arch rather than closing
        // the recess at the cornice.
        const p0 = corners[j],
          p1 = corners[k]
        const ledge = (v: V): V => [v[0], 29.4, v[2]]
        g.quad(p0, p1, ledge(p1), ledge(p0), ochre)
        rod(g, p0, p1, 0.107, ivory)
        continue
      }
      const A = corners[j],
        B = corners[k]
      const drop = ([x, y, z]: V, d: number): V => [x, y - d, z]
      g.quad(A, B, drop(B, 0.127), drop(A, 0.127), building.id === ranch ? black : trim)
      // Close the deeper eave of the rear house above its upper windows.
      const y =
        building.id === blueHouse && h > 31 && Math.abs(u - U) < 0.01
          ? 30.11
          : profiles[building.id].eave - 0.18
      g.quad(
        drop(A, 0.127),
        drop(B, 0.127),
        [B[0], y, B[2]],
        [A[0], y, A[2]],
        building.id === tucker ? ochre : building.id === bungalow ? 0x6f705e : metal
      )
    }
  }
  // Fine standing seams on the 1949 house follow its actual roof pitches.
  if (o.near && building.id === ranch && x && z) {
    for (let u = l + 0.43; u < r; u += 0.54) {
      const apex = Math.min(h, h + (u - x[1]) * x[0], h - (u - x[2]) * x[0])
      const at = (v: number): V => {
        const [X, Z] = avenue(u, v)
        return [X, Math.max(25.866, Math.min(apex, h - Math.abs(v - z[1]) * z[0])) + 0.008, Z]
      }
      const start = Math.max(a, z[1] - (h - apex) / z[0]),
        end = Math.min(b, z[1] + (h - apex) / z[0])
      for (const [c, d] of [
        [a, start],
        [start, end],
        [end, b],
      ])
        if (d - c > 0.045) rod(g, at(c), at(d), 0.014, 0x989893)
    }
  }
}
function sash(
  o: Pass,
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n = 1,
  tint = ivory,
  panes = 1
) {
  const pitch = w / n
  f.plate(0x494842, x, y + h / 2, 0.044, w + 0.194, h + 0.237)
  f.plate(tint, x, y + h / 2, 0.064, w + 0.132, h + 0.161)
  for (let j = 0; j < n; j++) {
    const t = x + (j - (n - 1) / 2) * pitch
    windows(f, 0x2f3b40, t, pitch - 0.094, y, y + h, 0.089, 1, 1, Math.floor((x + y) * 17 + j))
    f.plate(tint, t, y + h * 0.514, 0.104, pitch - 0.053, 0.051)
    if (o.near && panes > 1) {
      for (let i = 1; i < panes; i++)
        f.plate(tint, t + pitch * (i / panes - 0.5), y + h / 2, 0.108, 0.019, h)
      for (const p of [0.244, 0.757]) f.plate(tint, t, y + h * p, 0.108, pitch - 0.058, 0.022)
    }
  }
  if (o.near) {
    shelf(f, o.b.id === tucker ? sand : trim, x, w + 0.235, y - 0.136, 0.108, 0.156)
    f.plate(0x615954, x, y + h + 0.126, 0.118, w + 0.246, 0.041)
  }
}
function door(o: Pass, f: Face, x: number, y: number, w: number, c: number, light = false) {
  const h = 2.136
  f.plate(black, x, y + 1.097, 0.091, w + 0.28, h + 0.196)
  f.plate(c === black ? metal : ivory, x, y + 1.091, 0.116, w + 0.181, h + 0.117)
  f.plate(c, x, y + h / 2, 0.127, w, h)
  if (light) {
    windows(f, 0x354047, x, w - 0.161, y + 0.343, y + h - 0.12, 0.137, 1, 1, 39)
    if (o.near) {
      for (let j = -1; j <= 1; j++)
        f.plate(c, x + (j * (w - 0.161)) / 4, y + 1.177, 0.145, 0.039, 1.675)
      for (let j = 1; j <= 4; j++) f.plate(c, x, y + 0.343 + j * 0.337, 0.145, w - 0.156, 0.033)
    }
  }
  if (o.near) {
    f.box(0xbfb694, x + w * 0.404, y + 1.006, 0.179, 0.052, 0.19, 0.092)
    f.box(0xcdc695, x + w * 0.35, y + 1.008, 0.228, 0.146, 0.035, 0.039)
    shelf(f, concrete, x, w + 0.24, y - 0.099, 0.099, 0.197)
  }
}
function light(o: Pass, f: Face, t: number, y: number) {
  f.box(black, t, y, 0.166, 0.165, 0.287, 0.206)
  f.plate(0xffe3a2, t, y, 0.277, 0.121, 0.187, o.light ?? o.g)
  if (o.near) f.box(metal, t, y + 0.164, 0.168, 0.236, 0.044, 0.238)
}
function clap(
  f: Face,
  l: number,
  r: number,
  bottom: number,
  top: number,
  paint: number,
  detail: boolean
) {
  const mid = (l + r) / 2
  f.plate(paint, mid, (bottom + top) / 2, 0.014, r - l, top - bottom)
  if (detail)
    for (let y = top - 0.12; y > bottom; y -= 0.186) f.plate(0x555955, mid, y, 0.02, r - l, 0.013)
  for (const x of [l + 0.079, r - 0.079])
    f.plate(trim, x, (bottom + top) / 2, 0.035, 0.143, top - bottom)
}
function stairs(o: Pass) {
  const { g, b } = o,
    step = steps[b.id]
  if (!step) return
  const [u, v, w, d, toe, count] = step,
    top = profiles[b.id].sill
  const at = (x: number, y: number, z: number): V => {
    const [a, c] = avenue(u - x, v + z)
    return [a, y, c]
  }
  const stepDepth = d / count,
    rise = (top - toe) / count
  const c = b.id === tucker ? 0x8c6b53 : concrete
  const box = (x: number, y: number, z: number, L: number, H: number, W: number, col: number) =>
    g.box(col, ...at(x, y, z), L, H, W, -0.306)
  for (let j = 0; j < count; j++) {
    const h = top - j * rise
    box((j + 0.5) * stepDepth, (h + toe - 0.41) / 2, 0, stepDepth, h - toe + 0.41, w, c)
    if (o.near) box((j + 1) * stepDepth, h - 0.025, 0, 0.051, 0.043, w, 0xb09e84)
  }
  box(-0.618, (top + toe - 0.411) / 2, 0, 1.24, top - toe + 0.411, w, c)
  if (b.id === blueHouse) {
    box(-0.619, (top + toe - 0.657) / 2, 2.707, 1.24, top - toe + 0.657, 3.99, concrete)
    box(0, top + 0.923, 2.707, 0.044, 0.046, 3.99, black)
    for (let k = 0; k <= 16; k++) box(0, top + 0.464, 0.724 + k * 0.246, 0.025, 0.922, 0.025, black)
    box(-0.56, top + 0.931, 4.677, 1.164, 0.044, 0.046, black)
    for (let k = 1; k <= 5; k++) box(-k * 0.211, top + 0.464, 4.677, 0.025, 0.922, 0.025, black)
  }
  if (b.id === clinic) return
  for (const side of [-1, 1]) {
    const z = side * (w / 2 - 0.058)
    for (let j = 0; j <= count; j++) {
      const x = j * stepDepth
      if (o.near || !j || j === count) box(x, top - rise * j + 0.399, z, 0.037, 1.032, 0.037, black)
    }
    rod(g, at(0, top + 0.918, z), at(d, toe + 0.918, z), 0.031, black)
    if (b.id !== blueHouse || side < 0)
      rod(g, at(0, top + 0.918, z), at(-0.62, top + 0.918, z), 0.031, black)
    if (o.near) rod(g, at(0, top + 0.209, z), at(d, toe + 0.209, z), 0.018, black)
  }
}

// Tucker Apartment House. The City outline preserves the projecting
// portico and the tiny returns of the front piers.
function apartments(o: Pass) {
  const { g, b, near } = o,
    p = b.p,
    base = profiles[tucker].sill
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, 0xb69570, 22, 29.44, true)
    f.plate(concrete, f.m, (base + 22) / 2, 0.014, f.length, base - 22)
    f.plate(sand, f.m, base - 0.09, 0.026, f.length, 0.199)
    if (f.length > 1.3) f.plate(trim, f.m, 29.27, 0.053, f.length, 0.204)
  }
  const f = face(g, [p[7], p[9]], 0),
    x = f.m
  for (const j of [5, 10]) {
    const e = face(g, p, j),
      t = e.m
    for (const y of [base + 0.683, base + 3.21]) sash(o, e, t, y, 1.994, 1.464, 2, ivory)
    e.box(ochre, t, base + 2.65, 0.061, 0.239, 0.239, 0.043, 0, 0.785)
    if (near) {
      e.plate(0x3d3934, t, base - 0.331, 0.057, 0.51, 0.17)
      for (let i = -2; i <= 2; i++) e.plate(sand, t + i * 0.084, base - 0.331, 0.067, 0.024, 0.17)
    }
  }
  const spring = 28.998
  f.plate(0x725135, x, (base + spring) / 2, 0.032, 2.47, spring - base)
  for (const s of [-1, 1]) {
    pier(f, ochre, x + s * 1.496, 0.589, base - 0.25, spring, 0.224)
    pier(f, sand, x + s * 1.17, 0.144, base, spring, 0.132)
    light(o, f, x + s * 0.967, base + 2.01)
    sash(o, f, x + s * 0.738, base + 0.438, 0.351, 1.654, 1, ivory)
  }
  const arc = (j: number, r: number, d: number): V =>
    f.at(x + r * Math.cos((Math.PI * j) / 24), spring + r * Math.sin((Math.PI * j) / 24), d)
  for (let j = 0; j < 24; j++) {
    const a = arc(j, 1.17, 0.219),
      c = arc(j + 1, 1.17, 0.219)
    g.quad(a, c, arc(j + 1, 1.07, 0.031), arc(j, 1.07, 0.031), 0x674932)
    g.quad(a, arc(j, 1.32, 0.221), arc(j + 1, 1.32, 0.221), c, j % 2 ? cream : ochre)
    tri(g, f.at(x, spring, 0.033), arc(j, 1.07, 0.033), arc(j + 1, 1.07, 0.033), 0x77553a)
  }
  door(o, f, x, base, 0.99, ivory, true)
  const y = base + 2.49
  f.plate(cream, x, y, 0.074, 1.38, 0.449)
  f.plate(0x143a38, x, y + 0.102, 0.086, 0.33, 0.074)
  f.plate(0x143a38, x, y - 0.02, 0.087, 0.089, 0.28)
  for (const s of [-1, 1]) f.box(0x752933, x + s * 0.46, y, 0.087, 0.102, 0.102, 0.023, 0, 0.785)
  const a = base + 2.89
  windows(f, 0x384348, x, 1.36, a, spring, 0.082, 1, 1, 62)
  arch(f, x, spring, 0.68, 0.65, 0.08, 0.098, cream, 18)
  for (let i = -3; i <= 3; i++)
    f.plate(trim, x + i * 0.225, (a + spring) / 2, 0.106, 0.025, spring - a)
  for (let i = 1; i <= 4; i++) f.plate(trim, x, a + ((spring - a) * i) / 4, 0.108, 1.36, 0.023)
  if (near) {
    for (let i = 1; i < 8; i++)
      rod(g, f.at(x, spring, 0.112), arc(i * 3, 0.656, 0.112), 0.012, ivory)
    for (let j = 0; j < 12; j++)
      rod(g, arc(2 * j, 0.39, 0.108), arc(2 * j + 2, 0.39, 0.108), 0.012, trim)
  }
  // Twinned windows, projecting side gables, service door and rear stair.
  for (const north of [true, false]) {
    const f = north ? face(g, [p[0], p[5]], 0) : face(g, p, 11)
    const sign = north ? -1 : 1,
      at = (t: number) => (north ? f.length - t : t)
    for (const y of [base + 0.592, base + 3.175]) {
      for (const d of [1.22, 3.67, 13.81, 16.26, 18.92]) sash(o, f, at(d), y, 0.96, 1.435)
      sash(o, f, at(6.32), y, 1.836, 1.435, 2)
    }
    door(o, f, at(8.84), base, 0.947, 0x685a47)
    sash(o, f, at(8.84), base + 3.51, 0.783, 0.992)
    const e = north ? face(g, p, 2) : f
    for (const h of [base + 0.844, base + 3.4]) sash(o, e, north ? e.m : 11.77, h, 1.14, 1.055)
    const t = at(4.57)
    for (let i = 0; i < 8; i++)
      f.plate(0x524b41, t, 30.12 + i * 0.135, 0.337, 3.72 - i * 0.36, 0.112)
    if (!north) {
      shelf(f, ivory, at(8.84), 1.715, 26.911, 0.12, 0.983)
      for (const s of [-1, 1])
        rod(
          g,
          f.at(at(8.84) + s * 0.66, 26.416, 0.113),
          f.at(at(8.84) + s * 0.66, 26.916, 0.836),
          0.05,
          ivory
        )
    }
    if (near)
      for (const k of [1.2, 9, 16])
        pier(f, metal, at(k) + sign * 0.72, 0.083, base - 0.48, 29.4, 0.234)
  }
  const rear = face(g, p, 12)
  for (const y of [base, base + 2.63]) {
    for (const d of [-4.34, -1.91, 1.91, 4.34]) sash(o, rear, rear.m + d, y + 0.426, 0.959, 1.477)
    door(o, rear, rear.m, y, 0.977, 0x777061, true)
  }
  shelf(rear, ivory, rear.m, 1.833, 29.193, 0.127, 1.416)
  const { top: y0, toe, run, count } = rearStair
  shelf(rear, 0xaf9c82, rear.m, 1.62, y0 - 0.152, 0.152, 1.327)
  for (const s of [-1, 1])
    rear.box(
      0x8d806b,
      rear.m + s * 0.736,
      (base - 0.556 + y0 + 1) / 2,
      1.251,
      0.112,
      y0 + 1.556 - base,
      0.118
    )
  for (const h of near ? [0.46, 0.98] : [0.98]) {
    rear.box(0xb9a994, rear.m, y0 + h, 1.296, 1.58, 0.09, 0.084)
    rear.box(0xb9a994, rear.m - 0.736, y0 + h, 0.664, 0.085, 0.09, 1.32)
  }
  if (near) {
    for (const i of [-2, -1, 0, 1, 2]) {
      rear.box(0xaf9c82, rear.m + i * 0.24, y0 + 0.48, 1.296, 0.056, 0.96, 0.056)
      rear.box(0xaf9c82, rear.m - 0.736, y0 + 0.48, 0.64 + i * 0.21, 0.056, 0.96, 0.056)
    }
  }
  const rise = y0 - toe
  for (let j = 0; j < count; j++) {
    const t = (j + 0.5) / count
    if (!near) {
      const l = rear.m + 0.76 + (j * run) / count,
        r = l + run / count,
        y = y0 - t * rise
      g.quad(
        rear.at(l, y, 0.217),
        rear.at(r, y, 0.217),
        rear.at(r, y, 1.313),
        rear.at(l, y, 1.313),
        0xb9ac96
      )
      continue
    }
    rear.box(
      0xb9ac96,
      rear.m + 0.76 + t * run,
      y0 - 0.062 - t * rise,
      0.765,
      run / count + 0.008,
      0.124,
      1.096
    )
  }
  for (const h of [-0.19, 0.98]) {
    rod(
      g,
      rear.at(rear.m + 0.76, y0 + h, 1.296),
      rear.at(rear.m + 0.76 + run, toe + h, 1.296),
      0.054,
      0xb9a994
    )
  }
  if (near) {
    rod(
      g,
      rear.at(rear.m + 0.76, y0 - 0.19, 0.24),
      rear.at(rear.m + 0.76 + run, toe - 0.19, 0.24),
      0.054,
      0xb9a994
    )
    for (let j = 0; j <= 6; j++)
      rear.box(
        0xaf9c82,
        rear.m + 0.76 + (j * run) / 6,
        y0 + 0.39 - (j * rise) / 6,
        1.296,
        0.086,
        1.14,
        0.086
      )
  }
}
// Main blue house and the higher, narrower volume behind its north wall.
function cottage(o: Pass) {
  const { g, b, near } = o,
    p = b.p,
    y = profiles[b.id].sill
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    if (j < 2) {
      clap(f, 0, f.length, 23, j === 0 ? 30.44 : 28.44, j === 0 ? 0xb89a89 : 0x6d7a81, near)
      if (j === 0) {
        // North extension has a pair of doors behind the tree and balcony.
        for (const h of [25.84, 28.64]) sash(o, f, 1.11, h, 1.001, 1.434, 1, ivory, 3)
        for (const h of [25.2, 28.112]) door(o, f, 3.169, h, 1.16, 0x75452e, true)
        shelf(f, trim, 3.18, 2.29, 27.974, 0.144, 0.918)
        for (const s of [-1, 1]) pier(f, ivory, 3.18 + s * 1.05, 0.105, 24.75, 28, 0.882)
        for (let i = 0; i <= 11; i++) f.plate(black, 2.119 + i * 0.193, 28.52, 0.946, 0.023, 0.863)
        f.plate(black, 3.181, 28.95, 0.962, 2.213, 0.057)
      }
      continue
    }
    if (j === 5) {
      clap(f, 0, f.length, 23, 30.422, 0xb79782, near)
      for (const h of [25.86, 28.56])
        for (const x of [1.27, 4.32, 6.77]) sash(o, f, x, h, 0.915, 1.346, 1, ivory, 3)
      continue
    }
    clap(f, 0, f.length, 22, 28.438, 0x6d7a81, near)
    f.plate(trim, f.m, y - 0.096, 0.05, f.length, 0.159)
    if (j === 2) {
      for (const t of [3.01, 9.595]) sash(o, f, t, y + 0.823, 3.09, 1.657, 2, ivory, 3)
      door(o, f, 6.277, y, 1.11, 0x86552d, true)
      for (const t of [5.38, 7.22]) light(o, f, t, y + 2.222)
      if (near) {
        for (let i = 0; i < 10; i++)
          f.plate(corner, 7.789 + i * 0.516, y - 1.142, 0.067, 0.06, 1.922)
        for (let i = 1; i < 28; i++) f.box(trim, 0.447 * i, 28.218, 0.203, 0.052, 0.138, 0.386)
        lettering(f, '1107', 4.76, y + 1.975, 0.075, 0.132, black)
      }
    } else {
      const n = j === 3 ? 4 : 6
      for (let k = 0; k < n; k++)
        sash(o, f, ((k + 0.5) * f.length) / n, y + 0.874, 1.197, 1.355, 1, ivory, 3)
    }
  }
  const [X, Z] = avenue(-587.39, 161.68)
  const e = face(g, [avenue(-587.39, 155.25), avenue(-587.39, 168.03)], 0)
  g.box(
    metal,
    X + Math.cos(0.306) * 1.02,
    28.983,
    Z + Math.sin(0.306) * 1.02,
    2.043,
    1.103,
    5.58,
    -0.306
  )
  g.box(slate, X + Math.cos(0.306), 29.54, Z + Math.sin(0.306), 2.256, 0.11, 5.814, -0.306)
  shelf(e, metal, 6.48, 5.75, 28.43, 0.834, 0.033)
  sash(o, e, 6.49, 28.75, 4.88, 0.708, 6, 0xa2957d)
  shelf(e, 0x474b52, 6.49, 5.91, 29.52, 0.103, 0.224)
}
function craftsman(o: Pass) {
  const { g, b, near } = o,
    p = b.p,
    y = profiles[b.id].sill
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    clap(f, 0, f.length, 22, 29.86, 0x70715e, near)
    f.plate(0x827667, f.m, (22 + y) / 2, 0.026, f.length, y - 22)
    f.plate(trim, f.m, y - 0.061, 0.051, f.length, 0.108)
    if (j === 1) {
      const t = 4.81
      for (const k of [2.36, 7.188, 11.94, 15.53, 18.24])
        sash(o, f, k, y + 0.714, 1.606, 1.926, 2, 0xe0d5be, 2)
      door(o, f, t, y, 1.261, 0xddceae, true)
      for (const s of [-1, 1]) {
        pier(f, cream, t + s * 1.189, 0.164, y, 28.964, 0.79)
        rod(g, f.at(t + s * 1.187, 28.147, 0.815), f.at(t + s * 1.19, 28.961, 1.215), 0.048, trim)
      }
      shelf(f, trim, t, 3.09, 28.927, 0.144, 1.333)
      const A = f.at(t, 29.902, 1.349),
        B = f.at(t, 29.902, 0.012)
      for (const s of [-1, 1]) {
        const c = f.at(t + s * 1.608, 29.037, 1.349)
        g.quad(A, B, f.at(t + s * 1.608, 29.037, 0.012), c, slate)
        rod(g, c, A, 0.059, trim)
        tri(g, c, A, f.at(t, 29.037, 1.349), 0x6b684d)
      }
      light(o, f, t, 28.53)
      for (let i = 0; i < 6; i++)
        f.plate(0x433f37, 6.44, 30.57 + 0.144 * i, 0.314, 2.89 - i * 0.258, 0.087)
      if (near)
        for (let i = 1; i < 17; i++) f.box(0xc7bca9, i * 1.175, 29.753, 0.161, 0.087, 0.098, 0.29)
    } else {
      const n = j === 3 ? 6 : 4
      for (let k = 0; k < n; k++)
        sash(o, f, (f.length * (k + 0.5)) / n, y + 0.739, 1.458, 1.788, 2, 0xd1c6af, 2)
    }
    if (near)
      for (const t of [0.21, f.length - 0.21]) f.box(0x716550, t, 27.47, 0.115, 0.088, 4.636, 0.102)
  }
  // Small masonry stack seen above the northern roof slope.
  const [x, z] = avenue(-584.51, 121.96)
  g.box(0xaea297, x, 31.743, z, 0.648, 2.7, 0.616, -0.306)
  g.box(0x716c60, x, 33.093, z, 0.759, 0.143, 0.691, -0.306)
}
function stoneOffice(o: Pass) {
  const { b, g, near } = o,
    p = b.p
  const isRanch = b.id === ranch,
    base = profiles[b.id].sill,
    eave = profiles[b.id].eave
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, isRanch ? 0xc5b49e : 0xc6bfb2, 21.9, eave + 0.023)
    // The Ranch buildings use much narrower courses than the downtown offices.
    for (let i = g.uv.length - 7; i < g.uv.length; i += 2) g.uv[i] *= 3.4
    shelf(f, isRanch ? black : 0x706b5e, f.m, f.length, eave - 0.166, 0.166, 0.206)
    if (near) for (const t of [0.106, f.length - 0.106]) pier(f, metal, t, 0.105, 22, eave, 0.129)
    if (isRanch && j === 1) {
      const x = 4.777
      door(o, f, x - 0.49, base, 0.966, black, true)
      door(o, f, x + 0.49, base, 0.966, black, true)
      for (const k of [1.48, 7.627, 11.504]) sash(o, f, k, base + 0.615, 1.38, 1.291, 2, 0x37332d)
      for (const s of [-1, 1]) pier(f, black, x + s * 1.62, 0.131, base, eave, 0.337)
      f.plate(0x555b58, x + 4.69, base + 1.596, 0.071, 1.274, 0.538)
      if (near) {
        lettering(f, '1103', x + 4.69, base + 1.596, 0.078, 0.196, ivory)
        for (let j = -3; j <= 3; j++) f.plate(trim, x + j * 0.284, 26.352, 0.464, 0.023, 0.707)
      }
      light(o, f, x + 1.267, base + 1.506)
    } else if (!isRanch && j === 2) {
      const x = 1.925
      f.plate(0x665f4f, x, 24.641, 0.055, 2.19, 2.52)
      door(o, f, x, base, 1.119, 0x716e5c)
      for (const t of [0.798, 3.023]) pier(f, cream, t, 0.251, base - 0.441, 26.023, 0.352)
      f.plate(0xfff3ca, x, 25.791, 0.178, 1.093, 0.085, o.light ?? g)
      windows(f, 0x232a32, 4.797, 3.146, base + 0.482, 25.65, 0.082, 1, 1, 415)
      f.plate(0x8f847b, 4.797, 25.33, 0.124, 3.14, 0.054)
      f.plate(0x8f847b, 4.797, 24.827, 0.123, 0.044, 1.623)
      if (near) lettering(f, '1101', 2.65, 24.901, 0.12, 0.101, trim)
    } else if (!isRanch && j === 0) {
      if (near)
        for (let i = 0; i < 3; i++) {
          const t = 1.1 + i * 0.304
          pier(f, metal, t, 0.057, 22, 24.036, 0.132)
          f.box(0x68675c, t, 24.08, 0.129, 0.273, 0.189, 0.219)
        }
    } else if (f.length > 6.9) {
      const count = Math.round(f.length / (isRanch ? 3.59 : 5.71))
      for (let k = 0; k < count; k++) {
        const t = (f.length * (k + 0.5)) / count
        const bottom = Math.max(base + 0.64, sillLevel(f, t, 2.08, o.ground) + 0.218)
        if (bottom < eave - 0.84) sash(o, f, t, bottom, 1.977, eave - 0.417 - bottom, 2, 0x5d584f)
      }
    }
  }
}
function service(o: Pass) {
  const { g, b, near } = o
  for (let j = 0; j < 4; j++) {
    const f = face(g, b.p, j)
    clap(f, 0, f.length, 22, 27.37, 0x908a7a, near)
    if (j === 1)
      for (let i = 0; i < 3; i++) {
        const t = ((i + 0.5) * f.length) / 3
        f.plate(0x575851, t, 25.463, 0.04, 3.404, 2.659)
        if (near)
          for (let k = 0; k < 8; k++) f.plate(metal, t, 24.211 + k * 0.34, 0.057, 3.278, 0.283)
      }
  }
}
export function nuecesEast(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lightBatch?: Batch
) {
  if (!isNuecesEast(b.id)) return
  const o = { g, b, ground, near, light: lightBatch },
    begin = g.uv.length
  const { eave, roof: cover } = profiles[b.id]
  g.cap(b.p, eave - 0.093, metal)
  for (const part of cover)
    roof(o, part, b.id === ranch ? 0x989a96 : b.id === clinic ? 0x756f61 : slate)
  switch (b.id) {
    case bungalow:
      craftsman(o)
      break
    case tucker:
      apartments(o)
      break
    case blueHouse:
      cottage(o)
      break
    case shed:
      service(o)
      break
    default:
      stoneOffice(o)
  }
  stairs(o)
  probeWindows(g, begin, probe)
}
