import type { Point } from './world'
import type { Batch } from './mesh'
import { boxOf } from './eastAvenuePlan'
import { siteFrame } from './siteFrame'
import { area, tint } from './uptownKit'
import { hasStair, within } from './uptownPlan'

// Garages whose top deck lies open to the sky, from the City's aerial
// photograph of January 2025. Rows of bays follow the longest side, as they do
// in all of them; the number of rows is worked out from the width. A list
// names the levels (metres above the first corner of the outline) that hold
// cars where the rest of the building has an ordinary roof.
const all = null
const open: Record<string, number[] | null> = {
  119940: [15.3], 185025: [1.5], 257277: [15.3, 16.1], 257608: all, 334134: all, 462975: all, 463006: [3.1], 463679: all, 465421: [16.3],
  465688: all, 485242: all, 485847: all, 486277: [20.9], 502598: all, 502881: all, 503847: [19.9], 504039: all, 504334: [5.1], 505683: [13.2, 15],
  507448: all, 525515: [10.4, 12.7], 527909: all, 529639: all, 529861: [12.4, 14.4], 549828: [17.3], 550724: all, 567808: all, 568174: [6.1, 10, 11.9],
  568668: [15.4], 570103: [6.4], 570316: [8.1], 570352: [16], 589099: all, 59083: all, 592310: [12, 14.4], 610779: [24.7], 611055: [12.6],
  611629: all, 612572: [27.4], 614516: all, 624194: all, 624330: all, 625277: all, 626512: [30, 31.6], 651650: [9.5, 8], 652515: [31.3],
  653216: [15], 653987: all, 655726: all, 698178: [15.7, 17.7], 699591: [18.6], 714006: [8.5], 718803: [16.4], 719862: all, 734506: [22.3],
  735118: [23.9], 91921: all, 92941: all, 622657: all,
}
const yellow = new Set(['257608', '465421', '505683', '550724', '567808', '568150', '59083', '625277', '622657', '698178', '502598'])
export const isOpenDeck = (id: string) => Object.hasOwn(open, id)
export type Top = [Point[], number]

/** Bays, kerbs and lamps on the open decks of one building. `tops` holds every flat level drawn. */
export function parkingTops(g: Batch, id: string, tops: Top[], street: number) {
  const list = open[id]
  if (list === undefined) return
  const paint = yellow.has(id) ? 0xbfa14e : 0xd6d3c8,
    lamps = !hasStair(id)
  const size = (p: Point[]) => Math.abs(area(p)) / 2,
    done: Top[] = []
  // The largest first: rings of one height may lie on one another.
  for (const [ring, y] of [...tops].sort((a, b) => size(b[0]) - size(a[0]))) {
    if (size(ring) < 300 || (list && !list.some((h) => Math.abs(y - street - h) < 0.35))) continue
    const over = [...tops.filter(([, Y]) => Y > y + 0.3), ...done.filter(([, Y]) => Math.abs(Y - y) < 0.3)].map(([p]) => p),
      taken = [...(id === courts.id ? [courts.ground] : []), ...(id === shades.id ? shades.closed : [])],
      free = (x: number, z: number) => within(x, z, ring) && !over.some((p) => within(x, z, p)) && !taken.some((p) => within(x, z, p))
    rows(g, ring, y, free, paint, lamps)
    done.push([ring, y])
  }
  if (id === courts.id) pickleball(g, tops)
  if (id === shades.id) solar(g, tops)
}
const bay = 2.75,
  deep = 5.4
function rows(g: Batch, ring: Point[], y: number, free: (x: number, z: number) => boolean, paint: number, lamps: boolean) {
  const { f, l, w } = boxOf(ring),
    n = Math.max(1, Math.round((w * 2) / 18.3)),
    module = (w * 2) / n,
    up = y + 0.05
  const mark = (u: number, v: number, U: number, V: number) => {
    const p = (a: number, b: number): [number, number, number] => {
      const [x, z] = f.point(a, b)
      return [x, up, z]
    }
    g.quad(p(u, V), p(U, V), p(U, v), p(u, v), paint)
  }
  const clear = (u: number, v: number) => free(...f.point(u, v))
  for (let k = 0; k <= n; k++) {
    const spine = -w + k * module,
      inner = k > 0 && k < n,
      reach = inner ? l - 7 : l - 1.2
    for (const side of [-1, 1]) {
      if ((k === 0 && side < 0) || (k === n && side > 0)) continue
      const a = spine + side * (inner ? 0.25 : 0.6),
        b = a + side * deep
      for (let u = -reach; u <= reach; u += bay) {
        if (![a, (a + b) / 2, b].every((v) => clear(u - 0.2, v) && clear(u + 0.2, v))) continue
        mark(u - 0.06, Math.min(a, b), u + 0.06, Math.max(a, b))
      }
    }
    if (!inner) continue
    // A kerb down the middle, with lamps where no stair brings anybody up.
    for (let u = -reach; u < reach - 5; u += 5.5) {
      const [x, z] = f.point(u + 2.75, spine)
      if (![0.1, 2.75, 5.4].every((d) => clear(u + d, spine))) continue
      g.box(0x8f8b83, x, y + 0.09, z, 5.5, 0.18, 0.3, -f.angle)
      if (!lamps || Math.round((u + reach) / 5.5) % 4 !== 1) continue
      g.box(0x4b4e4e, x, y + 2.8, z, 0.14, 5.4, 0.14, -f.angle)
      g.box(0x3b3e3e, x, y + 5.5, z, 0.3, 0.12, 1.9, -f.angle)
    }
  }
}
const topAt = (tops: Top[], [x, z]: Point) => tops.reduce((y, [p, Y]) => (Y > y && within(x, z, p) ? Y : y), -Infinity)

// Six pickleball courts and a small black football pitch on State Garage N.
const court = siteFrame([-846.38, 836.15], 1.8833)
const courts = { id: '505683', ground: court.rect(-33.4, -19.4, 4.8, 22.6) }
function pickleball(g: Batch, tops: Top[]) {
  type Paint = [number, number, number, number, number]
  // Colours lie side by side, not on one another: thin layers flicker from the air.
  const quilt = (paints: Paint[], y: number) => {
    const cut = (i: number, j: number) => [...new Set(paints.flatMap((p) => [p[i], p[j]]))].sort((a, b) => a - b)
    const us = cut(1, 3),
      vs = cut(2, 4)
    const at = (a: number, b: number): [number, number, number] => {
      const [x, z] = court.point(a, b)
      return [x, y + 0.06, z]
    }
    for (let j = 0; j + 1 < vs.length; j++) {
      const v = (vs[j] + vs[j + 1]) / 2
      const colour = (i: number) => paints.reduce<number | undefined>((c, [own, u, a, U, b]) => (us[i] < U - 0.001 && us[i + 1] > u + 0.001 && v > a && v < b ? own : c), undefined)
      for (let i = 0, k = 0; i + 1 < us.length; i = k) {
        const c = colour(i)
        for (k = i + 1; k + 1 < us.length && colour(k) === c; k++);
        if (c !== undefined) g.quad(at(us[i], vs[j + 1]), at(us[k], vs[j + 1]), at(us[k], vs[j]), at(us[i], vs[j]), c)
      }
    }
  }
  for (const [v0, v1, net] of [
    [-18.9, 0.8, -8.5],
    [2, 21.7, 11.8],
  ]) {
    const y = topAt(tops, court.point(-15, (v0 + v1) / 2))
    if (!Number.isFinite(y)) return
    const paints: Paint[] = [
      [0x7d828c, -32.7, v0, 4.2, v1],
      [0x3f7f55, -21.3, v0, -18.7, v1],
      [0x3f7f55, -9.1, v0, -5.6, v1],
    ]
    for (const u of [-26.2, -14.1, -0.5]) {
      paints.push([0xd8d9dc, u - 3.1, net - 6.8, u + 3.1, net + 6.8], [0x353c78, u - 3, net - 6.7, u + 3, net + 6.7], [0x4356a4, u - 3, net - 2.13, u + 3, net + 2.13])
      paints.push([0xd8d9dc, u - 0.04, net - 6.7, u + 0.04, net - 2.13], [0xd8d9dc, u - 0.04, net + 2.13, u + 0.04, net + 6.7])
      const [x, z] = court.point(u, net)
      g.box(0x2a2d30, x, y + 0.45, z, 6.6, 0.8, 0.04, -court.angle)
      g.box(0xdedfdc, x, y + 0.88, z, 6.6, 0.07, 0.06, -court.angle)
    }
    quilt(paints, y)
  }
  const y = topAt(tops, court.point(25, 31))
  if (!Number.isFinite(y)) return
  const line = 0xc9cac6
  quilt([
    [0x26282b, 10.8, 22.4, 38.2, 40.3],
    [line, 13.6, 23.8, 37.9, 23.92],
    [line, 13.6, 38.9, 37.9, 39.02],
    [line, 13.6, 23.8, 13.72, 39],
    [line, 37.78, 23.8, 37.9, 39],
    [line, 25.7, 23.8, 25.82, 39],
  ], y)
  for (const v of [23.6, 39.2]) {
    const [x, z] = court.point(25.75, v)
    g.box(0x33373a, x, y + 0.55, z, 24.4, 1.05, 0.08, -court.angle)
  }
}

// Rows of solar panels over the top deck of a garage on South Congress.
const roof = siteFrame([-1013.29, 2759.34], -2.8252)
const shades = { id: '622657', closed: [roof.rect(-21.5, 12.6, 22.5, 38)] }
function solar(g: Batch, tops: Top[]) {
  const y = topAt(tops, roof.point(0, -10))
  if (!Number.isFinite(y)) return
  const row = (u: number, U: number, v: number) => {
    const p = (a: number, b: number, h: number): [number, number, number] => {
      const [x, z] = roof.point(a, b)
      return [x, y + h, z]
    }
    const lift = 3.3
    for (const [a, b, c, d] of [
      [v, v + 2, lift + 0.36, lift + 0.18],
      [v + 2.06, v + 4.06, lift + 0.18, lift],
    ]) {
      g.quad(p(u, b, d), p(U, b, d), p(U, a, c), p(u, a, c), 0x2b3140)
      g.quad(p(u, a, c - 0.05), p(U, a, c - 0.05), p(U, b, d - 0.05), p(u, b, d - 0.05), 0x7b7e82)
    }
    for (let k = 0, n = Math.max(1, Math.round((U - u) / 7)); k <= n; k++) {
      const [x, z] = roof.point(u + 0.4 + ((U - u - 0.8) * k) / n, v + 2)
      g.box(tint(0x8c9092, 0.9), x, y + lift / 2, z, 0.16, lift, 0.16, -roof.angle)
    }
  }
  for (const v of [-21.4, -16, -10.5, -5]) row(-7.1, 7.4, v)
  for (const v of [-31.6, -26.9, -21.4, -16, -10.5, -5]) {
    row(-19.7, -13.4, v)
    row(12.9, 19.2, v)
  }
}
