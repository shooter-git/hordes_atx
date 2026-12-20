import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const bungalow = '507730',
  blueHouse = '508033',
  tucker = '568565',
  ranch = '696837',
  shed = '550196',
  clinic = '462804'
// A ridge is bounded on each axis by either a pitched pair (hip),
// one pitch, or neither (gable end). Elevations from 2017 strip 1151.
type Slope = [rise: number, from: number, to: number]
export type Cover = [
  u: number,
  v: number,
  U: number,
  V: number,
  y: number,
  x: Slope | null,
  z: Slope | null,
]
type Profile = { sill: number; eave: number; roof: Cover[] }
export const profiles: Record<string, Profile> = {
  [bungalow]: {
    sill: 26.23,
    eave: 29.81,
    roof: [
      [-590.07, 120.12, -577.77, 133.37, 33.048, null, [0.477, 126.875, 126.875]],
      [-589.92, 126.95, -577.67, 141.07, 33.015, [0.476, -582.2, -582.2], null],
    ],
  },
  [blueHouse]: {
    sill: 25.54,
    eave: 28.38,
    roof: [
      [
        -588.85,
        154.99,
        -574.91,
        168.21,
        30.797,
        [0.321, -580.72, -580.08],
        [0.318, 162.01, 162.01],
      ],
      [-583.48, 150.44, -574.99, 156.06, 32.039, null, [0.526, 153.53, 153.53]],
    ],
  },
  [tucker]: {
    sill: 24.63,
    eave: 29.42,
    roof: [
      [-587.18, 175.91, -577.87, 187.82, 32.735, [0.71, -582.45, -582.45], null],
      [
        -582.45,
        175.97,
        -566.48,
        187.75,
        32.736,
        [0.485, -582.45, -571.62],
        [0.482, 182.56, 182.56],
      ],
      [-587.66, 179.48, -583.7, 183.76, 30.96, null, [0.62, 181.62, 181.62]],
      [-577.38, 175.47, -572.69, 187.75, 31.52, [0.647, -575.04, -575.04], null],
    ],
  },
  [ranch]: {
    sill: 23.61,
    eave: 25.84,
    roof: [
      [-586.93, 191.48, -570.65, 204.92, 28.101, [0.33, -578.94, -576.41], [0.329, 199.28, 199.28]],
      [-586.99, 194.62, -582.35, 198.39, 27.54, null, [0.708, 196.5, 196.5]],
    ],
  },
  [shed]: {
    sill: 24.02,
    eave: 27.34,
    roof: [[-568.78, 192.08, -563.42, 203.79, 27.62, [0.049, -563.42, -563.42], null]],
  },
  [clinic]: {
    sill: 23.47,
    eave: 26.02,
    roof: [
      [-590.1, 209.97, -575.26, 221.54, 26.13, null, null],
      [-590.08, 210.47, -577.31, 221.59, 27.89, [0.318, -581.25, -580.66], [0.328, 216.54, 216.54]],
      [-575.97, 208.14, -554.87, 221.53, 26.18, null, null],
      [-581.49, 210.11, -562.09, 220.04, 27.48, [0.328, -581.49, -565.25], [0.328, 215.47, 215.47]],
      [-575.98, 207.93, -554.87, 218.67, 27.52, [0.325, -571.96, -558.81], [0.322, 213.66, 213.66]],
      [-575.4, 208.42, -564.1, 219.18, 27.854, [0.331, -570.55, -569.09], [0.325, 214.44, 214.44]],
    ],
  },
}
export const isNuecesEast = (id: string) => Object.hasOwn(profiles, id)
export function nuecesEastPlates(b: Building): Plates {
  if (!isNuecesEast(b.id)) return []
  const { eave, roof } = profiles[b.id]
  const q: Plates = [[b.p, null, eave]]
  for (const [u, v, U, V, h, x, z] of roof) {
    const layers = Math.max(1, Math.ceil((h - eave) / 0.93))
    for (let i = 1; i <= layers; i++) {
      const top = eave + ((h - eave) * i) / layers,
        d = h - top + ((h - eave) / layers) * 0.51
      const a = x ? Math.max(u, x[1] - d / x[0]) : u,
        A = x ? Math.min(U, x[2] + d / x[0]) : U
      const c = z ? Math.max(v, z[1] - d / z[0]) : v,
        C = z ? Math.min(V, z[2] + d / z[0]) : V
      const patch: Point[] = [avenue(a, c), avenue(a, C), avenue(A, C), avenue(A, c)]
      q.push([patch, eave, top])
    }
  }
  if (b.id === bungalow) {
    const u = -584.51,
      v = 121.96,
      a = 0.759 / 2,
      d = 0.691 / 2
    q.push([
      [avenue(u - a, v - d), avenue(u - a, v + d), avenue(u + a, v + d), avenue(u + a, v - d)],
      30.393,
      33.1645,
    ])
  }
  return q
}
// Outer edge of the landing, avenue center, width, run, lower datum
// and riser count. Use the same run for the mesh and the walk profile.
export const steps: Record<string, number[]> = {
  [bungalow]: [-590.46, 125.24, 1.93, 1.76, 25.15, 6],
  [blueHouse]: [-589.68, 158.24, 1.45, 1.71, 24.71, 5],
  [tucker]: [-588.21, 181.64, 2.09, 2.03, 23.39, 6],
  [clinic]: [-590.28, 216.24, 1.92, 0.69, 22.93, 3],
}
export const rearStair = {
  top: 27.26,
  toe: 24.43,
  run: 4.16,
  count: 16,
  side: -565.42,
  end: 182.56,
  wall: -566.71,
  head: 181.06,
}
export function nuecesStoops(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  // The timber stair at Tucker runs south, then turns west to the door.
  const { side, end, wall, head } = rearStair
  if (u > wall - 0.16 && u < side + 0.16 && v > 176.58 && v < end + 0.16) {
    const { top, toe, run } = rearStair
    const along = head - v
    const height = top - (top - toe) * Math.min(1, Math.max(0, along / run))
    // Center the transition under each rail. The post sampler then finds a
    // height within 2.5 m of walkers on either level. The entire transition
    // fits inside the rail collision radius, leaving flat approaches.
    const edge = Math.min(u - wall, side - u, end - v)
    const weight = Math.max(0, Math.min(1, 0.5 + edge / 0.32, (v - 176.58) / 0.32))
    return h + weight * (height - h)
  }
  if (u < -593 || u > -586 || v < 123 || v > 218) return h
  // North stair turns south on the landing at the blue house.
  if (u >= -589.68 && u < -588.34 && v >= 157.515 && v <= 162.93) return profiles[blueHouse].sill
  for (const id in steps) {
    const [a, b, w, d, toe] = steps[id]
    const along = a - u,
      across = Math.abs(v - b)
    if (along < -1.35 || along > d + 0.26 || across > w / 2 + 0.14) continue
    const t = Math.max(0, Math.min(1, along / d))
    const weight = Math.min(
      1,
      (along + 1.35) / 0.22,
      (d + 0.26 - along) / 0.26,
      (w / 2 + 0.14 - across) / 0.18
    )
    return h + weight * (profiles[id].sill * (1 - t) + toe * t - h)
  }
  return h
}

// Posts are closer together than a walker's diameter. The southern
// rail at 1107 turns along the landing, leaving the turn to the door clear.
export function nuecesRails() {
  const posts: { x: number; z: number; r: number }[] = []
  function rail(u: number, v: number, U: number, V: number) {
    const n = Math.ceil(Math.hypot(U - u, V - v) / 0.24)
    for (let j = 0; j <= n; j++) {
      const [x, z] = avenue(u + ((U - u) * j) / n, v + ((V - v) * j) / n)
      posts.push({ x, z, r: 0.04 })
    }
  }
  for (const id of [bungalow, blueHouse, tucker]) {
    const [u, v, w, d] = steps[id]
    for (const side of [-1, 1]) {
      const line = v + side * (w / 2 - 0.058)
      const turn = id === blueHouse && side === 1
      rail(u - d, line, u + (turn ? 0 : 0.62), line)
    }
  }
  const [u, v] = steps[blueHouse]
  rail(u, v + 0.724, u, v + 4.677)
  rail(u, v + 4.677, u + 1.142, v + 4.677)
  const { side, end, wall, head, run } = rearStair
  rail(side, head - run, side, end)
  rail(side, end, wall, end)
  return posts
}
