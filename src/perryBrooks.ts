import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { perryBrooksPlates } from './perryBrooksPlan'
import { windowBand, probeWindows } from './windowGrid'
import type { Building } from './world'

type Ground = (x: number, z: number) => number
const cream = 0xd7ceb9,
  pier = 0xe2d9c4,
  sill = 0xafa99b,
  frame = 0x434746,
  blue = 0x405e6c,
  dark = 0x333534
const office = 64.82,
  parking = 39.73,
  high = 50.59

function masonry(f: Face, y: number, Y: number, c: number) {
  f.plate(c, f.m, (y + Y) / 2, 0, f.length, Y - y)
  const x = 3000 + f.length / 1.32
  f.g.uv.splice(-8, 8, 3000, y / 0.61, x, y / 0.61, x, Y / 0.61, 3000, Y / 0.61)
}
function glass(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  cols: number,
  level: number,
  phase: number,
  depth = 0.068,
  c = blue
) {
  f.plate(c, x, y, depth, w, h)
  windowBand(f.g, cols, level, phase)
}
function floor(f: Face, t: number, ground: Ground) {
  const [x, , z] = f.at(t, 0, 0)
  return ground(x, z)
}

function shop(f: Face, ground: Ground, head: number, phase: number, near: boolean) {
  const n = Math.round(f.length / 4.28),
    step = f.length / n
  for (let i = 0; i < n; i++) {
    const t = step * (i + 0.5),
      base = floor(f, t, ground) + 0.16
    const h = head - 0.45 - base,
      w = step - 0.465
    glass(f, t, base + h / 2, w, h, 3, 0, phase + i * 3, 0.048, 0x2a3d42)
    f.plate(frame, t, head - 1.13, 0.084, w, 0.084)
    if (near) {
      f.box(0x494946, t, base - 0.118, 0.031, w, 0.182, 0.195)
      for (const d of [-1, 1]) f.plate(frame, t + (d * w) / 6, base + h / 2, 0.104, 0.067, h)
      const y = floor(f, t - step / 2, ground) - 0.32
      f.box(dark, t - step / 2, (y + head) / 2, 0.038, 0.326, head - y, 0.254)
    }
  }
  f.box(0x686b68, f.m, head - 0.237, 0.087, f.length, 0.173, 0.46)
}

// The two faces of the glazed corner share level breaks. The color
// changes between spandrel panels and view glass even at long distance.
function curtain(
  f: Face,
  x: number,
  width: number,
  y: number,
  Y: number,
  stories: number,
  phase: number,
  near: boolean
) {
  const count = Math.max(1, Math.round(width / 1.42)),
    pitch = (Y - y) / stories
  f.plate(0x375464, x, (y + Y) / 2, 0.068, width, Y - y)
  for (let k = 0; k < stories; k++) {
    const mid = y + (k + 0.5) * pitch
    glass(f, x, mid - 0.07, width, pitch - 0.615, count, k, phase, 0.093, 0x416474)
    f.plate(0x70838a, x, mid + pitch * 0.5 - 0.08, 0.145, width, 0.085)
  }
  for (let j = 0; j <= count; j++) {
    const t = x + (j / count - 0.5) * width
    f.plate(0x879698, t, (Y + y) / 2, 0.182, j % 3 === 0 ? 0.103 : 0.056, Y - y)
    if (near && j % 3 === 0) {
      const a = t - 0.052
      f.g.quad(f.at(a, y, 0.065), f.at(a, y, 0.184), f.at(a, Y, 0.184), f.at(a, Y, 0.065), frame)
    }
  }
}
function officeWall(f: Face, side: number, base: number, ground: Ground, near: boolean) {
  const street = side >= 2
  const y = 29.58
  if (street) {
    masonry(f, base, y, dark)
    shop(f, ground, y, side * 80, near)
  }
  masonry(f, street ? y : base, office, cream)
  const corner = street ? 5.94 : 0
  const start = side === 3 ? corner : 0
  const reveal = side === 0 ? 2.31 : side === 1 ? 6.36 : 0.74
  const width = f.length - corner - reveal - (street ? 0.65 : 1.12)
  const n = Math.max(2, Math.round(width / 3.12))
  const step = width / n,
    pitch = (office - y) / 11
  const first = street ? 0 : side === 1 ? 7 : 1
  for (let i = 0; i < n; i++) {
    const t = start + reveal + (i + 0.5) * step,
      w = step - 0.537
    for (let r = first; r < 11; r++) {
      const mid = y + (r + 0.5) * pitch - 0.08
      f.plate(0x857e70, t, mid - 0.025, 0.033, w + 0.187, 2.099)
      glass(f, t, mid, w, 1.934, 2, r + 1, side * 42 + i * 2 + 30)
      if (!near) continue
      f.plate(frame, t, mid, 0.086, 0.051, 1.942)
      f.plate(pier, t, mid - 1.041, 0.107, w + 0.189, 0.107)
      for (const d of [-1, 1]) {
        const edge = t + d * (w / 2 + 0.027)
        f.g.quad(
          f.at(edge, mid - 0.98, 0.061),
          f.at(edge, mid - 0.98, 0.183),
          f.at(edge, mid + 0.98, 0.183),
          f.at(edge, mid + 0.98, 0.061),
          sill
        )
      }
    }
  }
  if (corner)
    curtain(
      f,
      side === 2 ? f.length - corner / 2 : corner / 2,
      corner,
      y,
      office - 0.23,
      11,
      320 + side * 9,
      near
    )
  f.plate(sill, f.m, office - 0.43, 0.119, f.length, 0.103)
  f.box(pier, f.m, office + 0.05, 0.062, f.length, 0.574, 0.334)
}

function garage(f: Face, base: number, upper: boolean, street: boolean, ground: Ground, near: boolean) {
  // Open decks start behind the slab noses. The darker backs keep the
  // recesses in the original opaque batch.
  if (street) {
    masonry(f, base, 28.12, dark)
    shop(f, ground, 28.12, 372, near)
  }
  const count = Math.max(1, Math.round(f.length / 6.83))
  const width = f.length / count
  const levels = street ? 4 : 6
  const low = street ? 28.12 : base
  f.plate(0x242626, f.m, (parking + low) / 2, 0, f.length, parking - low)
  for (let i = 0; i < levels; i++) {
    const y = parking - i * 2.903
    f.box(0xb7b3a6, f.m, y - 0.414, 0.077, f.length, 0.87, 0.338)
    f.plate(pier, f.m, y - 0.11, 0.263, f.length, 0.094)
    f.plate(0x595a54, f.m, y - 1.149, 0.026, f.length, 0.492)
    if (near) {
      f.plate(0x78766e, f.m, y - 0.862, 0.255, f.length, 0.132)
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5) * width
        f.plate(0x4a4d47, t, y - 1.929, 0.033, 0.306, 1.946)
        f.plate(0x9c9a85, t + width * 0.18, y - 1.157, 0.044, 0.72, 0.054)
      }
    }
  }
  for (let j = 0; j <= count; j++) {
    const t = j * width,
      h = parking - low
    if (near) f.box(0xbdb7a7, t, low + h / 2, 0.078, 0.412, h, 0.415)
    else f.plate(0xbdb7a7, t, low + h / 2, 0.287, 0.412, h)
  }
  if (upper) upperDeck(f, near)
  else {
    f.box(0xb8b6a7, f.m, parking + 0.39, 0.041, f.length, 0.763, 0.19)
    f.plate(pier, f.m, parking + 0.707, 0.154, f.length, 0.13)
  }
}
function upperDeck(f: Face, near: boolean) {
  curtain(f, f.m, f.length, parking, high, 3, 244, near)
  f.box(0x999d97, f.m, high - 0.163, 0.095, f.length, 0.325, 0.319)
}

export function perryBrooksExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  const first = g.uv.length
  const q = perryBrooksPlates(b)
  for (const [i, [p, bottom, top]] of q.entries()) {
    g.cap(p, top, i === 2 ? 0x969283 : i === 1 ? 0xb9b3a3 : 0xa49f93)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        d = p[(j + 1) % p.length],
        f = wall(g, a, d, 0)
      const base = bottom ?? Math.min(ground(...a), ground(...d)) - 0.86
      if (i === 0) {
        if (j === 1 || j === 2) continue
        masonry(f, base, top, 0xa59988)
        shop(f, ground, 26.29, 482, near)
        const n = Math.round(f.length / 2.84)
        glass(f, f.m, 27.8, f.length - 0.97, 1.886, n, 1, 478)
        for (let k = 1; k < n; k++) f.plate(sill, (k * f.length) / n, 27.8, 0.096, 0.117, 1.948)
        f.box(pier, f.m, top - 0.121, 0.043, f.length, 0.216, 0.27)
      } else if (i === 1) {
        officeWall(f, j, j === 0 ? q[0][2] : j === 1 ? parking : base, ground, near)
      } else if (i === 2) {
        if (j < 2) garage(f, base, false, false, ground, near)
        if (j === 5) masonry(wall(g, q[0][0][2], q[0][0][1], 0), q[0][2], parking, cream)
      } else if (i === 3) {
        if (j < 3) upperDeck(f, near)
        if (j === 3 || j === 4) garage(f, base, true, true, ground, near)
      } else {
        // Short roof returns with a coping. Skip the tower junction and
        // the side of the little raised roof adjoining the higher block.
        if ((i === 7 && j === 3) || (i === 5 && j === 0)) continue
        masonry(f, base, top, i === 7 ? cream : 0xb5ae9d)
        f.plate(sill, f.m, top - 0.16, 0.044, f.length, 0.205)
        if (near && i !== 7 && f.length > 3.2) {
          const h = Math.min(1.32, (top - base) * 0.58)
          f.plate(0x676760, f.m, top - 0.51 - h * 0.5, 0.047, f.length * 0.61, h)
          for (let k = 0; k < 4; k++)
            f.plate(sill, f.m, top - 0.52 - k * h * 0.24, 0.063, f.length * 0.61, 0.055)
        }
      }
    }
  }
  probeWindows(g, first, probe)
}
