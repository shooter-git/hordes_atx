import type { Batch, V } from './mesh'
import type { Road, Point } from './world'

// City sidewalk DRIVEWAY crossings projected onto each road's first segment.
// These measure along-road spans and offsets to the walk, not private drives.
// See docs/south-congress.md for IDs, source and inference boundaries.
type Drive = { id: number; start: number; end: number; side: number; near: number; far: number }
function crossing(id: number, start: number, end: number, a: number, b: number): Drive {
  return { id, start, end, side: Math.sign(a), near: Math.abs(a), far: Math.abs(b) }
}
function link(start: Point, end: Point, drives: Drive[]) {
  const dx = end[0] - start[0],
    dz = end[1] - start[1],
    l = Math.hypot(dx, dz)
  return { start, end, drives, u: dx / l, v: dz / l }
}
const links = [
  link(
    [-591.5, 1729.4],
    [-662.1, 1947.8],
    [
      crossing(180465933, 55.121, 67.422, 17.398, 17.381),
      crossing(180344937, 85.29, 97.024, 17.377, 17.491),
      crossing(180467501, 114.354, 122.861, 17.523, 17.541),
      crossing(180344957, 137.787, 146.709, 17.532, 17.893),
      crossing(180502824, 200.211, 212.227, 17.217, 17.108),
      crossing(180478154, 67.294, 78.522, -14.084, -14.028),
      crossing(180344816, 119.271, 127.812, -15.568, -15.33),
      crossing(180558517, 135.284, 143.189, -14.386, -14.458),
    ]
  ),
  link(
    [-662.1, 1947.8],
    [-709.6, 2090.2],
    [
      crossing(180477887, 37.185, 50.118, 18.412, 17.877),
      crossing(180469048, 38.615, 52.845, -15.898, -16.844),
    ]
  ),
]
const same = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1]
const depth = (drive: Drive, t: number) =>
  drive.near + ((drive.far - drive.near) * (t - drive.start)) / (drive.end - drive.start)
export function driveways(r: Road, i: number): Drive[] {
  if (r.name !== 'S CONGRESS AVE' || r.w !== 19 || r.bridge != null || r.foot || i !== 1) return []
  return links.find((l) => same(r.p[0], l.start) && same(r.p[1], l.end))?.drives ?? []
}

// Reserve the approach plus a small buffer for light posts and planting beds.
export function isDrive(x: number, z: number, margin = 0) {
  if (x < -710 - margin || x > -566 + margin || z < 1770 - margin || z > 2010 + margin) return false
  for (const { start, u, v, drives } of links) {
    const a = x - start[0],
      b = z - start[1],
      t = a * u + b * v,
      d = a * v - b * u
    for (const drive of drives) {
      if (t < drive.start - margin || t > drive.end + margin) continue
      if (d * drive.side >= 9.5 - margin && d * drive.side <= depth(drive, t) + margin) return true
    }
  }
  return false
}

type Sample = (along: number, side: number, raise: number) => V
// Subdivide the slope so it follows the DEM and meets the mapped sidewalk.
// The toe overlaps the sidewalk slightly. Never extend to the property line.
export function apron(batch: Batch, drive: Drive, a: number, b: number, p: Sample) {
  const height = (d: number) => 0.092 - 0.024 * Math.min(1, d / 1.8)
  // A narrow lip, the dropped curb and four equal spans out to the walk.
  function offset(t: number, band: number) {
    if (band < 2) return band * 0.32
    const toe = depth(drive, t) - 9.5 - 0.45
    return 1.3 + (toe - 1.3) * ((band - 2) / 4)
  }
  for (let i = 1; i <= 6; i++) {
    const base = batch.pos.length / 3
    for (const t of [a, b])
      for (const band of [i - 1, i]) {
        const d = offset(t, band)
        batch.vertex(...p(t, d, height(d)), i === 1 ? 0x988e7e : 0xbdb39f, t, d)
      }
    batch.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
  }
}

// Match only the specific eastern approach with the measured walk imbalance.
export function isRiverside(r: Road) {
  return (
    r.name === 'E RIVERSIDE DR' &&
    r.w === 16 &&
    !r.foot &&
    r.bridge == null &&
    same(r.p[0], [-662.1, 1947.8]) &&
    r.p.some((p) => same(p, [-541.7, 2085]))
  )
}
