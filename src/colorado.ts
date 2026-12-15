import { coloradoBlock, coloradoPlates } from './coloradoPlan'
import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows, windowBand } from './windowGrid'

type Grade = (x: number, z: number) => number
const limestone = 0xd4c9b1,
  terra = 0x935946,
  shade = 0x57483e

// Shared stone / running-bond brick UV conventions of the street batch.
function finish(
  f: Face,
  color: number,
  t: number,
  low: number,
  top: number,
  d: number,
  w: number,
  brick = false
) {
  f.plate(color, t, (top + low) / 2, d, w, top - low)
  const u = brick ? 1000 : 3000,
    h = (top - low) / (brick ? 0.083 : 1.17),
    x = u + w / (brick ? 0.231 : 1.35)
  f.g.uv.splice(-8, 8, u, -h, x, -h, x, 0, u, 0)
}

function curb(f: Face, top: number, height: number, tint: number) {
  f.box(tint, f.m, top - height * 0.5, -0.082, f.length, height, 0.26)
  f.box(limestone, f.m, top - 0.075, 0.012, f.length, 0.15, 0.39)
}

// The older south block has a different rhythm: nine broad recessed
// fields on Ninth, brick piers and pale grille work, no retail bays.
function older(f: Face, n: number, near: boolean, phase: number) {
  const pitch = (f.length - 4.04) / n,
    width = pitch * 0.576
  const base = 31.12
  finish(f, 0xa79784, f.m, 26, base, 0.018, f.length)
  f.plate(shade, f.m, base, 0.04, f.length, 0.19)
  f.plate(limestone, f.m, 40.27, 0.04, f.length, 0.21)
  for (let i = 0; i < n; i++) {
    const t = 2.02 + (i + 0.5) * pitch
    f.plate(shade, t, 35.68, 0.054, width + 0.26, 9.03)
    f.plate(0x283338, t, 31.94, 0.08, width, 1.32)
    windowBand(f.g, 2, 0, phase + 2 * i)
    finish(f, 0xb4ad9a, t, 32.68, 39.99, 0.085, width)
    if (!near) continue
    // Chamfered reveals cast narrow shadows across the pale screens.
    for (const dir of [-1, 1]) {
      const edge = t + (dir * width) / 2,
        z = edge + dir * 0.194
      f.g.quad(
        f.at(edge, 31.21, 0.091),
        f.at(z, 31.21, 0.244),
        f.at(z, 40.08, 0.244),
        f.at(edge, 40.08, 0.091),
        0x714d3d
      )
      finish(f, terra, z + dir * 0.18, 31.21, 40.08, 0.243, 0.36, true)
      const outer = z + dir * 0.36
      f.g.quad(
        f.at(outer, 31.21, 0.243),
        f.at(outer, 31.21, 0),
        f.at(outer, 40.08, 0),
        f.at(outer, 40.08, 0.243),
        0x824f3c
      )
    }
    f.plate(0x776e60, t, 32.64, 0.103, width, 0.125)
    // Light and shadow in the screen are represented at the scale visible
    // from the other side of Ninth, without hundreds of tiny cutouts.
    for (let j = 1; j < 7; j++) f.plate(0x746d60, t + (j / 7 - 0.5) * width, 36.34, 0.112, 0.069, 7.22)
    for (let j = 1; j < 5; j++) f.plate(limestone, t, 32.68 + j * 1.46, 0.138, width, 0.102)
    f.plate(limestone, t, 40.07, 0.194, width + 0.79, 0.135)
  }
  if (!near) return
  f.box(0xb2a28d, f.m, 31.14, 0.054, f.length, 0.109, 0.28)
  f.box(limestone, f.m, 40.39, 0.107, f.length, 0.148, 0.37)
}

// The north wall is broad and mostly solid in the available returns.
// Separate the plinth, recessed field and roof edge without asserting
// an unverified floor-by-floor window layout.
function upper(f: Face, near: boolean, front: boolean) {
  const count = Math.round(f.length / 5.1)
  const step = f.length / count
  finish(f, 0xb2a394, f.m, 29, 35.45, 0.021, f.length)
  f.plate(0x604f45, f.m, 35.51, 0.034, f.length, 0.19)
  f.plate(0xb09a80, f.m, 68.75, 0.038, f.length, 0.33)
  for (let j = 0; j < count; j++) {
    const x = (j + 0.5) * step,
      w = step - 0.46
    finish(f, j % 3 === 1 ? 0x8a5744 : 0x935d49, x, 35.7, 68.55, 0.061, w, true)
    if (!near) continue
    for (const side of [-1, 1]) {
      const a = x + (side * w) / 2,
        b = a + side * 0.166
      f.g.quad(
        f.at(a, 35.7, 0.062),
        f.at(b, 35.7, 0.195),
        f.at(b, 68.55, 0.195),
        f.at(a, 68.55, 0.062),
        0x754738
      )
    }
    if (j < count - 1) f.plate(0x9e6c50, x + step * 0.5, 52.125, 0.195, 0.134, 32.85)
    if (front && j > 0 && j < count - 1) {
      f.plate(shade, x, 34.27, 0.062, step - 0.71, 1.66)
      f.plate(0x374048, x, 34.3, 0.091, step - 0.95, 1.45)
      windowBand(f.g, 3, 0, 221 + j * 3)
      for (const dir of [-1, 1])
        f.plate(0x69605a, x + (dir * (step - 0.95)) / 6, 34.3, 0.116, 0.083, 1.46)
    }
  }
}

export function coloradoExterior(b: Building, g: Batch, ground: Grade, near: boolean, probe = 0.5) {
  const start = g.uv.length
  const main = b.id === coloradoBlock
  for (const [index, [p, bottom, top]] of coloradoPlates(b).entries()) {
    g.cap(p, top, main ? 0x928e86 : 0x7e827e)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        d = p[(j + 1) % p.length],
        f = wall(g, a, d, 0)
      const low = bottom ?? Math.min(ground(...a), ground(...d)) - 0.68
      if (!main) {
        // Only the tiny roof heights and footprints are known. Keep the two
        // outlines independent and use anonymous muted finishes.
        f.plate(b.id === '615189' ? 0x968b7d : 0x867f73, f.m, (low + top) / 2, 0, f.length, top - low)
        if (near) f.plate(0x565851, f.m, top - 0.082, 0.027, f.length, 0.122)
        continue
      }
      if (bottom !== null) {
        finish(f, index < 4 ? 0x9d725d : 0xaaa69d, f.m, low, top, 0, f.length, index < 4)
        if (near) f.plate(0x59564f, f.m, top - 0.119, 0.052, f.length, 0.135)
        continue
      }
      // Do not double up the hidden party wall between lower and upper roofs.
      if (index === 1 && j === 3) continue
      const base = index === 0 && j === 8 ? 50.77 : low
      finish(f, index === 0 ? 0xa46d52 : 0xa2674a, f.m, base, top, 0, f.length, true)
      if (index === 1) {
        curb(f, 51.27, 0.59, 0xb78b6b)
        if (j === 1 || j === 0) older(f, j === 1 ? 9 : 10, near, j * 28 + 90)
        else if (near) older(f, 10, false, 160)
      } else {
        if (j === 0 || j === 1 || j === p.length - 1) {
          upper(f, near, j === 0)
          curb(f, 72.56, 2.56, 0x9c644c)
        } else if (f.length > 12) curb(f, 72.56, 2.56, 0x9c644c)
      }
    }
  }
  probeWindows(g, start, probe)
}
