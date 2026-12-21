import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { paymentPanel } from './grangerStreet'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { panel } from './rioEleventhStreet'
import { lettering } from './rioLetters'

// City asset, local grid, bearing clockwise from north, face family.
// Co-located payment flags share one post. Roadside already supplies
// the street blades, stop and no-parking posts at these four corners.
const sites = [
  [755828, -739.52, 88.14, 0, 'left'],
  [755830, -760.39, 87.86, 7, 'bike'],
  [755831, -785.68, 87.62, 3, 'flag'],
  [755851, -802.96, 100.12, 2, 'keep'],
  [755892, -826.19, 136.67, 6, 'left'],
  [755894, -827.04, 140.79, 5, 'stopAhead'],
  [757677, -717.45, 122.26, 5, 'flash'],
  [757691, -723.59, 161.53, 7, 'pull'],
  [757692, -724.06, 174.28, 5, 'flag'],
  [757694, -723.61, 179.14, 5, 'pull'],
  [757695, -723.47, 195.26, 5, 'pull'],
  [757778, -827.14, 197.4, 5, 'flag'],
  [757786, -813.3, 140.72, 6, 'right'],
  [757790, -813.56, 190.27, 5, 'flag'],
  [758026, -763.61, 241.25, 3, 'school'],
  [758028, -773.1, 241.55, 3, 'flag'],
  [758038, -734.72, 227.92, 7, 'school'],
  [758040, -761.11, 227.49, 0, 'pay'],
  [758044, -806.38, 227.1, 7, 'right'],
  [761575, -784.63, 110.21, 3, 'flag'],
  [761577, -759.02, 110.44, 3, 'bike'],
] as const

export function peaseSignPosts() {
  return sites.map(([, u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.08 }
  })
}

const dark = 0x202724,
  white = 0xedeade,
  yellow = 0xe7c247
function stroke(f: Face, x: number, y: number, a: number, b: number, w: number, c = dark, d = 0.076) {
  const k = w / (2 * Math.hypot(a - x, b - y)),
    u = (b - y) * k,
    v = (x - a) * k
  f.g.quad(f.at(x + u, y + v, d), f.at(a + u, b + v, d), f.at(a - u, b - v, d), f.at(x - u, y - v, d), c)
}
function disk(f: Face, x: number, y: number, r: number, c: number, d: number, n = 16) {
  const k = f.g.pos.length / 3
  f.g.vertex(...f.at(x, y, d), c)
  for (let j = 0; j < n; j++) {
    const t = (2 * Math.PI * (j + 0.5)) / n
    f.g.vertex(...f.at(x + r * Math.cos(t), y + r * Math.sin(t), d), c)
    f.g.idx.push(k, k + 1 + j, k + 1 + ((j + 1) % n))
  }
}

function warning(f: Face, bike: boolean) {
  // Rotated enamel diamond with a rolled edge and reflective inset.
  f.box(0x888d88, 0, 0, 0.038, 0.758, 0.758, 0.027, 0, Math.PI / 4)
  for (const [r, c, d] of [
    [0.529, yellow, 0.055],
    [0.514, dark, 0.059],
    [0.485, yellow, 0.064],
  ])
    f.g.quad(f.at(-r, 0, d), f.at(0, -r, d), f.at(r, 0, d), f.at(0, r, d), c)
  if (!bike) {
    disk(f, 0, -0.102, 0.178, 0xad362a, 0.069, 8)
    stroke(f, 0, 0.112, 0, 0.289, 0.041)
    stroke(f, -0.092, 0.211, 0.012, 0.31, 0.032)
    stroke(f, 0.092, 0.211, -0.012, 0.31, 0.032)
    return
  }
  for (const x of [-0.163, 0.163]) {
    disk(f, x, -0.1, 0.112, dark, 0.068)
    disk(f, x, -0.1, 0.086, yellow, 0.071)
  }
  for (const [x, y, a, b] of [
    [-0.163, -0.1, -0.059, 0.016],
    [-0.059, 0.016, 0, -0.1],
    [0, -0.1, -0.163, -0.1],
    [0, -0.1, 0.104, 0.054],
    [0.104, 0.054, -0.049, 0.026],
    [0.163, -0.1, 0.074, 0.133],
    [0.061, 0.136, 0.142, 0.136],
    [-0.051, 0.017, -0.081, 0.08],
    [-0.117, 0.08, -0.021, 0.08],
  ])
    stroke(f, x, y, a, b, 0.024)
}

export function peaseSigns(g: Batch, ground: Ground) {
  for (const [, u, v, bearing, kind] of sites) {
    const p = avenue(u, v),
      [x, z] = p
    const angle = (bearing * Math.PI) / 4
    const base = ground(x, z) + (kind === 'keep' ? 0.226 : 0.079)
    const rise = kind === 'flash' ? 3.88 : kind === 'school' ? 3.15 : 2.9
    const y = base + rise - 0.362
    const f = wall(g, p, [x - Math.cos(angle), z - Math.sin(angle)], y)
    g.cyl(0x8d9593, x, base + rise / 2 - 0.067, z, 0.032, rise + 0.182, 0, 0, 7)
    g.cyl(0x646965, x, base + 0.036, z, 0.061, 0.158, 0, 0, 7)
    if (kind === 'bike' || kind === 'stopAhead') {
      warning(f, kind === 'bike')
      continue
    }
    if (kind === 'flash') {
      f.box(0x878d8d, 0, -0.25, 0.04, 0.618, 1.12, 0.03)
      f.plate(white, 0, -0.255, 0.061, 0.595, 1.09)
      f.plate(0xd4e246, 0, 0.195, 0.065, 0.595, 0.18)
      for (const [word, h, s] of [
        ['SCHOOL', 0.193, 0.085],
        ['SPEED', 0.011, 0.079],
        ['LIMIT', -0.098, 0.079],
        ['20', -0.318, 0.253],
        ['WHEN', -0.56, 0.076],
        ['FLASHING', -0.677, 0.063],
      ] as const)
        lettering(f, word, 0, h, 0.073, s, dark)
      // Inactive school beacon. A flashing-red junction is a separate
      // powered object and does not control this school schedule.
      f.box(dark, 0, 0.487, 0, 0.278, 0.357, 0.167)
      disk(f, 0, 0.481, 0.108, 0x785524, 0.09)
      f.box(dark, 0, 0.609, 0.139, 0.262, 0.023, 0.185)
      continue
    }
    if (kind === 'pull') {
      f.box(0x878883, 0, 0, 0.037, 0.503, 0.61, 0.023)
      f.plate(white, 0, 0, 0.058, 0.487, 0.594)
      for (const [j, w] of ['PULL', 'FORWARD', 'LEAVE', 'NO GAPS'].entries())
        lettering(f, w, 0, 0.19 - 0.129 * j, 0.063, 0.064, dark)
      continue
    }
    if (kind === 'keep') {
      f.box(0x83898b, 0, 0, 0.034, 0.612, 0.784, 0.031)
      f.plate(white, 0, 0, 0.058, 0.588, 0.76)
      f.plate(dark, -0.136, -0.101, 0.061, 0.119, 0.434)
      disk(f, -0.136, 0.118, 0.059, dark, 0.067)
      for (const [a, b, c, d] of [
        [-0.109, 0.302, 0.143, 0.037],
        [0.143, 0.059, 0.143, -0.253],
        [0.021, -0.138, 0.164, -0.275],
        [0.264, -0.138, 0.125, -0.275],
      ])
        stroke(f, a, b, c, d, 0.047)
      continue
    }
    if (kind === 'right') paymentPanel(g, p, y, angle, 1)
    else panel(g, p, y, bearing, kind)
    if (kind === 'school') {
      f.box(0xcedf53, 0, -0.515, 0.038, 0.61, 0.211, 0.026)
      lettering(f, 'AHEAD', 0, -0.515, 0.06, 0.094, dark)
    }
  }
}

// Shared by the facing approaches on West Avenue and West Tenth.
export const peaseSignArt = { disk, stroke, warning }
