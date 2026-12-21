import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const scarbroughId = '569132',
  coloradoSixthId = '699591'
export function isFifthWest(id: string) {
  return id === scarbroughId || id === coloradoSixthId
}
type Plate = [Point[], number | null, number]

function cut(a: Point, b: Point, v: number): Point {
  const va = inAvenue(...a)[1],
    vb = inAvenue(...b)[1]
  const t = (v - va) / (vb - va)
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}
function box(u: number, v: number, U: number, V: number, base: number, top: number): Plate {
  return [[avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], base, top]
}

// Break the single street outline at the flight's changes of level. The
// front tab at Yaring's covers a walk under the shop canopy. Every return
// reuses its neighbor's edge so the mesh can omit concealed party walls.
function congress(p: Point[]): Plate[] {
  const west = (v: number) => cut(p[10], p[11], v)
  const a = west(812.6),
    b = west(819.22),
    c = west(842.48),
    d = west(857.79),
    e = west(864.83)
  const A = cut(p[5], p[4], 812.6),
    B = cut(p[5], p[4], 819.22),
    E = cut(p[1], p[0], 864.83)
  const s = avenue(-67.1, 842.48),
    t = avenue(-67.1, 857.79)
  return [
    [[A, ...p.slice(5, 11), a], null, 51.58],
    [[B, A, a, b], null, 33.09],
    [[p[4], B, b, c, s], null, 34.44],
    [[p[1], p[4], s, t], null, 28.44],
    [[t, s, c, d], null, 32.17],
    [[E, p[1], t, d, e], null, 28.31],
    [[p[0], E, e, p[11]], null, 28.78],
    [[p[1], p[2], p[3], p[4]], 22.31, 22.61],
    box(-102.34, 802.85, -97.23, 809.12, 51.58, 57.04),
    box(-81.67, 802.32, -72.42, 808.47, 51.58, 55.38),
    box(-69.82, 801.87, -65.29, 805.36, 51.58, 53.37),
    box(-85.77, 834.63, -73.11, 842.35, 34.44, 37.92),
    box(-101.85, 827.46, -98.34, 833.04, 34.44, 38.95),
    box(-80.66, 819.44, -76.21, 834.3, 34.44, 36.65),
    box(-81.9, 842.58, -73.37, 846.25, 32.17, 35.39),
    box(-93.74, 857.85, -77.31, 860.48, 28.31, 32.06),
    box(-89.61, 865.95, -85.44, 870.12, 28.78, 31.52),
  ]
}
function colorado(p: Point[]): Plate[] {
  const a = cut(p[2], p[3], 843.44),
    b = cut(p[19], p[18], 837.78)
  const c = avenue(-128.46, 837.78),
    d = avenue(-128.46, 843.44),
    e = avenue(-128.46, 851.16),
    f = avenue(-128.46, 864.75)
  // The low southwest restaurant postdates the flight. Its upper glazed
  // hall and approximate court are fitted to the completed elevations.
  const w = avenue(-144.3, 864.75),
    W = avenue(-144.3, 871.11)
  const u = avenue(-133.01, 864.75),
    U = avenue(-133.01, 871.11)
  return [
    [[p[0], p[1], p[2], a, d, c], null, 39.15],
    [[p[19], p[0], c, b], null, 33.86],
    [[a, p[3], p[4], w, u, f, e, d], null, 42.3],
    [[b, c, d, e, p[18]], null, 40.18],
    [[p[17], p[18], e, f, p[11], ...p.slice(12, 17)], null, 23.46],
    [[p[4], ...p.slice(5, 12), f, u, U, W, w], null, 24.16],
    [[w, W, U, u], null, 19.58],
    box(-154.23, 802.37, -150.49, 808.41, 39.15, 42.18),
    box(-134.56, 841.57, -123.99, 846.34, 39.15, 47.98),
    box(-125.37, 846.5, -121.63, 850.82, 40.18, 44.39),
    box(-126.62, 851.26, -123.87, 857.95, 23.46, 28.12),
    box(-114.12, 851.59, -110.56, 859.95, 23.46, 28.17),
    box(-125.16, 866.89, -121.47, 873.03, 23.46, 26.73),
    box(-157.6, 871.18, -135.03, 876.07, 24.16, 27.95),
  ]
}
export function fifthWestPlates(b: Building): Plate[] {
  if (b.id === scarbroughId) return congress(b.p)
  if (b.id === coloradoSixthId) return colorado(b.p)
  return []
}
