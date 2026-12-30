import type { Point } from './world'

// The monuments of the Capitol grounds: the State Preservation Board's list of
// twenty-two, their field guns and fountains, and the two bronzes at the State
// Library. Places are from the laser flight of 2017, OpenStreetMap and the
// City's aerial of 2025, facings from the buildings behind them in dated
// photographs (docs/monuments.md). Nothing here may import the renderer.

/** Compass headings of the square's own grid. */
export const grid = { north: 18.3, east: 108.3, south: 198.3, west: 288.3 }
export type Site = { x: number; z: number; face: number; floor?: number }
export const sites = {
  firemen: { x: -99.17, z: 168.94, face: grid.east },
  confederate: { x: -75.31, z: 176.91, face: grid.west },
  alamo: { x: -47.31, z: 96.83, face: grid.west },
  rangers: { x: -77.37, z: 87.19, face: grid.east },
  cowboy: { x: -139.2, z: 65.5, face: grid.south },
  hiker: { x: -150.8, z: 2.8, face: grid.east },
  guard: { x: -150.6, z: -34.7, face: grid.east },
  tablet: { x: -77.8, z: -66, face: grid.west },
  children: { x: -46.2, z: -86.8, face: grid.south },
  pioneer: { x: -52.7, z: -97.9, face: grid.north },
  pillar: { x: -67.4, z: -133.6, face: grid.east },
  liberty: { x: -61.4, z: -145.4, face: grid.east },
  pearl: { x: -54.8, z: -137.2, face: grid.west },
  greatWar: { x: -45.8, z: -164.8, face: grid.west },
  korea: { x: -65.5, z: -192.7, face: grid.south },
  disabled: { x: 86, z: -45, face: grid.north },
  officers: { x: 92, z: -60.9, face: grid.west },
  hood: { x: 62.4, z: 70.1, face: grid.west },
  tejano: { x: -27.2, z: 193.4, face: 330 },
  vietnam: { x: 89.5, z: -87.9, face: grid.south },
  history: { x: -141.3, z: 154.8, face: 199 },
  freedom: { x: 154.2, z: 137.9, face: grid.south },
  // In the bays beside the State Library's three doors, on their floor.
  jones: { x: 135.45, z: 89.44, face: 287.4, floor: 36.5 },
  houston: { x: 139.47, z: 76.03, face: 287.4, floor: 36.5 },
} satisfies Record<string, Site>
export type SiteId = keyof typeof sites

/** The height a monument stands at. */
export const level = ({ x, z, floor }: Site, ground: (x: number, z: number) => number) => floor ?? ground(x, z)

/** A place beside a monument: metres to its own right, and out from its front. */
export function spot({ x, z, face }: Site, u: number, d: number): Point {
  const a = (face * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a)
  return [x + c * u + s * d, z + s * u - c * d]
}
/** Half sizes of a rectangle as corners. */
export const block = (w: number, d: number, u = 0, v = 0): Point[] => [
  [u + w, v + d],
  [u - w, v + d],
  [u - w, v - d],
  [u + w, v - d],
]
export const circle = (r: number, n: number, k = 1, turn = 0): Point[] =>
  Array.from({ length: n }, (_, i) => [r * Math.sin((i * 2 * Math.PI) / n + turn), r * k * Math.cos((i * 2 * Math.PI) / n + turn)])

/** Field guns: place, heading of the muzzle, and whether the barrel is bronze. */
export const guns = [
  { x: -69.3, z: 66.5, face: grid.south, bronze: true },
  { x: -40.7, z: 74.7, face: grid.south, bronze: true },
  { x: -83.7, z: 101.5, face: grid.south, bronze: false },
]
export const basins: Point[] = [
  [-89.5, 119.3],
  [-56.7, 129.6],
]
/** The Tejano Monument's boulder, traced from the aerial, in world places. */
export const boulder: Point[] = [
  [-31.75, 195.2], [-31.3, 194.2], [-28.9, 192.4], [-27.7, 190.5], [-25.8, 189.7], [-24.2, 190],
  [-22.7, 190.7], [-22.4, 191.7], [-23.6, 193], [-25.2, 195.5], [-27, 196.7], [-29.9, 197.2], [-31.3, 196.4],
]
/** The middle line of the bronze wall of African American history, to the monument's right and front. */
export const wallLine: Point[] = [
  [5.1, -0.75], [4.0, -0.1], [2.8, 0.3], [1.5, 0.52], [0, 0.6], [-1.5, 0.52], [-2.8, 0.3], [-4.0, -0.1], [-5.1, -0.75],
].map(([u, d]) => [u, -d])
/** Its height above the plaza at each of those points. */
export const wallTop = [1.5, 1.75, 2, 2.35, 2.7, 2.35, 2, 1.75, 1.5]
/** The two walls of the Peace Officers' Memorial: radius, and the angles from its back where they begin and end. */
export const officersWall = { r: 7.75, thick: 0.34, from: 8, to: 78, h: 2.4 }

// ---- Bronze ----
export const figureNames = [
  'texan', 'hiker', 'brigade', 'statesman', 'infantry', 'cavalry', 'sailor', 'fireman', 'ranger', 'cowboy', 'liberty',
  'settler', 'mother', 'boy', 'girl', 'runner', 'pioneer', 'vaquero', 'longhorn', 'goat', 'scout', 'soldier', 'kneeling', 'resting', 'torch', 'guide', 'eagle',
] as const
export type FigureName = (typeof figureNames)[number]
/** Figure, metres to the right, up from the ground at the site, and out; a turn to its right in degrees; size. */
export type Stance = [FigureName, number, number, number, number, number]
export const stances: Partial<Record<SiteId, Stance[]>> = {
  firemen: [['fireman', 0, 7.24, 0, 0, 1.13]],
  confederate: [
    ['statesman', 0, 7.16, 0, 0, 1.22],
    ['infantry', -1.95, 4.56, 1.2, 0, 1.1],
    ['cavalry', 1.95, 4.56, 1.2, 0, 1.1],
    ['infantry', 1.95, 4.56, -1.2, 180, 1.1],
    ['sailor', -1.95, 4.56, -1.2, 180, 1.1],
  ],
  alamo: [['texan', 0, 8.31, 0, 0, 1.08]],
  rangers: [['ranger', 0, 4.79, 0, 0, 1.24]],
  cowboy: [['cowboy', 0, 1.2, 0, 0, 1.02]],
  hiker: [['hiker', 0, 2.26, 0, 0, 1.12]],
  children: [
    ['boy', 0.1, 0.16, 1.55, 0, 1],
    ['girl', 1.35, 0.16, 1.05, -40, 1],
    ['runner', -1, 0.16, 0.95, 35, 1],
    ['girl', 0.9, 0.16, -0.5, 200, 0.94],
    ['boy', -0.35, 0.16, -0.35, 130, 0.92],
    ['runner', -1.2, 0.16, -0.9, 60, 0.9],
  ],
  pioneer: [['pioneer', 0, 1.02, 0, 0, 1.04]],
  liberty: [['liberty', 0, 2.62, 0, 0, 1]],
  korea: [['eagle', 0, 1.72, 0, 0, 1.15]],
  hood: [['brigade', 0, 10.74, 0, 0, 1.13]],
  // Placed by their shadows in the aerial; which figure stands where is not certain.
  tejano: [
    ['scout', 3.95, 0.98, 0.05, 0, 1.05],
    ['vaquero', 0.95, 1.12, 0, -65, 1],
    ['longhorn', 1.1, 1.08, -1.75, -80, 0.96],
    ['longhorn', -2.2, 1.08, -1.6, -70, 0.9],
    ['settler', -3.95, 0.98, 0.75, 10, 1.04],
    ['mother', -4.35, 0.96, -0.2, -5, 1.02],
    ['boy', 1.5, 0.98, 2.05, 10, 0.95],
    ['girl', -2.6, 1, 1.05, -15, 0.95],
    ['goat', -1.8, 1, 1.1, 40, 1],
  ],
  vietnam: [
    ['soldier', 0, 1.62, 0, 0, 1.1],
    ['kneeling', 0.95, 1.34, 0.75, 35, 1.1],
    ['resting', -0.85, 1.34, 0.95, -20, 1.1],
    ['kneeling', -0.95, 1.34, -0.7, 215, 1.1],
    ['resting', 0.85, 1.34, -0.95, 160, 1.1],
  ],
  history: [
    ['torch', 0.4, 2.98, 0.35, 6, 1.12],
    ['guide', -0.42, 2.98, 0.4, -8, 1.08],
    ['settler', 4.2, 0.42, 0.5, 40, 0.76],
    ['mother', 3.55, 0.42, 0.27, 25, 0.74],
    ['settler', 2.75, 0.42, 0, -30, 0.8],
    ['guide', 1.95, 0.42, -0.14, 20, 0.8],
    ['soldier', -1.95, 0.42, -0.14, -20, 0.8],
    ['guide', -2.75, 0.42, 0, 15, 0.8],
    ['mother', -3.55, 0.42, 0.27, -25, 0.74],
    ['torch', -4.2, 0.42, 0.5, -40, 0.76],
  ],
  freedom: [
    ['liberty', 0, 1.12, -0.55, 0, 1.12],
    ['guide', 0.95, 0.96, 0.45, 25, 1.08],
    ['mother', -0.85, 0.96, 0.5, -25, 1.05],
    ['boy', -0.1, 0.96, 0.95, 0, 1],
  ],
  jones: [['statesman', 0, 1.02, 0, 0, 1.16]],
  houston: [['statesman', 0, 1.02, 0, 0, 1.2]],
}

// ---- What stops you ----
type Solid = { id: string; p: Point[]; h: number; underside?: number }
const solid = (id: SiteId, h: number, p: Point[]): Solid => ({ id: 'monument-' + id, h, p: p.map(([u, d]) => spot(sites[id], u, d)) })
const alamoPiers = [-1, 1].flatMap((u) => [-1, 1].map((d) => solid('alamo', 3.7, block(0.55, 0.55, u * 1.5, d * 1.5))))
function arc(from: number, to: number, r: number, R: number, n: number): Point[] {
  const at = (k: number, q: number): Point => {
    const a = ((from + ((to - from) * k) / n) * Math.PI) / 180
    return [q * Math.sin(a), -q * Math.cos(a)]
  }
  return [...Array.from({ length: n + 1 }, (_, k) => at(k, R)), ...Array.from({ length: n + 1 }, (_, k) => at(n - k, r))]
}
const line = (pts: Point[], w: number): Point[] => [...pts.map(([u, d]): Point => [u, d + w]), ...[...pts].reverse().map(([u, d]): Point => [u, d - w])]
/** The Alamo monument's vault, open to walk under. Its two heights are above the lake, as the ground there is 34.45. */
const vault: Solid = { id: 'monument-vault', h: 42.75, underside: 38.12, p: block(2.1, 2.1).map(([u, d]) => spot(sites.alamo, u, d)) }
/** Height counts from the ground where someone stands. */
export const monumentSolids: Solid[] = [
  solid('firemen', 1.35, block(1.35, 1.35)),
  solid('firemen', 9.4, block(0.95, 0.95)),
  solid('confederate', 1.5, block(3.05, 2.3)),
  solid('confederate', 4.5, block(2.7, 1.95)),
  solid('confederate', 9.4, block(0.8, 0.8)),
  ...alamoPiers,
  vault,
  solid('rangers', 4.75, block(1.6, 2.35)),
  solid('cowboy', 1.2, block(0.68, 1.5)),
  solid('hiker', 4.3, block(0.68, 0.68)),
  solid('guard', 0.8, block(2.15, 0.24)),
  solid('guard', 2.4, block(0.6, 0.24)),
  solid('tablet', 2, block(0.56, 0.24)),
  ...stances.children!.map(([, u, , d]) => solid('children', 1.25, block(0.24, 0.24, u, d))),
  solid('pioneer', 2.7, block(0.6, 0.55)),
  solid('pillar', 5.2, block(0.52, 0.3, 0, -0.55)),
  solid('pillar', 1.2, block(0.52, 0.4, 0, 0.55)),
  solid('liberty', 2.6, block(0.98, 0.98)),
  solid('pearl', 1.5, block(1.05, 0.3)),
  solid('greatWar', 2.7, block(0.52, 0.3)),
  solid('greatWar', 0.48, block(1.45, 0.28, 2.05)),
  solid('greatWar', 0.48, block(1.45, 0.28, -2.05)),
  solid('korea', 1.7, circle(0.95, 10)),
  solid('disabled', 1.15, block(1.32, 0.26)),
  solid('disabled', 2.1, block(0.44, 0.28)),
  solid('officers', 0.46, circle(4.7, 24)),
  solid('officers', 7.4, block(0.5, 0.3, 0, -1.9)),
  solid('officers', 2.4, arc(officersWall.from, officersWall.to, officersWall.r - 0.1, officersWall.r + officersWall.thick, 8)),
  solid('officers', 2.4, arc(-officersWall.to, -officersWall.from, officersWall.r - 0.1, officersWall.r + officersWall.thick, 8)),
  solid('hood', 0.66, block(2.1, 2.1)),
  solid('hood', 1.5, block(1.5, 1.5)),
  solid('hood', 10.7, block(1.2, 1.2)),
  { id: 'monument-tejano', h: 1.1, p: boulder },
  solid('vietnam', 1.3, circle(1.95, 8, 1.28, Math.PI / 8)),
  solid('vietnam', 3.4, circle(1, 8)),
  solid('history', 1.8, line(wallLine, 0.32)),
  solid('history', 2.98, circle(0.95, 12).map(([u, d]) => [u, d + 0.35])),
  solid('freedom', 0.9, block(2.35, 1.9)),
  solid('freedom', 2.9, block(1.2, 0.8)),
  ...guns.map((g) => ({ id: 'monument-gun', h: 1.4, p: block(0.95, 0.75).map(([u, d]) => spot(g, u, d)) })),
  ...basins.map(([x, z]) => ({ id: 'monument-basin', h: 0.5, p: circle(2.5, 20, 1.38).map(([u, d]) => spot({ x, z, face: grid.north }, u, d)) })),
]
/** Whether a place lies on or beside one of the solids, for games saved before they were there. */
export const byMonument = (x: number, z: number) => x > -165 && x < 170 && z > -205 && z < 210 && monumentSolids.some(({ p }) => Math.abs(x - p[0][0]) < 12 && Math.abs(z - p[0][1]) < 12)
const rings = new Set([202683792, 202683794, 93097995, 202683789, 1131088137, 93096288, 93097953, 93097930])
/** The closed walks of the first map round monuments and fountains, which are laid anew as their own brick or stone. */
export const laidAnew = ({ id, p }: { id: number; p: number[][] }) => rings.has(id) && p[0][0] === p.at(-1)![0] && p[0][1] === p.at(-1)![1]
/** The short walks that join those rings to others, of the same red brick. */
export const brickWalks = new Set([93097925, 93097979, 93097977, 93097944, 93098002, 93097918, 93097935, 93097923, 93097942, 93097953, 93097930, 93097960])

/** Half the width and length of the brick round a monument, and the heading of its length. */
const brickRings: { x: number; z: number; face: number; u: number; d: number }[] = [
  { ...sites.firemen, u: 4.35, d: 4.35 },
  { ...sites.confederate, u: 5.7, d: 4.9 },
  { ...sites.alamo, u: 5, d: 5 },
  { ...sites.rangers, u: 5, d: 5 },
  ...basins.map(([x, z]) => ({ x, z, face: grid.north, u: 3.5, d: 4.5 })),
]
/** A brick walk with its ends drawn out to the rings they lead to. */
export function toRings(p: Point[]): Point[] {
  const end = ([x, z]: Point): Point[] => {
    for (const ring of brickRings) {
      const far = Math.hypot(x - ring.x, z - ring.z)
      if (far > 7.5) continue
      const a = Math.atan2(x - ring.x, ring.z - z) - (ring.face * Math.PI) / 180,
        edge = 1 / Math.hypot(Math.sin(a) / ring.u, Math.cos(a) / ring.d) - 0.3
      return far > edge ? [[ring.x + ((x - ring.x) * edge) / far, ring.z + ((z - ring.z) * edge) / far]] : []
    }
    return []
  }
  return [...end(p[0]), ...p, ...end(p.at(-1)!)]
}
