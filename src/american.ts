import { avenue, inAvenue } from './avenuePlan'
import { radial, wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { windowBand } from './windowGrid'

const ivory = 0xe4dccb,
  bronze = 0x47352f,
  reveal = 0x77635a,
  glass = 0x335065
// The shafts read as three separate five-bay faces on Congress. Keep
// each grid aligned across the intervening steps in the roof plates.
export function americanWall(
  f: Face,
  light: Batch,
  walls: Batch,
  parcels: number[],
  probe: number,
  phase: number,
  tier: number,
  low: number,
  top: number,
  floors: number,
  near: boolean
) {
  const [x, , z] = f.at(0, 0, 0),
    [X, , Z] = f.at(f.length, 0, 0)
  const [u, v] = inAvenue(x, z),
    [U, V] = inAvenue(X, Z)
  const side = Math.abs(v - V) > Math.abs(u - U),
    height = top - low
  const spine =
    side && Math.abs(u - U) < 0.5 && tier >= 4 && (Math.abs(u + 74) < 1.1 || Math.abs(u + 110) < 0.87)
  const crown = [10, 13, 15].includes(tier) && !spine && (side || v > 733 || tier === 15)
  const facade = (a: number, b: number, bays: number, groove = false) => {
    const width = b - a
    if (width < 0.001) return
    const m = (a + b) / 2
    if (!floors || (width < 2.05 && !groove)) {
      f.plate(!floors ? 0x6b625b : ivory, m, (low + top) / 2, 0, width, height)
    } else {
      for (let k = 0; k < 4; k++) parcels.push(phase + a * 0.28, probe)
      walls.quad(
        f.at(a, low, 0),
        f.at(b, low, 0),
        f.at(b, top, 0),
        f.at(a, top, 0),
        groove ? bronze : ivory,
        bays,
        floors,
        0.84,
        (groove ? 10 : crown ? 14 : 13) * 256
      )
    }
    if (!near || width < 1.3 || groove) return
    if (!floors) {
      for (let i = 1; i < width / 0.34; i++)
        f.plate(0x4c433b, a + i * 0.34, (top + low) / 2, 0.028, 0.063, height)
      return
    }
    const pitch = width / bays
    for (let i = 0; i < floors; i++) {
      const y = low + (height * (i + 0.17)) / floors
      if (tier < 4) f.box(0xb39f88, m, y - 0.16, 0.028, width, 0.17, 0.15)
      if (tier < 8)
        for (let j = 0; j < bays; j++)
          f.plate(bronze, a + (j + 0.5) * pitch, y, 0.032, 0.65 * pitch, 0.085)
    }
    if (tier <= 2)
      for (let j = 0; j <= bays; j++)
        f.box(ivory, a + j * pitch, (low + top) / 2, 0.054, 0.29, height, 0.23)
  }
  if (tier >= 8 && Math.abs(U - u) > 0.45 && Math.abs(v - V) > 0.45 && f.length < 2.5)
    facade(0, f.length, 1, true)
  else if (spine) {
    const cuts = [v, V, ...[723.66, 725.92, 743.58, 745.84].filter((n) => (n - v) * (n - V) < 0)].sort(
      (a, b) => (a - b) * Math.sign(V - v)
    )
    for (let i = 1; i < cuts.length; i++) {
      const a = ((cuts[i - 1] - v) * f.length) / (V - v),
        b = ((cuts[i] - v) * f.length) / (V - v)
      const groove = [724.79, 744.71].some((n) => Math.abs(n - (cuts[i - 1] + cuts[i]) / 2) < 1.14)
      facade(a, b, b - a > 15 ? 5 : 1, groove)
      if (near && groove) {
        f.box(bronze, (a + b) / 2, (low + top) / 2, 0.13, 0.14, height, 0.26)
        for (const j of [a, b]) f.box(ivory, j, (low + top) / 2, 0.09, 0.16, height, 0.31)
      }
    }
  } else facade(0, f.length, Math.max(1, Math.round(f.length / (side ? 3.55 : 3.0))))
  if (f.length < 1.2) return
  if (crown) {
    f.box(bronze, f.m, top - 0.38, 0.07, f.length, 0.54, 0.35)
    f.box(0xa89276, f.m, top - 0.065, 0.07, f.length, 0.13, 0.42)
    f.plate(0xe6ae63, f.m, top - 0.77, 0.052, f.length, 0.25, light)
  } else if (tier <= 2) {
    // Each successive arch interrupts the bronze fascia at a different width.
    const strip = (start: number, end: number) => {
      const length = end - start,
        m = (start + end) / 2
      if (length < 0.05) return
      f.box(0x6a4937, m, top - 0.494, 0.066, length, 0.943, 0.21)
      f.plate(0x92715d, m, top - 0.074, 0.185, length, 0.119)
      if (near) {
        for (const h of [0.08, 0.38, 0.73]) f.plate(bronze, m, top + h, 0.058, length, 0.046)
        const n = Math.ceil(length / 1.96)
        for (let j = 0; j < n; j++)
          f.plate(bronze, start + ((j + 0.5) * length) / n, top + 0.36, 0.056, 0.046, 0.75)
      }
    }
    if (u > -62 && V < v && side) {
      const gap = [3.96, 3.47, 4.76][tier],
        k = f.length / (v - V)
      strip(0, Math.min(f.length, (v - 734.5 - gap) * k))
      strip(Math.max(0, (v - 734.5 + gap) * k), f.length)
    } else strip(0, f.length)
  } else if (near && tier < 16) {
    f.plate(reveal, f.m, top - 0.2, 0.031, f.length, 0.1)
    f.plate(ivory, f.m, top - 0.076, 0.035, f.length, 0.145)
  }
}

// Extrude a curved glass section back from its open end. The long
// quarter-cylinder runs north, perpendicular to the three entry vaults.
function vault(f: Face, spring: number, r: number, depth: number, quarter: boolean, near: boolean) {
  const segments = near ? 20 : 10,
    ribs = near ? Math.ceil(depth / 1.98) : 1
  const at = (k: number, d: number, offset = 0): V => {
    const a = ((Math.PI * k) / segments) * (quarter ? 0.5 : 1)
    return f.at((r + offset) * Math.cos(a), spring + (r + offset) * Math.sin(a), -d)
  }
  for (let i = 0; i < segments; i++) {
    const a = at(i, 0),
      b = at(i + 1, 0)
    f.g.quad(a, b, at(i + 1, depth), at(i, depth), i % 3 === 1 ? 0x547180 : 0x506777)
    for (const d of [0, depth]) {
      const p = f.at(0, spring, -d)
      f.g.quad(p, at(i, d), at(i + 1, d), p, i % 2 ? 0x2d3943 : 0x253442)
      if (near)
        f.g.quad(
          f.at(0, spring, 0.021 - d),
          at(i, d - 0.021),
          at(i + 0.12, d - 0.021),
          f.at(0, spring, 0.021 - d),
          0x967358
        )
    }
    for (let j = 0; j <= ribs; j++) {
      const d = (depth * j) / ribs
      f.g.quad(
        at(i, d - 0.054, 0.045),
        at(i + 1, d - 0.054, 0.045),
        at(i + 1, d + 0.054, 0.045),
        at(i, d + 0.054, 0.045),
        bronze
      )
    }
    if (near)
      f.g.quad(
        at(i, 0, 0.023),
        at(i + 0.072, 0, 0.023),
        at(i + 0.072, depth, 0.023),
        at(i, depth, 0.023),
        bronze
      )
  }
  f.box(reveal, quarter ? r / 2 : 0, spring - 0.22, -depth / 2, quarter ? r : 2 * r, 0.48, depth)
}

export function arcade(g: Batch, light: Batch, near: boolean) {
  const center = 734.5
  const east = (u: number) => wall(g, avenue(u, center), avenue(u, center - 1), 0)
  vault(wall(g, avenue(-74.25, 764.48), avenue(-73.25, 764.48), 0), 45.84, 4.5, 55.1, true, near)
  for (const [x, y, r, length] of [
    [-59.35, 45.5, 4.76, 11.2],
    [-56.21, 41.34, 3.47, 3.35],
    [-53.6, 36.92, 2.24, 2.75],
  ])
    vault(east(x), y, r, length, false, near)
  const f = east(-53.72)
  // Deep bronze surrounds, a glazed fan, and round lights on either side.
  f.plate(0x221e1e, 0, 26.17, 0.045, 8.21, 12.2)
  for (const [r, d, c] of [
    [4.1, 0.06, ivory],
    [3.81, 0.09, bronze],
    [3.57, 0.118, glass],
  ])
    radial(f, c, 0, 32.15, d, r, r, true)
  for (let j = -4; j <= 4; j++) {
    const t = 0.83 * j
    f.plate(j % 2 ? 0x314550 : 0x45606b, t, 26.13, 0.082, 0.79, 12)
    windowBand(g, 1, 1, 55 + j)
    if (near) {
      f.box(bronze, t - 0.415, 26.13, 0.104, 0.061, 12, 0.108)
      f.plate(0xffd498, t, 24.06, 0.11, 0.7, 0.083, light)
    }
  }
  for (const h of [23.7, 24.32, 26.14, 28, 30.06, 32.15]) f.box(bronze, 0, h, 0.153, 7.62, 0.107, 0.18)
  for (const s of [-1, 1]) {
    const t = s * 4.11
    g.cyl(0xc5a390, ...f.at(t, 26.06, 0.21), 0.402, 12.26, 0, 0, near ? 16 : 8)
    for (const y of [20.38, 31.84, 32.15]) g.cyl(0xa88e77, ...f.at(t, y, 0.21), 0.49, 0.27)
    for (const [r, d, c] of [
      [2.06, 0.16, ivory],
      [1.71, 0.2, bronze],
      [1.52, 0.23, glass],
    ])
      radial(f, c, s * 6.8, 30.38, d, r, r)
    if (!near) continue
    for (const h of [20.33, 20.56, 23.14]) f.box(0xa38b6b, 1.12 * s, h, 0.19, 2.16, 0.091, 0.12)
    for (const x of [0.07, 0.85, 1.65, 2.26]) f.box(0x977a5e, s * x, 21.78, 0.17, 0.063, 2.74, 0.08)
    f.box(0xe1c897, 0.2 * s, 21.62, 0.252, 0.052, 0.77, 0.092)
    for (const a of [0, Math.PI / 2]) f.box(bronze, 6.8 * s, 30.38, 0.27, 0.078, 3.12, 0.092, 0, a)
  }
  if (!near) return
  // Bronze cross rails divide the tall doorway into panes.
  for (const t of [-3.87, 3.87]) f.box(bronze, t, 26.47, 0.16, 0.116, 11.16, 0.15)
  for (let i = 1; i < 12; i++) {
    const a = (i * Math.PI) / 12
    f.box(0x8d7362, 1.78 * Math.cos(a), 32.15 + 1.78 * Math.sin(a), 0.142, 3.58, 0.059, 0.079, 0, a)
  }
  f.box(0x362823, 0, 23.84, 1.04, 7.54, 0.193, 2.23)
  f.box(0xb18f66, 0, 23.96, 1.08, 7.56, 0.066, 2.16)
  for (let j = -3; j <= 3; j++) f.plate(0xffdb95, j, 23.838, 2.168, 0.39, 0.062, light)
}
