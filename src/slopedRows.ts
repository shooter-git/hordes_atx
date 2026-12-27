import type { Point } from './world'
import type { NowRow } from './nowPlan'

// Roofs whose slopes surround a flat middle or lean one way, which the rows
// of flat levels and pitched wings cannot say. Heights are those of the 2017
// lidar in metres above the lake; rings and colours follow the City's aerial
// photograph of January 2025. now-597 went up after the flight, so its heights
// are an estimate from its two floors.
const slate = 0x68666b
const red = 0x94504a
const blue = 0x525a94
const line = (a: Point, b: Point): Point[] => [a, b, b, a]
export const slopedRows: Record<string, NowRow> = {
  // Two halls north of Dean Keeton Street, tile round flat roofs with their machines.
  '656376': {
    y: 49.8,
    t: [[72.3, null], [77.5, [[155.4, -1714.7], [172.8, -1713.2], [169.9, -1679.2], [135.6, -1682.1], [136.8, -1696], [153.7, -1694.6]]]],
    s: [{ l: 0, i: [], by: 8, Y: 76.3, c: 72.35, roof: slate }],
    c: { 1: slate },
  },
  '464607': {
    y: 45.5,
    t: [
      [54.9, null],
      [69, [[208.1, -1719.4], [234.8, -1717.2], [230.4, -1665.8], [203.8, -1668]]],
      [59.3, [[271.8, -1726.4], [299.3, -1724.1], [295.1, -1679.1], [268, -1681.4]]],
      [64.2, [[231.9, -1684.4], [294.2, -1679.2], [292.5, -1660.8], [230, -1665.9]]],
      [66, [[213.5, -1719], [215.7, -1743.3], [244.7, -1742.1], [243.2, -1717]]],
    ],
    s: [
      { l: 0, o: [[254.7, -1750.1], [301, -1746.2], [299.2, -1719.4], [252.4, -1723.3]], i: [], by: 9, Y: 58.3, c: 58.3, roof: slate },
      { l: 1, i: [], by: 8.7, Y: 72, c: 72, roof: slate },
      { l: 2, i: [], by: [9.5, 8.5, 0.1, 8], Y: 62.9, c: 62.9, roof: slate },
      { l: 3, i: [[231.5, -1675.1], [284.5, -1670.7], [284.5, -1670.7], [231.5, -1675.1]], Y: 67.8 },
    ],
  },
  // A hall of red standing seam west of Lamar: a broad hip between two sheds.
  '622219': {
    y: 14.77,
    t: [[20.1, null], [26.8, [[-893.5, -409.5], [-863, -409.5], [-863, -383.4], [-893.2, -383.4]]]],
    s: [
      { l: 0, o: [[-862.9, -415.2], [-845.2, -415.4], [-845.2, -380.8], [-862.9, -381]], i: [[-862.9, -415.2], [-862.9, -415.2], [-862.9, -381], [-862.9, -381]], Y: 23.8, paint: red },
      { l: 0, o: [[-877, -423.7], [-862.9, -423.9], [-862.9, -409.5], [-877, -409.5]], i: line([-877, -409.5], [-862.9, -409.5]), Y: 23.8, paint: red },
      { l: 1, i: line([-888.5, -396.4], [-870.5, -396.4]), Y: 28.5, paint: red },
    ],
    k: 7,
  },
  'now-597': {
    y: 27.26,
    t: [[33.1, null]],
    s: [{ l: 0, o: [[-598.4, -323.8], [-587.4, -320.3], [-596.5, -291.8], [-607.5, -295.3]], i: [[-594.4, -317], [-594.4, -317], [-600.5, -298.6], [-600.5, -298.6]], Y: 36.4, paint: blue }],
  },
}
