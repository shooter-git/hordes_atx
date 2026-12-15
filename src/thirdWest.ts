import { wall, type Face } from './frontage'
import { colorado303, koppelRow, thirdWestPlates } from './thirdWestPlan'
import { probeWindows, windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
type Plates = ReturnType<typeof thirdWestPlates>

const black = 0x222527,
  iron = 0x36393a,
  slate = 0x51595b,
  bronze = 0x92724b,
  cream = 0xded4be,
  chalk = 0xe4e1d8,
  buff = 0xc9b79e,
  oak = 0x795137,
  red = 0x874b3e,
  sand = 0xbb9a72,
  putty = 0x938879,
  glass = 0x354149,
  blue = 0x355463,
  steel = 0x768287,
  ash = 0xb6b8b4,
  pine = 0x214c49

function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function atGrade(f: Face, t: number, ground: Grade) {
  const [x, , z] = f.at(t, 0, 0.21)
  return ground(x, z) + 0.113
}
function skin(f: Face, c: number, y: number, Y: number, brick = false, d = 0) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.247 : 1.24),
    v = y / (brick ? 0.086 : 0.535),
    V = Y / (brick ? 0.086 : 0.535)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  Y: number,
  d: number,
  w: number,
  n: number,
  k: number,
  seed: number,
  floors = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  windowBand(f.g, n, k, seed)
  if (floors !== 1) {
    const a = f.g.uv
    a[a.length - 1] = a[a.length - 3] = k + floors
  }
}
function post(f: Face, c: number, t: number, y: number, Y: number, w: number, d: number, back = 0) {
  f.plate(c, t, (Y + y) / 2, d, w, Y - y)
  for (const x of [t - w / 2, t + w / 2])
    f.g.quad(f.at(x, y, back), f.at(x, y, d), f.at(x, Y, d), f.at(x, Y, back), c)
}
function coping(f: Face, y: number, c: number, near: boolean) {
  f.box(c, f.m, y - 0.105, 0.093, f.length + 0.15, 0.21, 0.31)
  if (near) {
    f.plate(putty, f.m, y - 0.28, 0.052, f.length, 0.135)
    f.plate(c, f.m, y - 0.387, 0.086, f.length, 0.073)
  }
}

function stone(f: Face, t: number, w: number, y: number, Y: number, d: number, c: number, brick = false) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + w / (brick ? 0.238 : 1.076),
    v = y / (brick ? 0.081 : 0.487),
    V = Y / (brick ? 0.081 : 0.487)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}

// Each arch voussoir and the soffit behind it follow the same ellipse.
function arch(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  c: number,
  near: boolean,
  depth = 0.014
) {
  const r = w / 2,
    n = near ? 10 : 6
  const pt = (i: number, dr: number, d: number) =>
    f.at(t - (r + dr) * Math.cos((Math.PI * i) / n), y + (h + dr) * Math.sin((Math.PI * i) / n), d)
  for (let i = 0; i < n; i++) {
    const a = pt(i, 0, 0.123),
      b = pt(i + 1, 0, 0.123)
    f.g.quad(a, b, pt(i + 1, 0.126, 0.123), pt(i, 0.126, 0.123), near && i === n / 2 ? chalk : c)
    if (near) f.g.quad(pt(i, 0, depth), pt(i + 1, 0, depth), b, a, buff)
  }
}
function sash(
  f: Face,
  t: number,
  w: number,
  y: number,
  Y: number,
  h: number,
  seed: number,
  near: boolean,
  c = cream
) {
  pane(f, glass, t, y, Y, 0.021, w, 1, 1, seed)
  if (h) arch(f, t, Y, w, h, c, near)
  f.plate(c, t, y - 0.053, 0.119, w + 0.237, 0.125)
  if (!near) return
  f.plate(slate, t, (y + Y) / 2, 0.042, 0.049, Y - y)
  f.plate(iron, t, y + (Y - y) * 0.526, 0.044, w, 0.067)
  for (const x of [t - w / 2, t + w / 2]) post(f, c, x, y, Y, 0.101, 0.107)
  f.g.quad(
    f.at(t - w / 2, y, 0),
    f.at(t + w / 2, y, 0),
    f.at(t + w / 2, y, 0.154),
    f.at(t - w / 2, y, 0.154),
    c
  )
  if (h) {
    // Fill the lunette with triangular panes, under the projecting moulding.
    for (let i = 0; i < 8; i++) {
      const e = (j: number) =>
        f.at(t - w * 0.5 * Math.cos((j * Math.PI) / 8), Y + h * Math.sin((j * Math.PI) / 8), 0.02)
      const k = f.g.pos.length / 3
      for (const p of [f.at(t, Y, 0.02), e(i + 1), e(i)]) f.g.vertex(...p, glass)
      f.g.idx.push(k, k + 1, k + 2)
    }
  } else {
    for (const d of [0.257, 0.777]) f.plate(slate, t, y + d * (Y - y), 0.043, w, 0.036)
  }
}
function awning(
  f: Face,
  t: number,
  w: number,
  y: number,
  fall: number,
  depth: number,
  c: number,
  near: boolean
) {
  const point = (i: number, d: number, h: number) => f.at(t + (i * w) / 2, y - h, d)
  const a = point(-1, 0.035, 0),
    b = point(1, 0.035, 0),
    l = point(-1, depth, fall),
    r = point(1, depth, fall)
  f.g.quad(l, r, b, a, c)
  f.plate(c, t, y - fall - 0.106, depth, w, 0.218)
  if (near) {
    for (const i of [-1, 1])
      f.g.quad(
        point(i, 0.035, 0.055),
        point(i, 0.035, fall + 0.211),
        point(i, depth, fall + 0.211),
        point(i, depth, fall),
        c
      )
    f.plate(iron, t, y - fall - 0.222, depth + 0.01, w, 0.036)
  }
}

// One shared definition for recessed street glazing and the depth-layered
// display pass. Only documented openings receive door treatment.
function shop(
  f: Face,
  ground: Grade,
  near: boolean,
  interior: boolean,
  id: number,
  n: number,
  head: number,
  kind: number,
  c: number,
  door = -1
) {
  const smith = id === 316,
    corner = id === 321,
    koppel = id === 320,
    pier = smith ? 0.418 : corner ? 0.52 : koppel ? 0.304 : 0.398
  const span = f.length / n,
    w = span - pier,
    frame = smith ? oak : iron
  if (!interior)
    skin(
      f,
      black,
      Math.min(atGrade(f, 0, ground), atGrade(f, f.length, ground)) - 1.1,
      head,
      false,
      -0.758
    )
  for (let i = 0; i < n; i++) {
    const t = span * (i + 0.5),
      base = atGrade(f, t, ground),
      entry = i === door
    const d = entry ? -0.493 : smith ? -0.36 : koppel ? -0.174 : -0.283
    const sill = base + (entry ? 0.031 : smith ? 0.742 : id === 308 ? 0.463 : 0.28)
    const bar = head - (smith ? 1.096 : koppel ? 1.245 : corner ? 1.382 : 0.717)
    if (interior) {
      f.plate(chalk, t, (bar + sill) / 2, d, w, bar - sill)
      display(f.g, kind, w, kind >= 10 ? i : id + 3 * i)
      continue
    }
    const jamb = (t: number, w: number) => {
      post(f, c, t, base - 1.23, head, w, 0.073, -0.76)
      if (!near) return
      stone(f, t, w, base + 0.258, head, 0.077, c, smith)
      f.plate(buff, t, base + 0.15, 0.086, w, 0.32)
      if (smith && w > 0.3) {
        f.box(iron, t, bar - 0.11, 0.154, 0.161, 0.333, 0.152)
        f.plate(cream, t, bar - 0.119, 0.232, 0.123, 0.247)
      }
    }
    if (!i) jamb(pier * 0.25, pier * 0.5)
    jamb((i + 1) * span - (i === n - 1 ? pier * 0.25 : 0), i === n - 1 ? pier * 0.5 : pier)
    f.box(frame, t, sill - 0.57, d / 2, w, 1.14, 0.084 - d)
    pane(f, glass, t, bar, head, d, w, smith ? 1 : 2, 0, id + i)
    f.plate(frame, t, bar, d + 0.036, w, 0.129)
    f.plate(frame, t, (sill + bar) / 2, d + 0.04, 0.081, bar - sill)
    if (!near) continue
    // Slab below the recessed transom, and the return at the head.
    f.g.quad(
      f.at(t - w / 2, head, d),
      f.at(t + w / 2, head, d),
      f.at(t + w / 2, head, 0.106),
      f.at(t - w / 2, head, 0.106),
      putty
    )
    for (const x of [t - w / 2, t + w / 2])
      f.plate(frame, x, (head + sill) / 2, d + 0.062, 0.112, head - sill)
    for (const sign of [-1, 1]) {
      const x = t + sign * w * 0.25
      if (smith) {
        f.plate(0x56331e, x, base + 0.377, 0.054, w * 0.5 - 0.152, 0.512)
        f.plate(0x875937, x, base + 0.371, 0.061, w * 0.5 - 0.201, 0.458)
      }
      if (entry) f.box(bronze, t + 0.127 * sign, base + 1.2, d + 0.131, 0.036, 0.631, 0.06)
    }
    if (koppel || id === 312)
      for (let j = 0; j < 4; j++)
        f.plate(iron, t + (j - 1.5) * w * 0.247, (bar + head) / 2, d + 0.032, 0.045, head - bar)
  }
}
function shops(q: Plates, g: Batch, ground: Grade, near: boolean, interior: boolean) {
  const front = (i: number, j = 0) => side(g, q[i][0], j)
  shop(front(0, 1), ground, near, interior, 321, 1, 20.52, 3, buff, 0)
  shop(front(0), ground, near, interior, 320, 4, 20.52, 3, buff)
  shop(front(1), ground, near, interior, 316, 6, 20.12, 4, 0xbfa17e)
  shop(front(3), ground, near, interior, 314, 2, 19.33, 5, cream)
  shop(front(4), ground, near, interior, 312, 3, 19.33, 2, cream)
  shop(front(5), ground, near, interior, 310, 2, 19.29, 1, 0xd3cdc0)
  shop(front(6), ground, near, interior, 308, 2, 19.29, 0, 0xb9a992)
}

function koppelFourth(f: Face, ground: Grade, near: boolean) {
  // The Fourth Street cornice overhangs the ground wall. A strip of
  // class 6 observations about 0.6 m beyond it clusters at y26.39.
  f.box(putty, f.m, 26.065, 0.218, f.length, 0.19, 0.539)
  f.box(buff, f.m, 26.211, 0.259, f.length + 0.343, 0.123, 0.639)
  f.box(cream, f.m, 26.331, 0.332, f.length + 0.407, 0.118, 0.842)
  const cuts = [0, 3.64, 11.48, 19.46, 27.47, 35.43, 41.32, f.length]
  for (let i = 0; i < cuts.length - 1; i++) {
    const t = cuts[i],
      span = cuts[i + 1] - t,
      n = i === 0 ? 1 : 2
    if (i) {
      const y = atGrade(f, t, ground)
      post(f, buff, t, y - 0.17, 26.12, 0.671, 0.139)
      if (near) for (const d of [-0.189, 0, 0.189]) f.plate(cream, t + d, 23.34, 0.159, 0.102, 5.23)
      for (const h of [20.56, 25.77]) f.plate(cream, t, h, 0.164, 0.91, 0.167)
      if (i <= 5) {
        f.box(buff, t, 27.39, -0.432, 1.091, 2.61, 1.092)
        f.box(cream, t, 28.52, -0.432, 1.196, 0.225, 1.216)
        if (near)
          for (const d of [-0.292, 0, 0.292]) f.plate(0x92765b, t + d, 27.366, 0.136, 0.057, 1.934)
      }
    }
    for (let j = 0; j < n; j++) {
      const x = t + ((j + 0.5) * span) / n
      sash(f, x, 1.383, 21.432, 23.927, 0.236, 26 + 2 * i + j, near)
      const y = atGrade(f, x, ground),
        entrance = Math.abs(x - 39.2) < 1.64
      const base = entrance ? y : y + 1.39
      pane(f, glass, x, base, 18.68, 0.023, 1.491, 2, 0, 78 + 2 * i + j)
      arch(f, x, 18.68, 1.491, 0.662, cream, near)
      if (near) {
        for (const q of [-1, 1]) post(f, cream, x + q * 0.79, base, 18.683, 0.112, 0.112)
        f.plate(buff, x, base - 0.06, 0.118, 1.693, 0.141)
      }
      if (i >= 4) continue
      // Stitched quarter-ellipsoid hoods on the original north openings.
      const k = near ? 8 : 4
      for (let m = 0; m < k; m++) {
        const pt = (u: number, h: number) => {
          const a = (Math.PI * u) / k,
            b = Math.PI * h * 0.5
          return f.at(
            x - 0.781 * Math.cos(a) * Math.cos(b),
            18.657 + 0.8 * Math.sin(b),
            0.046 + 1.043 * Math.sin(a) * Math.cos(b)
          )
        }
        const steps = near ? 3 : 1
        for (let z = 0; z < steps; z++) {
          const a = (z * 0.966) / steps,
            b = ((z + 1) * 0.966) / steps
          f.g.quad(pt(m, a), pt(m + 1, a), pt(m + 1, b), pt(m, b), m % 2 ? pine : 0x254f47)
        }
        const a = pt(m, 0),
          b = pt(m + 1, 0)
        f.g.quad(a, b, [b[0], b[1] - 0.126, b[2]], [a[0], a[1] - 0.126, a[2]], pine)
      }
    }
  }
  if (near)
    for (let i = 0; i < 109; i++) {
      const x = ((i + 0.5) * f.length) / 109
      f.plate(putty, x, 25.514, 0.034, 0.163, 0.412)
      f.plate(cream, x - 0.033, 25.572, 0.059, 0.167, 0.393)
    }
}

function pediment(f: Face, y: number, c: number, smith: boolean, near: boolean) {
  const w = smith ? 2.53 : 3.431,
    h = smith ? 2.15 : 2.53,
    n = near ? 20 : 10
  const point = (i: number, d: number, r = 0) => {
    const x = (2 * i) / n - 1
    const a = smith ? 1 - Math.abs(x) * 0.924 : Math.sqrt(1 - x * x)
    return f.at(f.m + w * x, y + 0.161 + h * a + r, d)
  }
  for (let i = 0; i < n; i++) {
    const low = (j: number) => f.at(f.m + w * ((2 * j) / n - 1), y - 0.08, 0.112)
    f.g.quad(low(i), low(i + 1), point(i + 1, 0.112), point(i, 0.112), c)
    f.g.quad(point(i, 0.112), point(i + 1, 0.112), point(i + 1, -0.491), point(i, -0.491), buff)
    const back = (j: number) => f.at(f.m + w * ((2 * j) / n - 1), y - 0.08, -0.491)
    f.g.quad(back(i), point(i, -0.491), point(i + 1, -0.491), back(i + 1), buff)
    if (near) {
      f.g.quad(
        point(i, 0.146, -0.216),
        point(i + 1, 0.146, -0.216),
        point(i + 1, 0.146, -0.11),
        point(i, 0.146, -0.11),
        putty
      )
      f.g.quad(
        point(i, 0.187, -0.109),
        point(i + 1, 0.187, -0.109),
        point(i + 1, 0.187),
        point(i, 0.187),
        cream
      )
    }
  }
  if (smith) for (const x of [-1, 1]) f.box(c, f.m + x * w * 0.79, y + 0.294, 0.033, 0.611, 1.017, 0.496)
}
function turret(g: Batch, q: Plates, near: boolean) {
  const f = side(g, q[0][0], 1)
  sash(f, f.m, 1.182, 21.438, 24.038, 0.511, 81, near)
  for (const x of [0.238, f.length - 0.238]) {
    post(f, buff, x, 20.94, 27.387, 0.508, 0.202)
    if (near)
      for (let i = 0; i < 4; i++)
        f.plate(i % 2 ? cream : putty, x, 20.84 + i * 0.139, 0.217, 0.531, 0.097)
  }
  f.box(slate, f.m, 18.613, 0.376, f.length, 0.13, 0.782)
  f.plate(cream, f.m, 26.912, 0.045, 2.351, 1.427)
  f.plate(buff, f.m, 26.912, 0.058, 2.114, 1.209)
  const p = q[8][0],
    top = q[9][2]
  // Truncated pyramid over a tall chamfered corner. Draw the courses
  // as tapered facets to keep the two setbacks visible against the sky.
  const steps = near ? 11 : 2
  for (let i = 0; i < p.length; i++) {
    const t = side(g, p, i)
    skin(t, buff, 26.17, 28.406)
    t.plate(cream, t.m, 28.38, 0.072, t.length, 0.145)
    const center: V = f.at(f.m, top, -0.449)
    const point = (j: number, k: number): V => {
      const a = t.at(j * t.length, 28.406, 0),
        v = (0.829 * k) / steps
      return [
        a[0] * (1 - v) + v * center[0],
        28.406 + ((top - 28.406) * k) / steps,
        a[2] * (1 - v) + v * center[2],
      ]
    }
    for (let k = 0; k < steps; k++) {
      g.quad(point(0, k), point(1, k), point(1, k + 1), point(0, k + 1), k % 2 ? 0xbaa992 : buff)
      if (near) g.quad(point(0, k), point(1, k), point(1, k + 0.065), point(0, k + 0.065), putty)
    }
  }
  g.cap(
    p.map((_, i) => {
      const [x, z] = p[i],
        [X, , Z] = f.at(f.m, top, -0.449)
      return [x + 0.829 * (X - x), z + 0.829 * (Z - z)] as Point
    }),
    top,
    bronze
  )
}
function congress(g: Batch, q: Plates, ground: Grade, near: boolean) {
  const colors = [0xdbcab0, 0xbf9f79, 0xad9882, cream, 0xe5e0d7, 0xcccabe, 0xd1cdbd, 0x947463]
  const low = q.slice(0, 8)
  for (const [i, [p, , top]] of low.entries()) {
    g.cap(p, top, 0x958f86)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        b = p[(j + 1) % p.length],
        f = side(g, p, j)
      const other = low.find(([r]) => {
        const k = r.indexOf(b)
        return k >= 0 && r[(k + 1) % r.length] === a
      })
      const base = other?.[2] ?? Math.min(ground(...a), ground(...b)) - 0.923
      if (base >= top) continue
      const front = (j === 0 && i !== 2 && i < 7) || (i === 0 && j === 1)
      const y = front ? [20.52, 20.12, 0, 19.33, 19.33, 19.29, 19.29][i] : base
      skin(f, colors[i], y, top, i === 1 || (!front && i >= 2))
      if (other) continue
      if (!front) {
        if (i === 0 && j === 2) koppelFourth(f, ground, near)
        if (i === 2 && j === 2) {
          // Smith's exposed south flank has narrow high windows, then
          // four arched basement lights above the sloping parking apron.
          for (const x of [11.13, 14.66, 18.33, 21.51, 23.19])
            sash(f, x, 0.74, 20.494, 22.476, 0.077, 91 + x, near, buff)
          for (const x of [3.04, 7.58, 12.19, 16.04])
            sash(f, x, 1.961, 17.494, 18.103, 0.184, 61 + x, near, buff)
        }
        if (
          (i === 0 && j === 3) ||
          (i === 2 && j === 1) ||
          (i === 3 && j === 2) ||
          (i === 4 && j === 2)
        ) {
          const bays = Math.floor(f.length / 3)
          for (let k = 0; k < bays; k++)
            sash(
              f,
              ((k + 0.5) * f.length) / bays,
              1.184,
              20.263,
              22.49,
              0.184,
              106 + 7 * i + k,
              near,
              buff
            )
        }
        if (i === 6 && j === 3) {
          f.plate(0xaba494, f.m, 19.344, 0.026, f.length, 0.346)
          if (near)
            for (const x of [0.484, f.length - 0.64]) f.box(slate, x, 18.997, 0.078, 0.112, 8.973, 0.161)
        }
        if (f.length > 2) coping(f, top, colors[i], near)
        continue
      }
      if (j === 1) continue
      const smith = i === 1,
        koppel = i === 0,
        n = smith || koppel ? 6 : 3
      const span = f.length / n
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * span
        sash(
          f,
          x,
          smith ? 1.121 : koppel ? 1.164 : 1.274,
          smith || koppel ? 21.301 : 20.413,
          smith ? 23.914 : koppel ? 24.106 : 22.598,
          smith ? 0.559 : koppel ? 0.237 : 0,
          13 * i + j,
          near,
          smith ? buff : cream
        )
        if (koppel || smith) {
          post(f, colors[i], span * j + 0.103, y, top, 0.239, 0.109)
          if (near) f.plate(cream, span * j + 0.103, 24.915, 0.132, 0.336, 0.138)
        }
      }
      const high = top + (smith ? 0.434 : i === 0 ? 0.124 : i < 5 ? 1.003 : 0.658)
      skin(f, colors[i], top, high, smith)
      coping(f, high, smith ? buff : cream, near)
      f.plate(putty, f.m, y + 0.129, 0.128, f.length, 0.173)
      f.box(colors[i], f.m, y + 0.271, 0.112, f.length, 0.176, 0.301)
      if (smith || koppel) {
        pediment(f, high, colors[i], smith, near)
        if (near)
          for (let k = 0; k < 37; k++)
            f.plate(cream, ((k + 0.5) * f.length) / 37, y + 0.445, 0.157, 0.164, 0.173)
        if (smith) awning(f, f.m, f.length - 0.07, 19.944, 0.763, 1.855, 0x34343a, near)
        else f.box(iron, f.m, 18.925, 0.662, f.length, 0.181, 1.394)
      }
      if (i === 3) awning(f, f.m, f.length - 0.347, 18.913, 0.718, 1.45, 0x334567, near)
      if (i === 5) awning(f, f.m, f.length - 0.29, 18.938, 0.663, 1.313, 0x433b32, near)
    }
  }
  turret(g, q, near)
  shops(q, g, ground, near, false)
}

function underside(g: Batch, p: Point[], y: number, col: number) {
  const k = g.idx.length
  g.cap(p, y, col)
  for (let i = k; i < g.idx.length; i += 3) {
    const x = g.idx[i]
    g.idx[i] = g.idx[i + 1]
    g.idx[i + 1] = x
  }
}
function warehouse(g: Batch, q: Plates, ground: Grade, near: boolean, interior: boolean) {
  const p = q[0][0],
    north = side(g, p, 4),
    west = side(g, p, 0)
  for (const f of [north, west]) {
    const isNorth = f === north,
      n = isNorth ? 12 : 7
    const tile = isNorth ? 10 : 5
    for (let i = 0; i < n; i++) {
      const span = f.length / n,
        t = (i + 0.5) * span,
        y = atGrade(f, t, ground),
        d = -0.37
      const w = span - (isNorth ? 0.69 : 1.42),
        sill = y + (isNorth ? 0.366 : 0.831)
      if (interior) {
        f.plate(cream, t, (sill + 19.014) * 0.5, d, w, 19.014 - sill)
        display(g, tile === 10 && i >= 7 ? 0 : tile, w, isNorth ? i : 26 + 3 * i)
        continue
      }
      f.plate(black, t, 17.035, -0.51, span, 6.87)
      pane(f, glass, t, 19.014, 20.475, d, w, 3, 0, 48 + 3 * i)
      f.box(red, t, sill - 0.77, d / 2, w, 1.54, 0.11 - d)
      const jamb = (t: number, l: number) => {
        post(f, red, t, y - 1.435, 20.475, l, 0.067, -0.517)
        stone(f, t, l, y - 0.21, 20.475, 0.073, red, true)
      }
      if (!i) jamb((span - w) / 4, (span - w) / 2)
      jamb((i + 1) * span - (i === n - 1 ? (span - w) / 4 : 0), i === n - 1 ? (span - w) / 2 : span - w)
      f.plate(iron, t, 19.014, d + 0.062, w, 0.119)
      f.plate(black, t, (20.46 + sill) / 2, d + 0.043, 0.094, 20.46 - sill)
      if (!near) continue
      for (const s of [-1, 1]) {
        f.plate(iron, t + (s * w) / 2, (20.46 + sill) / 2, d + 0.068, 0.133, 20.46 - sill)
        f.plate(iron, t + (s * w) / 4, 19.736, d + 0.052, 0.048, 1.441)
      }
      f.box(putty, t, sill - 0.048, d / 2, w + 0.19, 0.121, 0.222 - d)
      if (!isNorth) awning(f, t, w + 0.49, 19.322, 0.357, 0.916, black, near)
      if (isNorth) {
        // Painted steel ties from the parapet to the cantilevered canopy.
        const l = f.at(i * span, 20.731, 3.27),
          r = f.at(i * span, 22.983, 0.081)
        g.quad(l, r, f.at(i * span + 0.079, 22.983, 0.081), f.at(i * span + 0.079, 20.731, 3.27), iron)
        f.box(slate, i * span, 20.429, 1.613, 0.112, 0.137, 3.371)
      }
    }
    if (!interior) {
      skin(f, red, 20.47, 23.48, true)
      coping(f, 23.48, putty, near)
      const count = isNorth ? 15 : 8
      for (let i = 0; i < count; i++) {
        const span = f.length / count,
          t = (i + 0.5) * span
        f.plate(0x452f2a, t, 22.103, 0.044, span - 0.52, 1.463)
        stone(f, t, span - 0.693, 21.486, 22.743, 0.062, 0x743e32, true)
      }
    }
  }
  if (interior) return
  for (let i = 0; i < 4; i++) {
    const [p, base, top] = q[i]
    g.cap(p, top, i === 3 ? iron : 0x878378)
    for (let j = 0; j < p.length; j++) {
      if (i === 0 && (j === 0 || j === 4)) continue
      const f = side(g, p, j)
      skin(f, i === 0 ? red : i === 3 ? iron : slate, base ?? 13.44, top, i === 0)
      if (i === 1 || i === 2) {
        const n = Math.max(1, Math.round(f.length / 2.88))
        const h = top - 23.48
        for (let k = 0; k < n; k++) {
          const t = ((k + 0.5) * f.length) / n
          f.plate(black, t, top - h * 0.5, 0.028, f.length / n - 0.118, h - 0.367)
          if (near) {
            for (let j = 0; j < 7; j++)
              f.plate(iron, t, top - 0.441 - ((h - 0.892) * j) / 6, 0.046, f.length / n - 0.103, 0.119)
            post(f, ash, t - (f.length / n) * 0.5, 23.48, top, 0.092, 0.106)
          }
        }
        coping(f, top, steel, near)
      }
    }
  }
  underside(g, q[3][0], 20.47, 0x4b4845)
}
// Two separate garage portals, with the back walls kept closed. The
// sloping apron and garage entrance signage belong to the street scene.
function drives(f: Face, ground: Grade, near: boolean) {
  const jamb = (l: number, r: number) => {
    post(f, red, (l + r) / 2, 13, 19.96, r - l, 0.075, -1.202)
    stone(f, (l + r) / 2, r - l, 13, 19.96, 0.079, red, true)
  }
  jamb(0, 0.54)
  jamb(5.1, 6.338)
  jamb(10.91, f.length)
  for (const t of [2.82, 8.61]) {
    const y = atGrade(f, t, ground)
    f.plate(0x141719, t, 16.452, -1.202, 4.612, 7.011)
    f.box(iron, t, y - 0.332, -0.58, 4.58, 0.659, 1.22)
    f.box(red, t, 19.25, -0.562, 4.605, 1.42, 1.298)
    if (near) {
      for (const z of [-1, 1]) {
        f.plate(black, t + z * 2.224, 16.69, 0.084, 0.116, 3.996)
        f.plate(steel, t + z * 2.141, y + 1.731, -0.91, 0.066, 3.437)
      }
      f.plate(slate, t, y + 3.17, -0.364, 4.53, 0.082)
      for (let j = 0; j < 8; j++) f.plate(0x22262a, t, y + 0.318 + j * 0.342, -1.186, 4.54, 0.069)
    }
  }
  skin(f, red, 19.96, 21.42, true)
  f.plate(black, f.m, 20.044, 0.103, f.length, 0.192)
}
function lobby(g: Batch, p: Point[], ground: Grade, near: boolean, interior: boolean, lighting?: Batch) {
  const west = side(g, p, 2)
  if (!interior) {
    drives(side(g, p, 0), ground, near)
    for (const i of [1, 11, 12]) {
      const f = side(g, p, i)
      skin(f, i === 1 ? red : putty, 12.8, 21.42, i === 1)
      if (i === 11 && near) {
        const n = Math.floor(f.length / 4)
        for (let j = 0; j < n; j++) {
          const x = ((j + 0.5) * f.length) / n
          f.plate(slate, x, 17.434, 0.071, 3.515, 4.501)
          for (let l = 0; l < 9; l++) f.plate(iron, x, 15.481 + l * 0.482, 0.095, 3.492, 0.061)
        }
      }
    }
  }
  for (let i = 2; i <= 10; i++) {
    const f = side(g, p, i),
      south = i === 10,
      curve = i > 2 && i < 10
    const n = curve ? 1 : south ? 17 : 16,
      w = f.length / n
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * w,
        y = atGrade(f, x, ground)
      const entrance = i === 2 && (k === 2 || (k >= 11 && k < 15))
      const lobby = curve || (i === 2 && k > 10) || (south && k < 5)
      const d = entrance ? -0.764 : curve ? -0.038 : -0.221
      const top = 17.464
      if (interior) {
        const tile = lobby ? 3 : south ? (k < 14 ? 12 : 5) : k < 3 ? 1 : k < 9 ? 11 : 0
        f.plate(lobby ? 0xabc7bf : chalk, x, (y + top) / 2, d, w - 0.047, top - y)
        display(g, tile, w, tile === 12 ? k - 5 : tile === 11 ? (k - 3) % 6 : 66 + k * 3 + i)
        continue
      }
      if (near) {
        f.plate(black, x, 16.905, d - 0.063, w, 9.052)
        f.box(steel, x, y - 0.432, d / 2, w, 0.914, 0.059 - d)
        pane(f, lobby ? 0x395559 : glass, x, top, 21.42, d, w, 1, 1, 23 + 2 * k + i)
        f.plate(steel, x, top, d + 0.054, w, 0.056)
        f.plate(slate, x, 19.72, d + 0.043, w, 0.05)
        if (entrance && k === 2)
          for (const s of [-1, 1]) f.box(ash, x + s * 0.095, y + 1.278, d + 0.131, 0.045, 0.82, 0.076)
      } else {
        pane(f, glass, x, y - 0.03, 21.42, d, w, 1, 0, 113 + k + i, 2)
        f.plate(iron, x, y - 0.466, d, w, 0.895)
      }
      const pier = (t: number) => {
        post(f, steel, t, y - 0.735, 21.42, 0.078, 0.046, -0.832)
      }
      pier(k * w)
      if (k === n - 1) pier(f.length)
    }
  }
  if (interior) return
  // Stone blades and suspended wood slats frame the lobby. Split timber
  // canopy beams stop at the glazing so the curved corner stays clear.
  for (const k of [0, 5, 11, 15]) {
    const x = (k * west.length) / 16,
      y = atGrade(west, x, ground)
    post(west, sand, x, y - 1, 21.42, 0.947, 0.133, -0.841)
    stone(west, x, 0.952, y - 0.74, 21.42, 0.138, 0xbe9970)
  }
  for (const [a, b] of [
    [1, 4],
    [6, 10],
    [11, 15],
  ]) {
    const w = (west.length / 16) * (b - a),
      t = ((a + b) * west.length) / 32
    west.box(oak, t, 18.046, 1.59, w, 0.188, 3.364)
    if (!near) continue
    for (const s of [-1, 1]) {
      const x = t + s * (w / 2 - 0.435)
      west.box(iron, x, 19.766, 2.127, 0.062, 3.487, 0.071)
      west.box(iron, x, 19.766, 0.838, 0.062, 3.487, 0.071)
    }
    const n = Math.floor(w / 0.236)
    for (let j = 0; j < n; j++) {
      const x = t + ((j + 0.5 - n / 2) * w) / n
      g.quad(
        west.at(x - 0.09, 17.944, 0),
        west.at(x + 0.09, 17.944, 0),
        west.at(x + 0.09, 17.944, 3.267),
        west.at(x - 0.09, 17.944, 3.267),
        j % 2 ? sand : 0xae8059
      )
    }
    west.plate(0xd4b796, t, 18.05, 3.28, w, 0.162)
    if (lighting)
      for (let j = 0; j < 4; j++) {
        const x = t + ((j - 1.5) * w) / 4
        lighting.quad(
          west.at(x - 0.059, 17.928, 1.59),
          west.at(x + 0.059, 17.928, 1.59),
          west.at(x + 0.059, 17.928, 1.705),
          west.at(x - 0.059, 17.928, 1.705),
          0xffda98
        )
      }
  }
}

function podium(g: Batch, p: Point[], near: boolean) {
  for (let i = 0; i < p.length; i++) {
    const f = side(g, p, i)
    if (i === 2 || i === 5 || i === 11) {
      pane(f, blue, f.m, 21.93, 61.21, 0, f.length, Math.round(f.length / 1.53), 1, 62 + i * 9, 13)
      for (let j = 0; j < 13; j++)
        f.plate(
          i === 2 ? steel : 0x2e4351,
          f.m,
          22.331 + j * 3.0215,
          0.043,
          f.length,
          i === 2 ? 0.54 : 0.255
        )
    } else {
      skin(f, 0x20282b, 21.93, 61.21)
      const modules = Math.max(1, Math.round(f.length / 8.9))
      for (let j = 0; j < modules; j++) {
        const w = f.length / modules,
          t = (j + 0.5) * w
        if (i === 0 || i === 8) {
          pane(f, 0x3b4c52, t, 21.93, 61.21, 0.039, w * 0.177, 1, 1, 107 + j, 13)
          for (const s of [-1, 1]) post(f, ash, t + s * (0.087 * w + 0.069), 21.93, 61.21, 0.134, 0.144)
        }
        if (near) {
          const n = Math.max(3, Math.round(w / 0.39))
          for (let k = 0; k < n; k++) {
            const x = w * ((k + 0.5) / n - 0.5)
            if ((i === 0 || i === 8) && Math.abs(x) < w * 0.11) continue
            post(f, k % 3 === 0 ? 0x464443 : 0x343638, x + t, 21.93, 61.21, 0.124, 0.245)
          }
        }
      }
      for (let j = 0; j < 13; j++)
        f.plate(i === 0 ? 0x464745 : slate, f.m, 22.09 + j * 3.0215, 0.031, f.length, 0.188)
    }
    f.plate(steel, f.m, 60.957, 0.116, f.length, 0.491)
  }
}
function highrise(g: Batch, q: Plates, near: boolean) {
  // Horizontal glass bands follow a shallow arc in plan. The projecting
  // west blade has continuous metal spandrels all the way up the facade.
  const p = q[7][0]
  for (let i = 0; i < p.length; i++) {
    const f = side(g, p, i),
      blade = i >= 5 && i <= 7
    const n = Math.max(2, Math.round(f.length / 1.491))
    pane(
      f,
      blade ? 0x365163 : i < 5 ? 0x486375 : 0x335266,
      f.m,
      61.21,
      123.48,
      0,
      f.length,
      n,
      14,
      40 + 13 * i,
      16
    )
    for (let j = 0; j < 16; j++) {
      const y = 61.21 + j * (62.27 / 16)
      f.plate(
        blade ? 0x7a8a95 : 0x314759,
        f.m,
        y + (blade ? 0.577 : 0.322),
        0.056,
        f.length,
        blade ? 1.151 : 0.643
      )
      if (near) {
        f.plate(blade ? ash : steel, f.m, y + (blade ? 1.164 : 0.653), 0.079, f.length, 0.104)
        f.plate(iron, f.m, y + 0.053, 0.088, f.length, 0.107)
      }
    }
    if (near)
      for (let j = 0; j < n; j++)
        f.plate(blade ? 0x667681 : 0x375161, (f.length * j) / n, 92.345, 0.087, 0.073, 62.27)
    if (i >= 5) post(f, blade ? ash : steel, 0.081, 61.21, 123.48, 0.162, 0.156)
  }
  underside(g, p, 61.21, slate)
  for (let i = 8; i < q.length; i++) {
    const [r, , top] = q[i]
    for (let j = 0; j < r.length; j++) {
      const f = side(g, r, j),
        n = Math.max(1, Math.round(f.length / 1.23))
      if (i === 12) {
        skin(f, steel, 123.48, top)
        if (near)
          for (let k = 0; k < 10; k++) f.plate(slate, f.m, 123.87 + 0.613 * k, 0.034, f.length, 0.183)
        continue
      }
      pane(f, 0x7e939c, f.m, 123.48, top, 0, f.length, n, 30, 99 + j, 2)
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * f.length) / n
        f.plate(k % 2 ? ash : 0x97aaa9, t, (123.48 + top) / 2, 0.054, 0.469, top - 123.48)
        if (near) post(f, chalk, t - 0.214, 123.48, top, 0.089, 0.191)
      }
      f.plate(ash, f.m, top - 0.08, 0.086, f.length, 0.16)
    }
  }
}
function colorado(g: Batch, q: Plates, ground: Grade, near: boolean, lighting?: Batch) {
  warehouse(g, q, ground, near, false)
  lobby(g, q[4][0], ground, near, false, lighting)
  const shade = q[5][0]
  for (let j = 0; j < shade.length; j++) {
    const f = side(g, shade, j)
    skin(f, steel, 21.42, 21.93)
    f.plate(ash, f.m, 21.856, 0.083, f.length, 0.091)
  }
  underside(g, shade, 21.42, 0xa67754)
  if (near) {
    const west = side(g, shade, 0),
      south = side(g, shade, 1)
    for (const f of [west, south]) {
      const w = f === west ? 9 : 6
      for (let i = 0; i < Math.ceil(w / 0.237); i++) {
        const d = -0.14 - i * 0.237,
          x = f === south ? 9 : 0
        g.quad(
          f.at(x, 21.413, d),
          f.at(f.length, 21.413, d),
          f.at(f.length, 21.413, d + 0.033),
          f.at(x, 21.413, d + 0.033),
          0x654332
        )
      }
    }
  }
  underside(g, q[6][0], 21.93, slate)
  podium(g, q[6][0], near)
  highrise(g, q, near)
  for (let i = 5; i < q.length; i++) g.cap(q[i][0], q[i][2], i >= 8 ? 0x8a9a9d : 0x798188)
}

export function thirdWestDisplays(b: Building, g: Batch, ground: Grade) {
  const q = thirdWestPlates(b)
  if (b.id === koppelRow) shops(q, g, ground, true, true)
  if (b.id === colorado303) {
    warehouse(g, q, ground, true, true)
    lobby(g, q[4][0], ground, true, true)
  }
}
export function thirdWestExterior(
  b: Building,
  g: Batch,
  ground: Grade,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const q = thirdWestPlates(b),
    start = g.uv.length
  if (b.id === koppelRow) congress(g, q, ground, near)
  if (b.id === colorado303) colorado(g, q, ground, near, lighting)
  probeWindows(g, start, probe)
}
