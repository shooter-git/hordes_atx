import type { Point } from './world'
import { inside } from './siteFrame'
import { pairs } from './sportsPlan'
import data from './data/stadiumGrounds.json'

// The plazas, walks, islands and beds round Memorial Stadium as the City's
// aerial of early 2025 shows them: pipeline/stadium_grounds.py and
// docs/stadium.md. Nothing here may import the renderer.
type Named = [string, ...number[]]
const drawn = data as unknown as { areas: Named[]; strips: Named[]; beds: number[][]; islands: number[][]; gems: number[]; globes: number[] }

export type Paving = 'tar' | 'slab' | 'stone' | 'paver' | 'drive'
export const areas = drawn.areas.map(([kind, ...q]) => ({ kind: kind as Paving, p: pairs(q) }))
export const strips = drawn.strips.map(([kind, wide, ...q]) => ({ kind, wide: wide, p: pairs(q) }))
export const plantBeds = drawn.beds.map(([kerb, thick, tall, ...q]) => ({ kerb, thick, tall, p: pairs(q) }))
export const islands = drawn.islands.map(pairs)
export const gems = pairs(drawn.gems)
export const globes = pairs(drawn.globes)

const boxed = areas.map(({ p }) => ({ p, x: Math.min(...p.map((a) => a[0])), z: Math.min(...p.map((a) => a[1])), X: Math.max(...p.map((a) => a[0])), Z: Math.max(...p.map((a) => a[1])) }))
/** Whether the plazas and walks round the stadium cover a place, so that nothing older is laid there. */
export const onGrounds = (x: number, z: number) => x > 560 && x < 900 && z > -1180 && z < -815 && boxed.some((a) => x > a.x && x < a.X && z > a.z && z < a.Z && inside(x, z, a.p))

/** The flags of the memorial plaza in the north-west; the third pole stands bare. */
export const masts: { p: Point; flag?: 'country' | 'state' }[] = [{ p: [625, -1146.8], flag: 'country' }, { p: [618.6, -1141.2], flag: 'state' }, { p: [635, -1146] }]
/** Bronzes on their plinths: the soldier's and Whittier's places are mapped, the two runners' corner is only named. */
export const bronzes: { p: Point; turn: number; pose: 'soldier' | 'runner' | 'standing'; name: string }[] = [
  { p: [621.5, -1143.8], turn: 2.4, pose: 'soldier', name: 'THE DOUGHBOY' },
  { p: [730.2, -1145.4], turn: 3.1, pose: 'standing', name: 'JULIUS WHITTIER' },
  { p: [609.4, -917.6], turn: 4.2, pose: 'runner', name: 'EARL CAMPBELL' },
  { p: [619.6, -907.2], turn: 4.2, pose: 'runner', name: 'RICKY WILLIAMS' },
]
/** The two ticket booths by the south-east gate: middle, half length, half width, heading. */
export const booths: [number, number, number, number, number][] = [
  [792.4, -875.1, 2.4, 2.1, -0.62],
  [796.3, -878.7, 2.4, 2.1, -0.62],
]
/** Lamp posts, flagpoles and plinths, for the simulation's list of posts. */
export const groundsPosts = () => [
  ...globes.map(([x, z]) => ({ x, z, r: 0.12 })),
  ...masts.map(({ p: [x, z] }) => ({ x, z, r: 0.14 })),
  ...bronzes.map(({ p: [x, z] }) => ({ x, z, r: 0.85 })),
]
