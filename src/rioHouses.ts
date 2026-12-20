import { lettering } from './rioLetters'
import { avenue, inAvenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import {
  arch,
  cream,
  face,
  glass,
  iron,
  mechanical,
  pearl,
  sand,
  shelf,
  slate,
  steel,
  stone,
  windows,
  type Pass,
  type Plates,
} from './lavacaDetails'
import { rect, gilfillan, martin, sayers, office } from './rioPlan'
import type { Point } from './world'
import type { V } from './mesh'

const pale = 0xf0e7d3,
  ochre = 0xcf8e52,
  terracotta = 0xb57759,
  slateBlue = 0x5d636b
function ring(o: Pass, p: Point[], y: number, Y: number, c: number, brick = false) {
  p.forEach((_, i) => stone(face(o.g, p, i), c, y, Y, brick))
  o.g.cap(p, Y, slate)
}
// Rectangular hips are repeated on the returns, each with its own eave level.
function hip(o: Pass, [p, y, Y]: Plates[number], c: number, e = 0.29) {
  const [x, z] = inAvenue(...p[0]),
    [X, Z] = inAvenue(...p[2]),
    d = 0.41 * Math.min(X - x, Z - z)
  const lower = rect(x - e, z - e, X + e, Z + e),
    upper = rect(x + d, z + d, X - d, Z - d)
  function v([x, z]: Point, h: number): V {
    return [x, h, z]
  }
  lower.forEach((q, i) => {
    const j = (i + 1) % 4,
      f = face(o.g, lower, i)
    o.g.quad(v(q, y!), v(lower[j], y!), v(upper[j], Y), v(upper[i], Y), c)
    f.plate(pearl, f.m, y! - 0.087, 0.005, f.length, 0.185)
    if (o.near) {
      f.box(cream, f.m, y! - 0.167, -e * 0.51, f.length, 0.084, e + 0.088)
      for (let n = 0.4; n < f.length; n += 1.11)
        f.box(sand, n, y! - 0.215, -e * 0.53, 0.107, 0.135, e * 0.94)
    }
  })
  o.g.cap(upper, Y, c)
}
function sash(
  o: Pass,
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  shutters = false,
  bars = 1
) {
  f.plate(pale, t, y + h / 2, 0.068, w + 0.172, h + 0.158)
  windows(f, glass, t, w, y, y + h, 0.088, 1, 1, Math.floor(t * 8 + y))
  f.plate(pearl, t, y + 0.514 * h, 0.108, w, 0.077)
  if (shutters)
    for (const s of [-1, 1]) {
      const x = t + s * (w * 0.74 + 0.073)
      f.plate(0x323a39, x, y + h / 2, 0.082, w * 0.456, h + 0.051)
      if (o.near)
        for (let k = 0; k < 2; k++)
          f.plate(0x24292b, x, y + h * (0.258 + k * 0.484), 0.091, w * 0.371, h * 0.424)
    }
  if (!o.near) return
  shelf(f, cream, t, w + 0.334, y - 0.13, 0.109, 0.17)
  if (bars > 1) {
    for (let k = 1; k < bars; k++)
      f.plate(pearl, t + (k / bars - 0.5) * w, y + h * 0.748, 0.106, 0.035, h * 0.489)
    for (let k = 1; k < 3; k++) f.plate(pearl, t, y + h * (0.518 + k * 0.16), 0.109, w, 0.036)
  }
}
function post(
  f: Face,
  t: number,
  y: number,
  Y: number,
  d: number,
  w: number,
  c: number,
  near: boolean
) {
  f.box(c, t, (y + Y) / 2, d, w, Y - y, w)
  if (near)
    for (const b of [y + 0.135, Y - 0.15]) {
      f.box(pearl, t, b, d, w + 0.148, 0.242, w + 0.148)
      f.box(cream, t, b + 0.113, d, w + 0.22, 0.063, w + 0.22)
    }
}
function balusters(f: Face, x: number, w: number, y: number, d: number, near: boolean) {
  for (const h of [0.145, 0.857]) f.box(cream, x, y + h, d, w, 0.122, 0.16)
  const n = Math.ceil(w / (near ? 0.18 : 0.34))
  for (let i = 0; i < n; i++) {
    const t = x + w * ((i + 0.5) / n - 0.5)
    f.plate(pearl, t, y + 0.49, d + 0.042, 0.083, 0.65)
    if (near) f.plate(pale, t, y + 0.44, d + 0.048, 0.114, 0.261)
  }
}
function door(f: Face, x: number, y: number) {
  f.plate(0x4d3428, x, y + 1.39, 0.073, 1.78, 2.78)
  for (const s of [-1, 1]) {
    windows(f, 0x363638, x + s * 0.39, 0.626, y + 0.88, y + 2.25, 0.093, 1)
    f.box(0xa47a4f, x + s * 0.13, y + 1.08, 0.139, 0.054, 0.44, 0.087)
  }
  f.plate(pearl, x, y + 2.759, 0.128, 2.12, 0.192)
}
function gable(o: Pass, f: Face, x: number, y: number, w: number, h: number, d: number, c: number) {
  const l = f.at(x - w / 2, y, d),
    r = f.at(x + w / 2, y, d),
    top = f.at(x, y + h, d)
  const j = o.g.pos.length / 3
  for (const p of [l, r, top]) o.g.vertex(...p, c)
  o.g.idx.push(j, j + 1, j + 2)
  for (const s of [-1, 1]) {
    const outer = f.at(x + (s * w) / 2, y, d),
      mid = f.at(x, y + h, d - 4.01)
    o.g.quad(top, outer, f.at(x + (s * w) / 2, y, d - 4.01), mid, slateBlue)
    f.box(
      pale,
      x + s * w * 0.25,
      y + h * 0.5,
      d + 0.092,
      Math.hypot(w * 0.5, h) + 0.156,
      0.181,
      0.223,
      0,
      -s * Math.atan2(h, w * 0.5)
    )
  }
  f.box(cream, x, y, d + 0.05, w, 0.223, 0.35)
}

// The south porch is open through both galleries. Set back the enclosed
// wall by the porch depth so the stair and shadow meet the lower deck.
function martinHouse(o: Pass, q: Plates) {
  const { g, near } = o,
    p = q[0][0],
    c = 0xc3a476
  const plan = [
    ...p.slice(0, 8),
    avenue(-632.04, 650.71),
    avenue(-632.04, 648.27),
    avenue(-622.73, 648.27),
    ...p.slice(9),
  ]
  ring(o, plan, 21.2, 30.12, c, true)
  for (const roof of q.slice(1, 4)) hip(o, roof, slateBlue)
  ring(o, q[4][0], 31, 34.96, terracotta, true)
  const wing = face(g, plan, 7),
    f = face(g, plan, 9)
  for (let j = 0; j < 2; j++) {
    const y = 23.48 + j * 3.32
    for (const x of [1.27, 3.59]) sash(o, wing, x, y + 0.587, 1.016, 2.04, true)
    for (const t of [1.82, 4.86, 7.79])
      if (j === 0 && t === 1.82) door(f, t, y)
      else sash(o, f, t, y + 0.37, 1.11, 2.314)
    f.box(cream, f.m, y - 0.146, 1.224, f.length + 0.25, 0.315, 2.731)
    for (const t of [0.18, 3.38, 6.08, 9.094]) post(f, t, y, y + 3.25, 2.271, 0.209, pale, near)
    balusters(f, j ? f.m : 6.29, j ? 9.28 : 5.83, y, 2.294, near)
  }
  for (const i of [2, 4, 6, 11, 13, 15]) {
    const side = face(g, plan, i),
      count = Math.round(side.length / 3.25)
    for (let j = 0; j < count; j++)
      for (let k = 0; k < 2; k++)
        sash(o, side, ((j + 0.5) * side.length) / count, 24.05 + k * 3.32, 1.01, 1.94)
  }
  f.box(cream, f.m, 29.92, 1.385, 9.763, 0.434, 2.94)
  f.box(0x424448, 1.792, 26.181, 2.759, 3.045, 0.111, 1.55, 0.366)
  f.plate(0x434344, 1.792, 25.811, 3.464, 3.045, 0.263)
  if (near) lettering(f, '600', 1.792, 25.81, 3.472, 0.141, pale)
  gable(o, wing, wing.m, 30.17, 5.36, 2.19, 0.43, 0x575659)
  for (let k = 0; k < 5; k++) wing.plate(iron, wing.m, 30.48 + k * 0.107, 0.459, 1.52, 0.068)
  const dormer = rect(-629.19, 649.51, -626.48, 649.99)
  ring(o, dormer, 29.99, 31.92, cream)
  const facelet = face(g, dormer, 1)
  gable(o, facelet, facelet.m, 31.9, 3.19, 1.02, 0.17, 0x696866)
  for (const s of [-1, 1]) sash(o, facelet, facelet.m + s * 0.524, 30.46, 0.821, 1.178)
}
function sayersHouse(o: Pass, q: Plates) {
  const { g, near, b } = o
  ring(o, b.p, 17, 27.52, ochre)
  hip(o, q[1], 0x686056, 0.53)
  ring(o, q[2][0], 27.5, 30.34, ochre)
  hip(o, [q[2][0], 30.32, 30.88], slate, 0.52)
  ring(o, q[3][0], 26.8, 32.32, 0xb6a28c, true)
  for (let i = 0; i < 4; i++) {
    const f = face(g, b.p, i)
    shelf(f, pale, f.m, f.length, 27.04, 0.262, 0.335)
    shelf(f, pearl, f.m, f.length, 20.21, 0.186, 0.196)
    const n = i ? 5 : 3
    for (let j = 0; j < n; j++)
      for (let k = 0; k < 2; k++) {
        if (!i && j === 1 && k === 0) continue
        sash(
          o,
          f,
          ((j + 0.5) * f.length) / n,
          20.95 + k * 3.431,
          i ? 0.94 : 1.762,
          2.287,
          false,
          i ? 1 : 4
        )
      }
  }
  const west = face(g, b.p, 0),
    x = 7.98
  const dormer = face(g, q[2][0], 0)
  for (const dir of [-1, 1]) sash(o, dormer, dormer.m + dir * 1.018, 27.9, 1.494, 1.593, false, 3)
  for (const t of [0.32, west.length - 0.32]) {
    west.box(sand, t, 23.58, 0.073, 0.188, 7.42, 0.15)
    if (near)
      for (const h of [20.96, 23.75, 26.69]) west.box(iron, t, h, 0.087, 0.223, 0.066, 0.193)
  }
  // The March 2026 existing-condition photograph shows boarded doors.
  for (let i = 0; i < 8; i++)
    west.plate(i % 3 ? 0xb98251 : 0xb0744a, x + (i - 3.5) * 0.433, 21.89, 0.104, 0.424, 3.12)
  for (const t of [20.38, 23.79]) west.box(pale, x, t - 0.116, 1.153, 6.83, 0.259, 2.674)
  for (const s of [-1, 1]) {
    const t = x + s * 2.55
    post(west, t, 20.31, 23.75, 1.814, 0.778, pearl, near)
    post(west, t, 23.75, 24.72, 2.27, 0.456, pale, near)
    if (near)
      for (let k = 0; k < 8; k++) west.plate(0xaaa295, t, 20.63 + k * 0.39, 2.21, 0.782, 0.026)
  }
  balusters(west, x, 4.73, 23.8, 2.28, near)
  if (near)
    for (let i = 0; i < 6; i++)
      for (const sign of [-1, 1])
        west.box(cream, x + (i - 2.5) * 0.745, 24.31, 2.37, 0.909, 0.078, 0.081, 0, sign * 0.673)
}

// Through arches for the entry, east loggia and west porte cochere.
function arcade(f: Face, x: number, y: number, w: number, h: number, d: number, c: number) {
  const r = w * 0.5
  for (let j = 0; j < 16; j++) {
    const edge = (i: number, z: number) =>
      f.at(x - r * Math.cos((i * Math.PI) / 16), y + h * Math.sin((i * Math.PI) / 16), z)
    const top = (i: number) => f.at(x - r * Math.cos((i * Math.PI) / 16), y + h + 0.416, d)
    f.g.quad(edge(j, d), edge(j + 1, d), top(j + 1), top(j), c)
    f.g.quad(edge(j, d), edge(j + 1, d), edge(j + 1, d - 0.383), edge(j, d - 0.383), sand)
  }
}
function mission(o: Pass, q: Plates) {
  const { g, near } = o,
    body = rect(-648.91, 581.72, -632.34, 600.99)
  ring(o, body, 21.38, 33.41, terracotta, true)
  hip(o, q[2], 0x634741, 0.78)
  ring(o, q[3][0], 23, 32.46, terracotta, true)
  hip(o, [q[3][0], 32.46, 34.24], 0x6f5041)
  const north = face(g, body, 3),
    x = north.m + 0.18
  for (let i = 0; i < 4; i++) {
    const f = face(g, body, i)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 2; k++) {
        if (i === 3 && j === 2) continue
        if (i === 3 && j % 2 === 0) continue
        sash(o, f, ((j + 0.5) * f.length) / 5, 26.07 + 3.79 * k, 1.424, 2.43, false, 4)
      }
  }
  door(north, x, 25.51)
  // Shaped Mission parapet with a raised center, inset attic light and cap.
  const profile = [
    0, 0.06, 0.37, 0.43, 0.48, 0.51, 0.64, 0.75, 1, 1.18, 1.22, 1.25, 1.42, 1.73, 1.91, 2.08, 2.21,
    2.26,
  ]
  const screen = wall(g, avenue(-637.19, 580.9), avenue(-644.49, 580.9), 0)
  for (const s of [-1, 1])
    for (let i = 0; i < profile.length - 1; i++) {
      const x = screen.m + s * (3.65 - (i * 3.65) / (profile.length - 1)),
        X = x - (s * 3.65) / (profile.length - 1),
        y = 33.51 + profile[i],
        Y = 33.51 + profile[i + 1]
      g.quad(
        screen.at(x, 33.241, 0),
        screen.at(X, 33.241, 0),
        screen.at(X, Y, 0),
        screen.at(x, y, 0),
        terracotta
      )
      g.quad(
        screen.at(x, y, 0.085),
        screen.at(X, Y, 0.085),
        screen.at(X, Y, -0.39),
        screen.at(x, y, -0.39),
        slate
      )
    }
  screen.plate(sand, screen.m, 34.37, 0.02, 1.72, 1.86)
  sash(o, screen, screen.m, 33.73, 0.91, 1.22, false, 3)
  arch(screen, screen.m, 34.88, 0.47, 0.26, 0.14, 0.115, cream)
  for (const side of [-1, 1]) north.box(pearl, x + side * 2.089, 26.93, 2.207, 0.62, 3.07, 0.756)
  arcade(north, x, 28.13, 3.55, 1.043, 2.611, sand)
  north.box(cream, x, 25.39, 1.352, 5.41, 0.245, 2.748)
  north.box(0x644534, x, 29.59, 1.36, 6.63, 0.41, 3.03)
  north.box(pearl, x, 29.78, 1.224, 4.16, 0.18, 2.72)
  balusters(north, x, 4.18, 29.81, 2.33, near)
  sash(o, north, x, 29.83, 2.73, 2.4, false, 4)
  for (const s of [-1, 1]) {
    const t = x + 1.622 * s
    post(north, t, 29.85, 32.36, 0.22, 0.201, pearl, near)
    north.box(cream, t, 32.31, 0.22, 0.51, 0.232, 0.419)
  }
  shelf(north, cream, x, 3.86, 32.35, 0.201, 0.459)
  const wing = face(g, q[4][0], 3)
  for (const i of [1, 3]) {
    const f = face(g, q[4][0], i)
    for (const s of [-1, 1])
      post(f, f.m + s * (wing.m - 0.35), 22.61, 29.38, 0, 0.704, terracotta, near)
    arcade(f, f.m, 27.7, wing.length - 1.38, 1.21, 0.271, terracotta)
  }
  hip(o, q[4], 0x664035)
  const east = face(g, rect(-632.32, 581.89, -628.91, 593.01), 2)
  for (let k = 0; k < 3; k++) {
    const t = ((k + 0.5) * east.length) / 3
    arcade(east, t, 27.51, 3.08, 1.497, 0.182, terracotta)
  }
  for (let k = 0; k <= 3; k++) {
    const t = (k * east.length) / 3
    post(east, t, 23.3, 29.39, 0, 0.644, terracotta, near)
    post(east, t, 29.39, 33.39, 0, 0.251, pale, near)
  }
  east.box(cream, east.m, 29.37, -1.712, east.length + 0.33, 0.248, 3.72)
  balusters(east, east.m, east.length, 29.51, 0.017, near)
  const end = wall(g, avenue(-628.91, 581.89), avenue(-632.32, 581.89), 0)
  arcade(end, end.m, 27.52, 2.814, 1.432, 0.136, terracotta)
  balusters(end, end.m, end.length, 29.51, 0.04, near)
}
export function homes(o: Pass, q: Plates) {
  const { g, b } = o
  if (b.id === martin) return martinHouse(o, q)
  if (b.id === sayers) return sayersHouse(o, q)
  if (b.id === gilfillan) return mission(o, q)
  const main = b.id === office
  ring(o, b.p, 16.11, q[0][2], main ? 0x895a4b : 0xc49f77, true)
  if (main) mechanical(o, q[1])
  else hip(o, q[1], steel, 0.13)
  b.p.forEach((_, i) => {
    const f = face(g, b.p, i),
      n = main ? (i % 2 ? 10 : 3) : i % 2 ? 1 : 2
    for (let k = 0; k < n; k++)
      for (let r = 0; r < (main ? 2 : 1); r++) {
        const t = ((k + 0.5) * f.length) / n
        if (main && r === 0 && k === 1 && i === 0) door(f, t, 18.83)
        else if (main) {
          windows(
            f,
            0x313c42,
            t,
            f.length / n - 0.404,
            19.13 + 3.135 * r,
            21.32 + 3.136 * r,
            0.093,
            2,
            1,
            k
          )
          f.plate(iron, t, 21.34 + r * 3.135, 0.116, f.length / n - 0.242, 0.114)
        } else sash(o, f, t, 23.62, 1.12, 1.613, true)
      }
    shelf(f, main ? iron : sand, f.m, f.length, q[0][2] - 0.29, 0.179, 0.222)
  })
}
