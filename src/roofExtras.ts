import type { Point } from './world'
import type { Batch } from './mesh'
import type { Top } from './roofDecks'
import { siteFrame } from './siteFrame'
import { patchesOf, paintOf } from './roofTones'
import { within } from './uptownPlan'

// What lies on a roof beside its own covering: pools, lawns, gardens, wooden
// decks, solar panels and a second material, measured on the City's aerial
// photograph of January 2025. Each roof has a middle and the direction of its
// longest side; the rest is in metres from there. The levels are those of the
// building, so nothing here changes where anybody can stand.
type Kind = 'pool' | 'spa' | 'lawn' | 'beds' | 'wood' | 'brick' | 'paving' | 'white' | 'solar' | 'dark' | 'red' | 'blue' | 'yellow' | 'metal' | 'green' | 'deck' | 'bays'
const colours: Record<Kind, number> = {
  pool: 0x43919f, spa: 0x43919f, lawn: 0x55643f, beds: 0x4f523d, wood: 0x80604b, brick: 0x8d6a58, paving: 0x9c968c, white: 0xd8d6d0,
  solar: 0x2b3140, dark: 0x4c4d52, red: 0x86483e, blue: 0x3c5a86, yellow: 0xc9993f, metal: 0x7f848f, green: 0x4f5d58, deck: 0xa3988a, bays: 0xdedbd2,
}
type Box = [Kind, number, number, number, number]
type Shape = [Kind, Point[]]
const sites: Record<string, { at: [number, number, number]; parts: (Box | Shape)[]; dome?: number[] }> = {
  554672: { at: [-587.27, -1139.13, 0.0919], parts: [['brick', -9.3, -13.9, 3.7, 28.4], ['lawn', -6.1, -4, 1.3, 8.7], ['white', -5.3, 23, 0.8, 28.2]] },
  656537: { at: [-788.97, -1536.53, 1.6527], parts: [['red', 24.5, -30.6, 29, -19.6], ['pool', 19.4, -26.5, 24.3, -20.6]] },
  554717: { at: [-399.64, -1238.63, 1.65], parts: [['pool', 22.1, -13.8, 26.7, -1.6], ['spa', 21.9, 0.4, 26.6, 4.9]] },
  732897: { at: [-301.55, -1217.2, 1.6547], parts: [['paving', 5.2, -14.2, 22, -4.4], ['pool', 8.5, -11.4, 15.7, -8.3], ['lawn', -4.8, -17, 4.3, -7]] },
  697152: { at: [-401.98, -1189.11, -3.06], parts: [['paving', -18, -14.2, -7.2, 0], ['pool', -16.1, -12.6, -10, -5.8]] },
  735333: { at: [-413.22, -1060.99, -1.4935], parts: [['pool', -16.8, 2.4, -14.1, 17.7], ['wood', -11.4, 12.4, -2, 18.5]] },
  550397: { at: [-339.84, -1277.23, 1.642], parts: [['paving', 18, -15.4, 30.5, -4.4], ['pool', 24.8, -14.3, 29, -9.8]] },
  594352: { at: [-395.4, -1503.77, -1.494], parts: [['wood', -24.6, -11, -15.2, 12.8], ['pool', -24, -1.5, -15.4, 9], ['spa', -22.8, -6, -18.1, -3.9]] },
  733914: { at: [312.32, 614.57, 0.3097], parts: [['dark', -22, 1.2, 18, 17.6], ['pool', -16, 4.3, 0, 13.4]] },
  726333: { at: [-556.17, -1360.01, -3.0578], parts: [['blue', 17.4, 18, 45.4, 26.5], ['pool', 36, 17.4, 45.2, 21]] },
  625082: { at: [-467.04, -926.28, -1.4862], parts: [['pool', -9.7, 3.5, -3.4, 7.1]] },
  548590: { at: [-519.45, -1073.21, 1.6592], parts: [['pool', -1.4, -4, 3.2, 4]] },
  653549: { at: [0, 0, 0], parts: [['pool', [[-506.4, -1246.4], [-498.1, -1245.9], [-498.5, -1241.8], [-506.8, -1242.5]]]] },
  663060: {
    at: [0, 0, 0],
    parts: [
      ['pool', [[-68.7, -538.4], [-65, -537.9], [-67.2, -529.6], [-70.9, -529.9]]],
      ['lawn', [[-74, -546.6], [-65.9, -544.5], [-66.4, -542.6], [-74.5, -544.9]]],
    ],
  },
  622603: {
    at: [0, 0, 0],
    parts: [
      ['brick', [[-319.3, -1142.6], [-293.5, -1140.1], [-295, -1129.9], [-320.7, -1132.8]]],
      ['pool', [[-313.4, -1138.7], [-301.6, -1137.6], [-302.1, -1131.8], [-313.8, -1132.8]]],
      ['pool', [[-304.9, -1047.9], [-301.3, -1047.6], [-301.9, -1036.8], [-305.6, -1037.2]]],
    ],
  },
  615176: {
    at: [0, 0, 0],
    parts: [
      ['pool', [[-585, -1423.3], [-562, -1421.3], [-562.3, -1418], [-585.3, -1420]]],
      ['pool', [[-555.7, -1421.8], [-553.1, -1421.5], [-553.3, -1417.4], [-556, -1417.6]]],
    ],
  },
  525738: { at: [0, 0, 0], parts: [['pool', [[-285.9, -316.2], [-280.5, -314.6], [-283.2, -304.9], [-288.6, -306.6]]]] },
  653170: { at: [0, 0, 0], parts: [['green', [[-88.6, 2454.7], [-85.7, 2453.4], [-82.5, 2453.3], [-79.5, 2454.4], [-77.1, 2456.5], [-75.7, 2459.4], [-75.5, 2462.6], [-76.5, 2465.7], [-78.5, 2468.1], [-81.3, 2469.6], [-84.5, 2470.0], [-87.6, 2469.1], [-87.5, 2461.2]]]] },
  // Open parking decks: the bays along the edge, then the double row in the middle.
  274061: {
    at: [0, 0, 0],
    parts: [
      ['deck', [[-1444, 678], [-1430, 675.5], [-1422, 678.5], [-1401, 692.5], [-1380, 708], [-1373, 716], [-1374, 725], [-1378, 734.6], [-1388, 740.4], [-1397, 741.8], [-1412, 729.4], [-1427, 719.4], [-1443, 709], [-1447, 704]]],
      ['bays', [[-1423, 679], [-1401, 693.5], [-1403.8, 697.8]]],
      ['bays', [[-1401, 693.5], [-1381, 708.3], [-1384, 712.4]]],
      ['bays', [[-1430, 696.5], [-1411, 707], [-1406, 698.3]]],
      ['bays', [[-1409, 708.3], [-1393, 721.2], [-1386.8, 713.4]]],
    ],
  },
  253195: {
    at: [0, 0, 0],
    parts: [
      ['bays', [[-1524.5, 541.5], [-1507.5, 548.6], [-1511.6, 558.4]]],
      ['bays', [[-1537.5, 562.5], [-1515, 575.2], [-1512.4, 570.6]]],
    ],
  },
  504521: { at: [-596.34, -960.94, 0.3213], parts: [['pool', 0, 1, 9, 6]] },
  464117: {
    at: [-647.18, -835.8, 1.8858],
    parts: [
      ['lawn', -11, -16.7, 13.7, 23.1],
      ['paving', [[-9, -9.6], [8, -9.6], [10, -4.5], [6.6, 0.6], [4.8, 3.6], [-0.6, 3.6], [-3.4, 0], [-9, -0.8]]],
      ['pool', [[-5.6, -8.2], [7.5, -8.2], [8.4, -4.6], [5.1, -2], [4.2, 1.6], [0.4, 1.8], [-1.5, -2], [-5.6, -2.5]]],
    ],
  },
  505044: {
    at: [-678.88, 1873.48, -1.2485],
    parts: [['white', [[-5.1, -11.4], [3.4, -11.4], [5, -9.5], [5, 4], [7.9, 6.5], [7.9, 11.2], [6.3, 12.7], [1, 12.7], [-2.4, 9.4], [-13.4, 9.4], [-20.3, -0.3], [-20.3, -5.4], [-10.6, -5.4]]]],
  },
  // Lawns, beds and the pool on the podium of a tower by the railway, in world metres.
  125426: {
    at: [0, 0, 0],
    parts: [
      ['lawn', [[-1346.7, 785.9], [-1331.5, 782.8], [-1328.3, 786.6], [-1332, 792.4], [-1344.9, 792.1]]],
      ['beds', [[-1344.3, 793], [-1332.6, 793], [-1332.8, 794.5], [-1342.4, 801]]],
      ['lawn', [[-1341.5, 801.4], [-1332.3, 795.2], [-1327.1, 795.5], [-1325.8, 821.6], [-1339.6, 819.3], [-1342.4, 804.6]]],
      ['wood', [[-1380.3, 807.3], [-1363.9, 799.2], [-1360.3, 823.6], [-1379.1, 817.4]]],
      ['lawn', [[-1376.2, 805.2], [-1366.4, 801.4], [-1362.2, 814.6], [-1369.3, 818.2]]],
      ['wood', [[-1391.2, 821.1], [-1382.9, 820.5], [-1369.8, 829], [-1371.3, 833.3], [-1380.5, 833.3], [-1391.2, 827.8]]],
      ['pool', [[-1389, 822.4], [-1384.1, 822.7], [-1374.4, 828], [-1372.8, 831.5], [-1379.3, 831.5], [-1389.4, 826.6]]],
      ['lawn', [[-1398, 817], [-1391.7, 818.4], [-1393.7, 826.4], [-1399.6, 825]]],
    ],
  },
  // The lawn on the terrace of a tower by Lavaca Street.
  683590: { at: [0, 0, 0], parts: [['lawn', [[-266, -636], [-283, -642], [-288, -624], [-271, -619]]]] },
  // An oval pool among paving and beds, along the slanted face of a tower on West Fifth.
  1329364: {
    at: [0, 0, 0],
    parts: [
      ['paving', [[-1018.4, 592.6], [-993.6, 579.2], [-999, 599.6]]],
      ['pool', [[-1012.6, 590.2], [-1008.5, 587.6], [-1001.8, 583.6], [-999.6, 584], [-999.4, 586.2], [-1001.6, 589.2], [-1006.2, 592.6], [-1010, 593.6], [-1012.4, 592.6]]],
    ],
  },
  // The play court and turf on the roof of a school by the Capitol.
  533878: {
    at: [-223.54, -978.2, -3.0476],
    parts: [
      ['blue', -15.3, -22.4, -4.3, -7.1], ['yellow', -13.6, -20.7, -7.5, -11], ['red', -13.6, -17.7, -7.5, -13.8], ['lawn', 2, -5, 9.7, 4.1],
      ['dark', -15, -1.6, 0.3, 20.8], ['red', -8.4, 0.1, -5.2, 4.3], ['red', -8.4, 15.3, -5.2, 20],
    ],
  },
  // Planting between the curved walls of an office tower's roof.
  717464: {
    at: [-260.45, -265.92, 0.3136],
    parts: [
      ['beds', [[-21.5, 0.6], [-12.7, 4.5], [-4.4, 5.7], [0.9, 5.1], [7.5, 9.2], [1.5, 11.6], [-5.6, 13.1], [-13.8, 12.2], [-21.5, 9.2], [-25.1, 7.5]]],
      ['beds', [[11.2, -5.3], [23.4, -9.6], [25.8, -6.7], [41.4, -5.3], [41.4, 5.1], [27.6, -0.2], [22.2, 0.1], [15.7, 2.7]]],
    ],
  },
  699679: { at: [-251.88, -3.17, -2.8264], parts: [], dome: [-2.3, 1.5, 5.9, 3.1] },
}
export const hasExtras = (id: string) => Object.hasOwn(sites, id) || patchesOf(id).length > 0
/** Where nothing else stands on a roof. */
export const extraRings = (id: string): Point[][] => {
  const site = sites[id]
  if (!site) return []
  const f = siteFrame([site.at[0], site.at[1]], site.at[2])
  return site.parts.map((part) => shape(f, part))
}
const shape = (f: ReturnType<typeof siteFrame>, [, a, ...b]: Box | Shape): Point[] =>
  typeof a === 'number' ? f.rect(a, ...(b as [number, number, number])) : a.map(([u, v]) => f.point(u, v))
const middle = (p: Point[]): Point => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]

/** `tops` holds every flat level of the building; from afar the shapes lie a little higher, clear of the roof. */
export function roofExtras(g: Batch, id: string, tops: Top[], near: boolean) {
  const at = ([x, z]: Point) => tops.reduce((y, [p, Y]) => (Y > y && within(x, z, p) ? Y : y), -Infinity)
  const lift = near ? 0.05 : 0.25
  const site = sites[id]
  for (const [letter, , ...flat] of patchesOf(id)) {
    // Water drawn by hand takes the place of the measured rectangle.
    if (letter === 'a' && site?.parts.some(([kind]) => kind === 'pool')) continue
    const ring: Point[] = []
    for (let i = 0; i < flat.length; i += 2) ring.push([flat[i], flat[i + 1]])
    const y = at(middle(ring))
    if (Number.isFinite(y)) g.cap(ring, y + lift, letter === 'a' ? colours.pool : paintOf(letter))
  }
  if (!site) return
  const f = siteFrame([site.at[0], site.at[1]], site.at[2])
  site.parts.forEach((part, n) => {
    const [kind] = part,
      ring = shape(f, part)
    if (kind === 'bays') {
      if (near) bays(g, ring, at(ring[0]) + lift + 0.04 * n)
      return
    }
    const y = at(middle(ring))
    if (!Number.isFinite(y)) return
    const Y = y + lift + n * 0.04
    if (kind === 'spa' || kind === 'pool') {
      if (near) for (let i = 0; i < ring.length; i++) {
        // A pale coping stands a hand above the deck.
        const [x, z] = ring[i],
          [X, Z] = ring[(i + 1) % ring.length]
        g.box(0xd9d5ca, (x + X) / 2, y + 0.12, (z + Z) / 2, Math.hypot(X - x, Z - z) + 0.35, 0.3, 0.35, -Math.atan2(Z - z, X - x))
      }
    }
    g.cap(ring, Y, colours[kind])
  })
  if (site.dome) dome(g, f.point(site.dome[0], site.dome[1]), at(f.point(site.dome[0], site.dome[1])), site.dome[2], site.dome[3])
}
/** Painted lines between parked cars, from the line a-b as deep as the way from b to c. */
function bays(g: Batch, [a, b, c]: Point[], y: number) {
  if (!Number.isFinite(y)) return
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.round(l / 2.7),
    [u, w] = [((b[0] - a[0]) / l) * 0.06, ((b[1] - a[1]) / l) * 0.06],
    [d, e] = [c[0] - b[0], c[1] - b[1]]
  for (let i = 0; i <= n; i++) {
    const [x, z] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]
    g.cap([[x - u, z - w], [x + u, z + w], [x + d + u, z + e + w], [x + d - u, z + e - w]], y, colours.bays)
  }
}
/** A low metal dome with a lantern ring, standing on the roof's highest drum. */
function dome(g: Batch, [x, z]: Point, y: number, r: number, h: number) {
  if (!Number.isFinite(y)) return
  const n = 16,
    m = 5
  const at = (i: number, j: number): [number, number, number] => {
    const a = (i / n) * Math.PI * 2,
      b = (j / m) * (Math.PI / 2) * 0.86
    return [x + Math.cos(a) * r * Math.cos(b), y - 0.1 + h * Math.sin(b), z + Math.sin(a) * r * Math.cos(b)]
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) g.quad(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), 0x8d9095)
  g.cyl(0x55585c, x, y + h * 0.98, z, r * 0.24, 0.3, 0, 0, 12)
}
