import { firstStairs, firstStairD } from './firstStairs'
import type { Batch, V } from './mesh'
import {
  firstAt,
  firstAbutment,
  firstRoadY,
  firstRoadHalf,
  firstWalkY,
  firstStart,
  firstEnd,
} from './firstPlan'
import { firstPiers, firstColumns, firstLights, firstStreetLights } from './firstSites'

// Drake Bridge. Independent station profiles for the six-lane roadway and
// Kinney's lower walks. The road renderer owns the asphalt and car lanes.
// Visual checks: Commons "1st Street Bridge Austin.JPG", Shoal Creek
// Conservancy's "Shedding Light on The Drake Bridge" and the Trail
// Conservancy's Drake Bridge Commons photos. No image data is embedded.
const axis = firstAt(0),
  angle = Math.atan2(axis.dx, axis.dz)
const concrete = 0xd1cabc,
  coping = 0xe0dacc,
  shadow = 0x8b867d,
  steel = 0x6b7470,
  enamel = 0x657d73,
  highlight = 0x94a89a,
  dark = 0x405650,
  paint = 0xe2dfce

function point(s: number, d: number, y: number): V {
  return [axis.x + s * axis.dx + d * axis.dz, y, axis.z + s * axis.dz - d * axis.dx]
}
function block(
  g: Batch,
  c: number,
  s: number,
  d: number,
  y: number,
  w: number,
  h: number,
  length: number
) {
  g.box(c, ...point(s, d, y), w, h, length, angle)
}

// Sweep a section without hidden faces or coincident seams at the
// overlook corners. All dimensions are metres in the shared bridge axes.
type Section = (s: number) => V[]
function sweep(g: Batch, stations: number[], colors: number[], section: Section) {
  let a = section(stations[0])
  for (const s of stations.slice(1)) {
    const b = section(s)
    for (let j = 0; j < colors.length; j++) g.quad(a[j], b[j], b[j + 1], a[j + 1], colors[j])
    a = b
  }
}
function samples(from: number, to: number, spacing: number) {
  const n = Math.ceil((to - from) / spacing)
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}

function structure(g: Batch) {
  // Closed girder ends against the two concrete abutments. The deep
  // longitudinal webs and cross beams remain visible from both trails.
  const breaks = [firstStart, -3, 0, ...firstPiers, firstAbutment]
  sweep(g, breaks, [0x696760], (s) => {
    const d = firstRoadHalf(s),
      y = firstAt(s).y - 0.37
    return [point(s, d, y), point(s, -d, y)]
  })
  for (let i = -3; i <= 3; i++) {
    const d = i * 3.17
    sweep(g, breaks, [steel, 0x454a49, 0x939589], (s) => {
      const y = firstAt(s).y
      return [
        point(s, d, y - 0.35),
        point(s, d, y - 1.645),
        point(s, d + 0.24, y - 1.66),
        point(s, d - 0.24, y - 1.68),
      ]
    })
  }
  for (let s = -17; s < firstAbutment; s += 9.15) {
    const y = firstAt(s).y
    block(g, steel, s, 0, y - 0.94, 22.8, 1.19, 0.08)
    block(g, 0x444943, s, 0, y - 1.55, 22.8, 0.08, 0.31)
  }
  for (const s of [firstStart, firstAbutment]) {
    const y = firstWalkY(s) - 0.07
    block(g, 0xb3ada0, s, 0, (y - 1) * 0.5, firstAt(s).w, y + 1, 1)
    block(g, 0x918c81, s, 0, y - 0.36, firstAt(s).w + 0.06, 0.54, 1.18)
    const top = firstAt(s).y - 0.24
    block(g, 0x847f77, s, 0, (y + top) * 0.5, firstRoadHalf(s) * 2, top - y, 1)
  }
  for (const s of firstPiers) {
    const top = firstAt(s).y - 2.36
    for (const d of firstColumns) {
      block(g, 0xbfb9aa, s, d, top * 0.5 - 0.42, 1.24, top + 0.9, 1.32)
      // A darker waterline follows the bases on the lake, not the trail.
      if (s < 163) block(g, 0x867967, s, d, 0.18, 1.255, 0.52, 1.335)
      block(g, 0xaca695, s, d, top - 0.32, 1.3, 0.7, 1.4)
    }
    // Shallow segmental arches on both faces of every concrete bent.
    for (let i = 1; i < firstColumns.length; i++) {
      const a = firstColumns[i - 1] + 0.59,
        b = firstColumns[i] - 0.59
      for (let j = 0; j < 6; j++) {
        const edge = (k: number, side: number, upper = false) => {
          const t = k / 6
          return point(
            s + side * 0.68,
            a + t * (b - a),
            top + (upper ? 0.04 : -1.13 + 1.75 * t * (1 - t))
          )
        }
        for (const side of [-1, 1])
          g.quad(edge(j, side), edge(j + 1, side), edge(j + 1, side, true), edge(j, side, true), 0xb2ad9f)
        g.quad(edge(j, -1), edge(j + 1, -1), edge(j + 1, 1), edge(j, 1), 0x8a8579)
      }
    }
    block(g, 0x9b9587, s, 0, top + 0.4, 23.32, 0.78, 1.31)
  }
}

function walks(g: Batch, { side, join: [near, far] }: (typeof firstStairs)[number]) {
  const ends = [
    firstStart,
    -16,
    -12,
    -8,
    -5,
    -3,
    0,
    12,
    30,
    50,
    70,
    75,
    87,
    94,
    100,
    120,
    140,
    160,
    180,
    200,
    220,
    firstAbutment,
    236,
    240,
    244,
    248,
    254,
    262,
    266,
    270,
    firstEnd,
    near,
    far,
  ]
    .sort((a, b) => a - b)
    .filter((s, i, a) => !i || a[i - 1] !== s)
  const inner = (s: number) => firstRoadHalf(s),
    outer = (s: number) => firstAt(s).w * 0.5 + 0.43
  const road = (s: number) => firstRoadY(s, inner(s)),
    low = (s: number) => firstWalkY(s, side)
  const wall = (s: number, d: number, h: number) => point(s, side * (inner(s) + d), road(s) + h)
  const walk = (s: number, d: number, h: number) => point(s, side * (outer(s) + d), low(s) + h)
  // Tapered traffic barrier with aluminum top rail, scored sunken
  // spandrel facing the path and staggered base mouldings.
  sweep(
    g,
    ends,
    [
      shadow,
      0xc8c2b5,
      concrete,
      coping,
      0xbeb7aa,
      0xe0d9cb,
      shadow,
      concrete,
      0xaca598,
      0xbab29f,
      0x8f9082,
      0x777a73,
    ],
    (s) => [
      wall(s, -0.28, -0.36),
      wall(s, -0.28, 0.13),
      wall(s, -0.11, 0.42),
      wall(s, -0.08, 0.97),
      wall(s, 0.17, 0.97),
      wall(s, 0.17, -0.04),
      wall(s, 0.215, -0.09),
      wall(s, 0.17, -0.16),
      point(s, side * (inner(s) + 0.17), low(s) + 0.17),
      point(s, side * (inner(s) + 0.25), low(s) + 0.08),
      point(s, side * (inner(s) + 0.25), low(s) - 0.55),
      point(s, side * (inner(s) - 0.23), low(s) - 0.55),
      wall(s, -0.23, -0.36),
    ]
  )
  sweep(g, ends, [steel, 0xbac2bb, 0x858a83], (s) => [
    wall(s, -0.014, 1.1),
    wall(s, -0.014, 1.17),
    wall(s, 0.07, 1.17),
    wall(s, 0.07, 1.1),
  ])
  for (const s of samples(firstStart, firstEnd, 2.8))
    block(g, 0xb5b9b2, s, side * (inner(s) + 0.026), road(s) + 1.05, 0.066, 0.2, 0.07)
  // Walks are scored stone-colored slabs retained by a green edge beam.
  for (const [from, to, h] of [
    [firstStart, near, 0.18],
    [near, far, 0.003],
    [far, firstEnd, 0.18],
  ])
    sweep(
      g,
      ends.filter((t) => t >= from && t <= to),
      [0xb4ac99, 0xc3bba9, 0xb6ae9c, 0x908a7c, 0xd4ccbd, concrete, 0x879183, 0x676f65, 0x7e7d72],
      (s) => [
        point(s, side * (inner(s) + 0.15), low(s)),
        point(s, side * (inner(s) + 0.45), low(s)),
        walk(s, -0.5, 0),
        walk(s, -0.24, 0),
        walk(s, -0.24, h),
        walk(s, 0, h),
        walk(s, 0, -0.28),
        walk(s, 0, -0.55),
        walk(s, -0.22, -0.55),
        point(s, side * (inner(s) + 0.14), low(s) - 0.54),
      ]
    )
  const joints = samples(firstStart + 0.4, firstEnd - 0.4, 4.58)
  for (const s of joints) {
    const a = s - 0.014,
      b = s + 0.014
    g.quad(
      point(a, side * (inner(a) + 0.23), low(a) + 0.005),
      point(b, side * (inner(b) + 0.23), low(b) + 0.005),
      walk(b, -0.24, 0.005),
      walk(a, -0.24, 0.005),
      shadow
    )
    if (road(s) - low(s) > 0.36) {
      const mark = (s: number, h: number) => point(s, side * (inner(s) + 0.18), h)
      g.quad(
        mark(a, low(a) + 0.16),
        mark(a, road(a) - 0.16),
        mark(b, road(b) - 0.16),
        mark(b, low(b) + 0.16),
        0xa69f93
      )
    }
    if (s < firstAbutment) {
      const width = outer(s) - inner(s)
      block(g, 0x6b7369, s, side * (inner(s) + width * 0.51), low(s) - 0.613, width * 0.94, 0.14, 0.15)
    }
  }
  // Recessed casting panels in the upper parapet above the shelf.
  for (let i = 1; i < joints.length; i++) {
    const a = joints[i - 1] + 0.19,
      b = joints[i] - 0.19
    if (a < -3) continue
    g.quad(
      wall(a, 0.181, 0.149),
      wall(a, 0.181, 0.781),
      wall(b, 0.181, 0.781),
      wall(b, 0.181, 0.149),
      0xccc5b7
    )
    g.quad(
      wall(a, 0.181, 0.78),
      wall(a, 0.181, 0.806),
      wall(b, 0.181, 0.806),
      wall(b, 0.181, 0.78),
      0x9e9a8f
    )
    g.quad(
      wall(a, 0.181, 0.118),
      wall(a, 0.181, 0.148),
      wall(b, 0.181, 0.148),
      wall(b, 0.181, 0.118),
      coping
    )
  }
  // Approach wing walls below the raised sidewalks on the south bank.
  for (const s of [firstStart, firstEnd]) {
    const y = road(s),
      v = low(s)
    g.quad(
      wall(s, -0.28, -0.33),
      wall(s, -0.08, 0.97),
      wall(s, 0.17, 0.97),
      wall(s, 0.17, v - y),
      concrete
    )
  }
  sweep(
    g,
    ends.filter((s) => s >= firstAbutment),
    [0xb6ae9e, 0x847f75],
    (s) => [walk(s, 0, -0.53), walk(s, 0, -1.25), point(s, side * outer(s), 1)]
  )
}

// A continuous green cap and narrow twin transoms with recessed pickets.
// Pickets use two-sided strips to keep the whole bridge in a single batch.
function railing(g: Batch, knots: number[], line: (s: number, h: number, d: number) => V) {
  sweep(g, knots, [dark, enamel, highlight, enamel, dark], (s) => [
    line(s, 1.06, -0.055),
    line(s, 1.13, -0.055),
    line(s, 1.17, -0.029),
    line(s, 1.17, 0.03),
    line(s, 1.13, 0.055),
    line(s, 1.06, 0.055),
  ])
  for (const h of [0.19, 0.88])
    sweep(g, knots, [enamel, highlight], (s) => [
      line(s, h, -0.023),
      line(s, h + 0.054, -0.023),
      line(s, h + 0.054, 0.023),
    ])
  const post = (s: number) => g.box(dark, ...line(s, 0.575, 0), 0.16, 1.17, 0.075, angle)
  post(knots[0])
  for (let j = 1; j < knots.length; j++) {
    const posts = samples(knots[j - 1], knots[j], 2.36)
    for (let i = 1; i < posts.length; i++) {
      const a = posts[i - 1],
        b = posts[i]
      post(b)
      const count = Math.ceil((b - a) / 0.151)
      for (let k = 1; k < count; k++) {
        const s = a + ((b - a) * k) / count
        g.quad(
          line(s - 0.014, 0.04, -0.009),
          line(s + 0.014, 0.04, 0.009),
          line(s + 0.014, 1.1, 0.009),
          line(s - 0.014, 1.1, -0.009),
          enamel
        )
      }
    }
  }
}

// Low-poly annular walk light shade with an unlit soffit around the globe.
function twin(g: Batch, lights: Batch, { s, d, y, side }: (typeof firstLights)[number]) {
  const base = y - 3.04
  block(g, steel, s, d - side * 0.1, base - 0.31, 0.47, 0.16, 0.32)
  g.cyl(enamel, ...point(s, d, base - 0.165), 0.135, 0.17, 0, 0, 6)
  g.cyl(enamel, ...point(s, d, base + 1.445), 0.063, 3.14, 0, 0, 6)
  g.cyl(dark, ...point(s, d, base + 2.85), 0.081, 0.087, 0, 0, 5)
  for (const sign of [-1, 1]) {
    const u = s + sign * 0.57
    const bend = (i: number, h: number, w: number) => {
      const a = (i * Math.PI) / 6
      return point(
        s + sign * (0.285 - (0.285 + h) * Math.cos(a)),
        d + w,
        y - 0.035 + (0.43 + h) * Math.sin(a)
      )
    }
    // The two arched branches are square-profile pipe with a lit top edge.
    const sections = [
      [0.024, -0.022],
      [0.024, 0.022],
      [-0.024, 0.022],
      [-0.024, -0.022],
      [0.024, -0.022],
    ]
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const p = (k: number, t: number) => bend(k, sections[t][0], sections[t][1])
        g.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), j === 0 ? highlight : enamel)
      }
    const rim = (i: number, r: number, h: number) =>
      point(u + r * Math.sin((i * Math.PI) / 4), d + r * Math.cos((i * Math.PI) / 4), y + h)
    for (let j = 0; j < 8; j++) {
      g.quad(
        rim(j, 0.052, 0.016),
        rim(j + 1, 0.052, 0.016),
        rim(j + 1, 0.22, -0.055),
        rim(j, 0.22, -0.055),
        enamel
      )
      g.quad(
        rim(j, 0.22, -0.055),
        rim(j + 1, 0.22, -0.055),
        rim(j + 1, 0.24, -0.138),
        rim(j, 0.24, -0.138),
        dark
      )
    }
    lights.oval(0xffdfaa, ...point(u, d, y - 0.15), 0.155, 0.144, 0.155, 0, 0, 0, true)
  }
}

function streetlight(g: Batch, lights: Batch, { s, d, y, side }: (typeof firstStreetLights)[number]) {
  // Triangulated highway mast spanning the bicycle lane.
  const p = (offset: number, h: number) => point(s, d - side * offset, y + h)
  const base = firstRoadY(s, d)
  block(g, 0x969989, s, d - side * 0.012, base + 0.699, 0.42, 0.204, 0.49)
  block(g, 0x969989, s, d - side * 0.136, base + 0.509, 0.59, 0.218, 0.49)
  g.cyl(0x8f9794, ...point(s, d, base + 5.73), 0.108, 10.17, 0, 0, 8)
  g.cyl(0x777f7a, ...point(s, d, base + 1.17), 0.155, 0.84, 0, 0, 8)
  const arm = (x: number, h: number, X: number, H: number, w: number) => {
    const length = Math.hypot(X - x, H - h)
    g.box(
      0xa4a8a3,
      ...p((x + X) * 0.5, (h + H) * 0.5),
      length,
      w,
      w,
      angle,
      0,
      -side * Math.atan2(H - h, X - x)
    )
  }
  arm(0, -1.55, 2.28, -0.04, 0.073)
  arm(0, -1.92, 1.32, -0.68, 0.05)
  arm(1.32, -0.68, 1.32, -0.34, 0.048)
  arm(2.24, -0.045, 3.22, 0.034, 0.079)
  g.oval(steel, ...p(3.15, 0.04), 0.46, 0.149, 0.209, 0, angle, 0, true)
  lights.oval(0xffeaca, ...p(3.15, -0.033), 0.38, 0.103, 0.17, 0, angle, 0, true)
}

// Paint lies on the actual transverse crown instead of a horizontal
// plane. A bicycle stencil faces the traffic on each side.
function cycle(g: Batch, side: number) {
  const at = (s: number, d: number) => point(s, side * d, firstRoadY(s, d) + 0.021)
  const stations = samples(0, firstEnd, 4)
  for (const d of [9.18, 9.75]) sweep(g, stations, [paint], (s) => [at(s, d - 0.064), at(s, d + 0.064)])
  for (const center of side === 1 ? [36, 121, 205] : [22, 105, 191]) {
    const p = (u: number, v: number) => at(center - side * v, 10.48 + u)
    const bar = (x: number, y: number, X: number, Y: number, w = 0.07) => {
      const k = w / (2 * Math.hypot(X - x, Y - y)),
        a = k * (Y - y),
        b = k * (x - X)
      g.quad(p(x + a, y + b), p(X + a, Y + b), p(X - a, Y - b), p(x - a, y - b), paint)
    }
    for (const v of [-0.56, 0.56])
      for (let i = 0; i < 10; i++) {
        const t = i * 0.2 * Math.PI,
          T = (i + 1) * 0.2 * Math.PI
        bar(0.228 * Math.sin(t), v + 0.32 * Math.cos(t), 0.228 * Math.sin(T), v + 0.32 * Math.cos(T))
      }
    bar(0, -0.56, -0.26, -0.29)
    bar(-0.26, -0.29, 0, 0.06)
    bar(0, 0.06, 0, -0.56)
    bar(0, 0.06, -0.28, 0.39)
    bar(-0.28, 0.39, -0.28, -0.29)
    bar(0, 0.56, -0.37, 0.33)
    bar(-0.37, 0.33, -0.37, 0.51)
    bar(-0.36, -0.42, -0.36, -0.19)
    bar(-0.36, -0.29, -0.26, -0.29)
    bar(0, 1.31, 0, 2.49, 0.14)
    for (const i of [-1, 1]) bar(i * 0.33, 2.04, 0, 2.49, 0.145)
  }
}

function access(g: Batch, stair: (typeof firstStairs)[number]) {
  const {
    side,
    w,
    profile,
    join: [near, far],
  } = stair
  const edge = (s: number, y: number, t: number) => point(s, firstStairD(s, side) + side * t * w * 0.5, y)
  // Each flight is eight treads. Split the visual rise about the
  // simulation ramp so the foot error never exceeds half a riser.
  for (let i = 1; i < profile.length; i++) {
    const [a, y] = profile[i - 1],
      [b, Y] = profile[i]
    const steps = a >= 220 && b <= near && Y - y > 0.5
    const count = steps ? 8 : 1
    for (let j = 0; j < count; j++) {
      const s = a + ((b - a) * j) / count,
        t = a + ((b - a) * (j + 1)) / count
      const h = steps ? y + ((Y - y) * (j + 0.5)) / count : y,
        H = steps ? h : Y
      g.quad(edge(s, h, -1), edge(t, H, -1), edge(t, H, 1), edge(s, h, 1), steps ? coping : 0xb6ae9c)
      if (steps) {
        const height = j === 0 ? y : h - (Y - y) / count
        g.quad(edge(s, height, -1), edge(s, h, -1), edge(s, h, 1), edge(s, height, 1), 0x978f7e)
        if (j === count - 1)
          g.quad(edge(t, H, -1), edge(t, Y, -1), edge(t, Y, 1), edge(t, H, 1), 0x978f7e)
      }
      for (const sign of [-1, 1]) {
        const base = Math.min(1, h - 0.32, H - 0.32)
        g.quad(edge(s, h, sign), edge(t, H, sign), edge(t, base, sign), edge(s, base, sign), 0xb5ad9f)
      }
    }
    if (a >= near && b <= far) {
      const tie = (s: number) => point(s, side * (firstAt(s).w * 0.5 + 0.43), firstWalkY(s, side))
      g.quad(tie(a), tie(b), edge(b, Y, -1), edge(a, y, -1), concrete)
    }
  }
  const rail = profile.filter(([s]) => s >= 220)
  for (const sign of [-1, 1]) {
    for (let i = 1; i < rail.length; i++) {
      const [a, y] = rail[i - 1],
        [b, Y] = rail[i]
      if (sign < 0 && a >= near && b <= far) continue
      const line = (s: number, h: number, d: number) =>
        point(
          s,
          firstStairD(s, side) + side * (sign * (w * 0.5 - 0.087) + d),
          y + ((Y - y) * (s - a)) / (b - a) + h
        )
      sweep(g, [a, b], [dark, highlight, enamel], (s) => [
        line(s, 0.88, -0.036),
        line(s, 0.95, -0.036),
        line(s, 0.95, 0.036),
        line(s, 0.88, 0.036),
      ])
      for (const s of samples(a, b, 1.95).slice(0, -1))
        g.box(enamel, ...line(s, 0.445, 0), 0.062, 1.02, 0.062, angle)
      if (i === rail.length - 1 || (b === near && sign < 0))
        g.box(enamel, ...line(b, 0.445, 0), 0.062, 1.02, 0.062, angle)
    }
  }
}

export function firstBridge(g: Batch, lights: Batch) {
  structure(g)
  for (const stair of firstStairs) {
    const {
      side,
      join: [near, far],
    } = stair
    walks(g, stair)
    const line = (s: number, h: number, d: number) =>
      point(s, side * (firstAt(s).w * 0.5 + 0.31 + d), firstWalkY(s, side) + 0.18 + h)
    railing(
      g,
      [
        firstStart,
        -16,
        -12,
        -8,
        -5,
        -3,
        0,
        12,
        30,
        50,
        70,
        75,
        87,
        94,
        100,
        120,
        140,
        160,
        180,
        200,
        220,
        firstAbutment,
        236,
        near,
      ],
      line
    )
    railing(g, [far, 244, 248, 254, 262, 266, 270, firstEnd], line)
    cycle(g, side)
    access(g, stair)
  }
  for (const lamp of firstLights) twin(g, lights, lamp)
  for (const lamp of firstStreetLights) streetlight(g, lights, lamp)
}
