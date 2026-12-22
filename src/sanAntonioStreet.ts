import { wall } from './frontage'
import { garagePoint, inGarage } from './garagePlan'
import type { Batch, V } from './mesh'
import { lettering } from './rioLetters'
import {
  bedRim,
  bedRise,
  bedTree,
  bedWall,
  cornerLightHeight,
  hydrant,
  inBed,
  wrongWay,
} from './sanAntonioPlan'
import { trunkFork } from './trees'
import { squareTrees } from './wooldridge'
import type { Point } from './world'

type Ground = (x: number, z: number) => number
const curbTop = 0.165,
  paint = 0.106
const wave = (a: number, b: number) =>
  0.5 + 0.5 * Math.sin(a * 12.99 + b * 78.23 + Math.sin(a * 3.1 - b * 5.7) * 4)

// Keep the part of a convex outline on the left of one line.
function clip(p: Point[], a: number, b: number, c: number) {
  const out: Point[] = []
  p.forEach((q, i) => {
    const r = p[(i + 1) % p.length],
      s = a * q[0] + b * q[1] - c,
      t = a * r[0] + b * r[1] - c
    if (s >= 0) out.push(q)
    if (s * t < 0) out.push([q[0] + ((r[0] - q[0]) * s) / (s - t), q[1] + ((r[1] - q[1]) * s) / (s - t)])
  })
  return out
}

// A surface laid over the grade in small tiles, each with its own shade.
function lay(
  g: Batch,
  rim: Point[],
  tile: number,
  point: (u: number, v: number) => V,
  shade: (u: number, v: number) => number,
  map: (u: number, v: number, x: number, z: number) => Point
) {
  const us = rim.map((p) => p[0]),
    vs = rim.map((p) => p[1])
  const l = Math.min(...us),
    t = Math.min(...vs)
  for (let u = l; u < Math.max(...us) - 1e-6; u += tile)
    for (let v = t; v < Math.max(...vs) - 1e-6; v += tile) {
      let cell = rim.slice()
      for (const [a, b, c] of [
        [1, 0, u],
        [-1, 0, -u - tile],
        [0, 1, v],
        [0, -1, -v - tile],
      ])
        cell = clip(cell, a, b, c)
      if (cell.length < 3) continue
      const k = g.pos.length / 3
      // Shade each corner alike in every tile that shares it.
      for (const [a, b] of cell) {
        const p = point(a, b)
        g.vertex(...p, shade(Math.round(a * 20), Math.round(b * 20)), ...map(a, b, p[0], p[2]))
      }
      for (let i = 2; i < cell.length; i++) g.idx.push(k, k + i - 1, k + i)
    }
}
const greens = [0x72793f, 0x7d8545, 0x6a7238, 0x858a4d, 0x787a45, 0x8c8353]
const turf = (u: number, v: number) => greens[Math.floor(wave(u, v) * 5.99)]

// The sidewalk material draws grass where its second coordinate passes 20, and
// the road material repeats over six metres.
const blades = (u: number, v: number): Point => [u * 0.72, 60 + v * 0.53]
const tar = (_u: number, _v: number, x: number, z: number): Point => [x / 6, z / 6]

export function sanAntonioStreet(g: Batch, walk: Batch, parking: Batch, ground: Ground) {
  const at = (u: number, v: number, h: number): V => {
    const [x, z] = garagePoint(u, v)
    return [x, ground(x, z) + h, z]
  }
  const grass = (rim: Point[]) => lay(walk, rim, 0.8, (u, v) => at(u, v, curbTop), turf, blades)
  bed(g, walk, at)
  tree(g, ground)
  // A small island of grass divides the two drives.
  const island: Point[] = [
    [33.75, 0.65],
    [33.7, 4.5],
    [35.5, 4.25],
    [36.8, 3.65],
    [36.95, 1.45],
    [35.6, 0.75],
  ]
  grass(island)
  curb(g, at, island, true, 0xb9af9c)
  // The verge north of the bed, then the paths from the corner to both walks.
  grass([
    [33.3, -18.5],
    [33.3, -16.65],
    [37.2, -13.5],
    [37.2, -18.05],
  ])
  const corner: Point[] = [
    [33.95, -24.75],
    [33.85, -21.2],
    [36.95, -20.75],
    [37.1, -22.6],
    [36.75, -23.9],
    [35.7, -24.75],
  ]
  grass(corner)
  curb(g, at, corner, true, 0xb9af9c)
  grass([
    [22, -24.6],
    [22, -22.65],
    [30.7, -22.75],
    [30.7, -24.75],
  ])
  // Worn yellow paint follows the curb round the corner.
  for (const run of [
    [
      [37.44, -14.4],
      [37.44, -17.9],
    ],
    [
      [37.34, -20.8],
      [37.42, -22.6],
      [37, -24.1],
      [35.8, -25.02],
      [34, -25.1],
    ],
  ] as Point[][])
    curb(g, at, run, false, 0xbd9b45)
  plug(g, at)
  street(g, parking, at)
  signs(g, ground)
}

// The wall is cast in short lengths that step with the street. Dark joints
// divide them and rust-brown stains run from the lip.
function bed(g: Batch, walk: Batch, at: (u: number, v: number, h: number) => V) {
  lay(
    walk,
    bedRim,
    0.74,
    (u, v) => at(u, v, curbTop + bedRise(u)),
    (u, v) =>
      Math.hypot(u / 20 - bedTree[0], v / 20 - bedTree[1]) < 1.35
        ? wave(u, v) > 0.45
          ? 0x65523c
          : 0x70603f
        : turf(u, v),
    blades
  )
  for (let i = 1; i < bedRim.length; i++) {
    const [a, b] = bedRim[i - 1],
      [c, d] = bedRim[i]
    const run = Math.hypot(c - a, d - b),
      n = Math.round(run / 2.35)
    const nu = -(d - b) / run,
      nv = (c - a) / run
    for (let j = 0; j < n; j++) {
      const p = (t: number, out: number): Point => [
        a + ((c - a) * (j + t)) / n + nu * out,
        b + ((d - b) * (j + t)) / n + nv * out,
      ]
      const mid = p(0.5, 0),
        top = at(...mid, curbTop + bedRise(mid[0]) + bedWall.lip)[1]
      const corners = [p(0, 0), p(1, 0), p(1, -bedWall.width), p(0, -bedWall.width)].map(([u, v]) =>
        garagePoint(u, v)
      )
      const lift = (k: number, y: number): V => [corners[k][0], y, corners[k][1]]
      const foot = Math.min(at(...p(0, 0), 0)[1], at(...p(1, 0), 0)[1]) - 0.2
      const shade = [0xaaa28f, 0xa39a87, 0xb1a893][(i * 2 + j) % 3]
      for (const [k, m] of [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ])
        g.quad(lift(m, foot), lift(k, foot), lift(k, top), lift(m, top), shade)
      g.quad(lift(3, top), lift(0, top), lift(1, top), lift(2, top), 0xc3bba9)
      const face = (t: number, h: number): V => {
        const [x, z] = garagePoint(...p(t, 0.006))
        return [x, h, z]
      }
      g.quad(face(0.012, foot), face(0, foot), face(0, top), face(0.012, top), 0x635c50)
      for (let s = 0; s < 4; s++) {
        const t = 0.1 + s * 0.22 + 0.08 * wave(s, j + i),
          drop = 0.12 + 0.28 * wave(j, s + i * 3),
          w = 0.006 + 0.012 * wave(s * 2, j)
        g.quad(
          face(t + w * 0.6, top - drop),
          face(t, top - drop),
          face(t - w, top - 0.01),
          face(t + w, top - 0.01),
          0x958b78
        )
      }
    }
  }
}

// A raised strip along a line, or closed round an outline.
function curb(
  g: Batch,
  at: (u: number, v: number, h: number) => V,
  line: Point[],
  closed: boolean,
  color: number
) {
  const n = closed ? line.length : line.length - 1
  for (let i = 0; i < n; i++) {
    const a = line[i],
      b = line[(i + 1) % line.length],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      s = closed ? 1 : 0.5
    const nu = (-(b[1] - a[1]) / len) * 0.15 * s,
      nv = ((b[0] - a[0]) / len) * 0.15 * s
    const m = Math.ceil(len / 0.9)
    for (let j = 0; j < m; j++) {
      // Paint has flaked away in places.
      if (!closed && wave(j, i * 7 + m) > 0.86) continue
      const p = (t: number, d: number, h: number) =>
        at(
          a[0] + ((b[0] - a[0]) * (j + t)) / m + nu * d,
          a[1] + ((b[1] - a[1]) * (j + t)) / m + nv * d,
          h
        )
      const h = closed ? 0.205 : 0.184
      const c = closed ? (j % 3 ? color : 0xa99f8c) : [color, 0xb39547, 0xc3a759][j % 3]
      g.quad(p(0, -1, h), p(0, 1, h), p(1, 1, h), p(1, -1, h), c)
      g.quad(p(1, 1, 0.02), p(1, 1, h), p(0, 1, h), p(0, 1, 0.02), c)
      if (closed) g.quad(p(0, -1, 0.1), p(0, -1, h), p(1, -1, h), p(1, -1, 0.1), c)
    }
  }
}

// The old tree's trunk swells into ropes of root that grip the bed. It wraps
// the trunk the tree is drawn with and closes on it at the first fork.
function tree(g: Batch, ground: Ground) {
  const point = squareTrees.find(([x, z]) => inBed(...inGarage(x, z)))
  if (!point) return
  const [x, z] = point,
    base = ground(x, z),
    fork = trunkFork(point)
  const y = base + curbTop + bedRise(bedTree[0])
  const n = 30,
    bark = fork.tone,
    light = fork.light
  const top = fork.y + 0.1
  const rings = [
    [0.4, 1.02],
    [0.66, 0.82],
    [0.9, 0.67],
    [1.3, 0.55],
    [1.9, 0.48],
    [top - 1.1, 0.42],
    [top - 0.5, 0.35],
    [top, 0.18],
  ]
  const start = g.pos.length / 3
  for (const [k, [h, r]] of rings.entries())
    for (let i = 0; i < n; i++) {
      // Deep furrows run up the bark between broken plates.
      const a = (i * 2 * Math.PI) / n,
        furrow = i % 2,
        plate = wave(i >> 1, k)
      const swell = 1 + Math.max(0, 1.2 - h) * 0.3 * Math.cos(a * 7 + 0.6) - furrow * 0.07 + 0.05 * plate
      const lean = (h + 0.7) / (fork.y + 0.7)
      g.vertex(
        x + fork.x * lean + r * swell * Math.cos(a),
        base + h,
        z + fork.z * lean + r * swell * Math.sin(a),
        bark,
        0,
        0,
        light * (furrow ? 0.55 : 0.95 + 0.4 * plate)
      )
    }
  for (let k = 0; k < rings.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = start + k * n + i,
        b = start + k * n + ((i + 1) % n)
      g.idx.push(a, a + n, b, b, a + n, b + n)
    }
  for (let j = 0; j < 9; j++) {
    const a = j * 0.698 + 0.35 * Math.sin(j * 2.3),
      reach = 1.25 + 0.75 * wave(j, 3)
    let from: V = [x + 0.6 * Math.cos(a), y + 0.3, z + 0.6 * Math.sin(a)]
    for (let k = 1; k <= 3; k++) {
      const t = k / 3,
        d = 0.6 + reach * t,
        b = a + 0.32 * Math.sin(j * 1.7 + k * 1.3) * t
      const to: V = [x + d * Math.cos(b), y + 0.3 * (1 - t) ** 1.6 - 0.05 * t, z + d * Math.sin(b)]
      root(g, from, to, 0.17 - 0.045 * (k - 1), 0.17 - 0.045 * k, bark, light * (j % 2 ? 0.95 : 1.2))
      from = to
    }
  }
}
function root(g: Batch, a: V, b: V, r: number, s: number, c: number, light: number) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]),
    ox = -(b[2] - a[2]) / len,
    oz = (b[0] - a[0]) / len
  const k = g.pos.length / 3
  for (const [p, w] of [
    [a, r],
    [b, s],
  ] as const)
    for (let i = 0; i < 5; i++) {
      const t = (i * Math.PI) / 4
      g.vertex(
        p[0] + ox * w * Math.cos(t),
        p[1] + w * Math.sin(t) * 0.9 - 0.02,
        p[2] + oz * w * Math.cos(t),
        c,
        0,
        0,
        light * (0.7 + 0.3 * Math.sin(t))
      )
    }
  for (let i = 0; i < 4; i++) g.idx.push(k + i, k + i + 5, k + i + 1, k + i + 1, k + i + 5, k + i + 6)
}

// The hydrant wears old pale paint gone brown at the joints.
function plug(g: Batch, at: (u: number, v: number, h: number) => V) {
  const [u, v] = hydrant
  const ring = (h: number, r: number, t: number, c: number, n = 10) =>
    g.cyl(c, ...at(u, v, curbTop + h), r, t, 0, 0, n)
  ring(0.03, 0.17, 0.06, 0x7a6552)
  ring(0.3, 0.105, 0.5, 0xb09c84)
  ring(0.2, 0.108, 0.1, 0x96775c)
  ring(0.56, 0.155, 0.055, 0x8c6d53)
  ring(0.68, 0.122, 0.2, 0xb4a38c)
  ring(0.79, 0.142, 0.03, 0x8c6d53)
  g.oval(0xa99580, ...at(u, v, curbTop + 0.8), 0.12, 0.11, 0.12)
  ring(0.93, 0.03, 0.08, 0x8c6d53, 5)
  for (const [du, dv, r] of [
    [0, 0.16, 0.052],
    [0, -0.16, 0.052],
    [0.17, 0, 0.075],
  ])
    g.box(0xa08a72, ...at(u + du * 0.8, v + dv * 0.8, curbTop + 0.64), r * 2, r * 2, r * 2, -0.312)
}

// Patches, sealed cracks and iron covers in the roadway by the corner.
function street(g: Batch, parking: Batch, at: (u: number, v: number, h: number) => V) {
  const slab = (rim: Point[], c: number) =>
    lay(
      parking,
      rim,
      1.2,
      (u, v) => at(u, v, paint - 0.008),
      (u, v) => (wave(u, v) > 0.5 ? c : c + 0x060605),
      tar
    )
  slab(
    [
      [38.6, -12.6],
      [38.7, -6.2],
      [41.3, -6.4],
      [41.2, -12.4],
    ],
    0x8d8a86
  )
  slab(
    [
      [44.3, -28.6],
      [44.2, -23.9],
      [48.9, -23.6],
      [49.1, -28.9],
    ],
    0xa29e99
  )
  slab(
    [
      [35.5, -33.9],
      [35.6, -31.2],
      [39.4, -31.4],
      [39.3, -34.1],
    ],
    0x959189
  )
  // Tar follows cracks that wander down the lanes.
  for (const [u, v, U, V] of [
    [41.9, 2, 41.3, -9],
    [40.2, -22.4, 38.2, -29.5],
    [46.2, -18, 47.4, -9.5],
  ]) {
    const n = 34
    const p = (i: number): Point => [
      u + ((U - u) * i) / n + 0.16 * Math.sin(i * 0.61 + u * 3) + 0.05 * Math.sin(i * 1.9),
      v + ((V - v) * i) / n + 0.06 * Math.sin(i * 1.3 + v),
    ]
    for (let i = 0; i < n; i++) {
      const [a, b] = p(i),
        [c, d] = p(i + 1),
        l = Math.hypot(c - a, d - b),
        ox = (-(d - b) / l) * (0.014 + 0.012 * wave(i, u)),
        oy = ((c - a) / l) * (0.014 + 0.012 * wave(i, u))
      g.quad(
        at(a - ox, b - oy, paint - 0.002),
        at(a + ox, b + oy, paint - 0.002),
        at(c + ox, d + oy, paint - 0.002),
        at(c - ox, d - oy, paint - 0.002),
        0x3b3a38
      )
    }
  }
  for (const [u, v, r] of [
    [41.4, -26.1, 0.42],
    [44.6, -31.3, 0.36],
    [40.4, -30.4, 0.16],
  ])
    for (const [s, c, h] of [
      [1.25, 0x7b7973, 0],
      [1, 0x45423e, 0.004],
      [0.72, 0x57534d, 0.007],
    ]) {
      const k = g.pos.length / 3
      g.vertex(...at(u, v, paint + h), c)
      for (let i = 0; i <= 16; i++) {
        const a = (-i * Math.PI) / 8
        g.vertex(...at(u + r * s * Math.cos(a), v + r * s * Math.sin(a), paint + h), c)
        if (i) g.idx.push(k, k + i, k + i + 1)
      }
    }
}

// The west block of Tenth runs one way toward San Antonio. Both corner posts
// warn drivers off it, and the north one points the way for cross traffic.
function signs(g: Batch, ground: Ground) {
  wrongWay.forEach(([u, v], i) => {
    const [x, z] = garagePoint(u, v)
    const f = wall(g, garagePoint(u, v + 0.5), garagePoint(u, v - 0.5), ground(x, z) + 0.12)
    const y = i ? 1.75 : 2.3
    f.box(0x8d9089, 0.5, y, 0.055, 0.76, 0.76, 0.02)
    f.plate(0xe9e6da, 0.5, y, 0.067, 0.75, 0.75)
    const k = g.pos.length / 3
    g.vertex(...f.at(0.5, y, 0.07), 0xb0322d)
    for (let j = 0; j <= 18; j++) {
      const a = (j * Math.PI) / 9
      g.vertex(...f.at(0.5 + 0.35 * Math.cos(a), y + 0.35 * Math.sin(a), 0.07), 0xb0322d)
      if (j) g.idx.push(k, k + j, k + j + 1)
    }
    f.plate(0xe9e6da, 0.5, y, 0.074, 0.52, 0.11)
    lettering(f, 'DO NOT', 0.5, y + 0.17, 0.075, 0.095, 0xe9e6da)
    lettering(f, 'ENTER', 0.5, y - 0.17, 0.075, 0.095, 0xe9e6da)
    if (!i) return
    // Seen from the south, the arrow points right, along the one-way block.
    const s = wall(g, garagePoint(u - 0.5, v), garagePoint(u + 0.5, v), ground(x, z) + 0.12)
    s.box(0x23231f, 0.5, 2.42, 0.055, 0.92, 0.31, 0.02)
    s.plate(0xe9e6da, 0.44, 2.42, 0.067, 0.62, 0.16)
    g.quad(
      s.at(0.74, 2.3, 0.067),
      s.at(0.92, 2.42, 0.067),
      s.at(0.92, 2.42, 0.067),
      s.at(0.74, 2.54, 0.067),
      0xe9e6da
    )
    lettering(s, 'ONE WAY', 0.45, 2.42, 0.07, 0.085, 0x23231f)
  })
}

// The corner's tall street light, with one long arm bowed out over Tenth.
export function curvedLight(
  g: Batch,
  light: Batch,
  point: (a: number, b: number, h: number) => V,
  a: number,
  b: number,
  toward: number,
  reach: number
) {
  const steel = 0x8f9796,
    H = cornerLightHeight
  g.cyl(0xa59d8c, ...point(a, b, 0.12), 0.26, 0.24, 0, 0, 10)
  g.cyl(steel, ...point(a, b, 0.3), 0.15, 0.4, 0, 0, 10)
  g.cyl(steel, ...point(a, b, H * 0.28), 0.108, H * 0.5, 0, 0, 10)
  g.cyl(steel, ...point(a, b, H * 0.75), 0.084, H * 0.5, 0, 0, 10)
  // A rising quarter-bow that levels off at the head.
  const n = 7
  const ring = (t: number) => {
    const d = reach * t,
      h = H - 0.45 + 0.75 * Math.sin((Math.min(1, t * 1.15) * Math.PI) / 2),
      r = 0.05 - 0.015 * t
    return [0, 1, 2, 3].map((i): V => {
      const s = (i * Math.PI) / 2 + Math.PI / 4
      return point(a + r * Math.cos(s), b + toward * d, h + r * Math.sin(s))
    })
  }
  for (let i = 0; i < n; i++) {
    const p = ring(i / n),
      q = ring((i + 1) / n)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      g.quad(p[j], q[j], q[k], p[k], steel)
      g.quad(p[k], q[k], q[j], p[j], steel)
    }
  }
  const end = b + toward * (reach + 0.3)
  g.oval(0x7d8584, ...point(a, end, H + 0.29), 0.17, 0.08, 0.17)
  g.oval(0x7d8584, ...point(a, end + toward * 0.2, H + 0.29), 0.15, 0.07, 0.2)
  light.oval(0xffe0ac, ...point(a, end + toward * 0.06, H + 0.24), 0.13, 0.05, 0.15)
}
