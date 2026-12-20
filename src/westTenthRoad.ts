import type { Road } from './world'

// Keep the four City graph endpoints. Inside these cuts the continuous
// roundabout sheet owns the asphalt and curbs, including the splitter noses.
export function westTenthBounds(r: Road) {
  if (r.p.length !== 2 || r.foot || r.bridge != null) return
  const [[x, z], [a, b]] = r.p
  const rio = r.name === 'RIO GRANDE ST'
  if (!rio && r.name !== 'W 10TH ST') return
  const starts = x === -785.4 && z === 112.9
  if (!starts && (a !== -785.4 || b !== 112.9)) return
  const length = Math.hypot(a - x, b - z)
  return starts
    ? { start: rio ? 26.68 : 22.34, end: length }
    : { start: 0, end: length - (rio ? 25.46 : 30.75) }
}
