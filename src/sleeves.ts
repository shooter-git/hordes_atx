import { outfit } from './garments'
import { MathUtils } from 'three'
import { Batch } from './mesh'
import { atlasU, atlasV } from './surface'

// Two six-by-six openings in the existing 32-column shirt. The perimeter
// vertices belong to both the body and the sleeve, including on narrow fits.
const width = 32,
  bottom = 7,
  top = 13
export function torsoBand(m: Batch, off: number, row: number) {
  for (let j = 0; j < width; j++) {
    const gap = j % 16
    if (row > bottom && row <= top && gap >= 5 && gap < 11) continue
    const a = off + j,
      b = off + ((j + 1) % width)
    m.idx.push(a - width, a, b - width, b - width, a, b)
  }
}

// Center of section, radial spread in x and z, amount the outer half
// rises over the deltoid, shade, and the shift at the point of the elbow.
// The narrow pairs are compressed folds in the seam and the cuffs.
const sections = [
  [218, 1316, 45, 97, 101, 0.92],
  [235, 1305, 58, 103, 95, 0.68],
  [240, 1302, 60, 106, 95, 0.98],
  [254, 1275, 67, 102, 80, 1.04],
  [260, 1249, 72, 95, 55, 0.98],
  [262, 1211, 74, 86, 31, 0.89],
  [261, 1186, 77, 87, 21, 0.73],
  [261, 1180, 80, 88, 19, 1.1],
  [261, 1166, 79, 86, 16, 0.85],
  [261, 1163, 71, 76, 15, 0.45],
  [260, 1159, 66, 70, 12, 0.62],
  [259, 1118, 62, 65, 4, 0.96],
  [257, 1089, 57, 62, 1, 0.93, 4],
  [256, 1072, 59, 64, 0, 0.78, 9],
  [255, 1057, 59, 63, 0, 0.89, 8],
  [255, 1031, 63, 67, 0, 1.04, 3],
  [255, 986, 59, 60, 0, 0.96],
  [255, 935, 52, 54, 0, 1],
  [255, 878, 45, 47, 0, 0.87],
  [255, 856, 42, 44, 0, 0.63],
  [255, 851, 45, 47, 0, 0.87],
  [255, 820, 42, 42, 0, 0.84],
  [255, 810, 43, 43, 0, 0.59],
  [255, 806, 37, 37, 0, 0.58],
  [255, 802, 36, 36, 0, 0.64],
  [255, 777, 39, 33, 0, 0.81],
]

// A coat continues through the T-shirt hem, then gathers over the elbow.
// Radial allowance in millimetres and local occlusion for rings 6–19.
// Use the original stations for rig weights regardless of fabric thickness.
const jacketEase = [0, -4, -3, 4, 9, 10, 12, 7, 4, 9, 6, 5, 8, 7]
const jacketLight = [0.93, 0.98, 0.94, 0.87, 0.87, 0.94, 1, 0.77, 0.87, 1.05, 0.95, 1, 0.98, 0.72]

function opening(m: Batch, start: number, s: number) {
  const edge: number[] = []
  for (let i = 0; i < 24; i++) {
    const j = i <= 3 ? i : i < 9 ? 3 : i <= 15 ? 12 - i : i < 21 ? -3 : i - 24
    const r = i <= 3 || i >= 21 ? top : i <= 9 ? top - (i - 3) : i <= 15 ? bottom : bottom + i - 15
    const p = start + r * width + (s === 1 ? 8 : 24) + s * j
    // Scoop out the armhole beneath the axilla and round its corners.
    if (r === bottom) m.pos[3 * p] -= s * (0.038 - 0.003 * j * j)
    if (Math.abs(j) === 3) {
      if (r === bottom) m.pos[3 * p + 1] += 0.014
      if (r === top) m.pos[3 * p + 1] -= 0.012
    }
    edge.push(p)
  }
  return edge
}

export function sleeveGeometry(
  m: Batch,
  start: number,
  s: number,
  type: number,
  shirt: number,
  skin: number,
  upper: number,
  weights: number[],
  indices: number[]
) {
  const openingEdge = opening(m, start, s)
  const { tile: cloth, cut, along } = outfit(type)
  const long = cut < 2
  const triangle = (a: number, b: number, c: number) => {
    if (s > 0) m.idx.push(a, b, c)
    else m.idx.push(a, c, b)
  }
  const skinStart = long ? 24 : 10
  const sleeve = type === 6 ? 0x897f71 : type === 11 ? 0x4e4439 : shirt
  const border = type === 8 ? 0xaeafa1 : type === 3 ? 0x2e3238 : type === 9 ? 0x6c5342 : sleeve
  let forearm = 0
  for (let i = 0; i < sections.length; i++) {
    if (!long && (i === 20 || i === 22 || i === 23)) continue
    if (i === skinStart) {
      // The hem and skin have coincident positions and weights, but
      // independent UVs. Never interpolate across atlas cells.
      const hem = m.pos.length / 3 - 12
      for (let j = 0; j < 12; j++) {
        const p = hem + j,
          cell = type % 4
        m.vertex(
          m.pos[p * 3],
          m.pos[p * 3 + 1],
          m.pos[p * 3 + 2],
          skin,
          atlasU(cell, 0.5 + 0.41 * Math.cos((j * Math.PI) / 6)),
          atlasV(cell, long ? 0.836 : 0.98),
          0.42
        )
        for (let k = 0; k < 4; k++) {
          indices.push(indices[p * 4 + k])
          weights.push(weights[p * 4 + k])
        }
      }
    }
    if (i === 15) forearm = m.pos.length / 3
    const [center, height, w, d, lift, light, z = 0] = sections[i]
    const clothHere = i < skinStart
    const cuff = long && i >= 20 && i <= 23
    const loose = long && i >= 6 && i <= 19
    const bulk = loose ? jacketEase[i - 6] : !long && i === 21 ? -4 : 0
    const elbow = loose ? Math.max(0, 1 - Math.abs(i - 14) * 0.25) : 0
    const hem =
      !long && clothHere ? MathUtils.smoothstep(i, 2, 7) * (cut === 3 ? -19 : type === 4 ? 18 : 0) : 0
    const tone = loose ? jacketLight[i - 6] : !long && i >= 19 ? 0.83 : light
    const off = m.pos.length / 3
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6,
        outer = Math.cos(angle),
        rear = Math.sin(angle)
      const crease = clothHere
        ? Math.sin(angle * 3 + i * 0.84 + type) * 0.67 + Math.cos(angle * 5 - i * 0.83) * 0.33
        : 0
      const fold = elbow * Math.sin(angle * 2 + i * 2.15 + type + s)
      const x = s * (center + outer * (w + crease * 3 + bulk + fold * 4))
      const y = height + outer * lift + crease * 2 + hem + elbow * (rear * 6 + outer * 5)
      const depth = z + rear * (d + 2 * crease + bulk + fold * 5)
      const shade = tone * (0.92 + 0.08 * outer + crease * 0.14 + 0.12 * fold) * (cuff ? 0.65 : 1)
      // The first ring inherits the front/back transition of the armhole.
      // Change to the long strip over the compressed shoulder seam only.
      const root = openingEdge[2 * j] * 2
      const distance = long ? (1316 - height) / 510 : (1316 - height) / 153
      const wovenU = atlasU(cloth, along(0.02 + distance * 0.96))
      const wovenV = atlasV(cloth, (222 + 17 * rear * s) / 244)
      const u = clothHere ? (i === 0 ? m.uv[root] : wovenU) : atlasU(type % 4, 0.5 + 0.41 * outer)
      const v = clothHere
        ? i === 0
          ? m.uv[root + 1]
          : wovenV
        : atlasV(type % 4, 0.824 + (0.158 * (height - 770)) / 400)
      const bound = cuff || (!long && i >= 6 && i < 10)
      const color = clothHere ? (bound ? border : sleeve) : skin
      const piping = clothHere && (j === 6 || i === 1) ? 0.78 : 1
      m.vertex(x * 0.001, y * 0.001, depth * 0.001, color, u, v, shade * piping)
      const chest = i < 6 ? (1 - i / 6) * (0.74 - 0.22 * outer) : 0
      const lower = MathUtils.smoothstep(1124 - height, 0, 106)
      if (chest > 0) {
        indices.push(upper, 1, 0, 0)
        weights.push(1 - chest, chest, 0, 0)
      } else {
        indices.push(lower === 1 ? upper + 1 : upper, upper + 1, 0, 0)
        weights.push(lower === 1 ? 1 : 1 - lower, lower === 1 ? 0 : lower, 0, 0)
      }
    }
    for (let j = 0; j < 12; j++) {
      const a = off + j,
        b = off + ((j + 1) % 12)
      if (i === 0) {
        const p = openingEdge[2 * j],
          q = openingEdge[2 * j + 1],
          r = openingEdge[(2 * j + 2) % 24]
        triangle(p, q, a)
        triangle(q, b, a)
        triangle(q, r, b)
      } else {
        triangle(a - 12, b - 12, a)
        triangle(b - 12, b, a)
      }
    }
  }
  return forearm
}

// The wrist is the last sleeve ring. Twist gradually from the elbow so
// the palm, its tendons and all five digits turn together.
export function handGeometry(m: Batch, s: number, type: number, skin: number, forearm: number) {
  const curl = 0.51 + 0.33 * Math.sin(type * 4 + s)
  const add = (x: number, y: number, z: number, k: number, nail = false) => {
    const grain = MathUtils.clamp(0.5 + x * 0.006, 0, 1)
    m.vertex(
      s * (0.255 + x * 0.001),
      y * 0.001,
      z * 0.001,
      nail ? 0x837260 : skin,
      atlasU(type % 4, grain),
      atlasV(type % 4, 0.825 + (y - 620) * 0.00096),
      k
    )
  }
  const join = (count: number) => {
    const off = m.pos.length / 3 - count
    for (let j = 0; j < count; j++) {
      const a = off + j,
        b = off + ((j + 1) % count)
      if (s > 0) m.idx.push(a - count, b - count, a, b - count, b, a)
      else m.idx.push(a - count, a, b - count, b - count, a, b)
    }
  }
  // Thenar pad, fan of metacarpals, knuckle line and finger web.
  for (const [y, w, d, z] of [
    [764, 42, 31, -1],
    [748, 46, 26, -3],
    [733, 47, 22, -4],
    [724, 45, 18, -4],
    [718, 38, 10, -5],
  ]) {
    for (let j = 0; j < 12; j++) {
      const angle = (j * Math.PI) / 6,
        x = Math.cos(angle),
        b = Math.sin(angle)
      const web = Math.max(0, -x) * Math.max(0, -b)
      const ridge = b > 0 ? Math.sin(x * 12 + y * 0.02) : 0
      add(x * w, y + 3 * ridge, z + b * d - 14 * web + ridge * 2, 0.74 + 0.16 * b + 0.09 * ridge)
    }
    join(12)
  }
  const end = m.pos.length / 3 - 12
  for (let i = 1; i < 11; i++) {
    if (s > 0) m.idx.push(end, end + i, end + i + 1)
    else m.idx.push(end, end + i + 1, end + i)
  }
  // Sweep each digit about its own flexing axis. The little finger and
  // ring finger curl sooner than the index, with a separate opposed thumb.
  for (let i = 0; i < 5; i++) {
    const root = m.pos.length / 3
    const thumb = i === 4,
      edges = thumb ? 8 : 6
    const length = [0.935, 1, 0.94, 0.8, 0.8][i]
    const radius = [11.3, 11.8, 10.7, 9.4, 14.3][i]
    const spread = (i - 1.5) * (0.034 + 0.096 * (1 - curl))
    let x = thumb ? -26 : (i - 1.5) * 21.6,
      y = thumb ? 762 : 738,
      z = thumb ? -11 : -3
    const bend = 0.29 + curl * 0.88 + i * 0.09 + 0.12 * Math.sin(type + s * i)
    for (const [row, [step, scale, angle, shade]] of [
      [0, 0.91, 0.02, 0.66],
      [16, 1.02, 0.15, 0.91],
      [21, 0.94, 0.26, 0.83],
      [6, 1.01, 0.52, 0.72],
      [18, 0.8, 0.78, 0.86],
      [14, 0.74, 1, 0.68],
      [4, 0.15, 1, 0.51],
    ].entries()) {
      const turn = thumb ? 0.93 - angle * 0.48 : angle * bend
      const cy = Math.cos(turn),
        cz = Math.sin(turn)
      x += step * (thumb ? -0.46 + 0.49 * angle : spread)
      y -= length * step * cy
      z -= length * step * cz
      for (let j = 0; j < edges; j++) {
        const a = (j * Math.PI * 2) / edges
        const w = Math.cos(a) * radius * scale,
          d = Math.sin(a) * radius * scale
        const nail = j > 0 && j < edges / 2 && row > 3 && row < 6
        add(x + w, y - d * cz, z + d * cy, shade * (0.87 + 0.13 * Math.sin(a)), nail)
      }
      if (row) join(edges)
    }
    const tip = m.pos.length / 3 - edges
    for (let j = 1; j < edges - 1; j++) {
      if (s > 0) m.idx.push(root, root + j + 1, root + j)
      else m.idx.push(root, root + j, root + j + 1)
      if (s > 0) m.idx.push(tip, tip + j, tip + j + 1)
      else m.idx.push(tip, tip + j + 1, tip + j)
    }
  }
  const twist = 1.37 + 0.38 * Math.sin(type * 2.41 + s)
  // All forearm sections below the elbow, including the final ring that
  // was shared with the wrist before constructing the metacarpals.
  for (let j = forearm * 3; j < m.pos.length; j += 3) {
    const x = m.pos[j] - 0.255 * s,
      z = m.pos[j + 2]
    const theta = s * twist * MathUtils.smoothstep(1.04 - m.pos[j + 1], 0, 0.252)
    m.pos[j] = 0.255 * s + x * Math.cos(theta) + z * Math.sin(theta)
    m.pos[j + 2] = z * Math.cos(theta) - x * Math.sin(theta)
  }
}
