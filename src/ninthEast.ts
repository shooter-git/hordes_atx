import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { probeWindows, windowBand } from './windowGrid'

const cream = 0xe6d6c2,
  bronze = 0x54463c,
  limestone = 0xe0cdb1,
  iron = 0x373638

function pane(
  f: Face,
  t: number,
  y: number,
  width: number,
  h: number,
  d: number,
  bays: number,
  floor: number
) {
  f.plate(0x283746, t, y, d, width, h)
  windowBand(f.g, bays, floor, Math.floor(t * 13))
}

function ridge(g: Batch, near: boolean) {
  // The upper two survey plates sample one continuous east-west gable.
  const edge = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, h, z]
  }
  const west = -13.99,
    east = 29.91,
    center = 376.94,
    half = 11.9
  for (const sign of [-1, 1]) {
    const v = center + sign * half
    g.quad(
      edge(west, v, 80.92),
      edge(east, v, 80.92),
      edge(east, center, 90.1),
      edge(west, center, 90.1),
      0x837a6b
    )
    if (near)
      for (let i = 1; i < 23; i++) {
        const u = west + ((east - west) * i) / 23
        g.quad(
          edge(u, v, 80.96),
          edge(u + 0.068, v, 80.96),
          edge(u + 0.068, center, 90.1),
          edge(u, center, 90.1),
          0xaba399
        )
      }
  }
  for (const u of [west, east]) {
    const f = wall(g, avenue(u, center - half), avenue(u, center + half), 0)
    for (let i = -12; i < 12; i++) {
      const a = (i * half) / 12,
        b = ((i + 1) * half) / 12
      const peak = (t: number) => 90.1 - (9.18 * Math.abs(t)) / half
      const l = f.m + a,
        r = f.m + b
      g.quad(f.at(l, 80.92, 0), f.at(r, 80.92, 0), f.at(r, peak(b), 0), f.at(l, peak(a), 0), 0x222431)
      g.quad(
        f.at(l, Math.max(80.92, peak(a) - 0.87), 0.07),
        f.at(r, Math.max(80.92, peak(b) - 0.87), 0.07),
        f.at(r, peak(b), 0.07),
        f.at(l, peak(a), 0.07),
        cream
      )
      if (i !== -12 && near) f.plate(0x9d9083, l, (80.92 + peak(a)) / 2, 0.04, 0.067, peak(a) - 80.92)
    }
    for (let i = 1; i < 6; i++)
      f.plate(bronze, f.m, 80.92 + i * 1.45, 0.052, f.length * (1 - (i * 1.45) / 9.18), 0.09)
  }
}

// Masonry UV ranges are shared with the other hand-finished city walls.
function course(
  f: Face,
  color: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  brick = false,
  cols = 0,
  rows = 0
) {
  f.plate(color, t, y, d, w, h)
  const u = brick ? 1000 : 3000,
    a = cols || w / (brick ? 0.253 : 0.84),
    b = rows || h / (brick ? 0.102 : 0.38)
  f.g.uv.splice(-8, 8, u, 0, u + a, 0, u + a, b, u, b)
}

// A single band closes a row of openings. Only the two gable folds need
// separate returns. This keeps the long elevations inexpensive.
function spandrels(f: Face, bottom: number, step: number, near: boolean) {
  const bottomLip = 0.166 * step
  for (let i = 0; i <= 12; i++) {
    const y = bottom + step * i,
      lo = i ? y - bottomLip : y,
      hi = i < 12 ? y + bottomLip : y
    course(f, cream, f.m, (lo + hi) / 2, 0.041, f.length, hi - lo, false, Math.ceil(f.length / 2.43), 1)
    if (!near) continue
    if (i) {
      f.g.quad(
        f.at(0, lo, 0.041),
        f.at(f.length, lo, 0.041),
        f.at(f.length, lo, -0.166),
        f.at(0, lo, -0.166),
        0x796d61
      )
      f.plate(0x827363, f.m, y - step * 0.679, -0.076, f.length, 0.074)
    }
    if (i < 12)
      f.g.quad(
        f.at(0, hi, 0.041),
        f.at(f.length, hi, 0.041),
        f.at(f.length, hi, -0.166),
        f.at(0, hi, -0.166),
        0xcebcaa
      )
  }
}

function windowStack(
  face: Face,
  j: number,
  fold: boolean,
  k: number,
  low: number,
  step: number,
  near: boolean
) {
  const r = face.length,
    h = step * 12,
    mid = low + h / 2
  const l = fold && k === 1 ? 0 : 0.137 * r,
    u = fold && k === 0 ? r : 0.863 * r
  const m = (l + u) / 2
  for (let i = 0; i < 12; i++) {
    const y = low + (i + 0.5) * step
    // Glass sits behind the stone and extends a little under the jamb.
    face.plate(
      0x283746,
      m + (fold && near ? (k ? -0.072 : 0.072) : 0),
      y,
      near ? -0.16 : 0,
      u - l + (fold && near ? 0.156 : 0.012),
      step * 0.705
    )
    windowBand(face.g, fold ? 1 : 2, i + 2, j * 5 + k)
  }
  if (!fold) face.plate(0x776859, m, mid, near ? -0.096 : 0.003, 0.113, h)
  if (fold && k === 1) face.plate(bronze, 0.038, mid, near ? -0.004 : 0.008, 0.076, h)
  for (const [a, b, x] of [
    [0, l, l],
    [u, r, u],
  ]) {
    if (a === b) continue
    course(face, cream, (a + b) / 2, mid, 0.025, b - a, h, false, 1, 12)
    if (!near) continue
    face.g.quad(
      face.at(x, low, 0.025),
      face.at(x, low + h, 0.025),
      face.at(x, low + h, -0.16),
      face.at(x, low, -0.16),
      0x948477
    )
    face.plate(0x605349, x + (x === l ? 0.043 : -0.043), mid, -0.123, 0.089, h)
  }
}

// Six bays on Congress. The middle two fold in, returning to the front
// plane at their shared pier. Window planes carry a common skyline probe.
function tower(f: Face, west: boolean, low: number, top: number, near: boolean) {
  const rows = 12,
    n = west ? 6 : Math.round(f.length / 4.6),
    w = f.length / n,
    step = (top - low - 3.86) / rows
  for (let j = 0; j < n; j++) {
    const fold = west && (j === 2 || j === 3)
    for (let k = 0; k < (fold ? 2 : 1); k++) {
      const along = fold ? w / 2 : w,
        t = j * w + k * along
      const a = fold && k === 1 ? -1.65 : 0,
        b = fold && k === 0 ? -1.65 : 0
      const [x, , z] = f.at(t, 0, a),
        [X, , Z] = f.at(t + along, 0, b)
      const face = wall(f.g, [x, z], [X, Z], 0)
      const h = low + rows * step
      windowStack(face, j, fold, k, low, step, near)
      if (west) spandrels(face, low, step, near)
      if (fold)
        for (const y of [low, h]) {
          const i = f.g.pos.length / 3
          for (const p of [f.at(t, y, 0), f.at(t + along, y, 0), f.at(t + (k ? 0 : along), y, -1.65)])
            f.g.vertex(...p, 0xb49981)
          f.g.idx.push(i, i + 1, i + 2)
        }
      if (near && west) face.plate(0xc0afa0, 0.025, (low + h) / 2, 0.014, 0.05, h - low)
    }
  }
  if (!west) spandrels(f, low, step, near)
  course(f, cream, f.m, top - 1.93, 0, f.length, 3.86, false, n * 2, 3)
  pane(f, f.m, top - 2.19, f.length - 0.51, 2.15, 0.04, n * 3, 14)
  if (near) {
    for (let k = 1; k < 3 * n; k++) f.plate(0xb4a99b, (k * w) / 3, top - 2.19, 0.08, 0.083, 2.16)
    f.box(cream, f.m, top - 0.26, 0.07, f.length, 0.51, 0.28)
    f.plate(0x917f71, f.m, top - 3.55, 0.062, f.length, 0.137)
  }
}

function lobby(f: Face, light: Batch, low: number, top: number, near: boolean, front: boolean) {
  const n = Math.round(f.length / 4.88),
    pitch = f.length / n,
    h = top - low
  course(f, 0xbca797, f.m, (top + low) / 2, 0, f.length, h, false, n * 4, 10)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * pitch
    pane(f, t, low + h * 0.49, pitch - 0.67, h * 0.79, 0.042, 3, 0)
    f.plate(0x978679, t, low + h * 0.54, 0.067, pitch - 0.65, 0.39)
    if (near) {
      f.box(cream, i * pitch + 0.19, low + h * 0.49, 0.11, 0.49, h * 0.98, 0.45)
      for (const sign of [-1, 1])
        f.plate(bronze, t + (sign * (pitch - 0.67)) / 6, low + h * 0.49, 0.08, 0.083, h * 0.79)
    }
  }
  f.box(cream, f.m, top - 0.47, 0.22, f.length, 0.94, 0.51)
  if (front) {
    f.box(bronze, f.m, low + 3.84, 1.14, 7.89, 0.31, 2.36)
    f.plate(0xffdd99, f.m, low + 3.82, 2.33, 7.6, 0.072, light)
    for (const sign of [-1, 1]) f.box(cream, f.m + sign * 3.41, low + 1.88, 0.26, 0.53, 3.76, 0.57)
  }
}

function historic(f: Face, light: Batch, near: boolean, grade: (x: number, z: number) => number) {
  const pitch = 7.25
  // North to south, four party walls interrupt the City's single long edge.
  for (let j = 0; j < 4; j++) {
    const t = (j + 0.5) * pitch,
      [x, , z] = f.at(t, 0, 0.25),
      h = grade(x, z)
    const top = [34.39, 34.09, 33.92, 34.49][j],
      c = [0xbcaa8b, 0xe2dfd4, 0x886452, 0xb8835d][j]
    course(f, c, t, (top + h - 1) / 2, 0, pitch, top - h + 1, true)
    for (let k = 0; k < 3; k++) {
      const u = t + (k - 1) * 2.03
      f.plate(bronze, u, h + 6.47, 0.048, 1.28, 2.87)
      pane(f, u, h + 6.47, 1.087, 2.68, 0.067, 1, 1)
      if (near) {
        f.box(cream, u, h + 4.97, 0.096, 1.42, 0.133, 0.28)
        f.plate(iron, u, h + 6.62, 0.092, 1.09, 0.083)
        for (const side of [-1, 1]) {
          const p = u + side * 0.54
          f.g.quad(
            f.at(p, h + 5.1, 0.069),
            f.at(p, h + 7.8, 0.069),
            f.at(p + side * 0.09, h + 7.85, 0.179),
            f.at(p + side * 0.09, h + 5.04, 0.179),
            0x54473d
          )
        }
        if (j === 1)
          for (let i = -3; i < 3; i++) {
            const x = i * 0.21,
              y = (i + 1) * 0.21
            const head = (t: number) => h + 7.86 - 0.225 * t * t
            f.g.quad(
              f.at(x + u, head(x), 0.109),
              f.at(y + u, head(y), 0.109),
              f.at(y + u, head(y) + 0.124, 0.137),
              f.at(x + u, head(x) + 0.124, 0.137),
              0xbeb4a4
            )
          }
        if (j === 1) f.plate(0xa69781, u, h + 7.22, 0.098, 1.04, 1.12)
      }
    }
    if (j === 3) {
      pane(f, t, h + 1.79, 6.52, 3.5, 0.049, 5, 0)
      for (let k = 1; k < 5; k++) f.plate(iron, t + ((k - 2.5) * 6.52) / 5, h + 1.79, 0.103, 0.084, 3.51)
      f.plate(bronze, t, h + 2.71, 0.105, 6.52, 0.093)
      f.plate(bronze, t, h + 0.214, 0.114, 6.52, 0.333)
      f.box(iron, t, h + 3.69, 0.72, pitch, 0.192, 1.52)
      f.plate(0xffdba9, t, h + 3.71, 1.5, 5.31, 0.066, light)
    } else {
      // An original, continuous band of paint over staggered plywood seams.
      const start = j * pitch,
        height = (a: number) => h + 1.56 + 0.84 * Math.sin(a * 0.646 - 0.68) + 0.28 * Math.sin(a * 1.17)
      const count = near ? 16 : 6
      for (let k = 0; k < count; k++) {
        const a = start + (k * pitch) / count,
          b = start + ((k + 1) * pitch) / count
        const A = height(a),
          B = height(b),
          lower = h - 0.55
        const stripe = (c: number, l: number, r: number, L: number, R: number) =>
          f.g.quad(
            f.at(a, l, 0.079),
            f.at(b, r, 0.079),
            f.at(b, R, 0.079),
            f.at(a, L, 0.079),
            c,
            1,
            1,
            0.64
          )
        stripe(0x3d7082, lower, lower, A - 0.36, B - 0.36)
        stripe(0xd3b96c, A - 0.36, B - 0.36, A + 0.23, B + 0.23)
        stripe(0xb66146, A + 0.23, B + 0.23, h + 3.76, h + 3.76)
      }
      if (near) {
        for (let k = 0; k < 8; k++) f.plate(iron, start + (k * pitch) / 8, h + 1.61, 0.088, 0.031, 4.28)
        f.plate(bronze, t, h + 0.128, 0.113, pitch, 0.218)
        f.plate(0x342b2a, t, h + 3.66, 0.109, pitch, 0.163)
      }
    }
    f.box(c, t, top - 0.15, 0.101, pitch, 0.3, 0.37)
    f.plate(bronze, t, h + 3.86, 0.11, pitch, 0.16)
    if (near) {
      f.plate(limestone, t, top - 0.728, 0.105, pitch, 0.125)
      if (j === 1)
        for (let k = 0; k < 13; k++)
          f.plate(0xc1b6a4, t + (k - 6) * 0.53, top - 0.54, 0.126, 0.198, 0.177)
    }
  }
}

// One continuous limestone gallery wraps around the Ninth Street corner.
// The footprint includes the posts. The brick upper walls sit behind them.
function corner(g: Batch, light: Batch, near: boolean, grade: (x: number, z: number) => number) {
  const front = avenue(-14.5, 432.84),
    corner = avenue(-14.5, 446.4),
    back = avenue(30.64, 446.1),
    end = avenue(30.57, 432.54)
  // At the party line the wall returns from the outer footprint to the
  // recessed gallery. Continue below terrain so the back of the lot is sealed.
  const slab = wall(g, avenue(-18.337, 432.84), front, 0)
  const base = grade(...front) - 1.5
  course(slab, 0xb8835d, slab.m, (base + 33.34) * 0.5, 0, slab.length, 33.34 - base, true)
  for (const [index, a, b] of [
    [0, front, corner],
    [1, corner, back],
  ] as const) {
    const f = wall(g, a, b, 0),
      width = f.length,
      n = index ? 15 : 5,
      w = width / n
    const cx = index ? 6 : 2
    const [x, , z] = f.at(f.m, 0, 0),
      floor = grade(x, z)
    course(f, limestone, f.m, (floor + 33.4 - 1.5) / 2, 0, width, 33.4 - floor + 1.5)
    course(f, 0xb87c5c, f.m, 40.05, 0, width, 13.3, true)
    for (const v of [0, cx - 0.205, cx + 1.205, n])
      f.plate(cream, v * w + (v === 0 ? 0.26 : v === n ? -0.26 : 0), 39.95, 0.029, 0.54, 13.1)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * w,
        center = i === cx
      for (let j = 0; j < 5; j++) {
        const y = [26.29, 31.29, 35.81, 39.91, 44.04][j]
        const l = center ? w * 1.13 : w * 0.52,
          h = j >= 2 ? 2.14 : j === 1 ? 2.55 : 3.35
        f.plate(bronze, t, y, 0.044, l + 0.18, h + 0.21)
        pane(f, t, y, l, h, 0.068, center ? 2 : 1, j)
        if (near) {
          if (!index || j < 2) {
            for (const side of [-1, 1]) {
              const x = t + l * 0.5 * side
              f.g.quad(
                f.at(x, y - h * 0.5, 0.068),
                f.at(x, y + h * 0.5, 0.068),
                f.at(x + side * 0.08, y + h * 0.5 + 0.07, 0.158),
                f.at(x + side * 0.08, y - h * 0.5 - 0.07, 0.158),
                0x746053
              )
            }
            const q = y + h * 0.5
            f.g.quad(
              f.at(t - l * 0.5, q, 0.068),
              f.at(t + l * 0.5, q, 0.068),
              f.at(t + l * 0.5 + 0.08, q + 0.07, 0.158),
              f.at(t - l * 0.5 - 0.08, q + 0.07, 0.158),
              0x51463f
            )
          }
          f.plate(iron, t, y + 0.42, 0.092, l, 0.061)
          f.plate(0xcca886, t, y - h / 2 - 0.174, 0.103, l + 0.39, 0.166)
          if (center) f.plate(iron, t, y, 0.094, 0.078, h)
        }
      }
    }
    for (const y of [33.54, 37.72, 41.92, 46.1]) {
      f.plate(cream, f.m, y, 0.067, width, 0.104)
      f.plate(limestone, (cx + 0.5) * w, y, 0.085, w * 2.01, 0.56)
    }
    f.box(cream, f.m, 46.47, 0.173, width, 0.456, 0.61)
    if (near) f.box(0x9c8f7d, f.m, 46.17, 0.16, width, 0.107, 0.52)
    if (!index) f.plate(0xffdfa5, (cx + 0.5) * w, 28.32, 0.103, 3.08, 0.091, light)
  }
  for (const [a, b] of [
    [back, end],
    [end, front],
  ]) {
    const f = wall(g, a, b, 0)
    const bottom = a === back ? base : 33.1
    course(f, 0x9c705a, f.m, (46.7 + bottom) / 2, 0, f.length, 46.7 - bottom, true)
  }
  g.cap([front, corner, back, end], 46.7, 0x93877b)
  // Smaller mechanical level behind the cornice, not another full floor.
  const inset = [avenue(-10.7, 434.12), avenue(-10.7, 444.8), avenue(29.6, 444.53), avenue(29.6, 433.87)]
  g.cap(inset, 50.3, 0x8d8a84)
  for (let i = 0; i < 4; i++) {
    const f = wall(g, inset[i], inset[(i + 1) % 4], 0)
    f.plate(0x998473, f.m, 48.5, 0, f.length, 3.6)
    f.plate(0x5e5b53, f.m, 49.86, 0.039, f.length, 0.48)
  }
  for (const [a, b, depth] of [
    [avenue(-18.25, 432.84), avenue(-18.19, 447.41), 3.86],
    [avenue(-18.19, 447.41), avenue(30.73, 447.11), 1.13],
  ] as const) {
    const f = wall(g, a, b, 0),
      n = Math.round(f.length / 3.72)
    f.box(iron, f.m, 29.09, -depth * 0.5, f.length, 0.335, depth)
    for (const y of [29.39, 30.26]) f.plate(bronze, f.m, y, 0.042, f.length, 0.087)
    for (let i = 0; i < n; i++) {
      const t = (i * f.length) / n
      f.box(cream, t, 26.23, -0.104, 0.204, 5.51, 0.202)
      f.plate(iron, t, 29.77, 0.035, 0.104, 1.05)
      if (near) {
        f.plate(limestone, t, 28.79, 0.072, 0.324, 0.228)
        for (let k = 1; k < 15; k++)
          f.plate(iron, t + (k * f.length) / (15 * n), 29.76, 0.028, 0.032, 1.03)
      }
    }
  }
}

export function ninthEastWall(
  f: Face,
  light: Batch,
  layer: number,
  edge: number,
  low: number,
  top: number,
  near: boolean,
  grade: (x: number, z: number) => number,
  probe: number
): boolean {
  const { g } = f,
    start = g.uv.length
  if (layer === 0) {
    if (edge === 0 || edge === 11) lobby(f, light, low, top, near, edge === 0)
    else if (edge === 2) lobby(f, light, low, 35.7, near, false)
    else if (edge === 4) {
      historic(f, light, near, grade)
      g.cap(
        [avenue(-17.51, 390.87), avenue(-17.48, 403.82), avenue(30.43, 404.14), avenue(30.72, 390.1)],
        35.7,
        0x938e85
      )
      g.cap(
        [
          avenue(-18.49, 403.84),
          avenue(-18.337, 432.84),
          avenue(-14.5, 432.84),
          avenue(30.57, 432.54),
          avenue(30.43, 404.14),
          avenue(-17.48, 403.82),
        ],
        top,
        0x9a9185
      )
      const step = wall(g, avenue(-17.48, 403.82), avenue(30.43, 404.14), 0)
      step.plate(0xb4a494, step.m, (35.7 + top) / 2, 0, step.length, 35.7 - top)
    } else if (edge === 5) corner(g, light, near, grade)
    else return false
  } else if (layer === 2) {
    if (edge === 0 || edge === 4 || edge === 5) tower(f, edge === 5, low, top, near)
    else return false
  } else if (layer === 3 && edge === 0) ridge(g, near)
  probeWindows(g, start, probe)
  return true
}
