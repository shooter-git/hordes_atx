import { riverGround } from './riverGrade'
import { creekGround } from './creekSpans'
import { firstLocal } from './firstPlan'
import { byFirst, firstGround } from './firstGrade'
export { byFirst } from './firstGrade'
import { pfluger } from './pflugerPlan'
import type { Road } from './world'

export function byPfluger(x: number, z: number) {
  return x >= -1642 && x <= -1438 && z >= 852 && z <= 1147
}
export function underLamar(x: number, z: number) {
  return (
    (x >= -1646 && x <= -1609 && z >= 1064 && z <= 1094) ||
    (x >= -1596 && x <= -1544 && z >= 899 && z <= 932)
  )
}
// City split its spiral where two different levels meet in plan. Keep
// those source lines for reference, rendering the continuous ramp once.
const oldStarts = new Set([
  '-1479.6,966.8',
  '-1484.2,939.4',
  '-1511.2,998.1',
  '-1574.1,1134.7',
  '-1485.2,962.2',
])
export function replacedSpan(road: Road) {
  return (
    (road.name === 'Pfluger Bridge' && road.bridge !== undefined) ||
    (road.name === 'Ann and Roy Butler Hike and Bike Trail' && oldStarts.has(String(road.p[0])))
  )
}
type Section = {
  x: number
  z: number
  h: number
  u: number
  v: number
  delta: number
  width: number
  taper: number
  length2: number
}
const cells = new Map<number, Section[]>()
const key = (x: number, z: number) => Math.floor(x / 8) * 4096 + Math.floor(z / 8)
for (const { points } of pfluger)
  for (let j = 1; j < points.length; j++) {
    const [x, z, h, width] = points[j - 1],
      [a, b, y, w] = points[j]
    const u = a - x,
      v = b - z,
      length2 = u * u + v * v
    if (length2 < 1e-7) continue
    const segment = { x, z, h, u, v, delta: y - h, width, taper: w - width, length2 }
    const r = Math.max(width, w) / 2 + 0.05
    for (let i = Math.floor((Math.min(x, a) - r) / 8); i <= Math.floor((Math.max(x, a) + r) / 8); i++) {
      for (let k = Math.floor((Math.min(z, b) - r) / 8); k <= Math.floor((Math.max(z, b) + r) / 8); k++) {
        const id = i * 4096 + k
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id)!.push(segment)
      }
    }
  }
// Walkers carry their previous foot level through each intersection. The
// nearest centerline within that layer resolves curved and stair joins.
// A camera without a foot level sees the topmost available surface.
export function pflugerDeck(x: number, z: number, level?: number) {
  const available = cells.get(key(x, z))
  if (!available) return
  let deck: number | undefined,
    score = Infinity
  for (const s of available) {
    const dx = x - s.x,
      dz = z - s.z
    const t = Math.max(0, Math.min(1, (dx * s.u + dz * s.v) / s.length2))
    const d2 = (dx - s.u * t) ** 2 + (dz - s.v * t) ** 2
    if (d2 > ((s.width + s.taper * t) / 2 - 0.075) ** 2) continue
    const y = s.h + s.delta * t
    if (level === undefined) {
      if (deck === undefined || y > deck) deck = y
      continue
    }
    const diff = level - y
    if (diff < -0.73 || diff > 1.32) continue
    const cost = d2 + diff * diff * 2
    if (cost < score) {
      score = cost
      deck = y
    }
  }
  return deck
}

// Lower Butler trail and the dry landings, independent of the decks.
// Grade anchors use USGS TX Central B1 ground returns (see survey notes).
const anchors = [
  [-1628.8, 1113.9, 8.13, 6.3, 12],
  [-1574.1, 1134.7, 6.7, 4.2, 10],
  [-1451.4, 865.3, 6.64, 4.2, 12],
  [-1496.4, 937.5, 3.96, 3.7, 8.2],
  [-1479.8, 949.6, 2.7, 3.5, 7.2],
] as const
export const creekPatches = [
  [290, 1140, 370, 1200],
  [-1040, 800, -950, 870],
  [-1040, 710, -960, 770],
  [-1480, 1180, -1390, 1260],
  [-1080, -720, -1000, -670],
] as const
export function nearCreek(x: number, z: number) {
  if (z < -710 || z > 1230 || x < -1460 || x > 360) return false
  for (const [left, top, right, bottom] of creekPatches)
    if (x >= left && x <= right && z >= top && z <= bottom) return true
  return false
}
export function lowerGrade(x: number, z: number, bare: number) {
  bare = riverGround(x, z, bare)
  if (x > -30 && x < -19 && z > 1570 && z < 1581) {
    const r = Math.hypot(x + 24.76, z - 1575.21)
    bare += (7.04 - bare) * Math.min(1, Math.max(0, (5 - r) / 3))
  }
  if (nearCreek(x, z)) bare = creekGround(x, z, bare)
  if (byFirst(x, z)) {
    bare = firstGround(x, z, bare)
    if (z < 1270) {
      const { s, d } = firstLocal(x, z)
      if (s <= -17.8 && Math.abs(d) < 24) return bare
      return profile(x, z, bare, northFirst)
    }
    if (z > 1436) return bare
    const t = Math.min(
      1,
      Math.max(0, ((x + 787.8) * -29.9 + (z - 1422.8) * -15.1) / (29.9 ** 2 + 15.1 ** 2))
    )
    const d = Math.hypot(x + 787.8 + 29.9 * t, z - 1422.8 + 15.1 * t)
    const w = Math.max(0, Math.min(1, (6 - d) / 3.9))
    return bare + (1.67 + 0.06 * t - bare) * w
  }
  if (!byPfluger(x, z) && !underLamar(x, z)) return bare
  if (z > 890 && z < 947 && x < -1512) bare = profile(x, z, bare, northBank)
  if (z > 1065 && z < 1140 && x < -1536) bare = profile(x, z, bare, southBank)
  if (x > -1505 && x < -1481 && z > 941 && z < 954) {
    const t = Math.min(1, Math.max(0, (x + 1499.6) / 12.8))
    const d = Math.hypot(x + 1499.6 - 12.8 * t, z - 946.5 - 2.5 * t)
    bare += (2.19 + 0.48 * t - bare) * Math.max(0, Math.min(1, (5 - d) / 3))
  }
  for (const [a, b, h, r, end] of anchors) {
    if (Math.abs(x - a) >= end || Math.abs(z - b) >= end) continue
    const w = Math.max(0, Math.min(1, (end - Math.hypot(x - a, z - b)) / (end - r)))
    if (w > 0) return bare + (h - bare) * w
  }
  return bare
}

// The ground below the two ends of Lamar is obscured by the deck.
// Interpolate across each shadow using bordering class 2 returns.
// Elevations relative to the game lake (130.4204 m NAVD88).
const northFirst = [
  [-814.5, 1183.6, 2.34],
  [-789.5, 1192, 2.03],
  [-781.9, 1195.3, 2],
  [-767.7, 1202.8, 2.11],
  [-760.7, 1206.1, 2.13],
  [-750.37, 1209.87, 2.17],
  [-721, 1220.6, 2.23],
  [-715.6, 1221.9, 2.24],
  [-710.1, 1222.7, 2.27],
  [-704.6, 1223, 2.29],
  [-699, 1222.6, 2.36],
  [-692.4, 1221.8, 2.47],
  [-685.7, 1221.6, 2.59],
  [-679, 1222.2, 2.71],
  [-672.4, 1223.4, 2.79],
  [-649.8, 1230.5, 3.2],
]
const northBank = [
  [-1600, 905.7, 1.56],
  [-1592.8, 908.4, 1.58],
  [-1580.2, 911.8, 1.59],
  [-1575.1, 913.5, 1.46],
  [-1570.1, 915.6, 1.42],
  [-1563.18, 919.1, 1.37],
  [-1561.35, 921, 1.4],
  [-1552.1, 925.1, 1.45],
  [-1547.6, 927, 1.46],
  [-1542.8, 929.1, 1.62],
  [-1534, 934.1, 1.6],
  [-1529.7, 936, 1.58],
  [-1519.97, 939.37, 1.59],
]
const southBank = [
  [-1637, 1071.7, 0.76],
  [-1625.9, 1076.1, 0.81],
  [-1618.7, 1080.5, 0.84],
  [-1615.5, 1083.4, 1.01],
  [-1608.2, 1091, 1.5],
  [-1603.6, 1095, 1.92],
  [-1598.6, 1098.3, 2.14],
  [-1584.1, 1106.1, 2.83],
  [-1577.4, 1110.3, 3.02],
  [-1559.7, 1122.7, 3.55],
  [-1552.2, 1127.2, 3.88],
  [-1544.5, 1131.2, 4.32],
]
function profile(x: number, z: number, bare: number, points: number[][]) {
  let best = 49,
    height = bare
  for (let i = 1; i < points.length; i++) {
    const [a, b, y] = points[i - 1],
      [A, B, Y] = points[i]
    const dx = A - a,
      dz = B - b
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    const d = (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2
    if (d < best) {
      best = d
      height = y + (Y - y) * t
    }
  }
  return bare + (height - bare) * Math.min(1, (7 - Math.sqrt(best)) / 4.35)
}

// Old saves may put someone on the old flat water crossing beside the
// revised alignment. Reproject to the nearest centerline once on load.
const previousTracks: Record<string, string> = {
  '-1511.2,998.1': 'east',
  '-1479.6,966.8': 'tie',
  '-1574.1,1134.7': 'south',
  '-1485.2,962.2': 'stairs',
}
export function recoverSpan(x: number, z: number, y: number, road?: Road) {
  const branch = y >= 7.8 ? 'main' : road && previousTracks[String(road.p[0])]
  let best = 9 * 9,
    point
  for (const { points, id } of pfluger) {
    if (branch && branch !== id) continue
    for (let i = 1; i < points.length; i++) {
      const [a, b, h] = points[i - 1],
        [A, B, H] = points[i]
      const dx = A - a,
        dz = B - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      const d = (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2
      if (d < best) {
        best = d
        point = { x: a + t * dx, z: b + t * dz, y: h + (H - h) * t }
      }
    }
  }
  if (!point) return
  const jump = Math.min(1.1, Math.max(0, y - (y >= 7.8 ? 7.8 : 2)))
  const standing = pflugerDeck(x, z, point.y)
  return standing === undefined ? { ...point, y: point.y + jump } : { x, z, y: standing + jump }
}
