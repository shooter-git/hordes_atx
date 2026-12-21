import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import { arrival, facadePosts, westEdge } from './secondEastPlan'

type Grade = (x: number, z: number) => number
type Section = [number, number, number, number, number]

// Cross-sections run from the building-side edge to the sidewalk-side
// edge. Keep the westward drive centred on the mapped one-way path and
// extend just inside road 818 at both tapered curb cuts.
const cuts: Section[] = [
  [-1.45, 1216.143, 5.95, 1216.221, 0.094],
  [-1.315, 1215.25, 5.98, 1215.33, 0.098],
  [-0.849, 1213.58, 6.31, 1214.11, 0.115],
  [0.53, 1211.01, 6.666, 1213.32, 0.136],
  [1.985, 1209.453, 7.093, 1212.857, 0.141],
  [3.79, 1208.073, 7.52, 1212.518, 0.143],
  [6.11, 1207.358, 8.15, 1212.31, 0.143],
  [8.66, 1207.165, 8.66, 1212.215, 0.143],
  [54.11, 1208.025, 53.23, 1213.075, 0.143],
  [55.948, 1208.35, 53.62, 1213.256, 0.143],
  [57.845, 1209.33, 53.95, 1213.63, 0.142],
  [59.342, 1210.625, 54.17, 1214.031, 0.134],
  [60.875, 1213.351, 54.388, 1214.712, 0.116],
  [61.67, 1215.45, 54.446, 1215.65, 0.099],
  [62, 1216.721, 54.5, 1216.682, 0.094],
]
function point(grade: Grade, u: number, v: number, h: number): V {
  const [x, z] = avenue(u, v)
  return [x, grade(x, z) + h, z]
}
function vertex(
  g: Batch,
  grade: Grade,
  u: number,
  v: number,
  h: number,
  c: number,
  paver: boolean,
  stone = false
) {
  const [x, y, z] = point(grade, u, v, h)
  if (!paver) g.vertex(x, y, z, c, x / 6, z / 6)
  else
    g.vertex(
      x,
      y,
      z,
      c,
      (stone ? 3200 : 1300) + u / (stone ? 0.782 : 0.234),
      (v - 1204) / (stone ? 0.52 : 0.112)
    )
}
function strip(g: Batch, grade: Grade, paver: boolean) {
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    const count = Math.ceil(
      Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(b[2] - a[2], b[3] - a[3])) / 2
    )
    const width = paver ? [0, 0.062, 0.345, 0.668, 0.938, 1] : [0, 0.345, 0.668, 1]
    for (let j = 0; j < count; j++)
      for (let k = 1; k < width.length; k++) {
        const edge = k === 1 || k === width.length - 1
        const c = paver ? (edge ? 0x70645b : 0x9a8b7e) : 0xe0d5c8
        const begin = g.pos.length / 3
        for (const t of [j / count, (j + 1) / count]) {
          const x = mix(a[0], b[0], t),
            z = mix(a[1], b[1], t),
            X = mix(a[2], b[2], t),
            Z = mix(a[3], b[3], t)
          for (const d of [width[k - 1], width[k]]) {
            const v = mix(z, Z, d)
            const h = mix(a[4], b[4], t) + (paver ? 0.014 : 0)
            vertex(g, grade, mix(x, X, d), v, h, c, paver)
          }
        }
        g.idx.push(begin, begin + 1, begin + 2, begin + 2, begin + 1, begin + 3)
      }
  }
}
// Underlay reaches into both returns under the porte cochère. It
// stays below the service surface and the modeled curb/footway.
function base(
  g: Batch,
  grade: Grade,
  left: number,
  right: number,
  back: number,
  front: number,
  h: number,
  paver: boolean,
  c: number,
  stone = false
) {
  const n = Math.ceil((right - left) / 2),
    m = Math.ceil((front - back) / 1.94),
    k = g.pos.length / 3
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= m; j++) {
      vertex(
        g,
        grade,
        left + ((right - left) * i) / n,
        back + ((front - back) * j) / m,
        h,
        c,
        paver,
        stone
      )
      if (i && j) {
        const t = k + i * (m + 1) + j
        g.idx.push(t - m - 2, t - m - 1, t - 1, t - 1, t - m - 1, t)
      }
    }
}
function plaza(g: Batch, grade: Grade, paver: boolean) {
  const { west, east, lobby } = arrival
  const height = paver ? 0.121 : 0.068
  // The café sits 5 m forward of the lobby. The main walk on Second
  // continues under its projecting canopy between the two driveway cuts.
  base(g, grade, westEdge, west, lobby + 4.98, 1211.93, height, paver, paver ? 0x9f7762 : 0xe8dfd3)
  base(g, grade, west, east, lobby - 0.023, 1211.93, height, paver, paver ? 0x877a71 : 0xd8c8ba)
  if (!paver) return
  base(g, grade, westEdge, -2.21, 1209.287, 1210.537, 0.149, true, 0xcabdad, true)
  for (let j = 0; j < facadePosts.length - 1; j++)
    base(
      g,
      grade,
      facadePosts[j] + 0.66,
      facadePosts[j + 1] - 0.66,
      1204.22,
      1206.588,
      0.145,
      true,
      0x998d81,
      true
    )
}
export function secondArrivalRoad(asphalt: Batch, ground: Grade) {
  plaza(asphalt, ground, false)
  strip(asphalt, ground, false)
}

const limestone = 0xd1bf9e,
  cream = 0xe9dbbd,
  bronze = 0x6c5943,
  trim = 0x5b6064,
  silver = 0xadb3b3
function lobby(g: Batch, light: Batch, grade: Grade) {
  const edge = 1206.41
  // Flush round guards in front of the stone piers. Door axes remain open.
  for (const u of facadePosts)
    for (const q of [-0.85, 0.85]) {
      const [x, y, z] = point(grade, u + q, edge, 0)
      g.cyl(silver, x, y + 0.614, z, 0.096, 1.15, 0, 0, 10)
      g.cyl(trim, x, y + 1.129, z, 0.098, 0.031, 0, 0, 10)
      g.cyl(bronze, x, y + 0.135, z, 0.122, 0.112, 0, 0, 10)
    }
  // Limestone returns have a narrow recessed gravel strip with
  // individual warm uplights, one row on either side of the doors.
  for (const [u, U] of [
    [arrival.west + 0.16, facadePosts[0] - 0.7],
    [facadePosts.at(-1)! + 0.7, arrival.east - 0.18],
  ]) {
    base(g, grade, u, U, arrival.lobby, arrival.lobby + 0.264, 0.164, true, 0x534941, true)
    const n = Math.floor((U - u) / 0.564)
    for (let i = 0; i < n; i++) {
      const t = u + ((U - u) * (i + 0.5)) / n
      const [x, y, z] = point(grade, t, arrival.lobby + 0.143, 0.18)
      const s = 0.055
      light.quad([x - s, y, z - s], [x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s], 0xffe8c0)
      // A shallow pool of reflected light fades out below shoulder height.
      const a = point(grade, t - 0.241, arrival.lobby + 0.034, 0.219)
      const b = point(grade, t + 0.241, arrival.lobby + 0.034, 0.219)
      const k = light.pos.length / 3
      light.vertex(...a, 0x725336)
      light.vertex(...b, 0x725336)
      light.vertex(b[0], b[1] + 0.85, b[2], 0x030100)
      light.vertex(a[0], a[1] + 0.85, a[2], 0x030100)
      light.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
}
function seat(g: Batch, grade: Grade, u: number, v: number, w: number, plants: boolean) {
  const [x, y, z] = point(grade, u, v, 0.147)
  // The chipped limestone blocks have a narrow bevel, asymmetric
  // corners and a dark reveal between the two lifts of stone.
  function layer(bottom: number, top: number, width: number, d: number, c: number, skew: number) {
    const ring = (r: number, h: number): V[] =>
      [
        [-width * 0.48, -d * 0.36],
        [-width * 0.49, d * 0.39],
        [-width * 0.417, d * 0.5],
        [width * 0.423, d * 0.489],
        [width * 0.495, d * 0.3],
        [width * 0.483, -d * 0.39],
        [width * 0.414, -d * 0.5],
        [-width * 0.4, -d * 0.494],
      ].map(([a, b]) => {
        const [X, Z] = avenue(u + skew + a * r, v + b * r)
        return [X, y + h, Z]
      })
    const a = ring(0.988, bottom),
      b = ring(1, top - 0.047),
      p = ring(0.957, top)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      g.quad(a[i], a[j], b[j], b[i], c)
      g.quad(b[i], b[j], p[j], p[i], cream)
    }
    g.cap(
      p.map(([a, , b]) => [a, b]),
      y + top,
      c
    )
  }
  layer(-0.172, 0.247, w, 0.62, limestone, 0)
  layer(0.247, 0.478, w * 0.98, 0.594, cream, -0.038)
  if (!plants) return
  g.box(bronze, x, y + 0.543, z, w * 0.872, 0.14, 0.461, -0.306)
  const n = Math.ceil(w / 0.468)
  for (let i = 0; i < n; i++) {
    const [X, Z] = avenue(u + w * 0.78 * ((i + 0.5) / n - 0.5), v + 0.061 * Math.sin(i * 3.4))
    g.oval(
      i % 2 ? 0x748442 : 0x576631,
      X,
      y + 0.751,
      Z,
      0.733,
      0.532 + 0.235 * Math.sin(i * 2.1),
      0.64,
      0,
      i,
      0.072,
      true
    )
  }
}
function furniture(g: Batch, grade: Grade) {
  const [x, y, z] = point(grade, -18.1, 1212.2, 0.093)
  g.cyl(0x383333, x, y + 0.392, z, 0.305, 0.91, 0, 0, 16)
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12
    g.box(0x797675, x + 0.307 * Math.cos(a), y + 0.397, z + 0.307 * Math.sin(a), 0.047, 0.858, 0.054, -a)
  }
  for (const h of [0.045, 0.813]) g.cyl(trim, x, y + h, z, 0.345, 0.077, 0, 0, 16)
  g.cyl(0x212327, x, y + 0.861, z, 0.257, 0.027, 0, 0, 14)
  g.oval(0x666869, x, y + 0.956, z, 0.682, 0.27, 0.682, 0, 0, 0, true)
  // A small bubbler occupies the furniture band near the corner.
  const [X, Y, Z] = point(grade, -13.64, 1214.76, 0.117)
  g.cyl(0x4d5d5b, X, Y + 0.394, Z, 0.109, 0.971, 0, 0, 10)
  g.cyl(trim, X, Y + 0.023, Z, 0.192, 0.068, 0, 0, 10)
  g.cyl(silver, X, Y + 0.872, Z, 0.223, 0.081, 0, 0, 12)
  g.cyl(trim, X, Y + 0.914, Z, 0.174, 0.014, 0, 0, 12)
  g.cyl(silver, X + 0.131, Y + 0.959, Z, 0.032, 0.09, 0, 0, 7)
  // Leave the doorway axes and pedestrian corridor free of obstructions.
  seat(g, grade, -16.47, 1210.155, 1.496, true)
  seat(g, grade, -13.46, 1210.155, 1.712, false)
  seat(g, grade, -8.61, 1210.155, 1.887, true)
  seat(g, grade, -5.67, 1210.155, 1.561, false)
}
export function secondArrival(g: Batch, light: Batch, ground: Grade) {
  plaza(g, ground, true)
  strip(g, ground, true)
  lobby(g, light, ground)
  furniture(g, ground)
}
