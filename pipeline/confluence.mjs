// The Confluence, the park on lower Waller Creek that opened in June 2026: its
// boardwalk, bridges, paths and limestone. Lines are © OpenStreetMap
// contributors (ODbL), checked there on the day it opened; what no source gives
// is told in docs/confluence.md. Writes src/data/confluence.json, with the
// ground under it on the 2.5 m raster of src/creekBeds.ts:
//   node --import tsx pipeline/confluence.mjs
// Then run pipeline/confluence-routes.mjs for the ways of the infected.
import { readFileSync, writeFileSync } from 'node:fs'

// Middle of each walk and its level, half its width, the rails to the left and
// right of its heading (from, to in metres, or none), and the side that falls
// to the creek: 1 to the right. A deck stands free, a path lies on earth.
const strips = [
  {
    // Ways 854974300, 854974299 and 1503654941. A photograph of March 2025 from
    // the bridge at Cesar Chavez puts it 5.1 m below the camera there.
    id: 'boardwalk', kind: 'deck', w: 1.75, rails: [[0, 999], [0, 999]],
    p: [
      [202.4, 1331.7, 7.45], [187.1, 1327.7, 6.62], [173.5, 1325.2, 5.9], [168.7, 1325.4, 5.65], [139.9, 1330.2, 4.6],
      [123.7, 1334, 4.45], [113.7, 1337, 4.38], [106.8, 1340.2, 4.35], [102, 1343.1, 4.35], [97.5, 1347, 4.35], [91.9, 1352.2, 4.35],
      [89.8, 1354.8, 4.35], [85.9, 1360.4, 4.35], [82.1, 1367.5, 4.35], [79.2, 1375.5, 4.35], [77.1, 1382.5, 4.35],
      [75, 1390.6, 4.35], [72.5, 1398.6, 4.35], [70, 1404.3, 4.35], [67.1, 1409.9, 4.35], [64.9, 1414.3, 4.35],
      [61.7, 1418.6, 4.35], [58.4, 1422.2, 4.35], [51, 1428, 4.35], [43.7, 1431.8, 4.35], [31.7, 1437.6, 4.35], [8.6, 1448, 4.4],
    ],
  },
  {
    // The footbridge that has only its railings on the map, 1523814092 and 1523814093.
    id: 'upper', kind: 'deck', w: 1.75, rails: [[0, 999], [0, 999]],
    p: [[15.6, 1416.4, 7.6], [17, 1424.2, 7.6], [24, 1462.3, 7]],
  },
  {
    // Way 1202219286, railings 1523814086 and 1523814087.
    id: 'trailhead', kind: 'deck', w: 2.3, rails: [[0.5, 999], [0.5, 999]],
    p: [
      [321.8, 1200.6, 6.5], [323.3, 1196.5, 6.8], [323.8, 1190.8, 7.25], [323.2, 1187.2, 7.5], [321.2, 1182.3, 7.9],
      [318.2, 1178.2, 8.3], [315.2, 1175.2, 8.62], [312.1, 1172.5, 8.95], [307.9, 1170.3, 9.35],
    ],
  },
  {
    // Way 1503768809: boards round the wet pond.
    id: 'pond', kind: 'deck', w: 1.55, rails: [[14, 999], [14, 999]],
    p: [
      [256, 1262.5, 8.66], [253.8, 1268.2, 8.66], [251.3, 1273.9, 8.66], [249.6, 1277, 8.66], [246, 1279.3, 8.66], [241.8, 1281.3, 8.66],
      [238.2, 1283.7, 8.66], [235.3, 1286.4, 8.66], [232.1, 1288.3, 8.66], [228.9, 1290.1, 8.66], [225.6, 1290.9, 8.66],
      [220.6, 1290.8, 8.66], [215.7, 1289.4, 8.66], [211, 1287.7, 8.66], [208, 1287.3, 8.62],
    ],
  },
  {
    // Way 1355259851 behind wall 1521906060.
    id: 'bend', kind: 'path', w: 2.05, side: 1, rails: [null, null],
    p: [
      [8.6, 1448, 4.4], [1.5, 1450.8, 4.48], [-5.8, 1456.5, 4.62], [-10.2, 1464.5, 4.8], [-11.6, 1468.5, 4.9], [-12.4, 1473.6, 5.02],
      [-10.5, 1483.2, 5.25], [-6.8, 1490.3, 5.45], [-3.1, 1496.1, 5.6], [1.3, 1503.2, 5.8], [3.8, 1508.1, 5.95], [6, 1515, 6.2], [7.5, 1521.1, 6.52], [7.7, 1521.9, 6.52],
    ],
  },
  {
    // Between walls 1521906061 and 1521952416, with railing 1526830441.
    id: 'lower', kind: 'path', w: 2, side: 1, steep: 1.8, rails: [null, [5, 101]],
    p: [
      [4.9, 1519.2, 6.42], [4, 1521, 6.4], [2.5, 1524, 6.1], [1.5, 1529.5, 5.7], [-0.6, 1537, 5.25], [-2.9, 1544.5, 4.8], [-6.2, 1551.5, 4.35],
      [-11, 1558.5, 3.85], [-18, 1564.3, 3.35], [-27.5, 1568, 3.2], [-36, 1570, 3.2], [-42, 1571.6, 3.25], [-46.8, 1575, 3.6],
      [-51.5, 1581, 4.25], [-55.2, 1588, 4.95], [-56.9, 1594.5, 5.5], [-55.3, 1599.6, 6], [-52, 1603.5, 6.55], [-49.9, 1605.8, 7],
    ],
  },
  {
    // Way 1213935910 behind wall 1523814088, under East Third.
    id: 'upstream', kind: 'path', w: 2, side: 1, rails: [null, [1, 999]],
    p: [
      [321.8, 1200.6, 6.5], [312.8, 1212.2, 6.3], [298, 1232.5, 5.8], [289.8, 1256, 5.16], [285.8, 1267.7, 5.1], [285, 1270, 5.12],
      [283.7, 1272.3, 5.17], [271.3, 1285.6, 5.6], [266.1, 1290.3, 5.9], [255.4, 1300.4, 6.8],
    ],
  },
]
// Paths that lie on the ground as it is: half their width and their middle.
const paving = [
  [1.9, 255.4, 1300.4, 254.6, 1306.1, 251.9, 1313.5, 248.8, 1317.8, 246.6, 1320.8, 239.7, 1326.3, 232, 1330, 222.6, 1333.3, 216.6, 1334, 208.3, 1333, 202.4, 1331.7],
  [1.75, 208, 1287.3, 204.6, 1288.4, 199.7, 1290.9, 191.4, 1296.2, 173.6, 1305.8, 149.9, 1316.3],
  [1.9, 7.7, 1521.9, 7.3, 1533, 5.7, 1544.1, 1.8, 1554.2, -0.3, 1558.7, -2.9, 1562.7, -5, 1565.6, -7.8, 1568.1, -13.4, 1571.3, -18.4, 1573.1, -24.8, 1575.2, -32.8, 1577.8, -39.2, 1580.2, -42.6, 1582.7, -44.2, 1586.1, -46.4, 1592.4, -49.7, 1605.8, -55.6, 1622.6, -64.7, 1647.7, -68.1, 1657.6, -71.9, 1663.1, -74.3, 1671.2, -76.6, 1682.2, -76.2, 1691.9, -74.2, 1704.4],
  [1.75, -31.7, 1466.6, -29.8, 1457.3, -19.7, 1425.7, -13.8, 1407.3],
]
// Rows of cut limestone that step down a bank: rows, how far apart, how far the
// blocks lean along the row, and the uppermost row. They step to the right.
const terraces = [
  // Walls 1525584748 to 1525584751 and the rows below them in the aerial of 2025.
  [6, 1.05, 0, -24.9, 1525, -24.4, 1514.4, -24.2, 1506.8, -24.6, 1497.9],
  // Wall 1527312695, north of East Third.
  [5, 1.15, 0, 272.4, 1243.8, 285.5, 1204.3],
  // South of East Third: the tilted beds of a photograph of August 2026.
  [4, 1.1, 0.2, 239.5, 1289.6, 247, 1284.4, 254, 1279.2, 261, 1274.4, 266.6, 1267.6],
  // The curved rows below Cesar Chavez, in the aerial.
  [2, 1.6, 0, -24, 1466, -21.5, 1455, -15, 1445.5, -6, 1439.6, 8, 1433.6],
]
// Low walls, half a metre high: around the pond, and the inner sides of the paths.
const walls = [
  [0.5, 251.2, 1264.6, 248.9, 1272.6, 243.6, 1272.4, 237.6, 1271, 233.6, 1271.6, 230.4, 1273.8, 228.6, 1275.6],
  [0.5, 213.1, 1250.4, 232.6, 1256.9, 250.8, 1263.1],
  [0.5, 211.8, 1259.6, 212.4, 1266.6, 210.8, 1272.4, 210.4, 1282.2],
  [0.6, 197, 1318.6, 200.5, 1318.1, 206.2, 1318.8, 218.4, 1319.2],
  [0.6, 218.4, 1325.4, 223.4, 1324.4, 231.4, 1319.6],
]
// The Canopy Walk between the hotel and the convention centre: middle and half its width.
const canopy = [
  [73.4, 1350.9, 2.6], [76, 1352.2, 2.4], [81.4, 1352.2, 1.9], [85, 1350.4, 1.8], [87.6, 1346.8, 2], [90.2, 1344.8, 2.1], [93.3, 1346, 2], [97, 1349.6, 1.9],
  [99.4, 1353.5, 1.9], [100, 1357.6, 2], [103.6, 1362.2, 2], [106.6, 1365.6, 2], [111, 1367.8, 1.8], [116.7, 1367.4, 1.7], [121.4, 1366.8, 1.7], [125.4, 1367.6, 1.8], [129.2, 1371, 2], [132.4, 1373.6, 2.4],
]
// The creek where the new bank has taken its old bed: stations of src/creekBeds.ts
// by their place in the course, moved so many metres to the right.
const out = new URL('../src/data/confluence.json', import.meta.url)
const bare = { strips: [], paving: [], terraces: [], walls: [], canopy: [], stream: [], bed: { cells: [], cuts: [] } }
const write = (d) => writeFileSync(out, JSON.stringify(d) + '\n')
write(bare)
const { City } = await import('../src/city.ts')
const { courses } = await import('../src/creekBeds.ts')
const city = new City(JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')))
const pitch = 2.5,
  step = 0.05,
  x0 = -2000,
  z0 = -1800
const tenth = (v) => Math.round(v * 100) / 100
// The bare ground, as if there were no bridge anywhere.
city.bridge = () => undefined
const natural = (x, z) => city.ground(x, z)
/** The nearest place on a line: how far along, how far off (right is positive), and its level. */
function nearest(p, x, z) {
  let best
  let from = 0
  for (let i = 1; i < p.length; i++) {
    const [a, b, y] = p[i - 1],
      [c, d, Y] = p[i],
      l = Math.hypot(c - a, d - b),
      [u, v] = [(c - a) / l, (d - b) / l],
      raw = (x - a) * u + (z - b) * v,
      t = Math.max(0, Math.min(l, raw)),
      [e, f] = [x - a - u * t, z - b - v * t],
      far = Math.hypot(e, f)
    if (!best || far < best.far) best = { far, side: f * u - e * v > 0 ? 1 : 0, s: from + t, y: y + ((Y - y) * t) / l, end: (i === 1 && raw < 0) || (i === p.length - 1 && raw > l) }
    from += l
  }
  best.left = from - best.s
  return best
}
// The earth of a path: level a little past its edges, then down to the creek
// as steeply as its wall leans, and up into the bank behind.
const down = 1.55,
  up = 1.1,
  bench = 0.45,
  under = 0.16
const shaped = (x, z, old) => {
  let y = old
  for (const s of strips) {
    if (s.kind !== 'path') continue
    const n = nearest(s.p, x, z),
      // On the bank's side it stays level far enough for a grid of 2.5 m to keep it off the path.
      d = Math.max(0, n.far - s.w - (n.side === s.side || n.end ? bench : 1.6))
    // Past its end the ground is right already, but for the one that ends over the creek.
    if (n.end && n.far > 0.1 && (n.s > 1 || s.id !== 'bend')) continue
    const soil = n.y - under * Math.min(1, n.left / 5),
      low = soil - d * (n.side === s.side || n.end ? down : 0.5),
      high = soil + d * (s.steep ?? up)
    if (d < 9) y = Math.min(Math.max(y, low), high)
  }
  return y
}
// Behind the last wall and under the ends of the footbridges the ground meets them.
const landings = [
  [15.6, 1416.4, 7.45, 2.6], [17, 1424.2, 7.45, 2.4], [24.2, 1463.6, 6.9, 2.4], [202.4, 1331.7, 7.4, 2.4], [307.2, 1169.9, 9.25, 3], [207, 1287.4, 8.55, 2.2], [256.4, 1261.4, 8.6, 2],
]
// The Corgan crossing's eastern end keeps the ground it was fitted to.
const kept = [[-24.8, 1575.2, 3.6]]
// The new course of the creek, and the bed it lies in.
const moved = [
  [16.5, 1441.6], [11.7, 1440], [6.7, 1439.6], [1.8, 1440.4], [-3, 1442.4], [-7.6, 1445.4], [-12, 1449], [-15.8, 1453.2], [-18.4, 1457.8], [-20.2, 1462.8], [-21, 1467.8], [-21.2, 1472.6], [-20.8, 1477.4], [-19.6, 1482.4], [-18, 1487.4], [-16.2, 1492.2],
]
const course = courses.findIndex((c) => c.some((s) => Math.hypot(s.x - 16.5, s.z - 1447.1) < 0.6))
const first = courses[course].findIndex((s) => Math.hypot(s.x - 16.5, s.z - 1447.1) < 0.6)
// Below Third it runs between the tilted beds and the path's wall, as the aerial of 2025 has it.
const below = [
  [279.9, 1259.4], [277.4, 1264], [274.3, 1268.4], [271, 1272.6], [267.4, 1276.5], [263.7, 1280.1], [260, 1283.6], [256.3, 1287], [252.7, 1290.3], [249.2, 1293.5], [245.7, 1296.6], [242.2, 1299.6], [238.9, 1302.4], [235.8, 1304.9],
]
const third = courses[course].findIndex((s) => Math.hypot(s.x - 280.5, s.z - 1259.5) < 0.6)
if (first < 0 || third < 0) throw new Error('The course of the creek has changed.')
const stream = [
  ...below.map(([x, z], i) => [course, third + i, x, z, i < 1 ? 2.2 : 2]),
  ...moved.map(([x, z], i) => [course, first + i, x, z, i < 2 || i > 13 ? 2.4 : 3]),
]
const dam = courses[course].filter((q, i, l) => !stream.some(([, k]) => k === i) && q.x < 327 && q.z > 1190 && q.z < 1600 && [i - 1, i, i + 1].some((k) => l[k] && natural(l[k].x, l[k].z) > l[k].y - 0.08))
const squares = new Map()
const put = (x, z) => {
  const old = natural(x, z)
  let y = old
  for (const [, i, a, b, w] of stream) {
    const s = courses[course][i],
      d = Math.max(0, Math.hypot(x - a, z - b) - w - 1),
      want = s.y - 0.35 + d * 0.9
    y = Math.min(y, want < y ? want : y)
  }
  // Banks across the stream beside Red River and below Third, where a street and a path once crossed.
  for (const q of dam) {
    const o = Math.abs((x - q.x) * -q.v + (z - q.z) * q.u),
      t = Math.abs((x - q.x) * q.u + (z - q.z) * q.v)
    if (t < 5) y = Math.min(y, q.y - 0.2 + Math.max(0, o - 2.6) * 0.9)
  }
  // Room for the creek and for walkers under the boardwalk.
  const n = nearest(strips[0].p, x, z)
  if (n.s > 22 && n.s < 246) y = Math.min(y, n.y - 2.25 + Math.max(0, n.far - 2.4) * 0.8)
  y = shaped(x, z, y)
  for (const [a, b, h, r] of landings) {
    const d = Math.max(0, Math.hypot(x - a, z - b) - r)
    if (d < 6) y = Math.min(Math.max(y, h - d * 0.8), h + d * 0.8)
  }
  for (const [a, b, r] of kept) y = Math.max(y, old - Math.max(0, Math.hypot(x - a, z - b) - r) * 0.9)
  return y - old
}
const cells = [],
  cuts = []
let last = 0
for (let j = 290; j < 345; j++)
  for (let i = 190; i < 236; i++) {
    const c = []
    let any = false
    // With the first posts of the next square, so that the last ones slope into it.
    for (let b = 0; b < 5; b++)
      for (let a = 0; a < 5; a++) {
        const v = Math.round(put(x0 + (i * 4 + a) * pitch, z0 + (j * 4 + b) * pitch) / step)
        any ||= v !== 0
        if (a < 4 && b < 4) c.push(v || 0)
      }
    if (!any) continue
    const k = j * 1000 + i
    cells.push(k - last)
    last = k
    cuts.push(...c)
  }
// Where one can pass beneath a deck: from the first to the last place with room to stand.
write({ ...bare, stream, bed: { cells, cuts } })
const at = (x, z) => {
  // The raster just made, for the clearance under the decks.
  let k = 0
  for (const [n, d] of cells.entries()) squares.set((k += d), n * 16)
  return at.look(x, z)
}
at.look = (x, z) => {
  const post = (a, b) => {
    const n = squares.get((b >> 2) * 1000 + (a >> 2))
    return n === undefined ? 0 : cuts[n + (b & 3) * 4 + (a & 3)] * step
  }
  const u = (x - x0) / pitch,
    v = (z - z0) / pitch,
    a = Math.floor(u),
    b = Math.floor(v)
  return natural(x, z) + (post(a, b) * (1 - u + a) + post(a + 1, b) * (u - a)) * (1 - v + b) + (post(a, b + 1) * (1 - u + a) + post(a + 1, b + 1) * (u - a)) * (v - b)
}
at(0, 0)
for (const s of strips) {
  if (s.kind !== 'deck') continue
  const open = []
  let from = 0
  for (let i = 1; i < s.p.length; i++) {
    const [a, b, y] = s.p[i - 1],
      [c, d, Y] = s.p[i],
      l = Math.hypot(c - a, d - b)
    for (let t = 0; t < l; t += 0.5) {
      const low = Math.max(...[-1, 0, 1].map((k) => at.look(a + ((c - a) * t) / l - ((d - b) / l) * s.w * k, b + ((d - b) * t) / l + ((c - a) / l) * s.w * k)))
      if (y + ((Y - y) * t) / l - low > 1.95) open.push(from + t)
    }
    from += l
  }
  s.open = open.length ? [tenth(open[0]), tenth(open.at(-1))] : null
  // Pairs of columns six metres apart, none of them where one would wade into it.
  if (s.id === 'boardwalk') {
    const { Strip } = await import('../src/confluencePlan.ts'),
      strip = new Strip({ ...s, p: s.p.flat(), rails: [0, 0] }),
      line = courses[course].flatMap((q, i, l) => {
        const [a, b] = [stream.find(([, k]) => k === i) ?? [0, 0, q.x, q.z], stream.find(([, k]) => k === i + 1) ?? [0, 0, l[i + 1]?.x ?? q.x, l[i + 1]?.z ?? q.z]]
        return Array.from({ length: 10 }, (_, k) => [a[2] + ((b[2] - a[2]) * k) / 10, a[3] + ((b[3] - a[3]) * k) / 10])
      }),
      dry = (t) => [-1, 1].every((e) => { const [x, z] = strip.at(t, e * (s.w - 0.35)); return line.every(([a, b]) => Math.hypot(a - x, b - z) > 0.85) }),
      n = Math.round((s.open[1] - s.open[0]) / 6.2)
    s.columns = []
    for (let k = 0; k < n; k++) {
      const t = s.open[0] + ((k + 0.5) * (s.open[1] - s.open[0])) / n,
        found = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1].map((d) => t + d).find(dry)
      if (found !== undefined) s.columns.push(tenth(found))
    }
    console.log(s.columns.length, 'of', n, 'pairs of columns')
  }
  console.log(s.id, 'open beneath', s.open, 'of', tenth(from))
}
write({
  strips: strips.map(({ id, kind, w, side, rails, open, columns, p }) => ({ id, kind, w, ...(side !== undefined && { side }), rails: rails.map((r) => r ?? 0), ...(open && { open }), ...(columns && { columns }), p: p.flat() })),
  paving,
  terraces,
  walls,
  canopy: canopy.flat(),
  stream,
  bed: { cells, cuts },
})
console.log(cells.length, 'squares', readFileSync(out).length, 'bytes; course', course, 'from', first)
