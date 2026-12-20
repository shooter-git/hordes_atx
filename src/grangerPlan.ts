import { avenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const houghton = '547879',
  annex = '611501',
  nedGranger = '732497'
export function isGranger(id: string) {
  return id === houghton || id === annex || id === nedGranger
}
function mix(p: Point, q: Point, t: number): Point {
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]
}
function roof(u: number, v: number, U: number, V: number, y: number, Y: number): Plates[number] {
  return [[avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], y, Y]
}

export function grangerPlates(b: Building): Plates {
  const p = b.p
  if (b.id === houghton) {
    const core = [p[7], p[4], p[5], p[6]]
    // Quantize the slope for gameplay and baked shadows only. A single
    // continuous slate surface joins the eave and high deck in the mesh.
    const ring = (t: number) =>
      core.map((a, i) =>
        mix(mix(a, core[i ^ 1], 0.15 * t), mix(core[i ^ 3], core[i ^ 2], 0.15 * t), 0.119 * t)
      )
    return [
      [p, null, 40.6],
      [core, 40.6, 42.32],
      [ring(0.16), 42.32, 43.26],
      [ring(0.5), 43.26, 44.2],
      [ring(1), 44.2, 45.13],
      roof(-363.61, 165.49, -362.35, 166.75, 45.13, 47.02),
    ]
  }
  if (b.id === annex) {
    const north = mix(p[1], p[0], 0.31),
      south = mix(p[2], p[3], 0.31)
    return [
      [[north, p[1], p[2], south], null, 48.6],
      [[p[0], north, south, p[3]], null, 48.81],
      roof(-352.99, 159.49, -352.69, 169.68, 48.81, 49.79),
    ]
  }
  if (b.id === nedGranger) {
    const cut = mix(p[2], p[3], 0.664)
    return [
      [[p[0], p[1], p[2], cut, p[5]], null, 53.56],
      [[p[5], cut, p[3], p[4]], null, 44.54],
      roof(-355.7, 176.78, -346.3, 182.02, 53.56, 57.8),
      roof(-343.2, 182.7, -337.8, 187.4, 53.56, 57.6),
      roof(-352.25, 211.6, -347.12, 219.1, 53.56, 58.03),
      roof(-331.6, 197.5, -324.7, 203.6, 44.54, 47.4),
      roof(-321, 222, -318.1, 224.5, 44.54, 47.28),
    ]
  }
  return []
}
