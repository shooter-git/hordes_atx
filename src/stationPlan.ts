import { avenue } from './avenuePlan'
import type { Building, Point } from './world'

export const studioId = '720433'
export const annexId = '526399'
export const isStation = (id: string) => id === studioId || id === annexId

function rectangle(u: number, v: number, U: number, V: number) {
  return [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)]
}

// Ground volumes share their dividing edge. Only the main masses enter
// occlusion. The shallow crest and open metalwork are exterior detail.
export function stationPlates(b: Building): [Point[], number | null, number][] {
  const p = b.p
  if (b.id === annexId)
    return [
      [p, null, 34.35],
      [rectangle(40.79, 378.25, 43.5, 381.15), 34.35, 36.01],
    ]
  if (b.id !== studioId) return []
  const returnWall = avenue(58.57, 375.63)
  return [
    [[...p.slice(1, 12), returnWall], null, 38.02],
    [[p[0], p[1], returnWall, ...p.slice(11)], null, 41.98],
    [
      [
        avenue(58.74, 373.16),
        avenue(58.74, 377.26),
        avenue(55.6, 377.26),
        avenue(55.6, 383.91),
        avenue(74.94, 383.91),
        avenue(74.94, 373.16),
      ],
      41.98,
      45.62,
    ],
    [rectangle(58.96, 373.68, 64.97, 377.47), 45.62, 50.12],
  ]
}
