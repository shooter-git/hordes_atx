import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { stationPlates, studioId } from './stationPlan'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'

const trim = 0xe4dfcf,
  edge = 0xb1a996,
  brick = 0x837364,
  slate = 0x414343

function masonry(f: Face, h: number, H: number, tone: number) {
  f.plate(tone, f.m, (h + H) / 2, 0, f.length, H - h)
  const u = 1000 + f.length / 0.264,
    v = h / 0.087,
    V = H / 0.087
  f.g.uv.splice(-8, 8, 1000, v, u, v, u, V, 1000, V)
}

function glazing(f: Face, t: number, y: number, width: number, h: number, pieces: number) {
  f.plate(0x1a3437, t, y, 0.032, width, h)
  windowBand(f.g, pieces, 0, Math.round(t * 7))
}

// A shallow dark hipped canopy carries no lettering. The low point is
// taken from returns along Tenth and kept well above the public sidewalk.
function canopy(f: Face, t: number, w: number, near: boolean) {
  const foot = 32.14,
    crown = 33.31,
    depth = 1.55
  const a = f.at(t - w / 2, foot, 0.006),
    b = f.at(t + w / 2, foot, 0.006)
  const c = f.at(t + w / 2, foot, depth),
    d = f.at(t - w / 2, foot, depth)
  const l = f.at(t - 0.39 * w, crown, 0),
    r = f.at(t + 0.39 * w, crown, 0)
  f.g.quad(d, c, r, l, 0x383638)
  f.g.quad(a, b, c, d, 0x242325)
  for (const q of [
    [d, l, a],
    [b, r, c],
  ]) {
    const i = f.g.pos.length / 3
    for (const v of q) f.g.vertex(...v, slate)
    f.g.idx.push(i, i + 1, i + 2)
  }
  f.box(0x302f2f, t, foot - 0.19, depth / 2, w, 0.38, depth)
  if (near) f.plate(0x847867, t, foot - 0.38, depth + 0.01, w, 0.045)
}

// Two nearly windowless street elevations share the cap and corner pier.
// Six large east-west fields and five along Brazos, counted in the 2025 photo.
function screen(f: Face, low: number, top: number, north: boolean, near: boolean) {
  const { length: w, m } = f,
    n = north ? 6 : 5,
    pitch = w / n,
    belt = 32.39
  masonry(f, belt, top, brick)
  f.plate(0x714e44, m, (low + belt) / 2, 0, w, belt - low)
  f.plate(0x203734, m, belt - 0.571, 0.02, w, 0.5)
  f.box(trim, m, belt - 0.121, 0.068, w, 0.341, 0.289)
  f.box(trim, m, top + 0.19, 0.039, w, 0.38, 0.289)
  for (let i = 0; i <= n; i++) {
    const t = i * pitch
    f.box(trim, t, (belt + top) / 2, 0.053, 0.187, top - belt, 0.262)
    if (i < n) {
      f.plate(edge, t, belt - 0.53, 0.038, 0.169, 0.617)
      if (near) {
        f.plate(0x5b5044, t + 0.127, (belt + top) / 2, 0.014, 0.069, top - belt)
        for (let j = 0; j < 4; j++)
          f.plate(
            0x4f3b33,
            t + ((j + 0.5) * pitch) / 4,
            (low + belt - 0.86) / 2,
            0.036,
            0.026,
            belt - low - 0.86
          )
        f.box(0x514940, t + 0.47 * pitch, belt + 1.89, 0.168, 0.14, 0.183, 0.342)
        f.plate(0x938370, t + 0.47 * pitch, belt + 1.86, 0.349, 0.121, 0.079)
      }
    }
  }
  if (north) {
    const t = w - pitch
    glazing(f, t, 30.39, 6.55, 3.15, 6)
    for (let k = -3; k <= 3; k++) f.plate(ironFrame, t + k * 1.092, 30.39, 0.104, 0.076, 3.168)
    f.plate(ironFrame, t, 31.106, 0.109, 6.58, 0.092)
    canopy(f, t, pitch * 1.73, near)
  } else {
    const x = w - pitch * 1.5,
      width = pitch - 0.22
    f.plate(0xb9b5a4, x, 32.43, 0.18, width, 3.91)
    f.plate(0xe0dac9, x + 0.38, 32.321, 0.2, width - 0.965, 3.622)
    if (near) {
      for (let i = 0; i < 17; i++)
        f.plate(0xbcb8ad, x + 0.38, 30.67 + i * 0.199, 0.216, width - 0.97, 0.028)
      f.box(0xd6ccba, x, 34.28, 0.113, width, 0.32, 0.326)
    }
  }
}
const ironFrame = 0x282b2c

function service(f: Face, base: number, top: number, c: number, near: boolean) {
  masonry(f, base, top, c)
  if (f.length < 0.5) return
  f.plate(edge, f.m, top - 0.72, 0.021, f.length, 0.178)
  f.plate(trim, f.m, top - 0.12, 0.043, f.length, 0.222)
  if (!near || f.length < 3.17) return
  const n = Math.ceil(f.length / 5.33)
  for (let k = 0; k < n; k++)
    f.plate(0x57483e, ((k + 0.5) * f.length) / n, (base + top) / 2, 0.027, 0.042, top - base)
  f.plate(0x5b534b, f.m, base + 0.82, 0.046, f.length, 1.64)
}

function crest(g: Batch) {
  const cross = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, h, z]
  }
  for (const v of [362.12, 375.55]) {
    g.quad(
      cross(39.54, v, 38.02),
      cross(58.44, v, 38.02),
      cross(58.44, 369.2, 38.91),
      cross(39.54, 369.2, 38.91),
      0x8c8a81
    )
  }
  for (const u of [39.54, 58.44]) {
    const start = g.pos.length / 3
    for (const p of [cross(u, 362.12, 38.02), cross(u, 375.55, 38.02), cross(u, 369.2, 38.91)])
      g.vertex(...p, 0xa2937b)
    g.idx.push(start, start + 1, start + 2)
  }
}

// Large low-poly dishes and a thin metal silhouette break the skyline.
// Positions and angles are artistic approximations of the public exterior.
function rooftop(g: Batch, near: boolean) {
  for (const [u, v, y, r, tilt] of [
    [85.6, 385, 41.98, 2.38, 0.51],
    [80.4, 385.3, 41.98, 2.03, -0.39],
    [69.2, 380.9, 45.62, 1.76, -0.31],
    [62, 383.4, 45.62, 1.45, 0.66],
  ]) {
    const [x, z] = avenue(u, v),
      height = y + r * 1.12
    g.cyl(slate, x, y + r * 0.47, z, 0.108, r * 0.96, 0, 0, 7)
    const ring = (a: number): V => {
      const t = r * Math.cos(a),
        d = r * Math.sin(a)
      return [x + t, height + d * tilt, z + d * Math.sqrt(1 - tilt * tilt)]
    }
    const n = near ? 18 : 9
    const j = g.pos.length / 3
    g.vertex(x, height - r * 0.42, z + r * tilt * 0.31, 0x887f70)
    for (let k = 0; k < n; k++) {
      g.vertex(...ring((k * 2 * Math.PI) / n), 0xd8d5c2)
      g.idx.push(j, j + 1 + k, j + 1 + ((k + 1) % n))
    }
  }
  const [x, z] = avenue(63.89, 376.09)
  g.cyl(0x9a9b97, x, 54.89, z, 0.089, 9.54, 0, 0, 6)
  for (let i = 0; i < 4; i++) {
    const h = 51.1 + i * 2.5
    g.box(0x8b908e, x, h, z, 1.36, 0.079, 0.115)
    if (i < 3 && near)
      for (const side of [-1, 1]) {
        g.box(slate, x + 0.57 * side, h + 1.25, z, 0.069, 2.56, 0.069)
        g.box(0x858686, x, h + 1.25, z, 0.044, 2.749, 0.044, 0, 0, side * 0.425)
      }
  }
}

export function stationExterior(
  b: Building,
  g: Batch,
  ground: (x: number, z: number) => number,
  near: boolean,
  probe = 0.5
) {
  const start = g.uv.length
  const main = b.id === studioId
  const plates = stationPlates(b)
  for (const [i, [p, base, top]] of plates.entries()) {
    g.cap(p, top, base === null ? 0x818178 : slate)
    for (const [j, a] of p.entries()) {
      const second = p[(j + 1) % p.length]
      const f = wall(g, a, second, 0)
      if (main && i === 0 && j >= 10) continue
      const shared = main && i === 1 && (j === 1 || j === 2)
      const low = shared ? plates[0][2] : (base ?? Math.min(ground(...a), ground(...second)) - 0.81)
      if (main && i === 1 && (j === 0 || j === p.length - 1)) {
        screen(f, low, top, j === 0, near)
      } else if (base !== null) {
        f.plate(i === 2 ? 0x7e786c : 0x645e55, f.m, (base + top) / 2, 0, f.length, top - base)
        f.plate(trim, f.m, top - 0.135, 0.038, f.length, 0.238)
        if (near)
          for (let k = 0.67; k < f.length; k += 0.72)
            f.plate(0x514e47, k, (base + top) / 2, 0.024, 0.039, top - base)
      } else service(f, low, top, main ? 0x90806a : 0x99948a, near)
    }
  }
  if (main) {
    crest(g)
    rooftop(g, near)
  }
  probeWindows(g, start, probe)
}
