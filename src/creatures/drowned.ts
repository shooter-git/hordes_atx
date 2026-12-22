// The Drowned as drawn: what its lungs, arms and trailing legs are doing in
// each of its moves (src/creatures/drownedMind.ts decides which), and what the
// lake shows of it while it is under. See docs/drowned.md.
import * as T from 'three'
import { hullGap, type Vehicle, type Zombie } from '../sim'
import { Body, type Anatomy } from './body'
import { compile, mix, type ClipSpec, type Pose } from './clip'
import { drownedMoves, isBurst, lake } from './drownedMind'
import type { CreatureView, Scene } from './menagerie'
import type { Model } from './model'
import { surface } from './wake'

// Upright in the water, arms low and a little out, sculling.
const tread: Pose = {
  hips: [-10, 0, 0], spine: [-4, 0, 0], chest: [-4, 0, 0], neck: [6, 0, 0], head: [8, 0, 0],
  upperR: [22, 0, -14], foreR: [34, 0, 0], handR: [-12, 0, 0], gripR: [10, 0, 0],
  upperL: [16, 0, 12], foreL: [40, 0, 0], handL: [-14, 0, 0], gripL: [14, 0, 0],
  tailA: [16, 0, 0], tailB: [18, 0, 0], tailC: [22, 0, 0],
}
// Laid along the water: the handlebars come up behind the head like a fin.
const glide: Pose = {
  hips: [-54, 0, 0], 'hips:at': [0, 0.36, 0.22], spine: [5, 0, 0], chest: [8, 0, 0], neck: [22, 0, 0], head: [24, 0, 0],
  upperR: [-14, 0, -38], foreR: [16, 0, 0], handR: [0, 0, 0], gripR: [4, 0, 0],
  upperL: [-18, 0, 34], foreL: [18, 0, 0], handL: [0, 0, 0], gripL: [6, 0, 0],
  tailA: [2, 0, 0], tailB: [2, 0, 0], tailC: [6, 0, 0],
}
// Flat on the ground, face up off it.
const prone: Pose = {
  hips: [-80, 0, 0], 'hips:at': [0, -0.62, 0.1], spine: [8, 0, 0], chest: [14, 0, 0], neck: [26, 0, 0], head: [34, 0, 0],
  upperR: [140, 0, -24], foreR: [24, 0, 0], handR: [-30, 0, 0], gripR: [-8, 0, 0],
  upperL: [132, 0, 20], foreL: [30, 0, 0], handL: [-34, 0, 0], gripL: [-6, 0, 0],
  tailA: [-6, 0, 0], tailB: [-6, 0, 0], tailC: [-10, 0, 0],
}
const over = (base: Pose, ...more: Pose[]) => mix(base, ...more)
// Sculpted hanging forty degrees open: this is how far from nearly shut.
const jaw = (d: number): Pose => ({ jaw: [28 - d * 1.1, 0, 0] })

const specs: Record<string, ClipSpec> = {
  // On the bottom: hanging in the current, turning a little, one arm drifting up by itself.
  deep: {
    time: 9, loop: true,
    keys: [
      [0, over(tread, jaw(4), { hips: [-22, -4, 5], upperR: [34, 0, -6], upperL: [30, 0, 4], head: [-14, 6, 8] })],
      [3, over(tread, jaw(12), { hips: [-14, 5, -4], upperR: [58, 0, 10], foreR: [52, 0, 0], upperL: [18, 0, 14], head: [-20, -8, 14] })],
      [6.2, over(tread, jaw(2), { hips: [-26, 3, 3], upperR: [96, 0, 2], foreR: [30, 0, 0], handR: [24, 0, 0], upperL: [40, 0, 0], head: [-6, -4, 4] })],
      [9, over(tread, jaw(4), { hips: [-22, -4, 5], upperR: [34, 0, -6], upperL: [30, 0, 4], head: [-14, 6, 8] })],
    ],
  },
  // Swimming: the whole of it is one long muscle from the ribs down.
  stalk: {
    time: 1.5, loop: true,
    keys: [
      [0, over(glide, { hips: [-66, 0, 0], tailA: [16, 0, 0], tailB: [-10, 0, 0], tailC: [-26, 0, 0] })],
      [0.375, over(glide, { hips: [-60, 0, 0], chest: [4, 0, 0], tailA: [2, 0, 0], tailB: [20, 0, 0], tailC: [6, 0, 0], upperR: [-6, 0, -34], upperL: [-10, 0, 30] })],
      [0.75, over(glide, { hips: [-56, 0, 0], tailA: [-14, 0, 0], tailB: [14, 0, 0], tailC: [34, 0, 0] })],
      [1.125, over(glide, { hips: [-62, 0, 0], chest: [12, 0, 0], tailA: [-2, 0, 0], tailB: [-18, 0, 0], tailC: [6, 0, 0], upperR: [-18, 0, -40], upperL: [-22, 0, 36] })],
      [1.5, over(glide, { hips: [-66, 0, 0], tailA: [16, 0, 0], tailB: [-10, 0, 0], tailC: [-26, 0, 0] })],
    ],
  },
  // Round its prey: lower, slower, the head turned in and the near arm trailing its fingers up through the surface.
  circle: {
    time: 2.6, loop: true,
    keys: [
      [0, over(glide, jaw(3), { hips: [-44, 0, 6], 'hips:at': [0, 0.2, 0.16], neck: [16, 0, 0], head: [20, 0, 0], tailA: [10, 0, 0], tailB: [-8, 0, 0], tailC: [-14, 0, 0], upperR: [40, 0, 0], foreR: [30, 0, 0] })],
      [1.3, over(glide, jaw(10), { hips: [-38, 0, -4], 'hips:at': [0, 0.16, 0.14], neck: [14, 0, 0], head: [16, 0, 0], tailA: [-8, 0, 0], tailB: [12, 0, 0], tailC: [20, 0, 0], upperR: [64, 0, 6], foreR: [44, 0, 0] })],
      [2.6, over(glide, jaw(3), { hips: [-44, 0, 6], 'hips:at': [0, 0.2, 0.16], neck: [16, 0, 0], head: [20, 0, 0], tailA: [10, 0, 0], tailB: [-8, 0, 0], tailC: [-14, 0, 0], upperR: [40, 0, 0], foreR: [30, 0, 0] })],
    ],
  },
  // On its back beneath the hull, feeling along it with both hands.
  under: {
    time: 3.2,
    keys: [
      [0, over(glide)],
      [0.5, over(glide, jaw(14), { hips: [78, 168, 0], 'hips:at': [0, 0.1, 0], head: [-24, 0, 0], neck: [-10, 0, 0], upperR: [96, 0, -30], foreR: [20, 0, 0], upperL: [92, 0, 26], foreL: [26, 0, 0] })],
      [1.1, over(glide, jaw(6), { hips: [80, 178, 6], 'hips:at': [0, 0.16, 0], head: [-30, 10, 0], neck: [-10, 0, 0], upperR: [120, 0, -34], foreR: [6, 0, 0], upperL: [78, 0, 26], foreL: [44, 0, 0] })],
      [1.7, over(glide, jaw(18), { hips: [80, 184, -6], 'hips:at': [0, 0.16, 0], head: [-30, -10, 0], neck: [-10, 0, 0], upperR: [80, 0, -34], foreR: [40, 0, 0], upperL: [118, 0, 26], foreL: [8, 0, 0] })],
      [2.5, over(glide, jaw(4), { hips: [-40, 320, 0] })],
      [3.2, over(glide, { hips: [-62, 360, 0] })],
    ],
  },
  // Beside the hull: up without a sound, one long hand, a while, the other.
  hand: {
    time: 1.7,
    keys: [
      [0, over(tread, { hips: [-6, 0, 0], head: [-4, 0, 0], upperR: [70, 0, -20], foreR: [60, 0, 0] })],
      [0.22, over(tread, jaw(2), { hips: [-10, 0, -8], head: [-12, 0, 10], upperR: [120, 0, -24], foreR: [20, 0, 0], handR: [-60, 0, 0], gripR: [40, 0, 0] })],
      [0.85, over(tread, jaw(3), { hips: [-14, 0, -6], head: [-20, 0, 16], upperR: [118, 0, -24], foreR: [26, 0, 0], handR: [-70, 0, 0], gripR: [60, 0, 0], upperL: [30, 0, 16] })],
      [1.05, over(tread, jaw(8), { hips: [-16, 0, 6], head: [-10, 0, 4], upperR: [116, 0, -24], foreR: [30, 0, 0], handR: [-70, 0, 0], gripR: [64, 0, 0], upperL: [116, 0, 22], foreL: [24, 0, 0], handL: [-60, 0, 0], gripL: [50, 0, 0] })],
      [1.7, over(tread, jaw(24), { hips: [-22, 0, 0], head: [6, 0, 0], upperR: [104, 0, -24], foreR: [54, 0, 0], handR: [-70, 0, 0], gripR: [64, 0, 0], upperL: [104, 0, 22], foreL: [54, 0, 0], handL: [-66, 0, 0], gripL: [56, 0, 0] })],
    ],
  },
  // Over the side to the waist. Left hand holds; the right goes back, waits, and comes across. Twice.
  board: {
    time: 4.2,
    keys: [
      [0, over(tread, jaw(24), { hips: [-22, 0, 0], upperR: [104, 0, -24], foreR: [54, 0, 0], upperL: [104, 0, 22], foreL: [54, 0, 0], handL: [-66, 0, 0], gripL: [56, 0, 0] })],
      [0.55, over(tread, jaw(40), { hips: [-34, 0, 0], spine: [-10, 0, 0], chest: [-6, 0, 0], neck: [20, 0, 0], head: [22, 0, 0], upperR: [60, 0, -30], foreR: [70, 0, 0], upperL: [64, 0, 26], foreL: [70, 0, 0], handL: [-60, 0, 0], tailA: [-10, 0, 0] })],
      [1.0, over(tread, jaw(12), { hips: [-30, -16, 0], spine: [0, -16, 0], chest: [6, -20, 0], neck: [14, 24, 0], head: [16, 18, 0], upperR: [150, -30, -30], foreR: [80, 0, 0], handR: [40, 0, 0], gripR: [-20, 0, 0], upperL: [56, 0, 30], foreL: [74, 0, 0], handL: [-60, 0, 0] })],
      [1.45, over(tread, jaw(8), { hips: [-28, -20, 0], spine: [2, -18, 0], chest: [8, -24, 0], neck: [12, 28, 0], head: [16, 22, 0], upperR: [160, -34, -30], foreR: [92, 0, 0], handR: [50, 0, 0], gripR: [-24, 0, 0], upperL: [54, 0, 32], foreL: [76, 0, 0], handL: [-60, 0, 0] })],
      [1.6, over(tread, jaw(46), { hips: [-48, 14, 0], spine: [-14, 14, 0], chest: [-12, 18, 0], neck: [30, -20, 0], head: [30, -10, 0], upperR: [72, 30, -20], foreR: [10, 0, 0], handR: [-20, 0, 0], gripR: [30, 0, 0], upperL: [70, 0, 24], foreL: [60, 0, 0], handL: [-60, 0, 0] })],
      [2.0, over(tread, jaw(30), { hips: [-46, 16, 0], spine: [-12, 12, 0], chest: [-8, 16, 0], neck: [28, -16, 0], head: [26, -10, 0], upperR: [44, 26, -10], foreR: [40, 0, 0], upperL: [68, 0, 24], foreL: [62, 0, 0], handL: [-60, 0, 0] })],
      [2.45, over(tread, jaw(12), { hips: [-30, -18, 0], spine: [0, -16, 0], chest: [6, -22, 0], neck: [14, 26, 0], head: [16, 20, 0], upperR: [152, -30, -30], foreR: [84, 0, 0], handR: [44, 0, 0], gripR: [-20, 0, 0], upperL: [56, 0, 30], foreL: [74, 0, 0], handL: [-60, 0, 0] })],
      [2.75, over(tread, jaw(6), { hips: [-28, -20, 0], spine: [2, -18, 0], chest: [8, -24, 0], neck: [12, 28, 0], head: [16, 22, 0], upperR: [160, -34, -30], foreR: [92, 0, 0], handR: [50, 0, 0], gripR: [-24, 0, 0], upperL: [54, 0, 32], foreL: [76, 0, 0], handL: [-60, 0, 0] })],
      [2.9, over(tread, jaw(48), { hips: [-50, 16, 0], spine: [-14, 14, 0], chest: [-12, 18, 0], neck: [30, -20, 0], head: [30, -10, 0], upperR: [70, 32, -20], foreR: [8, 0, 0], handR: [-20, 0, 0], gripR: [30, 0, 0], upperL: [70, 0, 24], foreL: [60, 0, 0], handL: [-60, 0, 0] })],
      [4.2, over(tread, jaw(20), { hips: [-20, 0, 0], upperR: [70, 0, -24], foreR: [50, 0, 0], upperL: [80, 0, 22], foreL: [54, 0, 0] })],
    ],
  },
  // It stops, folds, and its arms draw in under it.
  coil: {
    time: 0.85,
    keys: [
      [0, over(glide)],
      [0.35, over(tread, jaw(6), { hips: [-30, 0, 0], spine: [-18, 0, 0], chest: [-14, 0, 0], neck: [34, 0, 0], head: [30, 0, 0], upperR: [-20, 0, -20], foreR: [100, 0, 0], upperL: [-24, 0, 18], foreL: [104, 0, 0], tailA: [70, 0, 0], tailB: [-60, 0, 0], tailC: [-30, 0, 0] })],
      [0.85, over(tread, jaw(2), { hips: [-34, 0, 0], spine: [-22, 0, 0], chest: [-16, 0, 0], neck: [40, 0, 0], head: [34, 0, 0], upperR: [-34, 0, -22], foreR: [112, 0, 0], upperL: [-36, 0, 20], foreL: [114, 0, 0], tailA: [84, 0, 0], tailB: [-78, 0, 0], tailC: [-40, 0, 0] })],
    ],
  },
  lunge: {
    time: 0.85,
    keys: [
      [0, over(tread, jaw(2), { hips: [-34, 0, 0], upperR: [-34, 0, -22], foreR: [112, 0, 0], upperL: [-36, 0, 20], foreL: [114, 0, 0], tailA: [84, 0, 0], tailB: [-78, 0, 0] })],
      [0.14, over(glide, jaw(50), { hips: [-46, 0, 0], neck: [24, 0, 0], head: [22, 0, 0], upperR: [128, 0, 4], foreR: [6, 0, 0], handR: [10, 0, 0], gripR: [-20, 0, 0], upperL: [122, 0, -4], foreL: [8, 0, 0], handL: [10, 0, 0], gripL: [-20, 0, 0], tailA: [-18, 0, 0], tailB: [-8, 0, 0], tailC: [-10, 0, 0] })],
      [0.5, over(glide, jaw(56), { hips: [-60, 0, 0], neck: [30, 0, 0], head: [26, 0, 0], upperR: [138, 0, 8], foreR: [4, 0, 0], gripR: [10, 0, 0], upperL: [134, 0, -8], foreL: [6, 0, 0], gripL: [10, 0, 0], tailA: [10, 0, 0], tailB: [10, 0, 0], tailC: [14, 0, 0] })],
      [0.85, over(glide, jaw(30), { hips: [-72, 0, 0], neck: [30, 0, 0], head: [30, 0, 0], upperR: [110, 0, 20], foreR: [50, 0, 0], gripR: [50, 0, 0], upperL: [108, 0, -20], foreL: [52, 0, 0], gripL: [50, 0, 0], tailA: [-14, 0, 0], tailB: [16, 0, 0], tailC: [24, 0, 0] })],
    ],
  },
  // Face to face, going down. It does not bite; it looks, and it breathes out.
  drag: {
    time: 5.4,
    keys: [
      [0, over(tread, jaw(50), { hips: [-30, 0, 0], neck: [18, 0, 0], head: [16, 0, 0], upperR: [96, 0, 0], foreR: [30, 0, 0], upperL: [94, 0, 0], foreL: [32, 0, 0] })],
      [0.6, over(tread, jaw(10), { hips: [-8, 0, 0], neck: [6, 0, 0], head: [6, 0, 8], upperR: [82, 0, -4], foreR: [44, 0, 0], gripR: [60, 0, 0], upperL: [80, 0, 4], foreL: [46, 0, 0], gripL: [60, 0, 0] })],
      [2.2, over(tread, jaw(4), { hips: [-6, 0, 4], neck: [8, 0, 0], head: [2, 0, 22], upperR: [84, 0, -4], foreR: [42, 0, 0], gripR: [60, 0, 0], upperL: [82, 0, 4], foreL: [44, 0, 0], gripL: [60, 0, 0], tailA: [6, 0, 0], tailB: [28, 0, 0] })],
      [2.6, over(tread, jaw(58), { hips: [-14, 0, 0], neck: [14, 0, 0], head: [10, 0, 14], upperR: [80, 0, -4], foreR: [52, 0, 0], gripR: [64, 0, 0], upperL: [78, 0, 4], foreL: [54, 0, 0], gripL: [64, 0, 0], tailA: [30, 0, 0], tailB: [6, 0, 0] })],
      [3.6, over(tread, jaw(44), { hips: [-10, 0, -6], neck: [12, 0, 0], head: [8, 0, -12], upperR: [84, 0, -4], foreR: [44, 0, 0], gripR: [62, 0, 0], upperL: [82, 0, 4], foreL: [46, 0, 0], gripL: [62, 0, 0] })],
      [5.4, over(tread, jaw(6), { hips: [-8, 0, 0], neck: [6, 0, 0], head: [4, 0, 6], upperR: [82, 0, -4], foreR: [44, 0, 0], gripR: [60, 0, 0], upperL: [80, 0, 4], foreL: [46, 0, 0], gripL: [60, 0, 0] })],
    ],
  },
  // In the shallows, only the eyes and the handlebars out, head going slowly over on its side.
  edge: {
    time: 7, loop: true,
    keys: [
      [0, over(tread, jaw(2), { hips: [-14, 0, 0], head: [2, 0, -4] })],
      [2.6, over(tread, jaw(4), { hips: [-12, 0, 3], head: [0, 0, 26], upperR: [34, 0, -12] })],
      [3.2, over(tread, jaw(22), { hips: [-12, 0, 3], head: [-4, 0, 30], upperR: [38, 0, -12] })],
      [4.4, over(tread, jaw(3), { hips: [-14, 0, -2], head: [2, 0, 24] })],
      [7, over(tread, jaw(2), { hips: [-14, 0, 0], head: [2, 0, -4] })],
    ],
  },
  gather: {
    time: 0.95,
    keys: [
      [0, over(tread, { hips: [-14, 0, 0] })],
      [0.5, over(tread, jaw(4), { hips: [-24, 0, 0], spine: [-16, 0, 0], chest: [-10, 0, 0], neck: [24, 0, 0], head: [22, 0, 0], upperR: [70, 0, -34], foreR: [80, 0, 0], upperL: [66, 0, 30], foreL: [84, 0, 0], tailA: [60, 0, 0], tailB: [-50, 0, 0] })],
      [0.95, over(tread, jaw(2), { hips: [-30, 0, 0], spine: [-22, 0, 0], chest: [-14, 0, 0], neck: [32, 0, 0], head: [28, 0, 0], upperR: [56, 0, -40], foreR: [104, 0, 0], upperL: [52, 0, 36], foreL: [106, 0, 0], tailA: [80, 0, 0], tailB: [-74, 0, 0], tailC: [-30, 0, 0] })],
    ],
  },
  bank: {
    time: 0.7,
    keys: [
      [0, over(tread, { hips: [-30, 0, 0], upperR: [56, 0, -40], foreR: [104, 0, 0], upperL: [52, 0, 36], foreL: [106, 0, 0], tailA: [80, 0, 0], tailB: [-74, 0, 0] })],
      [0.16, over(prone, jaw(56), { hips: [-52, 0, 0], 'hips:at': [0, -0.2, 0], upperR: [146, 0, -10], foreR: [6, 0, 0], handR: [0, 0, 0], gripR: [-16, 0, 0], upperL: [138, 0, 8], foreL: [10, 0, 0], handL: [0, 0, 0], tailA: [-20, 0, 0], tailB: [-14, 0, 0] })],
      [0.7, over(prone, jaw(50), { upperR: [166, 0, -14], foreR: [4, 0, 0], upperL: [160, 0, 12], foreL: [6, 0, 0] })],
    ],
  },
  // Backwards down the bank on its hands, never looking away.
  crawl: {
    time: 1.4, loop: true,
    keys: [
      [0, over(prone, jaw(14), { hips: [-80, 0, 7], spine: [8, 0, 6], chest: [20, -6, 0], head: [30, 4, 0], tailA: [-6, 0, 12], tailB: [-4, 0, 16] })],
      [0.7, over(prone, jaw(26), { hips: [-80, 0, -7], spine: [8, 0, -6], chest: [14, 6, 0], head: [34, -4, 0], tailA: [-6, 0, -12], tailB: [-4, 0, -16] })],
      [1.4, over(prone, jaw(14), { hips: [-80, 0, 7], spine: [8, 0, 6], chest: [20, -6, 0], head: [30, 4, 0], tailA: [-6, 0, 12], tailB: [-4, 0, 16] })],
    ],
  },
  // It missed: rolling, slapping at the water, hauling in air.
  spent: {
    time: 1.7,
    keys: [
      [0, over(glide, jaw(40), { hips: [-74, 0, 10], upperR: [110, 0, 10], upperL: [80, 0, 0] })],
      [0.45, over(tread, jaw(50), { hips: [-40, 20, -20], chest: [-12, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 12], upperR: [60, 0, -50], foreR: [30, 0, 0], upperL: [130, 0, 30], foreL: [20, 0, 0] })],
      [0.95, over(tread, jaw(24), { hips: [-26, -10, 14], chest: [-6, 0, 0], head: [-20, 0, -8], upperR: [120, 0, -44], foreR: [20, 0, 0], upperL: [40, 0, 50], foreL: [50, 0, 0] })],
      [1.7, over(tread, jaw(8), { hips: [-20, 0, 0], head: [6, 0, 0] })],
    ],
  },
  flee: {
    time: 1, loop: true,
    keys: [
      [0, over(glide, { hips: [-88, 0, 0], tailA: [22, 0, 0], tailB: [-14, 0, 0], tailC: [-34, 0, 0], upperR: [-26, 0, -44], upperL: [-28, 0, 40] })],
      [0.5, over(glide, { hips: [-78, 0, 0], tailA: [-20, 0, 0], tailB: [18, 0, 0], tailC: [42, 0, 0], upperR: [-26, 0, -44], upperL: [-28, 0, 40] })],
      [1, over(glide, { hips: [-88, 0, 0], tailA: [22, 0, 0], tailB: [-14, 0, 0], tailC: [-34, 0, 0], upperR: [-26, 0, -44], upperL: [-28, 0, 40] })],
    ],
  },
  // The floats go: arched back, clawing behind itself at what isn't there.
  burst: {
    time: 1.6,
    keys: [
      [0, over(tread, jaw(20))],
      [0.12, over(tread, jaw(62), { hips: [18, 0, 0], spine: [16, 0, 0], chest: [22, 0, 0], neck: [20, 0, 0], head: [30, 0, 0], upperR: [-50, 0, -10], foreR: [70, 0, 0], upperL: [-46, 0, 10], foreL: [74, 0, 0] })],
      [0.6, over(tread, jaw(50), { hips: [6, 30, 16], spine: [12, 14, 0], chest: [18, 14, 0], neck: [10, 0, 0], head: [24, 20, 0], upperR: [-70, 0, 0], foreR: [96, 0, 0], upperL: [70, 0, 50], foreL: [30, 0, 0] })],
      [1.05, over(tread, jaw(56), { hips: [-30, -24, -14], spine: [-10, -10, 0], chest: [-8, -8, 0], head: [6, -14, 0], upperR: [90, 0, -50], foreR: [20, 0, 0], upperL: [-60, 0, 0], foreL: [90, 0, 0] })],
      [1.6, over(tread, jaw(14), { hips: [-34, 0, 0], head: [14, 0, 0] })],
    ],
  },
  // Empties, and goes down on its back with its arms rising after it.
  'die-sink': {
    time: 6,
    keys: [
      [0, over(tread, jaw(40))],
      [0.25, over(tread, jaw(60), { hips: [10, 0, 0], chest: [12, 0, 0], neck: [16, 0, 0], head: [26, 0, 0], upperR: [40, 0, -40], foreR: [40, 0, 0], upperL: [36, 0, 36], foreL: [44, 0, 0] })],
      [1.6, over(tread, jaw(36), { hips: [30, 8, 0], spine: [6, 0, 0], chest: [6, 0, 0], neck: [8, 0, 0], head: [22, 0, 10], upperR: [92, 0, -10], foreR: [26, 0, 0], handR: [20, 0, 0], gripR: [16, 0, 0], upperL: [82, 0, 10], foreL: [30, 0, 0], handL: [24, 0, 0], tailA: [-10, 0, 0], tailB: [-14, 0, 0] })],
      [4, over(tread, jaw(28), { hips: [52, 20, 4], spine: [6, 0, 0], chest: [6, 0, 0], neck: [4, 0, 0], head: [18, 0, 16], upperR: [118, 0, -4], foreR: [16, 0, 0], handR: [30, 0, 0], gripR: [24, 0, 0], upperL: [108, 0, 4], foreL: [18, 0, 0], handL: [30, 0, 0], tailA: [-14, 0, 0], tailB: [-18, 0, 0], tailC: [-10, 0, 0] })],
      [6, over(tread, jaw(28), { hips: [60, 26, 6], head: [16, 0, 18], upperR: [124, 0, 0], foreR: [12, 0, 0], handR: [32, 0, 0], upperL: [114, 0, 0], foreL: [14, 0, 0], handL: [32, 0, 0], tailA: [-14, 0, 0], tailB: [-18, 0, 0], tailC: [-10, 0, 0] })],
    ],
  },
  // No air left to hold it up or let it down: it rolls over on its face and stays.
  'die-float': {
    time: 6,
    keys: [
      [0, over(tread, jaw(50), { hips: [-10, 0, 0] })],
      [0.4, over(tread, jaw(60), { hips: [14, 0, 10], chest: [16, 0, 0], head: [24, 0, 0], upperR: [130, 0, -40], upperL: [70, 0, 40] })],
      [1.3, over(tread, jaw(30), { hips: [-40, 20, 24], 'hips:at': [0, 0.1, 0], head: [-10, 0, 0], upperR: [80, 0, -30], foreR: [20, 0, 0], upperL: [60, 0, 30], foreL: [20, 0, 0] })],
      [2.6, over(glide, jaw(18), { hips: [-88, 30, 0], 'hips:at': [0, 0.16, 0], neck: [-14, 0, 0], head: [-20, 0, 0], upperR: [70, 0, 24], foreR: [10, 0, 0], upperL: [64, 0, -20], foreL: [14, 0, 0], tailA: [12, 0, 0], tailB: [16, 0, 0], tailC: [14, 0, 0] })],
      [6, over(glide, jaw(20), { hips: [-86, 38, 0], 'hips:at': [0, 0.13, 0], neck: [-18, 0, 0], head: [-24, 0, 0], upperR: [56, 0, 30], foreR: [14, 0, 0], upperL: [50, 0, -26], foreL: [18, 0, 0], tailA: [20, 0, 0], tailB: [24, 0, 0], tailC: [18, 0, 0] })],
    ],
  },
  // Caught out of the water: it goes on hauling for a while after it should have stopped.
  'die-bank': {
    time: 3.4,
    keys: [
      [0, over(prone, jaw(40))],
      [0.3, over(prone, jaw(60), { chest: [34, 0, 0], neck: [34, 0, 0], head: [40, 0, 0], upperR: [96, 0, -20], foreR: [60, 0, 0] })],
      [1.0, over(prone, jaw(20), { chest: [6, 0, 8], neck: [2, 0, 0], head: [0, 24, 10], upperR: [150, 0, -30], foreR: [20, 0, 0], upperL: [120, 0, 40], foreL: [40, 0, 0] })],
      [1.8, over(prone, jaw(10), { chest: [12, 0, 4], neck: [8, 0, 0], head: [6, 28, 10], upperR: [164, 0, -26], foreR: [8, 0, 0], gripR: [30, 0, 0], upperL: [120, 0, 40], foreL: [40, 0, 0] })],
      [3.4, over(prone, jaw(22), { hips: [-88, 0, 4], 'hips:at': [0, -0.72, 0.1], chest: [2, 0, 6], neck: [-6, 0, 0], head: [-8, 40, 12], upperR: [146, 0, -34], foreR: [16, 0, 0], gripR: [50, 0, 0], upperL: [112, 0, 44], foreL: [44, 0, 0] })],
    ],
  },
}

const chain = [['chest', 0.12], ['neck', 0.4], ['head', 0.48]] as const
const eyesAt = [0.02, 0.079, -0.112] as const // between the eyes, from the head's joint
const wet = (x: number) => T.MathUtils.clamp(x, 0, 1)
const smooth = T.MathUtils.smoothstep
const v = new T.Vector3(),
  hand = new T.Vector3(),
  head = new T.Vector3(),
  velocity = new T.Vector3(),
  still = new T.Vector3()
// What there is to hold above a boat's own height: from the water, and once it has hauled itself up.
const gunwale: { [boat: string]: [number, number] } = { Kayak: [0.3, 0.3], 'Pontoon boat': [0.62, 1.29] }

let anatomy: Anatomy | undefined
function build(model: Model): Anatomy {
  const names = model.forms.get('whole')!.bones.map((b) => b.name)
  return {
    limbs: [
      { name: 'R', bones: ['upperR', 'foreR', 'handR'], sole: [0.09, -0.13, 0.02], bend: [0.6, 0.8, 0], beat: 0, stand: [0.42, -0.95] },
      { name: 'L', bones: ['upperL', 'foreL', 'handL'], sole: [-0.08, -0.12, 0.02], bend: [-0.6, 0.8, 0], beat: 0.5, stand: [-0.4, -0.8] },
    ],
    gait: { stride: [0.75, 1.1], speed: [1.1, 3], swing: [0.4, 0.5], lift: [0.16, 0.2] },
    sways: [
      { bone: 'floatR', tip: [0.1, -0.06, 0.16], spring: 70, damp: 5, droop: 0 },
      { bone: 'floatL', tip: [-0.1, -0.06, 0.16], spring: 62, damp: 5, droop: 0 },
      { bone: 'tailC', tip: [0, -0.24, 0.05], spring: 46, damp: 5.5 },
    ],
    clips: new Map(Object.entries(specs).map(([n, s]) => [n, compile(s, names, 'drowned ' + n)])),
    tears: { 0: 'floatR', 1: 'floatL' },
  }
}

/** Where on a boat's side somebody in the water gets hold: the nearest point of its hull. */
function side(boat: Vehicle, x: number, z: number, up: number, out: T.Vector3) {
  const [low, high] = gunwale[boat.name] ?? [0.5, 0.5]
  out.set(x, Math.max(0, boat.y) + low + (high - low) * up, z)
  for (let i = 0; i < 6; i++) {
    const g = hullGap(boat, out.x, out.z)
    if (Math.abs(g) < 0.02) break
    const e = 0.05,
      dx = hullGap(boat, out.x + e, out.z) - g,
      dz = hullGap(boat, out.x, out.z + e) - g,
      n = Math.hypot(dx, dz) || 1
    out.x -= (dx / n) * g
    out.z -= (dz / n) * g
  }
  return out
}

export class DrownedView implements CreatureView {
  readonly object = new T.Group()
  private readonly body: Body
  private readonly was = new T.Vector3()
  private yaw = 0
  private known = false
  private headWas = 0
  private gone = 0
  private beat = Math.random() * 9
  private ring = 0
  private air = 0.8
  private lights = 0
  private fresh = true
  private flat = 0
  constructor(private readonly model: Model, m: Zombie) {
    this.body = new Body(model, 'whole', (anatomy ??= build(model)))
    this.object.add(this.body.object)
    this.body.without(m.beast?.gone ?? 0)
    this.beat = (m.beast?.seed ?? 0) % 9
  }
  update(m: Zombie, s: Scene) {
    const b = m.beast,
      { rig, skin } = this.body,
      dt = s.dt,
      o = this.body.object
    const dead = m.hp <= 0,
      onLand = m.y > -0.75 && s.floor(m) > -0.75
    const move = b ? drownedMoves[b.move].name : 'stalk',
      t = b?.t ?? 0
    // Where it is and how it moves.
    if (!this.known) {
      this.was.set(m.x, m.y, m.z)
      this.yaw = m.yaw
      this.known = true
    }
    velocity.set((m.x - this.was.x) / Math.max(dt, 1e-3), 0, (m.z - this.was.z) / Math.max(dt, 1e-3))
    if (velocity.length() > 14) velocity.set(0, 0, 0)
    this.was.set(m.x, m.y, m.z)
    const turn = Math.atan2(Math.sin(m.yaw - this.yaw), Math.cos(m.yaw - this.yaw))
    this.yaw += turn * Math.min(1, dt * 14)
    const speed = velocity.length()
    const after = dead ? m.dead : 0
    const sinking = dead && move === 'die-sink' && !onLand
    let y = m.y
    if (sinking) y -= 0.18 * after + 0.14 * after * after * Math.min(1, after / 2)
    // Burst, it floats: let the last of the swell carry it.
    else if (dead && !onLand) y += (-0.92 - y) * smooth(after, 0.3, 2.4) + 0.025 * Math.sin(this.beat * 1.3)
    else if (!onLand) y += 0.03 * Math.sin(this.beat * 1.7) * (speed < 1 ? 1 : 0.3)
    o.position.set(m.x, y, m.z)
    let slope = 0
    if (onLand && (move === 'crawl' || move === 'bank' || dead)) {
      const sx = Math.sin(this.yaw) * 0.8,
        cz = Math.cos(this.yaw) * 0.8
      slope = Math.atan2(s.floor({ x: m.x + sx, y: m.y + 0.6, z: m.z - cz }) - s.floor({ x: m.x - sx, y: m.y + 0.6, z: m.z + cz }), 1.6)
    }
    o.rotation.set(T.MathUtils.clamp(slope, -0.6, 0.6), -this.yaw, 0, 'YXZ')
    o.updateMatrixWorld(true)
    this.beat += dt * (1 + speed * 0.35)

    const far = o.position.distanceTo(s.eye)
    const beneath = s.eye.y < surface
    this.body.detail(far > (s.quality > 1 ? 34 : 22) ? 2 : far > (s.quality > 1 ? 9 : 5) || !s.quality ? 1 : 0)
    // Nothing of it above the water, and nobody below to see: only the lake shows it.
    o.visible = beneath || onLand || y + 2.05 > 0

    // The clip.
    let clip = move
    if (dead) clip = onLand ? 'die-bank' : move.startsWith('die') ? move : 'die-sink'
    else if (move === 'deep' && speed > 0.5) clip = 'stalk'
    else if (move === 'edge' && speed > 1.2) clip = 'circle'
    else if (move === 'hand' && t === 0) clip = 'stalk' // still swimming to the hull
    if (rig.playing !== clip) rig.play(clip, clip === 'lunge' || clip === 'bank' || clip === 'burst' ? 0.07 : 0.28, this.fresh && dead ? 99 : 0)
    this.fresh = false
    if (!dead && drownedMoves.some((d) => d.name === clip && d.time)) rig.time = Math.max(rig.time, t - dt)
    const planted = clip === 'crawl' ? 1 : 0
    rig.plant('R', planted)
    rig.plant('L', planted)
    const boat = !dead && (move === 'hand' || move === 'board' || move === 'under') ? this.boat(m, s) : undefined
    const flat = !!b && isBurst(b)
    if (!dead && b?.phase) {
      // Hurt, it cannot hold itself quite still.
      const k = 1.6 * b.phase
      rig.tilt('head', k * Math.sin(this.beat * 9.1), k * Math.sin(this.beat * 7.3), k * Math.sin(this.beat * 5.7))
    }
    if (m.hit > 0.16 && !dead) rig.jolt(b && b.seed & 1 ? 'chest' : 'neck', 1.5, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3)
    rig.update(o, dt, move === 'crawl' ? velocity : still, 0, (at) => (at.y = s.floor({ x: at.x, y: at.y + 0.5, z: at.z })), far > 60)
    const target = !dead && clip !== 'under' && clip !== 'deep' && far < 50 ? this.prey(m, s) : undefined
    rig.face(chain, target, dt, [74, 44], move === 'edge' || move === 'hand' ? 70 : 210, clip === 'board' ? 0.5 : 1)
    this.hands(m, s, boat, move, t)
    rig.settle()

    // The lungs: full to rise, wrung out to sink, and always going.
    const want = dead ? (sinking ? 0.55 : 0.8) : m.y < lake.under - 0.3 ? 0.72 : move === 'coil' || move === 'gather' ? 0.8 : m.y > lake.peer - 0.1 ? 1.16 : 1
    this.air += (want - this.air) * Math.min(1, dt * 1.6)
    const breath = dead ? 0 : 0.06 * Math.sin(this.beat * (b?.phase ? 3.1 : 1.9))
    rig.bones[rig.index('floatR')].scale.setScalar(this.air + breath)
    rig.bones[rig.index('floatL')].scale.setScalar(this.air - breath * 0.7)

    if (b) {
      for (let i = 0; i < 8; i++) skin.wound.value[i] = b.wounds[i]
      this.body.tear(b.gone & 3, s.world, v.copy(velocity).multiplyScalar(0.3).setY(1.5))
      this.gone = b.gone
    }
    skin.wet.value = onLand && dead ? Math.max(0.55, 1 - after * 0.02) : 1
    // No blood in it to redden in the sun.
    skin.drained.value = dead ? 0.35 + 0.65 * smooth(after, 1, 9) : 0.35
    skin.pulse.value = dead ? 0 : 0.3 + 0.3 * Math.sin(this.beat * (b?.phase ? 4 : 2.2))
    // Fish eyes: they keep what light there is. They go out slowly.
    const dark = 1 - s.day
    const glow = (dead ? Math.max(0, 1 - after / 4.5) ** 2 : 1) * (0.3 + 2.1 * dark)
    this.lights += (glow - this.lights) * Math.min(1, dt * 6)
    skin.lit.value.setRGB(0.92, 1.1, 0.62).multiplyScalar(this.lights)
    this.body.settle(dt, (p) => s.floor(p))
    this.water(m, s, { y, speed, dead, sinking, onLand, move, after, flat })
  }
  private boat(m: Zombie, s: Scene) {
    let best: Vehicle | undefined,
      near = 6
    for (const a of s.sim.state.vehicles) {
      if (!gunwale[a.name] || Math.abs(a.x - m.x) + Math.abs(a.z - m.z) > 14) continue
      const g = hullGap(a, m.x, m.z)
      if (g < near) {
        near = g
        best = a
      }
    }
    return best
  }
  private prey(m: Zombie, s: Scene) {
    const p = s.sim.state.players[m.beast?.aim ?? ''] ?? s.player
    if (p.inside) return undefined
    return p.id === s.player.id ? v.copy(s.eye) : v.set(p.x, p.y + 1.5, p.z)
  }
  // Hands where they would be: over the gunwale, or on whoever it has.
  private hands(m: Zombie, s: Scene, boat: Vehicle | undefined, move: string, t: number) {
    const { rig } = this.body
    if (boat) {
      const at = side(boat, m.x, m.z, move === 'board' ? smooth(t, 0, 0.4) : 0, hand),
        away = Math.hypot(m.x - at.x, m.z - at.z)
      const right = (m.x - boat.x) * Math.cos(boat.yaw) + (m.z - boat.z) * Math.sin(boat.yaw),
        sgn = Math.sign(right) || 1,
        light = boat.name === 'Kayak'
      let load = 0
      if (move === 'under') load = away < 1.2 ? 0.05 * Math.sin(this.beat * 11) * Math.max(0, 1 - away) : 0
      else if (away < 2.2) {
        const cx = Math.cos(m.yaw),
          cz = Math.sin(m.yaw)
        const r = move === 'board' ? smooth(t, 0, 0.2) * (1 - pulse(t, 0.7, 1.15, 1.75, 2.2) - pulse(t, 2.1, 2.4, 3.05, 3.5)) : smooth(t, 0.05, 0.24),
          l = move === 'board' ? 1 - smooth(t, 3.7, 4.1) : smooth(t, 0.86, 1.04)
        const y = at.y + 0.03
        rig.reach('R', v.set(at.x + cx * 0.3, y, at.z + cz * 0.3), wet(r), 1)
        rig.reach('L', v.set(at.x - cx * 0.26, y, at.z - cz * 0.26), wet(l), 1)
        load = move === 'board' ? (light ? 0.1 + 0.42 * smooth(t, 0.4, lake.kayak) : 0.07 + 0.03 * smooth(t, 0.3, 1)) : light ? 0.05 * r + 0.05 * l : 0.02 * r + 0.03 * l
        load += 0.012 * Math.sin(this.beat * 2.6)
      }
      const is = s.lean.get(boat.id) ?? { roll: 0, pitch: 0 }
      is.roll -= sgn * load
      s.lean.set(boat.id, is)
    } else if (move === 'drag') {
      const p = s.sim.state.players[m.beast?.aim ?? '']
      if (p?.held?.by !== m.id) return
      const cx = Math.cos(m.yaw),
        cz = Math.sin(m.yaw),
        k = smooth(t, 0, 0.25)
      // One hand at the collar, one behind the neck.
      rig.reach('R', v.set(p.x + cx * 0.2, p.y + 1.36, p.z + cz * 0.2), k)
      rig.reach('L', v.set(p.x - cx * 0.21, p.y + 1.24, p.z - cz * 0.21), k)
    }
  }
  private water(m: Zombie, s: Scene, a: { y: number; speed: number; dead: boolean; sinking: boolean; onLand: boolean; move: string; after: number; flat: boolean }) {
    const { rig } = this.body,
      { wake, dt } = s,
      o = this.body.object
    rig.world('head', head, o, ...eyesAt)
    const away = head.distanceTo(s.eye)
    if (a.onLand || away > 150 || s.player.inside) {
      this.headWas = head.y
      return
    }
    const lip = head.y - surface
    // Through the surface, either way, at any speed.
    const v0 = (head.y - this.headWas) / Math.max(dt, 1e-3)
    if ((this.headWas - surface) * lip < 0 && Math.abs(v0) > 1.6 && Math.abs(v0) < 30) wake.splash(m.x, m.z, Math.min(1.7, 0.7 + Math.abs(v0) * 0.16))
    this.headWas = head.y
    // The shape beneath.
    this.flat += ((a.speed > 0.7 ? 1 : 0) - this.flat) * Math.min(1, dt * 2.5)
    const back = surface - (a.y + 1.42)
    if (back > -0.25 && back < 1.9 && !(a.dead && !a.sinking)) wake.shape(m.x, m.z, this.yaw, Math.max(0, back), this.beat, this.flat)
    // Its eyes, through a hand's width of water or a good deal more.
    if (lip < 0.02 && lip > -1.25) {
      const k = this.lights * (0.34 + 0.28 * (1 - s.day)) * (1 - smooth(-lip, 0.1, 1.25) * 0.9)
      wake.eyes(head.x, head.z, s.eye, k, 1, (m.beast?.seed ?? 0) % 17)
    }
    // Out of the water they carry: in the air, and lying along the surface under it.
    if (away > 14 && lip <= -0.02 && lip > -0.7) wake.glint(v.copy(head).setY(surface + 0.05), s.eye, this.lights * (1 - s.day) * 0.4 * (1 + lip))
    if (lip > -0.02) {
      const k = this.lights * (1 - s.day)
      wake.glint(head, s.eye, (0.12 + 0.5 * smooth(away, 2, 12)) * k)
      if (away > 5) wake.eyes(head.x, head.z, s.eye, 0.3 * k, 1, (m.beast?.seed ?? 0) % 17)
    }
    if (a.speed > 0.7 && lip > -0.6 && away > 12) wake.crest(m.x + Math.sin(this.yaw) * 0.5, m.z - Math.cos(this.yaw) * 0.5, s.eye, 0.55 + 0.012 * away + 0.1 * a.speed, 0.85, (m.beast?.seed ?? 0) % 11)
    // Speed pushes water: a vee from the handlebars, broken where it surfaces.
    this.ring += dt * (0.4 + a.speed)
    const shallow = smooth(a.y, lake.under - 0.45, lake.under)
    if (a.speed > 0.7 && shallow > 0.05) {
      if (this.ring > 0.46) {
        this.ring = 0
        const ahead = 0.55
        wake.vee(m.x + Math.sin(this.yaw) * ahead, m.z - Math.cos(this.yaw) * ahead, Math.atan2(velocity.x, -velocity.z), a.speed, 0.34, shallow)
        if (a.move === 'lunge' || a.flat) wake.foam(m.x, m.z, 1.1, 0.9, 2.6)
      }
    } else if (lip > -0.5 && this.ring > 0.62 && !a.sinking) {
      this.ring = 0
      wake.ring(head.x, head.z, 0.7 + 0.5 * Math.random(), 0.34)
      if (a.move === 'burst' || a.move === 'spent') wake.foam(m.x + Math.random() - 0.5, m.z + Math.random() - 0.5, 1, 0.9, 2.4)
    }
    // Air: from the lungs as it empties them, and from whoever it has.
    if (a.move === 'drag' || a.move === 'coil' || a.move === 'gather' || (a.sinking && a.after < 5) || (a.move === 'deep' && this.ring > 2.6)) {
      this.ring += dt * 2
      if (this.ring > 0.9) {
        this.ring = 0
        wake.bubbles(m.x + (Math.random() - 0.5) * 0.4, m.z + (Math.random() - 0.5) * 0.4, a.move === 'deep' ? 0.35 : 0.6)
        if (a.move === 'drag') wake.foam(m.x, m.z, 0.9, 0.6, 1.8)
      }
    }
  }
  dispose() {
    this.object.removeFromParent()
    this.body.dispose()
  }
}
const pulse = (t: number, a: number, b: number, c: number, d: number) => smooth(t, a, b) * (1 - smooth(t, c, d))

export const drownedSpecies = { file: 'drowned', make: (model: Model, m: Zombie) => new DrownedView(model, m) }
