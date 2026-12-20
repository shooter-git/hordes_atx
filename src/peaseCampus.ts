import type { Building, Point } from './world'
import type { Batch } from './mesh'
import type { Face } from './frontage'
import { lettering } from './rioLetters'
import {
  at,
  face,
  level,
  mechanical,
  shelf,
  iron,
  slate,
  steel,
  cream,
  pearl,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
import { avenue, inAvenue } from './avenuePlan'
import { probeWindows } from './windowGrid'
import {
  peaseCampusPlates,
  school,
  gym,
  columns,
  eastSteps,
  escapes,
  gymSlopes,
  gymHeight,
  gymParts,
} from './peaseCampusPlan'

const stucco = 0xd9bf91,
  shadow = 0x8d765e,
  bone = 0xe7d9b6,
  sash = 0x94584a,
  wood = 0x683f35,
  bronze = 0x5b483b,
  zinc = 0xa19780,
  roof = 0xb2aea5,
  graphite = 0x383534,
  tan = 0xbea778
function box(
  g: Batch,
  c: number,
  u: number,
  v: number,
  y: number,
  w: number,
  d: number,
  h: number,
  angle = 0
) {
  g.box(c, ...at(u, v, y), w, h, d, -0.306, 0, angle)
}
// Lime finish with a darker, weathered foot. The school is rendered as
// vacant. Only exterior fittings pick up power, never classroom windows.
function renderWall(f: Face, base: number, head: number, finish: number) {
  f.g.quad(
    f.at(0, base, 0),
    f.at(f.length, base, 0),
    f.at(f.length, head, 0),
    f.at(0, head, 0),
    finish,
    1,
    1,
    0.79
  )
}
function sill(f: Face, x: number, w: number, y: number, near: boolean) {
  if (near) shelf(f, tan, x, w + 0.19, y - 0.066, 0.085, 0.164, shadow)
  else f.plate(tan, x, y - 0.044, 0.082, w + 0.14, 0.089)
}
function lights(o: Pass, f: Face, x: number, y: number) {
  if (!o.near) return
  f.box(iron, x, y, 0.116, 0.433, 0.184, 0.266, 0.24)
  f.plate(cream, x, y - 0.046, 0.258, 0.364, 0.093)
  if (o.light) f.plate(0xffe3b8, x, y - 0.043, 0.261, 0.352, 0.076, o.light)
}
// The historic classroom openings read as deep reveals with red-brown
// spandrels, separate paired frames and narrow hopper lights below.
function opening(o: Pass, f: Face, x: number, w: number, y: number, h: number, n = 2, closed = false) {
  const mid = y + h / 2
  f.plate(shadow, x, mid, 0.022, w + 0.17, h + 0.194)
  f.plate(wood, x, mid, 0.032, w, h)
  const pitch = w / n
  for (let i = 0; i < n; i++) {
    const a = x + (i + 0.5 - n / 2) * pitch
    const tone = [0x405058, 0x57646a, 0x495e67, 0x354851][(Math.floor(17 * x + 3 * y) + i) % 4]
    f.plate(sash, a, mid, 0.046, pitch - 0.046, h - 0.066)
    if (closed) {
      if (o.near) f.plate(0xb7785e, a, mid, 0.059, pitch - 0.14, h - 0.24)
      continue
    }
    f.plate(tone, a, y + h * 0.454, 0.053, pitch - 0.168, h * 0.835)
    if (!o.near) continue
    f.g.quad(
      f.at(a - pitch * 0.5 + 0.084, y + 0.1, 0.055),
      f.at(a + pitch * 0.5 - 0.084, y + 0.1, 0.055),
      f.at(a + pitch * 0.5 - 0.084, y + h * 0.857, 0.055),
      f.at(a - pitch * 0.5 + 0.084, y + h * 0.857, 0.055),
      tone,
      1,
      1,
      0.62
    )
    for (const pct of [0.25, 0.458, 0.668, 0.868])
      f.plate(wood, a, y + pct * h, 0.068, pitch - 0.129, 0.043)
    f.plate(0xad7967, a, y + h * 0.449, 0.073, pitch - 0.152, 0.011)
    f.plate(0x362f2c, a, y + h * 0.85, 0.068, pitch - 0.155, 0.089)
  }
  if (o.near) {
    for (const k of [-1, 1]) f.box(stucco, x + k * (w / 2 + 0.088), mid, 0.066, 0.138, h + 0.196, 0.165)
    shelf(f, bone, x, w + 0.31, y + h + 0.046, 0.082, 0.144)
  }
  sill(f, x, w, y, o.near)
}
function door(o: Pass, f: Face, x: number, y: number, pair = true, d = 0.05) {
  const w = pair ? 2.094 : 1.108,
    h = 2.397
  f.plate(shadow, x, y + h / 2, d, w + 0.287, h + 0.18)
  f.plate(graphite, x, y + h / 2, d + 0.014, w + 0.154, h + 0.081)
  for (const s of pair ? [-1, 1] : [0]) {
    const t = x + s * w * 0.25
    f.plate(0x70493f, t, y + h / 2, d + 0.028, 1.021, h - 0.048)
    f.plate(0x314044, t, y + 1.669, d + 0.034, 0.366, 0.771)
    if (o.near) {
      f.box(zinc, t + (s || 1) * -0.391, y + 1.035, d + 0.097, 0.044, 0.367, 0.12)
      f.plate(bronze, t, y + 0.136, d + 0.041, 1.014, 0.192)
      f.plate(zinc, t, y + 2.255, d + 0.044, 0.44, 0.046)
    }
  }
}
function seam(f: Face, x: number, y: number, Y: number) {
  const h = Y - y
  f.box(shadow, x, (y + Y) / 2, 0.098, 0.139, h, 0.157)
  f.box(zinc, x, (y + Y) / 2, 0.188, 0.117, h, 0.075)
  for (let a = y + 1; a < Y; a += 3.5) f.box(steel, x, a, 0.212, 0.153, 0.062, 0.063)
  f.box(tan, x, Y - 0.243, 0.142, 0.344, 0.44, 0.227)
}
function escape(o: Pass, s: (typeof escapes)[number]) {
  const { g, near } = o
  const { west, top, east, v, w, y, n, base } = s
  const run = (east - top) / n,
    rise = (y - base) / n
  box(g, shadow, (west + top) / 2, v, y - 0.09, top - west, w, 0.18)
  const { inside, end } = s
  const sign = Math.sign(end - v)
  const inner = v + (sign * w) / 2,
    outer = v - (sign * w) / 2
  box(
    g,
    shadow,
    (west + inside) / 2,
    (end + inner) / 2,
    y - 0.09,
    inside - west,
    Math.abs(end - inner),
    0.18
  )
  const len = Math.hypot(east - top, y - base),
    ang = -Math.atan2(y - base, east - top)
  for (let i = 0; i < n; i++) {
    box(g, zinc, top + (i + 0.5) * run, v, y - i * rise - 0.051, run + 0.018, w - 0.046, 0.101)
  }
  for (const d of [-1, 1]) {
    const line = v + d * (w / 2 - 0.036),
      start = d === sign ? inside : west
    const [x, z] = avenue(west + 0.144, line)
    const b = o.ground(x, z) - 0.22
    box(g, shadow, west + 0.144, line, (b + y) / 2, 0.106, 0.106, y - b)
    box(g, shadow, (top + east) / 2, line, (base + y) / 2 - 0.128, len, 0.064, 0.228, ang)
    for (const a of near ? [0.14, 0.996] : [0.996]) {
      box(g, tan, (top + east) / 2, line, (base + y) / 2 + a, len, 0.045, 0.047, ang)
      if (start < top) box(g, tan, (start + top) / 2, line, y + a, top - start, 0.046, 0.047)
    }
    const pitch = near ? 0.178 : 0.774
    const count = Math.ceil((east - start) / pitch)
    for (let i = 0; i <= count; i++) {
      const u = start + ((east - start) * i) / count,
        h = y - Math.max(0, ((u - top) * rise) / run)
      if (!i || !near || i % 5 === 0) box(g, shadow, u, line, h + 0.448, 0.044, 0.044, 1.126)
      else
        g.quad(
          at(u - 0.012, line, h + 0.09),
          at(u + 0.012, line, h + 0.09),
          at(u + 0.012, line, h + 0.988),
          at(u - 0.012, line, h + 0.988),
          tan
        )
    }
  }
  for (const u of [west, inside]) {
    const a = u === west ? outer : inner
    box(g, tan, u, (a + end) / 2, y + 0.996, 0.044, Math.abs(a - end), 0.047)
    const n = Math.ceil(Math.abs(a - end) / (near ? 0.16 : 0.69))
    for (let i = 0; i < n; i++) {
      const t = a + (i * (end - a)) / n
      if (i % 6 === 0) box(g, tan, u, t, y + 0.47, 0.044, 0.044, 1.029)
      else
        g.quad(
          at(u, t - 0.012, y - 0.036),
          at(u, t + 0.012, y - 0.036),
          at(u, t + 0.012, y + 0.99),
          at(u, t - 0.012, y + 0.99),
          tan
        )
    }
  }
}
function east(o: Pass, f: Face) {
  const { g, near } = o
  const x = f.m - 0.212
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const t = x + s * (5.443 + 2.392 * j)
      opening(o, f, t, 1.868, 28.827, 2.413)
      opening(o, f, t, 1.868, 32.846, 2.712)
      opening(o, f, t, 1.868, 37.373, 2.65)
    }
    f.plate(tan, x + s * 3.616, 38.756, 0.044, 1.33, 2.05)
    f.plate(stucco, x + s * 3.616, 38.756, 0.05, 1.17, 1.873)
  }
  opening(o, f, x, 2.914, 32.902, 2.633)
  opening(o, f, x, 2.914, 37.373, 2.65, 3)
  f.plate(cream, x, 36.301, 0.137, 3.68, 0.514)
  lettering(f, 'SCHOOL', x, 36.302, 0.154, 0.341, iron)
  // Original portal projects into the straight reach of the Rio Grande walk.
  const center = 169.35
  let a = -736.16
  for (const { edge, y } of eastSteps) {
    box(g, 0xb5ac99, (a + edge) / 2, center, y - 0.24, edge - a, 4.31, 0.48)
    if (near) box(g, bone, edge - 0.027, center, y - 0.009, 0.06, 4.292, 0.025)
    a = edge
  }
  for (const s of [-1, 1]) {
    const v = center + s * 2.832
    box(g, stucco, -734.83, v, 29.673, 2.49, 1.37, 3.447)
    box(g, shadow, -734.82, v, 28.32, 2.54, 1.417, 0.399)
    box(g, bronze, -733.55, v, 29.736, 0.118, 0.434, 0.664)
    if (near)
      for (let i = 0; i < 5; i++) box(g, tan, -733.486, v, 29.881 - i * 0.071, 0.026, 0.264, 0.014)
  }
  box(g, stucco, -734.786, center, 31.944, 2.421, 7.012, 1.13)
  box(g, bone, -734.786, center, 32.4, 2.574, 7.214, 0.139)
  box(g, steel, -734.786, center, 32.53, 2.597, 7.245, 0.154)
  f.plate(iron, x, 30.027, 0.06, 3.165, 2.938)
  f.plate(0x4c5d61, x, 30.071, 0.071, 3.02, 2.759)
  door(o, f, x, 28.645, true, 0.086)
  for (const s of [-1, 1]) f.plate(wood, x + s * 1.018, 30.075, 0.094, 0.064, 2.793)
  if (near && o.light) box(o.light, 0xffe8b3, -734.48, center, 31.349, 0.434, 1.027, 0.061)
}

function frontages(o: Pass, P: Plates) {
  const { g, near } = o,
    p = o.b.p
  const tall = P[0][0]
  g.cap(tall, 41.32, roof)
  for (let i = 0; i < tall.length; i++) {
    const f = face(g, tall, i)
    renderWall(f, 25.97, 41.719, stucco)
    const base = i === 5 ? 28.62 : 27.844
    f.plate(tan, f.m, base - 0.43, 0.016, f.length, 1.05)
    shelf(f, bone, f.m, f.length, 36.724, 0.19, 0.127)
    shelf(f, bone, f.m, f.length + 0.02, 40.981, 0.237, 0.204)
    f.box(tan, f.m, 41.537, -0.079, f.length, 0.462, 0.251)
    f.box(cream, f.m, 41.755, -0.025, f.length + 0.128, 0.125, 0.362)
    if (near) {
      shelf(f, shadow, f.m, f.length, 41.429, 0.072, 0.284)
      shelf(f, cream, f.m, f.length, 41.483, 0.107, 0.31)
      shelf(f, tan, f.m, f.length, 36.658, 0.064, 0.12)
      f.plate(0xba9d75, f.m, 40.961, 0.015, f.length, 0.065)
    }
  }
  east(o, face(g, p, 8))
  // South lower wing retains boarded openings and the tall metal stair.
  const sw = face(g, tall, 1)
  for (const x of [1.222, 3.162, 5.102]) {
    opening(o, sw, x, 1.576, 37.469, 2.667)
    opening(o, sw, x, 1.576, 32.563, 2.848)
  }
  const south = face(g, p, 5),
    north = face(g, p, 11)
  function group(f: Face, t: number, width: number, n: number, doorAt = -1) {
    const pitch = width / n
    for (let j = 0; j < n; j++) {
      const x = t + (j + 0.5 - n / 2) * pitch
      opening(o, f, x, pitch - 0.321, 37.421, 2.629)
      if (j === doorAt && f !== north) {
        door(o, f, x, 31.74, false)
        f.plate(0x9c5c44, x, 34.752, 0.037, 1.339, 1.103)
      } else opening(o, f, x, pitch - 0.321, 32.55, 2.761)
      if ((j === doorAt && f === north) || (f === south && t > 25))
        door(o, f, x, level(f, x, o.ground), true)
      else opening(o, f, x, pitch - 0.321, 28.584, 2.056)
    }
  }
  group(south, 5.047, 3.06, 1)
  group(south, 10.303, 6.316, 3, 2)
  group(south, 18.797, 6.115, 3, 0)
  group(south, 26.302, 2.962, 1)
  group(north, 1.942, 3.198, 1)
  group(north, 8.047, 6.267, 3, 1)
  group(north, 16.383, 6.289, 3)
  group(north, 23.306, 2.931, 1)
  const northwest = face(g, p, 13)
  for (const t of [1.893, 6.271]) {
    const w = t < 3 ? 2.694 : 2.146
    opening(o, northwest, t, w, 37.419, 2.588, 3)
    opening(o, northwest, t, w, 32.569, 2.684, 2)
  }
  door(o, northwest, 5.58, level(northwest, 5.58, o.ground))
  opening(o, northwest, 8.38, 1.015, 32.56, 2.566, 1)
  const west = face(g, p, 0)
  for (const x of [5.3, 10.32, 15.74]) {
    opening(o, west, x, 3.59, 32.227, 2.955, 3)
    opening(o, west, x, 3.59, 28.512, 1.862, 3, x > 14)
  }
  opening(o, west, 10.45, 6.024, 37.398, 2.593, 4)
  for (const x of [3.536, 6.045, 15.22, 17.61]) {
    west.plate(tan, x, 38.754, 0.018, 1.847, 2.104)
    west.plate(stucco, x, 38.754, 0.027, 1.621, 1.91)
  }
  for (const i of [6, 10]) {
    const f = face(g, p, i)
    opening(o, f, f.m, 1.23, 37.377, 2.65, 1)
    door(o, f, f.m, 31.74, false)
    door(o, f, f.m, level(f, f.m, o.ground), false)
  }
  for (const i of [7, 9]) {
    const f = face(g, p, i)
    f.plate(tan, f.m, 34.394, 0.017, 4.684, 4.029)
    f.plate(stucco, f.m, 34.394, 0.031, 4.416, 3.8)
    for (const x of [0.82, f.length - 0.82]) {
      f.plate(tan, x, 38.694, 0.027, 0.512, 2.322)
      f.plate(stucco, x, 38.694, 0.041, 0.396, 2.193)
    }
  }
  if (near) {
    for (const [f, coords] of [
      [south, [6.81, 13.845, 14.373, 14.901, 28.731]],
      [north, [3.791, 4.211, 4.633, 19.983]],
      [west, [1.087, 20.665]],
    ] as [Face, number[]][]) {
      for (const t of coords) seam(f, t, 27.57, 41.592)
      lights(o, f, f.length * 0.401, 36.238)
      lights(o, f, f.length * 0.666, 36.238)
    }
  }
}

function canopy(o: Pass, [p, y, h]: Plates[number]) {
  o.g.cap(p, h, 0xbab7a7)
  o.g.cap(p, y!, 0x807968)
  for (let j = 0; j < p.length; j++) {
    const f = face(o.g, p, j)
    f.plate(0x998d75, f.m, (h + y!) / 2, 0, f.length, h - y!)
    f.plate(cream, f.m, h - 0.048, 0.013, f.length, 0.096)
  }
}

function campus(o: Pass, P: Plates) {
  frontages(o, P)
  const { g, near } = o
  const [store, , height] = P[1]
  g.cap(store, height, pearl)
  for (let j = 0; j < 4; j++) {
    const f = face(g, store, j)
    renderWall(f, 26.16, height, 0xb7b6af)
    shelf(f, steel, f.m, f.length, height - 0.11, 0.124, 0.052)
    if (j === 0) continue
    if (j === 1) door(o, f, 2.813, level(f, 2.813, o.ground), false)
    if (near) {
      for (let i = 0; i < f.length; i += 1.14) f.plate(steel, i, 29.085, 0.027, 0.023, 3.194)
      lights(o, f, f.length * 0.74, 30.203)
    }
  }
  for (const plate of P.slice(2, 4)) {
    mechanical(o, plate, 0x8a908e)
    const [r, , h] = plate
    for (let i = 0; i < r.length; i++) {
      const f = face(g, r, i)
      if (f.length < 2.7) continue
      const n = Math.floor(f.length / 1.099)
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) * f.length) / n
        f.plate(0x4d5451, x, h - 1.354, 0.073, f.length / n - 0.134, 1.826)
        if (near)
          for (let q = 0; q < 10; q++)
            f.plate(0x999994, x, h - 0.54 - q * 0.179, 0.091, f.length / n - 0.145, 0.053)
      }
    }
  }
  for (const t of P.slice(4, 6)) canopy(o, t)
  for (const [u, v] of columns) {
    const y = o.ground(...avenue(u, v)) - 0.19
    box(g, 0xa29983, u, v, (30.34 + y) / 2, 0.103, 0.103, 30.34 - y)
    box(g, slate, u, v, y + 0.311, 0.159, 0.159, 0.645)
  }
  for (const s of escapes) escape(o, s)
  if (near) {
    box(g, steel, -776.48, 183.192, 31.02, 1.271, 0.931, 0.647)
    for (const [u, v] of [
      [-742.87, 168.94],
      [-747, 168.46],
      [-755.3, 162.4],
      [-771.16, 171.01],
      [-764, 176.7],
    ]) {
      g.cyl(steel, ...at(u, v, 41.623), 0.215, 0.682, 0, 0, 12)
      g.cyl(0xa19c8f, ...at(u, v, 41.977), 0.291, 0.126, 0, 0, 12)
    }
    box(g, steel, -769.29, 171.87, 41.428, 0.944, 0.924, 0.227)
    box(g, tan, -769.29, 171.87, 41.552, 0.829, 0.808, 0.066)
  }
}
function gymnasium(o: Pass, P: Plates) {
  const { g, b, near } = o
  const grey = 0xb8b9b7,
    fascia = 0x756f68
  const { tall, low } = gymParts(b)
  // Standing seams on the broad double pitch. Each skirt meets the
  // actual City ring at the height of the corresponding sheet.
  function y(t: Point, high: boolean) {
    return gymHeight(...inAvenue(...t), high)
  }
  const panels = gymSlopes(b)
  for (const { p, high } of panels) {
    const k = g.pos.length
    g.cap(p, 0, high ? grey : 0xa6a9a6)
    for (const [i, pt] of p.entries()) g.pos[k + 3 * i + 1] = y(pt, high)
  }
  const add = (p: Point[], i: number, high: boolean) => {
    const f = face(g, p, i),
      A = p[i],
      B = p[(i + 1) % p.length]
    // Station the eave at every vertex of the actual roof cut. The
    // diagonal link crosses the low hip away from the wall midpoint.
    const stations = new Map<number, number>([
      [0, y(A, high)],
      [f.length, y(B, high)],
    ])
    const dx = (B[0] - A[0]) / f.length,
      dz = (B[1] - A[1]) / f.length
    for (const panel of panels)
      if (panel.high === high)
        for (const t of panel.p) {
          const x = t[0] - A[0],
            z = t[1] - A[1],
            s = x * dx + z * dz
          if (s > 1e-5 && s < f.length - 1e-5 && Math.abs(x * dz - z * dx) < 1e-5)
            stations.set(s, y(t, high))
        }
    const cuts = [...stations].sort((a, b) => a[0] - b[0])
    const fill = high ? 0xccbca7 : 0xb7a792
    for (let j = 1; j < cuts.length; j++) {
      const [x, a] = cuts[j - 1],
        [X, z] = cuts[j]
      g.quad(f.at(x, 24, 0), f.at(X, 24, 0), f.at(X, z, 0), f.at(x, a, 0), fill, 1, 1, 0.68)
      g.quad(
        f.at(x, a - 0.26, 0.046),
        f.at(X, z - 0.26, 0.046),
        f.at(X, z, 0.046),
        f.at(x, a, 0.046),
        fascia
      )
      g.quad(
        f.at(x, a - 0.054, 0.062),
        f.at(X, z - 0.054, 0.062),
        f.at(X, z + 0.021, 0.062),
        f.at(x, a + 0.021, 0.062),
        cream
      )
    }
    if (high) {
      for (let j = 0; j < Math.ceil(f.length / 1.18); j++) {
        const t = ((j + 0.5) * f.length) / Math.ceil(f.length / 1.18)
        if (near) f.plate(0xad9c8d, t, 30.402, 0.019, 0.021, 7.409)
      }
      f.plate(0xa39178, f.m, 26.007, 0.032, f.length, 0.63)
      if (i === 4) {
        const x = 4.127
        door(o, f, x, level(f, x, o.ground))
        shelf(f, pearl, x, 2.633, 28.776, 0.237, 0.737)
        lights(o, f, x, 28.446)
      }
      if (i === 0 || i === 4) {
        for (let j = 0; j < 4; j++) {
          const x = ((j + 0.5) * f.length) / 4
          f.plate(fascia, x, 32.97, 0.04, 1.997, 0.586)
          for (let k = 0; k < (near ? 6 : 2); k++)
            f.plate(zinc, x, 33.173 - k * (near ? 0.083 : 0.386), 0.068, 1.92, 0.046)
        }
      }
    } else {
      if (i === 3 || i === 4 || i === 5) {
        const x = i === 3 ? 2.135 : f.m
        door(o, f, x, level(f, x, o.ground), i !== 5)
        lights(o, f, x, 28.88)
      }
      if (i === 3) for (const x of [6.28, 9.47, 12.453]) opening(o, f, x, 1.637, 27.282, 1.451)
      if (i === 6) for (const x of [2.319, 7.539]) opening(o, f, x, 1.939, 27.38, 1.416)
      if (i === 2 || i === 7) opening(o, f, f.m, 1.633, 27.38, 1.416)
    }
  }
  // Tall shell and apron share two edges. Only the part above the lean-to
  // is exposed along the gym's east and south walls.
  for (let j = 0; j < tall.length; j++) add(tall, j, true)
  for (let j = 1; j < low.length - 2; j++) add(low, j, false)
  canopy(o, P[P.length - 1])
  if (near) {
    for (let i = 1; i < 39; i++) {
      const v = 124.963 + i * 0.415
      for (const d of [-1, 1]) {
        const end = -793.91 + d * 9.713
        g.quad(
          at(-793.91, v, 35.119),
          at(end, v, 34.522),
          at(end, v + 0.035, 34.522),
          at(-793.91, v + 0.035, 35.119),
          0x787c7a
        )
      }
    }
    box(g, pearl, -793.91, 133.09, 35.14, 0.324, 16.64, 0.122)
    for (const [u, v] of [
      [-803.69, 125.16],
      [-803.73, 140.84],
      [-783.91, 124.75],
    ]) {
      box(g, steel, u, v, 30.26, 0.165, 0.155, 8.533)
    }
  }
}
function store(o: Pass, P: Plates) {
  const { g, near, b } = o
  const [p, , H] = P[0]
  const small = b.id === '506126'
  const heights = small
    ? [H + 0.117, H - 0.221, H - 0.076, H + 0.143]
    : [H - 0.931, H + 0.148, H + 0.225, H - 0.813]
  const k = g.pos.length
  g.cap(p, H, 0xbebeba)
  for (let i = 0; i < 4; i++) g.pos[k + i * 3 + 1] = heights[i]
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    const h = heights[j],
      Y = heights[(j + 1) % 4]
    g.quad(
      f.at(0, 24.22, 0),
      f.at(f.length, 24.22, 0),
      f.at(f.length, Y, 0),
      f.at(0, h, 0),
      small ? 0xad9a81 : 0xa9a99b,
      1,
      1,
      0.69
    )
    g.quad(
      f.at(0, h - 0.138, 0.04),
      f.at(f.length, Y - 0.138, 0.04),
      f.at(f.length, Y, 0.04),
      f.at(0, h, 0.04),
      steel
    )
    const L = level(f, f.m, o.ground)
    if (near)
      for (let x = 0.17; x < f.length; x += 0.243) {
        const top = h + ((Y - h) * x) / f.length - 0.174
        f.plate(tan, x, (top + 25) / 2, 0.014, 0.022, top - 25)
      }
    if (j === (small ? 3 : 1)) {
      f.plate(iron, f.m, L + 1.054, 0.041, 1.821, 2.226)
      for (const s of [-1, 1]) {
        f.plate(slate, f.m + s * 0.427, L + 1.052, 0.056, 0.831, 2.133)
        if (near) f.box(pearl, f.m + s * 0.094, L + 1.03, 0.109, 0.035, 0.186, 0.106)
      }
    } else if (j === (small ? 1 : 2)) {
      f.plate(iron, f.m, H - 0.737, 0.031, 0.787, 0.424)
      if (near) for (let k = 0; k < 5; k++) f.plate(zinc, f.m, H - 0.587 - k * 0.073, 0.056, 0.723, 0.038)
    }
  }
}
export function peaseCampus(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const P = peaseCampusPlates(b)
  if (!P.length) return
  const o: Pass = { b, g, ground, near, light },
    start = g.uv.length
  if (b.id === school) campus(o, P)
  else if (b.id === gym) gymnasium(o, P)
  else store(o, P)
  probeWindows(g, start, probe)
}
