// The Gorger's moves as poses, one clip to a move and by its name. Turns are
// in degrees from the sculpt, which already stands hunched: +x swings a
// hanging limb forward and tips the head and chest up; +y turns to its left;
// +z swings a hanging limb out to its right.
//
// Each blow has the same bones to it: a wind-up you can read from across the
// street, a strike quicker than the eye would like, and a long heavy
// recovery, with the hands and the hanging bag arriving late.
import { compile, mirror, mix, type Clip, type ClipSpec, type Pose } from './clip'
import { gorgerMoves } from './gorgerMind'

const digits = (s: 'l' | 'r', curl: number, spread = 0): Pose => {
  const k = s === 'r' ? 1 : -1
  return {
    [`a1_${s}`]: [curl * 0.7, 0, -k * spread], [`a2_${s}`]: [-curl * 1.1, 0, 0],
    [`b1_${s}`]: [curl * 0.75, 0, 0], [`b2_${s}`]: [-curl * 1.2, 0, 0],
    [`c1_${s}`]: [curl * 0.65, 0, k * spread], [`c2_${s}`]: [-curl, 0, 0],
    [`d1_${s}`]: [-curl * 0.5, 0, -k * spread], [`d2_${s}`]: [curl * 0.8, 0, 0],
  }
}
const hands = (curl: number, spread = 0) => mix(digits('l', curl, spread), digits('r', curl, spread))
const both = (p: Pose) => mix(p, mirror(p))

// The people under the skin, who do not stop.
const stir = (t: number): [number, Pose][] => [
  [0, { rider1: [0, 0, 0], rider2: [0, 0, 0], rider3: [0, 0, 0], rider4: [0, 0, 0] }],
  [t * 0.22, { rider2: [4, -3, 5], rider4: [-3, 2, 0] }],
  [t * 0.4, { rider1: [-5, 4, -3], rider3: [3, 0, 4] }],
  [t * 0.55, { rider2: [-2, 2, -2], rider1: [3, -3, 4] }],
  [t * 0.78, { rider4: [4, -3, 3], rider3: [-4, 3, -2] }],
  [t, { rider1: [0, 0, 0], rider2: [0, 0, 0], rider3: [0, 0, 0], rider4: [0, 0, 0] }],
]
const loop = (time: number, keys: [number, Pose][]): ClipSpec => ({ time, loop: true, keys: [...keys, ...stir(time)].sort((a, b) => a[0] - b[0]) })
const once = (time: number, keys: [number, Pose][]): ClipSpec => ({ time, keys })

const breath = (t: number, deep: number): [number, Pose][] => [
  [0, { chest: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], belly: [0, 0, 0], crop1: [0, 0, 0], hump: [0, 0, 0] }],
  [t * 0.42, { chest: [deep, 0, 0], spine: [-deep * 0.4, 0, 0], neck: [-deep * 0.8, 0, 0], belly: [deep, 0, 0], crop1: [-deep * 0.8, 0, 0], hump: [-deep, 0, 0] }],
  [t, { chest: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], belly: [0, 0, 0], crop1: [0, 0, 0], hump: [0, 0, 0] }],
]
const hunch: Pose = { spine: [-10, 0, 0], chest: [-12, 0, 0], neck: [12, 0, 0], head: [10, 0, 0] }

export const gorgerClips: Record<string, ClipSpec> = {
  // Standing over the street, swaying, a hand never quite still.
  idle: loop(5.2, [
    ...breath(5.2, 3),
    [0, mix({ hips: [0, 0, 0], head: [0, 0, 0], jaw: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0], fore_r: [0, 0, 0], fore_l: [0, 0, 0], hand_r: [0, 0, 0] }, hands(0))],
    [1.5, mix({ hips: [0, 0, 2.5], head: [-4, 9, 7], arm_r: [4, 0, 3], fore_r: [6, 0, 0] }, digits('r', 14, 4))],
    [2.7, mix({ hips: [0, 2, -1], head: [2, -6, -9], jaw: [-6, 0, 0], arm_l: [5, 0, -3], fore_l: [7, 0, 0], hand_r: [-9, 0, 0] }, digits('l', 12, 3))],
    [3.0, { head: [5, -14, -14] }],
    [4.0, mix({ hips: [0, -2, -2.5], jaw: [2, 0, 0] }, digits('r', -6, 8))],
    [5.2, mix({ hips: [0, 0, 0], head: [0, 0, 0], jaw: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0], fore_r: [0, 0, 0], fore_l: [0, 0, 0], hand_r: [0, 0, 0] }, hands(0))],
  ]),
  // It stops breathing to hear better. So does whatever is inside it.
  listen: once(2.6, [
    [0, { head: [0, 0, 0], neck: [0, 0, 0], chest: [0, 0, 0], spine: [0, 0, 0], jaw: [0, 0, 0] }],
    [0.35, { head: [12, 34, 24], neck: [6, 14, 6], chest: [4, 8, 0], jaw: [6, 0, 0] }],
    [1.05, { head: [12, 35, 25], neck: [6, 14, 6], chest: [4, 8, 0] }],
    [1.25, { head: [10, -36, -22], neck: [5, -16, -5], chest: [4, -9, 0], spine: [0, -5, 0] }],
    [2.1, { head: [10, -37, -23], neck: [5, -16, -5], chest: [4, -9, 0], jaw: [0, 0, 0] }],
    [2.6, { head: [0, 0, 0], neck: [0, 0, 0], chest: [0, 0, 0], spine: [0, 0, 0] }],
  ]),
  // One hand goes round the bag and settles what is in there, almost kindly.
  pat: once(3.2, [
    [0, mix({ arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], head: [0, 0, 0], neck: [0, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0], clav_r: [0, 0, 0] }, digits('r', 0))],
    [0.7, mix({ clav_r: [0, 14, 0], arm_r: [38, 26, -26], fore_r: [62, 30, -36], hand_r: [18, 0, -14], head: [-22, -6, 6], neck: [-10, 0, 0] }, digits('r', 34, 6))],
    [1.0, { fore_r: [54, 32, -40], crop2: [-7, 0, 3], crop3: [-9, 0, 4] }],
    [1.3, { fore_r: [63, 29, -35], crop2: [2, 0, 0], crop3: [3, 0, 0] }],
    [1.6, { fore_r: [54, 32, -40], crop2: [-7, 0, 3], crop3: [-9, 0, 4], head: [-26, -10, 12] }],
    [2.0, { fore_r: [62, 30, -36], crop2: [1, 0, 0], crop3: [2, 0, 0] }],
    [2.35, mix({ arm_r: [36, 25, -25], hand_r: [18, 0, -14], head: [-20, 0, 4], neck: [-10, 0, 0] }, digits('r', 30, 6))],
    [3.2, mix({ clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], head: [0, 0, 0], neck: [0, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0] }, digits('r', 0))],
  ]),
  // Down on its elbows over a body, tearing with the whole of its back.
  feed: loop(2.3, [
    [0, mix({ 'hips:at': [0, -0.22, 0.1], hips: [-10, 0, 0], spine: [-30, 0, 0], chest: [-28, 0, 0], neck: [-16, 0, 0], head: [-6, 0, 0], jaw: [-20, 0, 0], crop1: [28, 0, 0], crop2: [16, 0, 0] }, both({ arm_r: [34, 0, 14], fore_r: [30, 0, -10] }), hands(36, 8))],
    [0.5, { chest: [-33, 7, 5], neck: [-22, 10, 9], head: [-10, 18, 14], jaw: [-34, 0, 0] }],
    [0.72, { chest: [-15, -8, -4], neck: [10, -12, -10], head: [20, -20, -18], jaw: [-4, 0, 0], arm_r: [42, 0, 12], arm_l: [28, 0, -16] }],
    [1.15, { chest: [-20, -3, 0], neck: [6, 0, 0], head: [12, 0, 6], jaw: [-16, 0, 0] }],
    [1.6, { chest: [-33, -6, -5], neck: [-20, -9, -8], head: [-8, -15, -12], jaw: [-32, 0, 0] }],
    [1.82, { chest: [-18, 6, 3], neck: [6, 10, 8], head: [15, 16, 15], jaw: [-3, 0, 0], arm_r: [30, 0, 16], arm_l: [40, 0, -12] }],
    [2.3, mix({ 'hips:at': [0, -0.22, 0.1], hips: [-10, 0, 0], spine: [-30, 0, 0], chest: [-28, 0, 0], neck: [-16, 0, 0], head: [-6, 0, 0], jaw: [-20, 0, 0], crop1: [28, 0, 0], crop2: [16, 0, 0] }, both({ arm_r: [34, 0, 14], fore_r: [30, 0, -10] }), hands(36, 8))],
  ]),
  // Head thrown back, and it goes down. You can watch it go down.
  gulp: once(2.4, [
    [0, { chest: [-20, 0, 0], spine: [-22, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [-20, 0, 0], crop1: [18, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0] }],
    [0.5, { chest: [16, 0, 0], spine: [6, 0, 0], neck: [26, 0, 0], head: [30, 0, 0], jaw: [-44, 0, 0], crop1: [-14, 0, 0], arm_r: [-10, 0, 16], arm_l: [-10, 0, -16] }],
    [0.85, { neck: [18, 0, 0], head: [22, 0, 0], jaw: [-8, 0, 0], crop1: [-26, 0, 0] }],
    [1.05, { neck: [30, 0, 0], head: [32, 0, 0], jaw: [-22, 0, 0], crop1: [-8, 0, 0], crop2: [-18, 0, 0] }],
    [1.4, { neck: [16, 0, 0], head: [18, 0, 5], jaw: [0, 0, 0], crop1: [4, 0, 0], crop2: [6, 0, 0], crop3: [-16, 0, 0], belly: [-8, 0, 0] }],
    [1.75, { crop1: [-3, 0, 0], crop2: [-4, 0, 0], crop3: [7, 0, 0], belly: [5, 0, 0], chest: [6, 0, 0] }],
    [2.4, { chest: [0, 0, 0], spine: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [0, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0], belly: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0] }],
  ]),
  // One arm trails behind with somebody in it.
  drag: loop(2.4, [
    ...breath(2.4, 4),
    [0, mix({ hips: [0, -8, 2], spine: [-14, -8, 0], head: [6, 12, 4], clav_r: [0, -18, 0], arm_r: [-46, 0, 16], fore_r: [-8, 0, 0], hand_r: [-24, 0, 0], arm_l: [6, 0, -6] }, digits('r', 62), digits('l', 10))],
    [0.6, { hips: [0, -10, -4], arm_r: [-40, 0, 14], arm_l: [22, 0, -6], fore_l: [14, 0, 0] }],
    [1.2, { hips: [0, -8, 3], arm_r: [-50, 0, 17], head: [4, -22, -8], arm_l: [-8, 0, -6], fore_l: [4, 0, 0] }],
    [1.8, { hips: [0, -10, -3], arm_r: [-42, 0, 15], head: [6, 20, 6], arm_l: [16, 0, -6], fore_l: [12, 0, 0] }],
    [2.4, mix({ hips: [0, -8, 2], spine: [-14, -8, 0], head: [6, 12, 4], clav_r: [0, -18, 0], arm_r: [-46, 0, 16], fore_r: [-8, 0, 0], hand_r: [-24, 0, 0], arm_l: [6, 0, -6] }, digits('r', 62), digits('l', 10))],
  ]),
  // The head comes round first. Then everything it has eaten turns to look too.
  alert: once(1.8, [
    [0, { head: [0, 0, 0], neck: [0, 0, 0], chest: [0, 0, 0], jaw: [0, 0, 0], rider1: [0, 0, 0], rider2: [0, 0, 0], rider3: [0, 0, 0], rider4: [0, 0, 0] }],
    [0.16, { head: [14, 0, 20], neck: [10, 0, 0] }],
    [0.8, { head: [15, 0, 21], neck: [11, 0, 0], chest: [10, 0, 0], jaw: [2, 0, 0], arm_r: [-6, 0, 12], arm_l: [-6, 0, -12], rider1: [-9, 6, 5], rider2: [-8, -7, -5] }],
    [1.1, mix({ head: [16, 0, -10], jaw: [-26, 0, 0], rider3: [-8, 6, 4], rider4: [-9, -5, 3] }, hands(-14, 14))],
    [1.8, mix(hunch, { jaw: [-6, 0, 0], arm_r: [0, 0, 6], arm_l: [0, 0, -6], rider1: [0, 0, 0], rider2: [0, 0, 0], rider3: [0, 0, 0], rider4: [0, 0, 0] }, hands(6))],
  ]),
  // Low, slow, the head dead level, and perfectly still when you look.
  stalk: loop(3.4, [
    [0, mix({ 'hips:at': [0, -0.16, 0], hips: [-6, 0, 1], spine: [-16, 0, 0], chest: [-14, 0, 0], neck: [20, 0, 0], head: [12, 0, 6], jaw: [3, 0, 0], arm_r: [16, 0, 4], arm_l: [-6, 0, -4], fore_r: [10, 0, 0], fore_l: [4, 0, 0] }, hands(18, 5))],
    [0.85, { hips: [-6, 3, -1.5] }],
    [1.7, mix({ hips: [-6, 0, 1], head: [12, 0, -8], arm_r: [-6, 0, 4], arm_l: [16, 0, -4], fore_r: [4, 0, 0], fore_l: [10, 0, 0] }, hands(4, 9))],
    [2.55, { hips: [-6, -3, -1.5] }],
    [3.4, mix({ 'hips:at': [0, -0.16, 0], hips: [-6, 0, 1], spine: [-16, 0, 0], chest: [-14, 0, 0], neck: [20, 0, 0], head: [12, 0, 6], jaw: [3, 0, 0], arm_r: [16, 0, 4], arm_l: [-6, 0, -4], fore_r: [10, 0, 0], fore_l: [4, 0, 0] }, hands(18, 5))],
  ]),
  walk: loop(2, [
    [0, mix({ hips: [0, 6, 5], spine: [-6, -5, -3], chest: [-6, -5, -4], neck: [6, 4, 2], head: [6, 3, 5], jaw: [-4, 0, 0], arm_r: [22, 0, 2], arm_l: [-16, 0, -4], fore_r: [10, 0, 0], fore_l: [2, 0, 0] }, digits('r', -6, 6), digits('l', 20))],
    [0.5, { hips: [-2, 0, 0], jaw: [-9, 0, 0], crop1: [3, 0, 0] }],
    [1, mix({ hips: [0, -6, -5], spine: [-6, 5, 3], chest: [-6, 5, 4], neck: [6, -4, -2], head: [6, -3, -5], jaw: [-4, 0, 0], arm_r: [-16, 0, 4], arm_l: [22, 0, -2], fore_r: [2, 0, 0], fore_l: [10, 0, 0] }, digits('r', 20), digits('l', -6, 6))],
    [1.5, { hips: [-2, 0, 0], jaw: [-9, 0, 0], crop1: [3, 0, 0] }],
    [2, mix({ hips: [0, 6, 5], spine: [-6, -5, -3], chest: [-6, -5, -4], neck: [6, 4, 2], head: [6, 3, 5], jaw: [-4, 0, 0], arm_r: [22, 0, 2], arm_l: [-16, 0, -4], fore_r: [10, 0, 0], fore_l: [2, 0, 0] }, digits('r', -6, 6), digits('l', 20))],
  ]),
  lope: loop(1.16, [
    [0, mix({ 'hips:at': [0, -0.1, 0], hips: [-10, 4, 4], spine: [-18, -4, -3], chest: [-8, -6, -4], neck: [18, 0, 0], head: [14, 0, 6], jaw: [-18, 0, 0], arm_r: [48, 0, 6], arm_l: [-26, 0, -8], fore_r: [22, 0, 0], fore_l: [8, 0, 0], crop1: [10, 0, 0] }, hands(12, 8))],
    [0.29, { 'hips:at': [0, 0.06, 0], spine: [-10, 0, 0], jaw: [-26, 0, 0], crop1: [-6, 0, 0] }],
    [0.58, mix({ 'hips:at': [0, -0.1, 0], hips: [-10, -4, -4], spine: [-18, 4, 3], chest: [-8, 6, 4], head: [14, 0, -6], jaw: [-18, 0, 0], arm_r: [-26, 0, 8], arm_l: [48, 0, -6], fore_r: [8, 0, 0], fore_l: [22, 0, 0], crop1: [10, 0, 0] })],
    [0.87, { 'hips:at': [0, 0.06, 0], spine: [-10, 0, 0], jaw: [-26, 0, 0], crop1: [-6, 0, 0] }],
    [1.16, mix({ 'hips:at': [0, -0.1, 0], hips: [-10, 4, 4], spine: [-18, -4, -3], chest: [-8, -6, -4], neck: [18, 0, 0], head: [14, 0, 6], jaw: [-18, 0, 0], arm_r: [48, 0, 6], arm_l: [-26, 0, -8], fore_r: [22, 0, 0], fore_l: [8, 0, 0], crop1: [10, 0, 0] }, hands(12, 8))],
  ]),
  // Rises, opens, roars, drops onto its hands. The street has a second to move.
  'charge-tell': once(1.05, [
    [0, { 'hips:at': [0, 0, 0], hips: [0, 0, 0], spine: [-6, 0, 0], chest: [-6, 0, 0], neck: [6, 0, 0], head: [6, 0, 0], jaw: [-6, 0, 0] }],
    [0.38, mix({ 'hips:at': [0, 0.08, 0.06], hips: [8, 0, 0], spine: [14, 0, 0], chest: [20, 0, 0], neck: [10, 0, 0], head: [14, 0, 0], jaw: [-50, 0, 0], crop1: [-16, 0, 0] }, both({ clav_r: [0, 0, 8], arm_r: [-24, 0, 46], fore_r: [30, 0, 0] }), hands(-20, 16))],
    [0.68, mix({ jaw: [-54, 0, 0], head: [12, 0, 8] }, both({ arm_r: [-26, 0, 50] }))],
    [0.95, mix({ 'hips:at': [0, -0.24, 0.10], hips: [-16, 0, 0], spine: [-26, 0, 0], chest: [-16, 0, 0], neck: [24, 0, 0], head: [20, 0, 0], jaw: [-22, 0, 0], crop1: [12, 0, 0] }, both({ clav_r: [0, 0, 0], arm_r: [32, 0, 10], fore_r: [6, 0, 0] }), hands(16, 10))],
    [1.05, { 'hips:at': [0, -0.26, 0.12], hips: [-18, 0, 0] }],
  ]),
  // Everything it has eaten thrown forward at once.
  charge: { ...loop(0.72, [
    [0, mix({ 'hips:at': [0, -0.06, 0], hips: [-16, 5, 3], spine: [-20, -4, 0], chest: [-12, -8, -4], neck: [30, 0, 0], head: [24, 0, 5], jaw: [-34, 0, 0], arm_r: [70, 0, 8], arm_l: [-34, 0, -12], fore_r: [26, 0, 0], fore_l: [10, 0, 0], crop1: [18, 0, 0], crop2: [12, 0, 0] }, hands(8, 10))],
    [0.18, { 'hips:at': [0, 0.12, 0], hips: [-10, 0, 0], spine: [-14, 0, 0], jaw: [-46, 0, 0], crop1: [-8, 0, 0], crop2: [-10, 0, 0] }],
    [0.36, mix({ 'hips:at': [0, -0.06, 0], hips: [-16, -5, -3], spine: [-20, 4, 0], chest: [-12, 8, 4], head: [24, 0, -5], jaw: [-34, 0, 0], arm_r: [-34, 0, 12], arm_l: [70, 0, -8], fore_r: [10, 0, 0], fore_l: [26, 0, 0], crop1: [18, 0, 0], crop2: [12, 0, 0] })],
    [0.54, { 'hips:at': [0, 0.12, 0], hips: [-10, 0, 0], spine: [-14, 0, 0], jaw: [-46, 0, 0], crop1: [-8, 0, 0], crop2: [-10, 0, 0] }],
    [0.72, mix({ 'hips:at': [0, -0.06, 0], hips: [-16, 5, 3], spine: [-20, -4, 0], chest: [-12, -8, -4], neck: [30, 0, 0], head: [24, 0, 5], jaw: [-34, 0, 0], arm_r: [70, 0, 8], arm_l: [-34, 0, -12], fore_r: [26, 0, 0], fore_l: [10, 0, 0], crop1: [18, 0, 0], crop2: [12, 0, 0] }, hands(8, 10))],
  ]) },
  // Into a wall. The bag goes on after the rest has stopped.
  crash: once(2.4, [
    [0, mix({ 'hips:at': [0, -0.2, -0.1], hips: [-20, 0, 0], spine: [-22, 0, 0], chest: [-10, 0, 0], neck: [20, 0, 0], head: [20, 0, 0], jaw: [-34, 0, 0], crop1: [20, 0, 0] }, both({ arm_r: [40, 0, 20], fore_r: [30, 0, 0] }))],
    [0.14, mix({ 'hips:at': [0, -0.1, 0.18], hips: [14, 6, 8], spine: [16, 6, 6], chest: [18, 0, 8], neck: [-34, 0, 20], head: [-20, 10, 26], jaw: [-50, 0, 0], crop1: [44, 0, 0], crop2: [20, 0, 0] }, both({ arm_r: [58, 0, 40], fore_r: [50, 0, 0] }), hands(-20, 18))],
    [0.7, mix({ 'hips:at': [0, -0.42, 0.24], hips: [-4, 8, 12], spine: [-26, 6, 10], chest: [-24, 0, 8], neck: [-24, 0, 12], head: [-26, 0, 24], jaw: [-30, 0, 0], crop1: [-16, 0, 0], crop2: [-6, 0, 0], arm_r: [28, 0, 22], arm_l: [44, 0, -26], fore_r: [6, 0, 0], fore_l: [14, 0, 0] }, hands(24, 6))],
    [1.2, { head: [-18, 12, -18], neck: [-20, 0, -10], chest: [-28, 0, 3], jaw: [-22, 0, 0], crop1: [4, 0, 0] }],
    [1.6, { head: [-24, -10, 18], neck: [-10, 0, 6], spine: [-28, 0, 4] }],
    [2.4, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-6, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0], fore_r: [0, 0, 0], fore_l: [0, 0, 0] }, hunch, hands(0))],
  ]),
  skid: once(0.9, [
    [0, mix({ 'hips:at': [0, -0.24, 0.1], hips: [-10, 0, 0], spine: [-10, 0, 0], chest: [4, 0, 0], neck: [16, 0, 0], head: [14, 0, 0], jaw: [-30, 0, 0], crop1: [40, 0, 0], crop2: [22, 0, 0] }, both({ arm_r: [44, 0, 16], fore_r: [8, 0, 0] }), hands(-10, 14))],
    [0.35, { 'hips:at': [0, -0.32, 0.16], hips: [2, 8, 4], spine: [-8, 6, 0], crop1: [16, 0, 0], crop2: [8, 0, 0], jaw: [-14, 0, 0] }],
    [0.9, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0], fore_r: [0, 0, 0], fore_l: [0, 0, 0] }, hunch, hands(0))],
  ]),
  // The far arm winds right round behind it, and comes back with all of them on the end.
  sweep: once(1.7, [
    [0, mix({ hips: [0, 0, 0], spine: [-10, 0, 0], chest: [-12, 0, 0], neck: [12, 0, 0], head: [10, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], arm_l: [0, 0, 0] }, digits('r', 0))],
    [0.5, mix({ 'hips:at': [0, -0.06, 0.06], hips: [0, -18, 5], spine: [0, -22, 6], chest: [2, -28, 8], neck: [6, 30, 0], head: [8, 30, -8], jaw: [-16, 0, 0], clav_r: [0, -26, 10], arm_r: [-40, -20, 64], fore_r: [34, 0, 0], hand_r: [-30, 0, 0], arm_l: [22, 0, -14] }, digits('r', -26, 16))],
    [0.68, { hips: [0, -20, 5], chest: [2, -31, 9], arm_r: [-44, -22, 68], fore_r: [38, 0, 0] }],
    [0.84, mix({ 'hips:at': [0, -0.14, -0.10], hips: [-6, 14, -3], spine: [-20, 18, -4], chest: [-20, 22, -8], neck: [16, -26, 0], head: [12, -20, 8], jaw: [-34, 0, 0], clav_r: [0, 22, 0], arm_r: [56, 30, 34], fore_r: [18, 0, 0], hand_r: [16, 0, 0], arm_l: [-26, 0, -20], crop1: [0, 0, 22], crop2: [0, 0, 16] }, digits('r', 10, 12))],
    [1.02, mix({ hips: [-6, 24, -5], spine: [-20, 26, -5], chest: [-18, 34, -8], arm_r: [54, 50, -30], fore_r: [44, 10, 0], hand_r: [30, 0, 0], crop1: [0, 0, -14], crop2: [0, 0, -20] }, digits('r', 40, 4))],
    [1.3, { hips: [-4, 22, -4], chest: [-18, 30, -6], arm_r: [46, 46, -34], crop1: [0, 0, 5], crop2: [0, 0, 8] }],
    [1.7, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], arm_l: [0, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0] }, hunch, digits('r', 0))],
  ]),
  // Both arms right up over the hump, a beat at the top, and down.
  slam: once(2.2, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0] }, hunch, both({ clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }), hands(0))],
    [0.62, mix({ 'hips:at': [0, 0.10, 0.10], hips: [10, 0, 0], spine: [20, 0, 0], chest: [24, 0, 0], neck: [2, 0, 0], head: [-4, 0, 0], jaw: [-40, 0, 0], crop1: [-20, 0, 0] }, both({ clav_r: [0, 0, 16], arm_r: [142, 0, 26], fore_r: [44, 0, 0], hand_r: [-20, 0, 0] }), hands(-22, 14))],
    [0.86, mix({ 'hips:at': [0, 0.14, 0.12], spine: [23, 0, 0], chest: [27, 0, 0], jaw: [-50, 0, 0] }, both({ arm_r: [150, 0, 24], fore_r: [52, 0, 0] }))],
    [1.02, mix({ 'hips:at': [0, -0.34, -0.06], hips: [-18, 0, 0], spine: [-34, 0, 0], chest: [-32, 0, 0], neck: [26, 0, 0], head: [24, 0, 0], jaw: [-20, 0, 0], crop1: [36, 0, 0], crop2: [20, 0, 0] }, both({ clav_r: [0, 0, 0], arm_r: [62, 0, 6], fore_r: [6, 0, 0], hand_r: [12, 0, 0] }), hands(22, 16))],
    [1.18, { 'hips:at': [0, -0.38, -0.06], crop1: [-18, 0, 0], crop2: [-12, 0, 0], chest: [-29, 0, 0] }],
    [1.6, { 'hips:at': [0, -0.30, 0], crop1: [6, 0, 0], crop2: [5, 0, 0], jaw: [-26, 0, 0], head: [16, 0, 8] }],
    [2.2, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0] }, hunch, both({ clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }), hands(0))],
  ]),
  // One hand opens beside its face, quite slowly, and then is where you were.
  grab: once(1.5, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }, hunch, digits('r', 0))],
    [0.45, mix({ 'hips:at': [0, -0.04, 0.10], hips: [2, -10, 2], spine: [2, -12, 2], chest: [4, -16, 3], neck: [6, 18, 0], head: [4, 14, 14], jaw: [-20, 0, 0], clav_r: [0, -18, 8], arm_r: [36, 0, 40], fore_r: [96, 0, 0], hand_r: [-34, 0, 0] }, digits('r', -36, 24))],
    [0.60, { arm_r: [34, 0, 42], fore_r: [100, 0, 0], chest: [5, -18, 3] }],
    [0.74, mix({ 'hips:at': [0, -0.12, -0.18], hips: [-12, 10, 0], spine: [-24, 12, 0], chest: [-20, 18, 0], neck: [24, -20, 0], head: [16, -12, 0], jaw: [-38, 0, 0], clav_r: [0, 20, 0], arm_r: [72, 4, 2], fore_r: [16, 0, 0], hand_r: [14, 0, 0] }, digits('r', -14, 18))],
    [0.86, digits('r', 56, 4)],
    [1.1, { arm_r: [58, 4, 0], fore_r: [30, 0, 0], chest: [-18, 14, 0] }],
    [1.5, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }, hunch, digits('r', 0))],
  ]),
  // Lifted to its eye level, looked at, and shaken till something gives.
  shake: once(4, [
    [0, mix({ 'hips:at': [0, -0.1, -0.12], hips: [-10, 8, 0], spine: [-18, 8, 0], chest: [-12, 10, 0], neck: [18, -12, 0], head: [12, -8, 0], jaw: [-20, 0, 0], arm_r: [66, 0, 4], fore_r: [30, 0, 0], arm_l: [10, 0, -14] }, digits('r', 58, 2))],
    [0.5, mix({ 'hips:at': [0, 0.04, 0.04], hips: [4, 0, 0], spine: [4, 0, 0], chest: [8, 0, 0], neck: [0, 0, 0], head: [-2, -4, 16], jaw: [-14, 0, 0], arm_r: [84, 14, 6], fore_r: [44, 0, 0] })],
    [0.75, { chest: [8, 18, 6], spine: [2, 10, 4], head: [0, -14, -12], jaw: [-40, 0, 0], crop1: [0, 0, -16] }],
    [1.1, { chest: [8, -18, -6], spine: [2, -10, -4], head: [0, 14, 12], crop1: [0, 0, 18] }],
    [1.45, { chest: [8, 18, 6], spine: [2, 10, 4], head: [0, -14, -12], crop1: [0, 0, -18] }],
    [1.8, { chest: [8, -18, -6], spine: [2, -10, -4], head: [0, 14, 12], crop1: [0, 0, 18] }],
    [2.15, { chest: [8, 18, 6], spine: [2, 10, 4], head: [0, -14, -12], crop1: [0, 0, -18] }],
    [2.5, { chest: [8, -18, -6], spine: [2, -10, -4], head: [0, 14, 12], crop1: [0, 0, 18] }],
    [2.85, { chest: [8, 14, 6], spine: [2, 8, 4], head: [0, -10, -10], crop1: [0, 0, -12] }],
    [3.3, { chest: [6, 0, 0], spine: [2, 0, 0], head: [6, 0, 18], jaw: [-52, 0, 0], crop1: [-10, 0, 0], arm_r: [90, 12, 0], fore_r: [54, 0, 0] }],
    [4, { chest: [12, -22, 0], spine: [6, -14, 0], arm_r: [70, -30, 34], fore_r: [70, 0, 0], jaw: [-30, 0, 0] }],
  ]),
  toss: once(1.1, [
    [0, mix({ chest: [12, -22, 0], spine: [6, -14, 0], neck: [0, 0, 0], head: [6, 14, 0], arm_r: [70, -30, 34], fore_r: [70, 0, 0], jaw: [-30, 0, 0] }, digits('r', 56))],
    [0.2, mix({ chest: [-20, 22, 0], spine: [-20, 14, 0], neck: [16, -20, 0], arm_r: [66, 20, 8], fore_r: [4, 0, 0], hand_r: [10, 0, 0] }, digits('r', -24, 16))],
    [0.5, { chest: [-22, 26, 0], arm_r: [48, 24, -6], fore_r: [10, 0, 0] }],
    [1.1, mix({ hips: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], jaw: [-4, 0, 0] }, hunch, digits('r', 0))],
  ]),
  'torn-loose': once(1.8, [
    [0, mix({ chest: [8, 0, 0], spine: [4, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], arm_r: [84, 10, 6], fore_r: [44, 0, 0], hand_r: [0, 0, 0], jaw: [-20, 0, 0] }, digits('r', 56))],
    [0.18, mix({ 'hips:at': [0, -0.04, 0.16], chest: [22, -14, 10], spine: [16, -8, 4], neck: [16, 10, 0], head: [22, 14, 20], jaw: [-52, 0, 0], arm_r: [110, 0, 48], fore_r: [80, 0, 0], hand_r: [-40, 0, 0], arm_l: [-20, 0, -30], crop1: [-24, 0, 0] }, digits('r', -34, 26))],
    [0.7, mix({ 'hips:at': [0, -0.16, 0.18], chest: [-14, 12, 4], spine: [-20, 8, 0], neck: [-8, 0, 0], head: [-12, 16, 14], jaw: [-22, 0, 0], arm_r: [54, 40, -30], fore_r: [90, 20, -20], hand_r: [30, 0, 0], arm_l: [40, -36, 26], fore_l: [76, -20, 20], crop1: [10, 0, 0] }, digits('r', 30), digits('l', 34))],
    [1.2, { head: [-6, -12, -8], chest: [-18, 4, 0] }],
    [1.8, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], arm_l: [0, 0, 0], fore_l: [0, 0, 0], jaw: [-4, 0, 0], crop1: [0, 0, 0] }, hunch, hands(0))],
  ]),
  // A hand goes over its shoulder, finds somebody, and brings them back with it.
  throw: once(2, [
    [0, mix({ hips: [0, 0, 0], jaw: [-4, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], arm_l: [0, 0, 0], rider1: [0, 0, 0] }, hunch, digits('r', 0))],
    [0.42, mix({ hips: [0, -8, 0], spine: [-2, -8, 0], chest: [6, -12, 6], neck: [4, 14, 0], head: [4, 14, -8], clav_r: [0, -10, 22], arm_r: [128, 0, 34], fore_r: [98, 0, 0], hand_r: [-20, 0, 0], rider1: [-6, 0, 6] }, digits('r', -20, 16))],
    [0.72, mix({ arm_r: [132, 0, 28], fore_r: [104, 0, 0], rider1: [10, 0, -10], jaw: [-20, 0, 0] }, digits('r', 52, 4))],
    [1.15, mix({ 'hips:at': [0, 0.04, 0.12], hips: [6, -20, 0], spine: [14, -20, 4], chest: [16, -26, 6], neck: [4, 30, 0], head: [2, 26, 0], jaw: [-34, 0, 0], arm_r: [70, -40, 74], fore_r: [62, 0, 0], arm_l: [44, 0, -18], rider1: [0, 0, 0] })],
    [1.35, mix({ 'hips:at': [0, -0.1, -0.14], hips: [-10, 16, 0], spine: [-22, 18, 0], chest: [-20, 26, 0], neck: [20, -26, 0], head: [16, -20, 0], jaw: [-44, 0, 0], clav_r: [0, 20, 0], arm_r: [104, 14, 14], fore_r: [6, 0, 0], hand_r: [18, 0, 0], arm_l: [-26, 0, -20] }, digits('r', -20, 16))],
    [1.55, { chest: [-26, 30, 0], arm_r: [40, 24, -10], fore_r: [16, 0, 0], crop1: [20, 0, 10] }],
    [2, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0], arm_l: [0, 0, 0], crop1: [0, 0, 0] }, hunch, digits('r', 0))],
  ]),
  // Three heaves from the bottom of the bag up, each one higher, before it comes.
  vomit: once(3.4, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0], belly: [0, 0, 0] }, hunch)],
    [0.3, mix({ 'hips:at': [0, -0.08, 0.06], spine: [-22, 0, 0], chest: [-20, 0, 0], neck: [4, 0, 0], head: [-10, 0, 0], jaw: [2, 0, 0], crop3: [22, 0, 0], belly: [-14, 0, 0] }, both({ arm_r: [26, 0, 10], fore_r: [8, 0, 0] }))],
    [0.6, { spine: [-6, 0, 0], chest: [2, 0, 0], neck: [16, 0, 0], head: [6, 0, 0], jaw: [-8, 0, 0], crop3: [-6, 0, 0], crop2: [-12, 0, 0], belly: [6, 0, 0] }],
    [0.85, { spine: [-26, 0, 0], chest: [-22, 0, 0], neck: [2, 0, 0], head: [-12, 0, 0], jaw: [2, 0, 0], crop3: [26, 0, 0], crop2: [22, 0, 0], belly: [-18, 0, 0] }],
    [1.22, { 'hips:at': [0, 0.06, 0.10], spine: [10, 0, 0], chest: [16, 0, 0], neck: [22, 0, 0], head: [18, 0, 0], jaw: [-12, 0, 0], crop3: [-18, 0, 0], crop2: [-24, 0, 0], crop1: [-22, 0, 0], belly: [12, 0, 0] }],
    [1.45, mix({ 'hips:at': [0, -0.22, -0.10], hips: [-10, 0, 0], spine: [-30, 0, 0], chest: [-24, 0, 0], neck: [18, 0, 0], head: [18, 0, 0], jaw: [-58, 0, 0], crop1: [26, 0, 0], crop2: [30, 0, 0], crop3: [24, 0, 0], belly: [-20, 0, 0] }, both({ arm_r: [40, 0, 14], fore_r: [6, 0, 0] }))],
    [1.8, { chest: [-20, 7, 0], head: [20, 6, 5], jaw: [-52, 0, 0], crop1: [16, 0, 4] }],
    [2.15, { chest: [-26, -7, 0], head: [16, -6, -5], jaw: [-60, 0, 0], crop1: [28, 0, -4], belly: [-10, 0, 0] }],
    [2.55, { chest: [-22, 0, 0], head: [10, 0, 0], jaw: [-46, 0, 0], crop1: [10, 0, 0], crop2: [10, 0, 0], crop3: [6, 0, 0] }],
    [2.9, { spine: [-24, 0, 0], head: [-12, 0, 14], neck: [4, 0, 0], jaw: [-26, 0, 0] }],
    [3.4, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], crop3: [0, 0, 0], belly: [0, 0, 0] }, hunch, both({ arm_r: [0, 0, 0], fore_r: [0, 0, 0] }))],
  ]),
  // Somebody else's turn: up by the scruff, over the open hoop, and in.
  devour: once(3, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-6, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }, hunch, digits('r', 0))],
    [0.35, mix({ 'hips:at': [0, -0.2, -0.1], hips: [-12, 6, 0], spine: [-30, 8, 0], chest: [-20, 12, 0], neck: [20, -10, 0], head: [10, -8, 0], arm_r: [58, 0, 6], fore_r: [10, 0, 0], jaw: [-20, 0, 0] }, digits('r', -20, 16))],
    [0.55, digits('r', 56, 4)],
    [1.4, { 'hips:at': [0, 0.04, 0.06], hips: [4, 0, 0], spine: [4, 0, 0], chest: [12, 0, 0], neck: [22, 0, 0], head: [28, 0, 0], jaw: [-56, 0, 0], arm_r: [112, 12, -4], fore_r: [58, 0, 0], crop1: [-14, 0, 0] }],
    [2.1, { chest: [16, 0, 0], head: [34, 0, 4], jaw: [-62, 0, 0], arm_r: [118, 16, -8], fore_r: [72, 0, 0], hand_r: [30, 0, 0] }],
    [2.45, { chest: [4, 0, 0], neck: [10, 0, 0], head: [8, 0, 0], jaw: [-2, 0, 0], crop1: [-24, 0, 0], arm_r: [96, 12, 0], fore_r: [60, 0, 0] }],
    [2.7, mix({ neck: [22, 0, 0], head: [24, 0, 0], crop1: [6, 0, 0], crop2: [-20, 0, 0], jaw: [-10, 0, 0] }, digits('r', 10))],
    [3, mix({ hips: [0, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], jaw: [-4, 0, 0], arm_r: [10, 0, 4], fore_r: [20, 0, 0], hand_r: [0, 0, 0] }, hunch, digits('r', 0))],
  ]),
  // Shot while swallowing. Both hands to its own throat.
  choke: once(3.2, [
    [0, mix({ chest: [12, 0, 0], spine: [4, 0, 0], neck: [20, 0, 0], head: [26, 0, 0], jaw: [-50, 0, 0], arm_r: [100, 10, 0], fore_r: [60, 0, 0], crop1: [-14, 0, 0] })],
    [0.25, mix({ 'hips:at': [0, -0.12, 0.14], chest: [-22, 0, 8], spine: [-20, 0, 4], neck: [-10, 0, 0], head: [-14, 0, 18], jaw: [-44, 0, 0], crop1: [30, 0, 0], crop2: [18, 0, 0] }, both({ arm_r: [56, 36, -26], fore_r: [92, 24, -26], hand_r: [20, 0, 0] }), hands(40))],
    [0.7, { 'hips:at': [0, -0.3, 0.18], hips: [-4, 0, 8], chest: [-6, 0, -8], neck: [14, 0, 0], head: [16, 12, -20], jaw: [-58, 0, 0], crop1: [-18, 0, 0], crop2: [-14, 0, 0], belly: [-14, 0, 0] }],
    [1.15, { chest: [-30, 0, 6], head: [-10, -10, 16], jaw: [-46, 0, 0], crop1: [28, 0, 0], crop2: [20, 0, 0], belly: [10, 0, 0] }],
    [1.6, { 'hips:at': [0, -0.42, 0.2], chest: [-10, 0, -6], neck: [10, 0, 0], head: [10, 10, -14], jaw: [-60, 0, 0], crop1: [-12, 0, 0], belly: [-12, 0, 0] }],
    [2.1, mix({ chest: [-34, 0, 0], neck: [6, 0, 0], head: [6, 0, 8], jaw: [-62, 0, 0], crop1: [30, 0, 0], crop2: [16, 0, 0] })],
    [2.5, mix({ 'hips:at': [0, -0.3, 0.1], hips: [-4, 0, 0], jaw: [-30, 0, 0], crop1: [4, 0, 0] }, both({ arm_r: [34, 0, 14], fore_r: [10, 0, 0], hand_r: [0, 0, 0] }), hands(12))],
    [3.2, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-6, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0], belly: [0, 0, 0] }, hunch, both({ arm_r: [0, 0, 0], fore_r: [0, 0, 0] }), hands(0))],
  ]),
  // Both hands into the roof, a shoulder under it, and up.
  tear: once(2.2, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0] }, hunch, both({ arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }), hands(0))],
    [0.6, mix({ 'hips:at': [0, 0.08, 0.06], spine: [12, 0, 0], chest: [16, 0, 0], neck: [-4, 0, 0], head: [-6, 0, 0], jaw: [-30, 0, 0] }, both({ arm_r: [116, 0, 34], fore_r: [44, 0, 0], hand_r: [-24, 0, 0] }), hands(-24, 16))],
    [1.05, mix({ 'hips:at': [0, -0.2, -0.1], hips: [-12, 0, 0], spine: [-30, 0, 0], chest: [-24, 0, 0], neck: [20, 0, 0], head: [16, 0, 0] }, both({ arm_r: [70, 0, 10], fore_r: [8, 0, 0], hand_r: [10, 0, 0] }), hands(50, 4))],
    [1.45, { 'hips:at': [0, -0.26, 0.02], spine: [-26, 6, 0], chest: [-18, 8, 6], jaw: [-44, 0, 0], head: [20, 0, 14] }],
    [1.72, mix({ 'hips:at': [0, 0.08, 0.16], hips: [8, -10, 0], spine: [18, -10, 0], chest: [22, -12, 0], neck: [0, 0, 0], head: [6, 10, 0], jaw: [-54, 0, 0] }, both({ arm_r: [128, 0, 30], fore_r: [60, 0, 0] }))],
    [2.2, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-4, 0, 0] }, hunch, both({ arm_r: [0, 0, 0], fore_r: [0, 0, 0], hand_r: [0, 0, 0] }), hands(0))],
  ]),
  swat: once(1.3, [
    [0, mix({ hips: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], clav_r: [0, 0, 0] }, hunch, digits('r', 0))],
    [0.36, mix({ hips: [4, -10, 0], spine: [12, -10, 0], chest: [18, -14, 0], neck: [18, 14, 0], head: [26, 10, 0], clav_r: [0, -14, 12], arm_r: [60, -20, 76], fore_r: [70, 0, 0], jaw: [-30, 0, 0] }, digits('r', -20, 18))],
    [0.56, mix({ 'hips:at': [0, 0.14, 0], chest: [22, 16, 0], clav_r: [0, 10, 26], arm_r: [168, 10, 20], fore_r: [6, 0, 0] }, digits('r', -10, 20))],
    [0.78, { chest: [0, 28, 0], arm_r: [90, 40, -20], fore_r: [24, 0, 0] }],
    [1.3, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0], jaw: [-4, 0, 0] }, hunch, digits('r', 0))],
  ]),
  stagger: once(1.5, [
    [0, { 'hips:at': [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [-8, 0, 0] }],
    [0.16, mix({ 'hips:at': [0.05, -0.1, 0.16], hips: [10, 8, 10], spine: [14, 6, 8], chest: [16, 10, 12], neck: [-10, 0, 14], head: [-6, 14, 26], jaw: [-46, 0, 0], crop1: [26, 0, -14] }, both({ arm_r: [34, 0, 40], fore_r: [36, 0, 0] }), hands(-20, 16))],
    [0.55, { 'hips:at': [0.08, -0.26, 0.22], hips: [-6, 6, 12], spine: [-22, 4, 8], chest: [-20, 4, 6], neck: [-6, 0, 0], head: [-14, 0, 14], jaw: [-26, 0, 0], crop1: [-12, 0, 8], arm_r: [22, 0, 20], arm_l: [36, 0, -28] }],
    [1.5, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-6, 0, 0], crop1: [0, 0, 0], arm_r: [0, 0, 0], arm_l: [0, 0, 0], fore_r: [0, 0, 0], fore_l: [0, 0, 0] }, hunch, hands(0))],
  ]),
  // Up to its full height for once, arms out, and every mouth on it open.
  rage: once(2.6, [
    [0, mix({ 'hips:at': [0, 0, 0], hips: [0, 0, 0], jaw: [-6, 0, 0], crop1: [0, 0, 0] }, hunch, both({ clav_r: [0, 0, 0], arm_r: [0, 0, 0], fore_r: [0, 0, 0] }), hands(0))],
    [0.45, mix({ 'hips:at': [0, -0.28, 0.1], hips: [-10, 0, 0], spine: [-32, 0, 0], chest: [-30, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 0], jaw: [4, 0, 0], crop1: [10, 0, 0] }, both({ arm_r: [40, 24, -10], fore_r: [60, 0, 0] }), hands(50))],
    [0.95, mix({ 'hips:at': [0, 0.16, 0.08], hips: [10, 0, 0], spine: [22, 0, 0], chest: [28, 0, 0], neck: [22, 0, 0], head: [26, 0, 0], jaw: [-64, 0, 0], crop1: [-24, 0, 0], rider1: [-14, 8, 8], rider2: [-14, -8, -8], rider3: [-10, 8, 8], rider4: [-12, -8, 6] }, both({ clav_r: [0, 0, 14], arm_r: [10, 0, 82], fore_r: [40, 0, 0] }), hands(-30, 22))],
    [1.2, { head: [28, 9, 9], chest: [29, 4, 0], rider1: [-4, 0, 0], rider2: [-16, -8, -10] }],
    [1.5, { head: [28, -9, -9], chest: [29, -4, 0], rider1: [-16, 8, 9], rider2: [-5, 0, 0] }],
    [1.85, mix({ 'hips:at': [0, 0.14, 0.08], head: [26, 5, 6], jaw: [-60, 0, 0], chest: [27, 0, 0], rider1: [-6, 0, 0], rider3: [0, 0, 0], rider4: [0, 0, 0] }, both({ arm_r: [12, 0, 78] }))],
    [2.6, mix({ 'hips:at': [0, -0.08, 0], hips: [-4, 0, 0], jaw: [-16, 0, 0], crop1: [0, 0, 0], rider1: [0, 0, 0], rider2: [0, 0, 0] }, hunch, both({ clav_r: [0, 0, 0], arm_r: [10, 0, 8], fore_r: [8, 0, 0] }), hands(8, 6))],
  ]),
  // Going home. It looks back.
  flee: loop(1.0, [
    [0, mix({ 'hips:at': [0, -0.14, 0], hips: [-14, 5, 6], spine: [-20, -6, -4], chest: [-10, -8, -6], neck: [14, 0, 0], head: [10, 28, 10], jaw: [-24, 0, 0], arm_r: [44, 0, 6], arm_l: [40, -34, 24], fore_l: [80, -20, 20], fore_r: [20, 0, 0], crop1: [14, 0, 0] }, hands(20))],
    [0.25, { 'hips:at': [0, 0.03, 0], crop1: [-8, 0, 0] }],
    [0.5, { 'hips:at': [0, -0.14, 0], hips: [-14, -5, -6], spine: [-20, 6, 4], chest: [-10, 8, 6], head: [12, 6, -6], arm_r: [-26, 0, 8], fore_r: [6, 0, 0], crop1: [14, 0, 0] }],
    [0.75, { 'hips:at': [0, 0.03, 0], crop1: [-8, 0, 0] }],
    [1, mix({ 'hips:at': [0, -0.14, 0], hips: [-14, 5, 6], spine: [-20, -6, -4], chest: [-10, -8, -6], neck: [14, 0, 0], head: [10, 28, 10], jaw: [-24, 0, 0], arm_r: [44, 0, 6], arm_l: [40, -34, 24], fore_l: [80, -20, 20], fore_r: [20, 0, 0], crop1: [14, 0, 0] }, hands(20))],
  ]),
  // The bag goes. It looks down at itself, tries to gather it up, and folds.
  'death-burst': once(4, [
    [0, { 'hips:at': [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [-10, 0, 0], crop1: [0, 0, 0], crop2: [0, 0, 0] }],
    [0.18, mix({ 'hips:at': [0, 0.02, 0.18], hips: [8, 0, 0], spine: [18, 0, 0], chest: [22, 0, 0], neck: [10, 0, 0], head: [24, 0, 0], jaw: [-60, 0, 0], crop1: [34, 0, 0], crop2: [30, 0, 0] }, both({ arm_r: [-10, 0, 60], fore_r: [40, 0, 0] }), hands(-26, 18))],
    [0.75, mix({ 'hips:at': [0, -0.12, 0.1], hips: [0, 0, 0], spine: [-16, 0, 0], chest: [-18, 0, 0], neck: [-22, 0, 0], head: [-30, 0, 6], jaw: [-24, 0, 0], crop1: [6, 0, 0], crop2: [4, 0, 0] }, both({ arm_r: [46, 26, -20], fore_r: [84, 22, -26], hand_r: [24, 0, 0] }), hands(20, 8))],
    [1.35, mix({ 'hips:at': [0, -0.32, 0.12], spine: [-24, 0, 4], head: [-32, 0, -8] }, both({ arm_r: [38, 26, -18], fore_r: [78, 22, -24] }), hands(46))],
    [1.95, mix({ 'hips:at': [0, -0.62, 0.05], hips: [-20, 0, 6], spine: [-34, 0, 6], chest: [-24, 0, 6], neck: [-10, 0, 0], head: [-20, 0, 14], jaw: [-40, 0, 0], leg_r: [60, 0, 10], leg_l: [54, 0, -10], shin_r: [-110, 0, 0], shin_l: [-104, 0, 0] }, both({ arm_r: [44, 0, 20], fore_r: [10, 0, 0] }))],
    [2.35, mix({ 'hips:at': [0, -0.80, -0.1], hips: [-46, 0, 10], spine: [-30, 0, 10], chest: [-14, 0, 8], neck: [14, 0, 0], head: [20, 0, 26], jaw: [-46, 0, 0], leg_r: [70, 0, 16], leg_l: [56, 0, -16], shin_r: [-116, 0, 0], shin_l: [-100, 0, 0] }, both({ arm_r: [96, 0, 34], fore_r: [16, 0, 0] }), hands(-10, 14))],
    [2.6, { 'hips:at': [0, -0.78, -0.1], chest: [-11, 0, 8], head: [16, 0, 28] }],
    [4, { 'hips:at': [0, -0.84, -0.1], chest: [-16, 0, 8], head: [20, 0, 34], jaw: [-50, 0, 0], hump: [-6, 0, 8] }],
  ]),
  // A leg goes from under it and the weight does the rest.
  'death-topple': once(3.5, [
    [0, { 'hips:at': [0, 0, 0], hips: [0, 0, 0], spine: [-10, 0, 0], chest: [-10, 0, 0], neck: [10, 0, 0], head: [10, 0, 0], jaw: [-20, 0, 0] }],
    [0.35, mix({ 'hips:at': [0.12, -0.3, -0.05], hips: [-12, 0, -18], spine: [-14, 0, -10], chest: [-8, 0, -8], head: [16, 0, 24], jaw: [-46, 0, 0], leg_r: [50, 0, 0], shin_r: [-96, 0, 0], arm_r: [52, 0, 34], arm_l: [20, 0, -50] }, hands(-20, 16))],
    [0.95, { 'hips:at': [0.2, -0.46, -0.12], hips: [-18, 0, -26], spine: [-10, 0, -14], arm_r: [48, 0, 46], fore_r: [10, 0, 0], arm_l: [40, 0, -70], fore_l: [40, 0, 0], head: [4, 20, 10] }],
    [1.55, mix({ 'hips:at': [0.34, -0.86, -0.12], hips: [-10, 0, -68], spine: [-8, 0, -14], chest: [0, 0, -8], neck: [0, 0, -10], head: [10, 0, -24], jaw: [-50, 0, 0], leg_r: [40, 0, 0], leg_l: [16, 0, 16], shin_r: [-70, 0, 0], shin_l: [-30, 0, 0], arm_r: [70, 0, 10], arm_l: [70, 0, 30], crop1: [10, 0, -30] }, hands(10, 6))],
    [1.75, { 'hips:at': [0.34, -0.80, -0.12], chest: [0, 0, -3], head: [6, 0, -12] }],
    [2.1, { 'hips:at': [0.34, -0.88, -0.12], chest: [0, 0, -9], head: [10, 0, -26], arm_l: [60, 0, 46], crop1: [6, 0, -50] }],
    [2.8, digits('l', -20, 14)],
    [3.5, mix({ head: [12, 0, -30], hump: [0, 0, -6], jaw: [-44, 0, 0] }, digits('l', 34))],
  ]),
  // It sits down in the road like somebody very tired, and that is all.
  'death-slump': once(4, [
    [0, { 'hips:at': [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: [-10, 0, 0] }],
    [0.5, { 'hips:at': [0, -0.16, 0.14], hips: [4, 0, 6], spine: [-14, 0, 4], chest: [-16, 0, 6], neck: [-6, 0, 0], head: [-10, 10, 20], jaw: [-30, 0, 0], arm_r: [20, 0, 10], arm_l: [8, 0, -14] }],
    [1.2, mix({ 'hips:at': [0, -0.5, 0.26], hips: [6, 0, -5], spine: [-18, 0, -5], chest: [-14, 0, -4], head: [14, -8, -14], leg_r: [70, 0, 14], leg_l: [66, 0, -14], shin_r: [-86, 0, 0], shin_l: [-80, 0, 0], arm_r: [36, 0, 20], arm_l: [40, 0, -24] })],
    [1.7, mix({ 'hips:at': [0, -0.86, 0.34], hips: [10, 0, 0], spine: [-14, 0, 0], chest: [-6, 0, 0], neck: [6, 0, 0], head: [22, 0, 4], jaw: [-34, 0, 0], leg_r: [84, 0, 18], leg_l: [80, 0, -18], shin_r: [-40, 0, 0], shin_l: [-34, 0, 0], arm_r: [30, 0, 26], arm_l: [34, 0, -26], crop1: [16, 0, 0], crop2: [16, 0, 0] })],
    [1.95, { chest: [-14, 0, 0], crop1: [-6, 0, 0], crop2: [-4, 0, 0], head: [8, 0, 8] }],
    [2.6, { chest: [-8, 0, 2], head: [16, 0, 12], neck: [6, 0, 0] }],
    [3.3, { chest: [-24, 0, 4], spine: [-22, 0, 2], neck: [-20, 0, 0], head: [-26, 0, 20], jaw: [-16, 0, 0], hump: [-6, 0, 0] }],
    [4, mix({ chest: [-28, 0, 4], neck: [-24, 0, 0], head: [-32, 0, 24], jaw: [-22, 0, 0], arm_r: [22, 0, 30], arm_l: [26, 0, -30] }, hands(30))],
  ]),
}

/** Every move's clip for a skeleton's list of bones, its shifts at that body's size. */
export function compileGorger(bones: readonly string[], size = 1): Map<string, Clip> {
  const out = new Map<string, Clip>()
  for (const m of gorgerMoves) {
    const clip = compile(gorgerClips[m.name], bones, m.name)
    for (const t of clip.tracks) if (t.shift) for (const list of [t.v, t.m]) for (const at of list) for (let a = 0; a < 3; a++) at[a] *= size
    out.set(m.name, clip)
  }
  return out
}
