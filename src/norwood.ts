import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { norwoodPlates } from './norwoodPlan'
import { windowBand, probeWindows } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const limestone = 0xd5cbb5,
  ivory = 0xeee4ce,
  pale = 0xe5dac2,
  shade = 0x9f947e,
  smoke = 0x353a3c,
  bronze = 0x42382f
function skin(f: Face, y: number, Y: number, color = limestone, brick = false) {
  f.plate(color, f.m, (Y + y) / 2, 0, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.256 : 1.14),
    scale = brick ? 0.088 : 0.55
  f.g.uv.splice(-8, 8, u, y / scale, U, y / scale, U, Y / scale, u, Y / scale)
}
// Applied piers share their back with the wall and terminate in a
// projecting sill. Three faces describe the visible profile.
function relief(f: Face, c: number, x: number, y: number, width: number, height: number, d: number) {
  f.plate(c, x, y, d, width, height)
  for (const s of [-1, 1]) {
    const u = x + (s * width) / 2,
      a = y - height / 2,
      b = y + height / 2
    f.g.quad(f.at(u, a, 0), f.at(u, a, d), f.at(u, b, d), f.at(u, b, 0), c)
  }
}
function pane(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  floor: number,
  phase: number,
  d = 0.057
) {
  f.plate(smoke, x, y, d, w, h)
  windowBand(f.g, n, floor, phase)
}
// A molding follows two slopes per half. The high return at the
// centre makes a lancet, reducing the rise makes the lobby's flat arch.
function arch(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  d: number,
  c: number,
  thickness = 0.11
) {
  for (const sign of [-1, 1]) {
    const edge = x + (sign * w) / 2,
      mid = x + sign * w * 0.326,
      rise = y + h * 0.55
    f.g.quad(
      f.at(edge, y, d),
      f.at(mid, rise, d),
      f.at(mid, rise + thickness, d),
      f.at(edge, y + thickness, d),
      c
    )
    f.g.quad(
      f.at(mid, rise, d),
      f.at(x, y + h, d),
      f.at(x, y + h + thickness, d),
      f.at(mid, rise + thickness, d),
      c
    )
  }
}
function peak(f: Face, t: number, y: number, d: number, w: number, h: number) {
  for (const s of [-1, 1]) {
    const p = f.at(t + (s * w) / 2, y, d)
    f.g.quad(
      p,
      f.at(t, y - 0.28 * h, d + 0.14),
      f.at(t, y + h, d + 0.02),
      f.at(t + s * w * 0.25, y + h * 0.23, d),
      s === 1 ? ivory : shade
    )
  }
}

function clock(f: Face, near: boolean) {
  const cx = f.m,
    cy = 72.55,
    n = near ? 36 : 24
  function at(i: number, r: number, d: number): V {
    const a = (i * 2 * Math.PI) / n
    return f.at(cx + r * Math.sin(a), cy + r * Math.cos(a), d)
  }
  const g = f.g
  for (let i = 0; i < n; i++) {
    g.quad(at(i, 1.29, 0.337), at(i + 1, 1.29, 0.337), at(i + 1, 1.46, 0.285), at(i, 1.46, 0.285), ivory)
    const k = g.pos.length / 3
    g.vertex(...at(i, 1.3, 0.32), bronze)
    g.vertex(...at(i + 1, 1.3, 0.32), bronze)
    g.vertex(...at(0, 0, 0.32), bronze)
    g.idx.push(k, k + 1, k + 2)
    if (near)
      g.quad(
        at(i, 0.916, 0.34),
        at(i + 1, 0.916, 0.34),
        at(i + 1, 0.95, 0.34),
        at(i, 0.95, 0.34),
        0xc6ad75
      )
  }
  // Radial rose tracery and Roman indices. No moving hands.
  const dial = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  for (let j = 0; j < 12; j++) {
    const k = (j * n) / 12,
      step = n / 12
    g.quad(
      at(k, 0.065, 0.36),
      at(k - step * 0.33, 0.61, 0.345),
      at(k, 0.89, 0.36),
      at(k + step * 0.33, 0.61, 0.345),
      0xb7a881
    )
    if (!near) {
      g.quad(
        at(k - 0.09, 0.98, 0.345),
        at(k + 0.09, 0.98, 0.345),
        at(k + 0.09, 1.23, 0.345),
        at(k - 0.09, 1.23, 0.345),
        ivory
      )
      continue
    }
    const letters = dial[j]
    for (let i = 0; i < letters.length; i++) {
      const x = k + (i - (letters.length - 1) * 0.5) * 0.84
      function stroke(a: number, b: number) {
        g.quad(
          at(x + a - 0.096, 1.01, 0.359),
          at(x + a + 0.096, 1.01, 0.359),
          at(x + b + 0.096, 1.239, 0.359),
          at(x + b - 0.096, 1.239, 0.359),
          ivory
        )
      }
      if (letters[i] === 'I') stroke(0, 0)
      else {
        const a = letters[i] === 'V' ? 0 : 0.29
        stroke(-a, 0.29)
        stroke(a, -0.29)
      }
    }
  }
}

function lobby(f: Face, ground: Ground, n: number, front: boolean, near: boolean) {
  const step = f.length / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      [u, , v] = f.at(x, 0, 0)
    const y = ground(u, v) - 0.16,
      entry = front && i >= 2 && i <= 4
    const w = step - 0.59,
      h = 27.15 - y
    f.plate(bronze, x, y + h * 0.5, 0.03, w + 0.09, h + 0.135)
    pane(f, x, y + h / 2, w - 0.12, h - 0.08, entry ? 2 : 3, 0, 113 + i * 3)
    if (entry) {
      f.plate(bronze, x, y + h / 2, 0.106, 0.078, h)
      f.plate(bronze, x, 26.09, 0.11, w, 0.092)
      if (near) for (const s of [-1, 1]) f.plate(0xc39e62, x + s * 0.145, y + 1.16, 0.147, 0.042, 0.66)
    }
    f.plate(shade, x, 27.66, 0.065, w, 0.87)
    arch(f, x, 27.08, w, i === 3 && front ? 0.54 : 0.21, 0.18, pale, 0.19)
    if (near) {
      for (const s of [-1, 1]) {
        const end = x + (s * w) / 2
        f.g.quad(
          f.at(end, y, 0.05),
          f.at(end, y, 0.28),
          f.at(end, 27.24, 0.28),
          f.at(end, 27.24, 0.05),
          shade
        )
        f.plate(pale, end, y + h * 0.5, 0.28, 0.084, h)
      }
      for (const j of [-1, 0, 1]) peak(f, x + j * w * 0.313, 27.64, 0.126, 0.42, 0.36)
    }
  }
  f.box(pale, f.m, 28.055, 0.112, f.length, 0.17, 0.368)
  if (front) {
    f.box(ivory, f.m, 27.87, 0.266, 0.52, 0.85, 0.43)
    peak(f, f.m, 28.27, 0.423, 0.55, 0.37)
  }
}

// Seven bays on Seventh and eight along the alley. Group each trio
// of panes in one reflective quad. The stone dividers run continuously.
function shaft(f: Face, ground: Ground, n: number, side: number, near: boolean) {
  const front = side === 1,
    buried = side === 0 || side === 3
  const step = f.length / n,
    base = buried
      ? 39.15
      : Math.min(
          ...[0, f.length].map((t) => {
            const [x, , z] = f.at(t, 0, 0)
            return ground(x, z)
          })
        ) - 1
  skin(f, base, 68.35)
  if (!buried) lobby(f, ground, n, front, near)
  const sill = buried ? 39.15 : 28.11
  const phase = side * 99 + 82
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      w = step - 0.41
    f.plate(0xb9ad97, x, (sill + 68.29) / 2, 0.022, w, 68.29 - sill)
    for (let r = buried ? 4 : 1; r <= 12; r++) {
      const y = 28.01 + (r - 0.5) * 3.313
      pane(f, x, y, w - 0.04, r === 12 ? 2.43 : 2.17, 3, r, phase + i * 3)
    }
    for (const s of [-1, 1])
      f.plate(pale, x + (s * w) / 6, (sill + 68.34) / 2, 0.118, 0.116, 68.34 - sill)
    f.plate(shade, x, 64.38, 0.119, w, 0.735)
    if (near || front) {
      arch(f, x, 67.07, w, 0.39, 0.2, ivory, 0.16)
      for (const j of [-1, 0, 1]) {
        const t = x + (j * w) / 3
        peak(f, t, 64.24, 0.144, 0.42, 0.397)
        if (near && !buried) {
          f.plate(shade, t, 31.23, 0.145, 0.91, 0.764)
          arch(f, t, 31.09, 0.758, 0.228, 0.166, pale)
          arch(f, t, 31.13, 0.758, -0.228, 0.166, pale, -0.105)
          f.plate(ivory, t, 31.06, 0.174, 0.114, 0.442)
        }
      }
    }
  }
  f.plate(pale, f.m, 67.89, 0.13, f.length, 0.58)
  for (let k = 0; k <= n; k++) {
    const t = k * step,
      h = 68.7 - base
    if (near) relief(f, pale, t, base + h / 2, 0.407, h, 0.284)
    else f.plate(pale, t, base + h / 2, 0.265, 0.404, h)
    f.plate(ivory, t, (68.9 + sill) / 2, 0.302, 0.21, 68.9 - sill)
    peak(f, t, 68.75, 0.28, 0.473, 0.73)
    if (!buried) {
      f.plate(0x786e61, t, (base + 24.7) / 2, 0.331, 0.519, 24.7 - base)
      if (near) {
        relief(f, ivory, t, 29.86, 0.25, 3.93, 0.422)
        peak(f, t, 31.74, 0.399, 0.34, 0.764)
        peak(f, t, 27.96, 0.399, 0.34, -0.71)
      }
    }
  }
  if (near && side === 2) {
    // A light, dark-metal stair against the fifth and sixth bays.
    const left = step * 4 + 0.068,
      w = step * 2 - 0.136
    for (let i = 0; i < 10; i++) {
      const y = 30.87 + i * 3.313,
        s = i % 2 === 0 ? 1 : -1
      f.box(iron, left + w / 2, y, 0.558, w, 0.147, 0.995)
      f.plate(iron, left + w / 2, y + 0.94, 1.06, w, 0.068)
      for (let j = 0; j <= 8; j++) f.plate(iron, left + (w * j) / 8, y + 0.49, 1.06, 0.04, 0.948)
      const l = left + w / 2 - s * 1.8,
        r = l + s * 3.6
      f.g.quad(
        f.at(l, y, 0.97),
        f.at(r, y + 3.313, 0.97),
        f.at(r, y + 3.475, 0.97),
        f.at(l, y + 0.162, 0.97),
        iron
      )
    }
  }
}
const iron = 0x4e514e
function crown(f: Face, index: number, edge: number, y: number, Y: number, near: boolean) {
  skin(f, y, Y, pale)
  if (index === 8) return
  const n =
    index === 5
      ? edge === 5 || edge === 11
        ? 3
        : edge === 2 || edge === 8
          ? 4
          : 2
      : Math.max(1, Math.round(f.length / 3.39))
  const step = f.length / n,
    h = Y - y
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * step,
      w = step - 0.425
    if (index === 7) {
      pane(f, x, y + h * 0.45, w, h * 0.58, 3, 15, 601 + i * 3 + edge * 12)
      for (const d of [-1, 0, 1]) arch(f, x + (d * w) / 3, y + h * 0.56, w / 3, 0.495, 0.123, ivory)
      continue
    }
    const hwin = index === 5 ? 2.57 : 2.77
    pane(f, x, y + 0.21 + hwin * 0.5, w, hwin, 3, index === 5 ? 13 : 14, 312 + edge * 17 + i * 3)
    for (const s of [-1, 1])
      f.plate(ivory, x + (s * w) / 6, y + hwin / 2 + 0.2, 0.135, 0.121, hwin + 0.25)
    if (near || edge === 5)
      for (const d of [-1, 0, 1])
        arch(f, x + (d * w) / 3, y + hwin - 0.29, w / 3, 0.598, 0.195, ivory, 0.143)
    f.plate(shade, x, Y - 0.61, 0.084, w, 0.4)
  }
  for (let k = 0; k <= n; k++) {
    f.plate(ivory, k * step, y + h / 2, 0.204, 0.34, h + 0.23)
    if (index !== 7) peak(f, k * step, Y + 0.11, 0.24, 0.437, 0.69)
  }
  if (index === 5 && edge === 5) clock(f, near)
}

function eighth(f: Face, ground: Ground, y: number, near: boolean) {
  skin(f, y, 37.55, 0xe3dbc6)
  // Keep the cornices level. The brick base changes height with the hill.
  const n = Math.max(1, Math.round(f.length / 4.32)),
    step = f.length / n
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) * step,
      w = step - 0.56,
      [x, , z] = f.at(t, 0, 0),
      low = ground(x, z) + 0.18
    f.plate(0x966a50, t, (low + y) / 2, 0.026, step, low - y)
    f.plate(bronze, t, (33.15 + low) / 2, 0.039, w + 0.12, 33.32 - low)
    pane(f, t, (33.15 + low) / 2, w, 33.15 - low, 3, 0, 455 + j * 3)
    pane(f, t, 35.17, w, 2.02, 3, 1, 455 + j * 3)
    if (near) {
      for (const s of [-1, 1]) {
        f.plate(bronze, t + (s * w) / 6, (33.15 + low) / 2, 0.087, 0.068, 33.15 - low)
        f.plate(bronze, t + (s * w) / 6, 35.17, 0.09, 0.068, 2.02)
      }
      f.plate(bronze, t, 32.56, 0.098, w, 0.067)
      f.plate(pale, t, 34.08, 0.175, w + 0.23, 0.167)
    }
  }
  f.plate(shade, f.m, 33.29, 0.044, f.length, 0.084)
  f.box(ivory, f.m, 33.44, 0.074, f.length, 0.18, 0.33)
  f.plate(shade, f.m, 37.07, 0.056, f.length, 0.083)
  f.box(pale, f.m, 37.43, 0.083, f.length, 0.224, 0.291)
}
function motoramp(f: Face, ground: Ground, y: number, Y: number, near: boolean, south: boolean) {
  skin(f, y, Y, 0xc4b9a4)
  const n = Math.max(1, Math.round(f.length / 4.76)),
    step = f.length / n
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) * step,
      w = step - 0.71,
      [x, , z] = f.at(t, 0, 0),
      low = ground(x, z) - 0.19
    const spring = Math.max(27.2, low + 2.14),
      span = spring - low,
      rise = Math.min(1.49, w * 0.309)
    f.plate(bronze, t, low + span / 2, 0.045, w + 0.084, span + 0.054)
    pane(f, t, low + span / 2, w - 0.096, span - 0.071, 3, 0, 522 + j * 3)
    // Segmental limestone arches with a dark reveal and a deep key.
    const count = near ? 9 : 5
    function edge(k: number) {
      const a = (k / count - 0.5) * Math.PI
      return [t + (Math.sin(a) * w) / 2, spring + rise * Math.cos(a)]
    }
    for (let k = 0; k < count; k++) {
      const [a, h] = edge(k),
        [r, H] = edge(k + 1)
      f.g.quad(
        f.at(a, spring - 0.015, 0.065),
        f.at(r, spring - 0.015, 0.065),
        f.at(r, H, 0.065),
        f.at(a, h, 0.065),
        0x3e403d
      )
      f.g.quad(
        f.at(a, h, 0.216),
        f.at(r, H, 0.216),
        f.at(r, H + 0.326, 0.216),
        f.at(a, h + 0.326, 0.216),
        k % 2 ? ivory : pale
      )
    }
    if (near) {
      relief(f, ivory, t, spring + rise + 0.118, 0.317, 0.488, 0.326)
      for (const s of [-1, 1]) {
        relief(f, pale, t + s * (w / 2 + 0.159), low + span / 2, 0.34, span + 0.041, 0.229)
        f.plate(ivory, t + s * (w / 2 + 0.159), spring, 0.268, 0.494, 0.164)
      }
    }
    for (let k = 0; k < 3; k++) {
      const level = 31.02 + k * 2.98
      if (level - 1.13 < spring + rise + 0.37) continue
      const width = w - 0.17
      f.plate(0x514e46, t, level, 0.043, width, 1.671)
      f.plate(0x30312e, t, level + 0.191, 0.063, width, 0.996)
      if (near) {
        for (const s of [-1, 1]) f.plate(shade, t + (s * width) / 6, level, 0.09, 0.087, 1.653)
        f.plate(pale, t, level - 0.845, 0.069, width + 0.076, 0.104)
      }
    }
  }
  f.box(pale, f.m, Y - 0.18, 0.043, f.length, 0.289, 0.319)
  if (south) f.box(ivory, f.m, 29.34, 0.088, f.length, 0.191, 0.375)
}

export function norwoodExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  const start = g.uv.length
  for (const [i, [p, y, Y]] of norwoodPlates(b).entries()) {
    g.cap(p, Y, i === 7 ? 0x86857e : i >= 5 ? 0x908675 : 0x929186)
    if (i === 6) {
      // Low metal hips run behind the parapet up to the top lantern.
      const inner = wall(g, p[0], p[1], 0)
      const ridge = p.map((_, j) =>
        inner.at(j === 0 || j === 3 ? 1.04 : inner.length - 1.04, 79.64, j < 2 ? -1 : -9.55)
      )
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4
        g.quad([p[j][0], Y, p[j][1]], [p[k][0], Y, p[k][1]], ridge[k], ridge[j], 0x736f63)
      }
      g.cap(
        ridge.map(([x, , z]): Point => [x, z]),
        79.64,
        0x767266
      )
    }
    if (i === 3) {
      for (const [side, [a, d]] of [
        [0, 1],
        [1, 2],
        [2, 7],
        [7, 0],
      ].entries())
        shaft(wall(g, p[a], p[d], 0), ground, side % 2 ? 7 : 8, side, near)
      continue
    }
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        d = p[(j + 1) % p.length],
        f = wall(g, a, d, 0)
      const base = y ?? Math.min(ground(...a), ground(...d)) - 0.91
      if (i === 0) {
        if (j > 0) eighth(f, ground, base, near)
      } else if (i === 1) {
        if (j === 5) motoramp(f, ground, base, Y, near, false)
        else skin(f, j === 0 ? 39.15 : j === 4 ? 37.55 : base, Y)
      } else if (i === 2) {
        if (j <= 1) motoramp(f, ground, base, Y, near, j === 1)
        else if (j === 4) skin(f, base, Y)
      } else if (i === 4) {
        skin(f, base, Y, 0xbab2a1)
        const n = Math.round(f.length / 4.2),
          step = f.length / n
        for (let k = 0; k < n; k++) {
          for (let r = 0; r < 2; r++) {
            const t = (k + 0.5) * step,
              h = 40.58 + r * 2.98
            f.plate(0x41433e, t, h, 0.04, step - 0.425, 1.58)
            if (near) f.plate(shade, t, h - 0.41, 0.098, step - 0.415, 0.051)
          }
        }
        f.plate(pale, f.m, Y - 0.14, 0.059, f.length, 0.175)
      } else if (i === 9) skin(f, base, Y, 0x918b7b)
      else crown(f, i, j, base, Y, near)
    }
  }
  probeWindows(g, start, probe)
}
