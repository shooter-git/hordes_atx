import * as T from 'three'
import { Coated } from './coatings'
import { Batch } from './mesh'

type Coat = { enamel: number; trim: number; inset: number; shade: number; arc: number; rise: number }
const paint: Record<string, Coat> = {
  Crossbow: {
    enamel: 0x3f5e61,
    trim: 0xba753d,
    inset: 0x1c292e,
    shade: 0x304242,
    arc: 0.52,
    rise: 0.002,
  },
  'Nail gun': {
    enamel: 0xe69a37,
    trim: 0xf2dfba,
    inset: 0x2a2a26,
    shade: 0x785122,
    arc: 0.41,
    rise: 0.009,
  },
}
// The rounded rectangular paint profiles share normals around each band.
// Break the normals at inlays so the bright edges stay narrow.
function casting(g: Batch, c: Coat, sections: number[][]) {
  const edges = 32
  const exponent = 0.21 + c.arc * 0.42
  const rounded = (v: number) => Math.sign(v) * Math.abs(v) ** exponent
  const ring = (i: number, tint: number) => {
    const [z, width, height, y] = sections[i]
    for (let j = 0; j < edges; j++) {
      const angle = (2 * Math.PI * (j + 0.5)) / edges
      const u = rounded(Math.cos(angle)),
        v = rounded(Math.sin(angle))
      g.vertex(u * width * (1 + 0.044 * v), y + v * height, z, tint, 0, 0, 0.81 + 0.19 * v)
    }
  }
  for (let i = 1; i < sections.length; i++) {
    const first = g.pos.length / 3,
      tint = sections[i][4]
    ring(i - 1, tint)
    ring(i, tint)
    if (g instanceof Coated) g.band(first, edges)
    for (let j = 0; j < edges; j++) {
      const a = first + j,
        b = first + ((j + 1) % edges)
      g.idx.push(a, b, a + edges, b, b + edges, a + edges)
    }
  }
  const end = g.pos.length / 3
  ring(sections.length - 1, c.inset)
  for (let i = 1; i < edges - 1; i++) g.idx.push(end, end + i, end + i + 1)
}
export function livery(name: string, solid: Batch, moving: Batch, lit: Batch, short: boolean) {
  const c = paint[name]
  if (!c) return
  const inset = c.inset,
    w = short ? 0.027 : 0.037
  const base = short ? moving : solid
  const end = short ? 0.054 : 0.13
  if (!short) {
    const width = 0.038
    casting(solid, c, [
      [-0.067, 0.034, 0.033, 0.022, inset],
      [-0.048, width, 0.042, 0.021, c.shade],
      [-0.041, width, 0.043, 0.021, c.trim],
      [0.022, width, 0.044 + c.rise, 0.021, c.enamel],
      [0.03, width + 0.0008, 0.043 + c.rise, 0.021, c.shade],
      [0.034, width + 0.0008, 0.043 + c.rise, 0.021, c.trim],
      [0.039, width, 0.044 + c.rise, 0.021, c.inset],
      [0.091, width, 0.037 + c.rise, 0.018, c.enamel],
      [0.104, width, 0.035 + c.rise, 0.016, c.shade],
      [0.11, width - 0.001, 0.034 + c.rise, 0.014, c.inset],
      [0.123, width - 0.003, 0.032, 0.012, c.shade],
      [end, width - 0.006, 0.029, 0.01, c.inset],
    ])
    // Inlaid cheeks break the long, uniform painted silhouette.
    const veneer = c.shade
    for (const side of [-1, 1]) {
      const face = side * (width + 0.001)
      solid.box(inset, face, 0.018, 0.067, 0.003, 0.035, 0.059, 0, 0.067)
      for (let i = 0; i < 5; i++)
        solid.box(
          veneer,
          face + side * 0.002,
          0.005 + i * 0.006,
          0.066,
          0.002,
          0.004,
          0.047 - i * 0.002,
          0,
          0.05
        )
      for (const z of [0.045, 0.088])
        solid.cyl(0x959688, face + side * 0.003, 0.018, z, 0.0031, 0.002, 0, Math.PI / 2, 8)
    }
  } else {
    casting(moving, c, [
      [-0.171, 0.023, 0.022, 0.029, c.shade],
      [-0.16, 0.028, 0.03, 0.028, c.enamel],
      [-0.12, 0.028, 0.031, 0.028, c.enamel],
      [-0.116, 0.028, 0.031, 0.028, c.trim],
      [-0.113, 0.028, 0.031, 0.028, inset],
      [0.014, 0.028, 0.03, 0.028, c.enamel],
      [0.029, 0.03, 0.031, 0.028, c.shade],
      [0.046, 0.028, 0.029, 0.028, inset],
      [end, 0.024, 0.023, 0.028, c.shade],
    ])
  }
  // Each salvage finish has a different decorative motif. Keep them
  // integrated into the same draw as the enamel they sit on.
  const center = short ? 0.027 : 0.01
  const back = short ? 0.018 : 0.025
  const disk = (
    color: number,
    x: number,
    y: number,
    z: number,
    r: number,
    depth: number,
    segments = 24
  ) => base.cyl(color, x, center + y, end + z, r, depth, Math.PI / 2, 0, segments)
  {
    const facets = name === 'Crossbow' ? 6 : name === 'Nail gun' ? 8 : 24
    disk(inset, 0, 0, 0.001, back, 0.003, facets)
    disk(c.shade, 0, 0, 0.003, back * 0.83, 0.002, facets)
    disk(c.trim, 0, 0, 0.004, back * 0.7, 0.001, facets)
    disk(0x252b30, 0, 0, 0.005, back * 0.64, 0.002, facets)
    for (let i = -2; i <= 2; i++)
      base.box(
        c.shade,
        i * 0.004,
        center,
        end + 0.006,
        0.002,
        0.017 - 0.003 * Math.abs(i),
        0.0014,
        0,
        0,
        -0.16
      )
    if (!short) lit.box(0xcf8453, -0.009, center - 0.014, end + 0.006, 0.005, 0.0014, 0.001)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < (short ? 2 : 4); i++) {
      base.box(
        i === 0 ? c.trim : c.shade,
        side * (w + 0.001),
        0.026,
        -0.103 + i * 0.008,
        0.002,
        0.019,
        0.002,
        0,
        -0.33
      )
    }
  }
}

// A broad directional environment for satin paint and steel. Generated
// once locally and shared by every held and collectible mesh.
export function studio() {
  const w = 256,
    h = 128
  const image = new Uint16Array(w * h * 4)
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = i / w,
        v = j / h
      const sky = 0.11 + 0.49 * v * v
      const key = 3.1 * Math.exp(-(((u - 0.23) / 0.059) ** 2 + ((v - 0.63) / 0.17) ** 2))
      const fill = 1.2 * Math.exp(-(((u - 0.74) / 0.16) ** 2 + ((v - 0.67) / 0.048) ** 2))
      const bounce = 0.44 * Math.exp(-(((u - 0.62) / 0.13) ** 2 + ((v - 0.33) / 0.11) ** 2))
      const rgb = [
        sky * 0.67 + key + fill + bounce,
        sky * 0.87 + key + fill * 0.91 + bounce * 0.54,
        sky + key + fill * 0.68 + bounce * 0.34,
        1,
      ]
      for (let a = 0; a < 4; a++) image[(j * w + i) * 4 + a] = T.DataUtils.toHalfFloat(rgb[a])
    }
  const t = new T.DataTexture(image, w, h, T.RGBAFormat, T.HalfFloatType)
  t.mapping = T.EquirectangularReflectionMapping
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
