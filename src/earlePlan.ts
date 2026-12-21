import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const isEarle = (id: string) => id === '700362'
// City's 2023 feature 700362 has elevation 627.45934 ft and base
// elevation 535.51378 ft. The local 2017 flight predates this roof.
export const earleTop = 60.829,
  mainRoof = 60.04,
  eastRoof = 56.06
export function earlePlates(b: Building): Plates {
  if (!isEarle(b.id)) return []
  const p = b.p
  // Align the setback with the south return. Interpolate the opposite
  // edge on the original survey rather than squaring the building off.
  const dx = p[5][0] - p[4][0],
    dz = p[5][1] - p[4][1]
  const t =
    ((p[6][0] - p[4][0]) * dz - (p[6][1] - p[4][1]) * dx) /
    ((p[3][0] - p[4][0]) * dz - (p[3][1] - p[4][1]) * dx)
  const split: Point = [p[4][0] + (p[3][0] - p[4][0]) * t, p[4][1] + (p[3][1] - p[4][1]) * t]
  const tower = [p[4], p[5], p[6], p[7], split]
  const wing = [p[7], p[0], p[1], p[2], p[3], split]
  const plates: Plates = [
    [tower, null, mainRoof],
    [wing, null, eastRoof],
  ]
  // Keep the parapets inside the footprint. The shared vertical face
  // between the roofs is carried by the taller volume.
  function coping(ring: Point[], height: number, Y: number, shared = false) {
    const normal = ring.map(([x, z], j) => {
      const [a, b] = ring[(j + 1) % ring.length]
      const len = Math.hypot(a - x, b - z)
      return [(b - z) / len, (x - a) / len]
    })
    const inner = ring.map(([x, z], j): Point => {
      const [a, b] = normal[j],
        [u, v] = normal[(j + ring.length - 1) % ring.length]
      const s = 0.34 / (1 + a * u + b * v)
      return [x + s * (a + u), z + s * (b + v)]
    })
    if (shared) {
      for (const j of [0, ring.length - 1]) {
        const [a, b] = normal[j === 0 ? 0 : j - 1]
        inner[j] = [ring[j][0] + 0.34 * a, ring[j][1] + 0.34 * b]
      }
    }
    for (let j = 0; j < ring.length - Number(shared); j++) {
      const next = (j + 1) % ring.length
      plates.push([[ring[j], ring[next], inner[next], inner[j]], height, Y])
    }
  }
  coping(tower, mainRoof, earleTop)
  coping(wing, eastRoof, eastRoof + 0.58, true)
  return plates
}
