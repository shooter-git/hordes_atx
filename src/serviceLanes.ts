import { avenue, inAvenue } from './avenuePlan'
import lanes from './data/serviceLanes.json'
import type { Batch, V } from './mesh'
import { slabRow } from './slabRow'

// The two parallel alleys are in a different city cell from the lots.
// Keep the geometry attached to the closest adjoining building.
export function serviceLanes(
  id: string,
  concrete: Batch,
  asphalt: Batch,
  paint: Batch,
  grade: (x: number, z: number) => number
) {
  function slab(data: typeof lanes.lots, walk: boolean) {
    const g = walk ? concrete : asphalt
    const first = g.pos.length / 3
    for (const [a, b, rise] of data.p) {
      const x = a * 0.01,
        z = b * 0.01
      const [u, v] = inAvenue(x, z)
      // The service lines run to the road centre. Sink the overlapping
      // apron under the asphalt as the two meshes sample different grades.
      // The lower alley slabs carry their fitted edge rise in millimetres.
      const edge = Math.min(Math.abs(v - 459) - 7.5, Math.abs(v - 348) - 7.9, Math.abs(v - 238) - 10.25)
      const blend = Math.min(1, Math.max(0, (edge + 0.75) / 2))
      const y = grade(x, z) + (rise === undefined ? 0.006 + blend * (walk ? 0.05 : 0.04) : rise * 0.001)
      if (walk) g.vertex(x, y, z, 0xa79e8f, u * 0.72, slabRow((v - 490) * 0.53))
      else g.vertex(x, y, z, 0xbfbdba, x / 6, z / 6)
    }
    for (const i of data.i) g.idx.push(first + i)
  }
  if (id === '548286') return slab(lanes.lobbyCorner, true)
  if (id === '554736') return slab(lanes.coloradoJoint, true)
  if (id === '570352') return slab(lanes.eastThird, true)
  if (id === '624367') {
    slab(lanes.westThird, true)
    return slab(lanes.thirdLot, false)
  }
  if (id === '593735') return slab(lanes.eastFourth, true)
  if (id === '610792') {
    slab(lanes.westFourth, true)
    return slab(lanes.fourthLot, false)
  }
  if (id === '733229') return slab(lanes.nw, true)
  if (id === '655370') return slab(lanes.ne, true)
  if (id === '697547') return slab(lanes.sw, true)
  if (id === '569132') return slab(lanes.westFifth, true)
  if (id === '503010') return slab(lanes.eastFifth, true)
  if (id === '548940') return slab(lanes.hotel, true)
  if (id === '651841') return slab(lanes.se, true)
  if (id === '505265') return slab(lanes.concrete, true)
  if (id !== '593966') return
  slab(lanes.drive, false)
  slab(lanes.lots, false)
  // Bay widths and paint wear are inferred. Keep the mapped aisles
  // open and stop the divider lines inside the parking footprint.
  function pt(u: number, v: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + 0.082, z]
  }
  for (const [left, v, count, dir] of [
    [-129.8, 255.35, 8, 1],
    [-128.9, 267.5, 7, 1],
    [-101.6, 267.6, 6, 1],
    [-143.4, 335.9, 13, -1],
    [-13.8, 289.9, 15, -1],
    [-7.9, 254.35, 13, 1],
  ]) {
    for (let i = 0; i <= count; i++) {
      const x = left + i * 2.72
      for (let j = 0; j < 2; j++) {
        const a = v + dir * j * 2.39,
          b = a + dir * 2.39
        paint.quad(pt(x, a), pt(x + 0.095, a), pt(x + 0.095, b), pt(x, b), i % 4 ? 0xc2beb1 : 0xb4afa1)
      }
    }
  }
}
