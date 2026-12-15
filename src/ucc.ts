import { belfry, churchPoint, churchAngle, gables } from './churchPlan'
import type { Building } from './world'
import { type Batch, type V, random } from './mesh'
import { wall, type Face } from './frontage'

const stone = 0xc9bba5,
  cream = 0xefe4cc,
  lead = 0x373d3d,
  slate = 0x676e69,
  glass = 0x30404a,
  copper = 0x749488
export function church(g: Batch, b: Building, near: boolean) {
  const pt = (u: number, v: number, y: number): V => {
    const [x, z] = churchPoint(u, v)
    return [x, y, z]
  }
  const box = (col: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(col, ...pt(u, v, y), w, h, d, -churchAngle)
  const volume = (u: number, v: number, w: number, d: number, h: number) =>
    box(stone, u, v, (36 + h) / 2, w, d, h - 36)
  const rng = random(610756)
  // The City polygon includes the service link and side door alcoves.
  g.cap(b.p, 46.2, slate)
  for (let j = 0; j < b.p.length; j++) {
    const [x, z] = b.p[j],
      [X, Z] = b.p[(j + 1) % b.p.length]
    g.quad([x, 36, z], [X, 36, Z], [X, 46.2, Z], [x, 46.2, z], stone)
  }
  volume(26.095, 25.62, 24, 4.37, 49.85)
  box(slate, 26.095, 25.62, 49.835, 24.16, 4.5, 0.17)
  for (const { east, center, r, a, b, h, m } of gables) {
    const at = (across: number, along: number, y: number) =>
      east ? pt(along, center + across, y) : pt(center + across, along, y)
    const eave = h - r * m
    const span = b - a,
      mid = (a + b) / 2
    volume(
      east ? mid : center,
      east ? center : mid,
      east ? span : r * 2,
      east ? r * 2 : span,
      eave - 0.09
    )
    for (const s of [-1, 1]) {
      const t = s * r
      g.quad(at(0, a, h), at(t, a, eave), at(t, b, eave), at(0, b, h), s < 0 ? slate : 0x626969)
      g.quad(at(t, a, eave), at(t, a, eave - 0.238), at(t, b, eave - 0.238), at(t, b, eave), lead)
      for (const end of [a, b]) {
        g.quad(
          at(0, end, h - 0.14),
          at(t, end, eave - 0.14),
          at(t, end, eave - 0.32),
          at(0, end, eave - 0.32),
          stone
        )
        g.quad(at(0, end, h), at(t, end, eave), at(t, end, eave - 0.185), at(0, end, h - 0.185), cream)
      }
      if (near) {
        for (let k = 1; k < span / 0.54; k++) {
          const q = a + 0.54 * k
          g.quad(
            at(0, q, h + 0.013),
            at(t, q, eave + 0.013),
            at(t, q + 0.031, eave + 0.013),
            at(0, q + 0.031, h + 0.013),
            0x858b82
          )
        }
      }
    }
  }
  const [u, v] = belfry
  volume(u, v, 5.13, 4.43, 63.09)
  for (const [y, w, h, c] of [
    [54.65, 5.26, 0.36, cream],
    [56, 5.35, 0.32, cream],
    [56.32, 5.31, 0.16, 0xb6ab9a],
    [62.63, 5.32, 0.22, cream],
    [62.91, 5.36, 0.15, lead],
  ])
    box(c, u, v, y, w, w - 0.7, h)
  for (let j = 0; j < 4; j++) {
    const a = (Math.PI * j) / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      r = j % 2 ? 2.57 : 2.22,
      w = j % 2 ? 2.22 : 2.57
    const face = (t: number, d: number) => churchPoint(u + t * c - d * s, v + t * s + d * c)
    const f = wall(g, face(-w, r), face(w, r), 0)
    for (const sign of [-1, 1]) {
      const t = f.m + sign * w
      g.quad(f.at(f.m, 65.31, 0), f.at(t, 63.04, 0), f.at(t, 62.97, 0), f.at(f.m, 62.97, 0), stone)
      g.quad(f.at(f.m, 65.31, 0), f.at(t, 63.04, 0), f.at(f.m, 63, -r), f.at(f.m, 64, -r), slate)
      f.box(
        cream,
        (t + f.m) / 2,
        64.15,
        0.056,
        Math.hypot(w, 2.27) + 0.12,
        0.207,
        0.245,
        0,
        -sign * Math.atan2(2.27, w)
      )
      f.box(cream, f.m + sign * (w - 0.231), 58.61, 0.078, 0.28, 8.21, 0.21)
    }
    for (const dx of [-1.22, 0, 1.22]) {
      f.box(cream, f.m + dx, 59.46, 0.047, 1.13, 5.15, 0.181)
      f.plate(0x192627, f.m + dx, 59.46, 0.144, 0.92, 4.84)
      if (near)
        for (let i = 0; i < 23; i++) f.plate(0x485048, f.m + dx, 57.23 + i * 0.2, 0.159, 0.91, 0.047)
    }
    f.box(cream, f.m, 63.74, 0.14, 0.18, 1.23, 0.214)
    f.box(cream, f.m, 63.97, 0.14, 0.75, 0.16, 0.221)
  }
  for (let i = 0; i < 8; i++) {
    const point = (k: number, r: number, y: number) =>
      pt(u + Math.cos((k * Math.PI) / 4) * r, v + Math.sin((k * Math.PI) / 4) * r, y)
    g.quad(
      point(i, 2.11, 62.96),
      point(i + 1, 2.11, 62.96),
      point(i + 1, 1.52, 65.51),
      point(i, 1.52, 65.51),
      copper
    )
    g.quad(
      point(i, 1.52, 65.51),
      point(i + 1, 1.52, 65.51),
      point(i + 1, 0.051, 74.51),
      point(i, 0.051, 74.51),
      i % 2 ? copper : 0x688c7f
    )
  }
  box(lead, u, v, 74.93, 0.082, 0.082, 1.04)
  box(lead, u, v, 75.11, 0.65, 0.078, 0.072)
  // Great Window, 16 by 21 feet. Use a chamfered pointed head and an
  // original jewel-colour pattern rather than reproducing the inscription.
  const north = wall(g, churchPoint(37.29, -14.05), churchPoint(23.81, -14.05), 0)
  function lancet(f: Face, t: number, base: number, w: number, h: number, large = false) {
    const rise = w * 0.483,
      shoulder = base + h - rise,
      r = w / 2
    f.plate(lead, t, (shoulder + base) / 2, 0.042, w, shoulder - base)
    for (const s of [-1, 1]) {
      f.box(
        cream,
        t + s * (r + 0.104),
        (shoulder + base) / 2,
        0.126,
        0.217,
        shoulder - base + 0.18,
        0.226
      )
      f.box(
        cream,
        t + (s * r) / 2,
        shoulder + rise / 2 + 0.107,
        0.128,
        Math.hypot(r, rise) + 0.32,
        0.22,
        0.232,
        0,
        -s * Math.atan2(rise, r)
      )
      g.quad(
        f.at(t, base + h, 0.041),
        f.at(t + s * r, shoulder, 0.041),
        f.at(t + s * r, shoulder - 0.075, 0.041),
        f.at(t, shoulder - 0.075, 0.041),
        glass
      )
    }
    f.box(cream, t, base - 0.13, 0.172, w + 0.69, 0.26, 0.39)
    if (!near) return
    const count = large ? 5 : 2,
      d = w / count,
      rows = large ? 16 : 6
    const colors = [0x495e73, 0x282c44, 0x343c50, 0x443238, 0x1b313c, 0x78543d, 0x456071]
    for (let i = 0; i < count; i++) {
      const x = t - r + (i + 0.5) * d
      const top = base + h - (rise * Math.abs(t - x)) / r
      if (i)
        f.box(
          large ? stone : lead,
          x - d / 2,
          (base + top) / 2,
          0.121,
          large ? 0.102 : 0.056,
          top - base,
          0.119
        )
      for (let j = 0; j < rows; j++) {
        const dy = (top - base) / rows
        f.plate(
          colors[Math.floor(rng() * colors.length)],
          x,
          base + (j + 0.5) * dy,
          0.061,
          d - 0.083,
          dy - 0.041
        )
      }
    }
    for (let j = 1; j < 4; j++) f.box(lead, t, base + (j * (shoulder - base)) / 4, 0.166, w, 0.049, 0.051)
  }
  lancet(north, north.m, 45.24, 4.8768, 6.4008, true)
  for (const s of [-1, 1]) {
    north.box(cream, north.m + 5.99 * s, 46.6, 0.142, 0.74, 11.28, 0.42)
    north.box(stone, north.m + 5.99 * s, 41.8275, 0.259, 1.12, 5.655, 0.66)
    for (let j = 0; j < 2; j++) {
      const x = north.m + (2.99 + j) * s
      north.box(cream, x, 43.29, 0.081, 0.816, 1.166, 0.257)
      north.box(0xab9679, x, 43.31, 0.221, 0.444, 0.463, 0.084, 0, 0.785)
      north.box(cream, x, 43.31, 0.267, 0.319, 0.315, 0.081, 0, 0.785)
    }
  }
  north.box(cream, north.m, 43.28, 0.09, 4.96, 1.18, 0.238)
  if (!near) return
  const west = wall(g, churchPoint(-0.52, 11.18), churchPoint(-0.52, 23.66), 0)
  const south = wall(g, churchPoint(2.81, 27.71), churchPoint(13.69, 27.71), 0)
  for (const f of [west, south]) {
    for (const dx of [-2.53, 0, 2.53]) lancet(f, f.m + dx, 44.93, 1.37, 6.21 - Math.abs(dx) * 0.46)
    for (const s of [-1, 1]) f.box(cream, f.m + s * (f.m - 0.48), 46.31, 0.099, 0.49, 11.67, 0.282)
  }
  const east = wall(g, churchPoint(37.29, 23.8), churchPoint(37.29, -14.05), 0)
  const court = wall(g, churchPoint(23.81, -14.05), churchPoint(23.81, 11.18), 0)
  for (const f of [east, court])
    for (let i = 0; i < f.length - 2; i += 4.19) {
      f.box(stone, i + 0.48, 46.53, 0.23, 0.593, 11.14, 0.61)
      f.box(cream, i + 0.48, 51.97, 0.26, 0.71, 0.238, 0.74)
      lancet(f, i + 2.61, 47.14, 1.63, 4.26)
    }
  const chapel = wall(g, churchPoint(-0.04, -0.06), churchPoint(-0.04, 11.38), 0)
  for (let i = 0; i < 4; i++) lancet(chapel, 1.53 + 2.76 * i, 42.79, 1.27, 4.26)
  const door = (f: Face, t: number, y: number) => {
    f.box(cream, t, y + 1.73, 0.153, 3.78, 3.47, 0.41)
    f.box(0x44352a, t, y + 1.38, 0.373, 2.79, 2.83, 0.151)
    for (const s of [-1, 1]) {
      f.box(0x784b31, t + s * 0.64, y + 1.29, 0.469, 1.21, 2.57, 0.067)
      for (let i = 0; i < 7; i++)
        f.plate(0x583422, t + s * (i * 0.158 + 0.113), y + 1.29, 0.507, 0.023, 2.49)
      f.box(0xc9a578, t + s * 0.139, y + 1.23, 0.546, 0.048, 0.5, 0.073)
      f.box(cream, t + s * 0.897, y + 3.87, 0.207, 2.33, 0.22, 0.424, 0, -s * 0.52)
      g.quad(
        f.at(t, y + 4.36, 0.191),
        f.at(t + s * 1.74, y + 3.46, 0.191),
        f.at(t + s * 1.74, y + 3.39, 0.191),
        f.at(t, y + 3.39, 0.191),
        stone
      )
    }
    f.box(cream, t, y + 3.62, 0.417, 0.113, 1.04, 0.149)
    f.box(cream, t, y + 3.86, 0.417, 0.72, 0.12, 0.149)
  }
  door(wall(g, churchPoint(18.62, -13.23), churchPoint(18.62, -7.89), 0), 2.71, 41.6)
  door(wall(g, churchPoint(7.97, 7.19), churchPoint(7.97, 0.49), 0), 4.62, 42.73)
  const link = wall(g, churchPoint(19.84, -7.89), churchPoint(19.84, 7.18), 0)
  const gallery = wall(g, churchPoint(19.85, 7.18), churchPoint(7.97, 7.18), 0)
  const annex = wall(g, churchPoint(24.62, -13.23), churchPoint(18.62, -13.23), 0)
  const chancel = wall(g, churchPoint(5.92, -0.06), churchPoint(0, -0.06), 0)
  for (const f of [link, gallery, annex, chancel]) {
    const count = Math.floor(f.length / 2.63)
    for (let i = 0; i < count; i++) {
      const x = (f.length * (i + 0.5)) / count
      lancet(f, x, 43.48, 1.04, 2.42)
    }
    f.box(cream, f.m, 46.11, 0.116, f.length, 0.21, 0.277)
  }
  // Split-face ashlar with irregular courses and relief at the joints.
  for (const f of [north, west, south, chapel, link, gallery, annex, chancel]) {
    const top = [link, gallery, annex, chancel].includes(f) ? 45.8 : f === chapel ? 47.46 : 51.93
    for (let y = 39.81; y < top;) {
      const height = 0.22 + Math.floor(rng() * 3) * 0.091
      for (let t = 0.04; t < f.length - 0.08;) {
        const w = Math.min(0.46 + rng() * 0.81, f.length - t - 0.025)
        f.plate(
          [0xccc0ae, 0xc5b6a4, 0xd4c6ad, 0xcbbba8][Math.floor(rng() * 4)],
          t + w / 2,
          y + height * 0.5,
          0.022,
          w - 0.024,
          height - 0.024
        )
        t += w
      }
      y += height
    }
  }
}
