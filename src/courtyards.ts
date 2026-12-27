import { courts, within } from './uptownPlan'
import type { Point } from './world'

// Every opening that its own building closes on all sides, with the box round it.
// Nobody walks into one, but a parachute, an aircraft or a jump from the roof may
// end there.
export const openings = Object.values(courts).flatMap(({ t = [], own = [] }) => [...t, ...own].flatMap(([, , ...holes]) => holes as Point[][]))
const closed = openings.map((p) => {
  const [xs, zs] = [p.map((a) => a[0]), p.map((a) => a[1])]
  return { p, x: Math.min(...xs), X: Math.max(...xs), z: Math.min(...zs), Z: Math.max(...zs) }
})

export const inCourt = (x: number, z: number) =>
  closed.some((c) => x > c.x && x < c.X && z > c.z && z < c.Z && within(x, z, c.p))
