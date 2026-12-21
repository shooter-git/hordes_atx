import { avenue } from './avenuePlan'
import type { Fixture } from './furniture'
import type { Batch, V } from './mesh'
import { frostArcade, frostId } from './fourthEastPlan'
import { fourthRow } from './fourthWestPlan'
type Grade = (x: number, z: number) => number
const angle = 0.306
// City photographs of the Fifth return at 422 Congress. Furniture position
// and rack count are estimates between mapped trunk and pole stations.
export const fourthSites: [Fixture['kind'], number, number, number, ...number[]][] = [
  ['bench', -48.26, 909.12, angle + Math.PI / 2, 0, 1, 3],
  ['bin', -49.05, 906.7, angle],
  ['rack', -59.5, 900.19, angle],
  ['rack', -58.4, 900.19, angle],
  ['rack', -57.3, 900.19, angle],
]
export const fourthDocks = Array.from(
  { length: 15 },
  (_, i) => [-69.82 - i * 0.823, 992.52 - i * 0.01] as const
)

// CapMetro W Fourth at Congress. The operator pin and the mapped rental node
// both fall in the inset parking bay. Occupancy is illustrative.
export function fourthWalk(id: string, g: Batch, lights: Batch, grade: Grade) {
  if (id !== frostId && id !== fourthRow) return
  function at(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  function box(
    color: number,
    u: number,
    v: number,
    h: number,
    w: number,
    d: number,
    height: number,
    rx = 0
  ) {
    g.box(color, ...at(u, v, h), w, height, d, -angle, rx)
  }
  const dark = 0x2b3234
  if (id === frostId) {
    // Shallow drain covers and service seams under the parking levels.
    // Avoid a bright strip at the lighting transition at either end.
    for (let j = 0; j < 14; j++) {
      const v = 934.41 + 3.93 * j
      for (const a of [31.16, 34.25, 37.17]) {
        const w = a === 34.25 ? 0.021 : 0.21
        g.quad(
          at(a, v, 0.075),
          at(a, v + 3.93, 0.075),
          at(a + w, v + 3.93, 0.075),
          at(a + w, v, 0.075),
          a === 34.25 ? 0x69665f : 0x76756c
        )
      }
      for (let k = 0; k < 3; k++) {
        const u = 31.16 + 2.078 * k
        g.quad(
          at(u, v, 0.078),
          at(u, v + 0.019, 0.078),
          at(u + 2.078, v + 0.019, 0.078),
          at(u + 2.078, v, 0.078),
          0x514e49
        )
      }
      if (j === 2 || j === 10) {
        box(dark, 34.25, v, 0.065, 0.54, 0.72, 0.032)
        for (let k = -5; k <= 5; k++) box(0x6c706e, 34.25, v + k * 0.059, 0.087, 0.491, 0.029, 0.021)
      }
    }
    const { north, south, back } = frostArcade
    // Continue the sidewalk under the three bays and the recessed shop
    // fronts. Joints and tile corners follow grade all the way to the glass.
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 18; j++) {
        const a = back - 1.1 * i,
          b = a - 1.1,
          t = north + ((south - north) * j) / 18,
          q = north + ((south - north) * (j + 1)) / 18
        const c = (i + j) % 2 ? 0xb6afa0 : 0xbeb7a9
        g.quad(at(a, t, 0.11), at(b, t, 0.11), at(b, q, 0.11), at(a, q, 0.11), c)
        g.quad(
          at(a, t, 0.113),
          at(a - 0.018, t, 0.113),
          at(a - 0.018, q, 0.113),
          at(a, q, 0.113),
          0x938d80
        )
      }
    // Small plaque on the Congress walk. Deliberately leave the text off.
    const [x, y, z] = at(-20.13, 980.52, 1.18)
    g.cyl(0x423e31, x, y - 0.53, z, 0.043, 1.4, 0, 0, 8)
    for (const [d, w, h, c] of [
      [0, 0.64, 0.83, 0x947c55],
      [-0.021, 0.591, 0.783, 0x373831],
    ])
      box(c, -20.13 + d, 980.52, 1.68, 0.039, w, h)
    for (let k = 0; k < 12; k++)
      box(0xac9d77, -20.175, 980.52, 1.96 - k * 0.05, 0.012, k === 0 ? 0.29 : 0.47, 0.009)
    return
  }
  // Stall markings and precast wheel stops along the exposed side of 408.
  // Keep both parking aisles unobstructed.
  for (const [v, direction] of [
    [961.22, 1],
    [989.15, -1],
  ]) {
    for (let k = 0; k <= 16; k++) {
      const u = -100.3 + 2.71 * k
      for (let i = 0; i < 5; i++) {
        const lo = Math.min(v, v + direction * 4.85) + 0.97 * i
        g.quad(
          at(u, lo, 0.089),
          at(u, lo + 0.97, 0.089),
          at(u + 0.095, lo + 0.97, 0.089),
          at(u + 0.095, lo, 0.089),
          0xd5cec0
        )
      }
      if (!k) continue
      box(0xafa997, u - 1.31, v + direction * 0.51, 0.112, 1.68, 0.19, 0.16)
      for (const end of [-1, 1])
        box(0xd6af64, u - 1.31 + end * 0.55, v + direction * 0.51, 0.196, 0.21, 0.16, 0.016)
    }
  }
  // Red post visible at the wall end.
  const [x, y, z] = at(-53.76, 961.78, 0.59)
  g.cyl(0xa6412d, x, y, z, 0.092, 1.1, 0, 0, 10)
  g.cyl(0xdad5ba, x, y + 0.38, z, 0.094, 0.077, 0, 0, 10)
  bicycleDocks(fourthDocks, g, lights, grade, 1, [1, 2, 5, 9, 10, 13])
}

export function bicycleDocks(
  sites: readonly (readonly [number, number])[],
  g: Batch,
  lights: Batch,
  grade: Grade,
  side: 1 | -1,
  occupied: number[],
  curb = side < 0 ? 0.08 : 0,
  avenueRow = false
) {
  // A quarter turn takes the station from a cross street to an avenue.
  const yaw = -angle + (side < 0 ? Math.PI : 0) - (avenueRow ? Math.PI / 2 : 0)
  function at(u: number, v: number, h: number): V {
    const [x, z] = avenueRow ? avenue(-v * side, u * side) : avenue(u * side, v * side)
    return [x, grade(x, z) + h + curb, z]
  }
  function box(
    color: number,
    u: number,
    v: number,
    h: number,
    w: number,
    d: number,
    height: number,
    rx = 0
  ) {
    g.box(color, ...at(u, v, h), w, height, d, yaw, rx)
  }
  const steel = 0x989c99,
    dark = 0x2b3234,
    ink = 0x19212a
  // Docking plates, brushed metal uprights, weather seals and status lights.
  for (const [i, [U, V]] of sites.entries()) {
    const u = (avenueRow ? V : U) * side,
      v = (avenueRow ? -U : V) * side
    box(dark, u, v, 0.104, 0.822, 0.67, 0.091)
    box(steel, u, v, 0.461, 0.226, 0.335, 0.67)
    box(0xc2c2bb, u, v, 0.795, 0.215, 0.314, 0.04)
    box(ink, u, v + 0.199, 0.724, 0.205, 0.124, 0.137)
    box(ink, u, v - 0.171, 0.579, 0.108, 0.017, 0.358)
    lights.box(i === 8 ? 0xc97c48 : 0x68ae96, ...at(u, v + 0.265, 0.764), 0.052, 0.016, 0.009, yaw)
    if (!occupied.includes(i)) continue
    // Step-through frame, wire wheels and a black front carrier. Build in
    // side elevation so both tyres stay in contact on the sloped roadway.
    const teal = i % 2 ? 0x29888e : 0x25848c
    function bar(color: number, a: number, b: number, c: number, d: number, r: number) {
      const mid = (a + c) / 2
      box(color, u, v + mid, (b + d) / 2, r, Math.hypot(c - a, d - b), r, -Math.atan2(d - b, c - a))
    }
    for (const center of [0.05, 1.16]) {
      const wheel = (a: number, r: number, du: number) =>
        at(u + du, v + center + Math.cos(a) * r, 0.427 + Math.sin(a) * r)
      for (let k = 0; k < 20; k++) {
        const a = (k * Math.PI) / 10,
          b = a + Math.PI / 10
        for (const side of [-1, 1]) {
          const w = 0.028 * side
          g.quad(wheel(a, 0.342, w), wheel(b, 0.342, w), wheel(b, 0.293, w), wheel(a, 0.293, w), ink)
          g.quad(wheel(a, 0.293, w), wheel(b, 0.293, w), wheel(b, 0.279, w), wheel(a, 0.279, w), steel)
        }
        g.quad(
          wheel(a, 0.342, -0.028),
          wheel(b, 0.342, -0.028),
          wheel(b, 0.342, 0.028),
          wheel(a, 0.342, 0.028),
          dark
        )
        if (!(k % 2)) {
          const start = g.pos.length / 3
          for (const p of [wheel(a, 0, 0), wheel(a, 0.28, 0), wheel(a + 0.022, 0.28, 0)])
            g.vertex(...p, steel)
          g.idx.push(start, start + 1, start + 2, start, start + 2, start + 1)
        }
        if (center > 1 && k < 10)
          g.quad(
            wheel(a, 0.364, -0.049),
            wheel(b, 0.364, -0.049),
            wheel(b, 0.364, 0.049),
            wheel(a, 0.364, 0.049),
            0x344569
          )
      }
    }
    bar(dark, 0.05, 0.427, 0.225, 1.156, 0.046)
    bar(teal, 0.179, 0.92, 0.545, 0.39, 0.088)
    bar(teal, 0.545, 0.39, 1.16, 0.427, 0.058)
    bar(teal, 1.16, 0.427, 0.752, 0.825, 0.048)
    bar(teal, 0.63, 0.39, 0.752, 0.825, 0.073)
    const saddle = 0.977 + 0.04 * (i % 3)
    bar(steel, 0.752, 0.825, 0.808, saddle, 0.036)
    box(ink, u, v + 0.801, saddle, 0.184, 0.255, 0.066)
    box(dark, u, v + 0.238, 1.168, 0.61, 0.039, 0.035)
    box(dark, u, v + 0.01, 0.994, 0.36, 0.286, 0.235, 0.1)
    box(0x387d9f, u, v - 0.133, 0.996, 0.318, 0.018, 0.172, 0.1)
    box(0xd4d2c6, u, v - 0.154, 0.944, 0.062, 0.023, 0.05)
  }
}
