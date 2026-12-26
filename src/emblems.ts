import * as T from 'three'
import { dropAfterUpload } from './device'

// The campus police's shoulder patch and badge, words and all. The force is
// invented, and its emblems are nobody's (docs/infected.md): a hall with columns
// in a round, and a star. Each colour on either is a mix of four, which
// src/actorLight.ts holds, so two channels do: 87 kB with the smaller levels.
export const emblems = { value: null as T.Texture | null }
export const emblemSheet = { wide: 128, tall: 256 }
/** Where the middle of each stands on the sheet, and its texels to the metre. */
export const emblemCells = {
  patch: { x: 64, y: 76, across: 1488, down: 1488 },
  // On rows of its own in every level that is ever seen, or its colours would run into the patch.
  badge: { x: 64, y: 208, across: 2400, down: 1490 },
}
// Two that touch most often differ in one channel: between any others a third shows.
const thread = { navy: '#000', gold: '#f00', orange: '#0f0', white: '#ff0' }
const metal = { bright: '#000', blue: '#f00', dull: '#0f0', gold: '#ff0' }

type Cell = { x: number; y: number; across: number; down: number }
/** What every emblem is drawn with, here and in src/insignia.ts. */
export function pen(c: CanvasRenderingContext2D) {
  c.textAlign = 'center'
  // From here on in millimetres from the middle, down the sheet.
  const cell = ({ x, y, across, down }: Cell) => c.setTransform(across / 1000, 0, 0, down / 1000, x, y)
  // A word made to fit, so any font will do: its middle, its foot, its size.
  const word = (text: string, x: number, y: number, w: number, h: number) => {
    c.save()
    c.translate(x, y)
    c.scale(w / c.measureText(text).width, h / c.measureText('E').actualBoundingBoxAscent)
    c.fillText(text, 0, 0)
    c.restore()
  }
  // Round a circle about (0, y), over `span` of its turn; a radius below 0 hangs it from the foot.
  const bent = (text: string, y: number, radius: number, span: number, h: number) => {
    const each = [...text].map((l) => c.measureText(l).width + 6),
      all = each.reduce((a, b) => a + b)
    let gone = 0
    ;[...text].forEach((l, i) => {
      c.save()
      c.translate(0, y)
      c.rotate(((gone + each[i] / 2) / all - 0.5) * span * Math.sign(radius))
      word(l, 0, -radius, ((each[i] - 6) / all) * span * Math.abs(radius + (radius > 0 ? h / 2 : 0)), h)
      c.restore()
      gone += each[i]
    })
  }
  const disc = (x: number, y: number, r: number, colour: string) => {
    c.fillStyle = colour
    c.beginPath()
    c.arc(x, y, r, 0, 7)
    c.fill()
  }
  const star = (x: number, y: number, r: number, colour: string) => {
    c.fillStyle = colour
    c.beginPath()
    for (let i = 0; i < 10; i++) c.lineTo(x + Math.sin((i * Math.PI) / 5) * r * (i % 2 ? 0.4 : 1), y - Math.cos((i * Math.PI) / 5) * r * (i % 2 ? 0.4 : 1))
    c.fill()
  }
  return { cell, word, bent, disc, star }
}

/** Draw both, once, before anyone wears them. */
export async function drawEmblems() {
  if (emblems.value) return
  const face = '700 100px "Barlow Condensed"'
  await document.fonts?.load(face).catch(() => [])
  const canvas = document.createElement('canvas')
  canvas.width = emblemSheet.wide
  canvas.height = emblemSheet.tall
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return
  c.font = face + ', sans-serif'
  c.fillStyle = thread.navy
  c.fillRect(0, 0, canvas.width, canvas.height)
  const { cell, word, bent, disc, star } = pen(c)

  // A hall seen from the front: a gable on columns, on two steps.
  const hall = (y: number, k: number, columns: number, colour: string) => {
    c.save()
    c.translate(0, y)
    c.scale(k, k)
    c.fillStyle = colour
    c.beginPath()
    for (const [u, v] of [[0, -14.5], [17, -5.6], [17, -4.2], [-17, -4.2], [-17, -5.6]]) c.lineTo(u, v)
    c.fill()
    for (let i = 0; i < columns; i++) c.fillRect((26 * i) / (columns - 1) - 13 - 13 / columns / 1.5, -2.8, 26 / columns / 1.5, 12)
    c.fillRect(-16, 10.4, 32, 2.2)
    c.fillRect(-18.6, 13.8, 37.2, 2.4)
    c.restore()
  }

  cell(emblemCells.patch)
  disc(0, -8.6, 23.4, thread.white)
  disc(0, -8.6, 21.2, thread.orange)
  hall(-10, 0.98, 5, thread.white)
  star(0, -16.9, 2.7, thread.orange)
  // A branch each side of it, leaf by leaf.
  c.fillStyle = thread.orange
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++)
      for (const lean of [-0.55, 0.5]) {
        const a = 2.56 - i * 0.2
        c.save()
        c.translate(s * Math.sin(a) * 30, -8.6 - Math.cos(a) * 30)
        c.scale(s, 1)
        c.rotate(a + lean)
        c.beginPath()
        for (const [u, v] of [[0.6, 0], [-2, -1.7], [-5, -1.4], [-8, 0], [-5, 1.4], [-2, 1.7]]) c.lineTo(u, v)
        c.fill()
        c.restore()
      }
  c.fillStyle = thread.gold
  bent('POLICE', -2.6, 34.6, 1.62, 10.4)
  word('UNIVERSITY', 0, 36, 74, 10.6)
  star(0, 45.2, 4.2, thread.gold)
  for (const s of [-1, 1]) c.fillRect(s > 0 ? 7 : -17, 41, 10, 1.6)

  cell(emblemCells.badge)
  // A pointed oval of two arcs, `less` inside the edge the shader cuts.
  const lens = (less: number, width: number, colour: string) => {
    const R = 33 - less,
      half = Math.acos(8 / R)
    c.strokeStyle = colour
    c.lineWidth = width
    c.beginPath()
    c.arc(-8, 0, R, -half, half)
    c.arc(8, 0, R, Math.PI - half, Math.PI + half)
    c.closePath()
    c.stroke()
  }
  // Rays from the middle, inside a plain rim with a line of blue.
  c.fillStyle = metal.dull
  c.fillRect(-26.5, -32.2, 53, 64.4)
  c.strokeStyle = metal.bright
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * Math.PI
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(Math.sin(a) * 8, Math.cos(a) * 8)
    c.lineTo(Math.sin(a) * 24, Math.cos(a) * 28)
    c.stroke()
  }
  lens(1.2, 5, metal.bright)
  lens(3.4, 0.9, metal.blue)
  // Silver behind the upper word, a star with the hall in its middle, and a
  // gold bar across it.
  c.lineWidth = 6.4
  c.strokeStyle = metal.bright
  c.beginPath()
  c.arc(0, 4, 22.6, 1.22 * Math.PI, 1.78 * Math.PI)
  c.stroke()
  star(0, 0, 16.4, metal.gold)
  disc(0, 0, 8, metal.blue)
  hall(0, 0.36, 3, metal.bright)
  c.fillStyle = metal.blue
  c.fillRect(-19.4, 11.6, 38.8, 8.6)
  c.fillStyle = metal.gold
  c.fillRect(-18.8, 12.3, 37.6, 7.2)
  star(0, 24.4, 3, metal.gold)
  c.fillStyle = metal.blue
  bent('UNIVERSITY', 4, 20.4, 1.62, 4.4)
  word('POLICE', 0, 18.3, 26, 4.8)

  const map = new T.CanvasTexture(canvas)
  map.format = T.RGFormat
  map.anisotropy = 4
  emblems.value = dropAfterUpload(map)
}
