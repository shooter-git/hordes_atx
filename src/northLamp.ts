import type { Batch, V } from './mesh'

// Dark green poles on the approach to the Capitol. The hanging artwork
// is an original three-color view of the river, independent of any event.
export function northLamp(
  g: Batch,
  lights: Batch,
  pt: (s: number, d: number, y: number) => V,
  a: number,
  b: number,
  side: number,
  reach: number,
  angle: number
) {
  const green = 0x203f37,
    highlight = 0x405d53
  g.cyl(green, ...pt(a, b, 4.25), 0.088, 8.5, 0, 0, 8)
  for (const [y, r, h] of [
    [0.095, 0.222, 0.285],
    [0.55, 0.156, 0.649],
    [0.915, 0.184, 0.113],
    [1.06, 0.122, 0.187],
    [8.4, 0.14, 0.183],
  ]) {
    g.cyl(green, ...pt(a, b, y), r, h, 0, 0, 8)
  }
  g.box(green, ...pt(a, b - side * (reach / 2), 8.32), reach + 0.22, 0.112, 0.11, angle)
  g.box(highlight, ...pt(a, b - side * reach, 8.341), 0.97, 0.145, 0.441, angle)
  lights.box(0xffdc9d, ...pt(a, b - side * reach, 8.238), 0.78, 0.085, 0.35, angle)
  for (const y of [4.03, 6.45]) {
    g.box(green, ...pt(a, b + side * 0.52, y), 1.04, 0.05, 0.048, angle)
    g.cyl(highlight, ...pt(a, b, y), 0.114, 0.094, 0, 0, 8)
  }
  const pos = (s: number, t: number): V =>
    pt(a + 0.032 * Math.sin(t * 7 + s * 2), b + side * (0.138 + 0.84 * s), 4.073 + 2.33 * t)
  const color = a > 50 ? 0x0c555c : 0x205361
  for (let i = 0; i < 6; i++) {
    const x = i / 6,
      X = (i + 1) / 6
    const y = 0.39 + 0.097 * Math.cos(x * 4 + a),
      Y = 0.39 + 0.097 * Math.cos(X * 4 + a)
    const peak = 0.08 + 0.21 * Math.abs(Math.sin(i * 2.3 + b))
    for (const [lo, hi, L, H, ink] of [
      [0, peak, 0, peak, 0x162c36],
      [peak, y - 0.03, peak, Y - 0.03, 0x429893],
      [y - 0.03, y + 0.02, Y - 0.03, Y + 0.02, 0xf0c279],
      [y + 0.02, 1, Y + 0.02, 1, color],
    ])
      g.quad(pos(x, lo), pos(X, L), pos(X, H), pos(x, hi), ink)
  }
  for (const face of [-1, 1])
    for (let j = 0; j < 10; j++) {
      function sun(i: number) {
        return pos(0.5 + 0.253 * Math.cos((i * Math.PI) / 6), 0.719 + 0.092 * Math.sin((i * Math.PI) / 6))
      }
      const i = g.pos.length / 3
      for (const [x, y, z] of [sun(0), sun(j + 1), sun(j + 2)])
        g.vertex(x + Math.sin(angle) * 0.045 * face, y, z + Math.cos(angle) * 0.045 * face, 0xefac4c)
      g.idx.push(i, i + 1, i + 2)
    }
}
