import { blank, clip, flatten, mirrored, mix, vary, type Build, type Clip, type Flat, type Limb, type Reach, type Stance } from './limbs'

// How the Spire moves. One set of clips serves the street, a wall and the
// underside of a deck: they are written against whatever it is standing on.

const arm = (k: 'L' | 'R'): Build => {
  const s = k === 'L' ? -1 : 1
  return { bones: ['arm' + k, 'fore' + k, 'wrist' + k, 'hand' + k], curl: ['grip' + k, 'claw' + k], bend: [0, 0, -1], palm: [0, 0, -1], dir: [0.22 * s, -0.28, 0], tip: 0.3, height: 0.075 }
}
const leg = (k: 'L' | 'R'): Build => ({ bones: ['thigh' + k, 'shin' + k, 'hock' + k, 'foot' + k], curl: ['toes' + k], bend: [0, 0, 1], palm: [0, -1, 0], dir: [0, 0, -1], tip: 0.22, height: 0.085 })
export const spireBuild: Record<Limb, Build> = { handL: arm('L'), handR: arm('R'), footL: leg('L'), footR: leg('R') }
export const spireTrunk = { spine: ['belly', 'waist', 'chest'], neck: ['neck', 'throat'] }

const hand = (x: number, z: number, y = 0): Reach => ({ at: [x, y, z], out: [Math.sign(x) * 0.55, 1, 0.35], dir: [Math.sign(x) * 0.22, 0, -1], palm: [0, -1, 0], rise: 1, grip: 0.12 })
const foot = (x: number, z: number, y = 0): Reach => ({ at: [x, y, z], out: [Math.sign(x) * 0.8, 1, -0.25], dir: [Math.sign(x) * 0.45, 0, -1], palm: [0, -1, 0], rise: 0.9, grip: 0.1 })

/** On all fours, belly low, elbows and knees above its back. */
export const crawl: Stance = {
  hips: [0, 0.6, 0.55],
  turn: [-1.36, 0, 0],
  spine: [-0.16, 0, 0],
  neck: [0.75, 0, 0],
  head: [0.62, 0, 0],
  jaw: 0,
  yoke: [0, 0, 0, 0],
  extra: [0, 0, 0, 0],
  handL: hand(-0.62, -1.3),
  handR: hand(0.62, -1.3),
  footL: foot(-0.62, 0.42),
  footR: foot(0.62, 0.42),
}

/** Folded in three and flat to the wall: a bracket, a downpipe, a bundle of rope. */
export const folded: Stance = {
  ...crawl,
  hips: [0, 0.27, 0.42],
  turn: [-1.52, 0, 0],
  spine: [-0.1, 0, 0],
  neck: [0.35, 0, 0],
  head: [0.35, 0, 0],
  handL: { ...hand(-0.2, -1.12), out: [-0.5, 0.35, 1], dir: [0.15, 0, -1], rise: 0.7, grip: 0.3 },
  handR: { ...hand(0.2, -1.12), out: [0.5, 0.35, 1], dir: [-0.15, 0, -1], rise: 0.7, grip: 0.3 },
  footL: { ...foot(-0.17, 0.3), out: [-0.55, 0.4, -1], dir: [-0.2, 0, -1], rise: 0.6 },
  footR: { ...foot(0.17, 0.3), out: [0.55, 0.4, -1], dir: [0.2, 0, -1], rise: 0.6 },
}

/** On its hind legs, three metres tall and stooped. */
export const reared: Stance = {
  ...crawl,
  hips: [0, 1.42, 0.3],
  turn: [-0.42, 0, 0],
  spine: [-0.5, 0, 0],
  neck: [0.32, 0, 0],
  head: [0.3, 0, 0],
  handL: { at: [-0.62, 1.05, -1.05], out: [-1, 0.35, 0.5], dir: [0.15, -0.7, -0.7], palm: [0.1, -0.6, 0.6], rise: 0.25, grip: 0.2 },
  handR: { at: [0.62, 1.05, -1.05], out: [1, 0.35, 0.5], dir: [-0.15, -0.7, -0.7], palm: [-0.1, -0.6, 0.6], rise: 0.25, grip: 0.2 },
  footL: { ...foot(-0.34, 0.22), out: [-0.35, 0.25, -1], dir: [-0.25, 0, -1], rise: 0.8 },
  footR: { ...foot(0.34, 0.02), out: [0.35, 0.25, -1], dir: [0.25, 0, -1], rise: 0.8 },
}

const breath = (s: Stance, seconds: number, lift: number): Clip =>
  clip(
    s,
    [
      [0, {}],
      [seconds * 0.42, { hips: [s.hips[0], s.hips[1] + lift, s.hips[2]], spine: [s.spine[0] - lift * 1.6, 0, 0], neck: [s.neck[0] + lift, 0, 0] }],
      [seconds, { hips: s.hips, spine: s.spine, neck: s.neck }],
    ],
    true
  )

const up = (x: number, y: number, z: number, grip = -0.12): Partial<Reach> => ({ at: [x, y, z], out: [Math.sign(x), 0.1, 0.7], dir: [Math.sign(x) * 0.15, 0.75, -0.6], palm: [0, -0.6, -0.8], rise: 0.05, grip })

export const spireClips = {
  // ---- Waiting ----
  roost: breath(folded, 5.2, 0.018),
  // One arm unfolds, feels along the wall for the shake of footsteps, and folds away again.
  feel: clip(folded, [
    [0, {}],
    [0.9, { handR: { at: [0.42, 0.22, -1.5], grip: 0.5, out: [0.9, 0.8, 0.6] }, neck: [0.45, -0.25, 0] }],
    [1.7, { handR: { at: [0.62, 0, -2.0], grip: 0, dir: [0.2, 0, -1], rise: 1 }, head: [0.4, -0.3, 0.7] }],
    [2.0, { handR: { at: [0.6, 0.05, -1.96], grip: 0.35 } }],
    [2.2, { handR: { at: [0.62, 0, -2.0], grip: 0 } }],
    [2.45, { handR: { at: [0.6, 0.05, -1.96], grip: 0.35 } }],
    [2.65, { handR: { at: [0.62, 0, -2.0], grip: 0 }, head: [0.4, -0.3, 1.5] }],
    [4.1, { handR: { at: [0.62, 0, -2.0] } }],
    [5.2, folded],
  ]),
  idle: breath(crawl, 3.4, 0.03),
  // Sits up like a dog at a door and turns its head until it is upside down.
  listen: clip(crawl, [
    [0, {}],
    [0.8, { hips: [0, 0.62, 0.6], turn: [-0.95, 0, 0], spine: [-0.2, 0, 0], neck: [0.55, 0, 0], handL: { at: [-0.4, 0, -0.95] }, handR: { at: [0.4, 0, -0.95] } }],
    [1.5, { neck: [0.55, 0.15, 0.5], head: [0.4, 0.1, 0.5] }],
    [2.1, { neck: [0.5, 0.15, 1.45], head: [0.35, 0.1, 1.5] }],
    [3.6, { neck: [0.5, -0.2, 1.5], head: [0.35, -0.2, 1.55] }],
    [3.8, { neck: [0.6, 0, 0], head: [0.5, 0, 0] }],
    [4.8, crawl],
  ]),
  alert: clip(crawl, [
    [0, {}],
    [0.09, { head: [0.75, 0.12, -0.5], neck: [0.95, 0, 0], hips: [0, 0.5, 0.6] }],
    [0.5, { head: [0.7, 0, -0.45], hips: [0, 0.5, 0.6] }],
    [0.75, { head: [0.6, 0, 0.2], jaw: 0.3, hips: [0, 0.75, 0.5] }],
    [1.1, crawl],
  ]),
  // Hands hooked over an edge, only the brow and the eyes above it.
  peer: clip(
    vary(crawl, {
      hips: [0, 0.46, 0.75],
      neck: [0.15, 0, 0],
      head: [-0.35, 0, 0],
      handL: { at: [-0.42, -0.1, -1.12], dir: [0, -1, -0.12], palm: [0, 0, 1], rise: 0.6, grip: 0.35 },
      handR: { at: [0.42, -0.1, -1.12], dir: [0, -1, -0.12], palm: [0, 0, 1], rise: 0.6, grip: 0.35 },
    }),
    [
      [0, {}],
      [0.6, { hips: [0, 0.46, 0.62], head: [-0.2, 0, 0] }],
      [1.9, { hips: [0, 0.46, 0.62], head: [-0.2, 0.1, 0.12] }],
      [2.2, { hips: [0, 0.46, 0.68] }],
      [3.0, { hips: [0, 0.46, 0.62] }],
    ]
  ),
  // ---- Going for you ----
  // Draws up on itself, elbows climbing, until it is all spring.
  coil: clip(crawl, [
    [0, {}],
    [0.42, { hips: [0, 0.38, 0.2], turn: [-1.5, 0, 0], spine: [0.42, 0, 0], neck: [0.75, 0, 0], head: [0.5, 0, 0.5], jaw: 0.25, handL: { at: [-0.5, 0, -0.78], out: [-0.45, 1, 0.8] }, handR: { at: [0.5, 0, -0.78], out: [0.45, 1, 0.8] }, footL: { at: [-0.42, 0, 0.42] }, footR: { at: [0.42, 0, 0.42] } }],
    [0.8, { hips: [0, 0.34, 0.26], jaw: 0.6, head: [0.5, 0, -0.35] }],
    [0.9, { hips: [0, 0.32, 0.3], jaw: 0.9, head: [0.55, 0, 0] }],
  ]),
  // In the air it opens out, further than there is any right to.
  leap: clip(
    vary(crawl, {
      hips: [0, 0.75, 0.55],
      turn: [-1.2, 0, 0],
      spine: [-0.35, 0, 0],
      jaw: 1.0,
      footL: { at: [-0.3, 0.45, 2.0], out: [-1, 0.4, -0.2], dir: [-0.2, -0.4, 1], palm: [0, -1, -0.3], rise: 0 },
      footR: { at: [0.3, 0.45, 2.0], out: [1, 0.4, -0.2], dir: [0.2, -0.4, 1], palm: [0, -1, -0.3], rise: 0 },
      handL: up(-1.1, 1.35, -1.95),
      handR: up(1.1, 1.35, -1.95),
    }),
    [
      [0, {}],
      [0.45, { handL: up(-1.35, 1.0, -1.5), handR: up(1.35, 1.0, -1.5), footL: { at: [-0.75, 0.35, 1.35] }, footR: { at: [0.75, 0.35, 1.35] } }],
      [0.9, { handL: { at: [-0.45, 0.25, -2.0], dir: [0.1, -0.4, -1], palm: [0, -1, 0.3], grip: 0.1 }, handR: { at: [0.45, 0.25, -2.0], dir: [-0.1, -0.4, -1], palm: [0, -1, 0.3], grip: 0.1 }, footL: { at: [-0.6, 0.15, 0.7], dir: [-0.4, -0.2, -1], palm: [0, -1, 0.2], rise: 0.6 }, footR: { at: [0.6, 0.15, 0.7], dir: [0.4, -0.2, -1], palm: [0, -1, 0.2], rise: 0.6 } }],
    ]
  ),
  land: clip(vary(crawl, { hips: [0, 0.34, 0.5], spine: [-0.3, 0, 0], neck: [0.95, 0, 0], jaw: 0.8, handL: { at: [-0.72, 0, -1.15] }, handR: { at: [0.72, 0, -1.15] }, footL: { at: [-0.75, 0, 0.35] }, footR: { at: [0.75, 0, 0.35] } }), [
    [0, {}],
    [0.12, { hips: [0, 0.26, 0.45], spine: [-0.42, 0, 0] }],
    [0.45, { hips: [0, 0.42, 0.5], head: [0.6, 0.35, 0] }],
    [0.62, { head: [0.6, -0.35, 0], jaw: 0.2 }],
    [0.85, crawl],
  ]),
  // Rears and drags both hands down through whatever is there, one after the other.
  rake: clip(crawl, [
    [0, {}],
    [0.34, { ...reared, handR: up(0.85, 2.75, -0.35), handL: { at: [-0.75, 1.1, -0.9] }, spine: [-0.15, -0.35, 0.1], jaw: 0.5 }],
    [0.5, { handR: up(0.95, 2.8, -0.2), jaw: 0.9 }],
    [0.64, { spine: [-0.85, 0.5, -0.1], hips: [0, 1.25, 0.05], handR: { at: [-0.25, 0.75, -1.75], out: [1, 0.4, 0.2], dir: [-0.5, -0.6, -0.6], palm: [-0.5, -0.4, 0.5], rise: 0, grip: 0.1 }, handL: up(-0.95, 2.6, -0.2) }],
    [0.86, { spine: [-0.85, -0.55, 0.1], hips: [0, 1.2, -0.05], handL: { at: [0.3, 0.6, -1.8], out: [-1, 0.4, 0.2], dir: [0.5, -0.6, -0.6], palm: [0.5, -0.4, 0.5], rise: 0, grip: 0.1 }, handR: { at: [-0.35, 0.35, -0.9] } }],
    [1.2, { ...crawl, hips: [0, 0.75, 0.3], jaw: 0.3 }],
    [1.6, crawl],
  ]),
  // The rule: an arm folded back on itself, joint by joint, then all of it at once.
  unfold: clip(crawl, [
    [0, {}],
    [0.24, { hips: [0, 0.72, 0.5], turn: [-1.05, 0.3, 0], neck: [0.55, -0.2, 0], handR: { at: [0.42, 0.95, -0.75], out: [0.7, 0.5, 0.9], dir: [0, 0.1, -1], palm: [0, -1, 0], rise: 0.6, grip: 0.4 } }],
    [0.44, { handR: { at: [0.38, 1.0, -0.45], out: [0.55, 0.7, 1], rise: 0.9, grip: 0.7 }, jaw: 0.35 }],
    [0.72, { hips: [0, 0.7, 0.62], handR: { at: [0.36, 1.02, -0.32], out: [0.45, 0.9, 1], rise: 1, grip: 0.8 }, jaw: 0.6 }],
    [0.82, { hips: [0, 0.75, 0.05], turn: [-1.2, -0.35, 0], neck: [0.7, 0.2, 0], handR: { at: [0.05, 1.05, -2.9], out: [1, 0.3, 0], dir: [0, -0.05, -1], palm: [0, -1, 0], rise: 0, grip: -0.15 }, jaw: 1 }],
    [1.05, { handR: { at: [0.08, 0.95, -2.85] } }],
    [1.5, { ...crawl, handR: { ...crawl.handR, at: [0.62, 0.3, -1.4] } }],
    [1.75, crawl],
  ]),
  // Both palms, and all its weight behind them.
  shove: clip(crawl, [
    [0, {}],
    [0.4, { ...reared, handL: { at: [-0.4, 1.45, -0.55], out: [-1, 0.2, 0.6], dir: [0, 1, -0.2], palm: [0, 0, -1], rise: 0.2, grip: -0.1 }, handR: { at: [0.4, 1.45, -0.55], out: [1, 0.2, 0.6], dir: [0, 1, -0.2], palm: [0, 0, -1], rise: 0.2, grip: -0.1 }, spine: [0.1, 0, 0], hips: [0, 1.3, 0.5] }],
    [0.58, { hips: [0, 1.28, 0.6] }],
    [0.68, { hips: [0, 1.15, -0.15], spine: [-0.65, 0, 0], handL: { at: [-0.32, 1.55, -2.0] }, handR: { at: [0.32, 1.55, -2.0] }, jaw: 0.9 }],
    [0.92, { hips: [0, 1.1, -0.1] }],
    [1.35, crawl],
  ]),
  // Lying along a roof or a bonnet, holding on with three and hammering with one.
  ride: clip(
    vary(crawl, { hips: [0, 0.3, 0.5], spine: [-0.25, 0, 0], neck: [0.9, 0, 0], handL: { at: [-0.75, -0.25, -1.0], dir: [-0.4, -0.9, 0], palm: [0.9, -0.3, 0], grip: 0.4 }, handR: { at: [0.75, -0.25, -1.0], dir: [0.4, -0.9, 0], palm: [-0.9, -0.3, 0], grip: 0.4 }, footL: { at: [-0.7, -0.2, 0.5] }, footR: { at: [0.7, -0.2, 0.5] } }),
    [
      [0, {}],
      [0.4, { handR: up(0.55, 1.25, -0.7), spine: [-0.05, -0.2, 0], jaw: 0.5 }],
      [0.58, { handR: up(0.55, 1.35, -0.6), jaw: 0.9 }],
      [0.7, { spine: [-0.45, 0.2, 0], handR: { at: [0.1, -0.1, -1.5], dir: [0, -0.8, -0.6], palm: [0, -0.6, 0.8], rise: 0.1, grip: 0.1 } }],
      [1.2, { handR: { at: [0.75, -0.25, -1.0], dir: [0.4, -0.9, 0], palm: [-0.9, -0.3, 0], grip: 0.4, rise: 1 }, spine: [-0.25, 0, 0], jaw: 0.1 }],
    ],
    true
  ),
  // ---- Hurt ----
  stagger: clip(crawl, [
    [0, {}],
    [0.1, { hips: [0.05, 0.42, 0.75], spine: [0.35, 0.3, 0.2], neck: [1.2, 0.3, 0.3], head: [0.9, 0.2, 0.6], jaw: 1.1, handR: { at: [0.5, 0.75, -0.8], grip: 0.9 } }],
    [0.4, { hips: [-0.12, 0.36, 0.72], spine: [0.1, -0.25, -0.2], head: [0.2, -0.3, -0.7], handR: { at: [0.82, 0, -0.9], grip: 0.2 }, handL: { at: [-0.8, 0, -1.0] } }],
    [0.8, { hips: [0, 0.5, 0.62], jaw: 0.3 }],
    [1.05, crawl],
  ]),
  // Off a wall: every joint shuts, one after another, and what lands is a bundle.
  dieFolding: clip(crawl, [
    [0, {}],
    [0.12, { neck: [1.3, 0.2, 0.4], head: [1.0, 0, 0.8], jaw: 1.2, hips: [0, 0.75, 0.5], spine: [0.3, 0, 0] }],
    [0.42, { handR: { at: [0.15, 0.7, -0.75], out: [0.7, 0.6, 1], grip: 1.0, rise: 1 }, footR: { at: [0.3, 0.4, 0.1] }, hips: [0.05, 0.55, 0.4], turn: [-1.1, 0, 0.6] }],
    [0.68, { handL: { at: [-0.45, 0.3, -0.7], out: [-0.7, 0.6, 1], grip: 1.0, rise: 1 }, footL: { at: [-0.25, 0.1, -0.15] }, hips: [0.1, 0.3, 0.3], turn: [-0.6, 0.1, 1.15], spine: [-0.55, 0, 0], neck: [0.2, 0.2, 0.2], head: [0.2, 0.2, 0.3] }],
    [0.95, { hips: [0.15, 0.2, 0.25], turn: [-0.05, 0.25, 1.5], spine: [-1.0, 0, 0.12], neck: [-0.5, 0.1, 0.1], head: [-0.3, 0.3, 0.2], jaw: 0.6, handR: { at: [-0.35, 0.45, -0.6], out: [0.3, 1, 0.3] }, handL: { at: [-0.55, 0.12, -0.75], out: [-0.4, 0.3, -0.6] }, footR: { at: [-0.05, 0.4, -0.35], out: [0, 0.6, -1] }, footL: { at: [-0.05, 0.1, -0.45], out: [0, 0.1, -1] } }],
    [1.3, { handR: { at: [-0.4, 0.3, -0.65], grip: 1.2 }, footR: { at: [0, 0.26, -0.4] }, spine: [-1.15, 0, 0.05] }],
    [1.8, { handR: { at: [-0.45, 0.16, -0.75] }, head: [-0.4, 0.3, 0.2] }],
    [2.6, { handR: { at: [-0.5, 0.08, -0.85], grip: 0.9 }, jaw: 0.75 }],
  ]),
  // On the ground: it rears, and the neck lets go of all its turns at once.
  dieUnwinding: clip(crawl, [
    [0, {}],
    [0.3, { ...reared, handL: up(-0.75, 2.3, -0.6), handR: up(0.7, 2.0, -0.7), neck: [0.9, 0, 0], head: [0.6, 0, 0], jaw: 1.2, spine: [0.15, 0, 0] }],
    [0.55, { neck: [0.7, 0.4, 2.2], head: [0.5, 0.3, 1.9] }],
    [0.8, { neck: [0.4, -0.3, 4.6], head: [0.2, 0, 3.0], hips: [0.02, 1.35, 0.35] }],
    [1.1, { neck: [-0.4, 0, 5.4], head: [-0.6, 0, 3.6], jaw: 0.9, handL: { at: [-0.7, 0.9, -0.5], grip: 0.6 }, handR: { at: [0.65, 0.8, -0.6], grip: 0.6 } }],
    [1.45, { hips: [0.05, 0.75, 0.35], turn: [-0.75, 0.1, 0.1], spine: [-0.75, 0.1, 0], handL: { ...crawl.handL, at: [-0.7, 0.02, -0.9] }, handR: { ...crawl.handR, at: [0.85, 0.02, -0.7] } }],
    [1.75, { hips: [0.1, 0.2, 0.4], turn: [-1.5, 0.15, 0.12], spine: [-0.05, 0.1, 0.1], neck: [-0.05, 0.2, 5.5], head: [0.1, 0.3, 3.7], handL: { at: [-0.95, 0.02, -1.25], out: [-1, 0.45, 0.1], rise: 0.4 }, handR: { at: [1.15, 0.02, -0.6], out: [1, 0.4, 0.6], rise: 0.4 }, footL: { at: [-0.85, 0.02, 0.9], out: [-1, 0.35, -0.2], rise: 0.3 }, footR: { at: [0.55, 0.02, 1.35], out: [1, 0.35, 0], rise: 0.3 } }],
    [1.88, { hips: [0.1, 0.24, 0.4] }],
    [2.05, { hips: [0.1, 0.14, 0.4], jaw: 0.5 }],
    [2.9, { handR: { grip: 0.7 } }],
  ]),
}
export type SpireClip = keyof typeof spireClips

const limbAt = 24
/** A limb's part in a stride: 0 to `hold` it is planted and the body passes over it; then it swings. */
function step(p: number, hold: number) {
  p -= Math.floor(p)
  if (p < hold) return { along: 0.5 - p / hold, up: 0 }
  const u = (p - hold) / (1 - hold),
    e = u * u * (3 - 2 * u)
  return { along: e - 0.5, up: Math.sin(Math.PI * Math.min(1, u * 1.08)) ** 0.8 }
}

/** Metres it covers in one cycle of its four limbs, creeping and at speed. */
export const spireStride = { creep: 1.7, run: 3.6 }
const low = flatten(vary(crawl, { hips: [0, 0.46, 0.5], turn: [-1.44, 0, 0], handL: { at: [-0.72, 0, -1.35] }, handR: { at: [0.72, 0, -1.35] }, footL: { at: [-0.72, 0, 0.42] }, footR: { at: [0.72, 0, 0.42] } }))
const fast = flatten(vary(crawl, { hips: [0, 0.68, 0.5], turn: [-1.28, 0, 0], spine: [-0.2, 0, 0], jaw: 0.25 }))
const work = blank()

/**
 * Walking and running, planted: pace 0 creeps and 1 runs, phase counts cycles.
 * lame: how useless the left arm is.
 */
export function spireGait(phase: number, pace: number, lame: number, out: Flat) {
  out.set(low)
  mix(out, fast, pace)
  const cover = spireStride.creep + (spireStride.run - spireStride.creep) * pace,
    hold = 0.72 - 0.3 * pace,
    turn = phase * Math.PI * 2
  // Creeping, one limb at a time; running, the hands and then the feet.
  const beat = [0, 0.5 - 0.38 * pace, 0.76 - 0.3 * pace, 0.26 + 0.28 * pace]
  for (let i = 0; i < 4; i++) {
    const o = limbAt + i * 14,
      s = step(phase + beat[i], hold)
    const bad = i === 0 ? lame : 0
    out[o + 2] -= s.along * cover * hold * (1 - 0.65 * bad)
    out[o + 1] += s.up * (0.26 + 0.22 * pace) * (1 - 0.8 * bad)
    out[o] += (out[o] > 0 ? 1 : -1) * s.up * 0.12
    // Fingers trail as a hand leaves and spread as it comes down.
    out[o + 7] -= s.up * (0.9 - 1.5 * Math.max(0, s.along))
    out[o + 13] += s.up * (0.55 - 0.9 * Math.max(0, s.along)) + 0.5 * bad
  }
  out[1] += Math.sin(turn * (2 - pace)) * (0.025 + 0.075 * pace)
  out[3] += Math.sin(turn + 0.6) * 0.16 * pace
  out[6] -= Math.sin(turn + 0.2) * 0.34 * pace
  // A lizard's sway, creeping.
  out[4] += Math.sin(turn) * 0.13 * (1 - pace)
  out[7] -= Math.sin(turn) * 0.34 * (1 - pace)
  out[10] += Math.sin(turn) * 0.2 * (1 - pace)
  out[8] += lame * 0.18
  out[1] -= lame * 0.08
  return out
}

/** How long each committed move lasts, and when it lands, for the simulation. */
export const spireTiming = {
  coil: spireClips.coil.length,
  land: spireClips.land.length,
  rake: { length: spireClips.rake.length, blows: [0.62, 0.84] },
  unfold: { length: spireClips.unfold.length, blows: [0.8] },
  shove: { length: spireClips.shove.length, blows: [0.67] },
  ride: { length: spireClips.ride.length, blows: [0.69] },
  stagger: spireClips.stagger.length,
}
export { mirrored, work as spireScratch }
