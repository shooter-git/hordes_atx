import { inAvenue } from './avenuePlan'
import { rail, type Face } from './frontage'
import { at, face, stone, windows, iron, steel, slate, cream, glass, type Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { cutRoof } from './ninthNorth'
import { height } from './ninthNorthPlan'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import type { Building, Point } from './world'
import {
  office,
  venues,
  approaches,
  landings,
  westSixthHillWestPlates,
  fittedTop,
  isFitted,
  roofStrips,
} from './westSixthHillWestPlan'

const ivory = 0xe7deca,
  grout = 0xb1a68e,
  bronze = 0x594f3c,
  trim = 0xeee7d9
function reveal(f: Face, t: number, w: number, y: number, Y: number) {
  const h = Y - y
  f.plate(grout, t, y + h / 2, 0.012, w, h)
  f.plate(0xded5c1, t, y + h / 2 - 0.019, 0.024, w - 0.11, h - 0.12)
  f.box(trim, t, y + 0.012, 0.044, w, 0.059, 0.103)
}
function entry(f: Face, t: number, y: number, w: number, h: number, d: number, c: number) {
  windows(f, glass, t, w, y, y + h, d, 2)
  for (const side of [-1, 1]) {
    f.box(c, t + (side * w) / 2, y + h / 2, d + 0.034, 0.067, h, 0.085)
    f.box(c, t + side * 0.023, y + h / 2, d + 0.033, 0.045, h, 0.067)
    f.box(0xdad5c5, t + side * 0.094, y + 1.11, d + 0.105, 0.027, 0.57, 0.038)
    for (const q of [0.88, 1.34]) f.box(steel, t + side * 0.094, y + q, d + 0.064, 0.027, 0.029, 0.081)
  }
  for (const q of [0.075, h]) f.box(c, t, y + q, d + 0.045, w + 0.06, q === h ? 0.074 : 0.14, 0.094)
}
function officeFront(g: Batch, body: Point[], near: boolean, light?: Batch) {
  const s = approaches[0],
    base = s.top
  const [l, n, r, b] = landings[office]
  const box = (c: number, u: number, v: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, h - 0.9), w, 1.8, d, -0.306)
  box(0xaba08c, (l + r) / 2, (n + b) / 2, r - l, b - n, base)
  for (const [u, U] of [
    [l, s.u - s.w / 2],
    [s.u + s.w / 2, r],
  ]) {
    g.box(grout, ...at((u + U) / 2, n, base + 0.065), U - u, 0.13, 0.17, -0.306)
    const end = u === l ? l : r
    g.box(grout, ...at(end, (b + n) / 2, base + 0.065), 0.17, 0.13, b - n, -0.306)
  }
  for (let i = 0; i < s.n; i++) {
    const d = s.run / s.n,
      h = height(s, i)
    box(0x958779, s.u, n - (i + 0.5) * d, s.w, d, h)
    for (const sign of [-1, 1])
      g.box(grout, ...at(s.u + (sign * s.w) / 2, n - (i + 0.5) * d, h + 0.062), 0.124, 0.124, d, -0.306)
    if (near) g.box(0xc6bda9, ...at(s.u, n - (i + 1) * d, h - 0.025), s.w + 0.01, 0.052, 0.05, -0.306)
  }
  for (const i of [0, 1, 3, 4, 5]) {
    const f = face(g, body, i),
      L = f.length
    for (const [h, w, d, c] of [
      [20.13, 0.072, 0.13, grout],
      [20.23, 0.083, 0.16, trim],
      [20.45, 0.28, 0.065, ivory],
      [21.16, 0.145, 0.19, trim],
    ]) {
      f.box(c, f.m, h, d * 0.38, L + d, w, d)
    }
    f.plate(ivory, f.m, 20.83, 0.031, L, 0.56)
    if (i === 5) {
      const t = inAvenue(...body[i])[0] - s.u
      for (const q of [2.15, L - 2.15]) {
        for (const [y, Y] of [
          [14.77, 17.13],
          [17.18, 18.58],
          [18.63, 20.04],
        ])
          reveal(f, q, 2.56, y, Y)
      }
      if (near) lettering(f, '711 W 7TH', L - 2.15, 17.89, 0.054, 0.15, bronze)
      for (let k = -1; k <= 1; k++) {
        const u = t + k * 1.69
        windows(f, 0x30404a, u, 1.69, 17.04, 20.12, 0.053, 1, 1, 7 + k)
        if (k === 0) entry(f, t, base, 1.66, 2.6, 0.048, 0xb5b3a8)
        else windows(f, glass, u, 1.69, base, 17.04, 0.053, 1)
        if (near) {
          f.box(0x9e9e95, u, 17.02, 0.109, 1.7, 0.105, 0.159)
          if (light) f.plate(0xffdea2, u, 18.76, 0.061, 1.53, 0.062, light)
        }
      }
      for (let j = -1.5; j <= 1.5; j++) f.box(0xb5b5aa, t + j * 1.69, 17.27, 0.102, 0.094, 5.76, 0.15)
    } else {
      if (i === 0 || i === 4) {
        const q = i === 0 ? 2.02 : L - 2.02
        reveal(f, q, 2.65, 14.79, 17.25)
        reveal(f, q, 2.65, 17.86, 20.03)
      }
      if (i === 3) continue
      for (const x of [5.02, 7.12, 11.04, 13.15, 15.25]) {
        const t = i === 4 ? L - x : x
        if (t > L - 0.78 || t < 0.78) continue
        for (const h of [14.91, 17.94]) {
          f.plate(0x544e45, t, h + 0.97, 0.027, 1.41, 2.11)
          windows(f, glass, t, 1.25, h, h + 1.94, 0.046, 1)
          if (near) f.box(trim, t, h - 0.034, 0.064, 1.46, 0.063, 0.187)
        }
      }
    }
    if (near) for (const x of [1.36, f.m, L - 1.36]) f.plate(bronze, x, 20.51, 0.083, 0.159, 0.094)
  }
}

const addresses = ['720', '718', '716', '710', '706', '706', '706']
// Who holds the bar license at each number, December 2026. The strips in
// between belong to the same houses. Plain letters, no logos.
const names = ['GREEN LIGHT SOCIAL', 'MARFA LIGHTS', 'TRAVIS COUNTY COUNTRY CLUB', 'THE RANCH', '', 'MEDUSA', '']
const colors = [0x985a45, 0xd3c3a7, 0x9f5941, 0x8e4f38, 0x644139, 0xa49783, 0x8a7865]
const accent = [0x295044, 0x4e5960, 0x674135, 0x694335, 0x463938, 0x3e484a, 0x505d62]
function porch(f: Face, y: number, Y: number, i: number, near: boolean, light?: Batch) {
  const L = f.length,
    n = Math.ceil(L / 3.8),
    c = accent[i],
    canvas = i === 2 || i === 3
  for (const t of [0.19, 1.01]) f.box(iron, f.m, y + t, -0.156, L, 0.074, 0.079)
  for (let j = 0; j <= n; j++) {
    const t = 0.18 + ((L - 0.36) * j) / n
    f.box(iron, t, (Y + y) / 2, -0.19, 0.137, Y - y, 0.139)
    if (near && canvas) {
      for (const s of [-1, 1]) {
        if ((!j && s === -1) || (j === n && s === 1)) continue
        for (const [dy, w] of [
          [0, 0.27],
          [Y - y - 0.37, 0.53],
        ]) {
          const D = dy ? 0 : 1.06
          const h = dy ? y + 1.06 : y
          const H = dy ? y + dy : y + D
          for (let k = 0; k < 6; k++) {
            const x = (a: number, b: number) =>
              f.at(t + s * (0.07 + (a * b) / 6), b === w ? H : h, -0.17 + (a % 2) * 0.082)
            f.g.quad(x(k, 0.124), x(k + 1, 0.124), x(k + 1, w), x(k, w), k % 2 ? 0xd7c6aa : 0xefe5d4)
          }
        }
      }
    }
  }
  if (near) {
    const count = Math.ceil(L / 0.138)
    for (let k = 1; k < count; k++) f.plate(iron, (k * L) / count, y + 0.6, -0.15, 0.026, 0.82)
    for (let j = 0; j < n; j++) {
      const w = (L - 0.36) / n
      for (let k = 1; k <= 8; k++) {
        const t = 0.18 + (j + k / 9) * w,
          h = Y - 0.52 - 0.37 * Math.sin((Math.PI * k) / 9)
        f.plate(iron, t, h + 0.073, -0.32, 0.018, 0.136)
        f.plate(0xffc578, t, h, -0.319, 0.066, 0.087, light)
      }
      f.box(c, 0.18 + (j + 0.5) * w, Y - 0.38, -0.16, w, 0.136, 0.12)
    }
  }
}
function frontage(f: Face, i: number, y: number, Y: number, near: boolean, light?: Batch) {
  const m = f.m,
    L = f.length,
    c = accent[i],
    n = L > 8 ? 3 : 2
  const w = (L - 0.64) / n,
    lintel = Math.min(y + 3.29, Y - 0.93)
  f.box(c, m, lintel, -0.015, L, 0.24, 0.36)
  const entrance = i === 0 ? 1 : i === 1 ? 2 : i === 2 ? 0 : i === 3 ? 1 : i === 5 ? 1 : -1
  for (let j = 0; j < n; j++) {
    const t = 0.32 + w * (j + 0.5)
    f.plate(iron, t, (lintel + y) / 2, 0.041, w - 0.28, lintel - y)
    if (j === entrance) {
      entry(f, t, y, Math.min(1.79, w - 0.43), 2.47, 0.071, iron)
      if (lintel - y > 2.88) windows(f, glass, t, w - 0.45, y + 2.54, lintel - 0.18, 0.062, 3)
      if (near) lettering(f, addresses[i], t, y + 2.74, 0.085, 0.209, cream, light)
    } else {
      windows(f, 0x374448, t, w - 0.4, y + 0.59, lintel - 0.19, 0.067, 3)
      f.box(0x88715e, t, y + 0.54, 0.093, w - 0.26, 0.116, 0.251)
      if (near) {
        for (const s of [-1, 1])
          f.box(
            iron,
            t + (s * (w - 0.4)) / 6,
            (y + lintel + 0.4) / 2,
            0.101,
            0.041,
            lintel - y - 0.77,
            0.086
          )
        f.box(iron, t, lintel - 0.68, 0.098, w - 0.38, 0.056, 0.064)
        if (light) f.plate(0xffb86d, t, lintel - 0.39, 0.081, w - 0.55, 0.048, light)
      }
    }
  }
  f.box(c, m, Y - 0.172, 0.012, L, 0.327, 0.293)
  if (!near) return
  for (let j = 0; j <= n; j++) {
    const t = 0.32 + w * j
    f.box(iron, t, y + 2.32, 0.15, 0.103, 0.36, 0.12)
    f.box(iron, t, y + 2.52, 0.24, 0.25, 0.063, 0.32)
    f.plate(0xffde91, t, y + 2.377, 0.302, 0.144, 0.224, light)
  }
  if (entrance !== -1) {
    const d = i === 5 ? 0.73 : 0.98
    f.box(c, m, lintel + 0.173, d * 0.5, L - 0.52, 0.123, d)
    f.box(c, m, lintel + 0.044, d, L - 0.51, 0.25, 0.092)
    f.plate(0xe1c089, m, lintel - 0.026, d + 0.052, L - 0.6, 0.024)
    // The name stands on the front edge of the canopy.
    const size = Math.min(0.37, (L - 1.3) / names[i].length),
      board = size * names[i].length + 0.42
    f.box(c, m, lintel + 0.235 + size * 0.8, d + 0.02, board, size * 1.6, 0.07)
    lettering(f, names[i], m, lintel + 0.235 + size * 0.8, d + 0.062, size, cream, light)
    for (let j = 0; j <= n; j++)
      f.box(iron, 0.32 + j * w, lintel + 0.378, d * 0.5, 0.027, 0.039, d * 1.073, -0.383)
  }
}

export function westSixthHillWest(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id, p } = b
  if (id !== office && id !== venues) return
  const start = g.uv.length,
    low = Math.min(...p.map((q) => ground(...q))) - 0.9
  const plates = westSixthHillWestPlates(b)
  for (const [ring, base, h] of plates) {
    const unit = id === venues && base !== null && h - base > 0.6
    const cover = base !== null && !unit
    const k = roofStrips.findIndex(
      ([u]) => u > ring.reduce((s, q) => s + inAvenue(...q)[0], 0) / ring.length
    )
    const paint = id === office ? ivory : unit ? 0xb3afa5 : cover ? accent[k] : colors[k]
    const color = id === office ? 0xcac7bb : unit ? 0xb4b4ac : h < 18.6 ? 0x8b7e70 : 0x93918b
    if (base === null && isFitted(id, h)) {
      if (id === office) cutRoof(g, ring, [], ([, v]) => fittedTop(id, v), h, color, paint, paint)
      else {
        // This pitch meets the neighbouring flat cap directly. Projecting
        // verge boards would cross the party wall and shadow that roof.
        const start = g.pos.length
        g.cap(ring, h, color)
        for (const [i, [x, z]] of ring.entries()) {
          const [X, Z] = ring[(i + 1) % ring.length]
          const y = fittedTop(id, inAvenue(x, z)[1]),
            Y = fittedTop(id, inAvenue(X, Z)[1])
          g.pos[start + i * 3 + 1] = y
          g.quad([x, h, z], [X, h, Z], [X, Y, Z], [x, y, z], paint)
        }
      }
    } else g.cap(ring, h, color)
    if (cover) g.cap([...ring].reverse(), base!, 0x453c32)
    for (const [i, q] of ring.entries()) {
      const f = face(g, ring, i),
        L = f.length
      const [u, v] = inAvenue(...q),
        [U, V] = inAvenue(...ring[(i + 1) % ring.length])
      const front = Math.min(v, V) > 764.8,
        west = Math.max(u, U) < -810.1
      if (base === null) stone(f, paint, low, h, id === venues && k !== 1 && k < 5)
      else f.plate(paint, f.m, (base + h) / 2, 0, L, h - base)
      if (unit) {
        if (near)
          for (let j = 0; j < 9; j++) f.plate(steel, f.m, h - 0.22 - j * 0.074, 0.017, L - 0.24, 0.045)
        continue
      }
      if (id === office) {
        if (h === 18.45 && i === 1) entry(f, f.m, 13.49, 1.23, 2.25, 0.06, bronze)
        continue
      }
      if (cover) {
        const deck = plates.find(([r]) => r === ring)![2]
        if (front || west) porch(f, deck, h, k, near, light)
        else if ((v + V) / 2 < 755.1 || (Math.min(v, V) > 761.9 && Math.abs(V - v) < 0.1)) {
          f.plate(iron, f.m, (base! + deck) / 2, 0, L, base! - deck)
          windows(f, glass, f.m, L - 0.28, deck + 0.32, base! - 0.42, 0.043, Math.ceil(L / 1.3))
        } else if (Math.abs(u - U) < 0.01) {
          for (const w of [0.17, L - 0.17])
            f.box(iron, w, (base! + deck) / 2, -0.16, 0.16, base! - deck, 0.16)
        }
        continue
      }
      if (front || west) {
        const [x, , z] = f.at(f.m, 0, 0.38)
        if (front) frontage(f, k, ground(x, z) + 0.14, h, near, light)
        else {
          if (L > 5) {
            const y = ground(x, z) + 0.75
            for (let j = 0; j < 3; j++) {
              const t = ((0.5 + j) * L) / 3
              windows(f, glass, t, L / 3 - 0.55, y, y + 2.55, 0.04, 3)
              if (near) f.box(cream, t, y, 0.095, L / 3 - 0.38, 0.101, 0.247)
            }
          }
          f.box(accent[0], f.m, h - 0.21, 0.033, L, 0.361, 0.197)
          if (h === 16.45 && v < 752) {
            if (near) rail(f, f.m, h, -0.16, L, 1.06, iron)
            else {
              for (const dy of [0.17, 1.06]) f.box(iron, f.m, h + dy, -0.16, L, 0.052, 0.078)
              for (let j = 0; j <= 7; j++) f.box(iron, (j * L) / 7, h + 0.53, -0.16, 0.072, 1.06, 0.067)
            }
          }
        }
      } else if (Math.max(v, V) < 726.3 || (Math.abs(U - u) < 0.55 && Math.min(u, U) > -754.5)) {
        const [x, , z] = f.at(f.m, 0, 0.29),
          y = ground(x, z) + 0.143
        if (L > 4.3) {
          f.plate(iron, f.m, y + 1.18, 0.032, 2.48, 2.36)
          f.plate(slate, f.m, y + 1.15, 0.047, 2.31, 2.3)
          if (near) {
            for (let j = 1; j < 16; j++) f.plate(steel, f.m, y + 0.136 * j, 0.06, 2.31, 0.026)
            f.box(iron, f.m, y + 2.56, 0.212, 2.71, 0.137, 0.51)
            f.plate(0xffce83, f.m, y + 2.443, 0.31, 0.51, 0.056, light)
          }
        }
        if (near && L > 1) f.box(steel, 0.31, (y + h) / 2, 0.066, 0.107, h - y, 0.121)
        if (h > 21 && L > 2)
          windows(f, glass, f.m, L - 0.82, h - 2.63, h - 0.83, 0.043, Math.ceil(L / 1.27))
      }
    }
  }
  if (id === office) officeFront(g, plates[0][0], near, light)
  probeWindows(g, start, probe)
}
