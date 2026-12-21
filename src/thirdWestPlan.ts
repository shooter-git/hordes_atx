import { avenue as a, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const koppelRow = '624367',
  colorado303 = '548286'

// Physical base of the street-facing trailer. It is an obstacle, separate
// from the City roof outline and the two adjacent service paths.
export const trailer = { u: -96.12, v: 1092.71 }
export const trailerBody: Building = {
  id: 'third-trailer',
  h: 3.09,
  p: [
    a(trailer.u - 2.97, trailer.v - 1.19),
    a(trailer.u - 2.97, trailer.v + 1.19),
    a(trailer.u + 2.97, trailer.v + 1.19),
    a(trailer.u + 2.97, trailer.v - 1.19),
  ],
}
export function isThirdWest(id: string) {
  return id === koppelRow || id === colorado303
}
type Plate = [Point[], number | null, number]

function cut(A: Point, B: Point, v: number) {
  const t = (v - inAvenue(...A)[1]) / (inAvenue(...B)[1] - inAvenue(...A)[1])
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t] as Point
}
function box(u: number, v: number, U: number, V: number, low: number, high: number): Plate {
  return [[a(u, v), a(u, V), a(U, V), a(U, v)], low, high]
}

// Raw class 2 and 6 returns put the Fourth wall behind the mapped
// overhang and the Congress wall east of City's sloping outline.
function congress(p: Point[]): Plate[] {
  const bevelEast = a(-54.76, 1016.35),
    bevelNorth = a(-57.14, 1014.1)
  const north = cut(p[1], p[2], 1013.7),
    split = cut(p[1], p[2], 1027.7),
    mid = a(-79.97, 1027.7)
  const x = a(-54.84, 1027.7),
    y = a(-54.95, 1041.1),
    z = a(-55.04, 1048),
    w = a(-55.1, 1055),
    v = a(-55.2, 1062)
  const l = cut(p[3], p[4], 1048),
    m = a(-74.97, 1052.77),
    n = a(-74.95, 1055)
  return [
    [[x, bevelEast, bevelNorth, north, split, mid], null, 26.17],
    [[y, x, mid, p[3]], null, 25.86],
    [[mid, split, p[2], p[3]], null, 25.4],
    [[z, y, p[3], l], null, 23.97],
    [[w, z, l, p[4], m, n], null, 23.9],
    [[v, w, n, p[9]], null, 24.0],
    [[a(-55.25, 1069.34), v, p[9], p[10]], null, 23.96],
    [[n, m, p[4], ...p.slice(5, 10)], null, 18.68],
    // Small roof structures, including the stepped corner spire. The detailed
    // tapered surfaces and front pediments are drawn by the facade pass.
    [[bevelEast, bevelNorth, a(-57.4, 1014.1), a(-57.4, 1017.12), a(-54.76, 1017.12)], 26.17, 29.54],
    box(-56.69, 1014.76, -55.14, 1016.37, 29.54, 32.54),
  ]
}

function colorado(p: Point[]): Plate[] {
  const north = cut(p[0], p[1], 1013),
    outer = cut(p[5], p[4], 1013.14)
  const nw = cut(p[5], p[4], 1041.08),
    drive = a(-158.97, 1041.04)
  // South-west lobby turns the corner behind the common soffit.
  const lobby = [drive, a(-158.97, 1053.14), a(-157.2, 1053.14)]
  for (let i = 0; i <= 7; i++) {
    const t = (i * Math.PI) / 14
    lobby.push(a(-150.94 - 6.26 * Math.cos(t), 1090.14 + 6.26 * Math.sin(t)))
  }
  lobby.push(a(-112.04, 1096.4), nw)
  const tower = [
    a(-152.76, 1041.85),
    a(-153.86, 1052),
    a(-154.45, 1059),
    a(-154.87, 1067),
    a(-154.96, 1074),
    a(-154.94, 1082.18),
    a(-160.19, 1082.18),
    a(-160.19, 1092.99),
    a(-154.8, 1092.99),
    a(-154.62, 1097.74),
    a(-114.12, 1097.74),
    a(-114.12, 1041.85),
  ]
  return [
    [[north, p[1], drive, nw, outer], null, 23.48],
    [
      [
        a(-149.7, 1017.75),
        a(-149.7, 1034.5),
        a(-126.15, 1034.5),
        a(-126.15, 1040),
        a(-113.75, 1040),
        a(-113.75, 1017.75),
      ],
      23.48,
      27.77,
    ],
    box(-158.63, 1036, -126.15, 1040.7, 23.48, 25.38),
    [[p[0], north, outer, p[5]], 20.47, 20.8],
    [lobby, null, 21.42],
    [[p[2], p[3], p[4], nw], 21.42, 21.93],
    [
      [
        drive,
        a(-159.07, 1082.18),
        a(-160.19, 1082.18),
        a(-160.19, 1092.99),
        a(-154.8, 1092.99),
        a(-154.62, 1097.74),
        a(-114.12, 1097.74),
        a(-114.12, 1093.54),
        a(-110.73, 1093.54),
        a(-110.73, 1046.22),
        a(-114.12, 1046.22),
        a(-114.12, 1041.08),
      ],
      21.93,
      61.21,
    ],
    [tower, 61.21, 123.48],
    // Narrow screens around a recessed roof, with a lower mechanical house.
    [
      [
        a(-152.76, 1041.85),
        ...tower.slice(1, 6),
        tower[8],
        tower[9],
        a(-152.22, 1097.74),
        a(-152.44, 1082.18),
        a(-152.37, 1067),
        a(-151.46, 1052),
        a(-150.36, 1041.85),
      ],
      123.48,
      134.72,
    ],
    box(-142.25, 1041.85, -139.75, 1097.74, 123.48, 134.72),
    box(-150.58, 1041.85, -142.25, 1044.67, 123.48, 134.72),
    box(-152.27, 1095.9, -142.25, 1097.74, 123.48, 134.72),
    box(-139.75, 1054.22, -128.77, 1084.36, 123.48, 129.7),
  ]
}

export function thirdWestPlates(b: Building): Plate[] {
  if (b.id === koppelRow) return congress(b.p)
  if (b.id === colorado303) return colorado(b.p)
  return []
}
