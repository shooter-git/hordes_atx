import type { Planting } from './trees'
import { avenue } from './avenuePlan'
import { along } from './secondStreet'
import type { Fixture } from './furniture'
import type { Batch, V } from './mesh'
import layout from './data/firstStreet.json'

type Height = (x: number, z: number) => number
const a = 0.306
export const gatewaySites: [Fixture['kind'], number, number, number, ...number[]][] = []
for (const group of [layout.benchWest, layout.benchEast]) {
  group.forEach(([u, v], i) => gatewaySites.push(['bench', u, v, a + (i % 2 ? Math.PI : 0), 4, 1, 2]))
}
for (const [u, v] of [...layout.rackEast, ...layout.rackWest]) gatewaySites.push(['rack', u, v, a])
for (const [u, v] of layout.bins) gatewaySites.push(['bin', u, v - 0.41, a], ['bin', u, v + 0.41, a])
// Four silver hoops and paired corner cans in the residential frontage photos.
for (let i = 0; i < 4; i++) gatewaySites.push(['rack', -157.09 + 1.18 * i, 1226.78, a + Math.PI / 2])
gatewaySites.push(['bin', -159.66, 1226.85, a], ['bin', -164.76, 1231.45, a])
// The older tree inventory omits these six forecourt wells.
export const gatewayCanopy = [
  [-63.1, 1261.5, 6.63, 2.15],
  [-66.7, 1267.6, 6.14, 2.21],
  [-64.9, 1265.3, 5.84, 2.04],
  [-64.9, 1280.7, 5.87, 1.82],
  [-68.2, 1280.6, 6.13, 2.01],
  [-62.5, 1283.7, 6.73, 2.08],
].map(([u, v, h, r]) => [...avenue(u, v), h, r, 0] as [number, number, number, number, number])

// The transit inventory lists a pole, with no shelter at this stop.
gatewaySites.push(['stop', 82.55, 1337.93, a - Math.PI], ['bin', 80.65, 1337.61, a])
export const gatewayDocks = Array.from({ length: 23 }, (_, i) => {
  const u = -98.55 + i * 0.915
  return [u, 1351.22 + (u + 88) * 0.026 + Math.max(0, u + 82) * 0.11] as const
})
export function gatewayWalk(g: Batch, ground: Height, planting?: Planting) {
  function pt(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + h, z]
  }
  const clay = 0x9b826b
  for (const s of [-1, 1]) {
    // Leave open pads around the facing seats and street light bases.
    const benches = s < 0 ? layout.benchWest : layout.benchEast
    const lamps = s < 0 ? layout.lampWest : layout.lampEast
    const line = s < 0 ? layout.trackWest : layout.trackEast
    for (let j = 0; j < 143; j++) {
      if (s > 0 && j < 2) continue
      const v = 1236.8 + j * 0.5,
        V = v + 0.5
      if (benches.some(([, b]) => Math.abs(b - v - 0.25) < 1.94)) continue
      const edges = (t: number) => {
        const w = 4.26 - 2.28 * Math.max(0, Math.min(1, (t - 1256) / 10))
        const x =
          s < 0 ? Math.min(-47.94, along(line, t) - 1.21) : Math.max(-29.34, along(line, t) + 1.21)
        return s < 0 ? [x - w, x] : [x, x + w]
      }
      const [l, r] = edges(v),
        [L, R] = edges(V)
      function band(k: number, w: number, c: number, y: number) {
        g.quad(
          pt(l + (r - l) * k, v, y),
          pt(L + (R - L) * k, V, y),
          pt(L + (R - L) * w, V, y),
          pt(l + (r - l) * w, v, y),
          c
        )
      }
      band(0, 1, 0x584337, 0.18)
      band(0, 0.035, clay, 0.19)
      band(0.965, 1, clay, 0.19)
      if (j % 2) continue
      // Clumps of grasses and low shrubs follow the sloping planted edge.
      for (let k = 0; k < (r - l > 3 ? 3 : 2); k++) {
        const n = (3 * j + 5 * k) % 7
        const x = l + ((r - l) * (k + 0.5)) / (r - l > 3 ? 3 : 2) + 0.117 * Math.sin(j * 7 + k)
        const z = v + 0.41 + 0.116 * Math.sin(j + 4 * k)
        if (lamps.some(([a, b]) => Math.hypot(x - a, z - b) < 0.82)) continue
        planting?.shrub(pt(x, z, 0.174), 0.37 + n * 0.021, 0.33 + n * 0.058)
        if (n % 3 === 1) {
          for (let i = 0; i < 6; i++) {
            const t = i * 2.4 + 0.11 * j,
              d = 0.17 + 0.082 * Math.sin(5 * i)
            const m = x + Math.cos(t) * d,
              b = z + Math.sin(t) * d
            g.quad(
              pt(x - 0.045, z, 0.25),
              pt(m - 0.016, b, 0.59),
              pt(m + 0.016, b, 0.58),
              pt(x + 0.045, z, 0.25),
              0x899553
            )
          }
        }
      }
    }
  }
}
