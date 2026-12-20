import { courtBank } from './antonioWestPlan'
import { avenue as a } from './avenuePlan'
import { clippedHedges } from './churchGarden'
import { wall } from './frontage'
import { paymentPanel } from './grangerStreet'
import type { Ground } from './lavacaDetails'
import { type Batch, random } from './mesh'
import type { Point } from './world'

// Stepped retaining edge along the downhill side of the courtyard.
// Recess the lower stonework under the cap and return it into the bank.
export function bankWall(g: Batch, near: boolean) {
  const roll = random(596897)
  for (const { p, h } of courtBank) {
    const f = wall(g, p[0], p[1], h)
    f.box(0x887e70, f.m, -2.38, -1.09, f.length, 4.6, 2.06)
    f.box(0xc8bba5, f.m, -0.064, -1.08, f.length, 0.128, 2.21)
    if (!near) continue
    for (let row = 0; row < 10; row++) {
      let l = 0
      while (l < f.length) {
        const next = l + 0.65 + roll() * 0.6
        const r = next > f.length - 0.23 ? f.length : next
        const color = [0xb6ac98, 0xa99e8d, 0xb2a792, 0xbab19e][Math.floor(roll() * 4)]
        f.box(
          color,
          (l + r) / 2,
          -0.345 - row * 0.43,
          -0.024,
          r - l - 0.014,
          0.415,
          0.108 + roll() * 0.02
        )
        l = r
      }
    }
  }
}

// The paired city flag records face opposite ways from one pole.
const flags = [
  [-498.7, 205.5, 5],
  [-498.2, 146.9, 5],
  [-525.8, 113.4, 3],
  [-571.9, 113, 2],
  [-592.7, 184.2, 0],
  [-609, 187.1, 0],
]
const crossings = [
  [-578.6, 112.7],
  [-502.9, 113.4],
]
const parking = [
  [-548.8, 229.1, 0],
  [-509.7, 229.4, -1],
  [-498.65, 125.3, -1],
]
export const nuecesPosts = [...flags, ...crossings, ...parking].map(([u, v]) => a(u, v))

// 1101 Nueces. Retain a full-width gap between the two returns
// at the public walk to the limestone porch (survey feature 712899).
const returns = [
  [208.29, 215.22],
  [217.29, 221.18],
]
export const gardenWall = returns.flatMap(([v, end]) => {
  const n = Math.ceil((end - v) / 0.39)
  return Array.from({ length: n }, (_, j) => a(-590.81, v + ((end - v) * (j + 0.5)) / n))
})

export function stoneGarden(g: Batch, ground: Ground) {
  const roll = random(462804)
  const shades = [0xc7bda9, 0xb5aba0, 0xc0b7ae, 0xaea8a3, 0xb7b0a3]
  for (const [v, end] of returns) {
    const f = wall(g, a(-590.81, v), a(-590.81, end), 23.46)
    // Four staggered courses. Sink the mortar into the sloping lawn.
    f.box(0x827e75, f.m, -0.36, 0, f.length, 0.69, 0.176)
    for (let k = 0; k < 4; k++) {
      let l = 0
      while (l < f.length) {
        const next = l + 0.16 + roll() * 0.38,
          r = next > f.length - 0.05 ? f.length : next
        f.box(
          shades[Math.floor(roll() * shades.length)],
          (l + r) / 2,
          -0.125 - k * 0.157,
          0,
          r - l - 0.006,
          0.149,
          0.206 + roll() * 0.018
        )
        l = r
      }
    }
    const n = Math.ceil(f.length / 0.56)
    for (let j = 0; j < n; j++)
      f.box(0xd2c7b6, ((j + 0.5) * f.length) / n, -0.019, 0, f.length / n - 0.008, 0.046, 0.255)
  }
  clippedHedges(
    g,
    (x, z) => Math.max(23.32, ground(x, z)),
    [
      [-589.87, 212.55, -589.87, 213.74, 0.47, 1.07],
      [-590.27, 217.9, -590.27, 219.23, 0.36, 1.04],
      [-590.3, 220.34, -590.3, 221.34, 0.39, 1.07],
    ],
    1101
  )
  // Two buried beds behind the retaining wall.
  const bed = wall(g, a(-590.81, 208.29), a(-590.81, 221.21), 23.4)
  bed.box(0x665b48, 3.03, -0.3, -1.29, 6.06, 0.56, 2.46)
  bed.box(0x655745, 10.97, -0.3, -0.48, 3.92, 0.56, 0.92)
}

function pedestrian(g: Batch, p: Point, y: number, angle: number) {
  const f = wall(g, p, [p[0] - Math.cos(angle), p[1] - Math.sin(angle)], y)
  const ink = 0x292e2a
  const diamond = (d: number, r: number, c: number) =>
    g.quad(f.at(0, -r, d), f.at(r, 0, d), f.at(0, r, d), f.at(-r, 0, d), c)
  diamond(0.04, 0.514, 0xe5c433)
  diamond(0.043, 0.486, ink)
  diamond(0.046, 0.457, 0xf0cf39)
  const limb = (x: number, h: number, X: number, H: number, w: number) => {
    const r = w / (2 * Math.hypot(X - x, H - h)),
      u = (H - h) * r,
      v = (x - X) * r
    g.quad(
      f.at(x + u, h + v, 0.05),
      f.at(X + u, H + v, 0.05),
      f.at(X - u, H - v, 0.05),
      f.at(x - u, h - v, 0.05),
      ink
    )
  }
  limb(0.046, -0.044, -0.027, 0.144, 0.086)
  limb(-0.025, 0.113, -0.141, 0.008, 0.038)
  limb(-0.014, 0.114, 0.109, 0.056, 0.039)
  limb(0.109, 0.056, 0.129, -0.024, 0.035)
  limb(0.04, -0.023, -0.096, -0.224, 0.052)
  limb(0.039, -0.03, 0.162, -0.164, 0.052)
  const k = g.pos.length / 3
  for (let i = 0; i < 10; i++) {
    const t = (i * Math.PI) / 5
    g.vertex(...f.at(-0.052 + 0.057 * Math.cos(t), 0.213 + 0.057 * Math.sin(t), 0.05), ink)
    if (i > 1) g.idx.push(k, k + i - 1, k + i)
  }
}

export function nuecesSigns(g: Batch, ground: Ground) {
  for (const [i, p] of nuecesPosts.entries()) {
    const y = ground(...p) + 0.12
    g.cyl(0x91948f, p[0], y + 1.37, p[1], 0.032, 3.05, 0, 0, 8)
    const j = i - flags.length
    if (j < 0) {
      const heading = (flags[i][2] * Math.PI) / 4
      for (const angle of [heading, heading + Math.PI]) paymentPanel(g, p, y + 2.58, angle, 0, true)
    } else if (j < crossings.length) {
      pedestrian(g, p, y + 2.58, (3 * Math.PI) / 4)
      if (j === 1) pedestrian(g, p, y + 2.58, (7 * Math.PI) / 4)
    } else {
      const k = j - crossings.length
      paymentPanel(g, p, y + 2.51, k === 2 ? Math.PI / 2 : Math.PI / 4, parking[k][2])
    }
  }
}

// The lot edges and aisles follow the surveyed pavement. The 2.67 m
// stalls are estimates. Leave a clear lane between both banks of spaces.
export function lotLines(g: Batch, ground: Ground) {
  for (const [u, v, end, dir] of [
    [-552.81, 177.8, 220.7, 1],
    [-534.96, 182.28, 220, -1],
    [-546.38, 147.16, 166, 1],
    [-526.96, 119, 165, -1],
  ]) {
    for (let z = v; z <= end; z += 2.67) {
      if (u === -526.96 && z > 152.8 && z < 157.5) continue
      const point = (t: number, d: number): [number, number, number] => {
        const [x, b] = a(u + t * dir, z + d)
        return [x, ground(x, b) + 0.079, b]
      }
      for (let i = 0; i < 5; i++) {
        const l = i * 0.94,
          r = l + 0.94,
          w = 0.084 * dir
        g.quad(point(l, 0), point(l, w), point(r, w), point(r, 0), 0xd1cebb)
      }
    }
  }
}
