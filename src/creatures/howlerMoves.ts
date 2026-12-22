import { blank, clip, flatten, mix, vary, type Build, type Change, type Clip, type Flat, type Limb, type Reach, type Stance } from './limbs'

// How the Howler moves: a singer who never left the stage. Everything it does
// is conducted. Its four calls each have a gesture that says what was sung.
// extra: how full the left and right lungs are (0 to 1), how far the ribs have
// opened (0 to 1), and how hard the strings are ringing.

const arm = (k: 'L' | 'R'): Build => {
  const s = k === 'L' ? -1 : 1
  return { bones: ['arm' + k, 'fore' + k, 'hand' + k], curl: ['grip' + k, 'claw' + k], bend: [0, 0, -1], palm: [0, 0, -1], dir: [0.53 * s, -0.845, -0.07], tip: 0.16, height: 0.03 }
}
const leg = (k: 'L' | 'R'): Build => ({ bones: ['thigh' + k, 'shin' + k, 'foot' + k], curl: ['toes' + k], bend: [0, 0, 1], palm: [0, -1, 0], dir: [0, 0, -1], tip: 0.12, height: 0.105 })
export const howlerBuild: Record<Limb, Build> = { handL: arm('L'), handR: arm('R'), footL: leg('L'), footR: leg('R') }
export const howlerTrunk = { spine: ['belly', 'chest'], neck: ['neck'] }

const foot = (x: number, z: number, y = 0): Reach => ({ at: [x, y, z], out: [Math.sign(x) * 0.25, 0.1, -1], dir: [Math.sign(x) * 0.3, 0, -1], palm: [0, -1, 0], rise: 0, grip: 0 })
const hang = (x: number, y = 0.66, z = -0.14): Reach => ({ at: [x, y, z], out: [Math.sign(x) * 0.6, -0.1, 1], dir: [Math.sign(x) * 0.05, -1, -0.25], palm: [-Math.sign(x), 0, -0.3], rise: 0, grip: 0.15 })
const to = (x: number, y: number, z: number, dir: Reach['dir'], palm: Reach['palm'], grip = 0): Partial<Reach> => ({ at: [x, y, z], dir, palm, grip })

export const stand: Stance = {
  hips: [0.02, 1.02, 0.02],
  turn: [-0.03, 0, 0],
  spine: [-0.12, 0, 0],
  neck: [0.16, 0, 0],
  head: [0.05, 0, 0.12],
  jaw: 0.25,
  yoke: [0, 0, 0, 0],
  extra: [0.22, 0.22, 0.15, 0],
  handL: hang(-0.34),
  handR: hang(0.36),
  footL: foot(-0.15, -0.12),
  footR: foot(0.17, -0.02),
}
/** Full: bent back under two lungs that have risen past its head. */
const full: Partial<Stance> = { hips: [0, 0.98, -0.04], turn: [0.1, 0, 0], spine: [0.32, 0, 0], neck: [0.1, 0, 0], head: [-0.2, 0, 0], jaw: 0.1, extra: [1, 1, 0.35, 0.1], yoke: [-0.15, 0.2, -0.15, 0.2] }
/** Letting go: the whole of it thrown behind the voice. */
const giving: Partial<Stance> = { hips: [0, 0.96, 0.06], turn: [-0.12, 0, 0], spine: [-0.12, 0, 0], neck: [0.42, 0, 0], head: [0.35, 0, 0], jaw: 1.15, extra: [0.95, 0.95, 1, 1] }

/** A call, 2.2 s of it: the gesture holds and shakes while the lungs go down. */
function call(from: Change, sweep: Change = {}): Clip {
  const start: Change = { ...giving, ...from }
  const at = (k: number, more: Change = {}): Change => ({ extra: [0.95 - 0.8 * k, 0.95 - 0.8 * k, 1 - 0.25 * k, 1], head: [0.35 + (Math.round(k * 10) % 2 ? 0.05 : -0.03), 0, Math.round(k * 10) % 2 ? 0.05 : -0.05], ...more })
  return clip(stand, [
    [0, { ...full }],
    [0.12, start],
    [0.5, at(0.18)],
    [0.8, at(0.3, sweep)],
    [1.2, at(0.5)],
    [1.6, at(0.7)],
    [2.0, at(0.92, { jaw: 0.95 })],
    [2.2, { extra: [0.05, 0.05, 0.5, 0.3], jaw: 0.5, hips: [0, 0.95, 0.06], spine: [-0.4, 0, 0] }],
  ])
}

export const howlerClips = {
  idle: clip(
    stand,
    [
      [0, {}],
      [1.9, { hips: [-0.03, 1.01, 0.02], spine: [-0.02, 0.08, 0], extra: [0.36, 0.34, 0.22, 0], head: [0.05, 0.1, -0.1], yoke: [0, 0.06, 0, 0.06] }],
      [3.4, { hips: [-0.03, 1.01, 0.02], spine: [-0.14, 0.08, 0], extra: [0.2, 0.24, 0.12, 0.15], head: [0.02, 0.12, -0.16] }],
      [5.2, { hips: [0.02, 1.02, 0.02], spine: [-0.05, -0.05, 0], extra: [0.34, 0.36, 0.2, 0] }],
      [6.8, stand],
    ],
    true
  ),
  // The set it was playing: the microphone raised, two fingers keeping time.
  hum: clip(stand, [
    [0, {}],
    [0.9, { handR: to(0.12, 1.62, -0.3, [-0.5, 0.6, -0.3], [-0.5, 0, 0.8]), handL: to(-0.42, 1.1, -0.42, [0, 0.2, -1], [0, -1, 0], 0.2), head: [-0.1, -0.1, 0.15], extra: [0.4, 0.4, 0.3, 0.2] }],
    [1.3, { handL: to(-0.46, 1.2, -0.44, [0, 0.35, -1], [0, -1, 0], 0.1), hips: [0.05, 1.01, 0.02], extra: [0.35, 0.38, 0.3, 0.4] }],
    [1.8, { handL: to(-0.36, 1.04, -0.42, [0.1, 0, -1], [0, -1, 0], 0.3), hips: [-0.04, 1.0, 0.02], head: [-0.1, 0.1, -0.1] }],
    [2.3, { handL: to(-0.46, 1.2, -0.44, [0, 0.35, -1], [0, -1, 0], 0.1), hips: [0.05, 1.01, 0.02], head: [-0.1, -0.1, 0.12], extra: [0.25, 0.28, 0.3, 0.4] }],
    [2.8, { handL: to(-0.36, 1.04, -0.42, [0.1, 0, -1], [0, -1, 0], 0.3), hips: [-0.04, 1.0, 0.02] }],
    [3.3, { head: [0.2, 0, 0], extra: [0.15, 0.15, 0.2, 0.1] }],
    [4.4, stand],
  ]),
  // Sees you. The ribs open first; the head comes round after them.
  alert: clip(stand, [
    [0, {}],
    [0.12, { extra: [0.3, 0.3, 0.8, 0.6], hips: [0, 1.05, 0.04], spine: [0.12, 0, 0], head: [0.1, 0.35, 0.3] }],
    [0.42, { head: [0.3, 0, -0.35], neck: [0.3, 0, 0], jaw: 0.6 }],
    [0.9, { extra: [0.4, 0.4, 0.4, 0.2], head: [0.3, 0, -0.35], handL: to(-0.5, 0.95, -0.4, [0, -0.3, -1], [0, -1, 0], -0.1) }],
    [1.25, stand],
  ]),
  swell: clip(stand, [
    [0, {}],
    [0.22, { extra: [0.05, 0.05, 0.1, 0], spine: [-0.5, 0, 0], hips: [0, 0.97, 0.06], neck: [0, 0, 0], head: [-0.25, 0, 0], jaw: 0.35 }],
    [0.62, { extra: [0.45, 0.4, 0.2, 0.05], spine: [0, 0, 0], handL: hang(-0.46, 0.74, 0.04), handR: hang(0.48, 0.74, 0.04) }],
    [0.78, { extra: [0.5, 0.46, 0.2, 0.05] }],
    [1.4, { ...full, handL: hang(-0.52, 0.82, 0.12), handR: hang(0.54, 0.82, 0.12) }],
  ]),
  // Come to me: both arms up, drawing them in.
  gather: call(
    { handL: to(-0.62, 2.12, -0.35, [-0.25, 1, -0.1], [0.6, 0, -0.6], -0.1), handR: to(0.62, 2.12, -0.35, [0.25, 1, -0.1], [-0.6, 0, -0.6]) },
    { handL: to(-0.36, 1.86, -0.45, [0.25, 1, -0.1], [0.5, 0, 0.8], 0.4), handR: to(0.36, 1.86, -0.45, [-0.25, 1, -0.1], [-0.5, 0, 0.8]) }
  ),
  // Take that one: one arm straight out, and it does not come down.
  hunt: call({ handL: to(-0.12, 1.62, -1.02, [0, 0, -1], [0, -1, 0], -0.05), handR: to(0.42, 0.95, 0.2, [0.3, -0.8, 0.3], [-1, 0, 0]), spine: [-0.18, -0.3, 0] }),
  // Go round: arms crossed, then flung wide and low.
  scatter: call(
    { handL: to(0.2, 1.4, -0.42, [1, 0.1, -0.2], [0, 0, 1], 0.2), handR: to(-0.2, 1.3, -0.46, [-1, 0.1, -0.2], [0, 0, 1]), spine: [-0.35, 0, 0] },
    { handL: to(-1.08, 1.2, -0.25, [-1, -0.1, -0.2], [0, -1, 0], -0.15), handR: to(1.08, 1.2, -0.25, [1, -0.1, -0.2], [0, -1, 0]), spine: [0.05, 0, 0], hips: [0, 0.93, 0.06] }
  ),
  // Over there: the hand cast overarm at where you were.
  send: call(
    { handL: to(-0.42, 2.05, 0.18, [-0.1, 0.9, 0.4], [0, 0.4, -1], -0.05), handR: to(0.42, 1.1, -0.3, [0.1, -0.3, -1], [-1, 0, 0]), spine: [0.05, 0.4, 0] },
    { handL: to(-0.3, 1.35, -0.98, [0, -0.25, -1], [0, -1, -0.2], -0.1), spine: [-0.28, -0.35, 0] }
  ),
  // Close, and only for you.
  shriek: clip(stand, [
    [0, {}],
    [0.3, { ...full, extra: [0.7, 0.7, 0.1, 0.3], handL: to(-0.3, 1.5, -0.12, [0.5, 0.6, 0], [0.6, 0, 0.6], 0.5), handR: to(0.3, 1.5, -0.12, [-0.5, 0.6, 0], [-0.6, 0, 0.6]) }],
    [0.55, { extra: [0.8, 0.8, 0.1, 0.4] }],
    [0.63, { ...giving, hips: [0, 0.94, -0.12], spine: [-0.35, 0, 0], neck: [0.6, 0, 0], extra: [0.7, 0.7, 1, 1], handL: to(-0.72, 1.35, 0.3, [-0.7, 0, 0.7], [0, -1, 0], -0.2), handR: to(0.72, 1.35, 0.3, [0.7, 0, 0.7], [0, -1, 0]) }],
    [1.15, { extra: [0.1, 0.1, 0.9, 0.9] }],
    [1.7, stand],
  ]),
  // Cornered: the microphone round its head on the cable, and down.
  lash: clip(stand, [
    [0, {}],
    [0.25, { handR: to(0.6, 1.95, 0.1, [0.4, 0.9, 0], [0, 0, -1]), spine: [0.05, -0.5, 0], jaw: 0.8, extra: [0.3, 0.3, 0.6, 0.3] }],
    [0.45, { handR: to(0.2, 2.1, 0.25, [-0.2, 1, 0], [0, 0, -1]) }],
    [0.62, { handR: to(0.45, 2.1, -0.2, [0.4, 0.9, 0], [0, 0, -1]) }],
    [0.74, { handR: to(-0.15, 1.25, -0.8, [-0.4, -0.3, -0.9], [-0.6, -0.6, 0]), spine: [-0.4, 0.6, 0], hips: [0, 0.94, -0.12], footR: foot(0.17, -0.42) }],
    [0.95, { handR: to(-0.35, 0.95, -0.55, [-0.6, -0.6, -0.5], [-0.6, -0.4, 0.4]) }],
    [1.5, stand],
  ]),
  // Takes hold of whatever is nearest and will not be let go of.
  clutch: clip(stand, [
    [0, {}],
    [0.32, { hips: [0, 0.98, 0.08], spine: [0.1, 0, 0], handL: to(-0.6, 1.6, -0.35, [-0.3, 0.6, -0.7], [0.4, 0, -0.9], -0.2), handR: to(0.6, 1.6, -0.35, [0.3, 0.6, -0.7], [-0.4, 0, -0.9]), jaw: 1.0 }],
    [0.46, { hips: [0, 0.96, -0.2], spine: [-0.42, 0, 0], handL: to(-0.14, 1.45, -0.92, [0.3, 0, -1], [0.9, 0, 0.3], 0.5), handR: to(0.14, 1.45, -0.92, [-0.3, 0, -1], [-0.9, 0, 0.3]), footL: foot(-0.15, -0.5) }],
    [0.8, { handL: to(-0.1, 1.4, -0.6, [0.5, 0, -0.9], [0.8, 0, 0.6], 0.8), handR: to(0.1, 1.4, -0.6, [-0.5, 0, -0.9], [-0.8, 0, 0.6]) }],
    [1.3, stand],
  ]),
  stagger: clip(stand, [
    [0, {}],
    [0.1, { hips: [0.06, 0.98, 0.12], spine: [0.3, 0.35, 0.1], head: [0.4, 0.2, 0.4], jaw: 0.9, handL: hang(-0.55, 0.95, -0.3) }],
    [0.42, { hips: [-0.06, 0.94, 0.16], spine: [-0.5, -0.2, -0.1], head: [-0.2, 0, -0.3], footL: foot(-0.2, 0.16) }],
    [0.95, stand],
  ]),
  // A lung goes, mid-scream. It folds round the hole.
  burst: clip(stand, [
    [0, { ...giving }],
    [0.07, { extra: [0, 0.8, 0.7, 1], hips: [0.1, 0.98, 0.02], spine: [0.1, 0.5, 0.35], head: [0.6, -0.3, 0.6], jaw: 1.3, handL: hang(-0.7, 1.25, -0.2) }],
    [0.35, { extra: [0, 0.25, 0.3, 0.3], hips: [0.04, 0.8, 0.14], spine: [-0.8, 0.2, 0.2], head: [-0.2, 0, 0.4], jaw: 0.7, handL: to(-0.02, 1.35, -0.3, [0.9, 0.3, 0], [0, 0, 1], 0.3), footR: foot(0.22, 0.24) }],
    [0.62, { hips: [-0.03, 0.74, 0.16], spine: [-0.95, -0.1, 0] }],
    [1.35, { hips: [0.03, 0.78, 0.14], spine: [-0.85, 0.1, 0], extra: [0, 0.12, 0.2, 0] }],
    [2.1, stand],
  ]),
  // The air leaves it: a long note going flat, onto its knees and over.
  dieDeflating: clip(stand, [
    [0, {}],
    [0.25, { spine: [0.2, 0.2, 0], head: [0.4, 0, 0.3], extra: [0.6, 0.6, 0.8, 0.8], jaw: 1 }],
    [0.9, { hips: [0, 0.62, -0.02], spine: [0.05, 0, 0], extra: [0.4, 0.42, 0.7, 0.7], footL: { ...foot(-0.17, 0.42), dir: [0, -0.7, 0.7], palm: [0, -0.7, -0.7] }, footR: { ...foot(0.19, 0.42), dir: [0, -0.7, 0.7], palm: [0, -0.7, -0.7] } }],
    [1.25, { hips: [0, 0.5, 0], head: [0.55, 0, -0.2], extra: [0.25, 0.3, 0.6, 0.5] }],
    [2.1, { hips: [0.02, 0.48, 0], turn: [-0.3, 0, -0.1], spine: [-0.35, 0, -0.1], head: [-0.3, 0, -0.3], extra: [0.1, 0.12, 0.4, 0.2], jaw: 0.6 }],
    [2.6, { hips: [0.05, 0.24, 0.12], turn: [-1.35, 0.1, 0.1], spine: [-0.1, 0, 0], neck: [0.05, 0.3, 0], head: [0, 0.7, 0], handL: to(-0.62, 0.03, -0.75, [-0.3, 0, -1], [0, -1, 0]), handR: to(0.45, 0.05, -0.55, [0.6, 0, -0.8], [0, -1, 0]), footL: { ...foot(-0.17, 0.95), dir: [0, -0.2, 1], palm: [0, 0.3, 1] }, footR: { ...foot(0.2, 0.9), dir: [0, -0.2, 1], palm: [0, 0.3, 1] } }],
    [2.74, { hips: [0.05, 0.19, 0.12], turn: [-1.48, 0.1, 0.1] }],
    [3.8, { extra: [0, 0, 0.15, 0], jaw: 0.4 }],
  ]),
  // Cut off at its loudest: the chest goes, the strings go, and it is thrown.
  dieBursting: clip(stand, [
    [0, { ...giving }],
    [0.06, { extra: [0, 0, 1.5, 0], spine: [0.75, 0.2, 0], hips: [0, 1.06, 0.12], neck: [0.5, 0, 0], head: [0.6, 0, 0], jaw: 1.35, handL: to(-0.95, 1.7, -0.1, [-1, 0.4, 0], [0, 0, -1], -0.2), handR: to(0.95, 1.65, -0.1, [1, 0.4, 0], [0, 0, -1]) }],
    [0.3, { hips: [0.03, 0.95, 0.3], turn: [0.3, 0.1, 0], footL: foot(-0.15, 0.2) }],
    [0.55, { hips: [0.05, 0.6, 0.5], turn: [0.9, 0.1, 0.05], spine: [0.3, 0.1, 0], handL: to(-0.85, 1.1, 0.4, [-1, 0.5, 0], [0, 0, -1]), handR: to(0.85, 1.05, 0.45, [1, 0.5, 0], [0, 0, -1]), footR: foot(0.2, -0.2) }],
    [0.78, { hips: [0.06, 0.17, 0.6], turn: [1.5, 0.1, 0.05], spine: [0.02, 0, 0], neck: [0, 0.2, 0], head: [0.1, 0.4, 0], handL: to(-0.95, 0.04, 0.95, [-1, 0, -0.1], [0, 1, 0], 0.4), handR: to(0.8, 0.05, 1.25, [1, 0, 0.3], [0, 1, 0]), footL: { ...foot(-0.25, 0.0), out: [-0.4, 1, 0], dir: [-0.5, 0.5, -0.7] }, footR: { ...foot(0.3, -0.22, 0.05), out: [0.6, 1, 0], dir: [0.7, 0.6, -0.4] } }],
    [0.9, { hips: [0.06, 0.22, 0.6], spine: [-0.12, 0, 0] }],
    [1.05, { hips: [0.06, 0.15, 0.6], spine: [0.04, 0, 0] }],
    [1.5, { handL: { grip: 0.9 }, jaw: 1.1 }],
    [2.4, { extra: [0, 0, 1.2, 0], jaw: 0.9 }],
  ]),
}
export type HowlerClip = keyof typeof howlerClips

export const howlerStride = { walk: 1.25, run: 2.7 }
const slow = flatten(vary(stand, { hips: [0, 1.0, 0.02], turn: [-0.08, 0, 0], footL: { at: [-0.13, 0, -0.08] }, footR: { at: [0.13, 0, -0.08] } }))
// Running, it holds the microphone's cable clear and the lungs swing.
const fast = flatten(vary(stand, { hips: [0, 0.95, 0], turn: [-0.32, 0, 0], neck: [0.36, 0, 0], jaw: 0.7, extra: [0.3, 0.3, 0.4, 0.2], handL: { ...hang(-0.42, 0.95, -0.35), dir: [0, -0.5, -0.8] }, handR: { ...hang(0.42, 1.0, -0.35), dir: [0, -0.4, -0.9] }, footL: { at: [-0.11, 0, -0.05] }, footR: { at: [0.11, 0, -0.05] } }))

/** Walking and running, planted: phase counts cycles, backward ones too. weak: 1 when both lungs are gone. */
export function howlerGait(phase: number, pace: number, weak: number, out: Flat) {
  out.set(slow)
  mix(out, fast, pace)
  const cover = howlerStride.walk + (howlerStride.run - howlerStride.walk) * pace,
    hold = 0.62 - 0.24 * pace,
    turn = phase * Math.PI * 2
  for (let i = 0; i < 2; i++) {
    const o = 24 + (i + 2) * 14
    let p = phase + i / 2
    p -= Math.floor(p)
    let along = 0.5 - p / hold,
      up = 0
    if (p >= hold) {
      const u = (p - hold) / (1 - hold)
      along = u * u * (3 - 2 * u) - 0.5
      up = Math.sin(Math.PI * u)
    }
    out[o + 2] -= along * cover * hold
    out[o + 1] += up * (0.13 + 0.24 * pace) * (1 - 0.5 * weak)
    // The heel lifts first and lands first.
    out[o + 7] += (along > 0 ? 0.35 : -0.8) * up + Math.max(0, -along - 0.3) * -1.2
    // Arms against legs, loose.
    const a = 24 + (1 - i) * 14
    out[a + 2] -= along * (0.3 + 0.4 * pace)
    out[a + 1] += Math.abs(along) * (0.08 + 0.3 * pace)
  }
  out[1] += Math.cos(turn * 2) * (0.018 + 0.04 * pace) - 0.06 * weak
  out[0] += Math.sin(turn) * 0.03 * (1 - pace)
  out[7] += Math.sin(turn) * (0.1 + 0.16 * pace)
  out[8] += Math.sin(turn) * 0.05 + 0.18 * weak
  out[6] -= 0.25 * weak
  out[20] += Math.sin(turn * 2) * 0.05
  out[21] -= Math.sin(turn * 2) * 0.05
  return out
}

export const howlerTiming = {
  swell: howlerClips.swell.length,
  call: howlerClips.hunt.length,
  shriek: { length: howlerClips.shriek.length, blow: 0.63 },
  lash: { length: howlerClips.lash.length, blow: 0.74 },
  clutch: { length: howlerClips.clutch.length, blow: 0.5 },
  burst: howlerClips.burst.length,
  stagger: howlerClips.stagger.length,
}
export const howlerScratch = blank()
