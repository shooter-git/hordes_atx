import type { Building, Point, World } from './world'
import { sports } from './sportsPlan'
import { shedRows } from './substationPlan'
import { slopedRows } from './slopedRows'
import data from './data/buildingsNow.json'
import courts from './data/courts.json'
import { museumOutlines } from './blantonPlan'

// What has changed since the City drew the outlines in world.json: buildings
// demolished by December 2026, those put up since, and roofs for the blocks
// that had one height each (pipeline/buildings_now.py, docs/buildings-now.md).
// The register keeps its order and its ids, which reflections and saves use.
// Nothing here may import the renderer.
/** A slope over the flat level l, from its eave to the ring i at Y, or to one so many metres in from each edge. It covers the
 * level or its own ring o, and leaves a flat middle at c. */
export type Skirt = { l: number; o?: Point[]; i: Point[]; by?: number | number[]; Y: number; c?: number; roof?: number; paint?: number }
/** As the rows of uptownPlan, with flat towers (u) that stand in pitched wings, slopes on flat levels (s), colours of flat levels (c), a kind and a number of floors. */
export type NowRow = { y: number; t?: [number, Point[] | null][]; r?: number[][]; u?: [number, Point[]][]; s?: Skirt[]; c?: Record<number, number>; k?: number; f?: number }
const drawn = data as unknown as { gone: string[]; outlines: Record<string, Point[]>; new: Building[]; rows: Record<string, NowRow>; far: Record<string, number> }
// The stands of the sports grounds are solid like any building: src/sportsPlan.ts.
// The substation's sheds keep their size and only lose their windows.
const now = {
  ...drawn,
  outlines: { ...drawn.outlines, ...sports.outlines, ...museumOutlines },
  new: [...drawn.new, ...sports.stands],
  rows: { ...drawn.rows, ...sports.rows, ...shedRows, ...slopedRows },
}
export const nowRows = now.rows
const gone = new Set(now.gone),
  added = new Set(now.new.map((b) => b.id))
export const isGone = (id: string) => gone.has(id)
/** Whether a building came after the register, and stands behind its last row. */
export const isAdded = (id: string) => added.has(id)
export const isNow = (id: string) => gone.has(id) || Object.hasOwn(nowRows, id)

/** Height above the street of the highest roof in a row. */
export const nowHeight = ({ y, t = [], r = [], u = [], s = [] }: NowRow) => Math.max(...[...t, ...u].map((a) => a[0]), ...r.map((w) => w[6]), ...s.map((q) => q.Y)) - y
const plans = new Map<string, Building>()
const before = new Map<string, Building>()
/** A changed building as the register has it. */
export const registered = (id: string) => before.get(id)
// Roofs of December 2026 that lie elsewhere than before though the outline
// kept its place: with a court, a slope or an open deck.
const remade = new Set([...Object.keys(courts), '274061', '253195', '568540', '592266']),
  kept = new Map<string, Building>()
/** A building that keeps its rows, on an outline measured again. */
function moved(b: Building) {
  let own = plans.get(b.id)
  if (!own) plans.set(b.id, (own = { ...b, p: museumOutlines[b.id] }))
  return own
}
/** One building as it stands today. */
export function current(b: Building): Building {
  // Beyond the edge of play only a height that was far off is put right.
  const h = now.far[b.id]
  if (h) return b.h === h ? b : { ...b, h }
  if (remade.has(b.id)) kept.set(b.id, b)
  if (Object.hasOwn(museumOutlines, b.id)) return moved(b)
  if (!isNow(b.id) || isAdded(b.id)) return b
  let own = plans.get(b.id)
  if (!own) before.set(b.id, b)
  if (!own) plans.set(b.id, (own = { ...b, p: now.outlines[b.id] ?? b.p, h: gone.has(b.id) ? 0 : Math.round(nowHeight(nowRows[b.id]) * 100) / 100 }))
  return own
}
/** The buildings of the whole city today: new ones follow the register, before Zilker Park's. */
export function standing(world: World) {
  const { buildings, terrain, zilker } = world
  if (terrain.step !== 10 || !buildings.some((b) => b.id === '505265') || buildings.some((b) => isAdded(b.id))) return buildings
  const end = buildings.length - (zilker?.buildings.length ?? 0)
  return [...buildings.slice(0, end), ...now.new, ...buildings.slice(end)]
}
type Ring = { p: Point[]; x: number; z: number; X: number; Z: number; built: boolean }
let rings: Ring[] | undefined
/** Every outline that has changed, old and new, with its bounds: what a game saved before may stand on or in. */
export const changedRings = () =>
  (rings ??= [
    ...[...before.values(), ...kept.values()].map((b) => [b.p, false] as const).filter(([p]) => p.length > 2),
    ...[...Object.values(now.outlines), ...now.new.map((b) => b.p)].map((p) => [p, true] as const),
  ].map(([p, built]) => {
    const xs = p.map((a) => a[0]),
      zs = p.map((a) => a[1])
    return { p, x: Math.min(...xs), z: Math.min(...zs), X: Math.max(...xs), Z: Math.max(...zs), built }
  }))
