import type { Building, Point } from './world'

export const mansionId = '465443',
  carriageId = '466471'
export function isLavacaRow(id: string) {
  return id === mansionId || id === carriageId
}
function along(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

// Retain the entire City outline at grade. The broad eaves supply the
// occluders, with sloping roofs and cornices drawn over those levels.
export function lavacaRowPlates(b: Building): [Point[], number | null, number][] {
  const p = b.p
  if (b.id === carriageId)
    return [
      [[p[0], p[1], p[2], ...p.slice(7)], null, 40.06],
      [p.slice(2, 8), null, 43.45],
    ]
  if (b.id !== mansionId) return []
  const rear = along(p[16], p[17], 0.251),
    split = along(p[12], p[13], 0.678)
  return [
    [[p[0], p[1], rear, p[17]], null, 48.26],
    [[p[1], p[2], p[3], split, ...p.slice(13, 17), rear], null, 48.03],
    [[...p.slice(3, 9), p[11], p[12], split], null, 46.86],
    [p.slice(8, 12), null, 42.03],
  ]
}
