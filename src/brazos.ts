import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { brazosColumns, brazosPlates } from './brazosPlan'
import { probeWindows, windowBand } from './windowGrid'
export { brazosPlates } from './brazosPlan'

const cream = 0xf0dfc5,
  stone = 0xd6c6aa,
  iron = 0x364448,
  wood = 0x997662,
  slate = 0x656561
type Grade = (x: number, z: number) => number

// Light ashlar courses. The narrower upper openings and paired bays are
// different at each level of the south wall.
function ashlar(f: Face, base: number, top: number, c = stone) {
  f.plate(c, f.m, (base + top) / 2, 0, f.length, top - base)
  const u = 3000,
    U = u + f.length / 0.59,
    v = base / 0.227,
    V = top / 0.227
  f.g.uv.splice(-8, 8, u, v, U, v, U, V, u, V)
}
function sash(
  f: Face,
  t: number,
  bottom: number,
  width: number,
  rise: number,
  count: number,
  story: number,
  near: boolean
) {
  const y = bottom + rise * 0.5
  f.plate(0x453e35, t, y, 0.023, width + 0.14, rise + 0.18)
  f.plate(0x243238, t, y, 0.052, width, rise)
  windowBand(f.g, count, story, Math.round(t * 5))
  if (!near) return
  for (const s of [-1, 1]) {
    const x = t + (s * width) / 2
    f.g.quad(
      f.at(x, bottom, 0.055),
      f.at(x, bottom + rise, 0.055),
      f.at(x + s * 0.094, bottom + rise + 0.081, 0.146),
      f.at(x + s * 0.094, bottom - 0.072, 0.146),
      0x897964
    )
  }
  for (let i = 1; i < count; i++) f.plate(cream, t + (i / count - 0.5) * width, y, 0.079, 0.087, rise)
  f.plate(cream, t, bottom - 0.09, 0.108, width + 0.33, 0.124)
  f.plate(cream, t, bottom + rise + 0.11, 0.108, width + 0.33, 0.113)
}

function pediment(f: Face, near: boolean) {
  const { g, m } = f
  const left = m - 5.41,
    right = m + 5.41,
    base = 36.55,
    high = 38.65
  for (const d of [-1.34, 0.04]) {
    const j = g.pos.length / 3
    for (const q of [f.at(left, base, d), f.at(right, base, d), f.at(m, high, d)])
      g.vertex(...q, 0xe1cdac)
    g.idx.push(j, j + 1, j + 2)
  }
  for (const s of [-1, 1]) {
    const x = m + s * 5.41
    g.quad(f.at(m, high, -1.34), f.at(x, base, -1.34), f.at(x, base, 0.24), f.at(m, high, 0.24), cream)
    g.quad(
      f.at(m, high, 0.24),
      f.at(x, base, 0.24),
      f.at(x, base - 0.215, 0.24),
      f.at(m, high - 0.215, 0.24),
      stone
    )
    if (near) {
      for (let i = 0; i < 17; i++) {
        const k = (i + 0.6) / 17
        f.plate(iron, m + s * 4.56 * k, high - 0.406 - k * 1.78, 0.09, 0.124, 0.165)
      }
    }
  }
  for (const [y, h, d, c] of [
    [35.89, 0.25, 0.14, stone],
    [36.06, 0.16, 0.19, cream],
    [36.44, 0.117, 0.41, wood],
    [36.61, 0.22, 0.51, cream],
  ])
    f.box(c, m, y, d * 0.37, f.length + 0.18, h, d)
  if (near) {
    for (let i = 0; i < 28; i++) {
      const t = ((i + 0.5) * f.length) / 28
      f.box(0xb76c4d, t, 36.313, 0.19, 0.184, 0.345, 0.377)
      f.plate(0xda9174, t, 36.404, 0.39, 0.203, 0.13)
    }
    for (let i = 0; i < 34; i++) f.plate(iron, m + (i - 16.5) * 0.26, 35.98, 0.241, 0.095, 0.176)
  }
}

function southWall(f: Face, near: boolean) {
  const { length: w } = f
  // The gable and columns carry no inscription or emblem.
  pediment(f, near)
  const upper = [0.159, 0.365, 0.47, 0.578, 0.795, 0.923]
  for (const t of upper) sash(f, t * w, 33.5, 0.848, 1.635, 1, 2, near)
  if (near) {
    for (const t of [0.247, 0.452, 0.658]) {
      f.box(iron, w * t, 27.115, 0.254, 0.157, 0.384, 0.18)
      f.plate(0xfddeb2, w * t, 27.124, 0.349, 0.099, 0.218)
    }
  }
  for (const [i, t] of [0.16, 0.365, 0.478, 0.576, 0.812, 0.932].entries()) {
    const wide = i === 2 || i === 4,
      width = wide ? 1.267 : 0.792
    sash(f, t * w, 29.18, width, 2.595, wide ? 2 : 1, 1, near)
    if (near) f.plate(cream, t * w, 31.27, 0.083, width, 0.112)
  }
  for (const [i, t] of [0.16, 0.367, 0.579, 0.838].entries()) {
    const width = [1.45, 2.48, 2.5, 3.68][i]
    const door = i === 1
    const bottom = door ? 25.31 : 26
    const x = t * w
    sash(f, x, bottom, width, 28.08 - bottom, i === 3 ? 4 : 2, 0, near)
    if (near) {
      f.plate(cream, x, 27.43, 0.088, width, 0.143)
      if (door) {
        for (let k = 0; k < 3; k++)
          f.box(0xb6a88c, x, 25.242 - k * 0.123, 0.168 + k * 0.229, width + 0.51, 0.132, 0.248)
        for (const s of [-1, 1]) f.box(0xb79665, x + s * 0.101, 26.42, 0.131, 0.052, 0.554, 0.082)
      }
      if (i < 3)
        for (let k = 0; k < 8; k++) {
          const a = k / 8 - 0.5,
            b = a + 0.125,
            l = x + a * (width + 0.49),
            r = x + b * (width + 0.49)
          const arch = (p: number) => 28.35 - p * p
          f.g.quad(
            f.at(l, arch(a), 0.155),
            f.at(r, arch(b), 0.155),
            f.at(r, arch(b) + 0.203, 0.175),
            f.at(l, arch(a) + 0.203, 0.175),
            cream
          )
        }
    }
  }
  for (const t of [0.255, 0.47, 0.691]) {
    const x = t * w
    f.box(0xdfcaaa, x, 26.885, 0.106, 0.582, 3.31, 0.28)
    if (near) {
      f.box(cream, x, 25.338, 0.13, 0.792, 0.352, 0.461)
      f.box(cream, x, 28.225, 0.122, 0.816, 0.348, 0.436)
      for (let j = -1; j <= 1; j++) f.plate(iron, x + j * 0.209, 28.22, 0.363, 0.086, 0.103)
    }
  }
  if (near)
    for (const t of [0.262, 0.67]) {
      for (const s of [-1, 1]) {
        const x = t * w + s * 0.434
        f.box(cream, x, 34.369, 0.106, 0.725, 1.927, 0.32)
        f.box(0xe1ccab, x, 35.52, 0.163, 0.84, 0.458, 0.439)
        f.plate(0xac6749, x, 35.54, 0.394, 0.224, 0.204)
        for (let j = -1; j <= 1; j++) f.plate(0xbfac8c, x + j * 0.161, 34.146, 0.273, 0.039, 1.326)
      }
    }
}

// Two continuous decks, with six columns continuing through both levels.
function gallery(f: Face, grade: Grade, near: boolean) {
  const { g, length: w, m } = f
  for (const [top, h, c] of [
    [28.97, 0.38, 0xdfd4bc],
    [32.81, 0.73, 0xead7bc],
  ]) {
    f.box(c, m, top - h * 0.5, 1.56, w, h, 3.12)
    f.plate(0x9d8a74, m, top - h + 0.028, 3.137, w, 0.071)
  }
  for (const [x, z] of brazosColumns) {
    const low = grade(x, z) - 0.38
    g.cyl(cream, x, (low + 32.09) * 0.5, z, 0.146, 32.09 - low, 0, 0, near ? 10 : 6)
    if (near) {
      g.cyl(stone, x, low + 0.5, z, 0.198, 1, 0, 0, 8)
      for (const y of [28.51, 31.986]) g.cyl(0xf1e2ce, x, y, z, 0.228, 0.207, 0, 0, 8)
    }
  }
  for (const h of [29.1, 29.44, 30.127]) f.plate(cream, m, h, 3.017, w, 0.061)
  if (near) {
    for (let i = 0; i < 128; i++) f.plate(cream, ((i + 0.5) * w) / 128, 29.604, 3.006, 0.035, 1.082)
    for (let i = 0; i < 5; i++) {
      const t = ((i + 0.5) * w) / 5
      f.plate(wood, t, 29.25, 3.029, w / 5 - 0.31, 0.16)
      for (const y of [28.56, 32.09]) f.box(0x8b7655, t, y - 0.042, 1.58, 0.218, 0.085, 0.224)
    }
    for (let i = 0; i < 15; i++) {
      const x = ((i + 0.5) * w) / 15
      f.plate(iron, x, 32.458, 3.139, 1.135, 0.146)
      for (const s of [-1, 1]) {
        f.g.quad(
          f.at(x - 0.534, 32.448 - s * 0.071, 3.151),
          f.at(x + 0.534, 32.448 + s * 0.071, 3.151),
          f.at(x + 0.534, 32.473 + s * 0.071, 3.151),
          f.at(x - 0.534, 32.473 - s * 0.071, 3.151),
          cream
        )
      }
    }
    for (const x of [0, w]) for (const y of [29.13, 30.127]) f.box(cream, x, y, 1.56, 0.057, 0.051, 3.01)
  }
}

// The overhead doors are closed to play. Recess the dark face behind
// the bright street wall and round the two upper corners of each opening.
function arch(f: Face, l: number, r: number, floor: number, near: boolean) {
  const y = 27.98,
    d = 0.163
  const arc = [
    [l, floor],
    [l, y - 0.76],
    [l + 0.08, y - 0.36],
    [l + 0.26, y - 0.11],
    [l + 0.52, y],
    [r - 0.52, y],
    [r - 0.26, y - 0.11],
    [r - 0.08, y - 0.36],
    [r, y - 0.76],
    [r, floor],
  ]
  const start = f.g.pos.length / 3
  for (const [t, h] of arc) f.g.vertex(...f.at(t, h, 0.006), 0x181919)
  for (let i = 1; i < arc.length - 1; i++) f.g.idx.push(start, start + i, start + i + 1)
  for (let i = 1; i < arc.length; i++) {
    const [a, b] = arc[i - 1],
      [x, z] = arc[i]
    f.g.quad(
      f.at(a, b, d),
      f.at(a, b, 0.006),
      f.at(x, z, 0.006),
      f.at(x, z, d),
      i === 5 ? 0x5c605e : 0x99988e
    )
    if (z !== floor && x > a)
      f.g.quad(f.at(a, b, d), f.at(x, z, d), f.at(x, y + 0.03, d), f.at(a, y + 0.03, d), 0xe3e2db)
  }
  if (near) {
    f.plate(0x363732, (l + r) / 2, y - 0.26, 0.011, r - l - 0.88, 0.272)
    f.plate(0xcbc9bb, (l + r) / 2, y - 0.35, 0.017, r - l - 1.31, 0.06)
  }
}

function parkingFace(f: Face, top: number, floor: number, south: boolean, near: boolean) {
  const { length: w, m, g } = f
  const base = 28.79
  const pale = 0xe3e2db
  f.plate(0x202122, m, (top + base) / 2, 0, w, top - base)
  if (south) {
    for (const [l, r] of [
      [0.56, 4.52],
      [4.96, 9.31],
    ])
      arch(f, l, r, floor, near)
    for (const [l, r] of [
      [0, 0.56],
      [4.52, 4.96],
      [9.31, w],
    ])
      f.plate(pale, (l + r) / 2, (floor + 28.01) / 2, 0.163, r - l, 28.01 - floor)
    f.plate(pale, m, (28.01 + base) / 2, 0.163, w, base - 28.01)
  } else f.plate(pale, m, (floor + base) / 2, 0.163, w, base - floor)
  // Four bands turn the corner together. Widen the tips of the narrow
  // concrete blades where they meet a slab. Skip this relief in the distance.
  for (let k = 0; k < 4; k++) {
    const y = top - (k * (top - base)) / 4
    f.plate(0xb7ac9b, m, y - 0.448, 0.204, w, 0.896)
    f.plate(0x71675a, m, y - 0.935, 0.151, w, 0.078)
  }
  const count = south ? 53 : 24
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) * w) / count
    const c = [0xd0c3af, 0xdbcfb9, 0xcec1ac, 0xd6c8b5][i % 4]
    f.plate(c, t, (base + top) / 2, 0.386, 0.136, top - base)
    if (!near) continue
    for (const x of [t - 0.068, t + 0.068])
      g.quad(f.at(x, base, 0), f.at(x, top, 0), f.at(x, top, 0.386), f.at(x, base, 0.386), 0xa69885)
    for (let k = 0; k < 4; k++) {
      const y = top - (k * (top - base)) / 4
      g.quad(
        f.at(t - 0.118, y - 0.94, 0.394),
        f.at(t + 0.118, y - 0.94, 0.394),
        f.at(t + 0.118, y, 0.42),
        f.at(t - 0.118, y, 0.42),
        c,
        1,
        1,
        0.76
      )
    }
  }
  if (south) f.box(0xaea99e, w, (floor + top) / 2, 0.023, 0.49, top - floor, 0.484)
  g.quad(f.at(0, base, 0), f.at(w, base, 0), f.at(w, base, 0.163), f.at(0, base, 0.163), 0x8a7f72)
}

function hallRoof(g: Batch, p: Point[], low: number, ridge: number) {
  // The returns flatten over a narrow strip at the crest.
  const [A, B, C, D] = p
  const P = (a: Point, b: Point, k: number, y: number): V => [
    a[0] + (b[0] - a[0]) * k,
    y,
    a[1] + (b[1] - a[1]) * k,
  ]
  const cuts = [0, 0.41, 0.58, 1]
  for (let i = 0; i < 3; i++) {
    const a = cuts[i],
      b = cuts[i + 1],
      l = i ? ridge : low,
      r = i === 2 ? low : ridge
    const backA = P(A, D, a, l),
      foreA = P(B, C, a, l),
      backB = P(A, D, b, r),
      foreB = P(B, C, b, r)
    g.quad(backA, foreA, foreB, backB, i === 1 ? 0x867f76 : slate)
    const close = (a: V, b: V) => {
      const A: V = [a[0], low, a[2]],
        B: V = [b[0], low, b[2]]
      if (i === 1) {
        g.quad(a, b, B, A, stone)
        return
      }
      const first = g.pos.length / 3
      for (const p of [a, b, i === 0 ? B : A]) g.vertex(...p, stone)
      g.idx.push(first, first + 1, first + 2)
    }
    close(backA, backB)
    close(foreA, foreB)
  }
}

export function brazosExterior(b: Building, g: Batch, ground: Grade, near: boolean, probe = 0.5) {
  const start = g.uv.length
  const plates = brazosPlates(b)
  for (let i = 0; i <= 6; i++) {
    const [p, base, top] = plates[i]
    if (i === 1) hallRoof(g, p, top, 37.18)
    else if (i === 2) {
      // The front parapet steps slightly above the nearly flat front roof.
      g.cap(p, top, slate)
      hallRoof(g, [p[1], p[2], p[3], p[5]], top, 37.14)
    } else g.cap(p, top, i === 0 ? 0x918879 : 0x868278)
    for (let j = 0; j < p.length; j++) {
      const a = p[j],
        b = p[(j + 1) % p.length]
      const f = wall(g, a, b, 0)
      const h = base ?? Math.min(ground(...a), ground(...b)) - 0.94
      if ((i === 3 && j === 4) || (i === 4 && j === 2)) {
        // The taller, solid white wall north of the finned garage and its
        // plainer rear continuation follow their respective roof levels.
        f.plate(i === 4 ? 0xe4e3db : 0xc4bfb4, f.m, (top + h) / 2, 0, f.length, top - h)
        f.plate(0xbcb6aa, f.m, top - 0.09, 0.03, f.length, 0.17)
        continue
      }
      if (i === 5 && (j === 1 || j === 2)) {
        parkingFace(f, top, h, j === 1, near)
        continue
      }
      if (i === 2 && j === 2) {
        ashlar(f, h, top)
        southWall(f, near)
        gallery(f, ground, near)
        continue
      }
      // Mask common boundaries below neighboring slabs to remove coplanar
      // faces. The east wall of the garage is the uninterrupted backstop.
      if (
        (i === 0 && j === 4) ||
        (i === 1 && j === 1) ||
        (i === 1 && j === 2) ||
        (i === 2 && j === 4) ||
        (i === 3 && j === 3) ||
        (i === 5 && j === 3)
      )
        continue
      let floor = h
      if (i === 1 && j === 3) floor = plates[0][2]
      if (i === 2 && j === 5) floor = plates[1][2]
      if (i === 4 && j === 1) floor = plates[5][2]
      if (i === 4 && j === 3) floor = plates[3][2]
      ashlar(f, floor, top, i <= 2 ? 0xc4b398 : 0xb7ac98)
      if ((i === 1 && j === 0) || (i === 2 && j === 1)) {
        f.box(cream, f.m, top - 0.175, 0.076, f.length, 0.29, 0.248)
        if (near) {
          const n = Math.round(f.length / 4.35)
          for (let k = 0; k < n; k++) sash(f, ((k + 0.5) * f.length) / n, 30.45, 1.05, 2.28, 1, 1, false)
        }
      }
    }
  }
  probeWindows(g, start, probe)
}
