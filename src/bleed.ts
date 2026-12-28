import * as T from 'three'
import { lit, look, turn, type Puff, type Puffs } from './puffs'

// Blood where a round or a blow lands. Two parts in five come back toward
// whoever did it, in slow heavy drops that can be seen from where they stand;
// the rest leaves on the far side in a cone. A shell or a head adds a ragged
// spray out behind, gone before the body has started to fall, so that the face
// and the way it goes down are seen.
// Dark on paper, for the sun lights them hard. After dark there is so little
// light on them that they would be soot: then the red is held up, out of the
// headlamp's beam. In it they are lit (src/darkness.ts), and would glow.
const wet = [0x4a0604, 0x3a0403, 0x560705]
const dark = [0x380503, 0x2c0302, 0x420604]
const redder = (night: number) => ({ r: 1 + 2.4 * night, g: 1 + 0.5 * night, b: 1 + 0.5 * night })
const [sunlit, held, hue] = [new T.Color(0x3a0505), new T.Color(0x680805), new T.Color()]
/** What it leaves on the ground and on walls. */
export const stain = (night: number) => hue.lerpColors(sunlit, held, night).getHex()
const any = (list: number[]) => list[Math.floor(Math.random() * list.length)]
const wobble = (k: number) => (Math.random() - 0.5) * k
export type Wound = {
  // Where it went in, the way it was going, and the ground under it.
  at: T.Vector3; dir: T.Vector3; floor: number
  // How much of it, whether it was the head or a shell, and the way a blade
  // or a club carries it aside.
  much: number; head: boolean; shell: boolean; kill: boolean; swept: T.Vector3
  // 0 by day, 1 at night away from the headlamp.
  night: number
}
export function bleed(puffs: Puffs, w: Wound) {
  const { at, dir, floor, swept } = w, red = redder(w.night), k = w.much * (w.kill ? 1.4 : 1), out = at.clone().addScaledVector(dir, 0.3)
  const drop = (from: T.Vector3, color: number, o: Partial<Puff>) =>
    puffs.emit(color, { ...red, x: from.x + wobble(0.12), y: from.y + wobble(0.14), z: from.z + wobble(0.12), look: look.drop + (Math.random() < 0.5 ? 1 : 0), alpha: 0.95, fall: 9.8, roll: turn(), spin: wobble(5), floor, ...o })
  // Back at the hand that did it, and wide enough to be seen past the crosshair.
  for (let i = puffs.many(8 * k); i > 0; i--) {
    const v = 1.5 + 1.5 * Math.random()
    drop(at, any(wet), { vx: -dir.x * v + swept.x * 0.7 + wobble(2.6), vy: 0.6 + 1.9 * Math.random(), vz: -dir.z * v + swept.z * 0.7 + wobble(2.6), size: 0.022 + 0.042 * Math.random(), grow: 1.1, life: 0.62, drag: 0.8 })
  }
  // Out behind, faster, breaking up.
  for (let i = puffs.many(7 * k); i > 0; i--) {
    const v = 2.4 + 3.6 * Math.random()
    drop(out, any(dark), { vx: dir.x * v + swept.x + wobble(3.4), vy: 0.5 + 2.1 * Math.random(), vz: dir.z * v + swept.z + wobble(3.4), size: 0.032 + 0.055 * Math.random(), grow: 1.4, life: 0.55, drag: 1 })
  }
  // Threads of it, both ways.
  for (let i = puffs.many(9 * k); i > 0; i--) {
    const back = i % 3 === 0, v = (back ? -0.5 : 1) * (2.6 + 4.4 * Math.random())
    puffs.emit(any(wet), {
      ...red, ...(back ? at : out), vx: dir.x * v + swept.x + wobble(3.8), vy: 0.6 + 2.8 * Math.random(), vz: dir.z * v + swept.z + wobble(3.8),
      size: 0.02 + 0.018 * Math.random(), streak: 0.04, life: 0.7, look: look.glow, mode: lit, alpha: 1, fall: 9.8, floor,
    })
  }
  // The mist goes on with the shot, thinner the farther it gets: strung out
  // behind whoever was hit, never a ball in front of them.
  const mist = (w.head ? 1 : 0) + (w.shell ? 1 : 0)
  for (let i = 0; i < 1 + 3 * mist; i++) {
    const far = i / 3, v = 1.2 + 1.5 * far, speck = mist > 0 && i % 3 !== 0, wide = mist ? 1.5 + far : 0.6
    puffs.emit(any(dark), {
      ...red, x: out.x + dir.x * 0.16 * far + wobble(0.16), y: out.y + wobble(0.16), z: out.z + dir.z * 0.16 * far + wobble(0.16),
      vx: dir.x * v * 1.6 + wobble(wide), vy: 0.3 + (mist ? 1 : 0.3) * Math.random(), vz: dir.z * v * 1.6 + wobble(wide),
      size: speck ? 0.3 + 0.12 * far : mist ? 0.2 : 0.13, grow: speck ? 1.9 : 2.3, life: mist ? 0.17 + 0.08 * Math.random() : 0.2, look: speck ? look.spray : look.smoke + (i % 3), alpha: speck ? 0.9 : mist ? 0.5 : 0.42, drag: 4, roll: turn(),
    })
  }
}
