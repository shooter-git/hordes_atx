import { Group, type Material } from 'three'
import type { Ground } from './lavacaDetails'
import { Batch } from './mesh'
import { stationFar, stationNear, ties } from './railArt'
import { Scenery } from './scenery'
import { digFar, digNear } from './worksArt'
import { inSite } from './worksPlan'

// The convention center's dig, Downtown Station and the Red Line, drawn as one
// comes near: the ground, the wall and the big things first, the rest close by.
const beyond = (u: number, v: number, [a, b, A, B]: number[]) => Math.hypot(Math.max(a - u, 0, u - A), Math.max(b - v, 0, v - B))
const dig = [-100, -164, 124, 168],
  line = [90, -172, 452, -142]
/** How far all of it is seen, and the small things of it, from Low to Ultra. */
const far = [620, 900, 1300, 1800],
  near = [70, 110, 160, 210]
export class ConventionSite extends Group {
  private parts: [Scenery, (u: number, v: number, quality: number) => number][]
  constructor(paint: Material, lamps: Material, ground: Ground) {
    super()
    this.name = 'convention site'
    const drawn = (draw: (g: Batch, light: Batch) => Generator<void> | void, margin: number) =>
      new Scenery(function* (group) {
        const [g, light] = [new Batch(), new Batch()],
          steps = draw(g, light)
        if (steps) yield* steps
        group.add(g.mesh(paint))
        if (light.size.vertices) group.add(light.mesh(lamps))
      }, margin)
    this.parts = [
      // Two meshes, so that either is left out when it is behind one's back.
      [drawn((g, l) => digFar(g, l, ground), 60), (u, v, q) => beyond(u, v, dig) - far[q]],
      [drawn((g, l) => stationFar(g, l, ground), 60), (u, v, q) => Math.min(beyond(u, v, dig), beyond(u, v, line)) - far[q] * 0.7],
      [drawn((g, l) => digNear(g, l, ground), 40), (u, v, q) => beyond(u, v, dig) - near[q]],
      [drawn((g, l) => stationNear(g, l, ground), 40), (u, v, q) => beyond(u, v, dig) - near[q]],
      [drawn((g) => ties(g, ground), 40), (u, v, q) => Math.min(beyond(u, v, line), beyond(u, v, [0, -164, 100, -142])) - near[q]],
    ]
    this.add(...this.parts.map(([s]) => s))
  }
  *stream(x: number, z: number, quality: number): Generator<void, boolean> {
    const [u, v] = inSite(x, z)
    let changed = false
    for (const [scenery, distance] of this.parts) changed = (yield* scenery.approach(distance(u, v, quality))) || changed
    return changed
  }
}
