import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import { lettering } from './rioLetters'
import {
  office408,
  lowHouse,
  apartments1100,
  outbuilding,
  centralChristian,
  guadalupeWestPlates,
} from './guadalupeWestPlan'
import { probeWindows } from './windowGrid'
import {
  arch,
  steel,
  iron,
  silver,
  glass,
  cream,
  pearl,
  sand,
  slate,
  face,
  level,
  mechanical,
  pier,
  shelf,
  windows,
  stone,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'

const brick = 0xc99971,
  trim = 0xe3ceb0,
  umber = 0x925e44,
  walnut = 0x543d31,
  terracotta = 0xa6472c,
  patina = 0x594139
function tri(g: Batch, c: number, a: V, b: V, d: V) {
  const k = g.pos.length / 3
  for (const p of [a, b, d]) g.vertex(...p, c)
  g.idx.push(k, k + 1, k + 2)
}
function mix(a: V, b: V, t: number): V {
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]
}
// Input is clockwise from the left eave corner on a short side.
// Keep hips continuous even where the City's four corners are skewed.
function pitched(
  o: Pass,
  p: Point[],
  eave: number,
  ridge: number,
  hip: number,
  color: number,
  wall = brick
) {
  const { g, near } = o
  const [a, b, c, d] = p.map(([x, z]): V => [x, eave, z])
  const l = mix(mix(a, b, 0.5), mix(c, d, 0.5), hip),
    r = mix(mix(c, d, 0.5), mix(a, b, 0.5), hip)
  l[1] = r[1] = ridge
  tri(g, hip ? color : wall, a, b, l)
  tri(g, hip ? color : wall, c, d, r)
  const n = near && color === terracotta ? 18 : 1
  for (const [A, B, C, D] of [
    [b, c, l, r],
    [d, a, r, l],
  ]) {
    for (let j = 0; j < n; j++) {
      const t = j / n,
        T = (j + 1) / n
      g.quad(
        mix(A, C, t),
        mix(B, D, t),
        mix(B, D, T),
        mix(A, C, T),
        n > 1 ? [terracotta, 0xb35634, 0xa94c2e, 0xb85436][j % 4] : color
      )
    }
  }
}
function framed(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  near: boolean,
  c = iron,
  rows = 1
) {
  f.plate(c, x, y + h / 2, 0.034, w + 0.147, h + 0.147)
  windows(f, glass, x, w, y, y + h, 0.048, n, rows, Math.round(x * 11))
  if (!near) return
  for (let j = 1; j < n; j++) f.plate(c, x + w * (j / n - 0.5), y + h / 2, 0.071, 0.052, h)
  for (let j = 1; j < rows; j++) f.plate(c, x, y + (h * j) / rows, 0.077, w, 0.041)
}
function office(o: Pass, plates: Plates) {
  const {
    g,
    near,
    b: { p },
    ground,
    light,
  } = o
  g.cap(p, 55.85, slate)
  for (const plate of plates.slice(1)) mechanical(o, plate, steel)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, 0xc7b59d, 30, 56.93, true)
    shelf(f, silver, f.m, f.length, 56.92, 0.155, 0.095)
    if (![1, 2, 5, 6].includes(i)) continue
    const cols = i === 1 ? 3 : i === 5 ? 2 : 5
    const pitch = (f.length - 1.18) / cols
    for (let k = 0; k < 4; k++) {
      const y = 39.24 + 4.18 * k
      for (let j = 0; j < cols; j++) {
        const x = 0.59 + pitch * (j + 0.5)
        framed(f, x, y, pitch - 0.51, 2.965, 3, near, iron)
        if (near) f.plate(iron, x, y + 2.382, 0.078, pitch - 0.51, 0.089)
      }
      f.plate(0xac9075, f.m, y - 0.334, 0.044, f.length, 0.152)
    }
    if (i !== 1) continue
    // West Eleventh. Two door pairs flank the diner's central fixed light.
    const x = 6.176,
      y = level(f, x, ground)
    for (const s of [-1, 0, 1]) {
      const t = x + 1.77 * s,
        base = level(f, t, ground)
      framed(f, t, base - 0.137, 1.721, 3.188, s ? 2 : 1, true)
      f.plate(iron, t, base + 2.319, 0.093, 1.75, 0.107)
      if (near && s)
        for (const side of [-1, 1])
          f.box(silver, t + 0.104 * side, base + 1.134, 0.126, 0.038, 0.395, 0.087)
    }
    framed(f, 1.385, y - 0.393, 1.77, 3.482, 2, near)
    shelf(f, steel, x, 6.79, y + 3.079, 0.175, 2.06, 0x4b4948)
    shelf(f, iron, x, 6.24, y + 4.008, 0.256, 1.399)
    for (const h of [4.291, 5.319]) f.plate(iron, x, y + h, 1.398, 6.245, 0.094)
    for (let j = 0; j <= 28; j++)
      f.plate(iron, x - 3.094 + (6.188 * j) / 28, y + 4.782, 1.394, j % 7 ? 0.032 : 0.077, 1.063)
    for (const s of [-1, 1]) f.box(iron, x + 3.102 * s, y + 5.32, 0.721, 0.069, 0.087, 1.391)
    f.plate(iron, x, y + 3.184, 2.08, 2.32, 0.508)
    lettering(f, 'DINER', x, y + 3.186, 2.1, 0.331, 0x66dfc3, near ? light : undefined)
    if (near && light)
      for (const t of [-2.4, -1.2, 0, 1.2, 2.4])
        light.cyl(0xffe4bc, ...f.at(x + t, y + 3.074, 1.364), 0.064, 0.022, 0, 0, 7)
  }
}
function houses(o: Pass, top: number) {
  const {
    g,
    b: { p, id },
    near,
    ground,
  } = o
  const large = id === apartments1100,
    small = id === outbuilding
  const q = large ? [p[6], p[7], p[0], p[1]] : small ? [p[3], p[0], p[1], p[2]] : [p[1], p[2], p[7], p[0]]
  g.cap(p, top, slate)
  pitched(
    o,
    q,
    top,
    large ? 46.72 : small ? 40.36 : 41.39,
    large ? 0.235 : small ? 0 : 0.149,
    0x656061,
    sand
  )
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, large ? 0xb18b71 : small ? 0xa69b80 : pearl, 32, top, large)
    shelf(f, large ? cream : steel, f.m, f.length, top - 0.203, 0.203, 0.147)
    if (small) {
      if (i === 3) framed(f, f.m, 38.008, 1.561, 1.106, 3, near, steel)
      if (i === 0) {
        const y = level(f, f.m, ground)
        f.plate(steel, f.m, y + 1.063, 0.05, 2.886, 2.253)
        if (near)
          for (let j = 0; j < 9; j++) f.plate(iron, f.m, y + 0.191 + j * 0.221, 0.076, 2.826, 0.021)
      }
      continue
    }
    if (f.length < 4) continue
    const door = large ? i === 7 : i === 1
    const n = door ? (large ? 5 : 3) : Math.max(1, Math.round(f.length / 3.521))
    for (let j = 0; j < n; j++) {
      const x = (f.length * (j + 0.5)) / n
      const y = level(f, x, ground)
      for (let r = 0; r < (large ? 2 : 1); r++) {
        if (!r && door && j === Math.floor(n / 2)) {
          f.plate(walnut, x, y + 1.133, 0.047, 1.554, 2.416)
          framed(f, x, y + 0.891, 1.158, 1.133, 2, near, sand)
          shelf(f, cream, x, 2.035, y + 2.396, 0.189, 0.593)
        } else {
          const h = large ? 36.94 + 3.465 * r : 37.146
          framed(f, x, h, 1.474, 1.76, 2, near, cream, 2)
          if (near) shelf(f, sand, x, 1.668, h - 0.169, 0.139, 0.148)
        }
      }
    }
  }
}

// Alternating masonry around the Guadalupe openings.
function ring(f: Face, x: number, y: number, r: number, w: number, d: number, n: number) {
  const p = (i: number, t: number) =>
    f.at(x + Math.cos((i * Math.PI) / n) * t, y + Math.sin((i * Math.PI) / n) * t, d)
  for (let i = 0; i < n; i++)
    f.g.quad(p(i, r), p(i, r + w), p(i + 1, r + w), p(i + 1, r), i % 3 === 1 ? cream : trim)
}
// Small round stone reliefs either side of both entry portals.
function roundel(f: Face, x: number, y: number) {
  const at = (j: number, r: number) =>
    f.at(x + r * Math.cos((j * Math.PI) / 8), y + r * Math.sin((j * Math.PI) / 8), 0.173)
  for (let j = 0; j < 16; j++) {
    tri(f.g, umber, f.at(x, y, 0.143), at(j, 0.403), at(j + 1, 0.403))
    f.g.quad(at(j, 0.403), at(j, 0.49), at(j + 1, 0.49), at(j + 1, 0.403), cream)
  }
  f.plate(cream, x, y, 0.184, 0.096, 0.855)
  f.plate(cream, x, y, 0.188, 0.84, 0.094)
}
function eastPortal(o: Pass, f: Face) {
  const { g, near, ground } = o
  const x = f.m,
    y = level(f, x, ground)
  for (const s of [-1, 1]) {
    pier(f, brick, x + s * (x - 0.46), 0.84, 36.97, 51.15, 0.217)
    shelf(f, sand, x + s * (x - 0.49), 0.945, 46.43, 0.19, 0.284)
    for (let j = 0; j < 3; j++)
      pier(
        f,
        j === 1 ? umber : trim,
        x + s * (3.079 + j * 0.249),
        0.218,
        y - 0.51,
        47.047,
        0.208 - j * 0.048
      )
  }
  const r = 2.896
  arch(f, x, 47.047, r, r, 0.112, 0.093, cream, near ? 22 : 12)
  ring(f, x, 47.047, 3.008, 0.252, 0.152, near ? 22 : 12)
  ring(f, x, 47.047, 3.26, 0.286, 0.097, near ? 24 : 12)
  ring(f, x, 47.047, 3.546, 0.313, 0.071, near ? 27 : 12)
  windows(f, 0x364355, x, 2 * r, 42.189, 47.047, 0.066, 6, 2, 12)
  shelf(f, cream, x, 5.961, 41.12, 1.077, 0.173)
  for (let j = -1; j <= 1; j++) {
    const t = x + 1.938 * j
    f.plate(walnut, t, (y + 41.12) / 2, 0.086, 1.924, 41.25 - y)
    if (near) {
      windows(f, 0x485053, t, 1.573, y + 0.385, 40.85, 0.146, 2, 2, j + 29)
      for (let k = -2; k <= 2; k++) f.plate(trim, t + k * 0.34, (y + 41.17) / 2, 0.213, 0.051, 41.25 - y)
    }
    pier(f, trim, t - 0.93, 0.119, y - 0.34, 41.12, 0.235)
  }
  for (let j = -3; j <= 3; j++) {
    const t = x + (j * r) / 3
    f.plate(cream, t, 44.61, 0.123, 0.084, 4.94)
  }
  if (near) {
    for (const h of [43.856, 45.604, 47.019]) f.plate(sand, x, h, 0.142, r * 2, 0.076)
    ring(f, x, 47.047, 1.676, 0.084, 0.147, 21)
    for (let j = 1; j < 10; j++) {
      const a = (Math.PI * j) / 10,
        point = (r: number, dx: number) =>
          f.at(x + Math.cos(a) * r + Math.sin(a) * dx, 47.047 + Math.sin(a) * r - Math.cos(a) * dx, 0.149)
      g.quad(point(1.716, -0.039), point(2.91, -0.039), point(2.91, 0.039), point(1.716, 0.039), trim)
    }
    for (let j = -4; j <= 4; j++) f.plate(sand, x + j * 0.604, 41.657, 0.193, 0.142, 0.469)
  }
  for (let j = 0; j < 3; j++) {
    const d = (3 - j) * 0.458
    f.box(pearl, x, y - 0.313 + j * 0.099, d / 2, 6.32, 0.694, d)
  }
  f.plate(cream, x, 53.028, 0.114, 0.159, 1.224)
  f.plate(cream, x, 53.205, 0.114, 0.805, 0.138)
}
function nave(o: Pass, p: Point[]) {
  const { g, near } = o
  pitched(o, p, 51.15, 54.13, 0, terracotta)
  for (let i = 0; i < 4; i++) {
    const f = face(g, p, i)
    stone(f, brick, i % 2 ? 44.3 : 34.5, 51.15, true)
    if (i % 2 === 0) {
      const peak = f.at(f.m, 54.13, 0.117)
      for (const j of [0, f.length])
        g.quad(f.at(j, 51.15, 0.117), peak, f.at(f.m, 53.87, 0.117), f.at(j, 50.89, 0.117), trim)
      // Piers at the ridge ends rise above the tiled surface.
      f.box(sand, f.m, 55.128, -0.256, 0.63, 2.18, 0.696)
      if (i === 2) {
        eastPortal(o, f)
        if (near)
          for (let j = -11; j <= 11; j++) {
            if (!j) continue
            const dy = 53.678 - Math.abs(j) * 0.25
            f.plate(j % 3 ? trim : umber, f.m + j * 0.427, dy, 0.133, 0.234, 0.207)
            f.plate(umber, f.m + j * 0.427, dy - 0.177, 0.135, 0.104, 0.136)
          }
      }
      continue
    }
    shelf(f, patina, f.m, f.length, 51.026, 0.144, 0.231)
    const n = 7,
      w = (f.length - 3.21) / n
    for (let k = 0; k < n; k++) {
      const x = 1.605 + w * (k + 0.5)
      framed(f, x, 47.488, 1.323, 2.12, 1, near, umber, 3)
      if (near) {
        for (let l = 0; l < 5; l++) f.plate(trim, x + (l - 2) * 0.639, 50.247, 0.083, 0.269, 0.49)
        pier(f, brick, x - w / 2, 0.34, 45.981, 51.026, 0.124)
        shelf(f, trim, x, 1.61, 47.325, 0.148, 0.161)
      }
    }
  }
}
function aisle(o: Pass, p: Point[], south: boolean) {
  const { g, near } = o
  const aisleWindows = 7
  g.cap(p, 44.3, terracotta)
  const inner = south ? [p[0], p[11]] : [p[3], p[4]]
  const [A, B] = south ? [p[7], p[8]] : [p[8], p[7]]
  const extent = face(g, inner, 0)
  const left = south ? 11.92 : 9.89
  const right = south ? 30.11 : 30.28
  const a: V = [A[0], 44.3, A[1]],
    b: V = [B[0], 44.3, B[1]]
  const c = extent.at(left, 45.997, 0),
    d = extent.at(right, 45.997, 0)
  g.quad(a, b, d, c, terracotta)
  tri(g, brick, a, c, extent.at(left, 44.3, 0))
  tri(g, brick, b, d, extent.at(right, 44.3, 0))
  for (let i = 0; i < p.length; i++) {
    if (i === (south ? p.length - 1 : 3)) continue
    const f = face(g, p, i)
    stone(f, brick, 35, 44.3, true)
    shelf(f, patina, f.m, f.length, 44.17, 0.134, 0.147)
    if (i === aisleWindows) {
      const n = 5
      for (let j = 0; j < n; j++) {
        const x = (f.length * (j + 0.5)) / n
        framed(f, x, 39.243, 1.393, 3.251, 2, near, walnut, 3)
        arch(f, x, 42.494, 0.697, 0.697, 0.186, 0.075, trim, near ? 12 : 6)
        if (near) shelf(f, sand, x, 1.819, 39.092, 0.145, 0.188)
      }
    }
    if (i === (south ? 9 : 5)) {
      framed(f, f.m, 39.533, 0.815, 2.755, 1, near, walnut, 3)
      arch(f, f.m, 42.288, 0.416, 0.47, 0.109, 0.08, trim, 8)
    }
    if (i === (south ? 10 : 4)) {
      if (near) {
        roundel(f, f.length * (south ? 0.66 : 0.34), 39.406)
        for (let j = 0; j < 7; j++) f.plate(0xb18462, f.m, 39.98 + j * 0.442, 0.038, f.length, 0.057)
      }
      shelf(f, sand, f.m, f.length, 38.36, 0.217, 0.192)
      shelf(f, trim, f.m, f.length, 43.21, 0.212, 0.147)
      if (near) for (let j = 0; j < 5; j++) f.plate(umber, f.m, 43.57 + j * 0.106, 0.066, f.length, 0.048)
    }
  }
}
function link(o: Pass, p: Point[]) {
  const { g, near } = o
  stone(face(g, p, 0), brick, 35.138, 46.08, true)
  stone(face(g, p, 4), brick, 44.3, 46.08, true)
  for (const i of [1, 3]) {
    const f = face(g, p, i)
    stone(f, brick, 35.138, 46.08, true)
    for (let j = 0; j < 4; j++) {
      const x = (f.length * (j + 0.5)) / 4
      framed(f, x, 43.01, 1.438, 2.423, 3, near, trim, 3)
      if (i === 3) {
        f.plate(0x302a26, x, 39.428, 0.038, 2.042, 3.776)
        arch(f, x, 41.31, 1.021, 0.891, 0.239, 0.071, trim, near ? 11 : 6)
      }
    }
    shelf(f, patina, f.m, f.length, 45.88, 0.227, 0.23)
    if (i === 3) shelf(f, terracotta, f.m, f.length, 42.394, 0.281, 0.719)
  }
  g.cap(p, 46.08, terracotta)
  pitched(o, [p[2], p[3], p[4], p[1]], 46.08, 47.87, 0.19, terracotta)
}
function school(o: Pass, p: Point[]) {
  const { g, near, ground } = o
  g.cap(p, 49.98, terracotta)
  pitched(o, [p[0], p[6], p[7], p[8]], 49.98, 51.18, 0.169, terracotta)
  for (let i = 0; i < p.length; i++) {
    if (i === p.length - 1) continue
    const f = face(g, p, i)
    stone(f, brick, 35, 49.98, true)
    shelf(f, patina, f.m, f.length, 49.809, 0.17, 0.221)
    if (i !== 7) {
      if (f.length < 5) continue
      const n = Math.round(f.length / 3.389)
      for (let j = 0; j < n; j++)
        for (let r = 0; r < 3; r++)
          framed(f, (f.length * (j + 0.5)) / n, 38.48 + 3.926 * r, 1.56, 2.108, 3, near, steel, 3)
      continue
    }
    const m = f.m,
      y = level(f, m, ground)
    for (const h of [40.96, 43.44, 46.026]) shelf(f, sand, m, f.length - 0.83, h, 0.163, 0.19)
    for (const h of [43.71, 46.98])
      for (let j = -1; j <= 1; j++) framed(f, m + j * 2.417, h, 1.397, 2.02, 3, near, steel, 3)
    for (const s of [-1, 1]) {
      const x = m + s * (m - 1.826)
      pier(f, brick, x, 2.67, 36.62, 47.11, 0.224)
      tri(g, trim, f.at(x - 1.51, 47.11, 0.254), f.at(x + 1.51, 47.11, 0.254), f.at(x, 47.915, 0.254))
      f.plate(walnut, x, 46.156, 0.249, 0.788, 1.775)
      f.plate(cream, x, 46.156, 0.266, 0.437, 1.359)
      if (near) {
        roundel(f, m + s * 2.498, y + 1.996)
        for (let j = 0; j < 7; j++) f.plate(0xb18462, x, 37.65 + j * 0.456, 0.235, 2.65, 0.063)
        for (let j = 0; j < 6; j++)
          f.plate(umber, m + s * (1.594 + 0.31 * j), 42.048, 0.084, 0.127, 1.325)
        for (let j = 0; j < 8; j++)
          f.plate(trim, m + s * (1.238 + 0.302 * j), 43.067, 0.102, 0.143, 0.276)
      }
      if (near) for (const t of [-1, 1]) f.plate(trim, x + 1.26 * t, 43.93, 0.245, 0.174, 6.226)
      g.cyl(trim, ...f.at(m + 1.259 * s, (y + 41.083) / 2, 0.423), 0.21, 41.147 - y, 0, 0, near ? 10 : 6)
      shelf(f, cream, m + 1.259 * s, 0.638, 40.856, 0.202, 0.686)
    }
    f.plate(walnut, m, (y + 41.038) / 2, 0.068, 2.294, 41.28 - y)
    arch(f, m, 41.033, 1.263, 1.189, 0.237, 0.326, trim, near ? 16 : 8)
    if (near) {
      for (let j = -9; j <= 9; j++)
        for (let i = 0; i < 2; i++)
          f.plate(j % 2 ? umber : trim, m + j * 0.37, 46.546 + i * 0.173, 0.086, 0.177, 0.149)
      for (const s of [-1, 1]) {
        windows(f, glass, m + 0.546 * s, 0.71, y + 1.832, y + 2.435, 0.092, 2, 2, 43 + s)
        f.plate(trim, m + 0.546 * s, y + 2.133, 0.108, 0.038, 0.603)
        f.box(sand, m + 0.117 * s, y + 1.134, 0.137, 0.057, 0.255, 0.11)
      }
    }
  }
}
function church(o: Pass, plates: Plates) {
  const { g, near } = o
  aisle(o, plates[0][0], false)
  nave(o, plates[1][0])
  aisle(o, plates[2][0], true)
  link(o, plates[3][0])
  school(o, plates[4][0])
  const [p, , H] = plates[9]
  g.cap(p, H, slate)
  for (let i = 0; i < 4; i++) {
    const f = face(g, p, i)
    stone(f, brick, i === 1 || i === 2 ? 35.76 : 44.3, H, true)
    shelf(f, sand, f.m, f.length, 51.678, 0.159, 0.106)
    if (i === 3) continue
    for (const s of [-1, 1]) {
      const x = f.m + s * 0.786
      framed(f, x, 46.993, 1.039, 1.916, 1, near, trim)
      arch(f, x, 48.909, 0.519, 0.559, 0.094, 0.068, trim, near ? 10 : 6)
    }
    shelf(f, cream, f.m, 3.218, 46.635, 0.239, 0.399)
  }
}

export function guadalupeWest(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const o = { b, g, ground, near, light },
    first = g.uv.length,
    plates = guadalupeWestPlates(b)
  if (b.id === centralChristian) church(o, plates)
  else if (b.id === office408) office(o, plates)
  else if ([lowHouse, apartments1100, outbuilding].includes(b.id)) houses(o, plates[0][2])
  probeWindows(g, first, probe)
}
