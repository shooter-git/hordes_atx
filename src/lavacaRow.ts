import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { lavacaRowPlates, mansionId } from './lavacaRowPlan'
import type { Batch, V } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'

const white = 0xe9e6da,
  plaster = 0xdedbd2,
  ivory = 0xfffaec,
  stone = 0xb9b2a5,
  iron = 0x27292a
const floor = 37.78,
  balcony = 42.43
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  for (const p of [a, b, c]) g.vertex(...p, color)
  g.idx.push(i, i + 1, i + 2)
}

// The principal hipped roof barely shows from a street view. Its muted
// planes keep the modest ridge visible from the upper streets.
function hip(g: Batch, u: number, v: number, w: number, l: number, y: number, top: number) {
  const at = (x: number, z: number, h: number): V => {
    const [X, Z] = avenue(x + u, z + v)
    return [X, h, Z]
  }
  const a = at(-w / 2, -l / 2, y),
    b = at(-w / 2, l / 2, y),
    c = at(w / 2, l / 2, y),
    d = at(w / 2, -l / 2, y)
  const h = Math.max(0.18, (l - w) * 0.5)
  const p = at(0, -h, top),
    q = at(0, h, top)
  g.quad(a, b, q, p, 0x807e76)
  g.quad(c, d, p, q, 0x706e65)
  triangle(g, b, c, q, 0x767571)
  triangle(g, d, a, p, 0x928e82)
}

function sash(f: Face, t: number, y: number, h: number, near: boolean, shutters: boolean, story: number) {
  const w = h * 0.458
  if (near) {
    f.plate(stone, t, y, 0.018, w + 0.18, h + 0.18)
    f.plate(ivory, t, y, 0.035, w + 0.116, h + 0.134)
  } else if (shutters) f.plate(iron, t, y, 0.024, w * 1.93, h + 0.11)
  f.plate(0x435154, t, y, 0.05, w, h)
  windowBand(f.g, 2, story, Math.round(t * 4))
  if (!near) return
  if (shutters)
    for (const s of [-1, 1]) {
      const x = t + s * (w * 0.733 + 0.137)
      f.plate(iron, x, y, 0.075, w * 0.435, h + 0.169)
      f.plate(0x363638, x, y, 0.089, w * 0.32, h * 0.851)
    }
  f.plate(white, t, y, 0.091, 0.035, h)
  for (const k of [-1, 0, 1]) f.plate(white, t, y + (k * h) / 4, 0.089, w, k === 0 ? 0.071 : 0.028)
  f.plate(ivory, t, y - h / 2 - 0.073, 0.124, w + 0.278, 0.089)
}

function masonry(f: Face, low: number, high: number, near: boolean, paint: number) {
  const { m, length: w, g } = f
  f.plate(paint, m, (low + high) / 2, 0, w, high - low)
  g.uv.splice(
    -8,
    8,
    1000,
    low / 0.083,
    1000 + w / 0.258,
    low / 0.083,
    1000 + w / 0.258,
    high / 0.083,
    1000,
    high / 0.083
  )
  f.plate(white, m, high - 0.28, 0.039, w, 0.552)
  if (near) {
    f.plate(stone, m, high - 0.57, 0.086, w, 0.074)
    f.plate(ivory, m, high - 0.12, 0.129, w, 0.152)
  }
}

// Shaded alternating strips suggest fluting without adding a cylinder
// per groove. The tapered shafts share a simple Ionic capital profile.
function column(f: Face, t: number, near: boolean) {
  const { g } = f
  const n = near ? 24 : 8,
    start = g.pos.length / 3
  for (let j = 0; j < n; j++) {
    const angle = (j * 2 * Math.PI) / n
    const point = (y: number, r: number) =>
      g.vertex(
        ...f.at(t + Math.cos(angle) * r, y, -0.605 + Math.sin(angle) * r),
        ivory,
        0,
        0,
        near && j % 2 === 1 ? 0.68 : 1
      )
    point(floor + 0.226, 0.493)
    point(46.73, 0.394)
    const i = start + j * 2,
      k = start + ((j + 1) % n) * 2
    g.idx.push(i, k, k + 1, i, k + 1, i + 1)
  }
  f.box(white, t, floor + 0.122, -0.605, 1.12, 0.244, 1.12)
  f.box(white, t, 46.847, -0.605, 1.211, 0.333, 1.02)
  if (!near) return
  g.cyl(white, ...f.at(t, floor + 0.294, -0.605), 0.546, 0.114, 0, 0, 8)
  for (const side of [-1, 1]) {
    const x = t + side * 0.449,
      y = 46.774
    for (let j = 0; j < 8; j++) {
      const edge = (k: number) =>
        f.at(x + 0.223 * Math.cos((k * Math.PI) / 4), y + 0.219 * Math.sin((k * Math.PI) / 4), -0.081)
      triangle(g, f.at(x, y, -0.066), edge(j), edge(j + 1), white)
    }
    f.plate(stone, x, y, -0.061, 0.176, 0.163)
    f.plate(ivory, x, y, -0.056, 0.091, 0.087)
  }
}

function lattice(f: Face, a: number, b: number, y: number, near: boolean) {
  const d = -0.976
  for (const h of [0.141, 0.995]) f.plate(white, (a + b) / 2, y + h, d, b - a, 0.061)
  const n = Math.ceil((b - a) / (near ? 0.344 : 1.96)),
    pitch = (b - a) / n
  for (let i = 0; i < n; i++) {
    const center = a + (i + 0.5) * pitch
    for (const s of [-1, 1]) {
      const x = center + s * pitch * 0.5,
        X = center - s * pitch * 0.5
      f.g.quad(
        f.at(x - 0.022, y + 0.149, d),
        f.at(x + 0.022, y + 0.149, d),
        f.at(X + 0.022, y + 0.988, d),
        f.at(X - 0.022, y + 0.988, d),
        white
      )
    }
  }
}

// Original simplified cloth shapes. Edge bends align both flags with
// one light breeze. Tiny painted details are omitted at game distance.
function banner(f: Face, t: number, texas: boolean, near: boolean) {
  const { g } = f,
    navy = 0x243751,
    red = 0xb94a43
  const pt = (a: number, b: number): V => {
    return f.at(
      t - 0.32 * b + b * 0.114 * Math.sin(6 * a + 2 * b),
      45 + 0.552 * a - b * 1.93,
      -2.31 + 4.02 * (1 - 0.31 * a) - 0.4 * b
    )
  }
  const panel = (a: number, b: number, A: number, B: number, c: number) => {
    const count = near && A - a > 0.25 ? 4 : 1
    for (let i = 0; i < count; i++) {
      const x = a + (i * (A - a)) / count,
        X = x + (A - a) / count
      g.quad(pt(x, b), pt(X, b), pt(X, B), pt(x, B), c)
    }
  }
  f.box(0xe1dbbe, t, 45.89, -0.3, 0.068, 0.068, 4.396, 0.417)
  if (texas) {
    panel(0, 0, 1, 0.345, navy)
    panel(0, 0.345, 0.5, 1, red)
    panel(0.5, 0.345, 1, 1, white)
    if (near) {
      const mid = pt(0.5, 0.171)
      const edge = (i: number): V => {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 0.067 : 0.16
        return [mid[0] + 0.021, mid[1] + Math.cos(a) * r, mid[2] + Math.sin(a) * r]
      }
      for (let i = 0; i < 10; i++)
        triangle(g, [mid[0] + 0.03, mid[1], mid[2]], edge(i), edge(i + 1), ivory)
    }
  } else {
    const n = near ? 13 : 7
    for (let i = 0; i < n; i++)
      panel(i / n, i < n * 0.53 ? 0.452 : 0, (i + 1) / n, 1, i % 2 === 0 ? red : white)
    panel(0, 0, Math.ceil(n * 0.53) / n, 0.452, navy)
  }
}

function portico(
  f: Face,
  low: number,
  top: number,
  near: boolean,
  ground: (x: number, z: number) => number
) {
  const { g, length: w, m } = f
  const inset = 3.668
  const [x, , z] = f.at(0, 0, -inset),
    [X, , Z] = f.at(w, 0, -inset)
  const wallFace = wall(g, [x, z], [X, Z], 0)
  masonry(wallFace, floor, top, near, 0xc1bdb1)
  const pitch = (w - 1.374) / 5
  const width = pitch - 1.16
  for (let j = 0; j < 5; j++) {
    const t = 0.687 + (j + 0.5) * pitch
    if (j === 2) {
      wallFace.plate(stone, m, floor + 1.591, 0.064, 2.46, 3.179)
      wallFace.plate(white, m, floor + 1.536, 0.089, 2.199, 3.071)
      wallFace.plate(0x8c8171, m, floor + 1.463, 0.119, 1.413, 2.932)
      wallFace.plate(white, m, floor + 1.431, 0.138, 1.211, 2.851)
      wallFace.plate(white, m, floor + 3.317, 0.135, 2.882, 0.265)
      sash(wallFace, t, balcony + 1.55, 2.742, near, false, 1)
    } else {
      sash(wallFace, t, floor + 1.619, 2.585, near, true, 0)
      sash(wallFace, t, balcony + 1.619, 2.585, near, true, 1)
    }
  }
  // Porch and shallow steps stay inside the registered perimeter.
  const steps = near ? 6 : 3,
    h = 0.972 / steps
  for (const sign of [-1, 1]) {
    const span = (w - width) / 2
    f.box(
      white,
      m + (sign * (width + span)) / 2,
      (low + floor) / 2,
      -inset / 2,
      span,
      floor - low,
      inset + 0.012
    )
    f.plate(stone, m + (sign * (width + span)) / 2, floor - 0.118, 0.022, span, 0.043)
    lattice(f, sign < 0 ? 0.65 : m + width / 2, sign < 0 ? m - width / 2 : w - 0.65, floor, near)
  }
  for (let j = 0; j < steps; j++) {
    const height = floor - (steps - j - 1) * h
    const run = 1.743 / steps
    f.box(0xc5b7a7, m, (height + low) / 2, -(j + 0.5) * run, width, height - low, run)
  }
  f.box(white, m, (floor + low) / 2, -(inset + 1.743) / 2, width, floor - low, inset - 1.743 + 0.025)
  f.box(white, m, balcony - 0.156, -(inset + 0.717) / 2, w, 0.312, inset - 0.703)
  lattice(f, 0.65, w - 0.65, balcony, near)
  for (let i = 0; i < 6; i++) column(f, 0.687 + i * pitch, near)
  for (const [height, r, d, c] of [
    [47.49, 1.064, 0.033, plaster],
    [47.084, 0.095, 0.107, ivory],
    [47.882, 0.114, 0.179, white],
    [48.077, 0.149, 0.322, ivory],
    [48.224, 0.118, 0.228, white],
  ]) {
    f.box(c, m, height, (d - inset) / 2, w + Math.max(0, d * 2), r, d + inset)
  }
  if (near) {
    for (let j = 0; j < 77; j++) f.plate(stone, ((j + 0.5) * w) / 77, 47.976, 0.201, 0.091, 0.103)
    for (const level of [balcony - 0.313, 46.96]) {
      f.box(iron, m, level - 0.196, -2.299, 0.033, 0.452, 0.033)
      f.box(iron, m, level - 0.559, -2.299, 0.253, 0.366, 0.253)
      f.plate(0xdcbf87, m, level - 0.571, -2.165, 0.161, 0.23)
    }
    for (const s of [-1, 1]) {
      const t = m + s * (pitch / 2 + 0.961)
      g.cyl(stone, ...f.at(t, floor + 0.213, -0.29), 0.272, 0.427, 0, 0, 7)
      g.oval(0x43542b, ...f.at(t, floor + 0.529, -0.29), 0.374, 0.238, 0.371, 0, 0, 0, true)
    }
    for (let j = 0; j < 16; j++) {
      const x = ((j + 0.5) * w) / 16
      if (Math.abs(x - m) < width / 2 + 0.624) continue
      const [a, , b] = f.at(x, 0, 0.557)
      g.oval(j % 2 ? 0x415035 : 0x536138, a, ground(a, b) + 0.187, b, 0.62, 0.382, 0.524, 0, 0, 0, true)
    }
  }
  banner(f, 0.687 + pitch * 1.52, false, near)
  banner(f, 0.687 + pitch * 3.48, true, near)
}

function side(f: Face, low: number, top: number, near: boolean, main: boolean, stories: number) {
  masonry(f, low, top, near, main ? plaster : 0xa16d54)
  const { length: w, m } = f
  if (w < 2.68) return
  const count = Math.max(1, Math.round(w / (main ? 4.031 : 3.57)))
  for (let k = 0; k < stories; k++) {
    const y = main ? top - 4.26 * k - 2.906 : top - 3.08 * k - 1.834
    if (y < low + 1.352) continue
    for (let i = 0; i < count; i++)
      sash(f, ((i + 0.5) * w) / count, y, main ? 2.213 : 1.321, near, main && stories > 1, k)
  }
  if (near && w > 9) f.box(white, m, top - 0.106, 0.042, w, 0.198, 0.315)
  if (near && main && w > 9) {
    f.plate(stone, m, top - 0.993, 0.113, w, 0.073)
    f.plate(white, m, top - 1.073, 0.09, w, 0.075)
    for (let i = 0.118; i < w; i += 0.318) f.plate(0xb6b2a7, i, top - 0.286, 0.117, 0.104, 0.138)
  }
}

function roof(g: Batch, main: boolean) {
  if (main) {
    hip(g, -216.342, 294.08, 12.05, 16.81, 48.254, 49.83)
    for (const [u, v, y] of [
      [-233.1, 287.3, 50.17],
      [-225.77, 301.84, 50.78],
    ]) {
      const [x, z] = avenue(u, v)
      g.box(white, x, (y + 47.89) / 2, z, 1.398, y - 47.89, 0.92, -0.325)
      g.box(0x986858, x, y, z, 1.573, 0.138, 1.093, -0.325)
    }
  } else {
    hip(g, -257.53, 256.17, 8.09, 7.79, 40.057, 41.32)
    hip(g, -258.094, 270.437, 7.573, 13.249, 43.447, 43.853)
    hip(g, -257.134, 271.801, 5.377, 4.947, 43.437, 46.881)
  }
}

export function lavacaRowExterior(
  b: Building,
  g: Batch,
  ground: (x: number, z: number) => number,
  near: boolean,
  probe = 0.5
) {
  const plates = lavacaRowPlates(b)
  if (!plates.length) return
  const start = g.uv.length
  const main = b.id === mansionId
  for (const [i, [p, , top]] of plates.entries()) {
    g.cap(p, top, main ? 0x8b8984 : 0x8b7b6b)
    for (const [j, a] of p.entries()) {
      let second = p[(j + 1) % p.length]
      if (main && i > 0 && j === p.length - 1) continue
      if (!main && i === 0 && j === 2) continue
      const low = Math.min(ground(...a), ground(...second)) - 0.873
      const f = wall(g, a, second, 0)
      const shared = main ? [1, 2, 5, -1][i] === j : i === 1 && j === 5
      if (shared) {
        const lower = plates[main ? i + 1 : 0][2]
        f.plate(white, f.m, (lower + top) / 2, 0, f.length, top - lower)
        continue
      }
      if (main && i === 0) {
        if (j === 3) portico(f, low, top, near, ground)
        else {
          const skip = j === 0 ? 3.668 : 0
          const [x, , z] = f.at(skip, 0, 0)
          if (j === 2) {
            const [u, , v] = f.at(f.length - 3.668, 0, 0)
            second = [u, v]
          }
          side(wall(g, [x, z], second, 0), low, top, near, true, 2)
        }
        continue
      }
      side(f, low, top, near, main, main ? (i === 3 ? 1 : 2) : i === 0 ? 1 : 2)
    }
  }
  roof(g, main)
  probeWindows(g, start, probe)
}
