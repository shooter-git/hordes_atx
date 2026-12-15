import data from './data/halls.json'
import offsets from './data/campusRoofOffsets.json'
import { universityPoint } from './universityPlan'
import type { Point, Building } from './world'

export const points = (p: number[][]): Point[] => p.map(([x, z]) => universityPoint(x, z))
// The raw extract preserves its OSM heights. Apply the measured offsets
// consistently to the wall tops, pitched planes and rooftop structures.
const shifts: Record<number, number> = offsets
export const halls = data.parts.map((part) => {
  const dy = shifts[part.way] ?? 0
  const sheets = dy
    ? part.sheets.map((sheet) => ({ ...sheet, p: sheet.p.map(([x, z, h]) => [x, z, h + dy]) }))
    : part.sheets
  return { ...part, h: part.h + dy, sheets, ring: points(part.p) }
})
export const equipment = data.roofs.map((r) => ({ ...r, h: r.h + (shifts[r.way] ?? 0) }))
export type Hall = (typeof halls)[number]
const ids = new Set(halls.map((h) => h.key))
export const isHall = (id: string) => ids.has(id)
export const hallParts = halls.filter((h) => h.key === '507353')
export const openWalk = hallParts.find((h) => h.bridge)!.ring
export const passageHeight = 5.45
export const solidWings: Building[] = hallParts
  .filter((h) => !h.bridge)
  .map((h) => ({ id: h.key, h: h.h, p: h.ring }))
export const westMall = points(data.west.p)
export const courtPaths = [...data.walks, ...data.campus].map((r) => ({
  p: points(r.p),
  id: r.way,
  w: r.steps ? 2.4 : 2.05,
}))
export const aprons = data.aprons.map(points)
export const campusPaving = data.paving.map(({ p, holes }) => ({
  p: points(p),
  holes: holes.map(points),
}))
export const welchFlight = courtPaths.find((path) => path.id === 147365547)!.p
export const campusTrees = points(data.trees.map((t) => t.p))

// Preserve 10 m DEM triangles under campus paving in the distant terrain.
// Each query describes the NW corner of one 30 m cell.
export function refineCampus(x: number, z: number) {
  return x <= 218 && x + 30 >= -159 && z <= -988 && z + 30 >= -1427
}
