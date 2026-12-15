import { brazosPlacePlates } from './brazosPlacePlan'
import { wall, type Face } from './frontage'
import type { Batch } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

const cloud = 0xdbddda,
  mist = 0xbfc7cf,
  blue = 0x8996ac,
  deep = 0x52617b
const cream = 0xe5dbc8,
  stone = 0xdad7cd,
  iron = 0x393837,
  slate = 0x424755

function pane(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  n: number,
  k: number,
  phase: number,
  tone = 0x40505a
) {
  f.plate(tone, t, y, 0.056, w, h)
  windowBand(f.g, n, k, phase)
}

// Shallow segmental heads above the dark public-facing arcade. These
// are reliefs which remain inside the same solid building silhouette.
function arch(f: Face, t: number, w: number, y: number, h: number, near: boolean, bronze = false) {
  const { g } = f
  const c = bronze ? 0x302620 : 0x293038
  const foot = y - h,
    crown = y + Math.min(0.41, w * 0.153)
  if (!near) {
    f.plate(c, t, (foot + crown) / 2, 0.027, w, crown - foot)
    return
  }
  const n = 6
  const p = (i: number) =>
    f.at(t + (i / n - 0.5) * w, crown - (crown - y) * ((i * 2) / n - 1) ** 2, 0.032)
  const k = g.pos.length / 3
  g.vertex(...f.at(t, foot, 0.032), c)
  for (let j = 0; j <= n; j++) {
    g.vertex(...p(j), c)
    if (j) g.idx.push(k, k + j, k + j + 1)
  }
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    const a = f.at(x, foot, 0.032),
      b = f.at(x, y, 0.032)
    const start = g.pos.length / 3
    for (const v of [a, b, f.at(t, foot, 0.032)]) g.vertex(...v, c)
    g.idx.push(start, start + 1, start + 2)
    g.quad(
      a,
      b,
      f.at(x + s * 0.145, y + 0.062, 0.197),
      f.at(x + s * 0.145, foot - 0.05, 0.197),
      bronze ? 0x8c735a : deep
    )
  }
  f.plate(iron, t, y - 0.189, 0.046, w, 0.086)
  f.plate(0x785d43, t, (foot + y) / 2, 0.073, 0.06, h)
  f.plate(mist, t, foot - 0.055, 0.118, w + 0.316, 0.119)
}

// The bronze face occupies the oblique side of the Ninth Street return,
// flanked by plain light end walls. The grid breaks across the bays.
function bronzeCorner(f: Face, low: number, top: number, near: boolean) {
  const { m, length: w } = f
  const sill = 29.96
  f.plate(0x422d21, m, (sill + top) / 2, 0.031, w, top - sill)
  const cols = 12,
    pitch = w / cols
  for (let k = 0; k < 4; k++) {
    const h = (top - sill) / 4
    const y = sill + (k + 0.5) * h
    if (near)
      for (let i = 0; i < cols; i++)
        pane(
          f,
          (i + 0.5) * pitch,
          y,
          pitch - 0.057,
          h - 0.045,
          1,
          k,
          317 + i,
          [0x472b1a, 0x704931, 0x805538, 0x905f37][k]
        )
    else pane(f, m, y, w, h - 0.055, cols, k, 317, 0x775032)
  }
  f.box(0x5b3c2b, m, sill - 0.134, 0.143, w + 0.14, 0.316, 0.704)
  for (let i = 0; i < 5; i++) {
    const t = ((i + 0.5) * w) / 5
    if (i === 0 || i === 4)
      pane(f, t, (low + sill - 0.29) / 2, w / 5 - 0.18, sill - 0.29 - low, 2, 0, 366 + i, 0x453531)
    else arch(f, t, w * 0.134, sill - 0.872, 2.449, near, true)
  }
  if (near)
    for (let i = 1; i < 5; i++)
      f.box(cream, (i * w) / 5, (low + sill - 0.31) / 2, 0.094, 0.398, sill - 0.31 - low, 0.257)
}

function balcony(f: Face, t: number, w: number, y: number, near: boolean) {
  const g = f.g,
    a = t - w / 2,
    b = t + w / 2,
    d = 1.322
  const edge = (h: number) =>
    [f.at(a, h, d), f.at(b, h, d), f.at(b, h, 0.051), f.at(a, h, 0.051)] as const
  g.quad(...edge(y - 0.105), 0x28292f)
  f.plate(slate, t, y - 0.046, d, w, 0.124)
  f.plate(cloud, t, y + 0.998, d, w, 0.055)
  if (!near) {
    for (const x of [a, b]) f.plate(iron, x, y + 0.5, d - 0.012, 0.069, 1)
    return
  }
  g.quad(...edge(y + 0.016), 0x606268)
  for (const x of [a, b]) {
    g.quad(
      f.at(x, y - 0.105, 0.041),
      f.at(x, y - 0.105, d),
      f.at(x, y + 0.016, d),
      f.at(x, y + 0.016, 0.041),
      slate
    )
    g.quad(
      f.at(x, y + 0.97, 0.041),
      f.at(x, y + 0.97, d),
      f.at(x, y + 1.029, d),
      f.at(x, y + 1.029, 0.041),
      cloud
    )
  }
  for (let i = 0; i <= 6; i++)
    f.plate(iron, a + (i * w) / 6, y + 0.508, d - 0.012, i % 3 === 0 ? 0.066 : 0.028, 0.991)
}

function residential(f: Face, top: number, near: boolean, count: number, stacks: boolean) {
  const { length: w, m } = f
  const pitch = w / count
  // Match horizontal datums through the change of height above Brazos.
  const rows = top > 58 ? 8 : 7
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) * pitch,
      wide = pitch * 0.633
    f.plate(blue, t, (36.09 + top) / 2, 0.028, pitch - 0.259, top - 36.09)
    for (let k = 0; k < rows; k++) {
      const y = 36.41 + k * 2.916
      const deck = stacks && k < rows - 1
      pane(f, t, y + (deck ? 1.074 : 1.412), wide, deck ? 2.074 : 1.527, deck ? 3 : 2, k, i * 2 + 37)
      if (deck) balcony(f, t, wide + 0.24, y, near)
      if (near) {
        f.plate(mist, t, y + 0.018, 0.078, pitch - 0.243, 0.209)
        if (!deck) f.plate(cloud, t, y + 1.412, 0.111, 0.082, 1.535)
      }
    }
  }
  // Pale piers project in front of the spandrel panels.
  for (let i = 0; i <= count; i++) {
    const t = i * pitch,
      h = (36 + top) / 2
    f.plate(cloud, t, h, 0.17, 0.265, top - 36)
    if (near)
      for (const side of [-1, 1]) {
        const x = t + 0.1325 * side
        f.g.quad(f.at(x, 36, 0.01), f.at(x, 36, 0.17), f.at(x, top, 0.17), f.at(x, top, 0.01), mist)
      }
  }
  f.plate(cloud, m, top - 0.061, 0.193, w, 0.124)
}

function plinth(f: Face, base: number, near: boolean, arches: boolean) {
  const { length: w, m } = f
  const n = Math.max(1, Math.round(w / (arches ? 3.13 : 4.58)))
  const pitch = w / n
  f.plate(blue, m, 32.944, 0.021, w, 6.074)
  for (const y of [30.312, 32.41, 35.936]) f.plate(cloud, m, y, 0.043, w, 0.142)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * pitch
    pane(f, t, 34.883, pitch - 0.392, 1.37, 2, 0, 222 + i)
    if (arches) arch(f, t, 1.27, 29.018, 2.138, near)
    else pane(f, t, (base + 29.54) / 2, pitch - 0.51, 29.54 - base, 2, 0, 278 + i)
    if (near) f.plate(mist, t - pitch / 2, 32.917, 0.079, 0.145, 6.064)
  }
  if (near) f.box(0x727984, m, 29.876, 0.116, w, 0.181, 0.426)
  else f.plate(0x727984, m, 29.876, 0.143, w, 0.181)
  if (near) {
    f.plate(slate, m, 29.69, 0.04, w, 0.195)
    for (let i = 0; i < n; i++) f.plate(0xe8d5a9, i * pitch, 29.624, 0.073, 0.164, 0.139)
  }
}

// Beyond the southeast corner the reference photographs are incomplete.
// Retain the step in the side wall and continue the known horizontal bands.
function eighth(f: Face, low: number, top: number, near: boolean) {
  const { length: w, m } = f
  if (w < 3) return
  plinth(f, low, near, false)
  residential(f, top, near, Math.max(1, Math.round(w / 4.7)), false)
  f.box(deep, m, 29.77, 0.582, w, 0.207, 1.313)
  if (near) {
    f.plate(mist, m, 29.87, 1.24, w, 0.057)
    const n = Math.round(w / 3)
    for (let k = 0; k < n; k++)
      f.plate(iron, ((k + 0.5) * w) / n, (29.57 + low) / 2, 0.145, 0.096, 29.57 - low)
  }
}

function rear(f: Face, low: number, top: number, deck: boolean, near: boolean) {
  const { length: w, m } = f
  if (w < 2.8) return
  const bays = Math.max(1, Math.round(w / (deck ? 5.24 : 4.012)))
  const pitch = w / bays
  const n = deck ? 5 : 3
  for (let k = 0; k < n; k++) {
    const y = top - 1.699 - k * (deck ? 2.928 : 3.206)
    if (y < low + 0.881) continue
    f.plate(deck ? 0xbcb6a5 : stone, m, y + 0.931, 0.046, w, 0.188)
    for (let i = 0; i < bays; i++) {
      const t = (i + 0.5) * pitch
      if (deck) f.plate(0x363434, t, y, 0.028, pitch - 0.586, 1.248)
      else pane(f, t, y, pitch - 0.694, 1.643, 2, k, 193 + i)
      if (near)
        f.plate(deck ? 0xab9d8b : cloud, t, y - (deck ? 0.672 : 0.864), 0.093, pitch - 0.367, 0.123)
    }
  }
  f.plate(mist, m, top - 0.099, 0.078, w, 0.155)
  if (near)
    for (let i = 1; i < bays; i++)
      f.plate(deck ? 0xbcb5a8 : mist, i * pitch, (top + low) / 2, 0.116, 0.232, top - low)
}

type Grade = (x: number, z: number) => number
export function brazosPlaceExterior(b: Building, g: Batch, ground: Grade, near: boolean, probe = 0.5) {
  const start = g.uv.length,
    plates = brazosPlacePlates(b)
  // Every shared edge of the municipal ground partitions is drawn
  // exactly once, only above its lower neighbor. Roof structures keep
  // their own bases and need no visibility tests or extra draw calls.
  const joints = new Map<Point, Map<Point, number>>()
  for (const [p, base, top] of plates)
    if (base === null)
      for (const [j, a] of p.entries()) {
        let edge = joints.get(a)
        if (!edge) {
          edge = new Map()
          joints.set(a, edge)
        }
        edge.set(p[(j + 1) % p.length], top)
      }
  for (const [i, [p, base, top]] of plates.entries()) {
    g.cap(p, top, i === 3 ? 0x979184 : 0x878684)
    for (const [j, a] of p.entries()) {
      const end = p[(j + 1) % p.length]
      const adjacent = joints.get(end)?.get(a)
      const low = base ?? adjacent ?? Math.min(ground(...a), ground(...end)) - 0.917
      if (low >= top) continue
      const f = wall(g, a, end, 0)
      const { length: w, m } = f
      const body =
        i === 0 ? cream : i === 1 || i === 2 ? mist : i === 3 ? stone : i <= 6 ? 0xb2a894 : 0xa7a8a8
      f.plate(body, m, (low + top) / 2, 0, w, top - low)
      if (base !== null) {
        f.plate(cloud, m, top - 0.136, 0.029, w, 0.237)
        if (near && top - low > 2.2 && w > 4) f.plate(slate, m, top - 0.924, 0.044, w - 0.822, 0.348)
        continue
      }
      if (adjacent !== undefined) {
        if (i === 1 && j === 5) {
          // The northern end is mostly solid, with narrow window strips.
          for (let k = 1; k <= 6; k++) {
            const y = 37.88 + 2.916 * k
            pane(f, 2.584, y, 2.786, 1.396, 2, k, 139)
            pane(f, w - 1.475, y, 1.21, 1.394, 1, k, 144)
          }
          f.plate(cloud, m, (top + low) / 2, 0.083, 0.298, top - low)
        } else if (low > 34 && top - low > 10 && w > 6) {
          const cols = Math.round(w / 3.027)
          for (let y = low + 1.613; y < top - 0.866; y += 2.916)
            pane(f, m, y, w - 0.878, 1.456, cols, Math.round(y), 187)
        }
        continue
      }
      if (i === 0) {
        if (j === 4) bronzeCorner(f, low, top, near)
        else if (w > 3) {
          f.plate(0xb6aa98, m, 29.78, 0.051, w, 0.158)
          if (near) for (let k = 0; k < 4; k++) f.plate(stone, m, 30.19 + 2.003 * k, 0.028, w, 0.058)
        }
      } else if ((i === 1 && j === 4) || (i === 2 && j === 13)) {
        plinth(f, low, near, true)
        residential(f, top, near, i === 1 ? 3 : 4, true)
      } else if (i === 2) {
        // Rounded openings continue only where they are visible on Brazos.
        if (j === 11) {
          f.plate(deep, m, (top + low) / 2, 0.019, w - 0.285, top - low)
          for (let k = 0; k < 10; k++) pane(f, m, 31.01 + k * 2.902, w - 0.528, 2.576, 2, k, 167)
          pane(f, m, 27.849, w - 0.643, 3.656, 2, 0, 172)
        } else eighth(f, low, top, near)
      } else if (i >= 3) rear(f, low, top, i > 3, near)
    }
  }
  probeWindows(g, start, probe)
}
