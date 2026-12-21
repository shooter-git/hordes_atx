import type { Road, Point } from './world'

// Keep graph keys intact for street selection and wayfinding. The circle
// sheet covers these four ends, out to just beyond the splitter tips.
export function westEighthBounds(r: Road) {
  if (r.p.length !== 2 || r.foot || r.bridge != null) return
  const [[x, z], [a, b]] = r.p
  const rio = r.name === 'RIO GRANDE ST'
  if (!rio && r.name !== 'W 8TH ST') return
  const starts = x === -848.2 && z === 320.9
  if (!starts && (a !== -848.2 || b !== 320.9)) return
  const length = Math.hypot(a - x, b - z)
  return starts
    ? { start: rio ? 25 : 19.4, end: length }
    : { start: 0, end: length - (rio ? 20.7 : 21.6) }
}

// Vehicle placement follows the original line and heading out on each
// street, but stops a vehicle length before the longest splitter island.
// Free driving still uses the full, continuous circulatory carriageway.
export function westEighthLane(road: Road) {
  const bounds = westEighthBounds(road)
  if (!bounds) return
  const [a, b] = road.p
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const t = bounds.start ? 31 / length : 1 - 31 / length
  const point: Point = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
  const lane = bounds.start ? [point, b] : [a, point]
  return a[1] > b[1] ? lane : lane.reverse()
}
