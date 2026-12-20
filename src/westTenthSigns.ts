import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { paymentPanel } from './grangerStreet'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { peaseSignArt } from './peaseSigns'
import { panel } from './rioEleventhStreet'
import { lettering } from './rioLetters'

// One support per City location, keyed to a representative sign asset.
// Retain existing street blades and leave the roundabout bed clear.
const entries = [
  [757728, -718.37, 278.95, 5, 'flag'],
  [844774, -717.91, 325.48, 0, 'yield'],
  [757742, -703.86, 251.24, 1, 'right'],
  [757745, -704.14, 267.86, 5, 'flag'],
  [757747, -703.86, 301.81, 1, 'stopAhead'],
  [757748, -704.62, 320.33, 1, 'left'],
  [757750, -703.87, 333.02, 3, 'cross'],
  [757803, -827.19, 268.51, 5, 'flag'],
  [757805, -827.47, 272.82, 5, 'stopAhead'],
  [757824, -814.73, 316.16, 1, 'right'],
  [757828, -814.58, 326.31, 5, 'left'],
  [757835, -827.1, 329.15, 5, 'stop'],
  [757924, -811.4, 335.27, 3, 'stop'],
  [757930, -781.77, 335.99, 3, 'flag'],
  [757932, -780.05, 336.02, 7, 'stopAhead'],
  [757933, -734.95, 336.54, 3, 'left'],
  [757937, -727.63, 336.3, 7, 'cross'],
  [757944, -783.71, 350.33, 3, 'limit'],
  [757955, -725.04, 349.89, 3, 'yield'],
  [844719, -746.69, 350.37, 0, 'right'],
  [844771, -731.15, 349.82, 6, 'cross'],
  [844773, -718.16, 328.54, 0, 'cross'],
] as const

const { disk, stroke, warning } = peaseSignArt
const ink = 0x1c2221,
  white = 0xf5f2e8,
  red = 0xb1322c,
  yellow = 0xf0cb43
export function westTenthSignPosts() {
  return entries.map(([, u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.08 }
  })
}

function crossing(f: Face, dir: number) {
  f.box(0x858c8c, 0, 0, 0.036, 0.733, 0.733, 0.029, 0, Math.PI / 4)
  for (const [r, c, d] of [
    [0.512, yellow, 0.054],
    [0.495, ink, 0.058],
    [0.47, yellow, 0.064],
  ])
    f.g.quad(f.at(-r, 0, d), f.at(0, -r, d), f.at(r, 0, d), f.at(0, r, d), c)
  disk(f, 0.033, 0.208, 0.052, ink, 0.071)
  for (const [x, y, a, b, w] of [
    [0.02, 0.139, -0.021, -0.046, 0.092],
    [-0.007, -0.012, 0.114, -0.215, 0.052],
    [-0.023, -0.035, -0.127, -0.166, 0.055],
    [-0.031, 0.071, -0.151, 0.009, 0.046],
    [-0.151, 0.025, -0.151, -0.058, 0.039],
    [0.013, 0.071, 0.156, -0.019, 0.041],
  ]) {
    stroke(f, x, y, a, b, w)
  }
  f.box(ink, 0, -0.69, 0.045, 0.6, 0.308, 0.029)
  f.plate(yellow, 0, -0.69, 0.062, 0.575, 0.283)
  stroke(f, -dir * 0.135, -0.596, dir * 0.132, -0.775, 0.052)
  stroke(f, dir * 0.156, -0.667, dir * 0.153, -0.789, 0.049)
  stroke(f, dir * 0.16, -0.788, dir * 0.028, -0.781, 0.049)
}

export function yieldFace(f: Face) {
  for (const [r, c, d] of [
    [0.464, 0x777d7c, 0.053],
    [0.451, red, 0.058],
    [0.329, white, 0.063],
  ]) {
    const i = f.g.pos.length / 3
    for (const [x, y] of [
      [-r, 0.74 * r],
      [0, -0.992 * r],
      [r, 0.74 * r],
    ])
      f.g.vertex(...f.at(x, y, d), c)
    f.g.idx.push(i, i + 1, i + 2)
  }
  lettering(f, 'YIELD', 0, 0.073, 0.069, 0.073, red)
}
type TenthSign = readonly [number, number, number, number, (typeof entries)[number][4] | 'school']

export function westTenthSigns(g: Batch, h: Ground) {
  drawTenthSigns(g, h, entries)
}

export function drawTenthSigns(g: Batch, h: Ground, sites: readonly TenthSign[], embed = 0) {
  for (const [id, u, v, bearing, kind] of sites) {
    const p = avenue(u, v),
      [x, z] = p,
      angle = (bearing * Math.PI) / 4
    const base = h(x, z) + 0.082,
      y = base + (kind === 'cross' ? 2.87 : 2.53)
    g.cyl(0x919996, x, (base + y - embed) / 2 + 0.063, z, 0.032, y - base + 0.476 + embed, 0, 0, 7)
    g.cyl(0x646965, x, base + 0.036, z, 0.062, 0.154, 0, 0, 7)
    const f = wall(g, p, [x - Math.cos(angle), z - Math.sin(angle)], y)
    if (kind === 'cross') {
      const right = [757750, 757754, 757937, 757956, 13294, 13305, 13320, 13331, 840956].includes(id)
      crossing(f, right ? 1 : -1)
      if ((id >= 13294 && id <= 13331) || id === 840948 || id === 840956)
        crossing(wall(g, p, [x + Math.cos(angle), z + Math.sin(angle)], y), right ? -1 : 1)
    } else if (kind === 'school') {
      panel(g, p, y, bearing, kind)
      f.box(0xcedf53, 0, -0.515, 0.038, 0.61, 0.211, 0.026)
      lettering(f, 'AHEAD', 0, -0.515, 0.06, 0.094, ink)
    } else if (kind === 'stopAhead') warning(f, false)
    else if (kind === 'yield') yieldFace(f)
    else if (kind === 'stop') {
      for (const [r, c, d] of [
        [0.414, 0x858d88, 0.041],
        [0.4, white, 0.048],
        [0.38, red, 0.054],
      ])
        disk(f, 0, 0, r, c, d, 8)
      lettering(f, 'STOP', 0, 0, 0.063, 0.151, white)
      f.box(white, 0, -0.508, 0.046, 0.539, 0.177, 0.027)
      f.plate(red, 0, -0.508, 0.063, 0.518, 0.156)
      lettering(f, 'ALL WAY', 0, -0.508, 0.071, 0.067, white)
    } else if (kind === 'limit') {
      f.box(white, 0, 0, 0.042, 0.512, 0.666, 0.029)
      f.plate(ink, 0, 0, 0.06, 0.49, 0.641)
      f.plate(white, 0, 0, 0.064, 0.464, 0.615)
      lettering(f, 'SPEED', 0, 0.209, 0.069, 0.083, ink)
      lettering(f, 'LIMIT', 0, 0.088, 0.069, 0.083, ink)
      lettering(f, '30', 0, -0.121, 0.069, 0.231, ink)
    } else if (kind === 'right') paymentPanel(g, p, y, angle, 1)
    else panel(g, p, y, bearing, kind)
  }
}
