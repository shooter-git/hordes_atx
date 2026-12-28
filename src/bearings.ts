// Where a sound is, for ears that cannot see: what comes from behind is duller
// and a little quieter, as a head and its ears make it. Panning alone only
// knows left and right, so without this a growl at your back is the same sound
// as one ahead of you.
import type { Player, Pos } from './sim'

type Ears = Pick<Player, 'x' | 'z' | 'yaw'>
/** 0 for ahead or beside the player, rising to 1 for right behind. Nothing at arm's length is behind. */
export function behind(p: Ears, e: Pick<Pos, 'x' | 'z'>) {
  const x = e.x - p.x,
    z = e.z - p.z,
    d = Math.hypot(x, z)
  if (d < 1) return 0
  const ahead = (x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d
  return ahead >= 0 ? 0 : (Math.asin(Math.min(1, -ahead)) / (Math.PI / 2)) * Math.min(1, (d - 1) / 1.5)
}
/** Degrees off the way the player faces, 0 to 180. */
export function aside(p: Ears, e: Pick<Pos, 'x' | 'z'>) {
  const x = e.x - p.x,
    z = e.z - p.z,
    d = Math.hypot(x, z)
  return d < 0.05 ? 0 : (Math.acos(Math.max(-1, Math.min(1, (x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d))) * 180) / Math.PI
}
// The top a sound keeps ahead of you, and right behind. A wall leaves 650 Hz,
// so the two are never taken for each other.
const open = 19000,
  back = 5000
/** The low-pass of a sound that would have `hz` straight ahead. */
export const dulled = (hz: number, b: number) => Math.min(hz, open * (back / open) ** b)
/** And its level: 1.5 dB down right behind. */
export const softer = (b: number) => 10 ** ((-1.5 * b) / 20)
