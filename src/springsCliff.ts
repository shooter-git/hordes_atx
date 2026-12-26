import data from './data/springsCliff.json'
import { dice } from './springsKit'
import { cliffEdge } from './springsPlan'

// How the limestone lies under the brink, bed upon bed: ledges that follow the
// slope at their own level and stand further out in one place than in the next,
// each with a dark gap under it. A bed ends blunt. It keeps nearly all its
// height, turns a worn corner and goes back into the slope as a face of its own.
// pipeline/springs-cliff.ts works them out against the ground as it is drawn;
// here they are only read.

/** The water's edge below the cliff. */
export function cliffFoot(x: number) {
  for (let i = 1; i < cliffEdge.length; i++) {
    const [a, b] = [cliffEdge[i - 1], cliffEdge[i]]
    if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
  }
  return 1249
}
/** A place along a bed: how far out its face stands, where its top goes into the slope and at what height, and between which heights the face lies. */
export type Spot = { u: number; face: number; back: number; rear: number; foot: number; top: number }
/** A bed's row from the water up, which of five tones it has, the level it lies at, and its outline from one end round to the other. */
export type Bed = { row: number; tone: number; lo: number; spots: Spot[] }
/** What is dark between two beds that do not quite meet. */
export type Joint = { a: number; b: number; z: number; lo: number; hi: number }

/** Even from one place to the next, and never the same twice. */
export const waver = (x: number, k: number, pitch: number) => {
  const i = Math.floor(x / pitch),
    t = x / pitch - i,
    s = t * t * (3 - 2 * t)
  return dice(i, k) * (1 - s) + dice(i + 1, k) * s
}

export type Data = { lo: number[]; beds: number[][]; u: number[]; face: number[]; back: number[]; rear: number[]; foot: number[]; top: number[]; joints: number[][] }
/** The beds and the joints between them, from whole centimetres. */
export function laidBeds(from: Data = data): { beds: Bed[]; joints: Joint[] } {
  let k = 0
  const beds = from.beds.map(([row, tone, n]) => {
    let [u, face] = [0, 0]
    const spots = Array.from({ length: n }, (): Spot => {
      u += from.u[k]
      face += from.face[k]
      const foot = from.lo[row] + from.foot[k],
        top = foot + from.top[k],
        s = { u: u / 100, face: 1200 + face / 100, back: 1200 + (face + from.back[k]) / 100, rear: (top + from.rear[k]) / 100, foot: foot / 100, top: top / 100 }
      k++
      return s
    })
    return { row, tone, lo: from.lo[row] / 100, spots }
  })
  return { beds, joints: from.joints.map(([a, b, z, lo, hi]) => ({ a: a / 100, b: b / 100, z: z / 100, lo: lo / 100, hi: hi / 100 })) }
}
