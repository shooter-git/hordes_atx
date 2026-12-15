import { wall, radial, type Face } from './frontage'
import { avenue } from './avenuePlan'
import { ashton, congress100, firstWestPlates, rampPortal, coloradoBay } from './firstWestPlan'
import { probeWindows, windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch } from './mesh'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
type Plates = ReturnType<typeof firstWestPlates>
const chalk = 0xebe8dd,
  shell = 0xd9cebb,
  limestone = 0xd6cdba,
  salmon = 0xc59982,
  pink = 0xb58c7a,
  rose = 0x8e6456,
  brick = 0xbd805c,
  copper = 0x85634c,
  walnut = 0x513931,
  bronze = 0x594949,
  silver = 0xabb4b6,
  metal = 0x69747a,
  steel = 0x46505a,
  glass = 0x314555,
  blue = 0x4b687b,
  charcoal = 0x24272a,
  deep = 0x121922

function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function course(f: Face, c: number, t: number, w: number, y: number, Y: number, d = 0, fine = false) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  const u = fine ? 1000 : 3000,
    U = u + w / (fine ? 0.235 : 1.2),
    v = y / (fine ? 0.084 : 0.607),
    V = Y / (fine ? 0.084 : 0.607)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function pane(
  f: Face,
  c: number,
  t: number,
  w: number,
  y: number,
  Y: number,
  d: number,
  n: number,
  base: number,
  seed: number,
  rows = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  windowBand(f.g, n, base, seed)
  const a = f.g.uv
  a[a.length - 1] = a[a.length - 3] = base + rows
}
function pier(f: Face, c: number, t: number, w: number, y: number, Y: number, d: number, back = 0) {
  const l = t - w / 2,
    r = t + w / 2
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  f.g.quad(f.at(l, y, back), f.at(l, y, d), f.at(l, Y, d), f.at(l, Y, back), c)
  f.g.quad(f.at(r, y, d), f.at(r, y, back), f.at(r, Y, back), f.at(r, Y, d), c)
}
function shelf(f: Face, c: number, t: number, w: number, y: number, d: number, D: number) {
  const l = t - w / 2,
    r = t + w / 2
  f.g.quad(f.at(l, y, d), f.at(l, y, D), f.at(r, y, D), f.at(r, y, d), c)
}
function ledge(f: Face, c: number, t: number, w: number, y: number, h: number, D: number, d = 0) {
  shelf(f, c, t, w, y, D, d)
  shelf(f, c, t, w, y + h, d, D)
  pier(f, c, t, w, y, y + h, D, d)
}
function grade(f: Face, t: number, ground: Grade) {
  const [x, , z] = f.at(t, 0, 0.41)
  return ground(x, z) + 0.096
}
function baseWalls(g: Batch, q: Plates, near: boolean, offices: boolean) {
  for (let k = 0; k < 4; k++) {
    const [p, , Y] = q[k]
    g.cap(p, Y, !offices && k === 0 ? 0xc4bcab : 0x96918b)
    for (let i = 0; i < p.length; i++) {
      const f = side(g, p, i),
        a = p[i],
        b = p[(i + 1) % p.length]
      let y = 9.55
      for (const [r, h, H] of q) {
        if (h !== null) continue
        const j = r.indexOf(b)
        if (j >= 0 && r[(j + 1) % r.length] === a) y = H
      }
      if (y >= Y) continue
      if (!offices && k === 0 && i === 0) {
        const { center, half, soffit } = coloradoBay
        const start = center - 1234.2 - half,
          end = start + 2 * half
        course(f, limestone, start / 2, start, y, soffit)
        course(f, limestone, (end + f.length) / 2, f.length - end, y, soffit)
        course(f, limestone, f.m, f.length, soffit, Y)
        ledge(f, chalk, f.m, f.length, Y - 0.176, 0.176, 0.102, -0.062)
        continue
      }
      course(f, offices ? 0xd6c5b3 : limestone, f.m, f.length, y, Y)
      if (near) ledge(f, chalk, f.m, f.length + 0.06, Y - 0.176, 0.176, 0.102, -0.062)
      else f.plate(shell, f.m, Y - 0.143, 0.069, f.length, 0.24)
      if (y > 10) continue
      f.plate(offices ? rose : 0x865b4b, f.m, 11.69, 0.014, f.length, 2.49)
    }
  }
}

// Three bays of structural glass, fin shadows and a curved metal drum
// centred opposite the opening between the stepped planters.
function lobby(f: Face, near: boolean, shops: boolean, light?: Batch) {
  const span = 6.69,
    y = 13.66,
    Y = 22.19
  for (let j = -1; j <= 1; j++) {
    const t = f.m + j * span,
      w = span - 0.79
    if (shops) {
      if (j !== 0) {
        f.plate(0xffffff, t, y + 1.493, 0.047, w, 2.894)
        display(f.g, j < 0 ? 5 : 0, w, j + 11)
      }
      continue
    }
    pane(f, glass, t, w, y, Y, 0.03, 5, 0, 3 + 6 * j)
    if (near) {
      for (let i = -2; i <= 2; i++) {
        const x = t + (i * w) / 5
        f.plate(metal, x, 17.99, 0.083, 0.05, 8.57)
        f.g.quad(
          f.at(x, y, 0.076),
          f.at(x + 0.012, y, 0.255),
          f.at(x + 0.012, Y, 0.255),
          f.at(x, Y, 0.076),
          0x7c979d
        )
      }
      f.plate(silver, t, 16.63, 0.119, w, 0.105)
      f.plate(steel, t, y + 0.063, 0.111, w, 0.126)
    }
  }
  if (shops) return
  for (let j = 0; j <= 3; j++) pier(f, chalk, f.m + (j - 1.5) * span, 0.8, y - 0.51, Y + 0.4, 0.412)
  for (const s of [-1, 1]) {
    const x = f.m + s * 11.62
    pane(f, bronze, x, 2.21, y + 0.46, Y, 0.037, 2, 0, 3 + s)
  }
  ledge(f, chalk, f.m, 22.39, Y, 0.48, 1.44)
  pane(f, bronze, f.m, 7.37, 23.31, 25.64, 0.032, 5, 2, 14)
  for (const s of [-1, 1]) pane(f, blue, f.m + s * 7.49, 5.71, 23.31, 25.64, 0.032, 4, 2, 12 + s)
  // Segments stay within the sheltered bay. A thin translucent-looking
  // return reads against the darker revolving door when approached obliquely.
  const n = near ? 12 : 6
  function corner(i: number, h: number, d = 0) {
    const a = (i / n - 0.5) * Math.PI
    return f.at(f.m + (1.32 + d) * Math.sin(a), h, 0.13 + (0.76 + d) * Math.cos(a))
  }
  for (let i = 0; i < n; i++) {
    const skin = (a: number, b: number, c: number, o = 0) =>
      f.g.quad(corner(i, a, o), corner(i + 1, a, o), corner(i + 1, b, o), corner(i, b, o), c)
    skin(y, 16.49, i % 3 === 1 ? blue : glass)
    skin(16.49, 16.82, silver, 0.035)
    skin(y, y + 0.094, steel, 0.016)
    if (i % 2 === 0)
      f.plate(
        silver,
        f.m + 1.329 * Math.sin((i / n - 0.5) * Math.PI),
        15.096,
        0.17 + 0.76 * Math.cos((i / n - 0.5) * Math.PI),
        0.048,
        2.84
      )
  }
  ledge(f, silver, f.m, 6.46, 16.728, 0.122, 1.21)
  if (light) for (const s of [-1, 1]) f.plate(0xffe0a9, f.m + s * 6.68, 16.59, 0.15, 5.72, 0.071, light)
}
function arcade(f: Face, ground: Grade, near: boolean, id: number, arched: boolean) {
  const n = Math.max(1, Math.round(f.length / 4.66)),
    span = f.length / n
  for (let j = 0; j < n; j++) {
    const t = span * (j + 0.5),
      w = span - 0.86
    const y = grade(f, t, ground)
    pane(f, bronze, t, w, y + 0.25, 18.37, 0.042, 3, 0, id + j * 4)
    if (arched) {
      // The arch head springs below the wall band at the foot of the upper row.
      radial(f, rose, t, 18.36, w / 2 + 0.134, 1.923, 0.06, true)
      radial(f, bronze, t, 18.36, w / 2, 1.805, 0.086, true)
      if (near) {
        f.plate(copper, t, 18.36, 0.102, w, 0.098)
        for (const s of [-1, 1]) f.plate(copper, t + s * w * 0.205, 18.96, 0.11, 0.059, 1.93)
      }
    } else pane(f, glass, t, w, 18.69, 20.41, 0.041, 3, 1, 88 + id + j * 4)
    pane(f, bronze, t, w, 21.72, 25.51, 0.034, 3, 2, id + j * 4)
    if (!near) continue
    pier(f, shell, t - span / 2 + 0.15, 0.37, y - 0.28, 26.22, 0.114)
    for (const s of [-1, 1]) {
      f.plate(copper, t + w * 0.17 * s, 23.61, 0.091, 0.062, 3.8)
      f.plate(copper, t + w * 0.17 * s, (y + 18.37) / 2, 0.095, 0.073, 18.37 - y)
    }
    ledge(f, rose, t, w + 0.26, y + 0.12, 0.15, 0.183)
  }
  f.plate(rose, f.m, 20.816, 0.081, f.length, 0.1)
}

function officeBase(g: Batch, q: Plates, ground: Grade, near: boolean, light?: Batch) {
  baseWalls(g, q, near, true)
  const p = q[0][0]
  // p[1] faces the alley. p[12] is the east-facing lobby reveal.
  for (let i = 1; i < p.length; i++) {
    if (i === 2) continue
    const f = side(g, p, i)
    if (i === 12) {
      lobby(f, near, false, light)
      continue
    }
    if (i === 1) {
      for (let j = 0; j < 15; j++) {
        const x = ((j + 0.5) * f.length) / 15
        pane(f, glass, x, 3.69, 21.37, 25.63, 0.035, 3, 2, j * 3)
        f.plate(charcoal, x, 16.21, 0.045, 3.86, 2.33)
        if (near) for (let k = 0; k < 8; k++) f.plate(metal, x, 15.26 + k * 0.271, 0.1, 3.88, 0.086)
      }
    } else arcade(f, ground, near, i * 7, i === 3 || i === 4 || i >= p.length - 2)
  }
  // Lower street ends. The southern garage exit and canopy sit below
  // arched upper openings. Keep their shade behind the alley controls.
  for (const k of [1, 2, 3]) {
    const r = q[k][0],
      south = k === 3,
      upper = k === 1
    const f = side(g, r, upper ? 1 : south ? 1 : 2)
    const n = upper ? 3 : 7,
      span = f.length / n
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * span,
        w = span - 0.59,
        y = grade(f, t, ground)
      if (south && j === 0) {
        f.plate(deep, t + 1.47, 14.01, 0.055, 6.34, 3.99)
        ledge(f, bronze, t + 1.54, 7.06, 15.982, 1.84, 1.07)
        f.plate(copper, t + 1.54, 17.54, 1.107, 6.92, 0.093)
        if (light) f.plate(0xffce8a, t + 1.54, 16.02, 1.091, 2.13, 0.087, light)
      } else if (!south || j !== 1) {
        pane(f, bronze, t, w, y + 0.21, 17.641, 0.026, 3, 0, k * 6 + j)
        if (near)
          for (const s of [-1, 1])
            f.plate(copper, t + (s * w) / 6, (y + 17.634) / 2, 0.099, 0.069, 17.634 - y)
      }
      if (upper) pane(f, glass, t, w, 18.25, 21.94, 0.037, 3, 1, 20 + j)
      if (near && !(south && j === 0))
        pier(f, limestone, t + span / 2 - 0.1, 0.217, y - 0.19, upper ? 22.71 : 17.966, 0.174)
    }
  }
  const second = side(g, q[1][0], 2)
  for (let j = 0; j < 7; j++) {
    const t = ((j + 0.5) * second.length) / 7
    pane(second, bronze, t, 3.36, 18.86, 21.94, 0.049, 3, 1, j * 4)
    if (near) ledge(second, shell, t, 3.6, 18.74, 0.132, 0.164)
  }
  const end = side(g, p, 2)
  for (let j = 0; j < 7; j++) {
    const t = ((j + 0.5) * end.length) / 7
    radial(end, bronze, t, 18.311, 1.723, 1.81, 0.039, true)
    pane(end, bronze, t, 3.46, 21.77, 25.47, 0.035, 3, 2, j * 5)
    if (near) end.plate(copper, t, 19.17, 0.088, 0.066, 1.75)
  }
  const north = side(g, p, 0)
  pane(north, bronze, north.m, north.length - 1, 23.45, 25.711, 0.039, 28, 2, 34)
}
function officeUpper(g: Batch, q: Plates, near: boolean) {
  for (let k = 4; k < 7; k++) {
    const [p, y, Y] = q[k]
    g.cap(p, Y, 0x85706a)
    const rows = k === 4 ? 13 : 3,
      base = k === 4 ? 3 : k === 5 ? 16 : 19
    for (let i = 0; i < p.length; i++) {
      const f = side(g, p, i),
        long = f.length > 30,
        end = f.length > 11 && !long,
        n = Math.round(f.length / 3.12)
      const step = (Y - y!) / rows
      // Deep bronze corners run up both returns of each small setback.
      pane(f, long ? 0x775b57 : 0x523e3d, f.m, f.length, y!, Y, 0, n, base, i * 7, rows)
      if (long) {
        for (let j = 0; j <= n; j++) {
          const x = (j * f.length) / n
          if (near) pier(f, salmon, x, 0.856, y!, Y, 0.115)
          else f.plate(salmon, x, (y! + Y) / 2, 0.082, 0.832, Y - y!)
        }
      } else if (!end) {
        f.plate(pink, 0.122, (Y + y!) / 2, 0.119, 0.244, Y - y!)
      }
      for (let j = 0; j < rows; j++) {
        const h = y! + j * step,
          w = f.length + 0.022,
          c = end || long ? salmon : pink
        f.plate(c, f.m, h + 0.606, 0.159, w, 1.212)
        if (near) {
          f.plate(rose, f.m, h + 1.233, 0.182, w, 0.079)
          if (!long && !end) shelf(f, rose, f.m, w, h, 0.014, 0.16)
        }
      }
      f.plate(end ? pink : salmon, f.m, Y - 0.216, 0.175, f.length, 0.432)
    }
  }
  // The end gables rise from the inner third set of returns. Thin,
  // sloping roof planes meet at the narrow measured ridge.
  const [ridge, , top] = q[8]
  g.cap(ridge, top, rose)
  for (const i of [1, 3]) {
    const f = side(g, q[6][0], i === 1 ? q[6][0].length / 2 - 1 : q[6][0].length - 1)
    const a = side(g, q[7][0], i),
      b = side(g, ridge, i)
    for (const s of [-1, 1]) {
      const l = f.at(f.m * (1 + s), 99.96, 0),
        m = a.at(a.m * (1 + s), 106.38, 0),
        r = b.at(b.m * (1 + s), top, 0)
      const t = f.at(f.m, 99.96, 0)
      const idx = g.pos.length / 3
      for (const v of [l, m, r, t]) g.vertex(...v, pink)
      g.idx.push(idx, idx + 1, idx + 3, idx + 1, idx + 2, idx + 3)
      if (i === 1) {
        const other = side(g, ridge, 3)
        const R = other.at(other.m * (1 - s), top, 0),
          M = side(g, q[7][0], 3).at(a.m * (1 - s), 106.38, 0),
          left = side(g, q[6][0], q[6][0].length - 1)
        g.quad(l, m, M, left.at(f.m * (1 - s), 99.96, 0), rose)
        g.quad(m, r, R, M, pink)
      }
    }
    const idx = g.pos.length / 3
    for (const v of [b.at(0, top, 0), b.at(b.length, top, 0), f.at(f.m, 99.96, 0)]) g.vertex(...v, pink)
    g.idx.push(idx, idx + 1, idx + 2)
    f.plate(rose, f.m, 104.61, 0.031, 2.67, 2.81)
    f.plate(deep, f.m, 104.64, 0.053, 1.96, 2.04)
  }
}
// West and north aprons share a limestone sill. Slanted aluminium
// awnings and individual wall lanterns sit between the deep reveals.
function awning(f: Face, x: number, w: number, near: boolean, dark = false) {
  const y = dark ? 16.18 : 16.51,
    c = dark ? charcoal : silver
  const l = x - w / 2,
    r = x + w / 2
  f.g.quad(f.at(l, y, 0.97), f.at(r, y, 0.97), f.at(r, y + 0.951, 0.121), f.at(l, y + 0.951, 0.121), c)
  f.plate(c, x, y - 0.093, 0.97, w, 0.193)
  if (!near) return
  for (const t of [l, r]) {
    const i = f.g.pos.length / 3
    for (const p of [f.at(t, y, 0.97), f.at(t, y + 0.951, 0.121), f.at(t, y, 0.121)]) f.g.vertex(...p, c)
    f.g.idx.push(i, i + 1, i + 2)
  }
  if (dark) return
  for (let j = 0; j < 10; j++) {
    const t = l + ((j + 0.5) * w) / 10
    f.g.quad(
      f.at(t, y, 0.986),
      f.at(t + 0.025, y, 0.986),
      f.at(t + 0.025, y + 0.951, 0.135),
      f.at(t, y + 0.951, 0.135),
      metal
    )
  }
}
function lantern(f: Face, x: number, light?: Batch) {
  pier(f, walnut, x, 0.209, 14.81, 15.67, 0.178)
  f.plate(0xd4c7aa, x, 15.24, 0.208, 0.132, 0.697)
  for (const y of [14.94, 15.54]) f.plate(copper, x, y, 0.212, 0.18, 0.038)
  if (light) f.plate(0xffd9a5, x, 15.23, 0.218, 0.093, 0.54, light)
}
function garageScreen(
  f: Face,
  i: number,
  y: number,
  Y: number,
  near: boolean,
  glazed: boolean,
  count: number
) {
  const w = f.length / count,
    levels = Math.max(1, Math.round((Y - y) / 3.36)),
    step = (Y - y) / levels
  for (let j = 0; j < count; j++) {
    const x = w * (j + 0.5),
      corner = i === 0 ? j === 0 : i === 5 && j === count - 1
    const b = w * (j % 3 === 0 ? 0.56 : 0.78)
    if (corner || glazed) {
      pane(
        f,
        corner ? glass : blue,
        x,
        corner ? w - 0.05 : b,
        y,
        Y,
        0.04,
        corner ? 4 : 3,
        1,
        j * 4 + i,
        levels
      )
      if (near)
        for (const s of [-1, 1]) f.plate(silver, x + (s * b) / 6, (y + Y) / 2, 0.086, 0.055, Y - y)
    } else {
      f.plate(steel, x, (y + Y) / 2, 0.041, b, Y - y)
      if (near) {
        const n = Math.ceil(b / 0.227)
        for (let l = 0; l < n; l++)
          f.plate(metal, x + b * ((l + 0.5) / n - 0.5), (y + Y) / 2, 0.096, 0.082, Y - y)
      }
    }
  }
  for (let j = 0; j <= levels; j++) {
    const h = y + j * step
    f.plate(shell, f.m, h, 0.133, f.length, 0.39)
    if (near) {
      f.plate(metal, f.m, h - 0.219, 0.164, f.length, 0.055)
      if (!glazed && j < levels)
        for (let n = 1; n < 6; n++) f.plate(0x797e7e, f.m, h + (n * step) / 6, 0.078, f.length, 0.041)
    }
  }
}
function residentialBase(g: Batch, q: Plates, ground: Grade, near: boolean, light?: Batch) {
  const p = q[0][0]
  baseWalls(g, q, near, false)
  for (const i of [0, 2, 3, 4, 5, 6]) {
    const f = side(g, p, i),
      front = i === 5,
      west = i === 0,
      lobby = i === 6
    const n = front ? 10 : west ? 12 : Math.max(1, Math.round(f.length / 4.83))
    const w = f.length / n
    garageScreen(f, i, 17.97, 34.196, near, front || lobby, n)
    if (lobby) {
      pane(f, deep, f.m, f.length, 12.92, 17.68, 0.031, 4, 0, 72)
      for (const j of [-1, 0, 1]) {
        const t = f.m + w * j * 0.25
        f.plate(silver, t, 15.21, 0.09, 0.059, 4.42)
        if (near && j !== 0) f.box(silver, t - j * 0.135, 14.21, 0.143, 0.039, 0.83, 0.088)
      }
      f.plate(metal, f.m, 15.68, 0.099, f.length, 0.065)
      continue
    }
    const drive = coloradoBay.center - 1234.2
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w,
        b = grade(f, x, ground)
      if (west && Math.abs(x - drive) < 3.96) continue
      if (front || west) {
        const glazed = front || j === 0 || j > 7
        const width = glazed ? w - 0.64 : w * 0.48
        if (glazed) {
          pane(f, glass, x, width, b + 0.045, 16.892, 0.055, 3, 0, i * 9 + j * 3)
          f.plate(copper, x, b + 0.147, 0.141, width, 0.242)
          if (near) {
            for (const s of [-1, 1])
              f.plate(copper, x + (s * width) / 6, (b + 16.892) / 2, 0.103, 0.071, 16.892 - b)
            f.plate(copper, x, 15.876, 0.111, width, 0.071)
          }
        } else {
          f.plate(steel, x, 15.229, 0.041, width, 3.047)
          if (near) for (let j = 0; j < 17; j++) f.plate(metal, x, 13.841 + j * 0.17, 0.064, width, 0.052)
        }
        if (!((west && j === 0) || (front && j === n - 1)))
          awning(f, x, glazed ? width + 0.226 : w - 0.62, near)
        if (near && j > 0) lantern(f, j * w, light)
      } else {
        f.plate(charcoal, x, 15.966, 0.043, w - 0.66, 1.881)
        if (near)
          for (let j = 0; j < 9; j++) f.plate(metal, x, 15.108 + j * 0.207, 0.104, w - 0.66, 0.074)
      }
    }
    if (west) {
      // Narrow projected edges on the Colorado side. Class 6 hits
      // at the parapet, garage lip and short driveway canopy extend
      // past the recessed wall, not down to the sidewalk.
      f.box(shell, 10.18, 138.636, 0.282, 14.82, 0.336, 1.64)
      f.box(shell, 10.18, 137.249, -0.847, 14.82, 2.53, 0.325)
      f.box(shell, 37.31, 34.409, 0.143, 39.92, 0.273, 0.659)
      const { face, back, half, soffit } = coloradoBay
      const depth = back - face
      ledge(f, metal, drive, 10.07, soffit + 0.002, 0.238, 0.738)
      f.box(charcoal, drive, soffit + 0.06, -depth / 2, half * 2, 0.12, depth)
      const surface = (u: number, d: number) => {
        const [x, , z] = f.at(drive + u, 0, -d)
        return f.at(drive + u, ground(x, z) + 0.096, -d)
      }
      // The service path stops under the lintel. The recessed shutter,
      // guide rails and drainage channel are representative finishes.
      f.plate(charcoal, drive, 14, -depth, 2 * half, 4.23)
      for (const side of [-1, 1]) {
        const edge = drive + half * side
        pier(f, shell, edge + side * 0.138, 0.276, 12.22, 16.24, 0.173)
        f.box(0x8e8980, edge + side * 0.06, 13.996, -depth / 2, 0.12, 4.088, depth)
        if (near) f.box(steel, edge - side * 0.075, 14.09, 0.105 - depth, 0.122, 3.88, 0.18)
      }
      for (let j = 0; j < 6; j++) {
        const d = (j * depth) / 6,
          D = ((j + 1) * depth) / 6
        g.quad(
          surface(-half, d),
          surface(half, d),
          surface(half, D),
          surface(-half, D),
          [0x928d86, 0x817d77, 0x77726b, 0x66615c, 0x54504d, 0x444039][j]
        )
      }
      if (near) {
        for (let j = 0; j < 25; j++) {
          const h = soffit - 0.107 - j * 0.142
          f.plate(0x525960, drive, h, 0.016 - depth, 2 * half - 0.22, 0.13)
          f.plate(0x788087, drive, h + 0.042, 0.025 - depth, 2 * half - 0.23, 0.019)
        }
        f.box(steel, drive, soffit - 0.092, -0.42, 5.65, 0.17, 0.23)
        for (const side of [-1, 1]) {
          const t = drive + side * 1.84
          f.box(0xdcd5be, t, soffit - 0.183, -0.42, 1.403, 0.028, 0.15)
          if (light) f.plate(0xffdfba, t, soffit - 0.183, -0.337, 1.37, 0.038, light)
        }
      }
    }
  }
  // Recessed diagonal vestibule under a projecting square corner.
  const f = wall(g, avenue(-153.62, 1231.29), avenue(-161.85, 1231.29), 0)
  f.box(steel, 4.115, 17.46, -2.421, 8.23, 0.334, 7.34)
  f.box(silver, 4.115, 17.62, -2.421, 8.48, 0.091, 7.48)
  f.box(shell, 7.069, 15.064, 0.193, 0.929, 4.61, 0.841)
  f.box(steel, 7.069, 13.327, 0.193, 0.946, 1.25, 0.894)
  f.box(walnut, 1.26, 24.163, 0.689, 0.31, 12.64, 1.568)
  for (const y of [18.15, 29.91]) f.box(walnut, 1.26, y, 0.06, 0.37, 0.291, 0.878)
  f.box(0xbda782, 1.265, 24.163, 0.706, 0.337, 12.39, 1.32)
  if (near)
    for (let j = 0; j < 6; j++)
      for (let m = 0; m < 3; m++) {
        const x = 1.21 + j * 1.174,
          d = 0.58 - m * 1.471
        shelf(f, 0xebdab6, x, 0.224, 17.278, d, d - 0.224)
        if (light)
          light.quad(
            f.at(x - 0.077, 17.264, d),
            f.at(x + 0.077, 17.264, d),
            f.at(x + 0.077, 17.264, d - 0.161),
            f.at(x - 0.077, 17.264, d - 0.161),
            0xffebc8
          )
      }
  // Steps down to the low, louvred garage frontage facing the lake.
  for (const [k, i] of [
    [1, 1],
    [1, 3],
    [2, 0],
    [2, 1],
    [2, 3],
    [2, 4],
    [3, 0],
    [3, 1],
    [3, 2],
  ]) {
    const [r, , Y] = q[k],
      f = side(g, r, i),
      n = Math.max(1, Math.round(f.length / 4.67)),
      w = f.length / n
    garageScreen(f, 8, 17.23, Y - 0.61, near, false, n)
    for (let j = 0; j < n; j++) {
      const x = w * (j + 0.5)
      f.plate(charcoal, x, 14.157, 0.058, w - 0.651, 3.416)
      if (near)
        for (let l = 0; l < 10; l++) f.plate(metal, x, 13.687 + l * 0.223, 0.087, w - 0.651, 0.071)
      awning(f, x, w - 0.274, near, true)
    }
  }
  const { west, east, v, soffit, top } = rampPortal
  const ramp = wall(g, avenue(west, v), avenue(east, v), 0)
  ramp.plate(0x0c1012, ramp.m, 11.25, 0, ramp.length, 3.58)
  for (const s of [-1, 1]) pier(ramp, metal, ramp.m + s * 4.725, 0.55, 9.7, soffit, 0.181)
  ledge(ramp, 0xaaa59a, ramp.m, 10, soffit, top - soffit, 0.23, -0.459)
  ramp.plate(steel, 5, 13.137, 0.245, 9.1, 0.157)
  ramp.plate(chalk, 5, 14.813, 0.251, 10, 0.114)
}

function apartments(g: Batch, q: Plates, near: boolean) {
  const [p, y, Y] = q[4],
    step = (Y - y!) / 29
  g.cap(p, Y, metal)
  for (let i = 0; i < 4; i++) {
    const f = side(g, p, i),
      n = i % 2 === 1 ? 9 : 5,
      w = f.length / n
    course(f, brick, f.m, f.length, y!, Y, 0, true)
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5) * w,
        balcony = j === 0 || j === n - 1 || (n === 9 && (j === 3 || j === 5))
      pane(
        f,
        balcony ? glass : blue,
        x,
        balcony ? w - 0.25 : w - 0.91,
        y!,
        Y,
        0.042,
        3,
        6,
        j * 3 + i * 18,
        29
      )
      if (!balcony) continue
      const d = i === 0 ? 1.395 : i === 2 ? 0.599 : 1.081
      for (let k = 0; k < 29; k++) {
        const h = y! + k * step
        f.plate(0x537082, x, h + 0.673, d, w - 0.127, 0.927)
        f.plate(shell, x, h + 0.155, d + 0.04, w, 0.249)
        if (!near) continue
        shelf(f, shell, x, w, h + 0.082, 0.035, d)
        f.plate(silver, x, h + 1.149, d + 0.073, w, 0.081)
        for (const t of [x - w / 2 + 0.057, x + w / 2 - 0.057])
          g.quad(
            f.at(t, h + 0.153, 0.022),
            f.at(t, h + 0.153, d),
            f.at(t, h + 1.194, d),
            f.at(t, h + 1.194, 0.022),
            metal
          )
      }
    }
    for (let j = 0; j < 29; j++) {
      const h = y! + j * step
      f.plate(shell, f.m, h + 0.212, 0.069, f.length, 0.424)
      if (near) f.plate(copper, f.m, h + 0.445, 0.088, f.length, 0.053)
    }
    for (let j = 0; j <= n; j++) f.plate(shell, j * w, (y! + Y) / 2, 0.101, 0.259, Y - y!)
  }
  for (let i = 5; i < q.length; i++) {
    const [r, b, H] = q[i]
    g.cap(r, H, metal)
    for (let j = 0; j < 4; j++) {
      const f = side(g, r, j)
      course(f, i === 5 ? brick : shell, f.m, f.length, b!, H, 0, i === 5)
      f.plate(chalk, f.m, H - 0.222, 0.041, f.length, 0.414)
      if (f.length > 5)
        pane(
          f,
          i === 5 ? glass : steel,
          f.m,
          f.length - 1,
          b! + 0.261,
          H - 0.621,
          0.028,
          Math.round(f.length / 2.6),
          35,
          23 + j
        )
    }
  }
}
function pool(g: Batch, near: boolean) {
  const f = wall(g, avenue(-160, 1280.55), avenue(-124, 1280.55), 0)
  const y = 34.62
  const ring: Point[] = []
  for (let j = 0; j < 24; j++) {
    const a = (2 * Math.PI * j) / 24
    ring.push(avenue(-142.95 + 9.53 * Math.cos(a), 1280.55 - 4.23 * Math.sin(a)))
  }
  g.cap(ring, y + 0.094, 0x528c95)
  for (let j = 0; j < ring.length; j++) {
    const e = side(g, ring, j)
    ledge(e, chalk, e.m, e.length + 0.052, y + 0.009, 0.131, 0.226)
  }
  g.cyl(shell, ...f.at(17.1, y + 0.116, -6.99), 1.92, 0.232, 0, 0, 20)
  g.cyl(0x5b9299, ...f.at(17.1, y + 0.24, -6.99), 1.729, 0.024, 0, 0, 20)
  for (const x of [3.618, 30.28]) {
    for (const d of [-11, -6])
      for (const t of [-2.02, 2.02]) f.box(chalk, x + t, y + 1.43, d, 0.208, 2.86, 0.208)
    for (const d of [-11, -6]) f.box(chalk, x, y + 2.81, d, 4.83, 0.246, 0.209)
    const n = near ? 13 : 5
    for (let j = 0; j < n; j++)
      f.box(chalk, x + 4.54 * (j / (n - 1) - 0.5), y + 3.046, -8.5, 0.131, 0.241, 5.69)
    if (!near) continue
    for (let j = 0; j < 6; j++) {
      const d = j * 1.51 - 3.777
      f.box(steel, x, y + 0.217, d, 2.22, 0.337, 0.672)
      f.box(shell, x, y + 0.405, d, 2.111, 0.091, 0.628)
      f.box(
        chalk,
        x + (x > 10 ? 0.92 : -0.92),
        y + 0.641,
        d,
        0.705,
        0.088,
        0.633,
        0,
        x > 10 ? 0.699 : -0.699
      )
    }
  }
}
export function firstWestDisplays(b: Building, g: Batch, ground: Grade) {
  const p = firstWestPlates(b)[0]?.[0]
  if (b.id === congress100) lobby(side(g, p, 12), true, true)
  if (b.id === ashton) {
    const f = side(g, p, 6)
    const y = grade(f, f.m, ground)
    f.plate(chalk, f.m, y + 1.174, 0.055, f.length, 2.35)
    display(g, 3, f.length, 4)
  }
}
export function firstWestExterior(
  b: Building,
  g: Batch,
  ground: Grade,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const q = firstWestPlates(b),
    start = g.uv.length
  if (b.id === ashton) {
    residentialBase(g, q, ground, near, lighting)
    apartments(g, q, near)
    pool(g, near)
  }
  if (b.id === congress100) {
    officeBase(g, q, ground, near, lighting)
    officeUpper(g, q, near)
  }
  probeWindows(g, start, probe)
}
