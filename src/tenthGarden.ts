import { avenue as a, inAvenue } from './avenuePlan'
import { at, type Ground } from './lavacaDetails'
import { type Batch, random } from './mesh'
import type { Planting } from './trees'
import { basement, gardenStep, gardenCenter, gardenWidth, pathY } from './westTenthSouthPlan'

const limestone = 0xb8aa94,
  nosing = 0xd5c9b4,
  iron = 0x6c756c
// The two flights in front are offset from each other in photo 4.
// Break the walk at the turn, with joints in the flat landings.
export function tenthGarden(g: Batch, h: Ground, plants: Planting) {
  const jitter = random(708)
  const box = (x: number, z: number, top: number, w: number, d: number, depth: number, c: number) => {
    g.box(c, ...at(x, z, top - depth / 2), w, depth, d, -0.306)
  }
  const steps = (u: number, z: number, top: number, w: number, d: number) => {
    box(u, z, top - 0.041, w, d, 1.26, 0x8a8075)
    box(u, z, top, w + 0.027, d + 0.015, 0.055, 0xb9ad9b)
  }
  // Blend the last two treads into the cross slope of the asphalt.
  for (let i = 0; i < 5; i++) {
    const start = g.pos.length
    steps(-794.8, 334.84 + 0.36 * (i + 0.5), gardenStep(i), 1.82, 0.36)
    if (i > 2)
      for (let j = start; j < g.pos.length; j += 3) {
        const [u] = inAvenue(g.pos[j], g.pos[j + 2])
        g.pos[j + 1] += gardenStep(i, u) - gardenStep(i)
      }
  }
  for (const z of [334.96, 335.76, 336.56])
    box(-795.71, z, 26.08 - (0.15 / 0.36) * (z - 334.96), 0.044, 0.045, 1.022, iron)
  g.box(iron, ...at(-795.71, 335.76, 25.75), 0.055, 0.056, 1.951, -0.306, Math.atan(0.15 / 0.36))
  const stations = [326.94, 327.59, 328.65, 329.82, 330.96, 332.31, 333.43, 334.84]
  for (let i = 1; i < stations.length; i++) {
    const v = stations[i - 1],
      V = stations[i],
      w = gardenWidth(v)
    const u = gardenCenter(v),
      U = gardenCenter(V)
    const A = at(u - w / 2, v, pathY(v)),
      B = at(u + w / 2, v, pathY(v)),
      C = at(U + w / 2, V, pathY(V)),
      D = at(U - w / 2, V, pathY(V))
    g.quad(A, D, C, B, i % 2 ? 0xc5baa7 : 0xbdb19e)
    for (const [l, r] of [
      [A, B],
      [B, C],
      [C, D],
      [D, A],
    ])
      g.quad(l, r, [r[0], r[1] - 0.618, r[2]], [l[0], l[1] - 0.618, l[2]], base)
  }
  // Low coursed wall under the ivy and narrow planting beds.
  for (const [l, r] of [
    [-806, -795.74],
    [-793.86, -784.9],
  ]) {
    const n = Math.ceil((r - l) / 0.64),
      w = (r - l) / n
    for (let j = 0; j < n; j++) {
      const x = l + w * (j + 0.5),
        top = h(...a(x, 333.7)) + 0.163
      box(x, 336.14, top, w + 0.009, 0.239, 1.51, 0x766f63)
      for (let k = 0; k < 6; k++)
        box(x, 336.15, top - k * 0.21, w - 0.022, 0.28, 0.193, jitter() < 0.48 ? limestone : 0xa39983)
      box(x, 336.14, top + 0.073, w + 0.011, 0.351, 0.082, nosing)
      for (let k = 0; k < 3; k++)
        plants.shrub(
          at(x + jitter() * 0.29, 336.27 - k * 0.32, top - 0.57 + jitter() * 0.19),
          0.456,
          0.785 + jitter() * 0.362
        )
    }
  }
  for (let i = 0; i < 84; i++) {
    const x = -804 + jitter() * 18.23,
      z = 326.23 + jitter() * 1.69
    if (x > -795.56 && x < -791.65) continue
    plants.shrub(at(x, z, h(...a(x, z))), 0.44 + jitter() * 0.52, 0.57 + jitter() * 0.98)
  }
}
const base = 0x9a9287
// This narrow drop is present in the class 2 returns only beside the
// north wall. Keep a solid surround around the cut at both distances.
export function serviceSteps(g: Batch) {
  for (let i = 0; i < 11; i++) {
    const x = -803.52 + (i + 0.5) * 0.31
    g.box(base, ...at(x, 306.83, basement(x) - 0.223), 0.313, 0.446, 1.455, -0.306)
  }
  g.box(base, ...at(-798.06, 306.83, 23.746), 4.12, 0.4, 1.46, -0.306)
  g.box(limestone, ...at(-799.8, 306.037, 24.771), 7.51, 2.304, 0.224, -0.306)
  g.box(nosing, ...at(-799.8, 306.037, 25.964), 7.56, 0.087, 0.293, -0.306)
  g.box(base, ...at(-796.12, 306.82, 24.71), 0.139, 2.26, 1.427, -0.306)
}

// Low stone border and plantings on the Rio Grande side, split at both paths.
export function rioBeds(g: Batch, h: Ground, plants: Planting) {
  const roll = random(1002)
  for (const [x, z, Z] of [
    [-723.05, 294.24, 299.71],
    [-723.15, 302.02, 307.69],
    [-726.47, 320.18, 321.24],
    [-726.4, 324.91, 327.44],
  ]) {
    const n = Math.ceil((Z - z) / 0.54),
      d = (Z - z) / n
    for (let i = 0; i < n; i++) {
      const v = z + (i + 0.5) * d,
        y = h(...a(x, v))
      for (let j = 0; j < 3; j++)
        g.box(
          [0x8b7762, 0x756758, 0x958474][(i + j) % 3],
          ...at(x, v, y + 0.038 + j * 0.131),
          0.294,
          0.126,
          d - 0.013,
          -0.306
        )
      g.box(0xb3a48e, ...at(x, v, y + 0.414), 0.318, 0.096, d - 0.005, -0.306)
      for (let j = 0; j < 2; j++)
        plants.shrub(at(x - 0.373 - j * 0.473, v, y + 0.18), 0.52, 0.48 + 0.52 * roll())
    }
  }
  for (const [x, z] of [
    [-734.56, 313.25],
    [-766.21, 316.9],
    [-757.51, 317.3],
    [-776.73, 326.33],
    [-740, 311.44],
  ]) {
    for (let i = 0; i < 18; i++) {
      const u = x + roll() * 1.518,
        v = z + roll() * 0.675
      plants.shrub(at(u, v, h(...a(u, v))), 0.557, 0.775 + 0.601 * roll())
    }
  }
}
