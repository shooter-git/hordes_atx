import type { Road } from './world'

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
