// The free hand up to the goggles on the brow, to turn them down or up. Nothing
// waits for it: a reload, a shot or a shove has the hand back.

/** Where it takes hold of them, before the eye: metres and radians. */
export const visor = { x: -0.06, y: 0.12, z: -0.22, rx: 0.75, ry: -0.35, rz: -0.25 }
/** Seconds: there, let go, home again, and how soon it is back when it is needed. */
export const browTime = { up: 0.16, off: 0.26, home: 0.5, drop: 0.08 }
const smooth = (v: number) => v * v * (3 - 2 * v)

/** How much of the hand is up there, this long after the goggles were turned. */
export function browed(t: number) {
  if (t < 0 || t >= browTime.home) return 0
  if (t < browTime.up) return smooth(t / browTime.up)
  return t < browTime.off ? 1 : 1 - smooth((t - browTime.off) / (browTime.home - browTime.off))
}
