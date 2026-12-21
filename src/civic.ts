import type { Batch, V } from './mesh'

// The curved rotunda meets two straight colonnades. Recess the glass behind
// the soffit so the arches retain depth viewed obliquely from the mall.
export function museum(g: Batch, h: number, base: number) {
  const limestone = 0xd6b3a1,
    trim = 0xf0d1bb,
    shadow = 0x875d4d,
    iron = 0x322e2c
  function bay(x: number, z: number, a: number, w: number, round: boolean) {
    const at = (u: number, y: number, d: number): V => [
      x + Math.cos(a) * u + Math.sin(a) * d,
      y,
      z - Math.sin(a) * u + Math.cos(a) * d,
    ]
    const box = (c: number, u: number, y: number, d: number, b: number, l: number, t: number) =>
      g.box(c, ...at(u, y, d), b, l, t, a)
    const r = w * 0.373,
      spring = 8.4
    box(0x20282b, 0, 5, -0.82, w, 13, 0.18)
    box(0x385057, 0, 4, -0.68, r * 1.62, 7.21, 0.07)
    for (const s of [-1, 1]) {
      box(limestone, s * (w * 0.5 + r) * 0.5, 5.19, 0.21, w * 0.5 - r, 13.71, 1.63)
      box(trim, s * (w * 0.5 + r) * 0.5, spring, 0.32, w * 0.5 - r + 0.31, 0.47, 1.96)
      box(shadow, s * (r + 0.035), 3.54, 0.07, 0.08, 9.53, 1.47)
      box(shadow, s * (w * 0.5 + r) * 0.5, 0.28, 0.3, w * 0.5 - r + 0.21, 1.15, 1.91)
    }
    for (let j = -2; j <= 2; j++) box(iron, j * 0.367 * r, 4.1, -0.56, 0.137, 9.87, 0.21)
    for (const y of [3.46, 4.02, 7.47, 8.32]) box(iron, 0, y, -0.56, 2 * r, 0.179, 0.23)
    const arc = (j: number, radius: number, d: number) =>
      at(Math.cos((j * Math.PI) / 14) * radius, spring + Math.sin((j * Math.PI) / 14) * radius, d)
    for (let j = 0; j < 14; j++) {
      const top = (i: number) => at(Math.cos((i * Math.PI) / 14) * r, 12, 1.025)
      g.quad(arc(j, r, 1.025), arc(j + 1, r, 1.025), top(j + 1), top(j), limestone)
      g.quad(arc(j, r, 1.025), arc(j + 1, r, 1.025), arc(j + 1, r, -0.74), arc(j, r, -0.74), shadow)
      g.quad(
        arc(j, r, 1.06),
        arc(j + 1, r, 1.06),
        arc(j + 1, r + 0.39, 1.06),
        arc(j, r + 0.39, 1.06),
        j % 2 ? trim : 0xe1c5af
      )
    }
    box(trim, 0, spring + r + 0.33, 1.14, 0.53, 0.92, 0.39)
    box(limestone, 0, 17.43, 0.17, w, 11.08, 1.66)
    for (const y of [12.03, 12.6, 18.57, 19.08, 22.14, 22.91])
      box(y === 18.57 ? shadow : trim, 0, y, 1, w + 0.23, 0.317, 0.67)
    if (round) {
      box(0x476066, 0, 15.48, 1.045, 2.53, 4.06, 0.13)
      for (let i = -1; i <= 1; i++) box(iron, i * 1.16, 15.48, 1.133, 0.117, 4.16, 0.18)
      for (const y of [13.47, 15.79, 17.49]) box(iron, 0, y, 1.13, 2.55, 0.124, 0.18)
      box(iron, 0, 20.59, 1.05, w - 0.15, 1.86, 0.14)
      for (let j = -2; j <= 2; j++) box(trim, j * 1.56, 20.59, 1.14, 0.15, 1.89, 0.12)
    } else {
      box(0x584842, 0, 15.53, 1.06, w - 0.98, 4.6, 0.13)
      for (let i = -2; i <= 2; i++)
        for (const s of [-1, 1])
          g.box(0x957768, ...at(i * 1.17, 15.53, 1.16), 0.11, 4.95, 0.14, a, 0, 0.37 * s)
    }
  }
  g.cyl(0x433637, 32, 5, -9, 13.13, 14, 0, 0, 36)
  g.cyl(limestone, 32, (base + 12) * 0.5, -9, 13.98, base - 12, 0, 0, 48)
  for (let j = 0; j < 12; j++) {
    const a = Math.PI * (0.75 + j / 6)
    bay(32 + Math.sin(a) * 13.86, -9 + Math.cos(a) * 13.86, a, 7.94, true)
  }
  for (let i = 0; i < 4; i++) bay(31.32, -26.22 - 7.2 * i, Math.PI * 0.5, 7.21, false)
  for (let i = 0; i < 3; i++) bay(41.1 + 4.88 * i, 3.46 + 5.1 * i, 2.38, 7.12, false)
  for (const y of [23.27, 23.79, 24.42])
    g.cyl(y === 23.79 ? shadow : trim, 32, y, -9, 14.77 - (y - 23.27) * 0.37, 0.59, 0, 0, 48)
  // Weathered bronze dome with raised radial seams and horizontal courses.
  const dome = (a: number, t: number, d: number): V => [
    32 + Math.sin(a) * (12.3 + d) * Math.cos(t),
    24.38 + (h - 24.38 + d) * Math.sin(t),
    -9 + Math.cos(a) * (12.3 + d) * Math.cos(t),
  ]
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 12; j++) {
      const a = (i * Math.PI) / 16,
        b = a + Math.PI / 16,
        t = (j * Math.PI) / 24,
        u = t + Math.PI / 24
      g.quad(dome(a, t, 0), dome(b, t, 0), dome(b, u, 0), dome(a, u, 0), i % 2 ? 0x887970 : 0x80736e)
      g.quad(
        dome(a, t, 0.056),
        dome(a + 0.021, t, 0.056),
        dome(a + 0.021, u, 0.056),
        dome(a, u, 0.056),
        0x443938
      )
      if (j % 2 === 0)
        g.quad(
          dome(a, t, 0.05),
          dome(b, t, 0.05),
          dome(b, t + 0.011, 0.05),
          dome(a, t + 0.011, 0.05),
          0x453f40
        )
    }
  g.cyl(0x4c4340, 32, h - 0.03, -9, 1.5, 0.35)
  // Star and plinth. Each face has a central ridge and two different normals.
  const point = (theta: number, r: number, d: number): V => [
    55 + r * Math.sin(theta) * 0.68 + d * 0.73,
    4.83 + r * Math.cos(theta),
    -13 + r * Math.sin(theta) * 0.73 - d * 0.68,
  ]
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4
    for (const s of [-1, 1])
      for (const side of [-1, 1])
        g.quad(
          point(a, 0, s * 1.29),
          point(a, 5.92, 0),
          point(a + (side * Math.PI) / 5, 2.27, 0),
          point(a, 0, s * 1.29),
          side > 0 ? 0x975c44 : 0x613c32
        )
  }
  g.cyl(0x645353, 55, -0.79, -13, 4.09, 1.78, 0, 0, 32)
  g.cyl(0xbd9481, 55, -1.63, -13, 4.49, 0.98, 0, 0, 32)
  for (let j = 0; j < 7; j++)
    g.cyl(j % 2 ? 0xbe9782 : 0xd2b09b, 32, -0.4 - j * 0.2, -9, 15.61 + j * 0.42, 0.31, 0, 0, 48)
}

// A modest stone marker on the edge of the museum walk. The incised letters
// are geometry in the same static batch as the pavers, with no texture upload.
export function mall(g: Batch, level: (x: number, z: number) => number, trees: [number, number][]) {
  const a = 0.32,
    c = Math.cos(a),
    s = Math.sin(a)
  const pos = (x: number, z: number): [number, number] => [
    80.96 + x * c - z * s,
    -622.405 + x * s + z * c,
  ]
  const at = (x: number, z: number, h: number): V => {
    const [u, v] = pos(x, z)
    return [u, level(u, v) + h, v]
  }
  for (let x = 31; x < 95; x += 4)
    for (let z = -61; z < 19; z += 4) {
      const color = z < -49 ? 0xe1cfb6 : x > 68 ? 0x7d884c : 0xbb9b83
      g.quad(
        at(x, z, 0.081),
        at(x, z + 4, 0.081),
        at(x + 4, z + 4, 0.081),
        at(x + 4, z, 0.081),
        color,
        1,
        1,
        0.966
      )
    }
  for (let x = 35; x < 95; x += 4)
    g.quad(at(x, -49, 0.11), at(x, -48.67, 0.11), at(x + 4, -48.67, 0.11), at(x + 4, -49, 0.11), 0xa58d7e)
  for (let i = 0; i < 10; i++) {
    const x = 60 + i * 2.7
    g.box(i % 2 ? 0x78534b : 0x735049, ...at(x, -48.54, 0.644), 2.698, 1.61, 0.47, -a)
    g.box(0xaa7970, ...at(x, -48.54, 1.44), 2.69, 0.084, 0.5, -a)
    g.box(0x4c3931, ...at(x, -48.54, 0.128), 2.71, 0.151, 0.538, -a)
  }
  // Cast medallion and a recessed five-point star.
  const [cx, cy, cz] = at(85.1, -48.81, 0.798)
  function relief(i: number, n: number, r: number): V {
    const t = (2 * Math.PI * i) / n
    return [cx + c * r * Math.sin(t), cy + r * Math.cos(t), cz + s * r * Math.sin(t)]
  }
  for (let i = 0; i < 36; i++) {
    for (const r of [0.564, 0.451])
      g.quad(
        relief(i, 36, r),
        relief(i + 1, 36, r),
        relief(i + 1, 36, r - 0.024),
        relief(i, 36, r - 0.024),
        0xe2c2aa
      )
    if (i % 2 === 0)
      g.quad(
        relief(i, 36, 0.536),
        relief(i + 0.36, 36, 0.536),
        relief(i + 0.36, 36, 0.479),
        relief(i, 36, 0.479),
        0xc69980
      )
  }
  for (let i = 0; i < 10; i += 2)
    g.quad(
      relief(i - 1, 10, 0.153),
      relief(i, 10, 0.395),
      relief(i + 1, 10, 0.153),
      relief(i, 10, 0),
      0xdcb49d
    )
  const glyphs: Record<string, string> = {
    C: '2068',
    A: '602835',
    P: '60253',
    I: '17',
    T: '2017',
    O: '20682',
    L: '068',
    M: '60428',
  }
  const letters = 'CAPITOL MALL'
  for (let i = 0; i < letters.length; i++) {
    const x = 82.16 - i * 1.12,
      str = glyphs[letters[i]]
    if (!str) continue
    const glyph = (n: number, dx: number, dy: number): V => {
      const [u, y, v] = at(x, -48.802, 1.147 - Math.floor(n / 3) * 0.37 + dy)
      const t = (1 - (n % 3)) * 0.281 + dx
      return [u + c * t, y, v + s * t]
    }
    for (let j = 1; j < str.length; j++) {
      if (letters[i] === 'A' && j === 4) continue
      const m = +str[j - 1],
        n = +str[j],
        w = m % 3 === n % 3 ? 0.031 : 0,
        h = w ? 0 : 0.03
      g.quad(glyph(m, w, h), glyph(m, -w, -h), glyph(n, -w, -h), glyph(n, w, h), 0xe3c7ad)
    }
  }
  for (const [x, z] of [
    [52, -41],
    [54, -39],
    [58, -6],
  ]) {
    g.cyl(0xb8aea2, ...at(x, z, 8.67), 0.089, 17.33)
    g.cyl(0x4e4440, ...at(x, z, 0.42), 0.226, 0.83)
    g.oval(0xb28741, ...at(x, z, 17.41), 0.151, 0.157, 0.151)
    // Fabric panels curve away from the pole in a shared breeze.
    const [u, y, v] = at(x, z, 17.06)
    const cloth = (t: number, f: number): V => [
      u - 2.84 * t,
      y - f * 1.82 - 0.29 * t + 0.067 * Math.sin(t * 6),
      v - 1.21 * t + 0.22 * Math.sin(Math.max(0, t - 1 / 3) * 9),
    ]
    for (let i = 0; i < 9; i++) {
      const start = i / 9,
        end = (i + 1) / 9
      for (let j = 0; j < 2; j++) {
        const hi = j * 0.5,
          lo = hi + 0.5
        const color = i < 3 ? 0x283f62 : j === 0 ? 0xf0e6d1 : 0xb43935
        g.quad(cloth(start, hi), cloth(end, hi), cloth(end, lo), cloth(start, lo), color)
      }
    }
    for (let j = 0; j < 5; j++) {
      const tip = (k: number, r: number) => {
        const point = cloth(
          1 / 6 + Math.sin((k * Math.PI) / 5) * r,
          0.5 - Math.cos((k * Math.PI) / 5) * r * 1.64
        )
        point[2] -= 0.024
        return point
      }
      g.quad(tip(2 * j - 1, 0.046), tip(2 * j, 0.116), tip(2 * j + 1, 0.046), tip(0, 0), 0xffefcf)
    }
  }
  for (const x of [42, 49, 56, 63]) {
    if (x === 42 || x === 56) trees.push(pos(x, -46))
    g.box(0x946956, ...at(x, -46, 0.324), 6.1, 0.826, 1.87, -a)
    g.box(0x445e2e, ...at(x, -46, 0.811), 5.96, 0.62, 1.77, -a)
  }
}
