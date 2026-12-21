import { avenue as a } from './avenuePlan'
import type { Plates } from './lavacaDetails'
import type { Building, Point } from './world'
import { flats, court } from './parkingPlan'

export const isRegency = (id: string) => id === flats || id === court || id === '568435'
export const rectangle = (x: number, z: number, X: number, Z: number): Point[] => [
  a(x, z),
  a(x, Z),
  a(X, Z),
  a(X, z),
]
// The City outlines include the garage roof and projecting balconies.
// Upper plates follow the three distinct tiers of the 2017 returns.
export function regencyPlates(b: Building): Plates {
  if (b.id === court)
    return [
      [b.p, null, 31.92],
      [rectangle(-645.54, 247.22, -639.12, 262.34), 31.91, 32.39],
    ]
  if (b.id === '568435') return [[b.p, null, 27.55]]
  return [
    [b.p, null, 27.55],
    [rectangle(-655.48, 315.84, -613.14, 330.69), 27.55, 40.56],
    [rectangle(-638.38, 315.97, -622.55, 330.79), 40.56, 43.74],
    [rectangle(-628.58, 327.86, -623.88, 330.87), 43.74, 47.79],
  ]
}

export const poolRing: Point[] = [
  [-643.548, 277.888],
  [-643.601, 282.797],
  [-647.028, 282.757],
  [-647.066, 286.266],
  [-653.986, 286.185],
  [-653.854, 273.999],
  [-646.713, 274.081],
  [-646.754, 277.851],
]
// The irregular pool has a short eastern shelf. Keep its low perimeter
// walkable and exclude the basin from walking and vehicle spawn positions.
export const poolOutline = poolRing.map(([u, v]) => a(u, v))
export const courtFence: [number, number, number, number][] = [
  [-659.95, 271.04, -659.95, 281.96],
  [-659.95, 281.96, -655.5, 282.05],
  [-655.5, 282.05, -655.33, 288.02],
  [-655.33, 288.02, -645.33, 287.98],
  [-645.33, 287.98, -645.23, 284.34],
  [-645.23, 284.34, -642.04, 284.34],
  [-642.04, 284.34, -642.98, 266.16],
  [-642.98, 266.16, -648.57, 266.13],
  [-652.81, 266.13, -654.52, 266.13],
  [-654.52, 266.13, -654.6, 271.04],
  [-654.6, 271.04, -659.95, 271.04],
]
export const loungers = [-645.83, -644.66].flatMap((x) => [268.49, 270.89, 273.29].map((z) => [x, z]))
export function regencyPosts() {
  const posts: { x: number; z: number; r: number }[] = []
  for (const [u, v, U, V] of courtFence) {
    const n = Math.ceil(Math.hypot(u - U, v - V) / 0.38)
    for (let j = 0; j <= n; j++) {
      const [x, z] = a(u + ((U - u) * j) / n, v + ((V - v) * j) / n)
      posts.push({ x, z, r: 0.055 })
    }
  }
  for (const [u, v] of loungers)
    for (const end of [-0.56, 0.56]) {
      const [x, z] = a(u, v + end)
      posts.push({ x, z, r: 0.35 })
    }
  return posts
}
