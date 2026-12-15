import { wall, type Face } from './frontage'
import { avenue } from './avenuePlan'
import { austonian, austonianLanding, colorado201, secondWestPlates } from './secondWestPlan'
import { probeWindows, windowBand } from './windowGrid'
import { display } from './shopGlass'
import type { Batch, V } from './mesh'
import type { Building, Point } from './world'

type Grade = (x: number, z: number) => number
type Plates = ReturnType<typeof secondWestPlates>
const charcoal = 0x292c30,
  iron = 0x3c4146,
  bronze = 0x6c5242,
  steel = 0x77848a,
  silver = 0xb4bfc2,
  cream = 0xe5e1d5,
  stone = 0xc5bdb0,
  slate = 0x4b545b,
  wood = 0x644937,
  red = 0x954f38,
  blue = 0x436376,
  glass = 0x354958,
  smoke = 0x25333f,
  white = 0xeaece7

function side(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function grade(f: Face, t: number, ground: Grade) {
  const [x, , z] = f.at(t, 0, 0.18)
  return ground(x, z) + 0.114
}
function panel(
  f: Face,
  c: number,
  t: number,
  w: number,
  low: number,
  high: number,
  d: number,
  brick = false
) {
  f.plate(c, t, (low + high) / 2, d, w, high - low)
  const u = brick ? 1000 : 3000,
    U = u + w / (brick ? 0.235 : 1.21),
    v = low / (brick ? 0.084 : 0.594),
    V = high / (brick ? 0.084 : 0.594)
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function windows(
  f: Face,
  c: number,
  t: number,
  w: number,
  y: number,
  Y: number,
  d: number,
  n: number,
  level: number,
  seed: number,
  rows = 1
) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  // Short transom glass does not represent a floor of occupied rooms.
  if (Y - y <= 1) return
  windowBand(f.g, n, level, seed)
  const a = f.g.uv
  a[a.length - 1] = a[a.length - 3] = level + rows
}
function jamb(f: Face, c: number, t: number, w: number, y: number, Y: number, d: number, back = 0) {
  f.plate(c, t, (y + Y) / 2, d, w, Y - y)
  const l = t - w * 0.5,
    r = t + w * 0.5
  f.g.quad(f.at(l, y, back), f.at(l, y, d), f.at(l, Y, d), f.at(l, Y, back), c)
  f.g.quad(f.at(r, y, d), f.at(r, y, back), f.at(r, Y, back), f.at(r, Y, d), c)
}
function horizontal(f: Face, c: number, t: number, w: number, y: number, d: number, D: number) {
  const l = t - w / 2,
    r = t + w / 2
  f.g.quad(f.at(l, y, d), f.at(l, y, D), f.at(r, y, D), f.at(r, y, d), c)
}
function slab(f: Face, c: number, t: number, w: number, y: number, h: number, d: number, D: number) {
  horizontal(f, c, t, w, y + h, d, D)
  horizontal(f, c, t, w, y, D, d)
  jamb(f, c, t, w, y, y + h, D, d)
}
function edge(f: Face, y: number, c: number) {
  slab(f, c, f.m, f.length + 0.103, y - 0.149, 0.149, -0.114, 0.132)
  f.plate(iron, f.m, y - 0.184, 0.091, f.length, 0.052)
}

// Older industrial glazing has a short vertical centre bar, a cream
// sill, and a shallow steel shade above each second-storey window.
function factoryBay(
  f: Face,
  x: number,
  w: number,
  base: number,
  upper: boolean,
  near: boolean,
  seed: number
) {
  const top = base + (upper ? 2.04 : 2.15)
  windows(f, glass, x, w, base, top, 0.022, 1, upper ? 1 : 0, seed)
  if (near) f.plate(stone, x, base - 0.046, 0.083, w + 0.093, 0.11)
  if (upper) {
    const y = top - 0.597
    f.plate(steel, x, y, 0.333, w + 0.173, 0.099)
    if (near) {
      horizontal(f, steel, x, w + 0.182, y, 0.03, 0.665)
      for (const s of [-1, 1]) {
        const t = x + s * w * 0.37
        f.g.quad(
          f.at(t, y, 0.632),
          f.at(t, y + 0.379, 0.041),
          f.at(t + 0.055, y + 0.379, 0.041),
          f.at(t + 0.055, y, 0.632),
          charcoal
        )
      }
      f.plate(steel, x, y, 0.662, w + 0.182, 0.064)
    }
  }
  if (near) {
    f.plate(silver, x, base + 1.055, 0.062, 0.037, 2.07)
    f.plate(iron, x, base + 1.203, 0.046, w, 0.073)
    for (const s of [-1, 1])
      f.plate(steel, x + s * (w * 0.5 - 0.017), (base + top) / 2, 0.064, 0.061, top - base)
  }
}
function warehouseShade(f: Face, t: number, w: number, depth: number, y: number, near: boolean) {
  slab(f, steel, t, w, y - 0.189, 0.189, -0.052, depth)
  if (!near) return
  const n = Math.ceil(w / 1.52)
  for (let k = 0; k <= n; k++) {
    const x = t + (k / n - 0.5) * (w - 0.176)
    f.box(iron, x, y - 0.245, depth * 0.5, 0.079, 0.115, depth)
    if (k % 2 === 0) {
      const p = (d: number, b: number, h: number) => f.at(x + d, y + h, b)
      f.g.quad(
        p(-0.027, 0.038, 1.358),
        p(0.027, 0.038, 1.358),
        p(0.027, depth - 0.142, 0),
        p(-0.027, depth - 0.142, 0),
        iron
      )
    }
  }
  f.plate(silver, t, y - 0.038, depth + 0.019, w, 0.058)
}
function warehouse(g: Batch, q: Plates, ground: Grade, near: boolean) {
  const stucco = 0xd5d3ca
  for (const [i, [p, base, top]] of q.entries()) {
    g.cap(p, top, i === 3 ? steel : 0xb4b0a4)
    for (let j = 0; j < p.length; j++) {
      const f = side(g, p, j)
      if (i === 1 && j === 0) continue
      if (i === 0 && j === 2) {
        f.plate(stucco, f.m, 21.53, 0, f.length, 0.98)
        continue
      }
      const alley = j === 3,
        north = i === 0 && j === 0,
        south = i === 1 && j === 2
      const bottom = base ?? Math.min(grade(f, 0, ground), grade(f, f.length, ground)) - 1.04
      f.plate(i === 3 ? steel : stucco, f.m, (bottom + top) / 2, 0, f.length, top - bottom)
      edge(f, top, i === 3 ? iron : cream)
      if (i >= 2) {
        if (i === 2 && (j === 1 || j === 3)) {
          windows(f, smoke, f.m, f.length - 0.48, 22.22, 23.698, 0.063, 10, 2, 42 + j)
          for (let k = 1; k < 10; k++) f.plate(white, (k * f.length) / 10, 22.976, 0.109, 0.116, 1.584)
        } else if (near && i === 3)
          for (let k = 0; k < 9; k++)
            f.plate(iron, f.m, 21.369 + k * 0.188, 0.036, f.length - 0.39, 0.084)
        continue
      }
      const count = north || south ? 8 : 5,
        span = f.length / count
      for (let k = 0; k < count; k++) {
        const t = span * (k + 0.5),
          y = grade(f, t, ground)
        if (alley && k % 2 === 1) continue
        const paired = north || (i === 0 && !alley)
        const n = paired ? 3 : 2
        const w = (span - 1.127) / n
        for (let h = 0; h < n; h++) {
          const x = t + (h - (n - 1) * 0.5) * w
          factoryBay(f, x, w - 0.312, i === 0 ? 18.429 : 18.285, true, near, 40 * i + 11 * j + 3 * k + h)
          if (near && h && paired) f.plate(red, x - w * 0.5, 19.44, 0.044, 0.255, 2.04)
        }
        const canopy = north && (k <= 2 || k === 6)
        if (canopy) {
          windows(f, smoke, t, span - 1.189, y, 17.278, 0.018, 4, 0, k * 4)
          for (const s of [-1, 1]) {
            const a = t + s * (span * 0.5 - 0.548)
            f.box(red, a, 15.394, 0.248, 0.446, 4.487, 0.551)
            if (near) f.box(red, a + s * 0.42, 15.394, 0.244, 0.22, 4.487, 0.574)
          }
        } else {
          for (const s of [-1, 1])
            factoryBay(f, t + s * 1.149, 1.398, y + 0.798, false, near, 72 + k * 3 + j + s)
        }
        if (near && (k === 0 || k === count - 1 || k === 3)) {
          f.box(cream, t - span * 0.5 + 0.168, (top + bottom) / 2, 0.081, 0.157, top - bottom, 0.173)
        }
      }
      f.plate(0x989087, f.m, bottom + 1.084, 0.032, f.length, 0.32)
      if (north) {
        warehouseShade(f, 1.5 * span, span * 3.027, 2.536, 17.671, near)
        warehouseShade(f, 6.5 * span, span * 0.969, 1.753, 17.618, near)
      } else if (south || j === 1) warehouseShade(f, f.m, f.length, south ? 4.12 : 2.867, 17.98, near)
    }
  }
  if (near) {
    const f = side(g, q[0][0], 0)
    for (const [t, d] of [
      [3.71, 4.19],
      [14.87, 2.84],
      [32.08, 4.19],
      [41.09, 18.78],
    ]) {
      f.box(iron, t, 22.182, -d, 2.065, 0.315, 1.59)
      f.box(silver, t, 22.833, -d, 1.965, 1.014, 1.48)
      f.plate(steel, t, 22.802, 0.767 - d, 1.759, 0.697)
    }
  }
}

function overhead(f: Face, t: number, w: number, y: number, depth: number, near: boolean, light?: Batch) {
  slab(f, steel, t, w, y, 0.139, -0.63, depth)
  f.plate(silver, t, y + 0.066, depth + 0.014, w, 0.094)
  if (!near) return
  const n = Math.ceil(w / 1.76)
  for (let k = 0; k < n; k++) {
    const x = t + ((k + 0.5) / n - 0.5) * w
    f.box(iron, x, y - 0.047, depth * 0.5, 0.053, 0.108, depth)
    if (light) {
      const pt = (d: number, z: number) => f.at(x + d, y - 0.11, z)
      light.quad(pt(-0.062, 0.877), pt(0.062, 0.877), pt(0.062, 1.007), pt(-0.062, 1.007), 0xffdfac)
    }
  }
}
function handrail(f: Face, t: number, y: number, near: boolean) {
  const depth = 1.334
  f.box(silver, t, y + 0.484, depth * 0.5, 0.051, 0.071, depth)
  for (const d of [0.091, depth - 0.069]) f.box(silver, t, y - 0.035, d, 0.049, 1.092, 0.055)
  if (near) f.box(silver, t, y + 0.09, depth * 0.5, 0.036, 0.037, depth)
}

// Rebuilt Brown–Dumas facade. Both the broad display windows and the
// small divided transoms project behind the original brick piers.
function smithy(f: Face, ground: Grade, near: boolean, interior: boolean, light?: Batch) {
  const span = 6.53,
    brick = 0xc7ad88
  const y = grade(f, span, ground)
  for (const sign of [-1, 1]) {
    const postWidth = 0.629
    const x = span + (sign * span) / 2
    for (const [j, w] of [1.187, span - postWidth - 1.187].entries()) {
      const t = span + sign * (postWidth * 0.5 + w * 0.5 + j * 1.187),
        base = y + (j ? 0.598 : 0.018)
      if (interior) {
        f.plate(cream, t, (16.158 + base) / 2, -0.413, w, 16.158 - base)
        display(f.g, sign === 1 ? 1 : 5, w, 7 + 9 * j + sign)
        continue
      }
      f.plate(wood, t, 14.771, -0.481, w, 4.864)
      f.box(bronze, t, base - 0.447, -0.18, w, 0.903, 0.445)
      f.plate(iron, t, 16.137, -0.293, w, 0.167)
      if (near) {
        for (const a of [-1, 1]) {
          f.plate(wood, t + a * (w / 2 - 0.038), (base + 16.17) * 0.5, -0.341, 0.107, 16.17 - base)
        }
        if (j) {
          f.plate(bronze, t, 15.132, -0.286, 0.103, 2.083)
          f.plate(silver, t, base + 0.038, -0.318, w, 0.065)
        } else f.box(silver, t - sign * 0.379, y + 1.136, -0.274, 0.052, 0.374, 0.056)
      }
    }
    if (interior) continue
    windows(f, smoke, x, span - postWidth, 16.174, 16.964, -0.394, 4, 0, 8 + sign)
    if (near)
      for (let k = 0; k < 17; k++) f.plate(wood, x + k * 0.327 - 2.616, 16.57, -0.318, 0.044, 0.79)
    if (near) f.plate(wood, x, 16.584, -0.332, span - postWidth, 0.052)
    handrail(f, span + sign * 2.092, y + 0.454, near)
  }
  if (interior) return
  for (const t of [0.161, span, span * 2 - 0.161]) {
    const w = t === span ? 0.631 : 0.322
    jamb(f, brick, t, w, y - 1.19, 17.249, 0.099, -0.493)
    panel(f, brick, t, w, y - 1, 17.249, 0.106, true)
  }
  panel(f, brick, span, span * 2, 16.966, 19.916, 0.073, true)
  f.plate(bronze, span, 19.439, 0.104, span * 2, 0.163)
  if (near) {
    f.box(0x3e3933, span, y + 1.654, 0.127, 0.466, 0.284, 0.053)
    // Weathered low relief and a round medallion. The inscriptions
    // are deliberately unlettered.
    f.plate(0x8f8368, span, y + 1.654, 0.162, 0.428, 0.241)
    f.plate(0x514c41, span, y + 1.654, 0.168, 0.394, 0.211)
    for (let k = 0; k < 4; k++) f.plate(0x867965, span, y + 1.583 + k * 0.045, 0.171, 0.299, 0.013)
    const center = f.at(span, y + 2.009, 0.153),
      k = f.g.pos.length / 3
    f.g.vertex(...center, 0x7c735d)
    for (let j = 0; j <= 12; j++) {
      const a = (Math.PI * j) / 6
      f.g.vertex(...f.at(span + 0.112 * Math.cos(a), y + 2.009 + 0.112 * Math.sin(a), 0.15), 0x514a3b)
      if (j) f.g.idx.push(k, k + j, k + j + 1)
    }
  }
  overhead(f, span, 2 * span, 17.021, 2.677, near, light)
}

// Crown, lobby and retail windows share the city's opaque window material.
// The near shop pass replaces lower panes with parallax interiors.
function bays(
  f: Face,
  ground: Grade,
  left: number,
  right: number,
  n: number,
  style: 'lobby' | 'restaurant' | 'corner' | 'shop',
  near: boolean,
  interior: boolean,
  light?: Batch
) {
  const lobby = style === 'lobby',
    corner = style === 'corner',
    shop = style === 'shop'
  const span = (right - left) / n,
    pier = corner ? 0.104 : lobby ? 0.684 : 0.863
  for (let j = 0; j < n; j++) {
    const x = left + span * (j + 0.5),
      y = grade(f, x, ground),
      w = span - pier
    const door = lobby && j === 1
    const d = door ? -1.09 : corner ? -0.113 : lobby ? -0.617 : shop ? -0.417 : -0.688
    const base = y + (lobby || corner ? 0.039 : 0.157),
      bar = shop ? 16.889 : lobby ? 16.669 : 16.892
    if (interior) {
      f.plate(corner ? stone : cream, x, (base + bar) / 2, d, w, bar - base)
      const tile = corner ? 0 : lobby ? 3 : shop ? (j < 2 ? 1 : j === 2 ? 3 : 2) : 12
      display(
        f.g,
        tile,
        w,
        tile === 12 ? j + Math.round(left === 0 ? 4 : 0) : 31 + 7 * j + Math.round(left)
      )
      continue
    }
    // Narrow framing at every panel, with deep returns on the entry.
    const post = (x: number, w: number) => {
      jamb(f, corner ? iron : stone, x, w, y - 1.305, 20.696, 0.077, -1.261)
      if (near && !corner) {
        panel(f, cream, x, w, y + 0.624, 20.696, 0.081)
        f.plate(slate, x, y + 0.098, 0.087, w, 1.062)
        if (!shop && w > 0.41) {
          f.box(iron, x, y + 2.658, 0.185, 0.162, 0.624, 0.205)
          f.plate(cream, x, y + 2.658, 0.292, 0.142, 0.491)
          if (light) f.plate(0xffda92, x, y + 2.658, 0.298, 0.113, 0.419, light)
        }
      }
    }
    if (j === 0) post(left + pier * 0.25, pier * 0.5)
    post(left + (j + 1) * span - (j === n - 1 ? pier * 0.25 : 0), j === n - 1 ? pier * 0.5 : pier)
    f.plate(iron, x, 16.429, d - 0.117, w, 8.535)
    horizontal(f, stone, x, w, 20.683, 0.084, d - 0.139)
    f.box(slate, x, base - 0.571, d * 0.5, w, 1.162, 0.053 - d)
    windows(
      f,
      lobby ? 0x42565f : glass,
      x,
      w,
      bar,
      20.695,
      d,
      corner ? 2 : 4,
      1,
      103 + j * 3 + Math.round(left)
    )
    if (!near) windows(f, smoke, x, w, base, bar, d - 0.027, 3, 0, 35 + 5 * j)
    f.plate(iron, x, bar, d + 0.057, w, 0.131)
    if (!near) continue
    for (const t of [-1, 1])
      f.plate(steel, x + t * (w / 2 - 0.039), (20.7 + base) / 2, d + 0.053, 0.111, 20.7 - base)
    const count = corner ? 2 : 4
    for (let k = 1; k < count; k++)
      f.plate(
        lobby ? silver : iron,
        x + w * (k / count - 0.5),
        (20.7 + base) / 2,
        d + 0.062,
        0.063,
        20.7 - base
      )
    if (door)
      for (const s of [-1, 1]) {
        f.box(silver, x + s * 0.133, y + 1.223, d + 0.132, 0.041, 0.858, 0.065)
        f.plate(silver, x + s * 0.963, y + 1.384, d + 0.102, 0.09, 2.768)
        f.plate(silver, x + s * 0.468, y + 2.754, d + 0.112, 1.011, 0.106)
      }
    if (!shop && !lobby && !corner) {
      slab(f, stone, x, w, 17.942, 0.169, d, 0)
      f.plate(iron, x, 18.657, -0.053, w, 0.076)
      for (let k = 0; k < 7; k++) f.plate(iron, x + (w * (k - 3)) / 7, 18.411, -0.067, 0.043, 0.618)
    }
  }
  if (interior || corner) return
  const y = lobby ? 17.822 : shop ? 17.013 : 17.351
  overhead(
    f,
    (left + right) / 2,
    right - left - 0.197,
    y,
    lobby ? 3.804 : shop ? 2.768 : 3.342,
    near,
    light
  )
  if (lobby) {
    const x = (left + right) / 2
    f.plate(iron, x, y + 0.243, 3.81, right - left - 0.216, 0.139)
    for (const t of [left + 0.75, right - 0.75]) f.box(steel, t, 19.284, 2.423, 0.055, 2.94, 0.061)
  }
}

function retail(g: Batch, p: Point[], ground: Grade, near: boolean, interior: boolean, light?: Batch) {
  const south = side(g, p, 2),
    east = side(g, p, 5)
  smithy(south, ground, near, interior, light)
  // t=21.797 is the lobby axis at u=-83 on West Second.
  bays(south, ground, 13.06, 30.534, 3, 'lobby', near, interior, light)
  bays(south, ground, 30.534, south.length, 3, 'restaurant', near, interior, light)
  for (const i of [3, 4]) {
    const f = side(g, p, i)
    bays(f, ground, 0, f.length, 1, 'corner', near, interior)
  }
  bays(east, ground, 0, 19.329, 5, 'restaurant', near, interior, light)
  bays(east, ground, 19.329, east.length, 7, 'shop', near, interior, light)
  if (interior) return
  const corner = side(g, p, 3)
  for (let k = 0; k < 11; k++) {
    const x = ((k + 0.5) * corner.length) / 11
    jamb(corner, 0x282421, x, 0.156, grade(corner, x, ground) + 0.124, 17.517, 0.203, 0.019)
  }
  if (near) {
    corner.plate(charcoal, corner.m, 17.51, 0.21, corner.length, 0.201)
    for (let k = 0; k < 4; k++) {
      const x = ((k + 0.5) * corner.length) / 4
      corner.plate(bronze, x, 16.483, 0.058, 0.052, 1.878)
      if (light) corner.plate(0xffbd75, x, 15.664, 0.069, 0.096, 0.303, light)
    }
    const y = grade(corner, corner.length * 0.5, ground)
    handrail(corner, 0.473, y + 0.453, near)
    // A short vertical return on the attached patio rail, set back inside
    // the corner. Street furniture belongs to the separate sidewalk pass.
    for (let j = 0; j < 7; j++) east.plate(steel, 6.591, y + 0.16 + j * 0.121, 0.333, 11.45, 0.026)
    for (let j = 0; j < 7; j++) east.box(iron, 0.889 + j * 1.9, y + 0.491, 0.328, 0.055, 0.974, 0.073)
    east.box(steel, 6.591, y + 0.974, 0.312, 11.471, 0.056, 0.088)
  }
}
function loading(f: Face, north: boolean, ground: Grade, near: boolean) {
  const n = north ? 6 : 7,
    span = f.length / n
  for (let j = 0; j < n; j++) {
    const t = span * (j + 0.5),
      y = grade(f, t, ground)
    const wide = north ? j === 1 || j === 3 || j === 4 : j === 2 || j === 4
    const w = span - (wide ? 1.285 : 2.79)
    f.plate(charcoal, t, 16.148, -0.854, span, 9.114)
    const post = (x: number, w: number) => jamb(f, stone, x, w, y - 1.548, 20.689, 0.064, -0.861)
    const pier = span - w
    // Keep each jamb inside its own bay across changes of opening size.
    post(j * span + pier * 0.25, pier * 0.5)
    post((j + 1) * span - pier * 0.25, pier * 0.5)
    const top = wide ? 19.31 : 18.419
    panel(f, stone, t, w, top, 20.69, 0.037)
    horizontal(f, iron, t, w, top, 0.071, -0.881)
    if (wide) {
      f.plate(slate, t, (top + y) / 2, -0.672, w, top - y)
      f.box(iron, t, y - 0.496, -0.361, w, 1.039, 0.757)
      if (near) {
        const n = Math.ceil((top - y) / 0.24)
        for (let k = 0; k < n; k++) f.plate(steel, t, y + ((top - y) * (k + 0.5)) / n, -0.643, w, 0.047)
        f.box(iron, t, top - 0.034, -0.198, w + 0.09, 0.146, 0.581)
      }
    } else {
      windows(f, smoke, t, w, y + 0.723, top, -0.308, 3, 0, j + 76)
      f.box(steel, t, y - 0.169, -0.166, w, 1.8, 0.37)
      if (near) for (let k = 0; k < 8; k++) f.plate(iron, t, y + 1.14 + 0.404 * k, -0.268, w, 0.035)
    }
  }
}

// Distinct blind and glazed portions interrupt the garage drum. There
// are five broad tiers facing Congress, separated by pale stone piers.
function garage(f: Face, i: number, near: boolean, light?: Batch) {
  const end = i === 3 || i === 4,
    east = i === 5
  const widths = east
    ? [0.062, 0.163, 0.194, 0.079, 0.085, 0.137, 0.162, 0.066, 0.052]
    : i === 0 || i === 2
      ? [0.101, 0.134, 0.128, 0.082, 0.131, 0.083, 0.126, 0.12, 0.095]
      : end
        ? [1]
        : [0.148, 0.201, 0.074, 0.154, 0.174, 0.102, 0.147]
  const y = 21.604,
    Y = 39.619
  panel(f, stone, f.m, f.length, 20.689, 41.25, 0)
  if (i === 2) panel(f, stone, 6.53, 13.06, 19.915, 20.69, 0)
  // The backing stops above the shop soffit except at the brick parapet.
  let left = 0
  for (let j = 0; j < widths.length; j++) {
    const w = widths[j] * f.length,
      t = left + w * 0.5
    const lit = end || (i !== 1 && j === 4) || (east && j === 0)
    const trim = end ? 0.09 : Math.min(0.891, w * 0.298)
    const cells = Math.max(1, Math.round((w - trim) / 1.47))
    if (!end) {
      const c = lit ? cream : stone
      jamb(f, c, left + trim * 0.5, trim, 20.617, 40.47, 0.249, 0.015)
      if (near) panel(f, c, left + trim * 0.5, trim, 20.698, 40.47, 0.256)
    }
    const width = w - trim,
      x = t + trim * 0.5
    f.plate(charcoal, x, (y + Y) / 2, 0.032, width, Y - y)
    if (!near) {
      windows(f, lit ? 0x7d9596 : 0x384652, x, width, y, Y, 0.066, cells, 2, j * 9 + i * 37, 5)
      for (let k = 1; k < 5; k++)
        f.plate(lit ? steel : slate, x, y + ((Y - y) * k) / 5, 0.091, width, lit ? 0.157 : 0.611)
    } else
      for (let row = 0; row < 5; row++) {
        const bottom = y + ((Y - y) * row) / 5
        const a = bottom + (lit ? 0.144 : 0.412),
          b = bottom + (lit ? 3.47 : 3.257)
        windows(f, lit ? 0x7d9596 : 0x384652, x, width, a, b, 0.066, cells, row + 2, j * 9 + i * 37)
        f.plate(lit ? steel : 0x51545a, x, bottom + 0.079, 0.098, width, 0.149)
        f.plate(lit ? steel : iron, x, a + (b - a) * 0.61, 0.117, width, 0.055)
        horizontal(f, steel, x, width, a, 0.063, 0.149)
      }
    if (near)
      for (let k = 1; k < cells; k++)
        f.plate(iron, x + width * (k / cells - 0.5), (y + Y) / 2, 0.141, 0.079, Y - y)
    left += w
  }
  slab(f, cream, f.m, f.length + 0.13, 40.873, 0.284, 0, 0.302)
  f.plate(0x716554, f.m, 40.798, 0.262, f.length, 0.125)
  if (light) f.plate(0xffd396, f.m, 40.798, 0.269, f.length, 0.079, light)
  if (i !== 1) {
    const offset = i === 2 ? 13.06 : 0
    panel(f, 0xa09e97, (f.length + offset) / 2, f.length - offset, 20.69, 21.601, 0.138)
  }
}

function terrace(g: Batch, p: Point[], near: boolean) {
  const east = side(g, p, 5)
  for (let j = 0; j < p.length; j++) {
    const f = side(g, p, j)
    f.plate(steel, f.m, 41.644, -0.12, f.length, 0.1)
    if (near) for (let k = 0; k < f.length; k += 2.01) f.plate(silver, k, 41.449, -0.126, 0.068, 0.4)
  }
  // The swimming lane is parallel to Congress on the east of the tower.
  for (const [u, v, w, d] of [
    [-64.6, 1180.3, 4.579, 27.21],
    [-63.92, 1159.24, 3.522, 1.515],
  ]) {
    const [x, z] = avenue(u, v)
    g.box(cream, x, 41.311, z, w + 0.58, 0.122, d + 0.59, -0.306)
    g.box(0x338899, x, 41.38, z, w, 0.033, d, -0.306)
    if (near && d > 20) {
      for (let k = 0; k < 2; k++) east.plate(iron, 9.3 + 26.2 * k, 41.64, -0.164, 1.11, 0.109)
      for (let k = 0; k < 4; k++) {
        const [x, z] = avenue(u - 1.65 + k * 1.1, v)
        g.box(0x207489, x, 41.403, z, 0.081, 0.027, d - 0.83, -0.306)
      }
    }
  }
  if (!near) return
  for (const v of [1160.54, 1171.2, 1193.2, 1200.22]) {
    const [x, z] = avenue(-70.163, v)
    g.cyl(stone, x, 41.536, z, 1.408, 0.582, 0, 0, 10)
    g.cyl(wood, x, 42.338, z, 0.095, 1.411, 0, 0, 6)
    g.oval(0x46553b, x, 43.809, z, 1.52, 1.451, 1.44, 0, 0, 0, true)
    g.oval(0x596847, x - 0.245, 44.728, z + 0.201, 1.077, 1.046, 1.09, 0, 0, 0, true)
  }
}
function colonnade(g: Batch, p: Point[], near: boolean) {
  const inset = p.map(([x, z]) => {
    const [X, Z] = austonianLanding
    return [x + 0.147 * (X - x), z + 0.147 * (Z - z)] as Point
  })
  for (let j = 0; j < p.length; j++) {
    const f = side(g, inset, j),
      t = side(g, p, j)
    windows(f, smoke, f.m, f.length, 41.25, 46.48, 0, 3, 8, 65 + j)
    t.plate(cream, t.m, 46.278, 0, t.length, 0.409)
    const back = (p: Point): V => [p[0], 46.073, p[1]]
    const next = (j + 1) % p.length
    g.quad(back(p[j]), back(p[next]), back(inset[next]), back(inset[j]), stone)
    if (j % 2 === 0) g.cyl(cream, ...t.at(0, 43.652, -0.818), 0.628, 4.85, 0, 0, near ? 10 : 5)
  }
}

// A full-height strip of glass can carry multiple storeys via the shared
// window grid. Only the balcony pockets need floor-by-floor geometry.
function residences(g: Batch, p: Point[], upper: boolean, near: boolean) {
  const levels = upper
    ? Array.from({ length: 15 }, (_, i) => 151.76 + (i * (203.14 - 151.76)) / 14)
    : [
        ...Array.from({ length: 20 }, (_, i) => 46.48 + (i * (112 - 46.48)) / 19),
        ...Array.from({ length: 11 }, (_, i) => 117.5 + (i * (151.76 - 117.5)) / 10),
      ]
  const y = levels[0],
    top = levels[levels.length - 1],
    floor = upper ? 39 : 9
  for (let j = 0; j < p.length; j++) {
    const f = side(g, p, j),
      k = j % 12,
      n = Math.max(2, Math.round(f.length / 1.268))
    const pocket = upper ? k === 0 || k === 11 : k === 1 || k === 10 || k === 5 || k === 6
    const d = pocket ? -1.782 : 0
    const color = pocket ? 0x213747 : upper ? 0x45607a : 0x345777
    if (upper) windows(f, color, f.m, f.length, y, top, d, n, floor, j * 6, 14)
    else {
      windows(f, color, f.m, f.length, y, 112, d, n, 9, j * 6, 19)
      windows(f, color, f.m, f.length, 112, 117.5, d, n, 28, j * 6)
      windows(f, color, f.m, f.length, 117.5, top, d, n, 29, j * 6, 10)
    }
    if (pocket)
      for (const t of [0, f.length]) {
        f.g.quad(
          f.at(t, y, d - 0.964),
          f.at(t, y, 0.024),
          f.at(t, top, 0.024),
          f.at(t, top, d - 0.964),
          steel
        )
      }
    if ((upper || k === 0 || k === 11) && !pocket) {
      jamb(f, upper ? cream : silver, 0.099, 0.198, y, top, 0.059)
    }
    if (near && !pocket)
      for (let i = 1; i < n; i++)
        f.plate(
          upper ? silver : steel,
          (i * f.length) / n,
          (y + top) / 2,
          0.061,
          upper ? 0.104 : 0.048,
          top - y
        )
    for (let s = 0; s < levels.length - 1; s++) {
      const base = levels[s]
      if (!near && !pocket && s % 2 === 1) continue
      const h = upper ? 0.507 : pocket ? 0.272 : 0.211
      const c = pocket ? 0xabb7bc : upper ? 0xc6cdd0 : 0x8396a1
      f.plate(c, f.m, base + h / 2, 0.073, f.length, h)
      if (pocket) {
        if (near) {
          horizontal(f, steel, f.m, f.length, base, 0.073, d)
          horizontal(f, silver, f.m, f.length, base + h, d, 0.073)
          f.plate(silver, f.m, base + 1.278, 0.04, f.length, 0.073)
        }
        if (near) f.plate(0x456077, f.m, base + 0.741, 0.023, f.length, 0.934)
      } else if (near) {
        f.plate(0x283f52, f.m, base + h + 0.122, 0.045, f.length, 0.246)
      }
    }
    f.plate(upper ? cream : silver, f.m, top - 0.188, 0.083, f.length, 0.376)
  }
}
function crown(g: Batch, q: Plates, near: boolean, light?: Batch) {
  const p = q[3][0]
  for (let j = 0; j < p.length; j++) {
    const f = side(g, p, j)
    windows(
      f,
      blue,
      f.m,
      f.length,
      203.14,
      217.86,
      0,
      Math.max(2, Math.round(f.length / 1.61)),
      53,
      19 + j * 3,
      3
    )
    for (let k = 0; k < 3; k++) {
      f.plate(silver, f.m, 203.441 + k * 4.898, 0.063, f.length, 0.307)
    }
    if (near) f.plate(silver, 0.041, 210.5, 0.071, 0.087, 14.72)
    f.plate(white, f.m, 217.628, 0.049, f.length, 0.371)
    if (light) f.plate(0xa0caf4, f.m, 217.773, 0.079, f.length, 0.054, light)
  }
  const [r, , top] = q[4]
  for (let j = 0; j < r.length; j++) {
    const f = side(g, r, j)
    panel(f, 0x82949d, f.m, f.length, 217.86, top, 0.008)
    const n = Math.floor(f.length / 1.26)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * f.length) / n
      f.plate(steel, x, 219.46, 0.047, f.length / n - 0.155, 2.76)
      if (near) f.plate(silver, x, 219.458, 0.079, 0.068, 2.861)
    }
    f.plate(white, f.m, top - 0.154, 0.099, f.length, 0.307)
    if (j === 0 || j === 2) {
      // White catenary-like trim at the narrow ends of the rooftop screen.
      for (let m = 0; m < 10; m++) {
        const point = (k: number, h: number) =>
          f.at((k * f.length) / 10, top - 0.223 - 1.763 * Math.sin(k * Math.PI * 0.1) + h, 0.112)
        g.quad(point(m, 0), point(m + 1, 0), point(m + 1, 0.129), point(m, 0.129), white)
      }
    }
  }
}
function tower(g: Batch, q: Plates, ground: Grade, near: boolean, light?: Batch) {
  const p = q[0][0]
  for (const [i, [r, , top]] of q.entries()) g.cap(r, top, i === 0 ? 0xbab7af : 0x888e90)
  for (let i = 0; i < p.length; i++) garage(side(g, p, i), i, near, light)
  for (const i of [0, 1]) loading(side(g, p, i), i === 0, ground, near)
  retail(g, p, ground, near, false, light)
  terrace(g, p, near)
  colonnade(g, q[1][0], near)
  residences(g, q[1][0], false, near)
  residences(g, q[2][0], true, near)
  crown(g, q, near, light)
}

export function secondWestDisplays(b: Building, g: Batch, ground: Grade) {
  if (b.id === austonian) retail(g, b.p, ground, true, true)
}

export function secondWestExterior(
  b: Building,
  g: Batch,
  ground: Grade,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const q = secondWestPlates(b),
    start = g.uv.length
  if (b.id === colorado201) warehouse(g, q, ground, near)
  if (b.id === austonian) tower(g, q, ground, near, lighting)
  probeWindows(g, start, probe)
}
