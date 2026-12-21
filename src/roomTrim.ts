import type { Batch } from './mesh'
import { pane } from './roomFinish'

type Hall = {
  g: Batch
  l: Batch
  style: string
  w: number
  d: number
  h: number
  bay: number
  light: number
  accent: number
  trim: number
}
const iron = 0x313b42,
  brass = 0xd0a665,
  oak = 0x684333
const sides = [-1, 1]

// The player can reach every point more than 38 cm from a wall, so keep
// horizontal furnishings in that margin and hang larger features overhead.
export function roofBay({ g, l, style, w, h, bay, trim, light, accent }: Hall, z: number, i: number) {
  if (style === 'rotunda') return
  const deep = style === 'garage' || style === 'workshop'
  const warm = style === 'stacks' || style === 'residence'
  const high = style === 'tower' || style === 'gallery'
  const beam = deep ? 0.42 : warm ? 0.34 : 0.17
  g.box(
    deep ? 0x898c89 : warm ? oak : trim,
    0,
    h - beam / 2,
    z - bay / 2,
    w * 2,
    beam,
    deep ? 0.48 : 0.18
  )
  if (deep || style === 'detention') {
    for (const offset of [-0.25, 0, 0.25])
      g.cyl(offset ? trim : accent, w * 0.27 + offset, h - 0.52, z, 0.079, bay, Math.PI / 2, 0, 8)
    g.box(iron, w * 0.27, h - 0.62, z, 0.86, 0.045, 0.11)
  }
  for (const s of sides) {
    const x = w * s * 0.52
    if (warm) {
      // Timber cassettes and suspended lamps with metal skirts.
      g.box(oak, x, h - 0.16, z, 0.18, 0.32, bay)
      g.box(brass, x, h - 0.34, z, 0.056, 0.036, bay)
      g.cyl(iron, x, h - 0.63, z, 0.025, 0.68, 0, 0, 6)
      g.cyl(brass, x, h - 0.94, z, 0.3, 0.12, 0, 0, 12)
      l.cyl(light, x, h - 1.15, z, 0.225, 0.34, 0, 0, 12)
      g.cyl(oak, x, h - 1.34, z, 0.252, 0.055)
      g.box(0x946442, s * w * 0.85, h - 0.22, z, 0.22, 0.44, bay)
    } else if (style === 'gallery') {
      g.box(iron, x, h - 0.19, z, 0.092, 0.16, bay)
      for (const sign of sides) {
        const station = z + sign * bay * 0.23
        g.cyl(iron, x, h - 0.39, station, 0.118, 0.38, 0, s * 0.53)
        l.cyl(light, x + 0.097 * s, h - 0.56, station, 0.094, 0.018, 0, s * 0.53)
      }
    } else if (style === 'tower') {
      // Vary the bronze baffle drop around recessed linear skylights.
      for (let j = 0; j < 8; j++) {
        const depth = 0.24 + 0.49 * (0.5 + 0.5 * Math.cos(j * 0.73 + i * 0.96))
        g.box(
          j % 2 ? 0x947250 : accent,
          s * w * (0.14 + j * 0.101),
          h - depth * 0.5,
          z,
          0.095,
          depth,
          bay - 0.13
        )
      }
      l.box(light, x, h - 0.24, z, 0.53, 0.039, bay - 0.15)
      g.box(iron, s * w * 0.91, h - 0.37, z, 0.23, 0.74, bay)
      l.box(light, s * w * 0.891, h - 0.61, z, 0.13, 0.04, bay)
    } else {
      g.box(trim, x, h - 0.23, z, 0.64, 0.17, bay * 0.71)
      for (const tube of sides) l.box(light, x + tube * 0.122, h - 0.326, z, 0.16, 0.036, bay * 0.66)
      if (style === 'detention')
        for (let k = -4; k <= 4; k++) g.box(iron, x, h - 0.365, z + bay * k * 0.072, 0.58, 0.053, 0.056)
      if (style === 'workshop') {
        g.box(iron, s * w * 0.81, h - 0.72, z - bay / 2, w * 0.41, 0.126, 0.122, 0, 0, s * 0.327)
        g.box(0xa97b36, s * w * 0.67, h - 1.1, z, 0.193, 0.29, bay)
      }
    }
    if (!high) {
      g.box(trim, s * (w - 0.21), h - 0.32, z, 0.41, 0.22, bay)
      l.box(light, s * (w - 0.415), h - 0.225, z, 0.047, 0.081, bay - 0.04)
    }
  }
}

export function portal({ g, l, w, h, d, style, accent, trim, light }: Hall, side: number) {
  const z = (n: number) => side * (d - n),
    floor = side === 1 ? 0 : 1.8
  const stone = style === 'rotunda',
    cold = style === 'detention' || style === 'garage'
  for (const s of sides) {
    const span = (w - 2.24) / 3
    const lamp = s * (2.11 + 1.5 * span)
    // Recessed panels around the portal are deliberately different from the
    // side walls. Sconces here line up with the illumination in roomFinish.
    for (let j = 0; j < 3; j++) {
      const x = s * (2.11 + span * (0.5 + j))
      if (style === 'tower') {
        g.box(iron, x, floor + 2.35, z(0.065), span - 0.047, 4.7, 0.131)
        for (let k = -3; k <= 3; k++)
          g.box(k % 2 ? 0x806248 : brass, x + (span * k) / 7, floor + 2.35, z(0.139), 0.087, 4.7, 0.094)
        l.box(light, x, floor + 4.7, z(0.157), span - 0.04, 0.045, 0.042)
      } else if (cold || style === 'workshop') {
        g.box(iron, x, floor + 1.69, z(0.065), span - 0.05, 3.38, 0.14)
        g.box(cold ? 0x64727a : 0x85513e, x, floor + 1.62, z(0.133), span - 0.13, 3.16, 0.043)
        for (let k = 0; k < (cold ? 7 : 3); k++)
          g.box(iron, x, floor + 2.37 + k * 0.091, z(0.177), span * 0.66, 0.041, 0.061)
        if (style === 'workshop') {
          for (let k = 0; k < 5; k++) {
            const q = x + span * (k - 2) * 0.14
            g.box(0xbaa48d, q, floor + 1.15, z(0.174), 0.046, 0.76 + k * 0.105, 0.032)
            g.box(iron, q, floor + 1.56 + k * 0.05, z(0.176), 0.17, 0.097, 0.074)
          }
        } else g.box(accent, x, floor + 0.92, z(0.168), span - 0.15, 0.26, 0.026)
      } else if (style === 'gallery' || style === 'museum') {
        const width = span - 0.22
        g.box(trim, x, floor + 1.89, z(0.067), width, 2.65, 0.129)
        g.box(
          style === 'gallery' ? 0x567885 : 0x62372d,
          x,
          floor + 1.89,
          z(0.139),
          width - 0.14,
          2.5,
          0.022
        )
        for (let k = 0; k < 6; k++)
          g.box(
            [0xce8241, 0xe4b96c, 0x324552][k % 3],
            x,
            floor + 0.96 + k * 0.171,
            z(0.153 + 0.011 * k),
            width * (0.42 + 0.055 * k),
            0.371,
            0.012,
            0,
            0,
            s * (k - 3) * 0.11
          )
        g.box(brass, x, floor + 0.431, z(0.151), width * 0.45, 0.087, 0.031)
      } else {
        const timber = style === 'residence' || style === 'stacks'
        g.box(timber ? oak : trim, x, floor + 1.75, z(0.052), span - 0.045, 3.5, 0.109)
        g.box(timber ? 0x8f5f3b : 0xb18061, x, floor + 1.75, z(0.112), span - 0.19, 3.29, 0.047)
        for (const k of sides)
          g.box(accent, x + (k * (span - 0.36)) / 2, floor + 1.75, z(0.143), 0.027, 3.07, 0.036)
        if (timber)
          for (const k of [0.38, 1.13, 3.1])
            g.box(brass, x, floor + k, z(0.158), span - 0.21, 0.023, 0.025)
        if (stone) g.cyl(0xe8c396, x, floor + 2.13, z(0.145), 0.183, 4.24, 0, 0, 12)
      }
    }
    g.box(trim, lamp, floor + 2.16, z(0.219), 0.382, 0.94, 0.09)
    l.box(light, lamp, floor + 2.16, z(0.279), 0.224, 0.744, 0.054)
    for (const k of sides) g.box(brass, lamp, floor + 2.16 + k * 0.391, z(0.29), 0.294, 0.069, 0.071)
    if (stone) {
      g.cyl(0xe7b98b, s * 1.98, floor + 2.08, z(0.133), 0.202, 4.16)
      for (const k of [0.14, 4.04]) g.cyl(brass, s * 1.98, floor + k, z(0.115), 0.231, 0.25)
    }
  }
  if (stone) {
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * (i + 0.5)) / 24
      g.box(
        i % 2 ? 0xeac9a2 : 0xe2b98c,
        Math.cos(a) * 1.96,
        floor + 4.21 + 1.96 * Math.sin(a),
        z(0.144),
        0.39,
        0.257,
        0.26,
        0,
        0,
        a
      )
    }
  } else if (!cold && style !== 'tower') {
    g.box(trim, 0, floor + 3.73, z(0.158), w * 2, 0.19, 0.276)
    l.box(light, 0, floor + 3.61, z(0.21), w * 2, 0.037, 0.075)
  }
  if (style === 'garage') {
    // Recessed gate indicators and directional bands on the concrete lintel.
    for (const s of sides)
      for (let k = 0; k < 3; k++) {
        const x = s * (2.84 + k * 1.62)
        for (const sign of sides)
          l.box(
            0xf7ae4e,
            x,
            floor + 1.7 + sign * 0.28,
            z(0.218),
            0.78,
            0.134,
            0.046,
            0,
            0,
            sign * s * 0.79
          )
      }
  }
  if (h - floor > 5.4 && style === 'tower') {
    g.box(iron, 0, floor + 4.72, z(0.135), w * 2, 0.2, 0.23)
    for (let j = -4; j <= 4; j++)
      g.box(brass, j * 0.39, floor + 3.8, z(0.173), 0.064, 1.41 - 0.13 * Math.abs(j), 0.083)
  }
}

// Flush inlays occupy the existing floor. Overhead features stay clear
// of the upper landing and the player's path through the middle of the hall.
export function centerpiece(hall: Hall) {
  const { g, l, w, d, h, style, accent, trim, light } = hall
  const start = -d * 0.2,
    len = d - start
  function ribbon(x: number, width: number, tint: number, y = 0.004) {
    g.box(tint, x, y, (d + start) / 2, width, 0.003, len - 0.04)
  }
  if (style === 'residence' || style === 'stacks') {
    const edge = style === 'residence' ? 1.96 : 2.32
    ribbon(0, edge * 2, style === 'residence' ? 0x325551 : 0x6d2722)
    for (const s of sides) {
      ribbon(s * (edge - 0.13), 0.14, brass, 0.007)
      ribbon(s * (edge - 0.33), 0.04, 0xaf8d57, 0.008)
      for (let i = 0; i < len - 1; i++)
        g.box(0xd6ae75, s * (edge - 0.52), 0.011, start + 0.55 + i, 0.193, 0.004, 0.193, Math.PI / 4)
    }
  } else if (style === 'tower' || style === 'gallery' || style === 'museum') {
    for (const s of sides) {
      ribbon(s * w * 0.53, 0.26, trim)
      ribbon(s * (w * 0.53 - 0.19), 0.039, accent)
    }
  } else if (style === 'detention' || style === 'workshop') {
    for (const s of sides) {
      ribbon(s * 2.58, 0.083, style === 'detention' ? 0xf2df93 : 0xd3a149)
      for (let i = 0; i < len - 1; i++)
        g.box(accent, s * 2.84, 0.007, start + 0.49 + i, 0.31, 0.004, 0.087, s * 0.44)
    }
  }
  if (style === 'museum') {
    // A suspended vintage aircraft silhouette with timber spars and control cables.
    const y = h - 2.5,
      z = -d * 0.13
    g.oval(0xad4d2b, 0, y, z, 0.41, 0.44, 2.58)
    g.oval(iron, 0, y + 0.28, z - 0.44, 0.29, 0.245, 0.87)
    for (const n of [-0.24, 0.88]) {
      g.box(0xbc6631, 0, y + n, z - 0.28, 7.88, 0.133, 1.04)
      g.box(0xf3c474, 0, y + n, z + 0.18, 7.91, 0.147, 0.126)
      for (const s of sides) g.oval(0xa14e2c, s * 3.94, y + n, z - 0.28, 0.3, 0.072, 0.53)
    }
    for (const s of sides) {
      for (const a of [1.24, 3.36])
        for (const b of [-0.63, 0.04]) g.cyl(oak, s * a, y + 0.32, z + b, 0.031, 1.12, 0, 0, 6)
      g.cyl(iron, s * 2.8, (y + h + 0.88) / 2, z, 0.016, h - y - 0.88, 0, 0, 6)
    }
    g.box(0xba643e, 0, y, z + 2.16, 2.17, 0.084, 0.67)
    g.oval(0xc98951, 0, y + 0.24, z + 2.15, 0.064, 0.65, 0.45)
    g.box(iron, 0, y, z - 2.56, 0.121, 2.064, 0.08, 0, 0, 0.47)
    g.cyl(brass, 0, y, z - 2.62, 0.153, 0.17, Math.PI / 2)
  } else if (style === 'rotunda') {
    for (const s of sides)
      for (const t of sides) {
        const x = w * 0.67 * s,
          z = d * 0.41 * t
        g.cyl(brass, x, 5.22, z, 0.043, 1.38, 0, 0, 6)
        g.cyl(trim, x, 4.62, z, 0.392, 0.092)
        l.oval(light, x, 4.35, z, 0.317, 0.391, 0.317)
      }
  } else if (style === 'gallery') {
    for (let k = -4; k <= 4; k++) {
      const drop = 0.48 + 0.72 * Math.cos(k * 0.76) ** 2
      g.box(0xe0d2bc, k * 0.48, h - drop / 2, 0, 0.136, drop, 2 * d - 0.21)
      l.box(light, k * 0.48, h - drop, 0, 0.084, 0.038, 2 * d - 0.24)
    }
  }
}

export function glassBand(g: Batch, s: number, w: number, h: number, z: number, bay: number) {
  g.box(0x517c99, s * (w - 0.047), h - 1.15, z, 0.079, 1.31, bay - 0.2)
  pane(g)
  for (const k of [-1, 0, 1])
    g.box(iron, s * (w - 0.108), h - 1.15, z + k * bay * 0.23, 0.08, 1.33, 0.071)
}
