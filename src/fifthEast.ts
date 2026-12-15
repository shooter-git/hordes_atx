import { avenue } from './avenuePlan'
import {
  fifthEastPlates,
  loftBase,
  loftsId,
  northStrips,
  officesId,
  southStrips,
  type FifthPlate,
} from './fifthEastPlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const coal = 0x22242a,
  steel = 0x45494c,
  metal = 0x959997,
  light = 0xd0d1c9,
  white = 0xebe9dc,
  blue = 0x48777b,
  brick = 0xc58e64,
  sand = 0xdbb78b,
  recess = 0x282c30,
  cement = 0xb4afa2

function edge(g: Batch, p: Point[], i: number) {
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
// Open-backed extrusion for continuous glazing bars and narrow fins.
// The top and foot meet adjacent bands so no end cap is visible.
function mullion(
  f: Face,
  c: number,
  t: number,
  y: number,
  w: number,
  h: number,
  d: number,
  back: number
) {
  f.plate(c, t, y, d, w, h)
  for (const sign of [-1, 1]) {
    const x = t + w * 0.5 * sign
    f.g.quad(
      f.at(x, y - h / 2, d),
      f.at(x, y - h / 2, back),
      f.at(x, y + h / 2, back),
      f.at(x, y + h / 2, d),
      c
    )
  }
}
function masonry(f: Face, bottom: number, top: number, c: number) {
  f.plate(c, f.m, (bottom + top) / 2, 0.013, f.length, top - bottom)
  const u = c === brick ? 1000 : 3000,
    U = u + f.length / (c === brick ? 0.234 : 1.09),
    s = c === brick ? 0.083 : 0.53
  f.g.uv.splice(-8, 8, u, bottom / s, U, bottom / s, U, top / s, u, top / s)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  n: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, n, Math.floor(y / 3.4), phase)
}
function shell(g: Batch, [p, base, top]: FifthPlate, c: number, roof: number) {
  for (let i = 0; i < p.length; i++) {
    const f = edge(g, p, i)
    f.plate(c, f.m, (top + (base ?? 14)) / 2, 0, f.length, top - (base ?? 14))
  }
  g.cap(p, top, roof)
}
function vent(g: Batch, q: FifthPlate, near: boolean, c: number) {
  shell(g, q, c, metal)
  const [p, base, top] = q
  if (!near) return
  for (let i = 0; i < p.length; i++) {
    const f = edge(g, p, i)
    f.plate(steel, f.m, top - 0.55, 0.024, f.length - 0.28, 0.69)
    for (let j = 0; j < 4; j++) f.plate(metal, f.m, top - 0.85 + j * 0.16, 0.052, f.length - 0.28, 0.045)
    f.box(light, f.m, top - 0.05, 0.02, f.length, 0.1, 0.18)
    if (base !== null && top - base > 2) f.plate(steel, f.m, base + 0.18, 0.024, f.length, 0.16)
  }
}

// Glass stays in the plane of the surveyed wall. Thick structural piers,
// door jambs and an independent transom set it back from the drip edge.
function retail(
  f: Face,
  ground: Ground,
  top: number,
  bays: number,
  near: boolean,
  pier: number,
  entry = -1
) {
  const step = f.length / bays,
    width = step - 0.48
  const sample = (t: number) => {
    const [x, , z] = f.at(t, 0, 0)
    return ground(x, z)
  }
  for (let i = 0; i < bays; i++) {
    const t = step * (i + 0.5),
      bottom = sample(t) - 0.1,
      door = i === entry,
      h = top - bottom,
      y = bottom + h / 2
    const tint =
      pier === white ? 0x4a6360 : pier === light ? 0x605c50 : pier === cement ? 0x27383c : 0x434541
    pane(f, door ? 0x283638 : tint, t, y, 0.034, width + 0.08, h, 4, 480 + i * 5)
    f.plate(steel, t, bottom + 0.18, 0.087, width, 0.41)
    f.plate(coal, t, top - 0.68, 0.081, width, 0.099)
    if (!near) continue
    for (let j = -1; j <= 1; j++) {
      mullion(f, steel, t + (j * width) / 4, y, 0.067, h, 0.153, 0.042)
      f.plate(metal, t + (j * width) / 4 - 0.019, y, 0.162, 0.012, h)
    }
    f.plate(metal, t, top - 0.625, 0.118, width, 0.022)
    f.plate(0x81745f, t, top - 0.16, 0.066, width, 0.26)
    if (door) {
      f.plate(coal, t, bottom + 1.45, 0.17, 2.32, 2.91)
      for (const s of [-1, 1]) {
        const x = t + s * 0.55
        pane(f, 0x223235, x, bottom + 1.47, 0.19, 1.035, 2.67, 1, 314 + s)
        f.box(light, t + s * 0.148, bottom + 1.37, 0.263, 0.038, 1.38, 0.061)
        f.plate(steel, x, bottom + 0.22, 0.214, 1.07, 0.18)
      }
      f.box(light, t, bottom + 2.93, 0.303, 2.65, 0.12, 0.61)
      for (const s of [-1, 1]) f.box(steel, t + s * 1.185, bottom + 1.414, 0.228, 0.097, 2.918, 0.235)
    } else {
      f.plate(metal, t, bottom + 0.39, 0.128, width, 0.054)
      f.plate(0x75654e, t, bottom + 0.62, 0.067, width, 0.044)
      if (pier === light) {
        f.plate(coal, t, bottom + 1.49, 0.114, width, 0.082)
        f.plate(0xae9a77, t, top - 0.325, 0.076, width, 0.042)
      }
      if (pier === white) {
        f.plate(white, t, bottom + 0.308, 0.111, width, 0.527)
        f.plate(0xc5bea7, t, bottom + 0.592, 0.119, width, 0.044)
      }
    }
  }
  for (let i = 0; i <= bays; i++) {
    const t = step * i,
      h = top - sample(t) + 0.45
    mullion(f, pier, t, top - h / 2, 0.51, h, 0.419, 0.001)
    if (near) {
      f.box(steel, t, top - h + 0.4, 0.192, 0.54, 0.8, 0.49)
      f.plate(0x968e78, t, top - 0.27, 0.428, 0.51, 0.078)
    }
  }
}
function canopy(f: Face, y: number, depth: number, near: boolean, dark = false) {
  const c = dark ? coal : steel
  f.box(c, f.m, y - 0.115, depth / 2 - 0.045, f.length + 0.13, 0.235, depth + 0.09)
  f.box(dark ? 0xb9a27c : 0xc8884b, f.m, y - 0.27, depth / 2, f.length, 0.082, depth - 0.058)
  f.plate(dark ? steel : metal, f.m, y - 0.061, depth + 0.017, f.length, 0.061)
  if (!near) return
  const n = Math.ceil(f.length / 2.57)
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) * f.length) / n
    const soffit = (c: number, a: number, b: number, d: number, D: number) =>
      f.g.quad(
        f.at(a, y - 0.321, d),
        f.at(b, y - 0.321, d),
        f.at(b, y - 0.321, D),
        f.at(a, y - 0.321, D),
        c
      )
    soffit(0x776248, t - 0.012, t + 0.012, 0.041, depth - 0.041)
    soffit(0xffefc5, t + 0.2, t + 0.36, depth * 0.76 - 0.08, depth * 0.76 + 0.08)
  }
}
function offices(g: Batch, q: FifthPlate[], ground: Ground, near: boolean) {
  const [lobby, tower, shoulder, cap, crown, base, lower, upper] = q
  shell(g, lobby, coal, steel)
  for (const i of [0, 2, 3]) {
    const f = edge(g, lobby[0], i)
    retail(f, ground, 23.1, i === 0 ? 9 : 10, near, i === 0 ? light : steel, i === 0 ? 4 : -1)
    if (i !== 2) canopy(f, 23.4, i === 0 ? 2.08 : 1.14, near, true)
  }
  for (const part of [tower, shoulder]) {
    const [p, , top] = part
    shell(g, part, 0x544f4d, 0x868885)
    g.cap(p, 23.394, 0x5b5348)
    const levels = part === tower ? 25 : 6,
      pitch = (top - 23.4) / levels
    for (let i = 0; i < 4; i++) {
      if (part === shoulder && i === 3) continue
      const f = edge(g, p, i)
      const fins = Math.round(f.length / 1.52)
      const start = part === tower && i === 0 ? 6 : 0
      for (let j = start; j < levels; j++) {
        const y = 23.4 + pitch * j
        pane(
          f,
          part === tower ? 0x273139 : 0x384043,
          f.m,
          y + pitch * 0.48,
          0.061,
          f.length,
          pitch * 0.75,
          fins,
          567 + i * 67
        )
        if (near) f.plate(steel, f.m, y + pitch * 0.09, 0.09, f.length, 0.075)
      }
      for (let k = 0; k <= fins; k++) {
        const t = (f.length * k) / fins,
          h = top - 23.4 - start * pitch
        if (near) {
          mullion(f, 0x272829, t, top - h / 2, 0.138, h, 0.295, 0.001)
          f.plate(0x968774, t - 0.042, top - h / 2, 0.301, 0.03, h)
        } else f.plate(coal, t, top - h / 2, 0.123, 0.132, h)
      }
      f.box(0x343538, f.m, top - 0.121, 0.142, f.length + 0.15, 0.235, 0.44)
    }
  }
  vent(g, cap, near, steel)
  vent(g, crown, near, steel)

  shell(g, base, cement, metal)
  const west = edge(g, base[0], 0),
    south = edge(g, base[0], 1)
  retail(west, ground, 22.48, 8, near, white, 2)
  retail(south, ground, 22.48, 10, near, white)
  canopy(west, 22.8, 2.52, near)
  canopy(south, 22.8, 2.05, near)
  west.box(steel, west.length + 1.025, 22.68, 1.26, 2.05, 0.24, 2.52)
  west.box(0xc8884b, west.length + 1.025, 22.525, 1.26, 2.05, 0.082, 2.52)
  // Portal around the recessed pair of doors on Congress.
  const entry = (west.length * 2.5) / 8,
    foot = ground(...avenue(-17.6, 852.4))
  for (const s of [-1, 1])
    west.box(white, entry + s * 2.46, (22.31 + foot) / 2, 0.49, 0.54, 22.98 - foot, 1.01)
  west.box(white, entry, 22.03, 0.49, 5.47, 0.72, 1.01)
  shell(g, lower, steel, 0xaba499)
  g.cap(lower[0], 22.79, 0x887666)
  shell(g, upper, steel, 0xd1ccc1)
  for (let i = 0; i < 3; i++) {
    const f = edge(g, lower[0], i),
      count = i === 0 ? 8 : 10,
      step = f.length / count
    for (let j = 0; j < 4; j++) {
      const bottom = 22.8 + 3.946 * j
      pane(f, blue, f.m, bottom + 1.53, 0.066, f.length, 2.72, count * 2, 944 + i * 65)
      f.plate(light, f.m, bottom + 0.136, 0.111, f.length, 0.058)
      f.plate(metal, f.m, bottom + 2.911, 0.126, f.length, 0.062)
      if (near)
        for (let k = 0; k < 7; k++)
          f.plate(0x798085, f.m, bottom + 3.04 + k * 0.139, 0.108, f.length, 0.045)
    }
    for (let k = 0; k <= count; k++) {
      const t = k * step
      f.box(light, t, 30.66, 0.155, 0.579, 15.73, 0.41)
      if (near) f.plate(white, t - 0.216, 30.66, 0.37, 0.071, 15.73)
      if (k === count) break
      f.box(metal, t + step / 2, 30.66, 0.16, 0.095, 15.73, 0.205)
      if (near) for (const j of [0.25, 0.75]) f.plate(light, t + step * j, 30.66, 0.134, 0.048, 15.73)
    }
    f.box(coal, f.m, 38.422, 0.31, f.length + 0.63, 0.227, 1.17)
    f.box(light, f.m, 38.67, 0.334, f.length + 1.15, 0.23, 1.24)
  }
  for (let i = 4; i <= 8; i++) {
    const f = edge(g, upper[0], i)
    pane(f, blue, f.m, 36.39, 0.069, f.length, 3.13, Math.ceil(f.length / 1.6), 236 + i * 14)
    f.box(light, f.m, 38.47, 0.163, f.length, 0.41, 0.43)
  }
  for (const roof of q.slice(8)) vent(g, roof, near, cement)
  if (near) {
    const terrace = wall(g, avenue(6, 841.2), avenue(27.6, 841.2), 0)
    terrace.box(0x7b715f, terrace.m, 34.81, -0.29, terrace.length, 0.46, 0.87)
    terrace.box(0x59653c, terrace.m, 35.08, -0.29, terrace.length - 0.29, 0.35, 0.7)
    for (let j = 0; j < 4; j++) {
      const t = 3.36 + j * 4.59
      terrace.box(steel, t, 34.95, 3.4, 0.11, 0.78, 0.11)
      terrace.box(white, t, 35.37, 3.4, 1.45, 0.1, 0.97)
      for (const d of [2.5, 4.3]) terrace.box(0x806345, t, 34.84, d, 1.42, 0.55, 0.39)
    }
  }
}

// Sloped slab ends and perimeter faces meet at the same plan coordinates.
// The lighting and obstruction volumes use the mean of each strip.
function deck(g: Batch, strips: number[][], south: boolean, near: boolean) {
  for (const [x, X, z, Z, a, b] of strips) {
    const y = south ? 41.4 : 39.7
    const at = (u: number, v: number, lift = 0): V => {
      const [px, pz] = avenue(u, v)
      return [px, a + (b - a) * (south ? (u - x) / (X - x) : (v - z) / (Z - z)) + lift, pz]
    }
    const corners = [at(x, z), at(x, Z), at(X, Z), at(X, z)]
    g.quad(corners[0], corners[1], corners[2], corners[3], 0x938f86)
    corners.forEach((p, i) => {
      const q = corners[(i + 1) % 4]
      g.quad([p[0], y, p[2]], [q[0], y, q[2]], q, p, cement)
    })
    if (near && x < 75 && Z - z > 8) {
      for (let v = z + 1.4; v < Z - 0.2; v += 2.63)
        for (const u of [x + 0.6, X - 5.53]) {
          g.quad(
            at(u, v, 0.015),
            at(u, v + 0.092, 0.015),
            at(u + 4.95, v + 0.092, 0.015),
            at(u + 4.95, v, 0.015),
            light
          )
        }
    }
  }
}

function screens(
  f: Face,
  bottom: number,
  top: number,
  levels: number,
  bays: number,
  near: boolean,
  old = false
) {
  const step = f.length / bays,
    pitch = (top - bottom) / levels,
    c = old ? brick : 0x918b82
  f.plate(recess, f.m, (bottom + top) / 2, 0.056, f.length, top - bottom)
  for (let i = 0; i < levels; i++) {
    const y = bottom + pitch * i
    f.box(old ? 0xab805c : cement, f.m, y + 0.414, 0.213, f.length, 0.833, 0.39)
    f.plate(0x595754, f.m, y + 0.086, 0.421, f.length, 0.115)
    f.plate(old ? sand : light, f.m, y + 0.791, 0.431, f.length, 0.11)
    f.plate(steel, f.m, y + 1.197, 0.164, f.length, 0.56)
    if (near) {
      for (let j = 0; j < 4; j++) f.plate(metal, f.m, y + 0.965 + 0.143 * j, 0.182, f.length, 0.029)
      f.plate(0x746e62, f.m, y + pitch - 0.306, 0.078, f.length, 0.065)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const t = i * step
    f.box(c, t, (bottom + top) / 2, 0.29, 0.451, top - bottom, 0.522)
    if (near) {
      f.plate(old ? sand : cement, t - 0.17, (bottom + top) / 2, 0.56, 0.094, top - bottom)
      if (i < bays)
        for (let k = 1; k <= 4; k++) {
          const w = t + (k * step) / 5
          f.plate(0x767675, w, (bottom + top) / 2, 0.193, 0.053, top - bottom)
        }
    }
  }
  f.box(c, f.m, top + 0.075, 0.224, f.length, 0.46, 0.476)
  f.plate(old ? sand : light, f.m, top + 0.266, 0.493, f.length, 0.095)
}

// Three two-level units per column. The lower glass box comes forward, the
// back of the balcony stays on the brick plane. Only the rail projects at
// eye level above the sill. A shallow segmented arch closes each top bay.
function lofts(f: Face, count: number, near: boolean) {
  const step = f.length / count,
    w = step - (count === 2 ? 0.268 : 0.54)
  masonry(f, loftBase, 43.06, brick)
  f.box(0xa76f4b, f.m, 42.65, 0.173, f.length, 0.18, 0.41)
  f.box(sand, f.m, 43.01, 0.195, f.length + 0.1, 0.18, 0.5)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) * step
    for (let j = 0; j < 3; j++) {
      const y = [loftBase, 29.52, 35.66][j],
        balcony = [26.5, 32.6, 38.7][j]
      const end = j === 2 ? 41.85 : balcony + 2.9
      f.box(j === 1 ? 0x8c8a85 : 0x9e9c97, t, (y + balcony) / 2, 0.762, w, balcony - y, 1.524)
      f.plate(coal, t, y + 1.631, 1.539, w - 0.43, 2.306)
      pane(f, j === 0 ? 0x617176 : 0x688086, t, y + 1.63, 1.55, w - 0.59, 2.15, 3, 1410 + i * 6)
      f.plate(recess, t, (end + balcony) / 2, 0.028, w, end - balcony)
      pane(f, 0x344644, t, (end + balcony) / 2, 0.064, w - 0.69, end - balcony - 0.25, 3, 1910 + i * 4)
      f.plate(0x728589, t, balcony + 0.491, 1.49, w - 0.196, 0.93)
      f.plate(light, t, balcony + 0.974, 1.51, w - 0.096, 0.052)
      f.plate(steel, t, balcony - 0.027, 1.54, w, 0.115)
      for (const s of [-1, 1]) {
        const edge = t + s * (w / 2 - 0.057)
        f.g.quad(
          f.at(edge, balcony, 0.04),
          f.at(edge, balcony, 1.496),
          f.at(edge, balcony + 0.984, 1.496),
          f.at(edge, balcony + 0.984, 0.04),
          coal
        )
        if (!near) continue
        f.plate(light, t + (s * (w - 0.57)) / 6, y + 1.64, 1.57, 0.053, 2.184)
        f.plate(metal, t + (s * (w - 0.57)) / 6, balcony + 0.491, 1.509, 0.038, 0.969)
        f.plate(light, edge - s * 0.19, y + 1.61, 1.58, 0.059, 2.345)
        f.plate(metal, t + (s * (w - 0.69)) / 6, (end + balcony) / 2, 0.081, 0.069, end - balcony - 0.25)
        f.plate(coal, edge, balcony + 0.49, 1.518, 0.058, 0.985)
      }
      if (near) {
        f.plate(light, t, y + 0.947, 1.566, w - 0.56, 0.057)
        f.plate(light, t, y + 2.385, 1.569, w - 0.56, 0.062)
        f.plate(steel, t, y + 0.051, 1.541, w, 0.085)
        f.plate(metal, t, balcony + 2.3, 0.085, w - 0.69, 0.063)
        f.g.quad(
          f.at(t - w / 2, y - 0.042, 0.041),
          f.at(t + w / 2, y - 0.042, 0.041),
          f.at(t + w / 2, y - 0.042, 1.513),
          f.at(t - w / 2, y - 0.042, 1.513),
          0x575653
        )
        f.g.quad(
          f.at(t - 0.066, y - 0.057, 1),
          f.at(t + 0.066, y - 0.057, 1),
          f.at(t + 0.066, y - 0.057, 1.13),
          f.at(t - 0.066, y - 0.057, 1.13),
          0xffefd4
        )
      }
    }
    const segments = near ? 10 : 4
    const corner = (k: number, h: number, d: number) => {
      const r = (2 * k) / segments - 1
      return f.at(t + r * w * 0.5, h + 0.423 * (1 - r * r), d)
    }
    for (let k = 0; k < segments; k++) {
      f.g.quad(
        corner(k, 41.84, 0.033),
        corner(k + 1, 41.84, 0.033),
        corner(k + 1, 41.28, 0.033),
        corner(k, 41.28, 0.033),
        coal
      )
      f.g.quad(
        corner(k, 41.84, 0.12),
        corner(k + 1, 41.84, 0.12),
        corner(k + 1, 42.02, 0.12),
        corner(k, 42.02, 0.12),
        k % 2 ? 0x9e6949 : 0xac7852
      )
      if (near)
        f.g.quad(
          corner(k, 41.84, 0.12),
          corner(k, 41.84, 0.032),
          corner(k + 1, 41.84, 0.032),
          corner(k + 1, 41.84, 0.12),
          0x634935
        )
    }
  }
}

function garages(g: Batch, q: FifthPlate[], ground: Ground, near: boolean) {
  const [north, south] = q
  shell(g, north, brick, cement)
  shell(g, south, steel, cement)
  deck(g, northStrips, false, near)
  deck(g, southStrips, true, near)
  for (const cap of q.slice(2, 6)) vent(g, cap, near, cement)
  const sixth = edge(g, north[0], 3),
    brazos = edge(g, north[0], 2)
  for (const f of [sixth, brazos]) {
    masonry(f, 14, loftBase, brick)
    retail(f, ground, 22.26, f === sixth ? 9 : 10, near, 0x9b6749)
    f.box(0x966144, f.m, 22.48, 0.163, f.length, 0.34, 0.423)
    f.plate(sand, f.m, 22.59, 0.402, f.length, 0.077)
  }
  lofts(wall(g, avenue(86.2, 797.3), avenue(76.02, 797.3), 0), 2, near)
  lofts(wall(g, avenue(86.2, 834.06), avenue(86.2, 797.8), 0), 6, near)
  const cornice = wall(g, avenue(76.02, 797.3), avenue(37.4, 797.3), 0)
  screens(cornice, 23.08, 41.8, 6, 6, near, true)
  cornice.box(0xac7958, cornice.m, 42.376, 0.317, cornice.length, 1.15, 1.33)
  cornice.plate(sand, cornice.m, 42.825, 1.008, cornice.length, 0.124)
  cornice.plate(0x82593d, cornice.m, 42.08, 1.009, cornice.length, 0.076)
  // Narrow corner return between the first pair on Sixth and six on Brazos.
  const corner = wall(g, avenue(86.2, 797.8), avenue(86.2, 797.3), 0)
  masonry(corner, loftBase, 43.06, brick)
  corner.box(sand, corner.m, 43.01, 0.195, corner.length + 0.1, 0.18, 0.5)
  screens(wall(g, avenue(86.2, 852.6), avenue(86.2, 834.06), 0), 23.08, 41.79, 6, 3, near, true)
  screens(edge(g, north[0], 0), 22.76, 39.69, 6, 8, false, true)

  const fifth = edge(g, south[0], 1),
    east = edge(g, south[0], 2)
  screens(edge(g, south[0], 0), 20.79, 43.99, 8, 4, false)
  screens(east, 20.79, 42.92, 8, 4, near)
  screens(fifth, 20.79, 42.92, 8, 8, near)
  for (const f of [east, fifth]) {
    masonry(f, 14, 20.79, cement)
    retail(f, ground, 20.79, f === east ? 5 : 8, near, cement)
    f.box(light, f.m, 21.2, 0.366, f.length, 0.305, 1.02)
  }
  // Glazed stack at the southwest corner. Open panels of unequal depth
  // cast alternating shadows over the horizontal floor edges.
  for (let j = 0; j < 9; j++) {
    const y = 21.31 + j * 3.02
    fifth.box(0x566d5f, 4.47, y + 1.425, 0.491, 7.92, 2.902, 0.265)
    pane(fifth, 0x467967, 4.47, y + 1.439, 0.64, 7.51, 2.485, 4, 2178)
    fifth.plate(0x819d84, 4.47, y + 0.13, 0.667, 7.92, 0.25)
  }
  for (let j = 0; j <= 4; j++) fifth.box(0x76756b, 0.586 + j * 1.941, 34.89, 0.652, 0.152, 27.23, 0.266)
  for (let j = 0; j < 17; j++) {
    const t = 9.13 + j * 2.199
    const h = 21.47 + (j < 5 ? 0.92 : 0)
    fifth.box(j % 3 === 1 ? 0x595c60 : 0x6c6f72, t, 21.365 + h / 2, 0.611, 1.149, h, 0.252)
    if (near) {
      fifth.box(0x858892, t - 0.495, 21.365 + h / 2, 0.767, 0.161, h, 0.242)
      for (let k = 0; k < 7; k++) fifth.plate(steel, t, 24.19 + k * 2.695, 0.753, 1.134, 0.054)
    }
  }
}
export function fifthEastExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  const start = g.uv.length,
    q = fifthEastPlates(b)
  if (b.id === officesId) offices(g, q, ground, near)
  if (b.id === loftsId) garages(g, q, ground, near)
  probeWindows(g, start, probe)
}
