import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import type { Ground } from './lavacaDetails'
import { lettering } from './rioLetters'

// Billboards on single steel columns where OpenStreetMap places them. Every
// advert is drawn here for businesses that do not exist.
const W = 14.6,
  H = 4.27
type Art = (f: Face, at: (t: number, h: number) => V, light: Batch) => void
const ink = (f: Face, light: Batch) => (word: string, t: number, h: number, size: number, c: number) => lettering(f, word, t, h, 0.08, size, c, light)
const disc = (f: Face, t: number, h: number, r: number, c: number, squash = 1, d = 0.05) => {
  const k = f.g.pos.length / 3
  f.g.vertex(...f.at(t, h, d), c)
  for (let i = 0; i <= 18; i++) f.g.vertex(...f.at(t + r * Math.cos((i * Math.PI) / 9), h + r * squash * Math.sin((i * Math.PI) / 9), d), c)
  for (let i = 1; i <= 18; i++) f.g.idx.push(k, k + i, k + i + 1)
}
const slab = (f: Face, t: number, h: number, T: number, y: number, c: number, d = 0.045) => f.plate(c, (t + T) / 2, (h + y) / 2, d, T - t, y - h)
const hills = (f: Face, c: number, base: number, high: number, phase: number) => {
  for (let i = 0; i < 24; i++) {
    const y = (k: number) => base + high * (0.55 + 0.3 * Math.sin(k * 0.55 + phase) + 0.15 * Math.sin(k * 1.3 + phase * 2))
    const t = (i * W) / 24,
      T = ((i + 1) * W) / 24
    f.g.quad(f.at(t, 0, 0.055), f.at(T, 0, 0.055), f.at(T, y(i + 1), 0.055), f.at(t, y(i), 0.055), c)
  }
}
const adverts: Art[] = [
  // Bottled spring water with a low sun over the hills.
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0xe9b765)
    disc(f, 10.6, 2.1, 1.35, 0xf6e3b0)
    hills(f, 0x4e6d56, 0.1, 1.5, 0.4)
    hills(f, 0x35523f, 0, 0.9, 2.2)
    ink(f, l)('LIMESTONE', 4.9, 3.1, 1, 0x7a2f22)
    ink(f, l)('SPRING WATER', 4.9, 2.05, 0.66, 0x3b2a22)
  },
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0x1d2b3c)
    slab(f, 0, 0, W, 0.5, 0xc7502f)
    disc(f, 2.5, 2.3, 1.45, 0xc7502f)
    disc(f, 2.5, 2.3, 1.1, 0x1d2b3c, 1, 0.06)
    disc(f, 2.5, 2.3, 0.4, 0xf0e2c0, 1, 0.07)
    ink(f, l)('NIGHT RADIO', 9, 2.9, 0.98, 0xf0e2c0)
    ink(f, l)('101 AM  STAY ON', 9, 1.5, 0.62, 0xe5a64a)
  },
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0xdfe5da)
    slab(f, 0, 0, W, 1.15, 0x9c3b2c)
    for (let k = 0; k < 4; k++) slab(f, 11 + k * 0.72, 1.6, 11.5 + k * 0.72, 3.5, [0x9c3b2c, 0xd2873c, 0x9c3b2c, 0xd2873c][k])
    ink(f, l)('SLOW SMOKED', 5.4, 3, 0.86, 0x3a2620)
    ink(f, l)('SINCE THIS MORNING', 6.6, 0.58, 0.62, 0xf3e6cd)
    ink(f, l)('BRISKET', 5.4, 1.88, 0.98, 0x9c3b2c)
  },
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0x2f6f73)
    hills(f, 0x24575b, 0, 1.4, 1.1)
    disc(f, 12.3, 2.5, 0.95, 0xf2d58a)
    disc(f, 12.75, 2.75, 0.85, 0x2f6f73, 1, 0.06)
    ink(f, l)('TIRED YET', 5.3, 3, 1.05, 0xf4ecd8)
    ink(f, l)('MOTEL PECAN  2 MILES', 6, 1.5, 0.56, 0xf2d58a)
  },
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0xf0ece0)
    slab(f, 0, 0, 0.5, H, 0x2c4a7a)
    slab(f, W - 0.5, 0, W, H, 0x2c4a7a)
    ink(f, l)('CEDAR FEVER', 7.3, 2.9, 1.15, 0x2c4a7a)
    ink(f, l)('BREATHE AGAIN CLINIC', 7.3, 1.35, 0.6, 0x6e7f3a)
  },
  (f, _a, l) => {
    slab(f, 0, 0, W, H, 0xd9a13b)
    slab(f, 0, 1.75, W, 1.95, 0x2b2620)
    ink(f, l)('TOW ANYTHING', 7.3, 3, 1.05, 0x2b2620)
    ink(f, l)('ANY HOUR  ANY ROAD', 7.3, 0.95, 0.7, 0x2b2620)
  },
]
export function billboard(g: Batch, light: Batch, ground: Ground, near: boolean, x: number, z: number, turn: number) {
  const y = ground(x, z),
    base = 8.4,
    steel = 0x545a5b,
    pick = Math.abs(Math.round(x * 7 + z * 3))
  g.cyl(steel, x, y + (base + 1) / 2, z, 0.55, base + 1.6, 0, 0, near ? 14 : 7)
  const ax = Math.cos(turn),
    az = Math.sin(turn)
  // Two panels in a shallow V, one for each direction of traffic.
  for (const d of [-1, 1]) {
    const nx = ax * d,
      nz = az * d,
      open = 0.13 * d
    const tx = -(-nz) * Math.cos(open) - nx * Math.sin(open),
      tz = -nx * Math.cos(open) - nz * Math.sin(open)
    const mx = x + nx * 1.5,
      mz = z + nz * 1.5
    const f = wall(g, [mx - (tx * W) / 2, mz - (tz * W) / 2], [mx + (tx * W) / 2, mz + (tz * W) / 2], y + base)
    f.box(0x3f4546, W / 2, H / 2, -0.18, W + 0.3, H + 0.3, 0.3)
    // Panels glow a little at night; the lamps below throw the rest.
    adverts[(pick + (d > 0 ? 0 : 3)) % adverts.length](f, (t, h) => f.at(t, h, 0.05), light)
    f.box(0x74797a, W / 2, -0.55, 0.75, W, 0.07, 1)
    if (near) {
      for (let k = 0; k < 7; k++) f.box(steel, 1 + (k * (W - 2)) / 6, H / 2, -0.5, 0.16, H, 0.4)
      for (let k = 0; k < 4; k++) {
        const t = 1.9 + (k * (W - 3.8)) / 3
        f.box(steel, t, -0.45, 1.3, 0.07, 0.07, 1.4)
        light.box(0xfff1cf, ...f.at(t, -0.3, 1.95), 0.6, 0.12, 0.3, -Math.atan2(tz, tx))
      }
      for (const h of [0.35, 0.8]) f.box(0x74797a, W / 2, -0.5 + h, 1.22, W, 0.04, 0.04)
    }
    f.box(steel, W / 2, -0.35, -0.6, W * 0.9, 0.35, 0.35)
  }
}
