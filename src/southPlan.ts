import rows from './data/southBuildings.json'
import type { BrazosPlate } from './brazosPairPlan'
import { avenue, inAvenue } from './avenuePlan'
import { setbacks } from './roofPlan'
import { hash } from './mesh'
import type { Building, Point, Road } from './world'

// What stands on each footprint south of the lake that is not modelled by
// hand. pipeline/south_buildings.py compares the City height with the 2017
// lidar roof and infers the kind of building from its size and its street.
const kinds = ['house', 'shed', 'shop', 'flats', 'block'] as const
export type South = { kind: (typeof kinds)[number]; front: number; top: number; relief: number; seed: number }
const table = rows as unknown as Record<string, [number, number, number, number]>
const plans = new Map<string, South>()
export const isSouth = (id: string) => id in table && !setbacks[id]
export function southOf(id: string) {
  const row = table[id]
  if (!row) return
  let plan = plans.get(id)
  if (!plan) {
    const [kind, front, top, relief] = row
    // Relief is the drop from ridge to eave, or -1 where the lidar is no guide.
    plan = { kind: kinds[kind], front, top, relief: relief < 0 ? -1 : relief / 10, seed: hash('south' + id) }
    plans.set(id, plan)
  }
  return plan
}

export function area(p: Point[]) {
  let s = 0
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [X, Z] = p[(i + 1) % p.length]
    s += x * Z - X * z
  }
  return Math.abs(s) / 2
}
export const middle = (p: Point[]): Point => {
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]
}

// Roof levels inside one outline, read off the 2017 lidar: a block in the
// avenue frame and its height above the lake. The rest keeps the main level.
type Step = [u0: number, v0: number, u1: number, v1: number, top: number]
export const steps: Record<string, { rest: number; parts: Step[] }> = {
  '529620': { rest: 33.6, parts: [[-104, 1886, -81, 1911, 36.1], [-136, 1925, -120, 1962, 22]] },
  '356751': { rest: 20.6, parts: [[-722, 2025, -648, 2057, 43.9], [-660, 2060, -640, 2100, 16.4]] },
  '466230': { rest: 10.1, parts: [[-110, 2140, -77, 2190, 25.6]] },
  '699463': { rest: 15.3, parts: [[-90, 1766, -45, 1830, 19.5]] },
  '626486': { rest: 28.7, parts: [[-314, 1768, -295, 1784, 10.4], [-311, 1814, -300, 1840, 10.4]] },
  '588262': { rest: 30.6, parts: [[366, 2170, 410, 2215, 16.2], [372, 2215, 410, 2262, 16.4], [360, 2250, 400, 2284, 16.4], [330, 2284, 380, 2310, 16.4], [342, 2212, 356, 2232, 9.3]] },
}
// Keep the part of an outline on one side of a line in the avenue frame.
function clip(p: Point[], k: 0 | 1, at: number, above: boolean) {
  const out: Point[] = []
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length],
      s = above ? a[k] - at : at - a[k],
      t = above ? b[k] - at : at - b[k]
    if (s >= 0) out.push(a)
    if (s > 0 !== t > 0 && s !== t) {
      const f = s / (s - t)
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])
    }
  })
  return out
}
export function southPlates(b: Building): BrazosPlate[] {
  const plan = southOf(b.id)
  if (!plan) return []
  const cut = steps[b.id]
  if (!cut) return [[b.p, null, plan.top]]
  // The low part fills the whole outline; taller blocks stand in it. Where
  // the main level is the higher one it is trimmed around the low courts.
  const ring = b.p.map((q) => inAvenue(...q))
  const out: BrazosPlate[] = []
  let rest = [ring]
  for (const [u0, v0, u1, v1, top] of cut.parts) {
    const part = clip(clip(clip(clip(ring, 0, u0, true), 0, u1, false), 1, v0, true), 1, v1, false)
    if (part.length < 3) continue
    out.push([part.map((q) => avenue(...q)), null, top])
    if (top > cut.rest) continue
    rest = rest.flatMap((r) => {
      const mid = clip(clip(r, 0, u0, true), 0, u1, false)
      return [clip(r, 0, u0, false), clip(r, 0, u1, true), clip(mid, 1, v0, false), clip(mid, 1, v1, true)]
    })
  }
  for (const r of rest) if (r.length > 2 && area(r) > 3) out.push([r.map((q) => avenue(...q)), null, cut.rest])
  return out
}

// Streets of houses: no centre stripe, and a lamp on one side only.
const through = /CONGRESS|S 1ST|LAMAR|RIVERSIDE|BARTON SPRINGS|IH 35|ACADEMY|MUSIC|OLTORF|ANNIE|MONROE|RAMP|SVRD|CESAR|FESTIVAL/
export function quietStreet(r: Road) {
  if (r.foot || r.bridge != null || !r.name || through.test(r.name)) return false
  const z = (r.p[0][1] + r.p[r.p.length - 1][1]) / 2,
    x = (r.p[0][0] + r.p[r.p.length - 1][0]) / 2
  return z > 2080 + Math.max(0, x + 300) * 0.8 && x < 480
}
