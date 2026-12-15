import { Float32BufferAttribute, Vector3, type SkinnedMesh } from 'three'
import type { Batch } from './mesh'

// Shared indexed sections in bind space, in millimetres. A ring can span a
// joint, so the bending elbow and knee keep the same silhouette from either
// side. The VAT carries the result. Bone weights never need a GPU skin pass.
type Section = [
  y: number,
  x: number,
  z: number,
  width: number,
  depth: number,
  bone: number,
  fabric: number,
  shade: number,
  second?: number,
  blend?: number,
]
const shirt = 0,
  skin = 1,
  hair = 2,
  pants = 3,
  shoe = 4,
  sleeve = 5

export function crowdShape(batch: Batch, indices: number[], weights: number[]) {
  const regions: number[] = []
  function loft(n: number, rows: Section[], side = 0) {
    for (const [i, [y, x, z, w, d, joint, region, shade, other = 0, t = 0]] of rows.entries()) {
      const start = batch.pos.length / 3
      for (let j = 0; j < n; j++) {
        const a = (j * Math.PI * 2) / n
        const sn = Math.sin(a),
          cs = Math.cos(a)
        const face = joint === 2
        const front = face && j === 0
        const temple = face && y === 1630 && cs < 0.1
        const eye = face && y === 1630 && cs > 0.5 && j !== 0
        const coat = region === shirt && side === 0
        const placket = coat && j === 0
        const strap = coat && Math.abs(Math.abs(sn) - 0.707) < 0.01
        const band = coat && y === 1325
        const k = shade * (eye ? 0.36 : 0.98 + 0.035 * sn)
        batch.vertex(
          (side * x + w * sn) * 0.001,
          y * 0.001,
          (z - d * cs - (front && y === 1575 ? 24 : 0)) * 0.001,
          0xffffff,
          sn,
          cs,
          k
        )
        regions.push(
          coat ? 6 : temple ? hair : region,
          strap ? 1 : placket ? -1 : 0,
          face ? -1 : band ? 1 : 0
        )
        indices.push(joint, other, 0, 0)
        weights.push(1 - t, t, 0, 0)
        if (i) {
          const p = start + j,
            q = start + ((j + 1) % n)
          batch.idx.push(p - n, p, q - n, q - n, p, q)
        }
      }
      if (i === 0 || i === rows.length - 1) {
        for (let j = 1; j < n - 1; j++) {
          if (i === 0) batch.idx.push(start, start + j, start + j + 1)
          else batch.idx.push(start, start + j + 1, start + j)
        }
      }
    }
  }
  // Pelvis, waist, shoulders and neck. The waist follows both spine joints.
  loft(8, [
    [860, 0, 3, 175, 72, 0, pants, 0.9],
    [909, 0, 0, 193, 114, 0, pants, 0.81],
    [937, 0, 0, 206, 154, 0, shirt, 0.68, 1, 0.46],
    [1080, 0, 0, 192, 141, 1, shirt, 0.89],
    [1230, 0, -4, 217, 153, 1, shirt, 0.91],
    [1325, 0, -7, 244, 152, 1, shirt, 1],
    [1407, 0, 4, 208, 107, 1, shirt, 0.93],
    [1454, 0, -6, 82, 78, 1, shirt, 0.55],
    [1544, 0, -29, 65, 71, 1, skin, 0.51, 2, 0.85],
  ])
  loft(8, [
    [1488, 0, -118, 42, 48, 2, skin, 0.56],
    [1525, 0, -80, 81, 109, 2, skin, 0.74],
    [1575, 0, -63, 91, 120, 2, skin, 0.95],
    [1630, 0, -48, 96, 124, 2, skin, 0.93],
    [1704, 0, -46, 99, 120, 2, hair, 0.96],
    [1762, 0, -39, 55, 72, 2, hair, 1.1],
  ])
  for (const s of [-1, 1]) {
    const arm = s < 0 ? 3 : 7,
      fore = arm + 1,
      thigh = arm + 2,
      shin = thigh + 1,
      ankle = s < 0 ? 11 : 12
    loft(
      5,
      [
        [649, 259, -45, 24, 32, fore, skin, 0.55],
        [723, 262, -18, 42, 58, fore, skin, 0.81],
        [798, 255, 0, 39, 42, fore, skin, 0.68],
        [831, 255, 0, 47, 46, fore, sleeve, 0.83],
        [990, 255, 0, 64, 65, fore, sleeve, 0.94],
        [1073, 256, 3, 66, 68, fore, sleeve, 0.73, arm, 0.5],
        [1164, 261, 0, 80, 85, arm, sleeve, 0.7],
        [1264, 247, 0, 93, 98, arm, shirt, 1],
        [1394, 195, 0, 83, 85, arm, shirt, 0.89, 1, 0.44],
      ],
      s
    )
    loft(
      5,
      [
        [13, 103, -60, 84, 155, ankle, shoe, 0.55],
        [73, 103, -61, 88, 154, ankle, shoe, 1],
        [115, 103, 0, 75, 85, ankle, shoe, 0.67, shin, 0.45],
        [142, 103, 0, 83, 92, shin, pants, 0.69],
        [327, 103, 5, 84, 89, shin, pants, 0.89],
        [463, 101, -7, 86, 92, shin, pants, 0.76, thigh, 0.5],
        [624, 101, 3, 101, 111, thigh, pants, 0.95],
        [794, 92, 7, 109, 127, thigh, pants, 0.9, 0, 0.2],
        [922, 90, 3, 112, 120, 0, pants, 0.72],
      ],
      s
    )
  }
  return new Float32BufferAttribute(regions, 3)
}

// All bind transforms are translations. Rotate each bind normal by the same
// two joints used for the vertex, then renormalize before packing.
const secondary = new Vector3()
export function bakedNormal(model: SkinnedMesh, i: number, normal: Vector3) {
  const { normal: source, skinIndex, skinWeight } = model.geometry.attributes
  const joints = model.skeleton.bones
  normal.fromBufferAttribute(source, i).transformDirection(joints[skinIndex.getX(i)].matrixWorld)
  const weight = skinWeight.getY(i)
  if (weight) {
    secondary.fromBufferAttribute(source, i).transformDirection(joints[skinIndex.getY(i)].matrixWorld)
    normal.lerp(secondary, weight).normalize()
  }
  return normal
}

export const frames = 24
// Each loop returns directly to its own first frame. One-shot reactions and
// falls clamp to their last key. Pose order is shared with the animation baker.
export const clips = [
  'walk',
  'run',
  'crawl',
  'fall',
  'proneFall',
  'limp',
  'reach',
  'idle',
  'rest',
  'swipe',
  'lunge',
  'climb',
  'rush',
] as const
type Clip = (typeof clips)[number]
const first = (name: Clip) => clips.indexOf(name) * frames
const stride = 2 * Math.PI
export type Movement = {
  from: number
  to: number
  weight: number
  start: number
  previous: number
  elapsed: number
}

export function crowdSample(
  time: number,
  breath: number,
  speed: number,
  cycle: number,
  runner: boolean,
  crawler: boolean,
  dead: number,
  attack: number,
  climb: number,
  dt: number,
  prior?: Movement
): Movement {
  let clip: Clip
  let offset = ((time % stride) / stride) * frames
  let loop = true
  if (dead) {
    clip = crawler ? 'proneFall' : 'fall'
    offset = dead * 33
    loop = false
  } else if (climb) {
    clip = 'climb'
    offset = (1 - climb / 1.4) * (frames - 1)
    loop = false
  } else if (attack) {
    clip = crawler ? 'lunge' : runner ? 'rush' : 'swipe'
    offset = (1 - attack / (runner ? 0.86 : 1.26)) * (frames - 1)
    loop = false
  } else if (speed < 0.12) {
    clip = crawler ? 'rest' : 'idle'
    offset = ((breath % stride) / stride) * frames
  } else {
    clip = crawler ? 'crawl' : runner ? 'run' : cycle === 1 ? 'limp' : cycle === 2 ? 'reach' : 'walk'
  }
  const start = first(clip)
  const key = loop ? offset : Math.max(0, Math.min(offset, frames - 1))
  const step = Math.floor(key),
    from = start + step
  const to = step === frames - 1 ? (loop ? start : from) : from + 1
  const weight = key - step
  const change = prior && prior.start !== start
  const elapsed = change ? 0 : (prior?.elapsed ?? 1) + dt
  const previous = change ? (prior.weight < 0.5 ? prior.from : prior.to) : (prior?.previous ?? from)
  // Spend the same two texture reads on a short transition when a clip
  // changes. A halted walker should ease to rest rather than snap upright.
  if (elapsed < 0.12) {
    const t = elapsed / 0.12
    return {
      from: previous,
      to: weight < 0.5 ? from : to,
      weight: t * t * (3 - 2 * t),
      start,
      previous,
      elapsed,
    }
  }
  return { from, to, weight, start, previous, elapsed: 1 }
}

export function clipPose(name: Clip, step: number) {
  const t = (step / frames) * stride
  const progress = step / (frames - 1)
  const crawl = name === 'crawl' || name === 'proneFall' || name === 'rest' || name === 'lunge'
  const rush = name === 'run' || name === 'rush'
  const fall = name === 'fall' || name === 'proneFall'
  const idle = name === 'idle' || name === 'rest'
  const attacking = name === 'swipe' || name === 'lunge' || name === 'rush'
  const attack = attacking ? (1 - progress) * (rush ? 0.86 : 1.26) : 0
  const climb = name === 'climb' ? (1 - progress) * 1.4 : 0
  const cycle = name === 'limp' ? 1 : name === 'reach' ? 2 : 0
  const weight = idle || attacking || name === 'climb' ? 0 : 1
  return {
    crawl,
    rush,
    cycle,
    fall,
    attack,
    climb,
    weight,
    breath: t,
    time: weight ? t : 0.5 + 0.38 * Math.sin(t),
  }
}
