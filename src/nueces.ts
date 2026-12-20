import { innerFacade, posadaCourt } from './posada'
import { avenue, inAvenue } from './avenuePlan'
import { crowStep, crowEave, porchTop, crowPosts, shedHeight, crowHips, crowRing } from './crowPlan'
import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { probeWindows } from './windowGrid'

import {
  at,
  face,
  level,
  stone,
  shop,
  sillLevel,
  windows,
  pier,
  shelf,
  arch,
  mechanical,
  iron,
  slate,
  glass,
  cream,
  steel,
  tan,
  silver,
  pearl,
  sand,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
import {
  brown,
  stratford,
  posada,
  merchant,
  patio,
  emma,
  cottage,
  nueces,
  eighth,
  longOffice,
  school,
  duplex,
  paired,
  square,
  corner,
  crow,
  queen,
  annex,
  awning,
  entrySteps,
  nuecesPlates,
  roofs,
  thresholds,
} from './nuecesPlan'

const timber = 0x79452d,
  ivory = 0xf2e9d8,
  earth = 0xa17958,
  pine = 0x3f5148,
  tile = 0x8d4631

function hip(
  g: Batch,
  u: number,
  v: number,
  U: number,
  V: number,
  y: number,
  h: number,
  r: number,
  c: number
) {
  const w = U - u,
    d = V - v,
    mid = (u + U) * 0.5,
    M = (v + V) * 0.5
  const A = at(u, v, y),
    B = at(u, V, y),
    C = at(U, V, y),
    D = at(U, v, y)
  const L = w > d ? at(u + r, M, h) : at(mid, v + r, h),
    R = w > d ? at(U - r, M, h) : at(mid, V - r, h)
  const tri = (a: V, b: V, c: V, tint: number) => {
    const first = g.pos.length / 3
    for (const p of [a, b, c]) g.vertex(...p, tint)
    g.idx.push(first, first + 1, first + 2)
  }
  if (w > d) {
    tri(A, B, L, c)
    g.quad(B, C, R, L, c)
    tri(C, D, R, c)
    g.quad(D, A, L, R, c)
  } else {
    g.quad(A, B, R, L, c)
    tri(B, C, R, c)
    g.quad(C, D, L, R, c)
    tri(D, A, L, c)
  }
}
function rail(f: Face, x: number, w: number, y: number, d: number, c: number, near: boolean) {
  for (const z of [0.1, 0.93]) f.plate(c, x, y + z, d, w, 0.074)
  const n = Math.ceil(w / (near ? 0.146 : 0.43))
  for (let i = 0; i <= n; i++) f.plate(c, x + w * (i / n - 0.5), y + 0.48, d, 0.039, 0.94)
}
function sash(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  trim: number,
  near: boolean,
  seed: number,
  shutter = false
) {
  f.plate(trim, x, y + h * 0.5, 0.039, w + 0.22, h + 0.23)
  windows(f, glass, x, w, y, y + h, 0.058, 1, 1, seed)
  if (shutter)
    for (const s of [-1, 1])
      f.plate(iron, x + s * (w * 0.694 + 0.142), y + h * 0.5, 0.074, w * 0.367, h + 0.092)
  if (!near) return
  f.plate(trim, x, y + h * 0.5, 0.077, w, 0.055)
  f.plate(trim, x, y + h * 0.5, 0.077, 0.031, h)
  for (const a of [0.24, 0.76]) f.plate(trim, x, y + h * a, 0.082, w, 0.024)
  shelf(f, trim, x, w + 0.32, y - 0.142, 0.113, 0.168, earth)
}
function entry(f: Face, x: number, y: number, near: boolean, c = timber) {
  f.plate(ivory, x, y + 1.26, 0.061, 1.66, 2.52)
  f.plate(c, x, y + 1.06, 0.081, 1.018, 2.13)
  f.plate(glass, x, y + 2.29, 0.089, 1.42, 0.25)
  if (!near) return
  for (const s of [-1, 1]) {
    f.plate(glass, x + s * 0.649, y + 1.28, 0.087, 0.176, 1.58)
    for (const a of [0.55, 1.58]) f.plate(0x48271c, x + s * 0.211, y + a, 0.09, 0.336, 0.828)
  }
  f.box(0xe2b570, x + 0.39, y + 1, 0.13, 0.058, 0.232, 0.087)
}
function steps(f: Face, x: number, y: number, w: number, d: number, toe: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = y + ((toe - y) * i) / n
    f.box(0xb8ad9d, x, (a + toe) / 2 - 0.15, (d * (i + 0.5)) / n, w, a - toe + 0.3, d / n + 0.002)
    f.box(0xd2ccc1, x, a, (d * (i + 0.5)) / n, w + 0.08, 0.046, d / n + 0.017)
  }
}

function frontSteps(f: Face, x: number, index: number, n: number) {
  const [, , , , , top, toe, run, half] = entrySteps[index]
  steps(f, x, top - ((top - toe) * 0.5) / n, half * 2, run, toe, n)
}

function posadaFront(o: Pass, f: Face, j: number, h: number) {
  const { near, light } = o
  const front = j === 0,
    long = front || j === 19 || j === 1,
    m = f.m,
    w = f.length
  const central = front ? m : 0,
    main = front ? 6.1 : 0
  const y = entrySteps[0][5] - 0.49
  f.plate(0xbcb09b, m, h - 0.148, 0.095, w, 0.27)
  shelf(f, tile, m, w, h - 0.026, 0.16, 0.32, timber)
  if (near && long) {
    // Alternating light clay barrel ends below the eave.
    const n = Math.ceil(w / 0.236)
    for (let i = 0; i < n; i++)
      f.plate(i % 4 ? 0xb76a47 : 0x9b502e, ((i + 0.5) * w) / n, h + 0.17, 0.296, (w / n) * 0.71, 0.112)
  }
  if (front) {
    const H = 28.22
    f.plate(0xebd8b3, central, (H + 19.86) * 0.5, 0.124, main, H - 19.86)
    shelf(f, tile, central, main + 0.49, H - 0.2, 0.26, 0.683, timber)
    for (const a of [-1, 1]) {
      pier(f, 0xbfa981, central + a * 2.73, 0.43, y - 0.3, h + 0.32, 0.29)
      if (light && near) f.box(0x3a3225, central + a * 2.28, y + 2.09, 0.406, 0.211, 0.45, 0.21)
      if (light && near) f.plate(0xffc179, central + a * 2.28, y + 2.09, 0.518, 0.135, 0.31, light)
    }
    arch(f, m, 19.88, 1.87, 1.25, 0.155, 0.18, tan)
    for (let a = -1; a <= 1; a++) {
      windows(f, glass, m + a * 1.47, 1.31, 25.61, 27.59, 0.199, 2, 1, a + 53)
      windows(f, glass, m + a * 1.47, 1.31, 22.41, 24.63, 0.199, 2, 1, a + 56)
    }
    for (const top of [22.26, 25.48]) {
      shelf(f, iron, m, 4.73, top, 0.14, 0.77)
      rail(f, m, 4.63, top + 0.13, 0.78, iron, near)
    }
    frontSteps(f, m, 0, 4)
  }
  if (w < 2.2) return
  const n = front ? 13 : Math.max(1, Math.round(w / (long ? 4.9 : 3.7)))
  for (let i = 0; i < n; i++) {
    if (front && i === 6) continue
    const x = ((i + 0.5) * w) / n,
      width = Math.min((w / n) * 0.64, 2.16),
      floor = level(f, x, o.ground)
    const r = Math.min(floor + 0.17, 17.12)
    for (let k = 0; k < 3; k++) {
      const y0 = r + ((h - r) * k) / 3
      const top = r + ((h - r) * (k + 1)) / 3 - 0.55
      const a = k === 0 && long
      windows(f, glass, x, width, y0 + 0.42, top - (a ? 0.61 : 0), 0.091, 2, 1, 231 + i + k * n)
      if (a) arch(f, x, top - 0.61, width / 2, 0.613, 0.1, 0.107, sand)
      if (near) {
        f.plate(iron, x, (top + y0 + 0.42) / 2, 0.112, 0.044, top - y0 - 0.42)
        shelf(f, timber, x, width + 0.21, y0 + 0.29, 0.107, 0.18)
      }
      if (k === 1 && long && !front) {
        shelf(f, steel, x, width + 0.53, y0 + 0.26, 0.12, 0.393)
        rail(f, x, width + 0.4, y0 + 0.36, 0.403, iron, near)
      }
    }
    if (near && long)
      for (const a of [-1, 1])
        f.plate(timber, x + a * (width * 0.5 - 0.07), h - 0.19, 0.328, 0.126, 0.387)
  }
  if (long && near) {
    for (const s of [-1, 1]) {
      const k = (w - main) * 0.5,
        t = m + (s * (main + k)) / 2
      shelf(f, iron, t, k, 19.56, 0.117, 1.13, 0x4d453b)
      for (let i = 0; i < Math.ceil(k / 4); i++) {
        const x = t + k * ((i + 0.5) / Math.ceil(k / 4) - 0.5)
        pier(f, iron, x, 0.062, level(f, x, o.ground) - 0.34, 19.57, 1.046)
      }
    }
  }
}
function stratfordFront(o: Pass, f: Face, j: number, h: number) {
  const { near } = o,
    w = f.length
  const primary = j === 11 || j === 12
  shelf(f, 0x756857, f.m, w, h - 0.58, 0.56, 0.31, timber)
  if (near) {
    shelf(f, tan, f.m, w + 0.04, h - 0.31, 0.16, 0.424)
    for (let i = 0.36; i < w; i += 0.626) f.plate(0x645440, i, h - 0.64, 0.32, 0.131, 0.28)
  }
  const n = Math.max(1, Math.round(w / (primary ? 3.46 : 3.06)))
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n
    if (w < 2) continue
    for (let k = 0; k < 3; k++) {
      const y = 16.17 + k * 3.48
      if (primary && k === 0 && i === Math.floor(n / 2)) {
        entry(f, x, y - 0.14, near)
        frontSteps(f, x, j - 10, 5)
        shelf(f, iron, x, 2.48, y + 2.52, 0.112, 0.74)
        continue
      }
      const pair = w / n > 3.0
      for (const off of pair ? [-0.555, 0.555] : [0])
        sash(f, x + off, y + 0.5, 0.876, 1.95, 0xcbb48c, near, 95 + j * 6 + i + k * 36)
    }
    if (primary && i % 2 === 0) f.box(0x987451, x, h + 0.47, 0, 1.37, 1.01, 0.94)
    if (primary && near) f.plate(iron, x, 14.98, 0.046, 1.68, 0.671)
  }
}

function shops(o: Pass, f: Face, j: number, h: number) {
  const w = f.length
  if (j === 4 || j === 5 || j === 0) {
    const n = Math.ceil(w / 5.18)
    shop({ ...o, raisedSills: true }, f, f.m, w, h, n, 60 + j)
    if (o.displayOnly) return
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * w) / n
      shelf(f, j === 5 ? 0x4b504a : pine, t, w / n - 0.13, h - 0.64, 0.24, 0.96, 0x38332e)
      if (o.near)
        for (let k = -1; k <= 1; k++)
          f.plate(cream, t + (w / n) * k * 0.298, h - 0.535, 0.971, 0.084, 0.186)
    }
  } else if (!o.displayOnly && w > 5)
    for (let k = 3; k < w; k += 9) sash(f, k, h - 2.2, 1.45, 1.01, steel, o.near, j + k)
  if (!o.displayOnly) shelf(f, 0x938578, f.m, w, h - 0.04, 0.296, 0.152)
}

// 805 Rio Grande. The photograph shows a recessed entrance, a paired
// upper bay and a porch returning on the north. Keep the low roof out
// of the two-storey siding, including where it steps down at the back.
function crowHouse(o: Pass, plates: Plates) {
  const { g, near } = o,
    siding = 0x929ea7,
    shingle = 0x565652
  const [[body], [shed], [porch], [bay]] = plates
  const [u, v, , , depth, base, toe, run] = crowStep
  const front = face(g, body, 1)
  const entrance = v - inAvenue(...body[1])[1]
  function clad(f: Face, low: number, high: number) {
    const w = f.length
    stone(f, siding, low, high)
    if (near)
      for (let h = high - 0.24; h > Math.max(20.24, low); h -= 0.155)
        f.plate(0x74818a, f.m, h, 0.009, w, 0.012)
    shelf(f, ivory, f.m, w, high - 0.19, 0.188, 0.116)
    for (const t of [0.064, w - 0.064])
      pier(f, ivory, t, 0.109, Math.max(base - 0.24, low), high, 0.084)
  }
  g.cap(body, crowEave, slate)
  for (let i = 0; i < body.length; i++) {
    const f = face(g, body, i)
    if (f.length < 0.32) {
      stone(f, siding, 17, crowEave)
      continue
    }
    clad(f, 17, crowEave)
    if (i === 1) continue
    const n = i === 0 ? 3 : Math.floor(f.length / 2.35)
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) * f.length) / n
      if (i < 10) sash(f, t, 20.89, 0.874, 1.73, ivory, near, 71 + i * 7 + j)
      sash(f, t, 23.99, 0.874, 1.82, ivory, near, 37 + i * 7 + j)
    }
  }
  // Bay over the central pair of porch columns.
  g.cap(bay, crowEave, slate)
  for (const j of [0, 1, 3]) clad(face(g, bay, j), porchTop, crowEave)
  const pair = face(g, bay, 0)
  for (const s of [-1, 1]) sash(pair, pair.m + 0.503 * s, 24.02, 0.786, 1.82, ivory, near, 51 + s)
  for (const t of [1.22, 3.52]) {
    sash(front, t, 20.9, 0.9, 1.75, ivory, near, Math.round(t * 6))
    sash(front, t, 24, 0.87, 1.81, ivory, near, 31 + Math.round(t * 3))
  }
  entry(front, entrance, base, near, 0x545a5c)
  if (near && o.light) {
    front.box(iron, entrance - 0.987, base + 1.94, 0.145, 0.129, 0.288, 0.106)
    front.plate(0xfed588, entrance - 0.987, base + 1.94, 0.205, 0.108, 0.19, o.light)
  }
  const canopy = face(g, porch, 1)
  g.cap(porch, porchTop, slate)
  const north = inAvenue(...porch[1])[1]
  front.box(0x6b5948, front.m, base - 0.43, depth / 2, front.length, 0.86, depth)
  front.box(0xb4aea1, front.m, base - 0.065, depth / 2, front.length, 0.13, depth)
  front.box(0xbac7c1, front.m, porchTop - 0.1, depth / 2, front.length, 0.18, depth)
  for (let j = 0; j < 3; j++) {
    const f = face(g, porch, j)
    shelf(f, ivory, f.m, f.length, porchTop - 0.235, 0.211, 0.104)
    shelf(f, cream, f.m, f.length, base - 0.19, 0.139, 0.055)
    if (j !== 1) rail(f, f.m, f.length - 0.15, base, -0.159, ivory, near)
  }
  for (const z of crowPosts) {
    const t = z - north,
      h = porchTop - base - 0.21
    canopy.box(ivory, t, base + h * 0.5, -0.16, 0.203, h, 0.203)
    for (const y of [base + 0.1, base + h - 0.089])
      canopy.box(cream, t, y, -0.16, 0.282, 0.18, 0.282)
  }
  rail(
    canopy,
    (crowPosts[0] + crowPosts[2]) / 2 - north,
    crowPosts[2] - crowPosts[0],
    base,
    -0.156,
    ivory,
    near
  )
  const stair = wall(g, avenue(u - depth, v), avenue(u - depth, v + 1), 0)
  steps(stair, 0, base - (base - toe) / 10, 1.84, run, toe, 5)
  for (const s of [-1, 1]) {
    stair.box(ivory, s * 0.974, toe + 0.406, run - 0.03, 0.095, 0.84, 0.095)
    stair.box(
      ivory,
      s * 0.974,
      (base + toe) / 2 + 0.794,
      run / 2,
      0.105,
      0.085,
      Math.hypot(run, base - toe),
      Math.atan((base - toe) / run)
    )
  }
  // Monopitch lean-to. Lift a triangulated cap onto the same plane as
  // the walls to retain the re-entrant corner on the City polygon.
  const low = (p: Point) => shedHeight(inAvenue(...p)[1])
  const start = g.pos.length
  g.cap(shed, 0, 0x696864)
  for (let i = 0; i < shed.length; i++) {
    g.pos[start + 3 * i + 1] = low(shed[i])
    if (i > 1 && i < shed.length - 1) continue
    const f = face(g, shed, i),
      A = low(shed[i]),
      B = low(shed[(i + 1) % shed.length])
    g.quad(f.at(0, 17, 0), f.at(f.length, 17, 0), f.at(f.length, B, 0), f.at(0, A, 0), siding)
    g.quad(
      f.at(0, A - 0.135, 0.049),
      f.at(f.length, B - 0.135, 0.049),
      f.at(f.length, B, 0.049),
      f.at(0, A, 0.049),
      ivory
    )
    if (near)
      for (let h = Math.min(A, B) - 0.21; h > 20.24; h -= 0.155)
        f.plate(0x74818a, f.m, h, 0.009, f.length, 0.012)
    if (f.length > 3.2) sash(f, f.m, 20.83, 0.764, 1.29, ivory, near, 104 + i)
  }
  for (const { edge, cap, top } of crowHips) {
    const base = crowRing(edge),
      crown = crowRing(cap)
    g.cap(base, crowEave - 0.055, cream)
    for (let i = 0; i < 4; i++) {
      const e = face(g, base, i),
        f = face(g, crown, i)
      g.quad(
        e.at(0, crowEave, 0),
        e.at(e.length, crowEave, 0),
        f.at(f.length, top, 0),
        f.at(0, top, 0),
        shingle
      )
      e.plate(ivory, e.m, crowEave - 0.048, 0, e.length, 0.096)
      if (near) {
        e.plate(0x746b5d, e.m, crowEave - 0.021, 0.011, e.length, 0.037)
        // Narrow shadow courses follow the shrinking hip faces.
        const course = (rise: number, end: number): V => {
          const a = e.at(end * e.length, 0, 0),
            b = f.at(end * f.length, 0, 0)
          return [
            a[0] + (b[0] - a[0]) * rise,
            crowEave + (top - crowEave) * rise + 0.009,
            a[2] + (b[2] - a[2]) * rise,
          ]
        }
        const n = Math.round((top - crowEave) / 0.127)
        for (let j = 1; j < n; j++) {
          const t = j / n
          g.quad(course(t, 0), course(t, 1), course(t + 0.005, 1), course(t + 0.005, 0), 0x41403f)
        }
      }
    }
    g.cap(crown, top, slate)
  }
}

type House = {
  paint: number
  rows: number
  front: number
  trim?: number
  shutters?: boolean
  brick?: boolean
}
const houses: Record<string, House> = {
  [emma]: { paint: 0xb88a63, front: 7, rows: 2, brick: true },
  [cottage]: { paint: 0x787970, front: 0, rows: 1 },
  [nueces]: { paint: 0xe4dfce, front: 1, rows: 1, shutters: true },
  [brown]: { paint: 0xe1cc99, front: 3, rows: 1, shutters: true, brick: true },
  [duplex]: { paint: 0x764833, front: 4, rows: 2, brick: true },
  [paired]: { paint: 0xa1a49b, front: 7, rows: 1 },
  [square]: { paint: 0xc4bc9f, front: 5, rows: 2 },
  [corner]: { paint: 0x929c9c, front: 0, rows: 2 },
  [queen]: { paint: 0xe0d6bd, front: 2, rows: 2 },
  [annex]: { paint: 0xcec8b4, front: 4, rows: 2 },
}
function house(o: Pass, plan: House, h: number) {
  const { b, g, near } = o,
    id = b.id
  const trim = plan.trim ?? ivory
  const stoop = id === brown || id === cottage || id === emma || id === queen
  const y = h - (plan.rows === 2 ? 6 : 3.16)
  const draw = (f: Face, front: boolean, j: number) => {
    const w = f.length
    if (w < 0.33) return
    if (!front || !stoop) stone(f, plan.paint, 13, h, plan.brick)
    if (near && !plan.brick && id !== nueces)
      for (let t = h - 0.21; t > y - 0.17; t -= 0.178) f.plate(0x827e70, f.m, t, 0.008, w, 0.014)
    shelf(f, trim, f.m, w, h - 0.21, 0.236, 0.276)
    for (const x of [0.084, w - 0.084]) pier(f, trim, x, 0.137, y - 0.3, h, 0.105)
    if (!front) {
      const n = Math.floor(w / (id === duplex ? 2.62 : 2.97))
      for (let k = 0; k < plan.rows; k++)
        for (let i = 0; i < n; i++)
          sash(
            f,
            (w * (i + 0.5)) / n,
            y + k * 3 + 0.55,
            id === emma ? 0.89 : 1.096,
            1.7,
            trim,
            near,
            14 + j * 31 + i + k * 7
          )
      return
    }
    const [, , , , depth, base, start, run] = thresholds[id]
    const n = id === brown ? 5 : id === paired ? 5 : 3
    const centered = !(id === square || id === duplex || id === corner)
    const door = centered ? Math.floor(n / 2) : id === duplex ? 0 : 2
    const offset = ((door + 0.5) * w) / n
    for (let k = 0; k < plan.rows; k++)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * w) / n
        if (i === door && (k === 0 || id === emma))
          entry(f, x, base + 3 * k, near, id === brown ? 0x8e3524 : timber)
        else {
          const pair = id === duplex || id === paired || id === queen || id === emma
          for (const dx of pair ? [-0.468, 0.468] : [0])
            sash(
              f,
              x + dx,
              base + 3 * k + 0.39,
              pair ? 0.71 : 1.09,
              id === brown ? 1.94 : 1.71,
              trim,
              near,
              84 + i + k * 7,
              plan.shutters
            )
        }
      }
    const projection =
      id === brown ? 1.96 : id === emma ? 1.87 : id === cottage ? 1.25 : id === queen ? 1.64 : 0.62
    if (stoop) {
      const full = id !== queen && id !== cottage
      const span = full ? w : Math.min(4.2, w - 0.22)
      const t = full ? f.m : offset
      const top = id === emma ? h - 0.23 : base + 2.81
      shelf(f, trim, t, span + 0.12, top, 0.24, projection, 0x9aafae)
      shelf(f, id === brown ? 0x865c42 : sand, t, span, base - 0.31, 0.28, projection)
      const cols = id === brown ? 6 : full ? 4 : 2
      for (let j = 0; j < cols; j++) {
        const x = t + (j / (cols - 1) - 0.5) * (span - 0.36)
        const d = projection - 0.15
        if (id === brown)
          g.cyl(ivory, ...f.at(x, (top + base) / 2, d), 0.128, top - base, 0, 0, near ? 12 : 6)
        else f.box(ivory, x, (base + top) / 2, d, 0.17, top - base, 0.17)
        for (const Y of [base + 0.135, top - 0.136]) f.box(cream, x, Y, d, 0.307, 0.274, 0.307)
      }
      if (id === emma) {
        shelf(f, trim, f.m, w, base + 2.84, 0.15, projection)
        rail(f, f.m, w, base + 3, projection - 0.04, trim, near)
      } else if (id !== brown && full)
        for (const s of [-1, 1])
          rail(f, f.m + s * w * 0.354, w * 0.28, base, projection - 0.04, trim, near)
      if (id === cottage || id === queen) {
        const tip = f.at(t, top + 1.45, projection)
        const a = f.at(t - span / 2, top + 0.23, projection),
          b = f.at(t + span / 2, top + 0.23, projection)
        const idx = g.pos.length / 3
        for (const v of [a, b, tip]) g.vertex(...v, plan.paint)
        g.idx.push(idx, idx + 1, idx + 2)
        for (const s of [-1, 1]) {
          f.box(
            cream,
            t + s * span * 0.25,
            top + 0.865,
            projection,
            Math.hypot(span * 0.5, 1.26) + 0.19,
            0.18,
            0.14,
            0,
            -s * Math.atan(2.52 / span)
          )
          const end = f.at(t + (s * span) / 2, top + 0.23, -1.54),
            ridge = f.at(t, top + 1.45, -1.54)
          if (s > 0) g.quad(tip, b, end, ridge, slate)
          else g.quad(a, tip, ridge, end, slate)
        }
      }
    } else shelf(f, trim, offset, 2.02, base + 2.58, 0.164, projection)
    f.box(earth, offset, (base + start) / 2 - 0.13, depth / 2, 1.844, base - start + 0.26, depth)
    const q = f.at(offset, 0, depth),
      r = f.at(offset + 1, 0, depth)
    steps(
      wall(g, [q[0], q[2]], [r[0], r[2]], 0),
      0,
      base - 0.071,
      1.844,
      run,
      start - 0.065,
      Math.max(2, Math.ceil((base - start) / 0.152))
    )
    if (near) {
      if (o.light) {
        f.box(iron, offset + 0.96, base + 1.97, 0.189, 0.144, 0.299, 0.129)
        f.plate(0xffd596, offset + 0.96, base + 1.98, 0.264, 0.113, 0.195, o.light)
      }
    }
  }
  g.cap(b.p, h, slate)
  for (let j = 0; j < b.p.length; j++) {
    const f = face(g, b.p, j)
    const combined = id === cottage || id === duplex || id === queen
    if (
      combined &&
      (id === cottage ? [5, 6, 7, 8, 9] : id === duplex ? [3, 4, 5] : [0, 1, 2, 3, 4]).includes(j)
    ) {
      stone(f, plan.paint, 13, h, plan.brick)
      continue
    }
    const front = j === plan.front && !combined
    if (front && stoop) stone(f, plan.paint, 13, h, plan.brick)
    draw(f, front, j)
  }
  if (id === cottage) draw(wall(g, avenue(-571.99, 682.42), avenue(-579.32, 682.42), 0), true, 7)
  if (id === duplex) draw(wall(g, avenue(-630.87, 467.09), avenue(-639.21, 467.09), 0), true, 4)
  if (id === queen) draw(wall(g, avenue(-689.42, 528.08), avenue(-689.42, 541.08), 0), true, 2)
  for (const [u, v, U, V, top, r] of roofs[id] ?? [])
    hip(g, u, v, U, V, h, top, r, id === queen ? 0x484c51 : 0x635e56)
  if (id === emma && near)
    for (const x of [-590.3, -585.24]) g.box(earth, ...at(x, 693.22, h + 0.54), 0.56, 1.32, 0.78, -0.306)
}

function office(o: Pass, f: Face, j: number, h: number) {
  const { b, near } = o,
    white = b.id === eighth,
    low = b.id === school
  if (f.length < 1.41) return
  const n = Math.max(1, Math.round(f.length / (white ? 5.31 : 3.97)))
  const floor = h - (white ? 10.12 : 6.39)
  for (let i = 0; i < n; i++) {
    const w = f.length / n,
      x = (i + 0.5) * w,
      y = sillLevel(f, x, w - (white ? 0.69 : 0.46), o.ground)
    for (let k = 0; k < (white ? 3 : 2); k++) {
      const Y = floor + (white ? 3.365 : 3.14) * k
      if (
        k === 0 &&
        ((white && j === 7 && i === 1) ||
          (!white && !low && j === 9 && i === 0) ||
          (low && j === 2 && i === 1))
      )
        entry(f, x, y, near, steel)
      else if (y + 0.18 < Y + 2.77)
        windows(
          f,
          white ? 0x65808b : low ? 0x415456 : 0x252d30,
          x,
          w - (white ? 0.69 : 0.46),
          Math.max(Y + 0.56, y + 0.111),
          Y + 2.77,
          0.049,
          white ? 4 : 3,
          1,
          66 + i + 7 * k
        )
      if (near)
        for (const dx of [-0.22, 0, 0.22])
          f.plate(white ? silver : iron, x + w * dx, Y + 1.69, 0.084, 0.067, 2.17)
      if (i === 0)
        shelf(
          f,
          white ? pearl : low ? earth : cream,
          f.m,
          f.length,
          Y + 2.85,
          white ? 0.39 : 0.28,
          white ? 0.47 : 0.22,
          steel
        )
    }
    pier(
      f,
      white ? cream : low ? tan : silver,
      x - w * 0.5 + 0.155,
      white ? 0.41 : 0.27,
      Math.min(y, floor) - 0.68,
      h,
      0.28
    )
  }
  if (near && white)
    for (let j = 0; j < 3; j++) f.plate(steel, f.m, h - 0.07 - j * 0.115, 0.405, f.length, 0.048)
}
function render(o: Pass) {
  const { b, g, near } = o,
    id = b.id,
    q = nuecesPlates(b),
    h = q[0][2]
  if (o.displayOnly && id !== merchant) return
  if (id === crow) return crowHouse(o, q)
  if (houses[id]) return house(o, houses[id], h)
  const officeSite = id === school || id === eighth || id === longOffice
  const c =
    id === posada
      ? 0xdebfa2
      : id === stratford
        ? 0xaa8d62
        : id === merchant
          ? 0xb19378
          : officeSite
            ? 0xcec6af
            : 0x83786b
  if (!o.displayOnly) g.cap(b.p, h, id === posada ? 0xa1a097 : slate)
  if (id === patio || id === awning) {
    for (let j = 0; j < b.p.length; j++) {
      const f = face(g, b.p, j)
      shelf(f, iron, f.m, f.length, h - 0.228, 0.228, 0.11)
    }
    const first = g.idx.length
    g.cap(b.p, h - 0.228, steel)
    for (let i = first; i < g.idx.length; i += 3) {
      const v = g.idx[i]
      g.idx[i] = g.idx[i + 1]
      g.idx[i + 1] = v
    }
    for (const [p, , top] of q.slice(1)) {
      const x = (p[0][0] + p[2][0]) / 2,
        z = (p[0][1] + p[2][1]) / 2
      const base = o.ground(x, z) - 0.23
      g.box(iron, x, (top + base) / 2, z, 0.118, top - base, 0.118)
    }
    return
  }
  for (let j = 0; j < b.p.length; j++) {
    const f = face(g, b.p, j)
    if (id === posada && (j === 0 || (j >= 3 && j <= 17))) {
      innerFacade(o, j, f, h)
      if (j !== 0) continue
    } else if (!o.displayOnly) stone(f, c, 11, h, id === stratford || id === merchant)
    if (id === posada) posadaFront(o, f, j, h)
    else if (id === stratford) stratfordFront(o, f, j, h)
    else if (id === merchant) shops(o, f, j, h)
    else if (officeSite) office(o, f, j, h)
    else if (f.length > 2.17) {
      f.plate(steel, f.m, h - 1.29, 0.051, Math.min(f.length - 1, 1.755), 2.07)
      if (near)
        for (let k = 0; k < 8; k++)
          f.plate(iron, f.m, h - 0.55 - k * 0.207, 0.065, Math.min(f.length - 1, 1.75), 0.057)
      shelf(f, tan, f.m, f.length, h - 0.13, 0.178, 0.078)
    }
  }
  if (o.displayOnly) return
  if (id === posada) {
    const [outline, , top] = q[3]
    g.cap(outline, top, cream)
    for (let i = 0; i < outline.length; i++) {
      const f = face(g, outline, i)
      stone(f, c, h, top)
      shelf(f, cream, f.m, f.length, top - 0.14, 0.28, 0.119)
      shelf(f, 0xb2683c, f.m, f.length, top - 0.04, 0.09, 0.15)
    }
    posadaCourt(o)
    return
  }
  if (!roofs[id]) for (let i = 1; i < q.length; i++) mechanical(o, q[i], slate)
  if (id === '550627') hip(g, -673.65, 475.71, -668.61, 482.66, h, 24.42, 1.98, slate)
}
export function nuecesExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const start = g.uv.length
  render({ b, g, ground, near, light })
  probeWindows(g, start, probe)
}
export function nuecesDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
