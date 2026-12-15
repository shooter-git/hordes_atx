// Pfluger Pedestrian Bridge, in metres. Each point is [east, south, above lake, full deck width].
// Plan anchors and connectivity: City of Austin trail OBJECTIDs below. Cross-checked
// against © OpenStreetMap contributors (ODbL), ways 238575801, 1513606533,
// 27401207, 127249123, 1274242597, 131234491, 922194707, 1274242596,
// 131234492, 131234490, 1516623066 and 1516691723.
// Deck sections fitted to USGS 3DEP 2017 tiles 3097424d4 and 3097424d2.
// Widths are estimates between outer edges, including the flared landings.
type Point = [number, number, number, number]
type Junction = [number, number, number]
export type Track = { id: string; points: Point[] }

const southJoin: Junction = [-1553.7, 1064.6, 8.89]
const northSplit: Junction = [-1507.4, 998.4, 9.49]
const westTie: Junction = [-1493, 959.5, 9.98]
const stairHead: Junction = [-1483.5, 963.8, 10.05]
const eastEnd: Junction = [-1477.4, 967.2, 10.03]

// Interpolate in plan only. Keep surveyed stations, grades and widths exact.
// Unit tangents keep short approaches independent of the long straight spans.
function bend(stations: Point[]): Point[] {
  const last = stations.length - 1
  const headings = stations.map((_, i) => {
    const a = stations[Math.max(0, i - 1)]
    const b = stations[Math.min(last, i + 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  const points = [stations[0]]
  for (let i = 1; i <= last; i++) {
    const [x, z, y, w] = stations[i - 1]
    const [bx, bz, by, bw] = stations[i]
    const d = Math.hypot(bx - x, bz - z)
    const count = Math.ceil(d / 2.5)
    for (let j = 1; j < count; j++) {
      const t = j / count
      const s = t * t * (3 - 2 * t)
      const a = d * t * (1 - t) ** 2
      const b = d * t * t * (t - 1)
      points.push([
        x + s * (bx - x) + a * Math.cos(headings[i - 1]) + b * Math.cos(headings[i]),
        z + s * (bz - z) + a * Math.sin(headings[i - 1]) + b * Math.sin(headings[i]),
        y + t * (by - y),
        w + t * (bw - w),
      ])
    }
    points.push(stations[i])
  }
  return points
}

// 1065, southwest approach through the central overlooks and over W Cesar Chavez.
const main = bend([
  [-1628.8, 1113.9, 8.13, 7],
  [-1622, 1113.1, 8.14, 7],
  [-1618.6, 1111.9, 8.15, 6.8],
  [-1614.5, 1109.1, 8.27, 6.7],
  [-1610.1, 1106.6, 8.36, 6.7],
  [-1601.4, 1101.5, 8.42, 6.7],
  [-1597.3, 1098.6, 8.47, 6.7],
  [-1588.9, 1093.2, 8.54, 6.7],
  [-1580.8, 1087.1, 8.6, 6.7],
  [-1576.9, 1084, 8.64, 6.7],
  [-1569.1, 1077.7, 8.71, 6.7],
  [-1565.5, 1074.1, 8.75, 7],
  [-1560, 1069.5, 8.81, 8.5],
  [...southJoin, 10.9],
  [-1551, 1059.8, 8.92, 8.5],
  [-1548.6, 1055.4, 8.95, 7],
  [-1545.7, 1051.8, 9.01, 10.2],
  [-1541.9, 1047.6, 9.04, 10.7],
  [-1536.7, 1039.8, 9.11, 12.5],
  [-1533.9, 1035.5, 9.15, 13],
  [-1530.7, 1031.6, 9.18, 13],
  [-1524.8, 1023.5, 9.27, 11.8],
  [-1518.3, 1015.2, 9.36, 10.3],
  [-1513.5, 1006.6, 9.44, 9.5],
  [-1509.8, 1003, 9.46, 9.3],
  [...northSplit, 9.5],
  [-1504.6, 991.7, 9.55, 6.8],
  [-1500.9, 981.4, 9.64, 6.1],
  [-1496.9, 969.9, 9.8, 6.1],
  [...westTie, 6.1],
  [-1491, 950.6, 10.08, 4.4],
  [-1489.7, 943.7, 10.17, 4.4],
  [-1486.7, 935.6, 10.25, 4.4],
  [-1482.7, 927.8, 10.1, 4.4],
  [-1478.1, 918.9, 9.62, 4.4],
  [-1471.1, 905.6, 8.87, 4.4],
  [-1468.6, 901.3, 8.62, 4.4],
  [-1463.8, 892.5, 8.11, 4.4],
  [-1457.2, 879.1, 7.36, 4.4],
  [-1451.4, 865.3, 6.64, 4.4],
])

// 947, southeast approach.
const south = bend([
  [-1574.1, 1134.7, 6.7, 5.8],
  [-1572.5, 1121.8, 6.94, 5.8],
  [-1570.5, 1117.1, 7.16, 5.8],
  [-1569.1, 1112.3, 7.4, 5.8],
  [-1566.9, 1102.6, 7.87, 6.7],
  [-1565.1, 1097.9, 8.11, 6.7],
  [-1563.8, 1093.1, 8.35, 6.7],
  [-1562.1, 1088.4, 8.54, 6.7],
  [-1560.6, 1082.4, 8.69, 6.7],
  [-1558.5, 1076.5, 8.8, 6.7],
  [-1556.8, 1071.2, 8.84, 6.2],
  [...southJoin, 6.4],
])

// 1168 and 922 meet at the spiral entrance.
const east = bend([
  [...northSplit, 7.7],
  [-1499, 989.2, 9.58, 7.7],
  [-1495.2, 986, 9.61, 7.7],
  [-1491.5, 982.6, 9.68, 7.7],
  [-1484, 976.2, 9.83, 7.7],
  [-1480.1, 973, 9.9, 7.6],
  [-1478.1, 970.4, 9.96, 9],
  [...eastEnd, 10],
])
const tie = bend([
  [...westTie, 5.1],
  [-1487.4, 961.4, 10.04, 5.1],
  [...stairHead, 5.1],
  [...eastEnd, 5.1],
])

// 755, decreasing angle. Extend the measured 3.36 m pitch through the lower
// turn obscured by the upper deck, then head west under 1065 to trail 921.
const spiral: Point[] = [
  [...eastEnd, 6],
  [-1475, 964.7, 10.02, 4.6],
  [-1473, 962.9, 10, 3.8],
  [-1470, 961.25, 9.87, 3.65],
  [-1467, 959.2, 9.73, 3.65],
]
for (let degrees = 55; degrees >= -493; degrees -= 4) {
  const angle = (degrees * Math.PI) / 180
  spiral.push([
    -1473.33 + 12.3 * Math.cos(angle),
    948.36 + 12.3 * Math.sin(angle),
    9.16789 + 0.00933241 * degrees,
    3.65,
  ])
}
spiral.push(
  [-1482.9, 939.96, 4.48, 3.65],
  [-1484.2, 940.1, 4.4, 3.65],
  [-1486.7, 939.8, 4.29, 3.65],
  [-1490.6, 939, 4.15, 3.65],
  [-1496.4, 937.5, 3.96, 3.65]
)

// 1009, coordinates along and across the flights. Each inclined segment is
// one flight. The third flight passes below the tie, the foot below 755.
function step(s: number, d: number, y: number): Point {
  return [-1485.2 - 0.593 * s + 0.805 * d, 962.2 + 0.805 * s + 0.593 * d, y, 2.9]
}
const stairs: Point[] = [[...stairHead, 2.9], step(3.1, 2.5, 10.05), step(7.65, 2.5, 7.98)]
for (let i = 1; i <= 12; i++) {
  const turn = (Math.PI * i) / 12
  stairs.push(step(7.65 + 1.675 * Math.sin(turn), 0.825 + 1.675 * Math.cos(turn), 7.98))
}
stairs.push(
  step(2.9, -0.85, 5.62),
  step(0.4, -0.85, 5.62),
  step(-6.3, -0.85, 2.7),
  step(-8.2, -0.85, 2.7),
  [-1479.8, 949.6, 2.7, 2.9]
)

export const pfluger: Track[] = [
  { id: 'main', points: main },
  { id: 'south', points: south },
  { id: 'east', points: east },
  { id: 'tie', points: tie },
  { id: 'spiral', points: spiral },
  { id: 'stairs', points: stairs },
]
