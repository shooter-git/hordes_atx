import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { inset, outline, round } from './rings'
import { steps, type Slope } from './skirts'

// Blanton Museum of Art as rebuilt in 2023, measured from photographs of 2023
// and 2025, the City's aerial and survey of 2025 and the laser flight
// (docs/uptown.md). Heights are metres above the lake datum, and lengths on
// the walls run from their corner at the boulevard and the patio. Nothing here
// may import the renderer.
export const blanton = {
  smith: '592266',
  michener: '568540',
  eave: 44.4,
  /** The top of the stone, where the steel under the roof begins. */
  stone: 43.5,
  /** The flat ceiling behind the arches. */
  head: 35,
  spring: 33.47,
  /** Half the width of an arch, the thickness of the wall it stands in, and the depth of the walk behind. */
  arch: 1.36,
  thick: 1.1,
  walk: 4.3,
}
/** The City's outlines of 2025, which the laser agrees with. Those of the register stand 3 m off. */
export const museumOutlines: Record<string, Point[]> = {
  '592266': [[197.76, -741.69], [155.71, -745.56], [150.41, -688.26], [180.72, -679.94]],
  '568540': [[213.64, -739.93], [207.93, -672.6], [267.34, -656.16], [289.18, -733.5]],
}
export type Side = 'patio' | 'street' | 'back' | 'north'
const sides: Record<string, Side[]> = {
  '592266': ['north', 'back', 'street', 'patio'],
  '568540': ['patio', 'street', 'back', 'north'],
}
export const isLarge = (b: Building) => b.id === blanton.michener
export const sideOf = (b: Building, i: number) => sides[b.id][i]
const overhang = (b: Building, side: Side) => (side === 'north' ? (isLarge(b) ? 6.25 : 7) : 3.7)
export const museumWall = (b: Building) => inset(outline(b), sides[b.id].map((side) => overhang(b, side)))
export const museumCore = (b: Building) => inset(outline(b), sides[b.id].map((side) => overhang(b, side) + (side === 'patio' ? blanton.walk : 0)))
/** From a length on a wall to one along its face, which may start at the other end. */
export const along = (b: Building, side: Side, length: number, d: number) => (isLarge(b) === (side === 'street') ? d : length - d)

/** The middles of the open arches. The first of each wall stands at the corner. */
const arches: Record<string, number[]> = {
  '592266': [3.1, 7.3, 11, 14.7, 18.4, 27.7, 31.4, 35.1, 38.8, 42.5, 46.2, 49.9],
  '568540': [2.7, 6.95, 10.7, 14.4, 18.15, 25.85, 29.55, 33.3, 37, 40.7, 44.45, 48.15, 51.9, 55.6],
}
export const openArches = (b: Building, side: Side) => (side === 'patio' ? arches[b.id] : side === 'street' ? [2.75] : [])
/** The two yellow boxes, 10 ft wide: a window that hangs on the larger building, and an arch that stands on the ground at the smaller. */
export const box = {
  '592266': { at: 23.2, half: 1.525, out: 1.7, foot: undefined, top: 42.1 },
  '568540': { at: 22.15, half: 1.525, out: 1.5, foot: 33.8, top: 42.05 },
} as Record<string, { at: number; half: number; out: number; foot?: number; top: number }>
/** The flat doorway below the hanging window. */
export const doorway = { half: 1.45, top: 33.22 }

/** What stands between the openings of an arcade: round columns where two arches come close, piers elsewhere. */
export function museumPiers(b: Building, side: Side, length: number) {
  const gaps = openArches(b, side).map((t): [number, number] => [t - blanton.arch, t + blanton.arch])
  if (side === 'patio') {
    const half = isLarge(b) ? doorway.half : box[b.id].half
    gaps.push([box[b.id].at - half, box[b.id].at + half])
  }
  gaps.sort((p, q) => p[0] - q[0])
  // On the boulevard only the corner is open. The wall goes on behind the walk.
  const end = side === 'street' ? blanton.walk + 0.2 : length
  return [...gaps, [end, end]].map(([from], i) => {
    const t = i ? gaps[i - 1][1] : 0
    return { t, T: from, round: side === 'patio' && from - t < 1.15 }
  }).filter(({ t, T }) => T - t > 0.05)
}
type Frame = (t: number, d: number) => Point
/** A wall's own axes: along it, and out from it. */
export const frame = ([x, z]: Point, [X, Z]: Point): Frame => {
  const l = Math.hypot(X - x, Z - z),
    [u, v] = [(X - x) / l, (Z - z) / l]
  return (t, d) => [x + u * t - v * d, z + v * t + u * d]
}
const block = (at: Frame, t: number, T: number, d: number, D: number): Point[] => [at(t, d), at(T, d), at(T, D), at(t, D)]
/** Every column and pier with its outline. */
export function museumPosts(b: Building) {
  const p = museumWall(b)
  return p.flatMap((a, i) => {
    const side = sideOf(b, i)
    if (side !== 'patio' && side !== 'street') return []
    const c = p[(i + 1) % p.length],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      at = frame(a, c)
    return museumPiers(b, side, L).map(({ t, T, round: column }) => {
      const [u, U] = [along(b, side, L, t), along(b, side, L, T)].sort((m, n) => m - n)
      const middle = at((u + U) / 2, -blanton.thick / 2)
      return { column, middle, p: column ? round(...middle, 0.52, 8) : block(at, u, U, -blanton.thick, 0) }
    })
  })
}

/** The roofs as the lidar and the aerial of 2025 have them: tile on the slopes, a band of dark metal
 * above it, and in the larger building an open well for its machines. */
export function museumRoof(b: Building) {
  const ring = outline(b),
    large = isLarge(b),
    tile = inset(ring, 12.3),
    well = inset(ring, 19)
  const slope: Slope = { o: ring, i: tile, y: blanton.eave, Y: 50.3 },
    band: Slope | undefined = large ? { o: tile, i: well, y: 51.9, Y: 52.4 } : undefined
  // The smaller hall's raised metal roof lies off the middle of the tile, as the laser measured it.
  const metal: Point[] = [[184.9, -725.5], [168.8, -727.8], [167, -703.5], [178.7, -701]]
  return { slope, band, flat: large ? well : metal, top: large ? 46.6 : 52.3 }
}

/** The canopies, all of one shape: ten on the patio and two at the drop-off on Brazos Street, from the aerial of 2025. */
export const petals: Point[] = [
  [184.4, -677.1], [193.6, -674.6], [202.9, -671.9], [191.1, -683.8], [200.4, -681.2],
  [188.6, -692.9], [197.9, -690.6], [207.3, -687.9], [195.5, -699.7], [204.7, -697.2],
  [275.7, -662.5], [285.3, -663.4],
]
/** Radius and height of a canopy, from the stem to the rim, and how far the rim leaves its middle height, up along the avenue and down across it. */
export const petal = {
  radius: 4.57,
  sway: 0.72,
  turn: 0.31,
  collar: 36.96,
  profile: [
    [0.235, 35.2], [0.25, 35.8], [0.27, 36.2], [0.36, 36.8], [0.42, 36.96], [0.56, 37.4], [0.83, 37.98], [1.21, 38.6],
    [1.73, 39.26], [2.3, 39.88], [2.85, 40.36], [3.4, 40.76], [3.95, 41.1], [4.3, 41.32], [4.57, 41.5],
  ] as Point[],
}

/** The low walls along the boulevard, ribbed like a comb: their line, and their top at each point. */
export const combs: [number, number, number][][] = [
  [[191.5, -689.1, 31.15], [190.1, -687.6, 31.15], [189.6, -685.4, 31.15], [189.6, -679.6, 31.15], [191.4, -673.8, 31.15], [192.7, -671.7, 31.15], [194.2, -670.4, 31.15], [197.6, -668.5, 31.15], [201.5, -666.8, 31.1], [206.5, -665.2, 31.05], [211.5, -663.7, 30.9], [216.5, -662.1, 30.75], [221, -662.4, 30.7], [223.4, -664, 30.7]],
  [[158.6, -681.7, 31.7], [164, -679.3, 31.65], [170.4, -676.4, 31.6], [173.4, -675.6, 31.6], [178.6, -676.9, 31.55], [180, -678.6, 31.5]],
]
export const combThick = 0.3
/** The outline of one stretch of a wall. */
const stretch = ([x, z]: number[], [X, Z]: number[]) => block(frame([x, z], [X, Z]), -0.05, Math.hypot(X - x, Z - z) + 0.05, -combThick / 2, combThick / 2)

/** The wooden stage in the arcade of the larger building, from the edge of its walk to beyond the columns. */
export const stage = { t: 31.45, T: 46.3, out: 3, top: 31.16 }
export function stageRing(): Point[] {
  const p = inset(museumOutlines[blanton.michener], [3.7, 3.7, 3.7, 6.25]),
    L = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]),
    at = frame(p[0], p[1])
  return [at(L - stage.t, -blanton.walk), at(L - stage.T, -blanton.walk), at(L - stage.T, stage.out), at(L - stage.t - 1.8, stage.out), at(L - stage.t - 0.5, stage.out - 0.6), at(L - stage.t, stage.out - 1.9)]
}

/** The floor behind the arches, out to the edge of the slab they stand on or of the roof. */
function floors(id: string): Point[][] {
  const b = { id, p: museumOutlines[id] } as Building,
    wall = museumWall(b),
    i = sides[id].indexOf('patio'),
    [p, q] = [wall[i], wall[(i + 1) % 4]],
    L = Math.hypot(q[0] - p[0], q[1] - p[1]),
    at = frame(p, q),
    strip = (t: number, T: number, d: number) => block(at, along(b, 'patio', L, t), along(b, 'patio', L, T), -blanton.walk, d)
  return isLarge(b) ? [strip(0.2, L, 3.72)] : [strip(0, 27.2, 3.72), strip(27.2, L, 0.45)]
}

// The ground of the patio, as the City's survey and the aerial of 2025 have it. The survey's own
// paving and lawns lie under all of it (src/data/groundCover.json).
/** Paved with slabs of stone. */
export const slabs: Point[][] = [
  ...floors('592266'),
  ...floors('568540'),
  [
    [205.8, -712.5], [208.7, -714.7], [209.4, -715.6], [213.2, -727], [210, -696.8], [205.3, -698.8], [204.4, -698.6], [203.7, -698.3], [195.7, -692.2],
    [208.1, -674.9], [207.9, -672.6], [205, -676.1], [194.5, -691.3], [191.6, -689.2], [190.1, -687.6], [189.6, -686.3], [189.6, -679.6], [191.4, -673.8],
    [192.7, -671.7], [194.2, -670.3], [179.3, -677.5], [179.8, -678], [181.1, -681.3], [183.3, -685.4], [183.6, -690.3], [184.4, -689.1],
    [185.3, -688.6], [186.8, -693], [186.7, -694.7], [185.6, -697.7], [187, -702.7], [189.4, -703.4], [191.2, -704.6], [191.1, -706], [190.6, -707.7],
    [189.1, -710.1], [190, -713.7], [195.9, -707.9], [196.8, -707.4], [198.8, -707.4], [199.6, -707.7],
  ],
  [[207.9, -672.6], [210.3, -672], [213.7, -667.1], [214.6, -666.5], [215.3, -666.2], [216.9, -666.2], [223, -668.4], [225.7, -667.7], [217.5, -664.5], [216.2, -664.2], [214.8, -664.4], [213.6, -664.9], [212.5, -665.7], [207.7, -672.4]],
]
/** The walk along the boulevard, in plain concrete, and the strip before the chapel. */
export const walks: Point[][] = [
  [[194.2, -670.3], [197.6, -668.4], [201.5, -666.7], [216.5, -662], [216.7, -657.5], [169.5, -672.9], [170.4, -676.2], [172.5, -675.5], [173.4, -675.4], [178.6, -676.8], [179.3, -677.5]],
  [[197.3, -742], [213.4, -740.9], [213.5, -738.2], [197.2, -739.6]],
]
/** Grey stone before the chapel. */
export const court: Point[] = [[202.7, -741.7], [204.7, -763.9], [213.7, -763.1], [211.7, -741]]
/** Pea gravel: the wide path from the chapel, with the narrow one across the lawn. */
export const gravel: Point[] = [[213.5, -738.2], [212.9, -731.6], [211.3, -733], [191.5, -712.2], [190.2, -713.5], [201.3, -725.3], [201.9, -731.9], [201.5, -734.6], [200.4, -737.3], [195.9, -734.8], [197.2, -739.6]]
/** Planted beds under dark mulch, and how thickly they are planted. */
export const mulch: { p: Point[]; many: number }[] = [
  { p: [[194.5, -691.3], [191.6, -689.2], [190.1, -687.6], [189.6, -686.3], [189.6, -679.6], [191.4, -673.8], [192.7, -671.7], [194.3, -670.4], [197.6, -668.5], [201.5, -666.8], [211.5, -663.7], [212.5, -665.7], [207.7, -672.4], [205, -676.1]], many: 95 },
  { p: [[195.9, -692.3], [208.2, -674.9], [209.9, -696.6], [205.3, -698.7], [204.4, -698.5], [203.7, -698.2]], many: 60 },
  { p: [[212.7, -665.6], [211.6, -663.8], [216.5, -662.2], [221, -662.5], [223.3, -664], [226, -667.5], [217.5, -664.5], [216.2, -664.2], [214.8, -664.4], [213.6, -664.9]], many: 22 },
  { p: [[210.5, -672], [213.7, -667.1], [215.3, -666.2], [216.9, -666.2], [223, -668.4], [226, -667.6], [251, -660.8], [250, -664.5], [212.1, -675]], many: 80 },
  { p: [[158.6, -681.8], [170.4, -676.5], [173.4, -675.7], [178.5, -677], [179.8, -678.7], [177.4, -680.9], [175.9, -679.4], [174.6, -679], [162.5, -682.5], [161.2, -683.7], [161, -685.4], [155.2, -686.9], [155.2, -684.5]], many: 60 },
  { p: [[161, -685.4], [177.4, -680.9], [178.1, -684.3], [155.2, -690.6], [155.2, -686.9]], many: 26 },
  { p: [[185.4, -688.7], [186.7, -693], [186.6, -694.7], [185.5, -697.7], [186.9, -702.7], [189.3, -703.5], [191, -704.7], [190.5, -707.7], [189, -710], [183.6, -690.2], [184.4, -689.2]], many: 24 },
]
/** Pale stone kerbs round the lawns and the bed that stands alone. */
export const kerbs: Point[][] = [
  [[191.1, -712.6], [195.9, -707.9], [196.8, -707.4], [198.8, -707.4], [199.6, -707.7], [205.8, -712.5], [208.7, -714.7], [209.4, -715.6], [212.2, -724.8]],
  [[201.5, -734.6], [201.9, -731.9], [201.3, -725.3], [190.2, -713.5]],
  [[195.7, -692.2], [203.7, -698.3], [205.3, -698.8], [209.8, -696.8]],
  [[292.3, -680.1], [292.2, -679.1], [287.9, -672.3], [282.2, -672.3], [280.2, -678.2], [285.8, -685], [289, -684.6], [292.3, -680.1]],
]
const cleared: Point[] = [[176, -681], [171, -676], [170, -673], [217, -657.6], [226, -660], [226, -668], [212, -675.4], [216.6, -734], [213.6, -740], [197.8, -741.7], [192, -735.6]]
function within(x: number, z: number, p: Point[]) {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
/** The wooden platforms people sit on: the stage, and the one round the stem of a canopy. */
export const platforms: { p: Point[]; top: number }[] = [
  { p: stageRing(), top: stage.top },
  { p: [[196, -695], [196.9, -695], [200.7, -697.9], [201, -698.6], [201, -699.5], [200.6, -700.2], [193.9, -702.2], [192.3, -700.8], [192.1, -699.9], [194.1, -696], [195, -695.3]], top: 31.2 },
]
/** The ground with the platforms on it. They are stepped onto from any side: the rise is taken over the last hand's breadths. */
export function museumFloor(x: number, z: number, base: number) {
  if (x < 191 || x > 216 || z < -724 || z > -694) return base
  for (const { p, top } of platforms) {
    if (!within(x, z, p)) continue
    let edge = Infinity
    p.forEach(([a, b], i) => {
      const [A, B] = p[(i + 1) % p.length],
        l = (A - a) ** 2 + (B - b) ** 2,
        t = Math.max(0, Math.min(1, ((x - a) * (A - a) + (z - b) * (B - b)) / l))
      edge = Math.min(edge, Math.hypot(x - a - t * (A - a), z - b - t * (B - b)))
    })
    return Math.max(base, base + (top - base) * Math.min(1, Math.ceil(edge / 0.14) / 3))
  }
  return base
}
/** The drop-off on Brazos Street: a court of plain concrete with a planted island, beds and walks, as the City surveyed it in 2025. */
export const drive: Point[] = [
  [281.9, -707.6], [287.1, -725.8], [293.9, -725.3], [292.5, -716.2], [305.5, -714.9], [307.1, -715], [309.8, -715.8], [309, -700.1], [307.4, -701.1], [306.8, -701.5], [304.9, -702],
  [303.1, -702], [301.3, -700.9], [299.7, -699.2], [298.8, -697.7], [298.2, -695.9], [298, -694.1], [298.1, -692.6], [299.6, -686.5], [301.8, -678.8],
  [301.5, -676.2], [296.9, -665], [295.7, -664], [289.1, -661.5], [284.1, -660.4], [279.7, -660.1], [272.2, -660.4], [270.2, -666.1], [276.9, -690.1],
  [278, -690.6], [277.6, -692.8], [278.8, -697.2], [281.4, -698.1], [283.4, -692], [284.8, -692.4], [285.5, -692.8], [287.2, -694.4], [288.3, -696.3], [287.6, -697.7], [279.6, -699.9],
]
export const driveWalks: Point[][] = [
  [[303.1, -702], [304.2, -700.5], [304.2, -697.1], [306, -682.4], [303.6, -664.7], [303.2, -664.4], [294.6, -663.4], [294.9, -660.8], [301.2, -661.4], [302.2, -661.1], [301.4, -655], [306.2, -655], [306.9, -661.8], [308, -672.2], [306.5, -672.3], [307.8, -682.6], [306.2, -700], [307.4, -701.1], [306, -701.8], [304.2, -702.1]],
  [[294.6, -663.4], [293.8, -663.3], [288.3, -661.3], [284.1, -660.4], [279.7, -660.1], [272.9, -660.4], [268.1, -658.5], [262, -656.3], [262.7, -654.1], [273.8, -658.3], [276.6, -659.1], [294.9, -660.8]],
  [[276.6, -659.1], [276.6, -656.5], [278.2, -655], [280.8, -655], [278.3, -657.3]],
]
export const driveBeds: { p: Point[]; many: number }[] = [
  { p: [[292.3, -680.1], [292.2, -679.1], [287.9, -672.3], [282.2, -672.3], [280.2, -678.2], [285.8, -685], [289, -684.6]], many: 22 },
  { p: [[303.1, -702], [301.3, -700.9], [299.7, -699.2], [298.8, -697.7], [298.2, -695.9], [298, -694.1], [298.1, -692.6], [299.6, -686.5], [301.8, -678.8], [301.5, -676.2], [296.9, -665], [295.7, -664], [303.2, -664.4], [303.6, -664.7], [306, -682.4], [304.2, -697.1], [304.2, -700.5]], many: 85 },
  { p: [[309, -700], [307.7, -700.4], [306.2, -700], [307.8, -682.6], [306.5, -672.3], [308, -672.2]], many: 16 },
  { p: [[281.4, -698.1], [283.4, -692], [284.8, -692.4], [285.5, -692.8], [287.2, -694.4], [288.3, -696.3], [287.6, -697.7], [282.6, -699]], many: 8 },
]
/** All of the court with its walks: nothing older is laid there. */
const dropOff: Point[] = [[262, -656.4], [262.8, -653.9], [269, -656.3], [274.5, -655], [309.8, -655], [309.8, -716], [293, -717.4], [294.2, -725.9], [286.9, -726.4], [269.6, -666], [267, -660]]
/** Where no older tree may stand: the patio, and under the canopies. */
export const inPlaza = (x: number, z: number) => within(x, z, cleared) || petals.some(([a, b]) => Math.hypot(x - a, z - b) < 4.8) || within(x, z, drive)
export const inBed = within
/** Ground that has its own paving, beds and lawns, so nothing older is laid there. */
export const museumGround = (x: number, z: number) => x > 149 && x < 310 && z > -765 && z < -653 && (inPlaza(x, z) || within(x, z, court) || within(x, z, dropOff) || Object.values(museumOutlines).some((p) => within(x, z, p)))
/** Crape myrtles in the beds along the boulevard, from the photograph of December 2025: place, height and crown. */
export const myrtles: [number, number, number, number, number][] = [
  [216.4, -663.8, 3.9, 1.7, 0], [220.3, -664.3, 3.7, 1.6, 0], [227.6, -665.6, 4, 1.8, 0], [231.8, -664.4, 3.8, 1.6, 0], [161.6, -682, 3.5, 1.5, 0], [167.2, -678.9, 3.7, 1.6, 0], [173, -676.8, 3.6, 1.5, 0],
]

/** What is solid: for walking, for bullets and for the infected. */
export function museum(b: Building): Plates {
  const wall = museumWall(b),
    plates: Plates = [
      [museumCore(b), null, blanton.head],
      [wall, blanton.head - 0.2, blanton.eave],
      [outline(b), blanton.eave - 0.3, blanton.eave],
    ]
  const { slope, band, flat, top } = museumRoof(b)
  plates.push(...steps(slope, blanton.eave - 0.3), ...(band ? steps(band, blanton.eave - 0.3) : []), ...(band ? [] : [[slope.i, blanton.eave - 0.3, slope.Y] as Plates[number]]), [flat, blanton.eave - 0.3, top])
  for (const { p } of museumPosts(b)) plates.push([p, null, blanton.head])
  const i = sides[b.id].indexOf('patio'),
    [a, c] = [wall[i], wall[(i + 1) % wall.length]],
    L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    at = frame(a, c),
    { at: t, half, out, foot, top: high } = box[b.id],
    m = along(b, 'patio', L, t)
  if (foot !== undefined) {
    plates.push([block(at, m - half, m + half, 0, out), foot, high])
    for (const [x, z] of petals) plates.push([round(x, z, petal.profile[0][0], 8), null, 40.8])
    for (const line of combs) for (let k = 1; k < line.length; k++) plates.push([stretch(line[k - 1], line[k]), null, (line[k - 1][2] + line[k][2]) / 2])
  } else {
    // The standing arch holds the doors, before a lobby that crosses the walk.
    plates.push([block(at, m - half, m + half, -blanton.walk, out), null, 36.6], [block(at, m - half, m + half, 0, 1.2), 36.6, high])
  }
  return plates
}
