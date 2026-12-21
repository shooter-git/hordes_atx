import data from './data/gardens.json'
import type { Building, Point } from './world'

// Rail and drain center fitted to the TX Central 2017 returns.
// Preserve the source OSM outline in gardens.json.
export const cx = 10.06,
  cz = -132.18
export const radius = (60 * 0.3048) / 2
export const collar = 9.73
export const ring = (r: number): Point[] =>
  Array.from({ length: 80 }, (_, i) => {
    const a = (Math.PI * i) / 40
    return [cx + r * Math.sin(a), cz + r * Math.cos(a)]
  })
export const obstacles: Building[] = [
  { id: 'open-court', h: 1.2, p: ring(collar + 0.02) },
  ...data.courts.map((c) => ({ id: 'sky-' + c.id, h: 2, p: c.p as Point[] })),
]

// Refine all 30 m terrain cells touched by the opening and remove the
// same six 10 m squares from both resolutions. Paving closes the corners.
export function refineCourt(x: number, z: number) {
  return x <= 20 && x + 30 >= 0 && z <= -120 && z + 30 >= -150
}
export function courtCut(indices: ArrayLike<number>, stride: number, x: number, z: number) {
  const out: number[] = []
  for (let k = 0; k < indices.length; k += 3) {
    const a = indices[k],
      b = indices[k + 1],
      c = indices[k + 2]
    const u = x + (10 * ((a % stride) + (b % stride) + (c % stride))) / 3
    const v = z + (10 * (Math.floor(a / stride) + Math.floor(b / stride) + Math.floor(c / stride))) / 3
    if (u < 0 || u > 20 || v < -150 || v > -120) out.push(a, b, c)
  }
  return out
}

export const houses = new Set(['549696', '588778', '590681', '633420', '676189', '732333'])
export const pavilionTop = (id: string) => (id === '590681' || id === '676189' ? 45.67 : 42.31)
