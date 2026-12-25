// Where a vehicle has been hit, by what and how hard. The simulation keeps a
// few places on the body; src/softBody.ts works out how the metal bends from
// them. They are part of the vehicle, so they are saved, friends see the same
// damage and somebody who joins late does too.

/** What struck it: something flat, something narrow, a body or a blast. */
export type Struck = 'wall' | 'post' | 'body' | 'blast'
/** Decimetres to its right, toward its tail and up; tenths of a point of health
 * lost there; by what; and which way that was going, in tens of degrees from
 * the vehicle's own heading. Small, to travel in every snapshot. */
export type Dent = [x: number, z: number, y: number, harm: number, by: Struck, way: number]
/** Places kept: the ends, the corners and the sides of a car, near enough. */
export const mostDents = 6
// Blows nearer together than this (decimetres), by the same sort of thing and
// from much the same side, deepen one dent.
const joined = 9

type Dented = { dents?: Dent[]; x: number; z: number; yaw: number }
export type Blow = {
  /** Where it came from, or the point it struck, in the world. */
  at: { x: number; z: number }
  by: Struck
  /** Which way it pushed (a yaw in the world). Left out: toward the middle. */
  way?: number
  up?: number
}
/** Records harm done. `hull`: half its width, its reach to nose and to tail. */
export function press(v: Dented, { at: from, by, way, up = 0.6 }: Blow, harm: number, [wide, front, rear]: readonly number[]) {
  const much = Math.round(harm * 10)
  if (much < 1) return
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw),
    dx = from.x - v.x,
    dz = from.z - v.z
  // Onto the nearest part of the outline.
  let x = dx * c + dz * s,
    z = dz * c - dx * s
  const side = wide - Math.abs(x),
    end = Math.min(z + front, rear - z)
  if (side > 0 && end > 0) {
    if (side < end) x = x < 0 ? -wide : wide
    else z = z + front < rear - z ? -front : rear
  }
  x = Math.max(-wide, Math.min(wide, x))
  z = Math.max(-front, Math.min(rear, z))
  // Toward the middle: straight in from a side or an end, aslant at a corner.
  const spine = Math.max(wide - front, Math.min(rear - wide, z)),
    turn = way === undefined ? Math.atan2(-x, z - spine) : way - v.yaw,
    going = (((Math.round((turn * 18) / Math.PI) % 36) + 36) % 36)
  const place = [x, z, up].map((n) => Math.round(n * 10)),
    list = (v.dents ??= [])
  let near: Dent | undefined,
    best = Infinity
  for (const d of list) {
    const round = Math.abs(((d[5] - going + 54) % 36) - 18)
    // A full list takes the nearest whatever it was.
    const far = Math.hypot(d[0] - place[0], d[1] - place[1]) + (d[4] === by && round < 5 ? 0 : 100)
    if (far < best) [best, near] = [far, d]
  }
  if (!near || (best > joined && list.length < mostDents)) {
    list.push([place[0], place[1], place[2], much, by, going])
    return
  }
  // The place moves toward where most of the harm was done.
  const all = near[3] + much
  for (let k = 0; k < 3; k++) near[k as 0 | 1 | 2] = Math.round((near[k] as number) + (((place[k] - (near[k] as number)) * much) / all))
  near[3] = Math.min(999, all)
  if (much > all / 2) [near[4], near[5]] = [by, going]
}
/** Beaten out again as the vehicle is mended from one state of health to another. */
export function beaten(v: { dents?: Dent[] }, was: number, now: number) {
  if (!v.dents?.length || now <= was) return
  const left = Math.max(0, (100 - now) / (100 - was || 1))
  v.dents = v.dents.map(([x, z, y, harm, by, way]): Dent => [x, z, y, Math.round(harm * left), by, way]).filter((d) => d[3] > 0)
}
