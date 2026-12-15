import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const driskillId = '548940'
type Plate = [Point[], number | null, number]
type Kind = 'tower' | 'low' | 'wing' | 'old' | 'court' | 'cap' | 'roof' | 'deck' | 'column'
export const porches = [
  { south: true, u: 63.76, v: 772.22, depth: 3.2, shaft: 2.43, first: 25.4, second: 30.68 },
  { south: false, u: 86.86, v: 743.64, depth: 4.79, shaft: 3.72, first: 25.25, second: 30.55 },
]
export const porchPosts = [-4.98, -1.97, 1.97, 4.98]

// The flight has distinct fronts on Sixth and Seventh about a metre or
// two from the source outline. Preserve the alley and NE service notch.
// Six ground faces share boundaries. Balcony columns are separate solids.
function sections() {
  const result: { kind: Kind; plate: Plate }[] = []
  const polygon = (kind: Kind, p: Point[], top: number, base: number | null = null) => {
    result.push({ kind, plate: [p.map(([u, v]) => avenue(u, v)), base, top] })
  }
  function rect(
    kind: Kind,
    u: number,
    v: number,
    U: number,
    V: number,
    top: number,
    base: number | null = null
  ) {
    polygon(
      kind,
      [
        [u, v],
        [u, V],
        [U, V],
        [U, v],
      ],
      top,
      base
    )
  }
  rect('tower', 38.05, 688.5, 54.78, 720.35, 64.15)
  polygon(
    'low',
    [
      [54.78, 688.5],
      [54.78, 720.35],
      [75.4, 720.35],
      [75.4, 717.6],
      [62.6, 717.6],
      [62.6, 705.86],
      [87.16, 705.86],
      [87.16, 688.5],
    ],
    28.73
  )
  rect('wing', 62.6, 705.86, 87.16, 717.6, 40.45)
  rect('low', 38.05, 720.35, 40.35, 736.5, 29.55)
  rect('court', 54.8, 720.35, 73, 733.2, 32.61)
  polygon(
    'old',
    [
      [40.35, 720.35],
      [40.35, 768.46],
      [44.11, 772.22],
      [83.1, 772.22],
      [86.86, 768.46],
      [86.86, 724.11],
      [83.1, 720.35],
      [73, 720.35],
      [73, 733.2],
      [54.8, 733.2],
      [54.8, 720.35],
    ],
    39.9
  )
  rect('cap', 42.2, 689.5, 50.6, 698, 69.8, 64.15)
  rect('cap', 42.2, 698, 50.6, 700.3, 66.6, 64.15)
  rect('cap', 38.1, 712.8, 50.6, 720.33, 68.62, 64.15)
  rect('cap', 70.1, 705.9, 74.95, 710.8, 44.77, 40.45)
  rect('cap', 42.7, 721, 49.9, 725.5, 43.92, 39.9)
  // Narrow stepped proxies approximate the three pitched roofs for
  // shadows and occlusion. The renderer builds their actual sloping faces.
  for (const [a, b] of [
    [40.35, 54],
    [73, 86.86],
  ]) {
    rect('roof', a, 738.1, b, 749.1, 41.55, 39.9)
    rect('roof', a, 740.4, b, 746.8, 44.7, 41.55)
  }
  rect('roof', 57.8, 758.2, 69.2, 772.22, 41.55, 39.9)
  rect('roof', 60.3, 760.9, 66.7, 772.22, 44.7, 41.55)
  for (const { south, u, v, depth, shaft, first, second } of porches) {
    for (const top of [first, second]) {
      if (south) rect('deck', u - 5.48, v, u + 5.48, v + depth, top, top - 0.47)
      else rect('deck', u, v - 5.48, u + depth, v + 5.48, top, top - 0.47)
    }
    for (const t of porchPosts) {
      const x = south ? u + t : u + shaft,
        z = south ? v + shaft : v + t
      polygon(
        'column',
        Array.from({ length: 8 }, (_, i): Point => [
          x + 0.25 * Math.sin((Math.PI * i) / 4),
          z + 0.25 * Math.cos((Math.PI * i) / 4),
        ]),
        first - 0.47
      )
    }
  }
  return result
}
export const driskillParts = sections()
export function driskillPlates(b: Building): Plate[] {
  return b.id === driskillId ? driskillParts.map((p) => p.plate) : []
}
