import { peaseCrown } from './peaseTrees'
import type { Point } from './world'
import { treeByShop } from './avenuePlan'
import survey from './data/canopy.json'

type Crown = [number, number, number, number, number]
const key = ([x, z]: Point) => Math.round(x * 1000) * 10000000 + Math.round(z * 1000)

// Match the flight to original City wells, then follow their display
// offsets. The same fit is used by the lighting bake and streaming cells.
export function mappedCrowns(source: Point[] = []) {
  const estimates = new Map<number, number>()
  if (
    source.length === survey.size.length &&
    source[0].every((n, i) => n === survey.first[i]) &&
    source[source.length - 1].every((n, i) => n === survey.last[i])
  ) {
    source.forEach((pt, i) => {
      if (survey.size[i]) estimates.set(key(treeByShop(pt)), survey.size[i])
    })
  }
  return (pt: Point): Point | Crown => {
    const fitted = treeByShop(pt)
    const size = peaseCrown(fitted) ?? estimates.get(key(fitted))
    if (!size) return fitted
    return [...fitted, Math.floor(size / 100) / 10, (size % 100) / 10, 0]
  }
}
