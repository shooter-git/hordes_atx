import { avenue, inAvenue } from './avenuePlan'
import type { Batch } from './mesh'
import type { Road } from './world'

// City road 389. Keep both intersection keys and the nominal 16 m graph
// width. All profile consumers use stations west from Congress, south positive.
const x = -238.5,
  z = 635.7,
  dx = -363.7 - x,
  dz = 593.4 - z
const length = Math.hypot(dx, dz),
  a = dx / length,
  b = dz / length
export function westSeventh(r: Road) {
  return (
    r.name === 'W 7TH ST' &&
    r.p.length === 2 &&
    !r.foot &&
    r.bridge == null &&
    r.p[0][0] === x &&
    r.p[0][1] === z &&
    r.p[1][0] === -363.7 &&
    r.p[1][1] === 593.4
  )
}
const local = (u: number, v: number) => {
  const [X, Z] = avenue(u, v)
  return [(X - x) * a + (Z - z) * b, (X - x) * b - (Z - z) * a]
}

// City 2023 Impervious Cover feature 1329703, sampled in avenue coordinates.
// u, north v, south v. The tapers at either end meet the City road chord.
const survey = [
  [-54, 667.93, 680.92],
  [-59, 667.82, 681.56],
  [-65, 665.63, 684.09],
  [-92.2, 665.31, 683.79],
  [-110, 665.17, 683.59],
  [-125, 665.14, 683.43],
  [-128, 665.14, 683.4],
  [-131, 665.13, 680.82],
  [-142, 665.1, 680.6],
  [-149, 665.15, 680.46],
  [-154, 667.29, 680.36],
]
const edge = (i: number) => [
  [10.95, 8 * (i === 1 ? -1 : 1)],
  ...survey.map((p) => local(p[0], p[i])),
  [123.15, 8 * (i === 1 ? -1 : 1)],
]
const north = edge(1),
  south = edge(2)
function interpolate(samples: number[][], s: number) {
  if (s <= samples[0][0]) return samples[0][1]
  for (let j = 1; j < samples.length; j++) {
    const [x1, y1] = samples[j]
    if (s <= x1) {
      const [x0, y0] = samples[j - 1]
      return y0 + ((y1 - y0) * (s - x0)) / (x1 - x0)
    }
  }
  return samples[samples.length - 1][1]
}
// Use the same cross sections on the street and raised walk. The fixed
// lane pitch leaves room for the boarding area and both parking shoulders.
const stations = [0, ...north.map((p) => p[0]), ...south.map((p) => p[0]), length].sort((a, b) => a - b)
const center = stations.map((s) => {
  const n = interpolate(north, s),
    t = interpolate(south, s)
  const nominal = local(-36 - s, 674.55 - 0.011 * s)[1]
  const mid = s <= 10.95 || s >= 123.15 ? 0 : Math.max(n + 6.45, Math.min(t - 6.45, nominal))
  return [s, mid]
})
export function seventhOffset(s: number, d: number) {
  const curb = d < 0 ? north : south
  const side = Math.sign(d)
  if (Math.abs(d) >= 8) return interpolate(curb, s) + d - side * 8
  const mid = interpolate(center, s)
  if (Math.abs(d) <= 6.24) return mid + d
  const edge = mid + 6.24 * side
  return edge + ((interpolate(curb, s) - edge) * (Math.abs(d) - 6.24)) / 1.76
}
export const seventhCuts = [0]
for (const end of stations) {
  const start = seventhCuts[seventhCuts.length - 1]
  const count = Math.ceil((end - start) / 1.5)
  for (let i = 1; i <= count; i++) seventhCuts.push(start + ((end - start) * i) / count)
}

export function seventhWalk(g: Batch, ground: (x: number, z: number) => number) {
  for (const side of [-1, 1]) {
    let prev = -1
    for (const s of seventhCuts) {
      if (s < 10.95 || s > 123.15) continue
      const base = seventhOffset(s, side * 8)
      const [u, v] = inAvenue(x + a * s + b * base, z + b * s - a * base)
      const back = side > 0 ? 686.99 : u > -62.6 ? 664.22 : 661.88
      const width = Math.max(1, side * (back - v))
      // Drop the reveal at the concrete service entry opposite the stop.
      const ramp = side < 0 ? Math.max(0, Math.min(1, (Math.abs(u + 106.35) - 2.4) / 0.85)) : 1
      const row = g.pos.length / 3
      const add = (d: number, h: number, color: number) => {
        const X = x + a * s + b * (base + side * d),
          Z = z + b * s - a * (base + side * d)
        const lift = h > 0 ? 0.077 + (h - 0.077) * ramp : h
        g.vertex(X, ground(X, Z) + lift, Z, color, s, d)
      }
      add(0, -0.09, 0x48443c)
      add(0, 0.154, 0x9a968a)
      add(0.036, 0.177, 0xd5ccba)
      add(0.234, 0.178, 0xc8c1b5)
      add(0.264, 0.151, 0xaba394)
      add(0.264 + (width - 0.264) * 0.33, 0.114, 0xbfb5a8)
      add(0.264 + (width - 0.264) * 0.67, 0.098, 0xbfb5a8)
      add(width, 0.085, 0xbfb5a8)
      add(width, -0.12, 0x847d6e)
      if (prev >= 0)
        for (let i = 0; i < 8; i++) {
          // Winding mirrors across the street. Both halves of each paving
          // panel need the same normal for sunlight and baked shading.
          const l = prev + i,
            r = row + i
          if (side < 0) g.idx.push(l, l + 1, r, r, l + 1, r + 1)
          else g.idx.push(l, r, l + 1, r, r + 1, l + 1)
        }
      prev = row
    }
  }
}
