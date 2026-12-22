import { windowBox } from './windowGrid'
import type { Batch } from './mesh'
import type { Building } from './world'

// The Independent at Third and West. Five glass masses are stacked out of
// line over a screened garage, with a terrace jutting east above the second
// one and an open screen of blades round the crown. Proportions are read
// from dated photos against the 210 m roof; the offsets are estimates.
type Mass = { low: number; high: number; x: number; z: number; w: number; d: number }
export const garageTop = 31
export const masses: Mass[] = [
  { low: 0, high: 0.265, x: 0.5, z: 0, w: 38, d: 33 },
  { low: 0.275, high: 0.45, x: -2.6, z: 1.8, w: 38.5, d: 33 },
  { low: 0.468, high: 0.775, x: 0.8, z: -0.6, w: 37, d: 32 },
  { low: 0.783, high: 0.915, x: -2.2, z: 1.4, w: 39.5, d: 33.5 },
]
const pale = 0xe9ecea,
  frame = 0xc9d2d4,
  glass = 0x6d92a6,
  teal = 0x9ccfcb,
  reveal = 0x28343b,
  screen = 0xb39a78

export function independentTower(g: Batch, h: number, near: boolean) {
  const rise = h - garageTop
  masses.forEach((m, k) => {
    const y = garageTop + rise * m.low,
      Y = garageTop + rise * m.high,
      body = Y - y,
      floors = Math.round(body / 3.55),
      storey = body / floors
    // Dark set-back storey between one mass and the next.
    const next = masses[k + 1]
    const joint = next ? garageTop + rise * next.low : garageTop + rise * 0.925
    g.box(reveal, m.x, (Y + joint) / 2, m.z, m.w - 3, joint - Y + 0.1, m.d - 3)
    g.box(glass, m.x, (y + Y) / 2, m.z, m.w, body, m.d)
    windowBox(g, floors, 81 + k * 53)
    g.box(pale, m.x, y + 0.3, m.z, m.w + 1.1, 0.6, m.d + 1.1)
    g.box(pale, m.x, Y - 0.3, m.z, m.w + 1.1, 0.6, m.d + 1.1)
    for (let f = 1; f < floors; f++) {
      const line = y + f * storey
      if (near || f % 2 === 0) g.box(frame, m.x, line, m.z, m.w + 0.34, near ? 0.2 : 0.34, m.d + 0.34)
      // Recessed corner balconies read as stacked pale trays.
      if (near)
        for (const [sx, sz] of [
          [-1, 1],
          [1, -1],
        ])
          g.box(
            pale,
            m.x + sx * (m.w / 2 - 1.8),
            line + 0.12,
            m.z + sz * (m.d / 2 + 0.55),
            4.2,
            0.95,
            1.3
          )
    }
    const n = near ? 12 : 6
    for (const side of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const t = i / n - 0.5,
          heavy = i === 0 || i === n || i === n / 2
        const wide = heavy ? 0.75 : 0.2,
          deep = heavy ? 0.9 : 0.6
        g.box(heavy ? pale : frame, m.x + t * m.w, (y + Y) / 2, m.z + (side * m.d) / 2, wide, body, deep)
        g.box(heavy ? pale : frame, m.x + (side * m.w) / 2, (y + Y) / 2, m.z + t * m.d, deep, body, wide)
      }
    // A stripe of sea-green glass wanders up the broad fronts.
    for (const side of [-1, 1])
      g.box(teal, m.x + side * (k % 2 ? 4.7 : 7.9), (y + Y) / 2, m.z + (side * m.d) / 2, 1.9, body, 0.24)
  })
  // The pool terrace hangs past the east face over the second mass.
  const y = garageTop + rise * 0.45
  g.box(pale, 6, y + 1.6, 0.6, 43, 0.9, 38)
  g.box(0xc9b795, 6, y + 0.9, 0.6, 42, 0.6, 37)
  g.box(0xa8c4c6, 27.3, y + 2.6, 0.6, 0.1, 1.2, 37)
  for (const side of [-1, 1]) g.box(0xa8c4c6, 22.6, y + 2.6, 0.6 + side * 18.8, 9.3, 1.2, 0.1)
  // Struts under its outer edge.
  for (const z of [-13, 0, 13]) g.box(pale, 21.5, y - 1.4, z, 0.5, 7.4, 0.5, 0, 0, -0.92)
  // Crown: plant behind open metal blades that stop at uneven heights.
  const c = garageTop + rise * 0.925
  g.box(screen, -0.6, (c + h - 5) / 2, 0.4, 30, h - 5 - c, 26)
  g.box(pale, -0.6, c + 0.3, 0.4, 35, 0.6, 30)
  const count = near ? 18 : 9
  for (const side of [-1, 1])
    for (let i = 0; i <= count; i++) {
      const t = i / count - 0.5,
        top = h - (i % 3) * 0.7
      g.box(pale, -0.6 + t * 34, (c + top) / 2, 0.4 + side * 14.4, 0.3, top - c, 0.8)
      g.box(pale, -0.6 + side * 17, (c + top) / 2, 0.4 + t * 28.8, 0.8, top - c, 0.3)
    }
  for (const f of [0.42, 0.8]) {
    const at = c + (h - c) * f
    for (const side of [-1, 1]) {
      g.box(frame, -0.6, at, 0.4 + side * 14.4, 34.4, 0.28, 0.3)
      g.box(frame, -0.6 + side * 17, at, 0.4, 0.3, 0.28, 29)
    }
  }
}

// Perforated bronze screens hide the parking decks over the tall lobby.
export function garageScreen(g: Batch, b: Building, y: number, near: boolean) {
  const low = y + 6.2,
    high = y + garageTop - 0.4
  let area = 0
  b.p.forEach(([x, z], i) => {
    const [X, Z] = b.p[(i + 1) % b.p.length]
    area += x * Z - X * z
  })
  b.p.forEach(([x, z], i) => {
    const [X, Z] = b.p[(i + 1) % b.p.length]
    const length = Math.hypot(X - x, Z - z)
    if (length < 0.6) return
    const u = (X - x) / length,
      v = (Z - z) / length,
      side = area > 0 ? 1 : -1,
      yaw = -Math.atan2(v, u)
    const plate = (c: number, t: number, lo: number, hi: number, w: number, d: number) =>
      g.box(
        c,
        x + u * t + v * side * d * 0.5,
        (lo + hi) / 2,
        z + v * t - u * side * d * 0.5,
        w,
        hi - lo,
        d,
        yaw
      )
    plate(0x9c8c74, length / 2, low, high, length, 0.24)
    plate(pale, length / 2, low - 0.5, low, length + 0.3, 0.5)
    plate(pale, length / 2, high, high + 0.6, length + 0.3, 0.4)
    const n = Math.max(1, Math.round(length / (near ? 1.9 : 5.6)))
    for (let k = 0; k <= n; k++)
      plate(k % 3 ? 0xb8a88c : 0xd6cbb4, (k * length) / n, low, high, 0.16, 0.42)
    for (let h = low + 3.1; h < high - 1; h += near ? 3.1 : 6.2)
      plate(0x7a6c59, length / 2, h, h + 0.18, length, 0.34)
  })
}
