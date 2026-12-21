import { artwork } from './signArt'
import { avenue } from './avenuePlan'
import type { Fixture } from './furniture'
import type { Batch, V } from './mesh'
import { colorado303, koppelRow, trailer } from './thirdWestPlan'

const a = 0.306
type Ground = (x: number, z: number) => number
// The Congress bench and rack are OSM 13464842260 and 13464842268.
// Keep both clear of the fitted curb. Other positions are photo estimates.
export const thirdSites: [Fixture['kind'], number, number, number, ...number[]][] = [
  ['bench', -25.88, 1085.05, a - Math.PI / 2, 0, 1, 3],
  ['bench', -163.56, 1027.47, a - Math.PI / 2, 1, 1, 3],
  ['rack', -27.38, 1094.1, a + Math.PI / 2],
  ['rack', -69.42, 1010.45, a],
  ['rack', -70.61, 1010.45, a],
  ['rack', -71.8, 1010.45, a],
  ['rack', -163.14, 1067.26, a + Math.PI / 2],
  ['rack', -163.14, 1068.49, a + Math.PI / 2],
]

export function thirdWalk(id: string, g: Batch, glow: Batch, grade: Ground) {
  if (id !== koppelRow && id !== colorado303) return
  function pt(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, grade(x, z) + h, z]
  }
  const steel = 0x394443,
    blue = 0x206889,
    white = 0xe8e0cf
  function box(
    c: number,
    u: number,
    v: number,
    h: number,
    w: number,
    d: number,
    t: number,
    rx = 0,
    ry = 0
  ) {
    g.box(c, ...pt(u, v, h), w, t, d, ry - a, rx)
  }
  function pot(u: number, v: number, w: number, leaves: number) {
    box(0x353937, u, v, 0.36, w, 0.45, 0.59)
    box(0x55554c, u, v, 0.635, w + 0.05, 0.5, 0.059)
    box(0x46382a, u, v, 0.668, w - 0.049, 0.41, 0.028)
    for (let i = 0; i < 9; i++) {
      const s = Math.sin(i * 9),
        c = Math.cos(i * 9)
      g.oval(
        i % 3 === 0 ? 0x8e9952 : leaves,
        ...pt(u + w * 0.39 * s, v + 0.15 * c, 0.753 + 0.051 * s),
        0.109,
        0.235,
        0.087,
        0.64 * c,
        0,
        0.89 * s,
        true
      )
    }
  }
  function set(u: number, v: number, tint: number, perp = false) {
    g.cyl(tint, ...pt(u, v, 0.836), 0.35, 0.038, 0, 0, 18)
    for (const side of [-1, 1]) {
      for (const i of [-1, 1]) {
        box(steel, u + 0.132 * side, v, 0.442, 0.026, 0.028, 0.9, i * 0.602)
        const b = perp ? u + 0.68 * side : u + 0.172 * i,
          l = perp ? v + 0.172 * i : v + 0.68 * side
        box(tint, b, l, 0.347, 0.022, 0.023, 0.636, 0.617, perp ? Math.PI / 2 : 0)
        box(tint, b, l, 0.347, 0.022, 0.023, 0.636, -0.617, perp ? Math.PI / 2 : 0)
        box(
          tint,
          perp ? b + 0.189 * side : b,
          perp ? l : l + 0.189 * side,
          0.766,
          0.022,
          0.02,
          0.459,
          0.125 * side,
          perp ? Math.PI / 2 : 0
        )
      }
      for (let i = 0; i < 5; i++) {
        const d = side * 0.68 + (i - 2) * 0.079
        box(tint, perp ? u + d : u, perp ? v : v + d, 0.56, perp ? 0.064 : 0.4, perp ? 0.4 : 0.064, 0.024)
      }
      for (const h of [0.84, 0.956])
        box(
          tint,
          perp ? u + 0.88 * side : u,
          perp ? v : v + 0.88 * side,
          h,
          perp ? 0.029 : 0.425,
          perp ? 0.425 : 0.029,
          0.075
        )
    }
  }
  if (id === colorado303) {
    for (const v of [1063, 1066.1, 1069.2, 1072.3, 1075.4]) set(-158.94, v, steel)
    for (let i = 0; i <= 10; i++) box(steel, -160.05, 1061.35 + 1.55 * i, 0.636, 0.045, 0.045, 1.04)
    for (const h of [0.34, 1.115]) box(steel, -160.05, 1069.1, h, 0.063, 15.55, 0.066, 0.021)
    pot(-158.78, 1077.24, 1.42, 0x637243)
    return
  }
  // Koppel corner planter, behind the public circulation line.
  g.cyl(0x254334, ...pt(-53.44, 1012.83, 0.386), 0.462, 0.56, 0, 0, 18)
  g.cyl(0x3e5947, ...pt(-53.44, 1012.83, 0.662), 0.509, 0.099, 0, 0, 18)
  g.oval(0x667845, ...pt(-53.44, 1012.83, 0.87), 0.49, 0.31, 0.49)
  // Wheel stops and striping in the lots flanking the Congress entrance.
  // The aisle, two sidewalk ramps and trailer forecourt remain open.
  for (const [u0, n, v, d] of [
    [-102.21, 16, 1070.1, 1],
    [-90.92, 6, 1096.32, -1],
    [-61.02, 2, 1096.32, -1],
  ]) {
    for (let i = 0; i <= n; i++) {
      const u = u0 + 2.67 * i
      for (let j = 0; j < 4; j++) {
        const t = Math.min(v, v + d * 4.66) + j * 1.165
        g.quad(
          pt(u, t, 0.092),
          pt(u, t + 1.165, 0.092),
          pt(u + 0.108, t + 1.165, 0.092),
          pt(u + 0.108, t, 0.092),
          0xd9d0bb
        )
      }
      if (!i) continue
      box(0xa7a095, u - 1.27, v + d * 0.48, 0.122, 1.684, 0.19, 0.154)
      for (const k of [-1, 1]) box(0xd1b467, u - 1.27 + k * 0.56, v + d * 0.48, 0.204, 0.16, 0.156, 0.011)
    }
  }
  // Third Street trailer. Keep the whole body level above the sloping lot.
  const orange = 0xb65825,
    trim = 0xb6b7b2,
    ink = 0x24252a
  const { u: U, v: V } = trailer
  const [x, z] = avenue(U, V)
  const y = grade(x, z) + 0.067
  function local(u: number, v: number, h: number): V {
    const [x, z] = avenue(U + u, V + v)
    return [x, y + h, z]
  }
  const bar = (c: number, u: number, v: number, h: number, w: number, d: number, t: number, rx = 0) => {
    g.box(c, ...local(u, v, h), w, t, d, -a, rx)
  }
  bar(orange, 0, 0, 1.692, 5.95, 2.37, 2.43)
  bar(white, 0, 0, 2.954, 5.99, 2.408, 0.122)
  bar(trim, 0, 0, 0.463, 6, 2.394, 0.173)
  for (const side of [-1, 1]) {
    bar(ink, 0, side * 1.194, 0.991, 5.92, 0.019, 0.253)
    bar(trim, side * 2.934, 0, 1.727, 0.077, 2.425, 2.405)
    bar(steel, side * 2.52, 0.82, 0.232, 0.094, 0.11, 0.59)
    bar(0x971e13, side * 2.71, 1.206, 0.61, 0.144, 0.022, 0.081)
    for (const axle of [-0.83, 0.13]) {
      for (const [offset, r, c] of [
        [1.202, 0.411, ink],
        [1.31, 0.249, white],
        [1.337, 0.168, steel],
        [1.347, 0.099, trim],
      ]) {
        g.oval(c, ...local(axle, side * offset, 0.408), r, r, offset === 1.202 ? 0.158 : 0.033, 0, -a)
      }
    }
  }
  bar(trim, -0.336, 1.254, 0.849, 2.041, 0.327, 0.072)
  bar(white, -0.54, 0, 3.145, 1.052, 0.778, 0.297)
  for (let i = 0; i < 13; i++) bar(steel, -0.95 + 0.068 * i, 0.398, 3.151, 0.036, 0.019, 0.153)
  bar(steel, -1.34, 1.208, 1.905, 2.868, 0.059, 1.41)
  for (let i = 0; i < 3; i++) {
    const u = -2.242 + 0.909 * i
    bar(trim, u, 1.255, 1.91, 0.896, 0.064, 1.337)
    bar(i ? 0x303d43 : 0xe1d7bf, u, 1.306, 1.91, 0.822, 0.053, 1.26)
  }
  bar(trim, -1.345, 1.561, 2.673, 3.07, 0.858, 0.059, -0.11)
  bar(white, -1.355, 1.367, 1.226, 3.006, 0.526, 0.063)
  function sign(name: 'coffee' | 'open', u: number, h: number, w: number, t: number, d: number) {
    glow.quad(
      local(u - w / 2, d, h - t / 2),
      local(u + w / 2, d, h - t / 2),
      local(u + w / 2, d, h + t / 2),
      local(u - w / 2, d, h + t / 2),
      0xffffff
    )
    artwork(glow, name)
  }
  sign('open', -2.242, 2.31, 0.72, 0.328, 1.348)
  sign('coffee', 0, 0.992, 5.77, 0.242, 1.208)
  // Painted sprig and cup motifs. These are original drawings.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const u = 1.45 + side * (0.76 + 0.48 * Math.cos(k * 0.48))
      const h = 1.294 + k * 0.184
      const tip = local(u + side * 0.192, 1.203, h + 0.13)
      const tail = local(u - side * 0.152, 1.203, h - 0.08)
      g.quad(
        tail,
        local(u + 0.049, 1.208, h - 0.042),
        tip,
        local(u - 0.067, 1.208, h + 0.092),
        k % 3 === 0 ? 0x533c39 : white
      )
    }
  }
  for (const k of [-1, 1]) bar(white, 1.45 + k * 0.166, 1.199, 1.881, 0.027, 0.024, 0.39)
  bar(white, 1.45, 1.199, 1.698, 0.34, 0.024, 0.031)
  bar(white, 1.45, 1.199, 2.076, 0.412, 0.024, 0.054)
  bar(white, 1.45, 1.199, 2.131, 0.373, 0.024, 0.03)
  // Generic menu panel and cup symbols. No tenant marks.
  for (let j = 0; j < 7; j++) {
    bar(steel, -2.32, 1.34, 2.066 - 0.095 * j, 0.39 + (j % 3) * 0.043, 0.012, 0.018)
    bar(steel, -1.96, 1.34, 2.066 - 0.095 * j, 0.083, 0.012, 0.018)
  }
  for (let i = 0; i < 3; i++) bar(white, -0.61 + 0.125 * i, 1.426, 1.347, 0.083, 0.082, 0.176)
  glow.box(0xffce84, ...local(-1.34, 1.583, 2.608), 2.66, 0.029, 0.047, -a)
  for (let i = 0; i < 12; i++)
    glow.oval(
      0xffac55,
      ...local(-2.638 + 0.478 * i, 1.228, 2.805 - 0.084 * Math.abs(Math.sin(i * 0.61))),
      0.031,
      0.043,
      0.031,
      0,
      0,
      0,
      true
    )
  // Low fencing, mat, two planters, pairs of blue folding chairs.
  for (let i = 0; i <= 48; i++) box(ink, -103.65 + i * 0.3, 1090.55, 0.71, 0.026, 0.032, 1.34)
  for (const h of [0.27, 1.338])
    for (let i = 0; i < 6; i++) box(ink, -102.45 + i * 2.4, 1090.55, h, 2.403, 0.046, 0.051, 0, 0.002)
  for (let i = 0; i < 4; i++) {
    const u = -97.42 + i * 1.04
    g.quad(
      pt(u, 1094, 0.085),
      pt(u, 1097.59, 0.085),
      pt(u + 1.04, 1097.59, 0.085),
      pt(u + 1.04, 1094, 0.085),
      0x526537
    )
  }
  for (const u of [-96.64, -94.28]) for (const v of [1094.9, 1096.48]) set(u, v, blue, true)
  pot(-96.83, 1097.44, 0.931, 0x674550)
  pot(-94.05, 1097.44, 0.925, 0x628254)
  g.cyl(ink, ...pt(-95.53, 1095.69, 1.301), 0.026, 2.476)
  box(ink, -95.53, 1095.69, 0.232, 0.435, 0.435, 0.31)
  const rim = (i: number, r: number, h: number) =>
    local(0.59 + r * Math.cos((Math.PI * i) / 4), 2.98 + r * Math.sin((Math.PI * i) / 4), h)
  for (let i = 0; i < 8; i++) {
    const shade = i % 2 === 0 ? 0x207c9f : 0x196d93
    g.quad(
      rim(i, 0.065, 2.603),
      rim(i, 1.642, 2.145),
      rim(i + 1, 1.642, 2.145),
      rim(i + 1, 0.065, 2.603),
      shade
    )
    g.quad(
      rim(i, 0.065, 2.59),
      rim(i + 1, 0.065, 2.59),
      rim(i + 1, 1.642, 2.13),
      rim(i, 1.642, 2.13),
      0x15425b
    )
  }
  g.cyl(blue, ...local(0.59, 2.98, 2.607), 0.078, 0.087)
}
