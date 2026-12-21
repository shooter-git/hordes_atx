import type { Fixture } from './furniture'
import { avenue } from './avenuePlan'
import { bicycleDocks } from './fourthWalk'
import type { Batch } from './mesh'

const S = 0.306,
  W = S + Math.PI / 2,
  N = S + Math.PI,
  E = S - Math.PI / 2
// Capital Metro equipment counts, City curb profiles and available
// shelter outlines. Secondary seats and bins are fitted around them.
export const middleSites: [Fixture['kind'], number, number, number, ...number[]][] = [
  ['shelter', -394.86, 490.77, E, 1.64, 1, 0, 3.42],
  ['shelter', -394.97, 534.7, E, 1.94, 1, 0, 4.48],
  ['shelter', -399.13, 863.65, E, 1.45, 1, 0, 3.73],
  ['shelter', -397.33, 918.34, E, 1.98, 1, 0, 3.93],
  ['shelter', -401.66, 964.02, E, 1.62, 1, 0, 3.42],
  ['shelter', -401.58, 971.73, E, 1.64, 1, 0, 3.44],
  ['shelter', -397.73, 905.64, E, 1.76, 1, 0, 3.32],
  ['shelter', 336.93, 560.05, S, 1.54, 0, 0, 3.77],
  ['shelter', 234.32, 686.5, N, 1.72, 1, 0, 3.22],
  ['stop', -400.64, 900.09, E],
  ['stop', -396.95, 549.38, E],
  ['stop', -398.14, 876.15, E],
  ['stop', -399.21, 983.73, E],
  ['stop', -396.68, 934.06, E],
  ['stop', -395.6, 497.12, E],
  ['stop', 332.16, 1319.64, N],
  ['stop', 330.18, 559.48, S],
  ['stop', 325.94, 535.34, W],
  ['stop', 235.06, 687.96, N],
  ['stop', 326.66, 215.22, W],
  ['stop', 321.13, 951.89, W],
  ['bench', -394.95, 495.43, E, 4, 1, 2],
  ['bench', -397.3, 926, E, 4, 1, 2],
  ['bench', -399.64, 956.1, E, 4, 1, 2],
  ['bench', -399.69, 959.6, E, 4, 1, 2],
  ['bench', -400, 976.6, E, 4, 1, 2],
  ['bench', -400.3, 980.1, E, 4, 1, 2],
  ['bench', -398.1, 901.52, E, 4, 1, 2],
  ['bench', -397.46, 909.18, E, 4, 1, 2],
  ['bench', -397.17, 911.64, E, 4, 1, 2],
  ['bench', -397.43, 913.98, E, 4, 1, 2],
  ['bench', 325.94, 531.6, W, 4, 1, 2],
  ['bin', -394.56, 487.45, E],
  ['bin', -395.2, 530.6, E],
  ['bin', -399.17, 869.52, E],
  ['bin', -400.43, 961.12, E],
  ['bin', -400.32, 974.8, E],
  ['bin', 339.8, 560.05, S],
  ['rack', -394.42, 540.42, S],
  ['rack', -394.42, 541.62, S],
  ['rack', -394.42, 542.82, S],
  ['rack', -397.24, 929.77, S],
]
// GBFS gives capacities and a station point. These individual bays are
// fitted to the nearest continuous stretch of pavement, off the drives.
export const middleDocks = [
  [
    [-289.65, 1239.55],
    [-289.65, 1240.41],
    [-289.65, 1241.28],
    [-289.65, 1242.14],
    [-289.65, 1243.01],
    [-289.65, 1243.88],
    [-289.65, 1244.74],
    [-289.65, 1245.61],
    [-289.65, 1246.48],
    [-289.65, 1247.34],
    [-289.65, 1248.21],
    [-289.65, 1249.07],
    [-289.65, 1249.94],
    [-289.65, 1250.81],
    [-289.65, 1251.67],
    [-289.65, 1252.54],
    [-289.65, 1253.4],
    [-289.65, 1254.27],
    [-289.65, 1255.13],
    [-289.65, 1256],
    [-289.65, 1256.87],
    [-289.65, 1257.73],
    [-289.65, 1258.6],
  ],
  [
    [264.69, 248.9],
    [265.55, 248.9],
    [266.42, 248.9],
    [267.29, 248.9],
    [268.15, 248.9],
    [269.02, 248.9],
    [269.89, 248.9],
    [270.75, 248.9],
    [271.62, 248.9],
    [272.48, 248.9],
    [273.35, 248.9],
  ],
  [
    [326.81, 605.8],
    [326.81, 606.66],
    [326.81, 607.53],
    [326.81, 608.39],
    [326.81, 609.26],
    [326.81, 610.13],
    [326.81, 610.99],
    [326.81, 611.86],
    [326.81, 612.73],
    [326.81, 613.59],
    [326.81, 614.46],
    [326.81, 615.32],
    [326.81, 616.19],
    [326.81, 617.05],
    [326.81, 617.92],
  ],
] as const

type Grade = (x: number, z: number) => number
export function middleWalk(id: string, g: Batch, lights: Batch, grade: Grade) {
  if (id === '697347')
    bicycleDocks(middleDocks[0], g, lights, grade, 1, [1, 4, 5, 8, 10, 14, 17, 18, 21], 0.08, true)
  if (id === '527558') bicycleDocks(middleDocks[1], g, lights, grade, 1, [0, 3, 5, 6, 10], 0.08)
  if (id === '656414')
    bicycleDocks(middleDocks[2], g, lights, grade, -1, [1, 3, 6, 7, 11, 13, 14], 0.08, true)
  if (id === '655736') channelizers(g, grade)
}

// Temporary traffic control on the convention center perimeter. Leave
// room for the northbound works route and the west sidewalk at each cut.
export const constructionRoute: [number, number][] = []
for (const [a, b] of [
  [1015, 1099],
  [1128, 1208],
  [1237, 1262],
]) {
  for (let v = a; v <= b; v += 4.2) {
    const taper = Math.max(0, 1 - Math.min(v - a, b - v) / 14)
    constructionRoute.push([315.26 + 1.43 * taper, v])
  }
}
for (let u = 274; u < 304; u += 4.2) constructionRoute.push([u, 1107.45])
function channelizers(g: Batch, grade: Grade) {
  for (const [u, v] of constructionRoute) {
    const [x, z] = avenue(u, v),
      y = grade(x, z) + 0.073
    g.cyl(0x343239, x, y + 0.037, z, 0.325, 0.094, 0, 0, 8)
    for (let i = 0; i < 5; i++)
      g.cyl(
        i % 2 === 0 ? 0xdf591b : 0xe3e0d3,
        x,
        y + 0.18 + i * 0.173,
        z,
        0.217 - i * 0.008,
        0.176,
        0,
        0,
        8
      )
    g.cyl(0x463730, x, y + 0.958, z, 0.116, 0.048, 0, 0, 8)
    g.box(0xf69a2f, x, y + 1.04, z, 0.153, 0.128, 0.056, -0.306)
  }
}
