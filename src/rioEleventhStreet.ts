import { avenue as a } from './avenuePlan'
import { clippedHedges } from './churchGarden'
import { wall } from './frontage'
import { paymentPanel } from './grangerStreet'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { lettering } from './rioLetters'
import type { Point } from './world'

// Missing types in the City sign layer. Headings are eighths of a turn from north.
// The smaller panels on existing sign poles are drawn separately below.
const sites = [
  [-633.97, 228.05, 7, 'school'],
  [-703.95, 124.83, 1, 'limit'],
  [-720.46, 244.95, 5, 'limit'],
  [-641.95, 112.52, 0, 'permit'],
  [-696.36, 111.29, 3, 'flag'],
  [-703.84, 136.53, 6, 'load'],
  [-703.47, 164.1, 2, 'pay'],
  [-609.24, 176.05, 2, 'left'],
  [-642.55, 228.08, 3, 'flag'],
  [-635.61, 242.61, 0, 'load'],
  [-652.62, 242.49, 3, 'load'],
] as const
export const rioSignPosts = sites.map(([u, v]) => a(u, v))
export const rackCenters = [120.1, 124.5, 130.8, 135.4]
  .map((v) => [-700.04, v])
  .concat([
    [-609.3, 165.5],
    [-609.3, 166.8],
  ])
const meter = a(-702.4, 135.1)
export function rioStreetPosts() {
  const post = ([x, z]: Point, r: number) => ({ x, z, r })
  const posts = rioSignPosts.map((p) => post(p, 0.08))
  posts.push(post(meter, 0.206))
  for (const [u, v] of rackCenters) for (const t of [-0.32, 0, 0.32]) posts.push(post(a(u, v + t), 0.067))
  for (let i = -2; i <= 2; i++) posts.push(post(a(-609.8, 146 + i * 0.55), 0.48))
  return posts
}

const ink = 0x1e2422,
  white = 0xf1eee4
export function panel(g: Batch, p: Point, y: number, heading: number, kind: string) {
  const angle = (heading * Math.PI) / 4
  if (kind === 'flag') {
    for (const side of [angle, angle + Math.PI]) paymentPanel(g, p, y, side, 0, true)
    return
  }
  if (kind === 'pay' || kind === 'left') {
    paymentPanel(g, p, y, angle, kind === 'pay' ? 0 : -1)
    return
  }
  const f = wall(g, p, [p[0] - Math.cos(angle), p[1] - Math.sin(angle)], y)
  if (kind === 'school') {
    const shape = (size: number, c: number, d: number) => {
      const r = 0.385 * size,
        t = 0.082 * size
      f.plate(c, 0, (t - r) / 2, d, 2 * r, r + t)
      const k = g.pos.length / 3
      for (const [x, h] of [
        [-r, t],
        [r, t],
        [0, r],
      ])
        g.vertex(...f.at(x, h, d), c)
      g.idx.push(k, k + 1, k + 2)
    }
    shape(1, 0xd2e947, 0.057)
    shape(0.95, ink, 0.06)
    shape(0.89, 0xdcec50, 0.063)
    for (const [cx, s] of [
      [-0.117, 1],
      [0.115, 0.76],
    ]) {
      const segment = (x: number, h: number, X: number, H: number, w: number) => {
        const r = (w * s) / (2 * Math.hypot(X - x, H - h)),
          u = (H - h) * r,
          v = (x - X) * r
        const pt = (x: number, h: number, side: number) =>
          f.at(cx + x * s + side * u, -0.241 + (h + 0.241) * s + side * v, 0.067)
        g.quad(pt(x, h, 1), pt(X, H, 1), pt(X, H, -1), pt(x, h, -1), ink)
      }
      segment(-0.04, 0.172, -0.04, 0.222, 0.068)
      segment(-0.031, 0.154, 0.016, -0.029, 0.085)
      segment(-0.022, 0.116, -0.125, 0.01, 0.036)
      segment(-0.016, 0.107, 0.129, 0.019, 0.035)
      for (const sign of [-1, 1]) segment(0.012, -0.02, 0.12 * sign, -0.239, 0.047)
    }
    return
  }
  const limit = kind === 'limit',
    c = limit ? ink : 0x984130
  f.plate(white, 0, 0, 0.052, 0.502, 0.655)
  f.plate(c, 0, 0, 0.054, 0.475, 0.628)
  f.plate(white, 0, 0, 0.056, 0.451, 0.605)
  const label = (word: string, h: number, size: number) => lettering(f, word, 0, h, 0.06, size, c)
  if (limit) {
    label('SPEED', 0.209, 0.083)
    label('LIMIT', 0.088, 0.083)
    label('25', -0.121, 0.231)
  } else if (kind === 'permit') {
    label('AREA', 0.185, 0.087)
    label('6', 0, 0.17)
    label('PERMIT', -0.19, 0.072)
  } else {
    label('30', 0.156, 0.165)
    label('MIN', -0.027, 0.086)
    label('LOADING', -0.194, 0.063)
  }
}

function rack(g: Batch, ground: Ground, u: number, v: number) {
  const metal = 0x777f80,
    y = ground(...a(u, v)) + 0.112
  const f = wall(g, a(u, v), a(u, v + 1), y)
  for (const side of [-1, 1]) {
    const [x, z] = a(u, v + side * 0.315)
    g.cyl(metal, x, y + 0.275, z, 0.027, 0.733, 0, 0, 8)
    g.cyl(0x575d5b, x, ground(x, z) + 0.107, z, 0.076, 0.064, 0, 0, 8)
    // Round shoulders and a short straight section at the crown.
    for (let i = 0; i < 7; i++) {
      const theta = ((i + 0.5) * Math.PI) / 14
      f.box(
        metal,
        side * (0.127 + 0.188 * Math.cos(theta)),
        0.641 + 0.188 * Math.sin(theta),
        0,
        0.054,
        0.053,
        0.054,
        0,
        side * theta
      )
    }
  }
  f.box(metal, 0, 0.829, 0, 0.258, 0.054, 0.054)
}
export function rioStreet(g: Batch, ground: Ground) {
  for (const [i, p] of rioSignPosts.entries()) {
    const y = ground(...p) + 0.105,
      [, , heading, kind] = sites[i]
    g.cyl(0x999e97, p[0], y + 1.337, p[1], 0.032, 3.008, 0, 0, 7)
    panel(g, p, y + 2.545, heading, kind)
  }
  // Racks and pay machine on the west face of 1111 Rio Grande.
  for (const [u, v] of rackCenters) rack(g, ground, u, v)
  const f = wall(g, meter, a(-702.4, 136.1), ground(...meter) + 0.115)
  f.box(0x2e3736, 0, 0.812, 0, 0.328, 1.789, 0.307)
  f.box(0xe3a944, 0, 1.517, 0, 0.337, 0.189, 0.317)
  f.box(ink, 0, 1.692, 0, 0.362, 0.084, 0.342)
  f.plate(0xabb1ac, 0, 1.143, 0.159, 0.225, 0.402)
  f.plate(0x314548, 0, 1.227, 0.163, 0.182, 0.155)
  f.plate(ink, 0, 1.036, 0.163, 0.112, 0.019)
  const pot = wall(g, a(-609.8, 144.54), a(-609.8, 147.46), ground(...a(-609.8, 146)))
  pot.box(0x77716a, pot.m, 0.16, 0, pot.length, 0.69, 1.02)
  pot.box(0xa69e8e, pot.m, 0.503, 0, pot.length + 0.04, 0.079, 1.05)
  pot.box(0x493d30, pot.m, 0.546, 0, pot.length - 0.158, 0.022, 0.867)
  clippedHedges(
    g,
    ground,
    [
      [-609.8, 144.75, -609.8, 147.25, 0.404, 1.02],
      [-669.63, 209, -665.68, 209, 0.48, 0.619],
      [-661.38, 209, -657.58, 209, 0.449, 0.648],
      [-658.1, 210.35, -658.1, 214.78, 0.458, 0.474],
    ],
    604
  )
}

// Secondary faces share their City post, including its visibility and collision.
export function rioPanel(g: Batch, x: number, z: number, y: number) {
  if (x === -718.6 && z === -107.1) panel(g, [x, z], y + 2.458, 5, 'school')
  if (x === -707.6 && z === -96.1) panel(g, [x, z], y + 2.032, 1, 'load')
  if (x === -664.1 && z === -92.5) panel(g, [x, z], y + 2.032, 3, 'permit')
}

export const stalls = [
  [-698.6, 139.76, 165, 1],
  [-682.72, 139.76, 165, -1],
  [-675.91, 114.41, 153.6, 1],
  [-661.19, 114.41, 164, -1],
  [-614.27, 120.2, 141, -1],
  [-630.37, 123.2, 136.99, 1],
  [-628.03, 173.52, 194, -1],
  [-652.38, 173.52, 180, 1],
]
export function rioStripes(g: Batch, ground: Ground) {
  for (const [u, v, end, dir] of stalls) {
    for (let z = v; z <= end; z += 2.67) {
      const point = (s: number, w: number): V => {
        const [x, b] = a(u + dir * s, z + w * dir)
        return [x, ground(x, b) + 0.079, b]
      }
      for (let i = 0; i < 5; i++) {
        const l = i * 0.94,
          r = l + 0.94
        g.quad(point(l, 0), point(l, 0.084), point(r, 0.084), point(r, 0), 0xcfcabc)
      }
    }
  }
}
