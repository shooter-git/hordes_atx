import { avenue } from './avenuePlan'
import { wall } from './frontage'
import { paymentPanel } from './grangerStreet'
import type { Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import type { Batch } from './mesh'
import type { Point } from './world'

// Signs 757625–28 are two pairs of opposing faces. The route signs
// 757622–24 share one pole. 757619 and 757630 use existing supports.
export const earlePosts = [avenue(-431.4, 114.0), avenue(-461.5, 113.7), avenue(-421.6, 114.4)]
export const earlePanels: Point[] = [
  [-422.2, -13.5],
  [-492.8, -36.4],
]
const green = 0x145841,
  white = 0xe5e5d9
export function earleStreet(g: Batch, ground: Ground) {
  const a = (3 * Math.PI) / 4
  for (const [i, p] of earlePosts.entries()) {
    const [x, z] = p,
      y = ground(x, z) + 0.12
    g.cyl(0x939990, x, y + 1.36, z, 0.034, 3.06, 0, 0, 7)
    if (i < 2) {
      for (const heading of [a, a + Math.PI]) paymentPanel(g, p, y + 2.56, heading, 0, true)
      continue
    }
    const f = wall(g, p, [x - Math.cos(a), z - Math.sin(a)], y)
    const board = (h: number, w: number, height: number) => {
      f.box(0xa7a8a5, 0, h, 0.043, w, height, 0.017)
      f.plate(white, 0, h, 0.054, w - 0.01, height - 0.01)
      f.plate(green, 0, h, 0.057, w - 0.029, height - 0.029)
    }
    board(2.61, 0.61, 0.46)
    lettering(f, 'BIKE', 0, 2.69, 0.061, 0.099, white)
    lettering(f, 'ROUTE', 0, 2.54, 0.061, 0.099, white)
    for (const [i, route] of ['48', '33'].entries()) {
      const h = 2.22 - 0.27 * i
      board(h, 0.52, 0.234)
      lettering(f, route, -0.075, h, 0.061, 0.143, white)
      const point = (s: number, t: number) =>
        i ? f.at(0.13 + t, h + s, 0.063) : f.at(0.13 + s, h + t, 0.063)
      g.quad(
        point(-0.012, -0.068),
        point(0.012, -0.068),
        point(0.012, 0.021),
        point(-0.012, 0.021),
        white
      )
      const k = g.pos.length / 3
      for (const [s, t] of [
        [0, 0.076],
        [0.053, 0.005],
        [-0.053, 0.005],
      ])
        g.vertex(...point(s, t), white)
      g.idx.push(k, k + 1, k + 2)
    }
  }
  for (const [i, p] of earlePanels.entries()) paymentPanel(g, p, ground(...p) + 2.026, a, i ? -1 : 1)
}
