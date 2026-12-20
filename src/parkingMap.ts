import { countyGarage, garageAccess } from './garagePlan'
import { parkingPoint, parkingSites } from './parkingSites'
import type { Point } from './world'

// One pin per garage. The county has four open bays and uses the W 10th
// driveway already marked by the legacy entrance on the district map.
export const parkingPins = new Map<string, Point>([[countyGarage, garageAccess]])
for (const p of parkingSites) parkingPins.set(p.id, parkingPoint(p, p.gate, 0))

export type LabelBox = { x: number; z: number; w: number; h: number }

// All positions remain at the actual opening. Crowded gates get a small
// blue locator until the player zooms closer. Never write over another
// letter, a district number, a sighting label or the player's position.
export function parkingLabels(zoom: number, unit: number, labels: LabelBox[]) {
  if (zoom < 2 || !Number.isFinite(unit) || unit <= 0) return []
  const occupied = labels.slice()
  // Leave more space between signs at neighbourhood scale.
  const padding = Math.max(1, 5 - zoom)
  const size = Math.min(7, 5.5 + zoom * 0.25)
  const result: { id: string; x: number; z: number; r: number; tile: boolean }[] = []
  for (const [id, [x, z]] of parkingPins) {
    const clear = (radius: number) =>
      !occupied.some((b) => Math.abs(x - b.x) < b.w + radius && Math.abs(z - b.z) < b.h + radius)
    const tile = clear((size + padding) * unit)
    const r = (tile ? size : 2.25) * unit
    if (!tile && !clear(r)) continue
    occupied.push({ x, z, w: r + padding * unit, h: r + padding * unit })
    result.push({ id, x, z, r, tile })
  }
  return result
}
