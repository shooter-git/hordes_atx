import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { tenthEastPlates } from './tenthEastPlan'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

const cast = 0xd5cbb4,
  trim = 0xe4dac2,
  shadow = 0x897e6c
const cornice = 0xbda68b,
  sash = 0x574b41

function glass(f: Face, t: number, y: number, w: number, h: number, n: number, floor: number) {
  f.plate(0x21343b, t, y, 0.046, w, h)
  windowBand(f.g, n, floor, Math.round(t * 3))
}

// Three horizontal openings per tier on Tenth. The photograph looks
// east up the hill, with the taller stair volume on the left.
function garage(f: Face, bottom: number, top: number, south: boolean, near: boolean) {
  const { g, length: w, m } = f
  const blank = south ? 7.12 : 0.42
  const width = (w - 7.54) / 3
  for (let k = 0; k < 6; k++) {
    const y = top - 1.67 - 2.855 * k
    if (y < bottom + 0.38) break
    const t = south ? 1.21 : w - 1.22
    f.plate(trim, t, y, 0.022, 1.23, 0.971)
    glass(f, t, y, 1.089, 0.835, 1, k)
    for (let i = 0; i < 3; i++) {
      const x = blank + (i + 0.5) * width
      const a = x - width / 2 + 0.31,
        b = x + width / 2 - 0.31,
        h = y - 0.52,
        H = y + 0.52
      g.quad(
        f.at(a, h, 0.009),
        f.at(b, h, 0.009),
        f.at(b, H, 0.009),
        f.at(a, H, 0.009),
        0x282629,
        1,
        1,
        0.46
      )
      if (near) {
        for (const [r, dir] of [
          [a, -1],
          [b, 1],
        ])
          g.quad(
            f.at(r, h, 0.009),
            f.at(r, H, 0.009),
            f.at(r + dir * 0.093, H + 0.038, 0.145),
            f.at(r + dir * 0.093, h - 0.038, 0.145),
            shadow
          )
        f.plate(0x71675b, x, h - 0.071, 0.109, b - a + 0.15, 0.108)
        f.plate(trim, x, h - 0.025, 0.15, b - a + 0.15, 0.071)
      }
    }
    f.plate(0x9d927f, m, y + 0.69, 0.024, w, 0.049)
    if (near) {
      f.plate(0xb5ab98, m, y - 0.929, 0.024, w, 0.045)
      f.plate(0xf3ebd2, m, y - 0.971, 0.023, w, 0.032)
    }
  }
  f.box(trim, m, top + 0.314, 0.019, w, 0.628, 0.279)
  if (near)
    for (let i = 0; i < 4; i++)
      f.plate(0xada394, blank + i * width, (bottom + top) / 2, 0.017, 0.043, top - bottom)
}

// Pitch measured across Brazos. The short wall at the rear turns
// around the small flat-roofed neighbor before meeting the garage.
function ridge(g: Batch, p: Point[], base: number) {
  const h = 40.89
  const P = (a: Point): V => [a[0], base, a[1]]
  const peak = (a: Point, b: Point): V => [a[0] + (b[0] - a[0]) * 0.542, h, a[1] + (b[1] - a[1]) * 0.542]
  const back = peak(p[0], p[5]),
    front = peak(p[3], p[4])
  const finish = (a: V, b: V, tip: V) => {
    const k = g.pos.length / 3
    const inner = (q: V): V => [
      q[0] + (tip[0] - q[0]) * 0.119,
      q === tip ? h - 0.159 : base,
      q[2] + (tip[2] - q[2]) * 0.119,
    ]
    for (const q of [inner(a), inner(b), inner(tip)]) g.vertex(...q, 0xb99b79)
    g.idx.push(k, k + 1, k + 2)
    for (const point of [a, b]) g.quad(point, tip, inner(tip), inner(point), cornice)
  }
  g.cap(p, base, shadow)
  g.quad(P(p[0]), P(p[3]), front, back, 0x766355)
  g.quad(back, front, P(p[4]), P(p[5]), 0x62564b)
  finish(P(p[3]), P(p[4]), front)
  finish(P(p[0]), P(p[5]), back)
}

// Brazos window treatment is an interpretation of the two-story
// building. No tenant markings, lettering or access points.
function office(f: Face, base: number, top: number, near: boolean, small: boolean) {
  const { length: w, m, g } = f
  f.plate(small ? 0xb9af9c : 0xad896c, m, (base + top) / 2, 0, w, top - base)
  const u = 1000 + w / 0.267
  g.uv.splice(-8, 8, 1000, base / 0.084, u, base / 0.084, u, top / 0.084, 1000, top / 0.084)
  f.plate(cornice, m, top - 0.61, 0.047, w, 0.223)
  f.box(trim, m, top - 0.112, 0.057, w, 0.207, 0.274)
  if (w < 3) return
  const cells = Math.max(2, Math.round(w / 3.62)),
    pitch = w / cells
  for (let i = 0; i < cells; i++) {
    const x = (i + 0.5) * pitch
    if (near) f.plate(0x755944, x - pitch * 0.441, (top + base) / 2, 0.027, 0.081, top - base)
    for (let k = 0; k < (small ? 1 : 2); k++) {
      const y = top - (small ? 2.39 : 2.879 + k * 3.891)
      if (y < base + 1.09) continue
      const span = pitch * (small ? 0.62 : 0.586),
        height = small ? 1.45 : 1.992
      f.plate(sash, x, y, 0.025, span + 0.155, height + 0.19)
      glass(f, x, y, span, height, 2, k)
      if (near) {
        f.plate(sash, x, y, 0.071, 0.063, height)
        f.plate(sash, x, y + 0.359, 0.08, span, 0.071)
        f.box(cornice, x, y - height / 2 - 0.13, 0.117, span + 0.41, 0.149, 0.297)
        f.plate(0xc2a484, x, y + height / 2 + 0.18, 0.154, span + 0.32, 0.168)
      }
    }
  }
}

function bridge(f: Face, base: number, top: number, near: boolean) {
  const { length: w, m } = f
  f.plate(0x342f2b, m, (base + top) / 2, 0, w, top - base)
  f.plate(0x965e43, m, top - 0.232, 0.028, w, 0.464)
  f.plate(0xaf8d71, m, base + 0.4, 0.028, w, 0.8)
  if (!near) return
  for (let i = 0.26; i < w; i += 1.08) f.plate(0x61564a, i, (base + top) / 2, 0.032, 0.092, top - base)
  f.plate(0x625140, m, base + 0.17, 0.053, w, 0.079)
}

export function tenthEastExterior(
  b: Building,
  g: Batch,
  ground: (x: number, z: number) => number,
  near: boolean,
  probe = 0.5
) {
  const start = g.uv.length
  const plates = tenthEastPlates(b)
  for (const [i, [p, base, top]] of plates.entries()) {
    if (i === 2) ridge(g, p, top)
    else g.cap(p, top, i < 2 ? 0x8b877c : 0x787169)
    const crossing = i === 4 || i === 5
    if (crossing) g.cap(p, base!, 0x70665b)
    for (const [j, a] of p.entries()) {
      const b = p[(j + 1) % p.length],
        f = wall(g, a, b, 0)
      if (crossing) {
        if (j !== 3) bridge(f, base!, top, near)
        continue
      }
      // Each party wall is owned by its taller plate.
      if ((i === 0 && j === 3) || (i === 2 && j < 2) || (i === 3 && (j === 0 || j === 1))) continue
      let low = base ?? Math.min(ground(...a), ground(...b)) - 0.87
      if (i === 0 && j === 4) low = plates[2][2]
      if (i === 0 && j === 5) low = plates[3][2]
      if (i === 1 && j === 4) low = plates[2][2]
      if (i === 1 && j === 5) low = plates[0][2]
      if (i === 2 && j === 6) low = plates[3][2]
      if (i === 2 || i === 3) {
        office(f, low, top, near, i === 3)
        continue
      }
      f.plate(cast, f.m, (low + top) / 2, 0, f.length, top - low)
      if (i >= 6) {
        f.plate(trim, f.m, top - 0.087, 0.038, f.length, 0.174)
        if (j === 0) {
          f.plate(trim, f.m, top - 1.65, 0.025, 1.22, 0.98)
          glass(f, f.m, top - 1.65, 1.08, 0.831, 1, 6)
        }
        continue
      }
      if ((i === 0 && j === 6) || (i === 1 && j === 3)) {
        garage(f, low, top, i === 1, near)
        continue
      }
      if (i === 1 && j === 5) continue
      f.plate(trim, f.m, top - 0.167, 0.037, f.length, 0.334)
      if (j === 1) continue
      for (let k = 0; k < 6; k++) {
        const y = top - 1.67 - 2.855 * k
        if (y < low + 0.561) break
        if ((i === 0 && j === 0) || (i === 1 && j === 2)) {
          const t = i === 0 ? 1.46 : f.length - 1.46
          f.plate(trim, t, y, 0.022, 1.23, 0.971)
          glass(f, t, y, 1.089, 0.835, 1, k)
        } else f.plate(0x302c2a, f.m, y, 0.019, f.length - 0.91, 1.05)
        f.plate(0xaba28f, f.m, y + 0.739, 0.023, f.length, 0.057)
      }
    }
  }
  probeWindows(g, start, probe)
}
