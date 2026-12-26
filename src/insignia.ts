import * as T from 'three'
import { dropAfterUpload } from './device'
import { pen } from './emblems'

// What the city's officers, the county's deputies and the state's troopers have
// sewn or pinned on. All three forces are invented: their patches and badges
// are in the style common in Texas and are nobody's, and nobody has a number or
// a name (docs/infected.md). Each is more colours than two channels can mix, so
// this sheet has all three, in five bits apiece: 308 kB with its smaller levels.
export const insignia = { value: null as T.Texture | null }
export const insigniaSheet = { wide: 272, tall: 424 }
/** The middle of each on the sheet, its texels to the metre, and its size in millimetres. */
export const insigniaCells = {
  cityPatch: { x: 68, y: 67, across: 1270, down: 1270, wide: 102, tall: 103 },
  statePatch: { x: 205, y: 77, across: 1270, down: 1270, wide: 95, tall: 117 },
  countyPatch: { x: 66, y: 210, across: 1270, down: 1270, wide: 98, tall: 116 },
  stateBadge: { x: 206, y: 218, across: 2300, down: 2300, wide: 53, tall: 53 },
  cityBadge: { x: 51, y: 356, across: 1450, down: 1450, wide: 68, tall: 84 },
  countyBadge: { x: 176, y: 343, across: 1850, down: 1850, wide: 66, tall: 63 },
  police: { x: 154, y: 416, across: 1250, down: 1250, wide: 74, tall: 12 },
}

/** The square root of what a colour gives back, in 31sts: src/actorLight.ts squares it. */
const dye = (r: number, g: number, b: number) => `rgb(${[r, g, b].map((v) => Math.round((v * 255) / 31))})`
const black = dye(1, 1, 1),
  white = dye(24, 24, 25)
const plain = '700 100px Arial, "Helvetica Neue", "Liberation Sans", Roboto, sans-serif',
  serif = '700 100px Georgia, "Times New Roman", "Liberation Serif", serif'

/** The pen, and the shapes all of these are made of. */
function hand(c: CanvasRenderingContext2D) {
  const { cell, word, bent, disc } = pen(c)
  c.lineJoin = c.lineCap = 'round'
  /** A line through points given as x, y, x, y, turned over by `side`. */
  const path = (points: number[], side = 1, close = true) => {
    c.beginPath()
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i] * side, points[i + 1])
    if (close) c.closePath()
  }
  const paint = (fill: string, edge = '', width = 0) => {
    c.fillStyle = fill
    c.fill()
    if (edge) line(edge, width)
  }
  const line = (colour: string, width: number) => {
    c.strokeStyle = colour
    c.lineWidth = width
    c.stroke()
  }
  /** The corners of a star, tip first. */
  const points = (x: number, y: number, r: number, inner: number) =>
    Array.from({ length: 10 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? inner : 1), y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? inner : 1)])
  const starred = (x: number, y: number, r: number, inner: number, fill: string, edge = '', width = 0) => {
    path(points(x, y, r, inner).flat())
    paint(fill, edge, width)
  }
  /** One folded down the middle of every arm: its first half as the clock goes, then its second. */
  const folded = (x: number, y: number, r: number, inner: number, first: string, second: string, edge: string, width: number) => {
    starred(x, y, r, inner, second, edge, width * 2)
    const p = points(x, y, r, inner)
    for (let i = 0; i < 10; i += 2) {
      path([x, y, ...p[(i + 9) % 10], ...p[i]])
      paint(first)
    }
  }
  /** A band `h` high along an arch, its middle's top at y, over `half` of its turn to each side. */
  const band = (y: number, R: number, half: number, h: number, fill: string, edge: string, width: number) => {
    const up = -Math.PI / 2
    c.beginPath()
    c.arc(0, y + R, R, up - half, up + half)
    c.arc(0, y + R, R - h, up + half, up - half, true)
    c.closePath()
    paint(fill, edge, width)
  }
  /** Straight lines out from a point, like the sun's, between two turns from the top. */
  const rays = (y: number, near: number, far: number, from: number, to: number, n: number, colour: string, width: number) => {
    c.beginPath()
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n
      c.moveTo(Math.sin(a) * near, y - Math.cos(a) * near)
      c.lineTo(Math.sin(a) * far, y - Math.cos(a) * far)
    }
    line(colour, width)
  }
  /** A stone bridge of `n` arches: its deck's top at y, its feet `h` below, `half` as long as wide. */
  const bridge = (y: number, h: number, half: number, n: number, stone: string, dark: string, width: number) => {
    const pitch = (2 * half) / n
    c.beginPath()
    c.rect(-half, y, 2 * half, h)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch - half,
        r = pitch * 0.37
      c.moveTo(x - r, y + h + 0.1)
      c.lineTo(x - r, y + h * 0.3 + r)
      c.arc(x, y + h * 0.3 + r, r, Math.PI, 0)
      c.lineTo(x + r, y + h + 0.1)
    }
    c.fillStyle = stone
    c.fill('evenodd')
    line(dark, width)
    path([-half, y + h * 0.17, half, y + h * 0.17], 1, false)
    line(dark, width)
  }
  return { cell, word, bent, disc, path, paint, line, points, starred, folded, band, rays, bridge }
}

/** The colours a badge is in: cloth and enamel on a uniform, vinyl on a car's door. */
export type Metals = Record<'ink' | 'face' | 'line' | 'gold' | 'first' | 'second' | 'field' | 'words', string>

// The city's: an oval with a star at its head and a ribbon that runs past its
// sides, a star over a bridge between the two words. In millimetres from its
// middle, as the officers have it on the vest and their cars on the door.
export function cityBadge(c: CanvasRenderingContext2D, { ink, face, line: thin, gold, first, second, field, words }: Metals) {
  const { word, bent, path, paint, line, starred, folded, rays, bridge } = hand(c)
  const oval = (less: number) => {
    c.beginPath()
    c.ellipse(0, 3, 27 - less, 38 - less, 0, 0, 7)
  }
  const tail = [21, 15.2, 33, 18.2, 29.8, 22.9, 33, 28, 21, 26]
  // Its backing first: the outline of all of it.
  oval(-0.9)
  paint(ink)
  for (const s of [-1, 1]) {
    path(tail, s)
    paint(second, ink, 1.8)
  }
  oval(0)
  paint(face)
  oval(1.6)
  line(thin, 0.7)
  c.save()
  oval(2.8)
  paint(field, ink, 0.9)
  c.clip()
  rays(6, 0, 44, -1.6, 1.6, 26, face, 1.15)
  // Its first word on a panel along the rim, cut off square.
  for (const [colour, w] of [[ink, 12.6], [gold, 11]] as const) {
    c.beginPath()
    c.lineCap = 'butt'
    c.ellipse(0, 3, 19, 30, 0, (1.165 - (w > 12 ? 0.012 : 0)) * Math.PI, (1.835 + (w > 12 ? 0.012 : 0)) * Math.PI)
    line(colour, w)
  }
  c.lineCap = 'round'
  bridge(6, 11, 25, 5, gold, ink, 0.6)
  c.restore()
  folded(0, -4.4, 11.6, 0.4, first, second, ink, 0.45)
  // The ribbon, its ends folded behind it.
  path([-23.6, 14.4, 23.6, 14.4, 23.6, 24.6, -23.6, 24.6])
  paint(gold, ink, 0.9)
  c.font = serif
  c.fillStyle = words
  bent('POLICE', -2.9, 20, 1.36, 5.9)
  word('OFFICER', 0, 22.6, 42, 6.3)
  // Two leaves and a bud at its foot.
  for (const s of [-1, 1])
    for (const [x, y, lean] of [[4.4, 33.4, 0.34], [9.4, 30.6, 0.62]] as const) {
      c.save()
      c.scale(s, 1)
      c.translate(x, y)
      c.rotate(-lean)
      path([-4, 0, -1.4, -1.7, 1.6, -1.5, 4.2, 0, 1.6, 1.5, -1.4, 1.7])
      paint(gold, ink, 0.6)
      c.restore()
    }
  starred(0, 31, 2.7, 0.44, gold, ink, 0.6)
  starred(0, -36, 5, 0.48, gold, ink, 0.9)
}

// The state's: a round of silver scalloped like the ones on a saddle, with a
// plain star on enamel.
export function stateBadge(c: CanvasRenderingContext2D, { ink, face, line: thin, first, second, field, words }: Metals) {
  const { bent, disc, paint, starred, folded, rays } = hand(c)
  const round = (r: number) => {
    c.beginPath()
    for (let i = 0; i < 256; i++) {
      const a = (i * Math.PI) / 128,
        far = r + 1.7 * Math.abs(Math.cos(8 * a))
      c.lineTo(Math.sin(a) * far, -Math.cos(a) * far)
    }
    c.closePath()
  }
  round(24.8)
  paint(face, ink, 0.7)
  for (let i = 0; i < 16; i++) disc(Math.sin((i * Math.PI) / 8) * 24.3, -Math.cos((i * Math.PI) / 8) * 24.3, 0.62, thin)
  disc(0, 0, 17.5, ink)
  disc(0, 0, 16.9, field)
  for (let i = 0; i < 5; i++) {
    c.save()
    c.rotate((i * 2 * Math.PI) / 5)
    rays(0, 9, 15.4, Math.PI / 5 - 0.22, Math.PI / 5 + 0.22, 2, thin, 0.55)
    c.restore()
  }
  folded(0, 0.4, 16.2, 0.4, first, second, ink, 0.45)
  c.fillStyle = words
  c.font = plain
  bent('STATE TROOPER', 0, 18.5, 2.62, 4.1)
  bent('TEXAS', 0, -22.6, 1.02, 4.1)
  for (const s of [-1, 1]) starred(s * 20.2, 5.6, 1.9, 0.42, words)
}

/** Draw them all, once, before anyone wears them. */
export function drawInsignia() {
  if (insignia.value) return
  const canvas = document.createElement('canvas')
  const { wide, tall } = insigniaSheet
  canvas.width = wide
  canvas.height = tall
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return
  const { cell, word, bent, disc, path, paint, line, points, starred, folded, band, rays, bridge } = hand(c)
  /** The pen in the middle of a cell, kept inside it, and its own colour from edge to edge. */
  const ground = ({ x, y, across, down, wide, tall }: (typeof insigniaCells)['police'], colour = '', over = 2) => {
    c.restore()
    c.save()
    c.setTransform(1, 0, 0, 1, 0, 0)
    const w = Math.round((wide * across) / 2000 + over),
      h = Math.round((tall * down) / 2000 + over)
    c.beginPath()
    c.rect(x - w, y - h, 2 * w, 2 * h)
    c.clip()
    if (colour) paint(colour)
    cell({ x, y, across, down })
  }

  // ---- The city: silver on navy, a gold star over a bridge. ----
  const navy = dye(2, 3, 6)
  ground(insigniaCells.cityPatch, navy)
  rays(9, 0, 46, -1.45, 1.45, 18, dye(8, 10, 15), 1)
  // Hills on both sides of the river, a nearer one before a farther.
  for (const s of [-1, 1]) {
    for (const [colour, top, at, wide] of [[dye(4, 13, 8), 13.5, 31, 25], [dye(5, 18, 9), 8, 44, 24]] as const) {
      c.beginPath()
      c.ellipse(s * at, 12, wide, top, 0, Math.PI, 0)
      paint(colour)
    }
  }
  folded(0, -3.6, 18, 0.39, dye(26, 21, 5), dye(24, 15, 3), dye(8, 5, 2), 0.35)
  c.fillStyle = dye(6, 12, 20)
  c.fillRect(-60, 12, 120, 16.4)
  bridge(11, 11.4, 46.5, 7, dye(23, 23, 24), dye(3, 3, 5), 0.7)
  for (const [y, from] of [[25, 0], [27.6, 3]] as const) {
    c.beginPath()
    for (let x = -48 + from; x < 46; x += 6) {
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 1.6, y - 1.5, x + 3.2, y)
    }
    line(dye(17, 20, 24), 0.7)
  }
  c.fillStyle = white
  c.fillRect(-60, 29, 120, 1.7)
  c.fillStyle = navy
  c.fillRect(-60, 30.7, 120, 40)
  c.font = plain
  c.fillStyle = white
  bent('POLICE', 25.4, 52.6, 1.28, 13.8)
  word('CITY', 0, 43.6, 27, 9.6)
  for (const s of [-1, 1]) starred(s * 18.8, 37.6, 3, 0.42, white)

  ground(insigniaCells.cityBadge)
  cityBadge(c, { ink: dye(2, 2, 4), face: dye(26, 26, 26), line: dye(13, 13, 14), gold: dye(26, 20, 8), first: dye(27, 21, 6), second: dye(22, 14, 3), field: dye(20, 20, 20), words: black })
  // The word some of them have on the vest under it.
  ground(insigniaCells.police, dye(3, 3, 5), 1)
  c.font = plain
  c.fillStyle = white
  word('POLICE', 0, 4.6, 66, 9.2)

  // ---- The state: a gold star on red, between two sprigs of bluebonnet. ----
  const red = dye(19, 2, 3),
    blue = dye(6, 8, 20),
    deep = dye(3, 4, 14),
    yellow = dye(26, 20, 4)
  ground(insigniaCells.statePatch, red)
  rays(-3, 12, 70, 0, 2 * Math.PI, 40, dye(16, 1, 2), 1.1)
  for (const s of [-1, 1]) {
    // A stalk from the foot, its leaves in fives, and the flowers up it.
    c.beginPath()
    c.moveTo(s * -3, 35)
    c.quadraticCurveTo(s * 24, 32, s * 33.5, 2)
    line(black, 2.6)
    line(dye(5, 14, 7), 1.5)
    for (const [x, y, turn] of [[11, 33.4, 0.2], [20.5, 27.4, 0.75]] as const)
      for (let i = -2; i <= 2; i++) {
        c.save()
        c.translate(s * x, y)
        c.scale(s, 1)
        c.rotate(i * 0.62 + turn)
        c.beginPath()
        c.ellipse(0, -4.4, 1.5, 3.9, 0, 0, 7)
        paint(dye(5, 16, 7), black, 0.5)
        c.restore()
      }
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        x = 25.2 + 10.4 * t - 3.4 * t * t,
        y = 20 - 25 * t
      for (const k of i < 8 ? [-1, 1] : [0]) {
        c.beginPath()
        c.ellipse(s * (x + k * (2.9 - 1.8 * t)), y + (k > 0 ? 1.1 : 0), 2.6 - 0.9 * t, 2.1 - 0.4 * t, 0, 0, 7)
        paint(i < 7 ? blue : dye(22, 23, 25), deep, 0.5)
        if (i < 7) disc(s * (x + k * (2.9 - 1.8 * t)), y - 0.5 + (k > 0 ? 1.1 : 0), 0.8, white)
      }
    }
  }
  folded(0, -2.4, 27, 0.385, dye(26, 24, 15), dye(26, 18, 3), black, 0.7)
  // The ribbon over it, rolled up at both ends.
  for (const s of [-1, 1]) {
    path([-31, -39.6, -40, -34.4, -38.6, -25.6, -30, -30.4], s)
    paint(dye(19, 13, 3), black, 0.7)
  }
  band(-45, 88, 0.4, 9.8, yellow, black, 0.8)
  for (const s of [-1, 1]) {
    disc(s * 34.6, -31.4, 2.7, black)
    disc(s * 34.6, -31.4, 2, yellow)
    disc(s * 34.6, -31.4, 0.8, black)
  }
  c.font = plain
  c.fillStyle = deep
  bent('STATE TROOPER', 43, 80.4, 0.72, 5.9)
  c.fillStyle = yellow
  bent('TEXAS', 1, -43.6, 0.66, 6.6)

  ground(insigniaCells.stateBadge)
  stateBadge(c, { ink: dye(5, 5, 6), face: dye(23, 23, 23), line: dye(13, 14, 18), gold: '', first: dye(26, 26, 26), second: dye(14, 14, 15), field: dye(3, 4, 16), words: black })

  // ---- The county: a gold star with balls on its points, on black. ----
  const old = dye(20, 13, 4),
    bright = dye(26, 21, 8)
  /** The star they all wear, on the patch and on the chest: `edge` is what it is backed with. */
  const sheriff = (y: number, k: number, edge: string, width: number) => {
    c.save()
    c.translate(0, y)
    c.scale(k, k)
    const p = points(0, 0, 30, 0.46),
      // A short ray between every two arms.
      q = points(0, 0, 21.5, 0.6)
    path(q.map(([x, y]) => [-x, -y]).flat())
    line(edge, width * 2)
    paint(old)
    path(p.flat())
    line(edge, width * 2)
    for (let i = 0; i < 10; i += 2) disc(p[i][0], p[i][1], 2.5 + width, edge)
    path(q.map(([x, y]) => [-x, -y]).flat())
    paint(old, dye(12, 7, 2), 0.7)
    folded(0, 0, 30, 0.46, dye(27, 23, 11), dye(24, 17, 5), dye(12, 7, 2), 0.35)
    for (let i = 0; i < 10; i += 2) {
      disc(p[i][0], p[i][1], 2.5, dye(12, 7, 2))
      disc(p[i][0], p[i][1], 2.1, bright)
    }
    // A black ring for the words, between two of gold.
    disc(0, 0, 15.3, dye(12, 7, 2))
    disc(0, 0, 14.7, bright)
    disc(0, 0, 13.7, black)
    disc(0, 0, 7.3, bright)
    disc(0, 0, 6.4, dye(6, 9, 20))
    starred(0, 0.3, 5.7, 0.42, dye(27, 25, 18))
    c.font = plain
    c.fillStyle = bright
    bent('DEPUTY', 0, 8.7, 2.25, 3.7)
    bent('SHERIFF', 0, -12.5, 2.2, 3.7)
    for (const s of [-1, 1]) starred(s * 10.5, 0.2, 1.5, 0.42, bright)
    c.restore()
  }
  ground(insigniaCells.countyPatch, dye(2, 2, 3))
  // A ribbon of blue, white and red from side to side behind it.
  const wave = (x: number) => 2.6 * Math.sin(x * 0.115) * Math.sign(x) + 0.05 * Math.abs(x)
  for (const [from, to, colour] of [[-1.2, 20.4, old], [0, 6.8, dye(5, 8, 20)], [6.8, 12.6, dye(25, 25, 25)], [12.6, 19.2, dye(24, 4, 5)]] as const) {
    c.beginPath()
    for (let x = -54; x <= 54; x += 2) c.lineTo(x, from + wave(x))
    for (let x = 54; x >= -54; x -= 2) c.lineTo(x, to + wave(x))
    c.closePath()
    paint(colour)
  }
  for (const s of [-1, 1]) for (const x of [25, 32, 39]) starred(s * x, 3.6 + wave(x), 2.3, 0.42, white)
  sheriff(10.6, 0.96, black, 0.7)
  c.font = plain
  c.fillStyle = dye(26, 19, 8)
  bent('SHERIFF', 8, 43.2, 1.46, 13)
  c.fillStyle = white
  bent('COUNTY', 8, 32.2, 1.12, 7.2)
  word('TEXAS', 0, 46.4, 27, 8)

  // The same star in cloth on the chest, cut out by being all there is there.
  ground(insigniaCells.countyBadge)
  sheriff(2.6, 1, dye(2, 2, 2), 1.6)

  // Red, green and blue in five bits each, and one for whether anything is there.
  // The smaller levels are made here as well: no graphics card shrinks this kind
  // itself, and the browser would do it on the processor and say so.
  const five = (v: number) => Math.round((v * 31) / 255),
    levels: { data: Uint16Array<ArrayBuffer>; width: number; height: number }[] = []
  let from: ArrayLike<number> = c.getImageData(0, 0, wide, tall).data
  for (let w = wide, h = tall; ; ) {
    const data = new Uint16Array(w * h)
    for (let i = 0; i < data.length; i++) if (from[i * 4 + 3] > 127) data[i] = (five(from[i * 4]) << 11) | (five(from[i * 4 + 1]) << 6) | (five(from[i * 4 + 2]) << 1) | 1
    levels.push({ data, width: w, height: h })
    if (w === 1 && h === 1) break
    const [W, H] = [Math.max(1, w >> 1), Math.max(1, h >> 1)],
      less = new Uint8ClampedArray(W * H * 4)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        // The mean of four, in which what is empty has no colour to give.
        const mean = [0, 0, 0, 0]
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const q = 4 * (Math.min(h - 1, 2 * y + j) * w + Math.min(w - 1, 2 * x + i))
          for (let k = 0; k < 3; k++) mean[k] += from[q + k] * from[q + 3]
          mean[3] += from[q + 3]
        }
        for (let k = 0; k < 3; k++) less[4 * (y * W + x) + k] = mean[k] / (mean[3] || 1)
        less[4 * (y * W + x) + 3] = mean[3] / 4
      }
    ;[from, w, h] = [less, W, H]
  }
  const map = new T.DataTexture(levels[0].data, wide, tall, T.RGBAFormat, T.UnsignedShort5551Type)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.mipmaps = levels
  map.anisotropy = 4
  map.needsUpdate = true
  insignia.value = dropAfterUpload(map)
}
