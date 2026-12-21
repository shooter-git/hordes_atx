import garden from './data/gardens.json'
import type { Building, Point } from './world'

export const pool = garden.basin.slice(2) as Point[]
export const waterLevel = 41.08
export const angle = Math.atan2(0.091, 0.996)
const c = Math.cos(angle),
  s = Math.sin(angle)
export function fountainPoint(u: number, v: number): Point {
  return [36.7 + c * u - s * v, -1018 + s * u + c * v]
}
export function localPoint(x: number, z: number): Point {
  return [c * (x - 36.7) + s * (z + 1018), c * (z + 1018) - s * (x - 36.7)]
}
function wall(a: Point, b: Point, width: number, top: number) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz)
  const yaw = -Math.atan2(dz, dx)
  const x = (a[0] + b[0]) / 2,
    z = (a[1] + b[1]) / 2
  const length = len + 0.14
  const p: Point[] = []
  for (const [u, v] of [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ]) {
    p.push([
      x + (u * length * dx - v * width * dz) / (2 * len),
      z + (u * length * dz + v * width * dx) / (2 * len),
    ])
  }
  return { x, z, length, width, yaw, p, top }
}
const outline = garden.basin as Point[]
export const masonry = outline.map((a, i) =>
  wall(
    a,
    outline[(i + 1) % outline.length],
    0.97,
    i === 0 ? 46.24 : i === 1 || i === outline.length - 1 ? 42.49 : 41.32
  )
)
for (const sign of [-1, 1]) {
  masonry.push(wall(fountainPoint(sign * 5, -21.51), fountainPoint(sign * 17.4, -21.51), 0.94, 44.58))
  masonry.push(wall(fountainPoint(sign * 16.77, -21.51), fountainPoint(sign * 18.03, -21.51), 1.4, 46.17))
}
export const fountainWalls: Building[] = [
  { id: 'littlefield', p: outline, h: 0 },
  ...masonry.map(({ p, top }) => ({ id: 'littlefield-edge', p, h: top })),
]
export function fountainTop(x: number, z: number) {
  const [u, v] = localPoint(x, z)
  if (v > -7.2) return waterLevel
  if (v > -9.73) return v > -7.98 ? 41.55 : v > -8.78 ? 41.864 : 42.178
  if (Math.abs(u) > 4.35) return 42.36
  if (v < -15.1) return Math.abs(u) < 1.9 ? 47.62 : 45.21
  return v < -10 ? 43.9 : 42.36
}

export const chains = [garden.approach[1556641653], garden.approach[1556641654]].flatMap(({ p }) => {
  const result: Building[] = []
  for (let i = 1; i < p.length; i++)
    result.push({ id: 'mall-fixture', h: 0.7, p: wall(p[i - 1] as Point, p[i] as Point, 0.32, 0.7).p })
  return result
})
