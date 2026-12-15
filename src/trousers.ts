import { MathUtils } from 'three'
import { Batch } from './mesh'
import { atlasU, atlasV } from './surface'

const tau = Math.PI * 2

function connect(m: Batch, lower: number[], upper: number[]) {
  // The waist and hem have different stitch counts. Advance whichever
  // clockwise edge ends first to cover both circles without a T-junction.
  let a = 0,
    b = 0
  const n = lower.length,
    k = upper.length
  while (a < n || b < k) {
    const u = lower[a % n],
      v = upper[b % k]
    if ((a + 1) * k <= (b + 1) * n) m.idx.push(u, v, lower[++a % n])
    else m.idx.push(u, v, upper[++b % k])
  }
}

const leg = [
  [105, 65, 71, 0, 0.66],
  [119, 73, 79, 2, 1],
  [142, 72, 81, 1, 0.9],
  [158, 62, 68, 0, 0.63],
  [183, 71, 79, 5, 1.04],
  [211, 65, 70, 0, 0.86],
  [312, 75, 83, 7, 1],
  [406, 71, 76, 2, 0.87],
  [434, 76, 81, -3, 0.74],
  [459, 77, 88, -6, 0.99],
  [482, 76, 88, -7, 1.015],
  [502, 76, 81, -5, 0.82],
  [519, 79, 84, -7, 0.93],
  [574, 86, 97, 1, 1],
  [659, 94, 109, 2, 1],
  [721, 99, 117, 5, 0.95],
  [771, 101, 120, 7, 0.85],
  [813, 102, 125, 7, 0.91],
]

// A single garment from both ankle hems up to the shirt. Reuse three
// vertices at the inseam so the paths open and close with the same pelvis.
export function trousers(
  m: Batch,
  shirt: number,
  type: number,
  color: number,
  indices: number[],
  weights: number[]
) {
  const hips: number[][] = []
  const fit = [1.05, 0.93, 0.94, 1.02, 0.95, 1, 0.96, 0.91, 1.04, 0.98, 0.96, 0.94][type]
  const seam: number[] = []
  for (const side of [-1, 1]) {
    const thigh = side < 0 ? 5 : 9
    let lower: number[] = []
    for (const [i, [height, w, d, z, shade]] of leg.entries()) {
      const ring: number[] = []
      for (let j = 0; j < 12; j++) {
        const t = (j * tau) / 12,
          cs = Math.cos(t),
          sn = Math.sin(t)
        const crotch = i === leg.length - 1 && side * sn < -0.84
        if (crotch && side > 0) {
          ring.push(seam[10 - j])
          continue
        }
        const fold = Math.sin(t * 3 + 0.77 * i + type) * 0.76 + Math.cos(t * 5 + 1.7 * i) * 0.34
        const sideSeam = side * sn > 0.98
        const front = Math.max(cs, 0)
        const ridge = sideSeam ? 2.4 : 0
        let x = crotch ? 0 : side * 101 + sn * (w * fit + ridge + fold * 2.6)
        const y = height + (crotch ? Math.abs(cs) * 47 - 16 : fold * 6)
        let depth = z - cs * (d + fold * 3 + ridge)
        // Round the two separate leg profiles into the common hip ring.
        // Match the angle of each stitch above it, leaving the crotch free.
        if (height >= 771 && side * sn > -0.99) {
          const stitch = side > 0 ? (j + 2) % 12 : 10 + ((j + 8) % 12)
          const a = (tau * stitch) / 20
          const blend = height === 813 ? 0.62 : 0.19
          x = MathUtils.lerp(x, 202 * fit * Math.sin(a), blend)
          depth = MathUtils.lerp(depth, 5 - 145 * Math.cos(a), blend)
        }
        const exposure =
          shade * (1 + 0.088 * fold) * (sideSeam ? 0.7 : 1) * (1 - 0.39 * Math.max(0, -side * sn))
        const wear = 0.07 + 0.07 * Math.sin(type * 1.42 + side * 2 + j * 0.35)
        const dust = 1 + wear * front * Math.max(0, 1 - Math.abs(height - 475 + side * 11) / 62)
        if (crotch) seam.push(m.pos.length / 3)
        ring.push(m.pos.length / 3)
        m.vertex(
          x * 0.001,
          y * 0.001,
          depth * 0.001,
          color,
          atlasU(6, 0.796 + 0.142 * cs),
          atlasV(6, 0.03 + (0.895 * (height - 98)) / 843),
          exposure * dust
        )
        const pelvis = MathUtils.smoothstep(height, 673, 822)
        const shin = 1 - MathUtils.smoothstep(height, 383, 542)
        if (crotch) {
          indices.push(0, 0, 0, 0)
          weights.push(1, 0, 0, 0)
        } else {
          indices.push(thigh, pelvis ? 0 : thigh + 1, 0, 0)
          weights.push(1 - pelvis - shin, pelvis + shin, 0, 0)
        }
      }
      if (lower.length) connect(m, lower, ring)
      lower = ring
    }
    hips.push(lower)
  }
  let lower = Array.from({ length: 20 }, (_, i) =>
    i < 10 ? hips[1][(i + 10) % 12] : hips[0][(i - 6) % 12]
  )
  for (const [h, w, d, shade] of [
    [864, 195, 139, 1],
    [895, 191, 137, 0.86],
    [898, 194, 138, 0.52],
    [918, 190, 134, 0.75],
  ]) {
    const ring: number[] = []
    for (let j = 0; j < 20; j++) {
      const t = (tau * j) / 20
      ring.push(m.pos.length / 3)
      m.vertex(
        w * fit * 0.001 * Math.sin(t),
        h * 0.001,
        -d * 0.001 * Math.cos(t),
        h >= 898 ? 0x342921 : color,
        atlasU(6, 0.796 + 0.142 * Math.cos(t)),
        atlasV(6, (h - 98) / 853),
        j === 0 ? shade * 0.78 : shade
      )
      indices.push(0, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    }
    connect(m, lower, ring)
    lower = ring
  }
  // Pin the hem to the waistband. Transfer the bend to the next rows
  // gradually so the front hem cannot drop below the belt on a lunge.
  for (let row = 0; row < 5; row++) {
    for (let j = 0; j < 32; j++) {
      const p = shirt + row * 32 + j
      const blend = MathUtils.smoothstep(m.pos[p * 3 + 1], 0.936, 1.125)
      indices[p * 4] = row ? 1 : 0
      indices[p * 4 + 1] = 0
      weights[p * 4] = row ? blend : 1
      weights[p * 4 + 1] = row ? 1 - blend : 0
    }
  }
  // Keep the belt's own UVs against the lower shirt edge. Duplicated
  // vertices share both the exact position and the pelvis weight.
  const hem = Array.from({ length: 32 }, (_, j) => {
    const i = (shirt + j) * 3
    const index = m.pos.length / 3
    m.vertex(m.pos[i], m.pos[i + 1], m.pos[i + 2], 0x342921, atlasU(6, 0.8), atlasV(6, 0.96), 0.68)
    indices.push(0, 0, 0, 0)
    weights.push(1, 0, 0, 0)
    return index
  })
  connect(m, lower, hem)
}

// A flat tread with an upturned toe, a recessed welt and a curved instep.
// The tread stays within the same interval as the stair contact samples.
export function footwear(m: Batch, s: number, type: number) {
  const hide = [0x3f2e24, 0x25272a, 0x54483d, 0x282629][type % 4]
  const welt = type % 3 === 1 ? 0x958973 : 0x494039
  const sections = [
    [11, 65, 131, -51, 0x181717],
    [17, 69, 137, -51, 0x262527],
    [28, 70, 137, -51, 0x191919],
    [33, 70, 137, -51, welt],
    [36, 67, 135, -51, 0x191717],
    [44, 68, 134, -51, hide],
    [68, 67, 130, -49, hide],
    [89, 64, 101, -29, hide],
    [115, 62, 81, -9, hide],
    [152, 60, 72, -3, hide],
  ]
  let lower: number[] = []
  for (const [y, w, d, z, c] of sections) {
    const ring: number[] = []
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12,
        front = Math.cos(a),
        x = Math.sin(a)
      const toe = Math.max(0, front) ** 4
      const arch = Math.max(-x * s, 0) * Math.max(0, 1 - Math.abs(front) * 2)
      const tilt = y < 69 ? toe * 6 + arch * 3 : -toe * 13
      const broad = (v: number) => Math.sign(v) * Math.abs(v) ** 0.75
      ring.push(m.pos.length / 3)
      m.vertex(
        (103 * s + w * broad(x) * (1 + 0.065 * front)) * 0.001,
        (y + tilt) * 0.001,
        (z - d * broad(front)) * 0.001,
        c,
        atlasU(6, 0.828 + x * 0.12),
        atlasV(6, 0.13 + 0.003 * y),
        0.82 + 0.18 * front
      )
    }
    if (!lower.length) for (let j = 1; j < 11; j++) m.idx.push(ring[0], ring[j], ring[j + 1])
    else connect(m, lower, ring)
    lower = ring
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.081 + i * 0.011,
      z = -0.147 + i * 0.019
    const x = s * 0.103
    m.quad(
      [x - 0.036, y, z],
      [x - 0.036, y + 0.003, z + 0.006],
      [x + 0.036, y + 0.004, z + 0.007],
      [x + 0.036, y + 0.001, z + 0.001],
      welt
    )
  }
}
