import type { Road } from './world'

/** The lanes of Congress from Third to Eleventh, measured on the City's aerial of 2025. */
const lane = 3.02
/**
 * Lane width, and the strip between two white lines that keeps the bicycles
 * apart. Below Seventh a single line does.
 */
export function avenueLanes(r: Road) {
  if (r.name !== 'CONGRESS AVE' || r.w !== 20 || r.bridge != null || r.p.length !== 2) return
  const z = r.p[0][1]
  if (z > 1100 || z < 300) return
  return { lane, buffer: z < 700 ? 0.68 : 0 }
}
