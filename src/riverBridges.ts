import type { Batch, V } from './mesh'
import type { RiverPlan } from './riverPlan'
import { riverLamps, riverPiers, riverSupports, riverWalkSpan } from './riverSites'

// Bridge-local geometry uses metres south, east and above the lake.
// Section sweeps share corner positions across adjacent bays, preserving
// the return walls, inset ribs and fascia profiles through grade changes.
const cast = 0xbbb6a8,
  face = 0xd3cec0,
  edge = 0xe2ddce,
  dark = 0x706f68,
  soffit = 0x999585
const alloy = 0xaeb8b8,
  silver = 0xd7dcd6,
  zinc = 0x727e7c,
  iron = 0x464b45

function frame(g: Batch, p: RiverPlan) {
  const half = p.width / 2
  const yaw = Math.atan2(p.dx, p.dz)
  const at = (s: number, d: number, y: number): V => [
    p.x + s * p.dx + d * p.dz,
    y,
    p.z + s * p.dz - d * p.dx,
  ]
  const box = (c: number, s: number, d: number, y: number, w: number, h: number, l: number) => {
    g.box(c, ...at(s, d, y), w, h, l, yaw)
  }
  const road = (s: number) => p.grade(s, 0)
  const walk = (s: number, side: number) => p.grade(s, side * half)
  return { at, box, g, p, yaw, half, road, walk }
}
type Frame = ReturnType<typeof frame>
function divide(a: number, b: number, count: number) {
  return Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count)
}
function sweep(g: Batch, stations: number[], colors: number[], section: (s: number) => V[]) {
  let A = section(stations[0])
  for (const s of stations.slice(1)) {
    const B = section(s)
    for (let i = 0; i < colors.length; i++) g.quad(A[i], B[i], B[i + 1], A[i + 1], colors[i])
    A = B
  }
}

// The first documented rise is the soffit; the ring is extruded above
// that arc. Model both side faces for the Butler Trail views from below.
function arc(a: number, b: number, y: number, rise: number) {
  const mid = (a + b) / 2
  const r = ((mid - a) ** 2 + rise * rise) / (2 * rise)
  return (s: number) => y + rise - r + Math.sqrt(Math.max(0, r * r - (s - mid) ** 2))
}
function ring(
  f: Frame,
  a: number,
  b: number,
  d: number,
  width: number,
  thickness: number,
  bottom: (s: number) => number
) {
  const { g, at } = f
  const l = d - width / 2,
    r = d + width / 2
  sweep(g, divide(a, b, 28), [cast, edge, face, soffit, face, edge, cast, dark], (s) => {
    const y = bottom(s),
      t = y + thickness
    return [
      at(s, l, t),
      at(s, l, t - 0.064),
      at(s, l - 0.045, t - 0.064),
      at(s, l - 0.045, y),
      at(s, r + 0.045, y),
      at(s, r + 0.045, t - 0.064),
      at(s, r, t - 0.064),
      at(s, r, t),
      at(s, l, t),
    ]
  })
}

function pavement(f: Frame, side: number) {
  const { p, g, at, half, walk } = f
  const { from, to } = riverWalkSpan(p)
  const lamar = p.id === 'lamar'
  const knots = lamar
    ? [from, -18, -8, 0, 10, 25, 40, 55, 85, 115, 130, 145, 160, 175, 186, 194, 197, to]
    : [from, 95, 105, 125, 170, 195, 230, 270, 320, 345, 360, 375, to]
  const curb = (s: number, d: number, h: number) => at(s, side * d, walk(s, side) + h)
  const w = lamar ? 0.27 : 0.18
  sweep(g, knots, [dark, edge, face, cast, 0xaba699, soffit], (s) => [
    curb(s, p.half, -0.49),
    curb(s, p.half, -0.034),
    curb(s, p.half + 0.038, 0),
    curb(s, p.half + 0.186, 0),
    curb(s, half - w, 0),
    curb(s, half, 0),
    curb(s, half, -0.43),
  ])
  // Transverse slab cuts, with wider joints directly over bearings.
  for (const s of divide(from + 0.07, to - 0.07, Math.ceil((to - from) / 3.6))) {
    g.quad(
      curb(s - 0.012, p.half + 0.05, 0.007),
      curb(s + 0.012, p.half + 0.05, 0.007),
      curb(s + 0.012, half - w, 0.007),
      curb(s - 0.012, half - w, 0.007),
      0x928e82
    )
  }
  for (const s of riverSupports(p)) {
    g.quad(
      curb(s - 0.035, p.half, 0.009),
      curb(s + 0.035, p.half, 0.009),
      curb(s + 0.035, half, 0.009),
      curb(s - 0.035, half, 0.009),
      dark
    )
  }
}

// Lamar Boulevard. The original highway plans in National Register
// nomination 94000678, sheets 7-6..8, show nine short arcades above
// each pair of concrete ribs. The end panels return along both banks.
function lamarRail(f: Frame, side: number) {
  const { g, p, at, box, half, walk } = f
  const { from, to } = riverWalkSpan(p)
  const post = side * (half - 0.16)
  const supports = riverSupports(p)
  for (const s of supports) {
    const y = walk(s, side)
    box(cast, s, post, y + 0.46, 0.416, 0.934, 1.22)
    box(soffit, s, post, y + 0.941, 0.44, 0.052, 1.26)
    box(face, s, post, y + 0.992, 0.478, 0.077, 1.29)
    box(soffit, s, post, y - 0.151, 0.44, 0.32, 1.27)
  }
  for (const [a, b] of [
    [from, p.deckStart],
    [p.deckEnd, to],
  ]) {
    const s = (a + b) / 2,
      y = walk(s, side)
    // Retaining faces outside the first and last arch openings.
    box(soffit, s, side * (half - 0.26), y - 4.03, 0.498, 7.34, b - a)
    box(cast, s, post, y + 0.405, 0.303, 0.84, b - a)
    box(face, s, post, y + 0.875, 0.355, 0.115, b - a)
    for (const t of divide(a + 1.67, b - 1.67, 2)) {
      for (const sign of [-1, 1])
        box(0xaca89a, t, post + sign * 0.153, y + 0.44, 0.012, 0.45, (b - a) / 3 - 0.42)
    }
  }
  for (let i = 1; i < supports.length; i++) {
    const a = supports[i - 1],
      b = supports[i]
    const line = (s: number, d: number, h: number) => at(s, post + d, walk(s, side) + h)
    const rail = (height: number, size: number) =>
      sweep(g, [a + 0.5, b - 0.5], [iron, 0x878877, iron], (s) => [
        line(s, -size / 2, height),
        line(s, -size / 2, height + size),
        line(s, size / 2, height + size),
        line(s, size / 2, height),
      ])
    rail(0.13, 0.047)
    rail(0.755, 0.04)
    rail(0.955, 0.088)
    const posts = divide(a, b, 9)
    for (const s of posts.slice(1, -1)) {
      const y = walk(s, side)
      box(cast, s, post, y + 0.47, 0.306, 1.19, 0.381)
      box(soffit, s, post, y - 0.138, 0.387, 0.24, 0.425)
      // Four low pitches, one vertex at the center of the pyramidal cap.
      const base = g.pos.length / 3
      for (const [u, d] of [
        [-0.194, -0.16],
        [0.194, -0.16],
        [0.194, 0.16],
        [-0.194, 0.16],
      ])
        g.vertex(...line(s + u, d, 1.063), face)
      g.vertex(...line(s, 0, 1.128), edge)
      for (let j = 0; j < 4; j++) g.idx.push(base + j, base + ((j + 1) % 4), base + 4)
    }
    for (let j = 1; j < posts.length; j++) {
      const l = posts[j - 1] + (j === 1 ? 0.61 : 0.19),
        r = posts[j] - (j === 9 ? 0.61 : 0.19)
      for (const s of divide(l, r, Math.round((r - l) / 0.217)).slice(1, -1)) {
        g.quad(
          line(s - 0.014, -0.007, 0.16),
          line(s + 0.014, 0.007, 0.16),
          line(s + 0.014, 0.007, 0.971),
          line(s - 0.014, -0.007, 0.971),
          iron
        )
      }
    }
  }
}
function lamar(f: Frame) {
  const { p, g, road, at, box, half } = f
  const supports = riverSupports(p)
  const rib = 4.2
  for (const side of [-1, 1]) {
    lamarRail(f, side)
    // Moulded deck stringers and shallow cantilever brackets.
    sweep(g, supports, [0xa59f8f, dark, cast, soffit], (s) => {
      const edge = (d: number, h: number) => at(s, side * (half - d), road(s) + h)
      return [
        edge(0, -0.134),
        edge(0, -0.243),
        edge(0.166, -0.266),
        edge(0.166, -0.325),
        edge(half, -0.325),
      ]
    })
    for (const s of supports) {
      box(cast, s, side * rib, 3.73, 2.67, 8.18, 1.53)
      // Vertical flutes and the broadened springing at water level.
      for (const r of [-1, 1]) box(0xaba697, s + r * 0.584, side * (rib + 1.35), 3.62, 0.214, 7.95, 0.266)
      box(0x9e998a, s, side * (rib + 1.35), 3.64, 0.123, 7.84, 0.68)
      box(face, s, side * rib, road(s) - 0.575, 2.87, 0.73, 1.92)
    }
    for (let i = 1; i < supports.length; i++) {
      const a = supports[i - 1],
        b = supports[i]
      const spring = a + 0.74,
        end = b - 0.74
      const y = (road(a) + road(b)) / 2
      const bottom = arc(spring, end, y - 7.91, 5.85)
      ring(f, spring, end, side * rib, 2.59, 0.686, bottom)
      const centers = divide(a, b, 9)
      for (let m = i === 1 ? 0 : 1; m < centers.length; m++) {
        const s = centers[m]
        const top = road(s) - 0.31
        const r = (d: number, h: number) => at(s, side * d, top + h)
        // Curved returns on both faces of the overhanging floor beam.
        const curve = [
          r(5.48, -1.26),
          r(5.9, -1.21),
          r(6.38, -0.91),
          r(6.61, -0.66),
          r(7.38, -0.35),
          r(half, -0.35),
        ]
        for (let k = 1; k < curve.length; k++) {
          const below = (j: number, z: number): V => {
            const [u, h, v] = curve[j]
            return [u + z * p.dx, h, v + z * p.dz]
          }
          const above = (j: number, z: number): V => {
            const [u, , v] = below(j, z)
            return [u, top + 0.015, v]
          }
          for (const z of [-0.19, 0.19])
            g.quad(below(k - 1, z), below(k, z), above(k, z), above(k - 1, z), face)
          g.quad(below(k - 1, -0.19), below(k - 1, 0.19), below(k, 0.19), below(k, -0.19), soffit)
        }
        if (!m || m === centers.length - 1) continue
        const low = bottom(s) + 0.65
        box(cast, s, side * rib, (top + low) / 2, 2.61, top - low, 0.379)
        if (side > 0) box(soffit, s, 0, top - 0.179, 6, 0.377, 0.38)
      }
      for (let j = 1; j < centers.length; j++) {
        const u = centers[j - 1] + (j === 1 ? 0.74 : 0.178),
          v = centers[j] - (j === 9 ? 0.74 : 0.178)
        const arch = arc(u, v, y - 1.61, 0.686)
        sweep(g, divide(u, v, 7), [face, soffit, cast], (s) => {
          const x = side * (rib + 1.3),
            z = side * (rib - 1.3),
            top = road(s) - 0.309
          return [at(s, x, top), at(s, x, arch(s)), at(s, z, arch(s)), at(s, z, top)]
        })
      }
    }
  }
  for (const { s, w, l } of riverPiers(p)) {
    box(0x847963, s, 0, -0.15, w, 0.65, l)
    box(soffit, s, 0, road(s) - 0.82, 6.2, 1.07, l)
  }
  // The approach abutments sit outside the crossing trails.
  for (const s of [p.deckStart, p.deckEnd]) {
    box(cast, s, 0, 3.38, p.width, 8.61, 1.46)
    box(dark, s, 0, road(s) - 0.71, p.width + 0.05, 0.58, 1.49)
  }
}

// Ann W. Richards Congress Avenue Bridge. Three metal rails on both
// walks, with trapezoid posts and a toe curb under the mounting feet.
function congressRail(f: Frame, side: number) {
  const { g, at, box, p, half, walk } = f
  const { from, to } = riverWalkSpan(p)
  const knots = [from, ...riverSupports(p), to]
  const point = (s: number, d: number, h: number) => at(s, side * (half - d), walk(s, side) + h)
  sweep(g, knots, [cast, edge, cast, dark, 0xb1b2ac, face, 0xbdbdb7, soffit], (s) => [
    point(s, 0.294, -0.012),
    point(s, 0.294, 0.116),
    point(s, 0, 0.116),
    point(s, 0, -0.254),
    point(s, 0.03, -0.286),
    point(s, 0.03, -0.393),
    point(s, 0.098, -0.464),
    point(s, 0.098, -1.23),
    point(s, 0.2, -1.28),
  ])
  for (const y of [0.34, 0.676, 1.014]) {
    sweep(g, knots, [zinc, alloy, silver, alloy, zinc], (s) => [
      point(s, 0.099, y - 0.04),
      point(s, 0.208, y - 0.04),
      point(s, 0.208, y + 0.028),
      point(s, 0.19, y + 0.058),
      point(s, 0.098, y + 0.058),
      point(s, 0.099, y - 0.04),
    ])
  }
  for (const s of divide(from + 0.1, to - 0.1, Math.round((to - from) / 2.88))) {
    const y = walk(s, side),
      d = side * (half - 0.152)
    box(zinc, s, d, y + 0.138, 0.253, 0.055, 0.218)
    box(alloy, s, d, y + 0.611, 0.138, 0.936, 0.097)
    box(silver, s, d - side * 0.094, y + 0.615, 0.055, 0.939, 0.152)
  }
}
function congress(f: Frame) {
  const { g, p, at, box, half, road } = f
  const supports = riverSupports(p)
  for (const side of [-1, 1]) {
    congressRail(f, side)
    // Protected cycle tracks on the older outside traffic lanes.
    for (let s = p.deckStart + 5; s < p.deckEnd - 1; s += 11.7) {
      const d = side * 6.96,
        y = p.grade(s, d)
      box(0x3c403f, s, d, y + 0.051, 0.212, 0.092, 1.51)
      g.cyl(0xe2e3db, ...at(s, d, y + 0.496), 0.056, 0.838, 0, 0, 6)
      g.cyl(0xa39f92, ...at(s, d, y + 0.761), 0.058, 0.071, 0, 0, 6)
    }
  }
  // The existing 1980 deck is substantially wider than the old arches.
  // Dark, inset strips between concrete box beams form the bat crevices.
  const strips = divide(0.15 - half, half - 0.15, 20)
  const ends = [p.deckStart, ...supports, p.deckEnd]
  for (let i = 1; i < strips.length; i++) {
    const a = strips[i - 1],
      b = strips[i]
    sweep(g, ends, [0x44433e, 0x938f82, 0xada99e, 0x716d64], (s) => {
      const y = road(s) - 1.12
      return [
        at(s, a, y + 0.064),
        at(s, a + 0.038, y + 0.064),
        at(s, a + 0.072, y),
        at(s, b - 0.027, y),
        at(s, b, y + 0.064),
      ]
    })
  }
  for (const [a, b] of [
    [p.deckStart, supports[0] + 0.67],
    [supports[supports.length - 1] - 0.67, p.deckEnd],
  ]) {
    const s = (a + b) * 0.5
    box(0xbcb7a7, s, 0, 5.64, p.width - 0.16, 12.97, b - a)
    box(soffit, s, 0, 3.5, p.width + 0.012, 0.58, b - a + 0.14)
  }
  for (const { s, w, l } of riverPiers(p)) {
    // Tapered, chamfered shafts with a low moulded collar and a
    // transversely flared bearing supporting the overhanging new deck.
    const cross = (y: number, width: number, length: number) => {
      const h = length / 2,
        r = width / 2,
        k = 0.55
      return [
        [-h, -r + k],
        [-h + k, -r],
        [h - k, -r],
        [h, -r + k],
        [h, r - k],
        [h - k, r],
        [-h + k, r],
        [-h, r - k],
      ].map(([u, d]) => at(s + u, d, y))
    }
    let lower = cross(-1, w, l)
    for (const [y, b, t, c] of [
      [0.28, w, l, 0x81735d],
      [3.73, w - 0.61, l - 0.304, cast],
      [3.79, w - 0.51, l - 0.18, dark],
      [3.89, w - 0.39, l, soffit],
      [4.27, w - 0.39, l, face],
      [4.32, w - 0.84, l - 0.32, cast],
    ]) {
      const upper = cross(y, b, t)
      for (let j = 0; j < 8; j++) g.quad(lower[j], lower[(j + 1) % 8], upper[(j + 1) % 8], upper[j], c)
      lower = upper
    }
    const top = road(s) - 1.02
    box(soffit, s, 0, (top + 4.25) * 0.5, 10.54, top - 4.25, 1.42)
    for (const side of [-1, 1]) {
      const low = (d: number) => 6.85 + 3.4 * (1 - ((half - d) / 7.3) ** 1.5)
      sweep(g, divide(5.08, half - 0.11, 10), [cast, soffit, face], (d) => [
        at(s - 0.355, d * side, top),
        at(s - 0.355, d * side, low(d)),
        at(s + 0.355, d * side, low(d)),
        at(s + 0.355, d * side, top),
      ])
    }
  }
  for (let i = 1; i < supports.length; i++) {
    const a = supports[i - 1],
      b = supports[i]
    const bottom = arc(a + 0.62, b - 0.62, 4.23, 6.51)
    ring(f, a + 0.62, b - 0.62, 0, 9.73, 0.865, bottom)
    // The cut tops of the old open spandrel struts stop just short of
    // the modern soffit, as seen from the trail and from lake level.
    for (const s of divide(a, b, 14).slice(1, -1)) {
      const top = road(s) - 1.29,
        low = bottom(s) + 0.849
      box(0xaba597, s, 0, (top + low) / 2, 9.71, top - low, 0.267)
    }
  }
}
function lamps(f: Frame, lights: Batch) {
  const { p, g, at, box, yaw, walk, road } = f
  const lamar = p.id === 'lamar'
  for (const { s, d, reach } of riverLamps(p)) {
    const side = Math.sign(d),
      height = lamar ? 9.3 : 15.55
    const base = walk(s, side),
      top = road(s) + height
    if (!lamar) {
      box(cast, s, d - side * 0.11, base - 0.61, 0.77, 1.57, 0.93)
      box(soffit, s, d - side * 0.11, base - 1.42, 0.81, 0.142, 0.98)
    }
    const start = base + (lamar ? 1.02 : 0.15)
    const rise = lamar ? 1.26 : 2.39
    const bend = top - rise
    g.cyl(zinc, ...at(s, d, start + 0.167), 0.176, 0.351, 0, 0, 8)
    g.cyl(alloy, ...at(s, d, (bend + start) / 2), lamar ? 0.093 : 0.112, bend - start + 0.086, 0, 0, 8)
    const arm = (u: number, h: number, U: number, H: number, w: number) => {
      const tilt = -side * Math.atan2(H - h, U - u)
      g.box(
        alloy,
        ...at(s, d - side * (u + U) * 0.5, bend + (h + H) * 0.5),
        Math.hypot(U - u, H - h) + 0.032,
        w,
        w,
        yaw,
        0,
        tilt
      )
    }
    arm(0, 0, reach * 0.28, rise * 0.55, 0.129)
    arm(reach * 0.28, rise * 0.55, reach * 0.64, rise * 0.95, 0.101)
    arm(reach * 0.64, rise * 0.95, reach, rise, 0.095)
    const head = d - side * reach
    g.oval(zinc, ...at(s, head, top), 0.475, 0.152, 0.196, 0, yaw, 0, true)
    lights.oval(0xffe6ba, ...at(s, head, top - 0.078), 0.343, 0.116, 0.167, 0, yaw, 0, true)
  }
}

export function riverBridge(g: Batch, lights: Batch, p: RiverPlan) {
  const f = frame(g, p)
  for (const side of [-1, 1]) pavement(f, side)
  if (p.id === 'lamar') lamar(f)
  else congress(f)
  lamps(f, lights)
}
