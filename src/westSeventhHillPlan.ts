import { avenue } from './avenuePlan'
import type { Plates } from './lavacaDetails'
import type { Point } from './world'

// Surveyed northwest, northeast, southeast and southwest corners. Heights
// are estimates because these covers postdate the lidar flight.
const picks: [number, number, number, Point[]][] = [
  [
    584633,
    17.15,
    -1,
    [
      [-808.576, 622.745],
      [-803.08, 622.789],
      [-803.28, 650.797],
      [-808.776, 650.754],
    ],
  ],
  [
    543164,
    17.91,
    1,
    [
      [-795.205, 618.74],
      [-789.992, 618.836],
      [-790.505, 647.223],
      [-795.718, 647.126],
    ],
  ],
  [
    610680,
    18.31,
    -1,
    [
      [-788.091, 618.854],
      [-782.485, 618.939],
      [-782.896, 647.164],
      [-788.501, 647.078],
    ],
  ],
  [
    685167,
    18.96,
    1,
    [
      [-775.04, 622.475],
      [-769.779, 622.557],
      [-770.203, 650.408],
      [-775.464, 650.326],
    ],
  ],
]

export const hillShelters = picks.map(([id, top, back, corners]) => {
  const points = corners.map(([u, v]) => avenue(u, v))
  const [a, b, c, d] = points
  const mix = (p: Point, q: Point, t: number): Point => [
    p[0] + t * (q[0] - p[0]),
    p[1] + t * (q[1] - p[1]),
  ]
  const at = (s: number, t: number) => mix(mix(a, d, t), mix(b, c, t), s)
  const foot = back === 1 ? 0.88 : 0.12
  const posts = Array.from({ length: 6 }, (_, i) => at(foot, 0.013 + (0.974 * i) / 5))
  return { id, top, back, points, at, posts }
})

export function westSeventhHillPlates(): Plates {
  return hillShelters.map(({ points, top }) => [points, top - 0.28, top])
}
export function westSeventhHillSupports() {
  return hillShelters.flatMap(({ posts }) => posts.map(([x, z]) => ({ x, z, r: 0.149 })))
}
