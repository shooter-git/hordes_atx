import type { Batch, V } from './mesh'
import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { at, face, windows, shelf, stone, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import type { Building } from './world'
import {
  forms,
  entries,
  decks,
  mass,
  chimneys,
  entryPoint,
  yellow,
  white,
  cream,
  craft,
  brick,
  blue,
  shed,
  garage,
  type Cover,
  isWestTenthNorth,
} from './westTenthNorthPlan'

const dark = 0x413d38,
  oak = 0x76523c,
  brass = 0xc69b5f,
  linen = 0xece6d8,
  stonework = 0xb3a594,
  shadow = 0x84766a
function triangle(g: Batch, A: V, B: V, C: V, c: number) {
  const i = g.pos.length / 3
  for (const p of [A, B, C]) g.vertex(...p, c)
  g.idx.push(i, i + 1, i + 2)
}
// Corners map to a crest rectangle, or a pair of points for a pitched
// ridge. Vertical ends are clad gables with projecting bargeboards.
function roof(o: Pass, [w, n, e, s, y, h, l, t, r, b]: Cover) {
  const { g, near } = o,
    { color, finish, trim } = forms[o.b.id]
  const base = [at(w, n, y), at(w, s, y), at(e, s, y), at(e, n, y)]
  const top = [at(l, t, h), at(l, b, h), at(r, b, h), at(r, t, h)]
  const point = (p: V, d: number): V => [p[0], p[1] + d, p[2]]
  g.quad(
    point(base[0], -0.267),
    point(base[1], -0.267),
    point(base[2], -0.267),
    point(base[3], -0.267),
    shadow
  )
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      A = base[i],
      B = base[j],
      C = top[j],
      D = top[i]
    const vert = [w === l, s === b, e === r, n === t][i]
    const flat = Math.hypot(C[0] - D[0], C[2] - D[2]) > 0.003
    const tone = vert ? finish : color
    triangle(g, A, B, C, tone)
    if (flat) triangle(g, A, C, D, tone)
    const f = wall(g, [A[0], A[2]], [B[0], B[2]], 0)
    f.plate(trim, f.m, y - 0.136, 0, f.length, 0.274)
    if (near) {
      f.plate(dark, f.m, y - 0.037, 0.012, f.length, 0.069)
      f.plate(trim, f.m, y - 0.124, 0.017, f.length, 0.084)
    }
    if (vert && !flat) {
      for (const side of [-1, 1]) {
        const x = side < 0 ? 0 : f.length
        const peak = Math.hypot(D[0] - A[0], D[2] - A[2])
        const angle = Math.atan2((y - h) * side, Math.abs(x - peak))
        f.box(
          trim,
          (peak + x) / 2,
          (h + y) / 2,
          0.062,
          Math.hypot(x - peak, h - y) + 0.157,
          0.144,
          0.166,
          0,
          angle
        )
      }
      if (h - y > 0.88) {
        const Y = h - 0.638
        f.plate(dark, f.m, Y, 0.031, 0.623, 0.321)
        if (near)
          for (let z = 0; z < 5; z++) f.plate(trim, f.m, Y + 0.121 - z * 0.061, 0.071, 0.579, 0.025)
      }
    }
  }
  if (l < r && t < b) g.quad(top[0], top[1], top[2], top[3], color)
}
function pane(o: Pass, f: Face, x: number, y: number, w: number, h: number, n = 1) {
  const { trim } = forms[o.b.id],
    Y = y + h / 2
  f.plate(shadow, x, Y, 0.048, w + 0.218, h + 0.233)
  f.plate(trim, x, Y, 0.057, w + 0.147, h + 0.147)
  f.plate(dark, x, Y, 0.067, w, h)
  for (let i = 0; i < n; i++) {
    const t = x + ((i + 0.5 - n * 0.5) * w) / n
    windows(
      f,
      0x354b54,
      t,
      w / n - 0.078,
      y + 0.051,
      y + h - 0.051,
      0.078,
      1,
      1,
      Math.floor(Math.abs(t) * 311)
    )
    if (o.near) {
      f.plate(trim, t, Y - 0.079, 0.104, w / n - 0.059, 0.053)
      for (const s of [-1, 1])
        f.plate(trim, t + (s * w) / (6 * n), Y + h * 0.217, 0.101, 0.022, h * 0.511)
      f.plate(trim, t, Y + h * 0.284, 0.105, w / n - 0.059, 0.026)
    }
  }
  if (o.near) {
    shelf(f, trim, x, w + 0.244, y - 0.099, 0.083, 0.163, shadow)
    shelf(f, trim, x, w + 0.221, y + h + 0.044, 0.078, 0.149, shadow)
  }
}
function door(o: Pass, f: Face, x: number, y: number) {
  const c = forms[o.b.id].trim
  f.plate(c, x, y + 1.083, 0.057, 1.262, 2.281)
  f.plate(dark, x, y + 1.063, 0.083, 1.096, 2.146)
  f.plate(
    o.b.id === white ? 0xe6e2ce : o.b.id === craft ? 0x853f36 : oak,
    x,
    y + 1.058,
    0.097,
    0.977,
    2.121
  )
  f.plate(0x304143, x, y + 1.577, 0.112, 0.693, 0.809)
  if (!o.near) return
  for (const a of [-1, 1]) {
    f.plate(shadow, x + 0.198 * a, y + 0.603, 0.124, 0.311, 0.71)
    f.plate(oak, x + 0.198 * a, y + 0.603, 0.133, 0.268, 0.651)
  }
  f.box(brass, x + 0.362, y + 1.02, 0.174, 0.092, 0.181, 0.072)
  f.box(dark, x + 0.88, y + 1.99, 0.137, 0.173, 0.294, 0.226)
  f.plate(0xd0bc93, x + 0.88, y + 1.984, 0.254, 0.142, 0.186)
  if (o.light) f.plate(0xffce83, x + 0.88, y + 1.984, 0.26, 0.137, 0.174, o.light)
}
const primary: Record<string, number> = {
  [yellow]: 6,
  [white]: 2,
  [brick]: 5,
  [craft]: 7,
  [blue]: 11,
  [cream]: 8,
  [shed]: 3,
  [garage]: 0,
}
function facade(o: Pass, f: Face, i: number, m: number, high: number) {
  const { b, g, near } = o,
    id = b.id
  const { finish, trim, floor, soffit, walls } = forms[id]
  const levels = m ? 1 : walls
  const base = id === yellow && m ? 26.11 : floor
  const head = high - 0.21,
    pitch = (head - base) / levels
  const L = f.length
  if (id === brick) stone(f, finish, 24, high, true)
  else {
    g.quad(f.at(0, 24, 0), f.at(L, 24, 0), f.at(L, high, 0), f.at(0, high, 0), finish, 1, 1, 0.71)
    if (near && id !== cream)
      for (let y = base + 0.137; y < head; y += id === garage ? 0.261 : 0.178)
        f.plate(shadow, f.m, y, 0.008, L, 0.012)
  }
  f.plate(shadow, f.m, base - 0.346, 0.018, L, 0.689)
  f.plate(trim, f.m, base - 0.076, 0.034, L, 0.125)
  f.plate(trim, f.m, high - 0.152, 0.022, L, 0.228)
  if (L < 0.77) return
  if (near) {
    for (const x of [0.049, L - 0.049]) f.plate(trim, x, (head + base) * 0.5, 0.043, 0.101, head - base)
    if (levels > 1) f.plate(trim, f.m, base + pitch, 0.04, L, 0.099)
    if (L > 4) {
      f.box(shadow, 0.211, (high + base) / 2, 0.076, 0.084, high - base + 0.393, 0.082)
      for (let y = base + 0.56; y < high; y += 2.62) f.box(trim, 0.211, y, 0.115, 0.131, 0.052, 0.063)
    }
  }
  if (id === shed) {
    if (i === 3) {
      f.plate(dark, f.m, 27.411, 0.052, 1.734, 1.935)
      for (const s of [-1, 1]) f.plate(finish, f.m + s * 0.422, 27.411, 0.065, 0.812, 1.819)
    }
    return
  }
  if (m === 0 && i === primary[id]) {
    if (id === garage) {
      door(o, f, L * 0.28, base)
      pane(o, f, L * 0.697, base + 0.72, 0.93, 1.14)
      for (const s of [0.28, 0.697]) pane(o, f, L * s, base + 2.96, 0.88, 1.242)
      return
    }
    if (id === cream) {
      for (const x of [1.431, 4.887]) f.plate(trim, x, base + 4.447, 0.062, 1.293, 2.1)
      return
    }
    const x = { [yellow]: 5.2, [white]: 3.576, [craft]: 5.89, [brick]: 7.36, [blue]: 5.62 }[id] ?? f.m
    door(o, f, x, base)
    if (id === yellow) door(o, f, x, base + pitch)
    if (id === craft) {
      pane(o, f, 2.526, base + 0.64, 2.18, 1.626, 2)
      pane(o, f, 8.762, base + 0.64, 1.97, 1.626, 2)
    } else if (id === white) pane(o, f, 1.206, base + 0.671, 1.292, 1.523)
    else if (id === brick) {
      for (const z of [2.64, 12.02]) {
        pane(o, f, z, base + 0.62, 1.836, 2.183, 2)
        pane(o, f, z, base + pitch + 0.63, 1.836, 2.11, 2)
      }
      pane(o, f, x, base + pitch + 0.66, 1.724, 2.095, 2)
    } else {
      for (const k of [0, 1])
        for (const z of id === yellow ? [1.864, 8.211] : [1.312, 3.362, 8.05, 10.27, 12.32])
          pane(
            o,
            f,
            z,
            base + k * pitch + 0.53,
            id === yellow ? 1.744 : 1.072,
            pitch - 0.917,
            id === yellow ? 2 : 1
          )
      if (id === blue) pane(o, f, x, base + pitch + 0.51, 1.074, 1.93)
    }
    return
  }
  if (id === cream && m === 1 && i === 1) {
    f.plate(trim, f.m, base + 1.66, 0.054, L - 0.724, 1.815)
    for (const x of [1.762, 3.431, 5.099]) pane(o, f, x, base + 0.823, 1.415, 1.579)
    lettering(f, '1010', f.m, base + 0.347, 0.062, 0.376, dark)
    return
  }
  if (L < 1.57 || (id === yellow && m === 1 && i === 2)) return
  const count = Math.max(1, Math.floor(L / (id === white ? 3.12 : 2.683)))
  const n = L / count > 3.318 ? 2 : 1
  const width = Math.min(L / count - 0.744, n === 2 ? 1.983 : 1.076)
  for (let j = 0; j < count; j++) {
    const x = ((j + 0.5) * L) / count
    const exit =
      ((id === blue && i === 0) ||
        (id === brick && i === 3) ||
        (id === garage && i === 6) ||
        (id === white && i === 8) ||
        (id === craft && i === 3)) &&
      j === 0
    for (let k = 0; k < levels; k++) {
      if (!k && exit) door(o, f, x, base)
      else pane(o, f, x, base + pitch * k + 0.584, width, Math.min(1.843, pitch - 0.936), n)
    }
  }
}
function rail(o: Pass, f: Face, l: number, r: number, y: number, finish: number, d = 0) {
  if (r - l < 0.14) return
  f.box(finish, (l + r) / 2, y + 0.897, d, r - l, 0.092, 0.094)
  f.box(finish, (l + r) / 2, y + 0.113, d, r - l, 0.081, 0.071)
  const n = Math.ceil((r - l) / (o.near ? 0.156 : 0.308))
  for (let i = 1; i < n; i++) {
    const x = l + ((r - l) * i) / n
    f.plate(finish, x, y + 0.498, d, 0.051, 0.724)
  }
}
function porch(o: Pass) {
  const { b, g, near } = o,
    id = b.id,
    s = entries[id]
  if (!s) return
  const { floor: y, trim, finish } = forms[id]
  const [l, r] = decks[id],
    w = r - l,
    c = (l + r) / 2
  const f = wall(g, entryPoint(s, 0, 0), entryPoint(s, 1, 0), 0)
  f.box(id === yellow ? finish : stonework, c, y - 0.744, -s.back * 0.5, w, 1.406, s.back)
  f.box(id === blue ? oak : linen, c, y - 0.066, -s.back * 0.5, w, 0.132, s.back)
  for (let i = 0; i < s.n; i++) {
    const top = y - ((y - s.toe) * i) / s.n,
      run = s.run / s.n
    const d = (i + 0.5) * run
    f.box(stonework, 0, top - 0.731, d, s.width, 1.46, run)
    if (near) f.box(linen, 0, top - 0.022, d + run * 0.5 - 0.012, s.width + 0.017, 0.037, 0.046)
  }
  const color = id === brick ? finish : trim
  const h =
    {
      [yellow]: 29.145,
      [white]: 28.89,
      [brick]: 29.447,
      [blue]: 29.33,
      [craft]: 29.369,
      [cream]: 29.748,
    }[id] ?? forms[id].soffit
  if (id === cream) {
    door(o, wall(g, entryPoint(s, 0, -0.92), entryPoint(s, 1, -0.92), 0), 0, y)
    return
  }
  const width = id === brick ? 0.467 : id === craft ? 0.413 : 0.244
  const positions =
    id === yellow
      ? [l + 0.24, -1.26, 1.26, r - 0.24]
      : id === blue
        ? [l + 0.28, -2.55, -1.301, 1.39, 4.345, r - 0.28]
        : [l + 0.239, r - 0.239]
  function column(x: number, bottom: number, high: number) {
    f.box(color, x, (bottom + high) / 2, -0.241, width, high - bottom, width)
    for (const t of [bottom + 0.124, high - 0.121]) {
      f.box(color, x, t, -0.241, width + 0.102, 0.227, width + 0.127)
      if (near) f.box(linen, x, t + 0.024, -0.241, width + 0.165, 0.052, width + 0.166)
    }
    if (id === craft) {
      f.box(0xc1ae93, x, bottom + 0.326, -0.24, 0.56, 0.644, 0.577)
      for (const a of [0, 0.192, 0.384]) f.plate(oak, x, high - 0.454 - a, -0.022, 0.08, 0.08)
    }
  }
  for (const x of positions) {
    column(x, y, h)
    if (id === yellow) column(x, h, 31.997)
  }
  const depth = id === brick ? 0.23 : 0.178
  f.box(color, c, h - 0.033, -s.back * 0.5, w + 0.157, depth, s.back + 0.165)
  if (id !== brick) {
    f.box(color, c, h - 0.165, -0.225, w + 0.116, 0.292, 0.249)
    if (near) f.box(linen, c, h - 0.101, -0.08, w + 0.204, 0.083, 0.088)
  }
  for (const [a, z] of [
    [l + 0.166, -s.width / 2 - 0.059],
    [s.width / 2 + 0.059, r - 0.166],
  ]) {
    if (id !== brick && id !== craft) rail(o, f, a, z, y, trim, -0.227)
    if (id === craft && z > 0) rail(o, f, a, z, y, trim, -0.227)
  }
  if (id === yellow) {
    rail(o, f, l + 0.216, r - 0.216, h, trim, -0.224)
    f.box(trim, c, 31.83, -0.25, w + 0.263, 0.297, 0.304)
  }
  if (id === white || id === blue || id === yellow) {
    for (const t of [l + 0.219, r - 0.219]) {
      const j = wall(g, entryPoint(s, t, -s.back), entryPoint(s, t, -0.205), 0)
      rail(o, j, 0, j.length, y, trim)
      if (id === yellow) rail(o, j, 0, j.length, h, trim)
    }
  }
  if (id === brick && near) rail(o, f, l + 0.25, r - 0.25, h + 0.081, dark)
  for (const x of [-1, 1]) {
    const t = (s.width * 0.5 + 0.054) * x
    const height = id === brick ? 0.44 : 0.956
    const a = f.at(t, y + height, 0.018),
      b = f.at(t, s.toe + height, s.run)
    const rise = y - s.toe
    if (id === brick) {
      f.box(finish, t, s.toe + 0.288, s.run / 2, 0.329, 0.78, s.run)
      f.box(trim, t, s.toe + 0.716, s.run / 2, 0.376, 0.094, s.run + 0.06)
    } else if (id !== craft) {
      for (const j of [a, b]) g.box(dark, j[0], j[1] - 0.454, j[2], 0.052, 1.109, 0.052, -0.306)
      f.box(
        trim,
        t,
        y + height - rise / 2,
        s.run / 2,
        0.058,
        0.056,
        Math.hypot(s.run, rise) + 0.08,
        Math.atan2(rise, s.run)
      )
    }
  }
}
export function westTenthNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  if (!isWestTenthNorth(b.id)) return
  const o: Pass = { b, g, near, ground, light },
    start = g.uv.length
  for (const [m, { p, high }] of mass(b).entries()) {
    g.cap(p, high, dark)
    for (let i = 0; i < p.length; i++) facade(o, face(g, p, i), i, m, high)
  }
  porch(o)
  const def = forms[b.id]
  for (const q of def.covers) roof(o, q)
  if (b.id === cream) {
    // Small projecting attic window immediately above the screened porch.
    g.box(def.finish, ...at(-731.145, 277.62, 33.345), 2.75, 1.23, 2.12, -0.306)
    const d = wall(g, avenue(-729.77, 278.68), avenue(-729.77, 276.56), 0)
    d.plate(def.trim, 1.06, 33.396, 0.019, 1.629, 0.582)
    d.plate(dark, 1.06, 33.396, 0.028, 1.436, 0.448)
    for (const t of [0.731, 1.389]) d.plate(def.trim, t, 33.396, 0.033, 0.044, 0.45)
  }
  for (const [u, v, w, d, h] of chimneys[b.id] ?? []) {
    const y = def.soffit
    g.box(b.id === blue ? 0xcaac89 : 0x876150, ...at(u, v, (h + y) / 2), w, h - y, d, -0.306)
    g.box(stonework, ...at(u, v, h - 0.067), w + 0.155, 0.131, d + 0.141, -0.306)
    if (near) g.box(dark, ...at(u, v, h - 0.006), w - 0.162, 0.041, d - 0.193, -0.306)
  }
  probeWindows(g, start, probe)
}
