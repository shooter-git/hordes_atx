import type { Building, Point } from './world'
import type { Batch } from './mesh'
import { wall, type Face } from './frontage'
import { avenue as a } from './avenuePlan'
import { face, stone, at, windows, type Ground } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import { houseTrim, stairs, cutRoof } from './ninthNorth'
import type { Cut } from './roofPlanes'
import {
  isWestNinthNorth,
  tudor,
  annex,
  cottage,
  prairie,
  duplex,
  carport,
  entrySlabs,
  piers,
  shade,
  gardenFence,
  approaches,
  ridges,
  westNinthEave,
  westNinthTop,
  westNinthNorthPlates,
} from './westNinthNorthPlan'

const trim = 0xf0ebdc,
  stonework = 0xb9afa0,
  grout = 0x968d7d,
  soffit = 0xd8d4c8,
  iron = 0x363938,
  wood = 0x4e3e32,
  slate = 0x49494b
export function ridgeCuts(pair: number[][], base: number) {
  const cuts: Cut[] = []
  for (const [x, z, X, Z, h, slope] of pair) {
    const span = (h - base) / slope
    cuts.push(
      [1, 0, x],
      [1, 0, x - span],
      [1, 0, X + span],
      [0, 1, z],
      [0, 1, z - span],
      [0, 1, Z + span]
    )
    if (X !== x) cuts.push([1, 0, X])
    if (Z !== z) cuts.push([0, 1, Z])
    cuts.push([1, -1, x - z], [1, 1, X + z], [1, 1, x + Z], [1, -1, X - Z])
  }
  // A valley occurs where a plane of one roof meets a plane of
  // the other. Include the end hips as well as the two long sides.
  for (let left = 0; left < pair.length; left++)
    for (let right = left + 1; right < pair.length; right++) {
      const planes = ([x, z, X, Z, h, s]: number[]): Cut[] => [
        [s, 0, h - s * x],
        [-s, 0, h + s * X],
        [0, s, h - s * z],
        [0, -s, h + s * Z],
      ]
      for (const [i, j, h] of planes(pair[left]))
        for (const [k, l, H] of planes(pair[right])) {
          const m = i - k,
            n = j - l,
            d = H - h
          if (Math.abs(m) + Math.abs(n) < 0.00001) continue
          cuts.push([m, n, d])
        }
    }
  return cuts
}
function roof(g: Batch, id: string, p: Point[], tone: number) {
  const base = westNinthEave(id),
    cuts = ridgeCuts(ridges[id] ?? [], base)
  cutRoof(g, p, cuts, (q) => westNinthTop(id, ...q), base, id === cottage ? 0x676768 : slate, tone, trim)
}
export function westNinthNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id } = b
  if (!isWestNinthNorth(id)) return
  const p = westNinthNorthPlates(b)[0][0],
    Y = westNinthEave(id),
    start = g.uv.length
  const box = (c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, y), w, h, d, -0.306)
  if (id === carport) {
    g.cap(p, Y, 0xb9b9af)
    g.cap([...p].reverse(), 26.21, 0x777874)
    for (const [i] of p.entries()) {
      const f = face(g, p, i)
      f.plate(0x928f85, f.m, 26.35, 0, f.length, 0.28)
      if (near) f.box(trim, f.m, Y - 0.03, 0, f.length, 0.079, 0.121)
    }
    for (const [u, v] of piers) {
      const h = ground(...a(u, v)) - 0.25
      box(iron, u, v, (h + 26.24) / 2, 0.15, 0.15, 26.24 - h)
      if (near) box(grout, u, v, h + 0.347, 0.248, 0.248, 0.69)
    }
    if (near) {
      for (let i = 0; i < 8; i++) box(iron, -763.28 + i * 1.53, 388.931, 26.135, 0.061, 5.69, 0.162)
      for (const v of [386.1, 391.61]) box(soffit, -757.85, v, 26.13, 11.39, 0.184, 0.19)
    }
    return
  }
  const { sash, entrance, hoodRoof } = houseTrim(g, id, near)
  const tone = id === tudor ? 0xe3dccc : id === annex ? 0xbcb5a9 : id === duplex ? 0xedece4 : trim
  const entry = approaches.find((s) => s.id === id),
    H = entry?.top ?? 21.22
  function lamp(f: Face, t: number, y: number) {
    f.box(iron, t, y, 0.091, 0.179, 0.38, 0.184)
    f.plate(stonework, t, y, 0.195, 0.124, 0.31)
    if (near && light) f.plate(0xffdba0, t, y, 0.199, 0.116, 0.272, light)
  }
  function shutter(f: Face, t: number, y: number, w: number, h: number) {
    for (const i of [-1, 1]) {
      const x = t + i * (w / 2 + 0.264)
      f.box(iron, x, y + h / 2, 0.053, 0.346, h + 0.163, 0.111)
      if (near) for (let j = 0.058; j < h; j += 0.103) f.plate(0x494946, x, y + j, 0.117, 0.28, 0.038)
    }
  }
  const low = Math.min(H, ...p.map((q) => ground(...q))) - 1.05
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, grout, low, H - 0.166)
    f.plate(tone, f.m, (H - 0.166 + Y) / 2, 0, f.length, Y - H + 0.166)
    f.box(soffit, f.m, Y - 0.065, 0, f.length + 0.08, 0.184, 0.306)
    if (near) {
      f.box(stonework, f.m, H - 0.166, 0, f.length, 0.129, 0.103)
      if (id === duplex || id === prairie)
        for (let y = H + 0.09; y < Y - 0.2; y += 0.193) f.plate(0xc9c7bf, f.m, y, 0.009, f.length, 0.015)
    }
    if (
      f.length < 3.07 ||
      (id === tudor && i === 7) ||
      (id === cottage && [0, 7].includes(i)) ||
      (id === prairie && i === 11) ||
      (id === duplex && i === 3) ||
      id === annex
    )
      continue
    const n = Math.max(1, Math.floor(f.length / (id === tudor ? 4.47 : 3.85)))
    for (let j = 0; j < n; j++) {
      const t = (f.length * (j + 0.5)) / n
      if (id === tudor && i === 1 && j === 1) entrance(f, t, H, 1.37, 2.37, iron)
      else sash(f, t, H + 0.671, 1.48, 1.687, 2, id === tudor ? wood : trim)
      if (id !== cottage) sash(f, t, H + 3.38, 1.58, 1.513, 2, id === tudor ? wood : trim)
    }
  }
  if (entry) {
    const [x, z, X, Z] = entrySlabs[id]
    box(stonework, (x + X) / 2, (z + Z) / 2, H - 0.715, X - x, Z - z, 1.43)
    stairs(g, id, near, approaches)
  }
  roof(g, id, p, tone)
  if (id === annex) {
    const f = face(g, p, 2)
    f.box(wood, f.m, 22.54, 0.055, 5.17, 2.67, 0.143)
    for (let j = 0; j < 4; j++) {
      const t = f.m + 1.258 * (j - 1.5)
      f.plate(0xb4b0a1, t, 22.53, 0.143, 1.176, 2.476)
      windows(f, 0x4f5857, t, 1.096, 23.13, 23.71, 0.159, 3, 1, 71 + j)
      if (near)
        for (const s of [-1, 1])
          f.box(wood, t, 22.197, s < 0 ? 0.201 : 0.172, 2.053, 0.071, 0.029, 0, s * 0.957)
    }
    f.box(iron, f.m, 24.157, 0.56, 5.809, 0.139, 1.27, 0.22)
    for (const sign of [-1, 1]) lamp(f, f.m + 2.745 * sign, 23.33)
  }
  if (id === tudor) {
    const f = face(g, p, 7)
    // The earlier hedge and solid screen across the front path have been removed.
    entrance(f, 10.95, H, 1.39, 2.472, wood)
    f.box(iron, 10.95, H + 2.79, 0.557, 2.718, 0.15, 1.18)
    for (const t of [9.86, 12.04]) lamp(f, t, H + 1.952)
    if (near) lettering(f, '707', 10.95, H + 2.578, 0.158, 0.155, wood)
    for (const t of [3.61, 10.95]) {
      if (t < 8) sash(f, t, H + 0.651, 2.74, 1.882, 3, wood)
      sash(f, t, 29.094, 2.678, 1.768, 3, wood)
      shutter(f, t, 29.094, 2.678, 1.768)
    }
    f.box(wood, f.m, 31.403, 0.053, f.length + 0.068, 0.176, 0.19)
    const peak = 7.78
    for (let i = -5; i <= 5; i++) {
      const h = 3.499 - Math.abs(i) * 0.627
      f.box(wood, peak + i * 1.29, 31.41 + h / 2, 0.066, 0.123, h, 0.168)
    }
    sash(f, peak, 32.273, 1.061, 1.35, 2, wood)
    for (const side of [-1, 1])
      f.box(wood, peak + side * 2.041, 32.386, 0.058, 2.47, 0.113, 0.142, 0, -side * 0.879)
    for (const [u, v] of shade) {
      const y = ground(...a(u, v))
      g.cyl(iron, ...at(u, v, y + 1.216), 0.035, 2.76, 0, 0, 7)
      g.cyl(wood, ...at(u, v, y + 0.761), 0.508, 0.061, 0, 0, 12)
      const hub = at(u, v, y + 2.74)
      for (let i = 0; i < 8; i++) {
        const spoke = (k: number) =>
          at(u + 1.186 * Math.cos((k * Math.PI) / 4), v + 1.186 * Math.sin((k * Math.PI) / 4), y + 2.307)
        const l = spoke(i),
          r = spoke(i + 1)
        const q = g.pos.length / 3
        for (const p of [hub, l, r]) g.vertex(...p, i % 2 ? 0xe9e3d5 : 0xdad6ca)
        g.idx.push(q, q + 2, q + 1, q, q + 1, q + 2)
        g.quad(l, r, [r[0], r[1] - 0.132, r[2]], [l[0], l[1] - 0.132, l[2]], trim)
      }
      if (near) {
        g.cyl(iron, ...at(u, v, y + 0.069), 0.323, 0.12, 0, 0, 8)
        for (const s of [-1, 1]) {
          box(wood, u + s * 0.716, v, y + 0.412, 0.431, 0.509, 0.082)
          box(wood, u + s * 0.94, v, y + 0.604, 0.07, 0.513, 0.494)
          for (const k of [-1, 1]) box(iron, u + s * 0.727, v + 0.192 * k, y + 0.101, 0.093, 0.052, 0.652)
        }
      }
    }
    for (const [u, v, U, V] of gardenFence) {
      const f = wall(g, a(u, v), a(U, V), 0)
      const n = Math.ceil(f.length / 1.856)
      for (let j = 0; j < n; j++) {
        const t = ((j + 0.5) * f.length) / n
        const [x, , z] = f.at(t, 0, 0),
          y = ground(x, z)
        f.box(0x574b40, t, y + 0.537, 0, f.length / n, 1.627, 0.083)
        f.box(0x433c31, t, y + 1.34, 0, f.length / n + 0.02, 0.062, 0.152)
        f.box(iron, (j * f.length) / n, y + 0.546, 0, 0.105, 1.717, 0.147)
        if (near) for (let k = 1; k < 9; k++) f.plate(wood, t, y + 0.167 * k, 0.048, f.length / n, 0.021)
      }
    }
  }
  if (id === cottage) {
    const f = face(g, p, p.length - 1),
      t = f.m
    entrance(f, t, H, 1.21, 2.359, iron)
    for (const k of [-1, 1]) {
      sash(f, t + k * 0.872, H + 0.103, 0.325, 2.297, 1)
      sash(f, t + k * 3.627, H + 0.686, 0.92, 1.956, 1)
      sash(f, t + k * 5.428, H + 0.686, 0.92, 1.956, 1)
      lamp(f, t + k * 1.499, H + 2.033)
    }
    windows(f, 0x3e5057, t, 2.216, H + 2.41, H + 2.854, 0.049, 5)
    hoodRoof(f, t, 28.64, 4.75, 3.142, 1.268, slate)
    for (const x of [-757.55, -757.18, -753.93, -753.56]) {
      g.cyl(trim, ...at(x, 357.47, 26.774), 0.119, 3.37, 0, 0, near ? 12 : 6)
      for (const y of [25.21, 28.3]) box(soffit, x, 357.47, y, 0.33, 0.332, 0.183)
    }
    if (near) lettering(f, '703', t, 28.234, 0.136, 0.162, iron)
  }
  if (id === prairie) {
    const f = face(g, p, 11)
    const t = 6.842
    for (const x of [2.51, 11.282]) {
      sash(f, x, H + 0.477, 2.506, 2.063, 3)
      sash(f, x, H + 3.397, 2.506, 1.793, 3)
    }
    entrance(f, t, H, 1.281, 2.148, 0x73352d)
    windows(f, iron, t, 1.276, H + 2.181, H + 2.551, 0.147, 4)
    f.box(soffit, t, 29.633, 0.333, 3.035, 3.148, 0.837)
    f.box(trim, t, 28.1, 0.38, 3.259, 0.186, 0.991)
    const oriel = wall(g, a(-726.768, 366.87), a(-726.884, 363.825), 0)
    sash(oriel, oriel.m, 28.48, 2.303, 2.081, 3)
    hoodRoof(f, t, 31.23, 3.566, 1.073, 0.944, slate)
    for (const j of [-1, 1]) {
      lamp(f, t + j * 1.17, H + 1.76)
      f.box(soffit, t + j * 1.231, 27.619, 0.323, 0.148, 1.173, 0.159, -0.624)
    }
  }
  if (id === duplex) {
    const f = face(g, p, 3)
    for (const t of [1.712, 4.598, 7.457]) {
      sash(f, t, 27.956, 1.204, 1.758)
      shutter(f, t, 27.956, 1.204, 1.758)
      if (t > 7) continue
      sash(f, t, H + 0.588, 1.381, 1.812)
      shutter(f, t, H + 0.588, 1.381, 1.812)
    }
    entrance(f, 7.45, H, 1.054, 2.26, iron)
    sash(f, 8.372, H + 0.402, 0.362, 1.806, 1)
    f.box(slate, 7.45, 27.431, 0.716, 3.374, 0.173, 1.684, -0.11)
    f.box(trim, 7.45, 27.235, 1.496, 3.362, 0.222, 0.166)
    for (const v of [382.8, 385.22]) {
      box(trim, -728.93, v, 25.936, 0.205, 0.208, 2.75)
      box(soffit, -728.93, v, 24.822, 0.314, 0.314, 0.5)
    }
    lamp(f, 6.481, H + 1.794)
  }
  probeWindows(g, start, probe)
}
