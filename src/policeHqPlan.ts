import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { siteFrame, solid, lerp, band, inside } from './siteFrame'

// Austin Police Headquarters, the former Municipal Court and their garage
// share City outline 651650; the department's second garage is across East
// Eighth. The frame starts at the corner of the wall that carries the name:
// u runs east along Eighth, v south towards Seventh. Roofs come from the
// 2017 flight, in metres above the lake. See docs/police-headquarters.md.
export const policeId = '651650',
  policeGarage = '490474'
export const isPoliceHq = (id: string) => id === policeId || id === policeGarage
const site = siteFrame([507.63, 773.87], 0.3159)
export const policePoint = site.point,
  inPolice = site.local,
  policeAngle = site.angle

export const terrace = 14.5,
  towerTop = 37.15,
  towerRoof = 35.97,
  annexTop = 32.9,
  annexRoof = 31.73,
  courtTop = 26.4,
  courtRoof = 25.3,
  lowRoof = 18.95,
  linkRoof = 20.3,
  dockRoof = 18.0,
  garageWest = 21.85,
  garageEast = 20.3,
  patrolRoof = 28.03,
  patrolTop = 28.75
// The three decks of the garage that can be entered. They follow its record in
// data/parkingSites.json, which the openings have to line up with.
export const deckLevels = [12.35, 15.0, 17.65],
  deckRise = 2.65
// How far the doors stand behind the wall plane, and the two storeys above.
export const doorDepth = 3.2,
  lowDepth = 1.5,
  overhang = 18.35,
  upperSoffit = 26.4

/** Every volume of the outline as plan rings, shared by both passes. */
export function policeRings(b: Building) {
  const p = b.p
  // Where the glazed front meets the lower brick wing.
  const join = lerp(p[28], p[29], 0.6566),
    west = lerp(p[17], p[18], 0.336)
  const normal = (() => {
    const [x, z] = p[28],
      [X, Z] = p[29],
      l = Math.hypot(X - x, Z - z)
    return [(z - Z) / l, (X - x) / l]
  })()
  const inset = ([x, z]: Point, d: number): Point => [x - normal[0] * d, z - normal[1] * d]
  const along = lerp(p[30], p[31], 3.116),
    stubBack = lerp(p[30], p[31], 1.42)
  const n2 = site.point(-31.52, 32.74),
    n3 = site.point(-19.91, 32.84),
    t1 = site.point(-11.5, 21.57),
    t2 = site.point(-1.98, 31.71)
  const a1 = lerp(p[36], p[10], 0.482),
    a2 = site.point(-37.36, 36.12),
    dock = lerp(a2, p[12], 0.644)
  const mid = lerp(p[37], p[0], 0.5),
    back = lerp(p[10], p[9], 0.5)
  const rest = [t1, t2, west, p[18], p[19], p[24], p[25], p[26], p[27]]
  return {
    join,
    inset,
    tower: [p[28], join, ...rest],
    // The same block with the doors and lower floors set back.
    towerFoot: [p[28], inset(p[28], doorDepth), inset(join, doorDepth), join, ...rest],
    canopy: [p[28], join, inset(join, doorDepth), inset(p[28], doorDepth)],
    stair: [p[19], p[20], p[21], p[22], p[23], p[24]],
    annex: [p[29], p[30], p[31], stubBack, along, n2, n3, t1, join],
    stub: [p[31], p[32], p[33], stubBack],
    low: [p[33], p[34], p[35], p[36], a1, a2, n2, along, stubBack],
    link: [a1, p[10], dock, a2],
    dock: [p[10], p[11], p[12], dock],
    court: [p[12], p[13], p[14], p[15], p[16], p[17], west, t2, t1, n3, n2, a2, dock],
    decksWest: [p[0], p[1], p[8], p[9], back, mid],
    decksEast: [mid, back, p[10], a1, p[36], p[37]],
    bridge: [p[1], p[2], p[7], p[8]],
    patrol: [p[2], p[3], p[4], p[5], p[6], p[7]],
  }
}
// Masonry and barriers at street level, [ring in the frame, top].
export const prow: Point[] = [
  [12.4, 1.3],
  [17.9, -2.6],
  [22.5, 1.7],
  [19.0, 6.3],
]
export const bed: Point[] = [
  [-11.4, -2.35],
  [-11.4, 0],
  [1.1, 0],
  [1.1, -2.35],
]
// Plastic water-filled barriers dragged across the foot of the steps, with a
// way through left on each side: [u, v, turn].
export const barriers: [number, number, number][] = [
  [2.6, -3.5, 0.04],
  [4.8, -3.42, -0.09],
  [9.9, -3.7, 0.12],
  [12.1, -4.0, 0.2],
  [24.0, 6.9, 1.45],
  [24.35, 13.4, 1.66],
]
export const barrierSize = [2.0, 0.5] as const
// The yard behind headquarters. The drive from Seventh passes a rolling gate.
export const fence: Point[][] = [
  [
    [21.6, 12.6],
    [23.5, 12.6],
    [24.4, 56.9],
    [11.4, 56.9],
  ],
  [
    [3.6, 56.9],
    [-4.0, 57.0],
  ],
  // The garage's own gate, west of the old court.
  [
    [-46.0, 75.5],
    [-51.4, 75.5],
  ],
  [
    [-58.6, 75.5],
    [-72.6, 75.5],
  ],
]
export const gate = { u: 3.8, U: 11.2, v: 56.9, open: 4.1 }
export const yardTrees: [number, number, number, number][] = [
  [9.6, 46.8, 7.6, 2.6],
  [15.2, 45.2, 8, 2.8],
  [20, 47.4, 7.4, 2.5],
  [15.9, 51.4, 7.2, 2.6],
  [-28.5, -1.2, 5.2, 1.6],
  [-33, 5.6, 5.6, 1.7],
]
export const flagpoles: [number, number, 'nation' | 'state'][] = [
  [14.4, 1.0, 'nation'],
  [18.4, 4.3, 'state'],
]
export const fenceStations = () =>
  fence.flatMap((line) =>
    line.slice(1).flatMap(([U, V], i) => {
      const [u, v] = line[i],
        n = Math.ceil(Math.hypot(U - u, V - v) / 0.4)
      return Array.from({ length: n + 1 }, (_, j): Point => [u + ((U - u) * j) / n, v + ((V - v) * j) / n])
    })
  )
export const gateStations = () => {
  const n = Math.ceil((gate.open - 0.2) / 0.4)
  return Array.from({ length: n + 1 }, (_, j): Point => [gate.U - ((gate.open - 0.2) * j) / n, gate.v])
}
// Yard lights. Poles stand in the line of the fence, so they block nothing
// new; the rest hang on walls. [u, v, height above grade, arm u, arm v].
export const policeLamps: { at: Point; h: number; arm: Point; pole: boolean }[] = [
  { at: [23.87, 31], h: 6.4, arm: [-1.4, 0], pole: true },
  { at: [24.36, 56.86], h: 7.2, arm: [-1.2, 1.2], pole: true },
  { at: [14.2, 56.9], h: 7.2, arm: [0, 1.6], pole: true },
  { at: [-4, 49], h: 5.2, arm: [0.7, 0], pole: false },
  { at: [-4, 62.4], h: 5.2, arm: [0.7, 0], pole: false },
  { at: [-11.3, 74.5], h: 5.2, arm: [0.7, 0], pole: false },
  { at: [-46, 72.5], h: 4.6, arm: [-0.7, 0], pole: false },
  { at: [-56, 64.95], h: 6.6, arm: [0, 0.8], pole: false },
  { at: [-70, 64.95], h: 6.6, arm: [0, 0.8], pole: false },
]
// Where light from these, the entrances and the garage mouth reaches the
// ground: [u, v, strength, spread]. Read by the street lamp map.
export const policePools: [number, number, number, number][] = [
  ...policeLamps.map(({ at: [u, v], arm: [a, b], pole }): [number, number, number, number] => [
    u + a * 2.6,
    v + b * 2.6,
    pole ? 250 : 235,
    pole ? 22 : 14,
  ]),
  [7, -4.2, 190, 8],
  [24.6, 4.5, 170, 7],
  [-61.8, -4.4, 215, 6],
  [-39.8, 3.5, 190, 7],
  [-24, 83, 180, 9],
]
export const policePosts = () =>
  [...fenceStations(), ...gateStations()].map((p) => {
    const [x, z] = site.point(...p)
    return { x, z, r: 0.06 }
  })

// The garage across Eighth: a flat east half and a pair of sloping aisles.
export function garageRings(b: Building) {
  const p = b.p,
    aisle = -46.5
  // The wall between the two aisles, from the west face to the east half.
  const west = lerp(p[1], p[2], (aisle + 58.52) / 31.12),
    mid = site.point(-57, aisle),
    knee = site.point(-42.4, aisle),
    east = site.point(-26.65, aisle),
    north = lerp(p[21], p[0], 0.557)
  return {
    east: [...p.slice(3, 21), east, knee],
    northEast: [knee, east, p[20], p[21], north, mid],
    northWest: [mid, north, p[0], p[1], west],
    south: [west, p[2], p[3], knee, mid],
  }
}
const place = (ring: Point[]) => ring.map(([u, v]) => site.point(u, v))
export function policeHqPlates(b: Building): Plates {
  if (b.id === policeGarage) {
    const g = garageRings(b)
    return [solid(g.east, 20.2), solid(g.northEast, 21.4), solid(g.northWest, 19.6), solid(g.south, 18.4)]
  }
  if (b.id !== policeId) return []
  const r = policeRings(b)
  const [w, d] = barrierSize
  return [
    solid(r.towerFoot, towerRoof),
    solid(r.canopy, towerRoof, overhang),
    solid(r.stair, 38.5),
    solid(r.annex, annexRoof),
    solid(r.stub, 35.25),
    solid(r.low, lowRoof),
    solid(r.link, linkRoof),
    solid(r.dock, dockRoof),
    solid(r.court, courtRoof),
    solid(r.decksWest, garageWest),
    solid(r.decksEast, garageEast),
    solid(r.bridge, 25.8),
    solid(r.patrol, patrolRoof),
    solid(site.rect(-11.2, 21.9, -2.4, 31.4), 39.62, courtRoof),
    solid(site.rect(-103.6, 3.6, -97.4, 11.6), 31.1, patrolRoof),
    solid(place(prow), 15.15),
    solid(place(bed), 14.35),
    ...barriers.map(([u, v, turn]) =>
      solid(
        place(band([u - (Math.cos(turn) * w) / 2, v - (Math.sin(turn) * w) / 2], [u + (Math.cos(turn) * w) / 2, v + (Math.sin(turn) * w) / 2], d)),
        14.0
      )
    ),
  ]
}

// The raised entrance court and the two flights that climb to it.
const court = [
  [1.0, 1.3],
  [12.4, 1.3],
  [19.0, 6.3],
  [19.4, 10.45],
  [19.9, 10.45],
  [14.49, 15.64],
  [12.1, 17.9],
  [2.7, 7.6],
  [4.98, 5.35],
] as const
export const northSteps = { v: 1.3, foot: -2.3, u: 1.1, U: 12.4 }
export const eastSteps = { u: 19.0, foot: 22.6, v: 5.6, V: 10.45 }
const clamp = (t: number) => Math.max(0, Math.min(1, t))
export function policeGround(x: number, z: number, h: number) {
  const [u, v] = site.local(x, z)
  if (u < 0.9 || u > 22.7 || v < -2.4 || v > 18) return h
  if (inside(u, v, court)) return terrace
  // Each flight ends against a slanted cheek of the corner bed.
  if (v <= 1.3)
    return u >= northSteps.u && u < 12.7 + (1.3 - v) * 1.41
      ? terrace + (h - terrace) * clamp((1.3 - v) / (1.3 - northSteps.foot))
      : h
  if (u > 12.4 && v < eastSteps.V && v > 6.0 - (u - 19) * 1.314) {
    const edge = eastSteps.u + 0.4 * clamp((v - 6.3) / 4.15)
    return terrace + (h - terrace) * clamp((u - edge) / 3.4)
  }
  return h
}
