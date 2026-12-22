import { avenue } from './avenuePlan'
import { apostrophe, bullet } from './glyphs'
import type { Building } from './world'
import type { Batch, V } from './mesh'

const U = -186.85,
  V0 = 1007.93
function plinth(id: string, u: number, v: number, w: number, d: number, h: number): Building {
  const a = U + u,
    b = V0 + v
  return {
    id,
    h,
    p: [avenue(a - w, b - d), avenue(a - w, b + d), avenue(a + w, b + d), avenue(a + w, b - d)],
  }
}
export const fourthPlinths = [
  plinth('fourth-marker', 0, 0, 0.62, 0.24, 1.98),
  plinth('fourth-cabinet', 0.71, -0.81, 0.425, 0.285, 1.47),
]

// Southwest corner of Fourth and Colorado, dedicated August 2026.
// Original inscription. Fit it into an unused strip beside the road panels.
export function markerLettering(c: CanvasRenderingContext2D, left: number) {
  c.save()
  c.translate(left + 4, 4)
  c.fillStyle = '#2a2120'
  c.fillRect(0, 0, 246, 358)
  c.textAlign = 'center'
  c.fillStyle = '#e1be88'
  c.font = 'bold 19px Georgia,serif'
  c.fillText('Fourth & Colorado', 123, 31, 226)
  c.fillRect(42, 46, 162, 2)
  c.font = '16px Georgia,serif'
  const lines = [
    'For generations, Austin' + apostrophe + 's',
    'LGBTQIA+ community has',
    'gathered in the clubs and',
    'bars of the Warehouse',
    'District. Here, neighbors',
    'made space for music,',
    'friendship, organizing',
    'and celebration.',
    '',
    'In honor of those who',
    'made this corner home.',
  ]
  lines.forEach((s, i) => c.fillText(s, 123, 78 + 22 * i, 224))
  c.font = 'bold 14px Georgia,serif'
  c.fillText('AUSTIN   ' + bullet + '   2026', 123, 341)
  c.restore()
}

export function fourthMarker(
  g: Batch,
  faces: Batch,
  ground: (x: number, z: number) => number,
  atlasW: number,
  atlasH: number,
  left: number
) {
  const y = ground(...avenue(U, V0)) + 0.13
  const p = (u: number, h: number, v: number): V => {
    const [x, z] = avenue(U + u, V0 + v)
    return [x, y + h, z]
  }
  const box = (color: number, u: number, h: number, v: number, w: number, b: number, d: number) =>
    g.box(color, ...p(u, h, v), w, b, d, -0.306)
  box(0x423c39, 0, 0.032, 0, 1.24, 0.24, 0.48)
  box(0x302c2d, 0, 0.153, 0, 1.2, 0.027, 0.415)
  const colors = [
    0x762e75, 0x4645a1, 0x138648, 0xf3c631, 0xda531f, 0xb62319, 0x764027, 0x211e20, 0x65c2d1, 0xcb739e,
    0xe9e3d9,
  ]
  const pitch = 0.082
  for (let j = 0; j < 22; j++) {
    const h = 0.159 + (j + 0.5) * pitch
    const color = colors[j >> 1]
    box(color, 0, h, 0, 1.093, pitch, 0.234)
    for (let i = 0; i < (j % 2 ? 6 : 5); i++) {
      const a = Math.max(-0.55, -0.55 + 0.22 * i - 0.11 * (j % 2)),
        b = Math.min(0.55, -0.55 + 0.22 * (i + 1) - 0.11 * (j % 2))
      box(color, (a + b) / 2, h, 0, b - a - 0.005, pitch - 0.005, 0.245)
    }
  }
  const gold = 0xb79257
  box(0x241e1c, 0, 1.136, 0.151, 0.742, 1.05, 0.058)
  for (const s of [-1, 1]) box(gold, 0.361 * s, 1.134, 0.18, 0.022, 1.076, 0.018)
  box(gold, 0, 0.603, 0.18, 0.744, 0.022, 0.018)
  // The crest curves up into a round medallion.
  const arch = (u: number) => 1.654 + 0.166 * Math.exp(-55 * u * u)
  for (let i = 0; i < 24; i++) {
    const a = (i - 12) * 0.031,
      b = a + 0.031
    g.quad(p(a, 1.65, 0.181), p(b, 1.65, 0.181), p(b, arch(b), 0.181), p(a, arch(a), 0.181), 0x2c2322)
    g.quad(
      p(a, arch(a), 0.183),
      p(b, arch(b), 0.183),
      p(b, arch(b) + 0.018, 0.183),
      p(a, arch(a) + 0.018, 0.183),
      gold
    )
  }
  for (const r of [0.062, 0.052]) {
    for (let i = 0; i < 18; i++) {
      const disc = (k: number) =>
        p(r * Math.cos((Math.PI * k) / 9), 1.731 + r * Math.sin((Math.PI * k) / 9), 0.19 - r * 0.07)
      g.quad(
        disc(i),
        disc(i + 1),
        p(0, 1.731, 0.19 - r * 0.07),
        p(0, 1.731, 0.19 - r * 0.07),
        r > 0.06 ? gold : 0x3b2b23
      )
    }
  }
  faces.quad(
    p(-0.35, 0.616, 0.185),
    p(0.35, 0.616, 0.185),
    p(0.35, 1.653, 0.185),
    p(-0.35, 1.653, 0.185),
    0xffffff
  )
  const l = (left + 6) / atlasW,
    r = (left + 248) / atlasW,
    t = 1 - 6 / atlasH,
    b = 1 - 360 / atlasH
  faces.uv.splice(-8, 8, l, b, r, b, r, t, l, t)
  // Utility cabinet immediately behind the marker, on a separate plinth.
  const base = ground(...avenue(U + 0.71, V0 - 0.81)) - y + 0.125
  box(0x87837e, 0.71, base + 0.05, -0.81, 0.85, 0.21, 0.57)
  box(0x413449, 0.71, base + 0.784, -0.81, 0.75, 1.26, 0.46)
  for (let j = 0; j < 11; j++) {
    box(colors[j], 0.372 + j * 0.0676, base + 0.785, -0.81, 0.066, 1.244, 0.476)
    box(colors[j], 0.71, base + 0.21 + j * 0.114, -0.81, 0.761, 0.113, 0.456)
  }
  for (const h of [0.27, 1.17]) box(0x77746c, 0.396, base + h, -0.563, 0.043, 0.079, 0.025)
  box(0x362c46, 0.71, base + 1.44, -0.81, 0.792, 0.054, 0.49)
}
