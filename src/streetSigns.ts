import * as T from 'three'
import register from './data/blades.json'
import type { Batch, V } from './mesh'
import type { World, Point } from './world'
import type { City } from './city'
import { inLane } from './clearance'

const columns = 8,
  rows = Math.ceil(register.names.length / columns)
const W = 192,
  H = 52
const paper = '#faf9ed',
  ink = '#172224'
function paint(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, canvas.width, canvas.height)
  register.names.forEach((name, i) => {
    c.save()
    c.translate((i % columns) * W + W / 2, Math.floor(i / columns) * H + H / 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const rectangle = (w: number, h: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.roundRect(-w / 2, -h / 2, w, h, 4)
      c.fill()
    }
    const text = (word: string, size: number, width: number, y: number, color: string) => {
      c.font = '700 ' + size + 'px "Barlow Condensed", sans-serif'
      c.fillStyle = color
      c.fillText(word, 0, y, width)
    }
    if (i >= 5) {
      rectangle(188, 48, '#125949')
      c.strokeStyle = paper
      c.lineWidth = 1.5
      c.strokeRect(-91, -21, 182, 42)
      const label = name.toLowerCase().replace(/\b[a-z]/g, (l) => l.toUpperCase())
      text(label, 34, 171, 1, paper)
    } else if (i === 0) {
      for (const [r, color] of [
        [25, '#9c2722'],
        [23, paper],
        [21, '#ad2922'],
      ] as const) {
        c.beginPath()
        for (let k = 0; k < 8; k++) {
          const angle = ((k + 0.5) * Math.PI) / 4
          c.lineTo(r * Math.cos(angle), r * Math.sin(angle))
        }
        c.fillStyle = color
        c.closePath()
        c.fill()
      }
      text('STOP', 17, 34, 1, paper)
    } else if (i === 1 || i === 2) {
      rectangle(144, 48, paper)
      rectangle(140, 44, ink)
      c.save()
      if (i === 1) c.scale(-1, 1)
      c.beginPath()
      c.moveTo(-65, -13)
      for (const [x, y] of [
        [40, -13],
        [40, -20],
        [65, 0],
        [40, 20],
        [40, 13],
        [-65, 13],
      ])
        c.lineTo(x, y)
      c.fillStyle = paper
      c.fill()
      c.restore()
      c.translate(i === 1 ? 11 : -11, 0)
      text('ONE WAY', 24, 96, 1, ink)
    } else {
      rectangle(34, 48, paper)
      if (i === 3) {
        text('P', 25, 19, -6, ink)
        c.strokeStyle = '#be352b'
        c.lineWidth = 3
        c.beginPath()
        c.arc(0, -5, 12, 0, Math.PI * 2)
        c.moveTo(-8, -14)
        c.lineTo(8, 4)
        c.stroke()
        text('NO PARKING', 8, 30, 15, '#a52620')
      } else {
        c.fillStyle = '#265796'
        c.fillRect(-15, -9, 30, 30)
        text('RESERVED', 9, 31, -15, '#18614e')
        c.strokeStyle = paper
        c.lineWidth = 2.5
        c.beginPath()
        c.arc(-3, 10, 7, -0.2, 4.45)
        c.moveTo(-5, -2)
        c.lineTo(-3, 7)
        c.lineTo(5, 7)
        c.lineTo(9, 14)
        c.lineTo(12, 13)
        c.stroke()
        c.beginPath()
        c.arc(-5, -4, 2.8, 0, Math.PI * 2)
        c.fillStyle = paper
        c.fill()
      }
    }
    c.restore()
  })
}
let material: T.MeshLambertMaterial | undefined
export function signFinish() {
  if (!material) {
    const canvas = document.createElement('canvas')
    canvas.width = W * columns
    canvas.height = H * rows
    paint(canvas)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    material = new T.MeshLambertMaterial({ map, alphaTest: 0.47 })
    void document.fonts.load('700 34px "Barlow Condensed"').then(() => {
      paint(canvas)
      map.needsUpdate = true
    })
  }
  return material
}

// Keep only field observations that still clear the playable road surfaces,
// walls, entries and previously placed trunks. Do not shift rejected points
// to another corner or copy inventory metadata into the game.
export function signsFor(w: World, city: City, occupied: Point[] = []) {
  if (w.terrain.step !== 10 || !w.buildings.some((b) => b.id === '505265')) return []
  const nearby = new Map<number, Point[]>()
  const cell = (x: number, z: number) => Math.floor(x / 5) * 4096 + Math.floor(z / 5)
  const add = (point: Point) => {
    const key = cell(...point)
    if (!nearby.has(key)) nearby.set(key, [])
    nearby.get(key)!.push(point)
  }
  for (const p of w.trees ?? []) add(p)
  for (const p of occupied) add(p)
  const result: number[][] = []
  for (const row of register.points) {
    const [x, z] = row
    if (inLane(w, x, z) || city.blocked(x, z, 0.41) || city.wet(x, z)) continue
    let clear = true
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (
          nearby.get(cell(x, z) + 4096 * i + j)?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.78 ** 2)
        )
          clear = false
      }
    if (!clear) continue
    add([x, z])
    result.push(row)
  }
  return result
}

export function roadside(
  row: number[],
  solid: Batch,
  signs: Batch,
  ground: (x: number, z: number) => number
) {
  const [x, z] = row
  let y = ground(x, z) + 0.12
  const tall = row[2] >= 5
  const height = tall ? 3.72 : 2.73
  solid.cyl(
    tall ? 0x445153 : 0x999c94,
    x,
    y + height / 2 - 0.19,
    z,
    tall ? 0.048 : 0.034,
    height + 0.45,
    0,
    0,
    6
  )
  if (tall) solid.cyl(0x535954, x, y - 0.013, z, 0.086, 0.607, 0, 0, 7)
  y += height
  for (let k = 2; k < row.length; k += 2) {
    const i = row[k],
      angle = row[k + 1]
    const blade = i >= 5,
      arrow = i === 1 || i === 2
    const w = blade
      ? Math.min(2.22, 1.04 + 0.073 * register.names[i].length)
      : arrow
        ? 0.915
        : i === 0
          ? 0.762
          : 0.381
    const h = blade ? 0.42 : arrow ? 0.305 : i === 0 ? 0.762 : 0.534
    y -= h / 2
    const u = Math.cos(angle),
      v = Math.sin(angle)
    // Normal to the front is (sin a,0,-cos a), measured clockwise from north.
    const at = (s: number, t: number, d: number): V => [x - u * s + v * d, y + t, z - v * s - u * d]
    const width = blade ? 188 : arrow ? 144 : i === 0 ? 48 : 34
    const dx = (i % columns) * W + W / 2,
      dy = Math.floor(i / columns) * H + H / 2
    const l = (dx - width / 2) / (W * columns),
      r = (dx + width / 2) / (W * columns)
    const b = 1 - (dy + 24) / (H * rows),
      t = 1 - (dy - 24) / (H * rows)
    const a = w / 2,
      c = h / 2
    if (blade) {
      solid.box(0x596a60, x, y, z, w - 0.012, h - 0.012, 0.105, -angle)
    } else if (i === 0) {
      const start = solid.pos.length / 3
      for (let j = 0; j < 8; j++) {
        const rad = ((j + 0.5) * Math.PI) / 4
        solid.vertex(...at(a * Math.cos(rad), c * Math.sin(rad), 0.044), 0x969c97)
      }
      for (let j = 1; j < 7; j++) solid.idx.push(start, start + j + 1, start + j)
    } else solid.box(0x8f9796, ...at(0, 0, 0.05), w - 0.008, h - 0.008, 0.017, -angle)
    for (const side of blade ? [1, -1] : [1]) {
      const d = 0.064 * side
      signs.quad(
        at(-a * side, -c, d),
        at(a * side, -c, d),
        at(a * side, c, d),
        at(-a * side, c, d),
        0xffffff
      )
      signs.uv.splice(-8, 8, l, b, r, b, r, t, l, t)
    }
    y -= h / 2 + 0.055
  }
}
