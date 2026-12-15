// Coordinates are pixels inside one of the three existing fabric cells.
// Two jacket cuts, a work vest, button-down and jersey. The right side of
// cell 6 remains reserved for trousers and footwear.
const panels = [
  { tile: 4, left: 8, right: 124 },
  { tile: 4, left: 132, right: 248 },
  { tile: 5, left: 8, right: 124 },
  { tile: 5, left: 132, right: 248 },
  { tile: 6, left: 8, right: 160 },
]
export function outfit(type: number) {
  const cut = [0, 2, 4, 1, 4, 2, 0, 3, 4, 1, 3, 4][type]
  const { tile, left, right } = panels[cut]
  const flip = type === 5 || type === 6 || type === 9 || type === 10 || type === 11 ? -1 : 1
  const along = (t: number) => (left + (right - left) * t - 6) / 244
  const across = (t: number) => along(0.5 + 0.5 * t * flip)
  return { cut, tile, across, along }
}

// Use the same brushes and deterministic random stream as the complexion
// atlas. Dye values are linear multipliers on the garment's vertex colors.
type Dye = [number, number, number]
type Dab = (x: number, y: number, w: number, h: number, dye: Dye, opacity: number) => void
type Line = (
  x: number,
  y: number,
  mx: number,
  my: number,
  X: number,
  Y: number,
  w: number,
  dye: Dye,
  opacity: number
) => void
const ink: Dye = [42, 40, 38],
  thread: Dye = [253, 249, 229],
  mud: Dye = [112, 78, 57],
  oxide: Dye = [128, 39, 29]
export function fabric(tile: number, next: () => number, dab: Dab, line: Line) {
  // A pocket, welt or raised seam casts a short shadow beneath its piping.
  function seam(x: number, y: number, X: number, Y: number, r = 0.81) {
    const horizontal = Math.abs(X - x) > Math.abs(Y - y)
    const dx = horizontal ? 0 : 1,
      dy = horizontal ? 1 : 0
    const a = (x + X) / 2,
      b = (y + Y) / 2
    line(x, y, a, b, X, Y, r * 1.23, ink, 0.38)
    line(x + dx, y + dy, a + dx, b + dy, X + dx, Y + dy, r * 0.79, thread, 0.68)
  }
  function snap(x: number, y: number) {
    dab(x, y - 1, 2.3, 2.4, ink, 0.95)
    dab(x, y, 1.7, 1.7, thread, 0.93)
    dab(x, y, 0.8, 0.8, ink, 0.71)
  }
  function pocket(x: number, y: number, w: number, flap: boolean) {
    dab(x + w / 2, y - 13, 0.63 * w, 18, thread, 0.34)
    dab(x + w / 2, y - 30, 0.59 * w, 4, ink, 0.23)
    seam(x, y, x + 1, y - 28)
    seam(x + 1, y - 28, x + w * 0.5, y - 32)
    seam(x + w * 0.5, y - 32, x + w - 1, y - 28)
    seam(x + w - 1, y - 28, x + w, y)
    seam(x - 1, y, x + w + 1, y, 1.5)
    if (flap) {
      dab(x + w / 2, y - 9, w * 0.56, 5, ink, 0.32)
      dab(x + w / 2, y - 4, w * 0.59, 4, thread, 0.52)
      seam(x, y - 7, x + w * 0.5, y - 10, 1.5)
      seam(x + w * 0.5, y - 10, x + w, y - 7, 1.5)
      snap(x + w * 0.5, y - 6)
    }
  }
  function spill(x: number, y: number, size: number) {
    // Dry outer halo, scattered specks, then gravity streaks with dark tips.
    dab(x, y, size * 1.45, size * 1.63, mud, 0.29)
    for (let j = 0; j < 124; j++) {
      const spread = size * (j % 4 === 0 ? 2.2 : 0.95)
      const a = x + (next() + next() - 1) * spread,
        b = y + (next() + next() - 1) * spread
      const r = 0.65 + next() ** 3 * size * 0.37
      dab(a, b, r, r * (0.8 + next()), j % 5 ? oxide : ink, 0.3 + next() * 0.56)
      if (j % 23 === 0) {
        const d = b - 5 - next() * size * 1.8
        line(a, b, a - 1, (b + d) / 2, a + 1, d, 0.6 + next() * 0.56, oxide, 0.56)
        dab(a + 1, d, 1.1, 1.65, ink, 0.64)
      }
    }
  }
  for (const [cut, { tile: cell, left, right }] of panels.entries()) {
    if (tile !== cell) continue
    const mid = (left + right) / 2
    // The sides of the waist take up the excess cloth under tension.
    for (const side of [-1, 1]) {
      const x = side < 0 ? left : right
      for (let j = 0; j < 11; j++) {
        const y = 17 + next() * 109,
          ex = x - side * (15 + next() * 32),
          ey = y + (next() - 0.51) * 33
        const cx = (x + ex) / 2,
          cy = (y + ey) / 2 + next() * 8
        line(x, y, cx, cy, ex, ey, 1.8 + next() * 1.7, ink, 0.115)
        line(x, y + 2, cx, cy + 2, ex, ey + 1, 1.14, thread, 0.57)
      }
      seam(x - side * 7, 16, x - side * 8, 112, 0.65)
      seam(x, 120, mid + side * 18, 143)
    }
    seam(left, 16, right, 16)
    seam(left, 19, right, 19, 0.75)
    if (cut !== 4) seam(left, 169, right, 169, 0.67)
    seam(left, 199, right, 199, 0.6)
    // The sleeve strip occupies the last 40 rows, lengthwise.
    seam(left, 212, right, 214)
    seam(right - 10, 210, right - 10, 248)
    seam(right - 7, 210, right - 7, 248, 0.7)
    for (let i = 0; i < 7; i++) {
      const x = left + 12 + next() * (right - left - 27)
      line(x, 211, x + 7, 219, x - 1, 241, 1 + next(), ink, 0.17)
    }
    if (cut < 2) {
      seam(mid - 3, 10, mid - 3, 148)
      seam(mid + 3, 10, mid + 3, 148)
      line(mid, 10, mid, 75, mid, 148, 2, ink, 0.86)
      for (let j = 13; j < 145; j += 3) {
        dab(mid - 1, j, 1.15, 1.1, thread, 0.86)
        dab(mid + 1, j + 1, 1.15, 1.1, thread, 0.86)
      }
      // Metal slider, ribbed hem and hand-warmer pockets.
      dab(mid, 130, 2.7, 4, ink, 1)
      dab(mid, 131, 2.1, 2.8, thread, 1)
      seam(mid, 128, mid + 2, 120, 1.3)
      for (const k of [-1, 1]) seam(mid + 39 * k, 57, mid + 21 * k, 29, 2.25)
      for (let x = left + 2; x < right; x += 3) line(x, 8, x, 13, x, 16, 0.62, ink, 0.48)
      if (cut === 1) {
        pocket(mid + 11, 111, 27, true)
        pocket(mid - 38, 111, 27, true)
      }
    } else if (cut === 2) {
      // Weathered tape on the high-visibility vest.
      for (const k of [-1, 1]) {
        const x = mid + k * 28
        for (const j of [-1, 1]) seam(x + j * 6, 22, x + j * 6, 137)
        line(x, 20, x, 79, x, 138, 3.8, thread, 0.62)
        seam(x, 161, x, 196, 2.2)
      }
      for (const y of [61, 73]) seam(left, y, right, y)
      pocket(mid - 20, 104, 17, false)
    } else if (cut === 3) {
      seam(mid - 3, 12, mid - 3, 144)
      seam(mid + 4, 12, mid + 4, 144, 1.4)
      for (let y = 25; y < 145; y += 19) snap(mid, y)
      pocket(mid + 10, 106, 28, false)
      for (const k of [-1, 1]) seam(mid + k * 25, 139, mid + k * 8, 117, 1.6)
    } else {
      // Neck binding and topstitch on the jersey.
      line(mid - 37, 143, mid, 116, mid + 37, 143, 2.6, ink, 0.55)
      line(mid - 37, 145, mid, 118, mid + 37, 145, 1, thread, 0.7)
    }
    for (let j = 0; j < 190; j++) {
      const x = left + next() * (right - left),
        y = 9 + next() ** 3 * 100,
        r = 0.8 + next() ** 3 * 7
      dab(x, y, r, r * 0.7, j % 3 ? mud : ink, 0.16 + next() * 0.34)
    }
    const [dx, y, size] = [
      [21, 101, 16],
      [-27, 52, 12],
      [15, 86, 14],
      [-23, 119, 13],
      [13, 118, 15],
    ][cut]
    spill(mid + dx, y, size)
    spill(mid - dx * 1.3, 34 + cut * 10, 6)
    if (cut === 1 || cut === 2) spill(mid - 12, 182, 4)
    for (let i = 0; i < 36; i++)
      dab(left + (right - left) * next(), 188 + next() * 12, next() * 6, next() * 3, mud, 0.2)
    spill(right - 29, 227, 7)
  }
  if (tile === 6) {
    // Faded denim, outseam, knee scuffs and dusty boot hems.
    seam(199, 22, 199, 220, 0.78)
    seam(202, 22, 202, 220, 0.76)
    for (let i = 0; i < 170; i++) {
      const x = 168 + next() * 76,
        y = (i % 2 ? 20 : 106) + (next() + next() - 1) * 28
      dab(x, y, next() * 7 + 1, next() * 2 + 1, i % 3 ? mud : thread, 0.26)
    }
  }
}
