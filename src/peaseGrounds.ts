import type { Planting } from './trees'
import { peaseSigns, peaseSignPosts } from './peaseSigns'
import { peaseCourt } from './peaseCourt'
import { runs, terraces } from './peaseBarriers'
import { avenue as a } from './avenuePlan'
import { clippedHedges } from './churchGarden'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import { type Batch, type V, random } from './mesh'
import { lettering } from './rioLetters'
import type { Point } from './world'

const limestone = 0xcabd9e,
  cap = 0xe6dfc9,
  iron = 0x313a3b,
  zinc = 0x929b99
const pads: Point[] = [
  [-765.46, 132.46],
  [-755.2, 132.4],
  [-745, 132.3],
  [-765, 147.82],
  [-755, 147.7],
  [-744.9, 147.6],
]
const swings = [-764.7, -761.6, -758.5, -755.4]
const center = 169.36
const hardware = [
  [-723.4, center - 2.06, 0.46],
  [-723.4, center + 2.06, 0.46],
  [-724.04, 175.7, 0.119],
  [-723.45, 163.4, 0.126],
  [-728.65, 177.8, 0.45],
  [-728.65, 176.9, 0.41],
  [-728.65, 178.7, 0.41],
  [-767.7, 139.9, 0.115],
  [-744.7, 140, 0.115],
  [-731.7, 146.3, 0.75],
  ...[147.54, 148.32, 149.1, 149.88].map((v) => [-731.7, v, 0.445]),
  [-730.53, 146.6, 0.6],
  [-732, 145.1, 0.63],
  [-806, 138, 0.91],
  [-805.91, 140.17, 0.91],
]
const benchSites: Point[][] = []
for (const s of [-1, 1]) {
  const path: Point[] = []
  for (let j = 0; j <= 4; j++) path.push([-723.51 + 0.96 * (j / 4) ** 2, center + s * (2.56 + j * 0.785)])
  benchSites.push(path)
}
export function yardPosts() {
  const list = hardware.slice()
  for (const path of benchSites) for (const [u, v] of path) list.push([u, v, 0.282])
  for (const [u, v] of pads) list.push([u, v, 0.16])
  for (const u of swings) for (const v of [202.5, 204.87]) list.push([u, v, 0.083])
  for (let i = 1; i < swings.length; i++) list.push([(swings[i - 1] + swings[i]) / 2, 203.685, 0.309])
  return peaseSignPosts().concat(
    list.map(([u, v, r]) => {
      const [x, z] = a(u, v)
      return { x, z, r }
    })
  )
}
function rod(g: Batch, c: number, A: V, B: V, r: number, n = 6) {
  const dx = B[0] - A[0],
    dy = B[1] - A[1],
    dz = B[2] - A[2]
  g.cyl(
    c,
    (A[0] + B[0]) / 2,
    (A[1] + B[1]) / 2,
    (A[2] + B[2]) / 2,
    r,
    Math.hypot(dx, dy, dz),
    Math.atan2(dz, dy),
    -Math.atan2(dx, Math.hypot(dy, dz)),
    n
  )
}
function p(u: number, v: number, y: number): V {
  const [x, z] = a(u, v)
  return [x, y, z]
}
function streetEntry(g: Batch, h: Ground, planting: Planting) {
  const randomize = random(622559)
  // The two returned seats flare away from the broad central path.
  for (const path of benchSites) {
    const [u, v] = path[0],
      y = h(...a(u, v))
    const side = Math.sign(v - center)
    const pier = wall(g, a(-723.4, center + side * 2.06), a(-723.4, center + side * 2.06 - 1), y)
    pier.box(0x897b6c, 0, 0.55, 0, 1, 1.6, 0.79)
    for (let i = 0; i < 7; i++)
      for (const j of [-1, 1])
        pier.box(
          [limestone, 0xd0c5ad, 0xb8aa97, 0xddd2b9][Math.floor(randomize() * 4)],
          j * 0.253,
          0.101 + i * 0.189,
          0,
          0.497,
          0.18,
          0.816
        )
    pier.box(cap, 0, 1.358, 0, 1.09, 0.097, 0.9)
    pier.box(0x777263, 0, 1.421, 0, 1.058, 0.038, 0.874)
    const top = y + 0.568
    for (let i = 0; i < 4; i++) {
      const f = wall(g, a(...path[i]), a(...path[i + 1]), top)
      f.box(0x7a7162, f.m, -0.123, 0, f.length + 0.02, 0.08, 0.444)
      f.box(cap, f.m, -0.04, 0, f.length + 0.03, 0.097, 0.511)
      if (i % 2 === 0 || i === 3) {
        const t = i === 3 ? f.length - 0.12 : 0.09
        f.box(0xb1a085, t, -0.423, 0, 0.23, 0.589, 0.346)
        f.box(limestone, t, -0.186, 0, 0.293, 0.09, 0.394)
      }
    }
    const row = wall(g, a(-725, center + side * 4.23), a(-725, center + side * 4.23 - 1), y)
    // Keep the terminal branches irregular against the pale entrance.
    for (let j = -3; j <= 3; j++)
      for (let k = -1; k <= 1; k++) {
        const q = row.at(j * 0.477 + 0.157 * randomize(), 0.031, k * 0.625 + 0.13 * randomize())
        const height = 2.48 - 0.09 * j * j - 0.46 * Math.abs(k) + randomize() * 0.176
        planting.shrub(q, 0.586, height)
        planting.shrub([q[0], q[1] + 0.48, q[2]], 0.463, height - 0.42)
        if (!k)
          g.oval(0x354524, q[0], q[1] + height * 0.432, q[2], 0.581, height * 0.402, 0.569, 0, 0, 0, true)
      }
    for (let i = 0; i < 6; i++) {
      const v0 = center + side * (3 + i * 0.475),
        u0 = -723.6 - 0.13 * Math.sin(i),
        y0 = h(...a(u0, v0))
      g.box(0xb9b1a1, ...p(u0, v0, y0 + 0.12), 0.17, 0.252, 0.47, -0.306)
    }
  }
  // The unbranded marquee and the cast historical marker are separate objects.
  const marquee = wall(g, a(-728.65, 177.8), a(-728.65, 176.8), h(...a(-728.65, 177.8)))
  marquee.box(0xc6b997, 0, 0.795, 0, 3.18, 1.73, 0.49)
  for (const s of [-1, 1]) {
    marquee.box(limestone, 1.461 * s, 0.881, 0, 0.38, 2.065, 0.723)
    marquee.box(cap, 1.461 * s, 1.937, 0, 0.45, 0.086, 0.791)
  }
  marquee.plate(iron, 0, 1.036, 0.248, 2.538, 1.13)
  marquee.plate(0xe4e3d6, 0, 0.859, 0.257, 2.423, 0.677)
  for (const y of [0.705, 0.918, 1.112]) marquee.plate(0xa6a494, 0, y, 0.262, 2.41, 0.014)
  lettering(marquee, 'PEASE', 0, 1.397, 0.26, 0.2, 0xedeadf)
  const mark = wall(g, a(-723.45, 163.4), a(-723.45, 162.4), h(...a(-723.45, 163.4)))
  mark.box(zinc, 0, 0.777, 0, 0.082, 1.857, 0.078)
  mark.box(0x353e42, 0, 1.708, 0, 0.748, 0.923, 0.074)
  mark.plate(0x9d9e8d, 0, 1.708, 0.04, 0.727, 0.892)
  mark.plate(0x293030, 0, 1.708, 0.045, 0.686, 0.855)
  g.oval(0x343a38, ...mark.at(0, 2.107, 0), 0.222, 0.177, 0.042, -0.306 + Math.PI / 2)
  lettering(mark, '1876', 0, 2.005, 0.052, 0.08, 0xe0d9c7)
  for (let i = 0; i < 12; i++)
    mark.plate(0xa39982, 0, 1.875 - i * 0.043, 0.055, 0.449 + randomize() * 0.145, 0.013)
  const x = -724.04,
    z = 175.7,
    base = h(...a(x, z))
  for (const [r, b, t] of [
    [0.19, -0.33, 0.41],
    [0.085, 0.41, 2.96],
    [0.062, 2.96, 6.37],
    [0.048, 6.37, 11.1],
  ]) {
    g.cyl(zinc, ...p(x, z, base + (b + t) / 2), r, t - b, 0, 0, 10)
  }
  g.oval(0xa58c57, ...p(x, z, base + 11.18), 0.093, 0.107, 0.093)
  rod(g, 0xefe9d6, p(x + 0.08, z, base + 10.95), p(x + 0.114, z, base + 1.23), 0.005, 4)
  clippedHedges(
    g,
    h,
    [
      [-734.4, 157.95, -734.4, 163.45, 0.592, 0.96],
      [-734.12, 175.64, -734.12, 180.55, 0.58, 0.94],
    ],
    622559
  )
}

// Bare tubular frame in the City photographs. Padded feet remain in place.
function shade(g: Batch, h: Ground) {
  const enamel = 0xd3d8d4,
    blue = 0x173654
  const ends = pads.map(([u, v]) => p(u, v, 32.31))
  for (const [i, [u, v]] of pads.entries()) {
    const y = h(...a(u, v))
    rod(g, enamel, p(u, v, y), ends[i], 0.096, 10)
    g.cyl(blue, ...p(u, v, y + 0.956), 0.156, 1.89, 0, 0, 12)
    for (const y0 of [0.24, 1.72, 1.92, 4.49])
      g.cyl(y0 > 4 ? zinc : 0x102d4e, ...p(u, v, y + y0), y0 > 4 ? 0.113 : 0.16, 0.045, 0, 0, 10)
    for (const side of [-1, 1])
      g.oval(zinc, ...p(u + side * 0.092, v, 32.19), 0.022, 0.022, 0.022, 0, 0, 0, true)
  }
  const [L, R] = [-759.1, -751.4].map((u) => p(u, 140, 35.39))
  for (const [i, j] of [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [0, 3],
    [2, 5],
  ])
    rod(g, enamel, ends[i], ends[j], 0.079, 8)
  for (const i of [0, 2, 3, 5]) rod(g, enamel, ends[i], i % 3 ? R : L, 0.081, 8)
  for (const i of [1, 4]) rod(g, enamel, ends[i], p(-755.1, 140, 35.39), 0.071, 8)
  rod(g, enamel, L, R, 0.093, 8)
  for (const side of [-1, 1]) {
    const u = side === 1 ? -744.7 : -767.7,
      y = h(...a(u, 140))
    const f = wall(g, a(u, 140), a(u, 140 + side), y)
    rod(g, zinc, f.at(0, -0.21, 0), f.at(0, 2.4, 0), 0.071, 10)
    rod(g, zinc, f.at(0, 2.4, 0), f.at(0, 3.25, 1.2), 0.065, 8)
    f.box(0xe3e0cd, 0, 3.24, 1.19, 1.47, 0.925, 0.071)
    f.box(0xe3e0cd, 0, 3.75, 1.19, 1.22, 0.11, 0.071)
    f.plate(0xa4543b, 0, 3.136, 1.23, 0.658, 0.474)
    f.plate(0xe4e0d4, 0, 3.136, 1.233, 0.58, 0.396)
    f.box(0x984526, 0, 2.921, 1.3, 0.148, 0.087, 0.205)
    const loop = (i: number) =>
      f.at(0.218 * Math.cos((i * Math.PI) / 8), 2.953, 1.56 + 0.218 * Math.sin((i * Math.PI) / 8))
    for (let i = 0; i < 16; i++) rod(g, 0xaa512b, loop(i), loop(i + 1), 0.013, 5)
  }
}

const ochre = 0xd4952e,
  chain = 0x686a61
function equipment(g: Batch, h: Ground) {
  // South play yard. The U frames and the sag of each seat are part of
  // the geometry, so their profile survives a close pass on either side.
  const y = h(...a(-760, 203.6)) + 2.76
  let prev: V | undefined
  for (const [k, u] of swings.entries()) {
    for (const s of [-1, 1]) {
      const v = 203.685 + 1.185 * s
      const point = p(u, v, y - 0.25)
      rod(g, ochre, p(u, v, h(...a(u, v)) - 0.18), point, 0.054, 9)
      let q = point
      for (let i = 1; i <= 6; i++) {
        const b = (i * Math.PI) / 12
        const next = p(u, v - s * 0.25 * (1 - Math.cos(b)), y - 0.25 + 0.25 * Math.sin(b))
        rod(g, ochre, q, next, 0.054, 8)
        q = next
      }
      rod(g, ochre, q, p(u, 203.685, y), 0.054, 8)
    }
    const top = p(u, 203.685, y)
    if (prev) {
      rod(g, ochre, prev, top, 0.057, 9)
      const mid = (swings[k - 1] + u) / 2,
        bottom = h(...a(mid, 203.68)) + 0.54
      for (let j = 0; j <= 8; j++) {
        const x = mid + 0.077 * (j - 4),
          level = bottom + 0.009 * (j - 4) ** 2
        if (j === 0 || j === 8) {
          rod(g, chain, p(x, 203.685, y), p(x, 203.685, level), 0.009, 4)
          g.cyl(iron, ...p(x, 203.685, y - 0.046), 0.044, 0.078, 0, 0, 8)
        }
        if (j < 8)
          rod(
            g,
            0x28342c,
            p(x, 203.685, level),
            p(x + 0.077, 203.685, bottom + 0.009 * (j - 3) ** 2),
            0.026,
            5
          )
      }
    }
    prev = top
  }
  const base = h(...a(-731.7, 146.3))
  const paint = 0x305475
  for (const u of [-732.49, -730.92])
    for (const v of [145.56, 147.02]) {
      rod(g, paint, p(u, v, base - 0.28), p(u, v, base + 2.84), 0.054, 9)
      g.oval(0x926144, ...p(u, v, base + 2.855), 0.083, 0.064, 0.083)
    }
  g.box(0x494740, ...p(-731.7, 146.3, base + 1.15), 1.64, 0.14, 1.56, -0.306)
  for (const s of [-1, 1]) {
    const u = -731.7 + s * 0.77
    for (let k = 0; k < 8; k++) {
      const v = 145.61 + k * 0.19
      rod(g, 0x778ca1, p(u, v, base + 1.22), p(u, v, base + 2.11), 0.019)
    }
    rod(g, paint, p(u, 145.51, base + 2.11), p(u, 147.08, base + 2.11), 0.042)
    const roof = wall(g, a(-731.7, 146.3), a(-730.7, 146.3), base + 2.84)
    roof.box(0x6e5561, s * 0.52, 0.258, 0, 1.186, 0.084, 1.975, 0, -s * 0.477)
  }
  for (let i = 0; i < 6; i++) {
    rod(
      g,
      0x856552,
      p(-732.34, 145.42 - i * 0.18, base + 1.165 - i * 0.2),
      p(-731.09, 145.42 - i * 0.18, base + 1.165 - i * 0.2),
      0.048
    )
  }
  for (const s of [-1, 1]) {
    const u = -731.7 + 0.595 * s
    rod(g, paint, p(u, 144.3, base - 0.17), p(u, 145.55, base + 1.19), 0.052)
  }
  for (let i = 0; i < 10; i++) {
    const t = i / 10
    const pos = (r: number, s: number) =>
      p(-731.7 + s, 147 + r * 3.17, base + 1.178 - (3 * r * r - 2 * r * r * r) * 0.957)
    g.quad(pos(t, -0.48), pos(t + 0.1, -0.48), pos(t + 0.1, 0.48), pos(t, 0.48), 0x5b9093)
    for (const side of [-0.49, 0.49]) rod(g, 0x4f868b, pos(t, side), pos(t + 0.1, side), 0.079)
  }
  // Paired service tanks in the narrow strip behind the gym.
  for (const v of [138, 140.17]) {
    const base = h(...a(-806, v))
    g.cyl(0x919890, ...p(-806, v, base + 0.996), 0.951, 2.29, 0, 0, 16)
    for (const y of [0.22, 1.14, 2.105]) g.cyl(0x59605f, ...p(-806, v, base + y), 0.978, 0.05, 0, 0, 16)
    g.oval(0x868e82, ...p(-806, v, base + 2.12), 0.957, 0.132, 0.957)
  }
}
function fence(g: Batch, h: Ground) {
  for (const [x, z, X, Z] of runs) {
    const L = Math.hypot(X - x, Z - z)
    const n = Math.ceil(L / 2.85)
    const q = (d: number, off: number) => {
      const u = x + ((X - x) * d) / L,
        v = z + ((Z - z) * d) / L
      return p(u, v, h(...a(u, v)) + off)
    }
    for (let i = 0; i <= n; i++) {
      const t = (L * i) / n
      rod(g, chain, q(t, -0.19), q(t, 1.492), 0.035)
      if (i === n) continue
      for (const H of [1.442, 0.162]) rod(g, chain, q(t, H), q((L * (i + 1)) / n, H), 0.022, 5)
    }
    // Crossed wire on a bias. Clip the ends at the final post.
    for (let j = -5; j < L / 0.217; j++) {
      const t = j * 0.217,
        l = Math.max(t, 0),
        r = Math.min(L, t + 1.06)
      if (l >= r) continue
      for (const s of [-1, 1]) {
        const height = (d: number) => 0.802 + s * (d - t - 0.53) * 1.205
        const b = q(l, height(l)),
          e = q(r, height(r))
        g.quad(b, e, [e[0], e[1] + 0.009, e[2]], [b[0], b[1] + 0.009, b[2]], 0x767d75)
      }
    }
  }
}

function walls(g: Batch, h: Ground) {
  const randomize = random(709797)
  for (const [x, z, X, Z, du, dv] of terraces) {
    const length = Math.hypot(X - x, Z - z),
      n = Math.ceil(length / 1.46)
    const get = (i: number) => a(x + ((X - x) * i) / n, z + ((Z - z) * i) / n)
    const sample = (i: number, t: number) =>
      h(...a(x + ((X - x) * i) / n + t * du, z + ((Z - z) * i) / n + t * dv))
    for (let i = 0; i < n; i++) {
      const high =
        Math.max(sample(i, -0.55), sample(i + 1, -0.55), sample(i, 0), sample(i + 1, 0)) + 0.213
      const low = Math.min(sample(i, 1), sample(i + 1, 1), sample(i, 0), sample(i + 1, 0)) - 0.24
      const f = wall(g, get(i), get(i + 1), 0)
      f.box(0x938777, f.m, (high + low) / 2, 0, f.length + 0.012, high - low, 0.339)
      f.box(cap, f.m, high + 0.025, 0, f.length + 0.013, 0.119, 0.45)
      const levels = Math.max(1, Math.round((high - low) / 0.26))
      const step = (high - low) / levels
      for (let j = 0; j < levels; j++) {
        const breaks = j % 2 ? [0, 0.247, 0.717, 1] : [0, 0.478, 1]
        for (let k = 1; k < breaks.length; k++) {
          const f0 = f.length * breaks[k - 1],
            f1 = f.length * breaks[k]
          f.box(
            [0xb8a98f, 0xb3a68d, 0xc7baa5, 0xa79a81, 0xcebea3][Math.floor(randomize() * 5)],
            (f0 + f1) * 0.5,
            low + (j + 0.5) * step,
            0,
            f1 - f0 - 0.019,
            step - 0.017,
            0.363 + 0.022 * randomize()
          )
        }
      }
    }
  }
  // Open route between the two lengths of retaining wall at the back.
  for (let i = 0; i < 9; i++) {
    const u = -789.46 + i * 0.345,
      y = h(...a(u, 170.12))
    g.box(0xb5a58c, ...p(u, 170.12, y - 0.11), 0.357, 0.39, 3.51, -0.306)
  }
}
export function peaseGrounds(g: Batch, h: Ground, planting: Planting) {
  streetEntry(g, h, planting)
  equipment(g, h)
  shade(g, h)
  peaseCourt(g, h)
  peaseSigns(g, h)
  fence(g, h)
  walls(g, h)
}
