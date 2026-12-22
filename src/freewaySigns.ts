import { dropAfterUpload } from './device'
import * as T from 'three'
import { gantries, type Point3 } from './freewayPlan'
import { freewayDecks, freewayFloor } from './freeway'
import type { Road } from './world'

let heights: { at: Point3; right: [number, number]; text: string }[] | undefined
let streets: Road[] = []
export const signStreets = (roads: Road[]) => (streets = roads)
/** The headroom painted over each street that passes under the freeway. */
export function clearances() {
  if (heights) return heights
  heights = []
  for (const r of streets) {
    if (r.foot || !r.name || /\b35\b/.test(r.name) || r.w < 8) continue
    for (let i = 1; i < r.p.length; i++) {
      const [a, b] = [r.p[i - 1], r.p[i]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (Math.max(a[0], b[0]) < 100 || Math.min(a[0], b[0]) > 1700) continue
      const over = (t: number) => {
        const x = a[0] + ((b[0] - a[0]) * t) / l,
          z = a[1] + ((b[1] - a[1]) * t) / l
        return freewayDecks(x, z).find((d) => d.deck.freeway && d.y - (freewayFloor(x, z) ?? 99) > 3.5)
      }
      for (let t = 0.5; t < l; t += 0.5) {
        const was = over(t - 0.5),
          is = over(t)
        if (!!was === !!is) continue
        const go = is ? 1 : -1,
          ux = ((b[0] - a[0]) / l) * go,
          uz = ((b[1] - a[1]) / l) * go,
          e = t - (go > 0 ? 0.55 : -0.05)
        const x = a[0] + (b[0] - a[0]) * (e / l),
          z = a[1] + (b[1] - a[1]) * (e / l),
          d = (is ?? was)!
        const floor = freewayFloor(x, z)
        if (floor === undefined) continue
        const feet = (d.y - d.deck.depth - floor) * 3.28084 - 0.25
        if (feet > 17) continue
        const text = `CLEARANCE ${Math.floor(feet)} FT ${Math.floor((feet % 1) * 12)} IN`
        heights.push({
          at: [x + uz * -2.4, d.y - d.deck.depth * 0.5, z + ux * 2.4],
          right: [-uz, ux],
          text,
        })
      }
    }
  }
  return heights
}

// Plain lettering for the overhead panels and the headroom signs: place names
// and directions only, no shields or logos.
const across = 4,
  cell = [256, 128]
let cells: Map<string, [number, number, number, number]> | undefined
/** Where each text lies on the sheet: left, top, right, bottom. */
export function signCells() {
  if (cells) return cells
  const texts = [
    ...new Set([
      ...gantries.flatMap((g) => g.panels.map((p) => p.text.join('|'))),
      ...clearances().map((c) => c.text),
    ]),
  ]
  cells = new Map()
  let n = 0
  const rows = Math.ceil(texts.length / across)
  for (const t of texts) {
    const x = n % across,
      y = Math.floor(n / across),
      tall = t.startsWith('CLEARANCE') ? 0.5 : 1
    const e = 0.004
    cells.set(t, [x / across + e, y / rows + e, (x + 1) / across - e, (y + tall) / rows - e])
    n++
  }
  return cells
}
let material: T.MeshLambertMaterial | undefined
export function freewaySigns() {
  if (material) return material
  const list = [...signCells().keys()],
    rows = Math.ceil(list.length / across)
  const canvas = document.createElement('canvas')
  canvas.width = across * cell[0]
  canvas.height = rows * cell[1]
  const map = new T.CanvasTexture(canvas)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const draw = () => {
    const c = canvas.getContext('2d')!
    list.forEach((text, i) => {
      const x = (i % across) * cell[0],
        y = Math.floor(i / across) * cell[1],
        low = text.startsWith('CLEARANCE'),
        h = low ? cell[1] / 2 : cell[1]
      c.fillStyle = low ? '#d2a62b' : '#1b5a3a'
      c.fillRect(x, y, cell[0], h)
      c.strokeStyle = low ? '#1d1a14' : '#e4e6dc'
      c.lineWidth = 3
      c.strokeRect(x + 5, y + 5, cell[0] - 10, h - 10)
      c.fillStyle = low ? '#1d1a14' : '#eceee4'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const lines = text.split('|'),
        size = low ? 30 : Math.min(44, 98 / lines.length)
      lines.forEach((line, k) => {
        c.font = `600 ${size}px "Barlow Condensed", sans-serif`
        c.fillText(
          line,
          x + cell[0] / 2,
          y +
            (h * (k + 0.5 + 0.25 * (lines.length > 1 ? 0.4 : 0))) /
              (lines.length + (lines.length > 1 ? 0.2 : 0)),
          cell[0] - 30
        )
      })
      // Weather: runs from the top edge and a few scrapes.
      for (let k = 0; k < 14; k++) {
        const u = ((i * 71 + k * 37) % 97) / 97
        c.fillStyle = 'rgba(38,34,26,.09)'
        c.fillRect(x + u * cell[0], y, 2 + (k % 3), h * (0.3 + 0.6 * (((k * 53) % 31) / 31)))
      }
    })
    map.needsUpdate = true
  }
  draw()
  void document.fonts.load('600 44px "Barlow Condensed"').then(() => {
    draw()
    dropAfterUpload(map)
  })
  return (material = new T.MeshLambertMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.06,
  }))
}
