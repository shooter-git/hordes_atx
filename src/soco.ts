import { pane, type Ground } from './brazosFacade'
import { wall } from './frontage'
import type { Batch } from './mesh'
import { probeWindows } from './windowGrid'
import { shops, socoName, socoPlates } from './socoPlan'
import type { Building } from './world'
import * as K from './southKit'
import { at, band, black, blade, box, canopy, char, cream, kit, plank, rail, sash, sashes, shell, shopBay, shopRow, sign, smoke, timber, umber, white, type Kit } from './southKit'
import { hotel, motel } from './socoMotels'
import { church, trailers } from './socoChurch'

type Plates = ReturnType<typeof socoPlates>
type Model = (k: Kit, p: Plates, b: Building) => void

// 1100 block: a two-storey cream corner store between one-storey shops.
const corner: Model = (k, p) => {
  shell(k, p[0], { c: 0xc9b08a, brick: true })
  shell(k, p[1], { c: cream, cope: 0x8d4a35 })
  shell(k, p[2], { c: 0x6f8f8a, cope: white })
  shell(k, p[3], { c: 0xcfc4ab })
  const f = K.east(k, -65, 2634.8, 2650.8)
  shopRow(k, f, 0.4, 15.6, 5, 25.6, { kind: 2, frame: 0x5b2f25, bulk: 0.5, bulkColor: 0x8d4a35, doors: [2] })
  sashes(k, f, 6, 27.6, 1.0, 1.75, { frame: white, rows: 2, sill: white })
  band(k, f, 0x8d4a35, 26.4, 0.28, 0.16)
  K.awning(k, f, 0.3, 15.7, 26.2, 1.5, [0x8d4a35, cream])
  sign(k, f, 'vintage', 8, 30.05, 0.09, 4.2, 0.72)
  const n = K.east(k, -65, 2629.9, 2634.8)
  shopRow(k, n, 0.3, 4.6, 2, 25.4, { kind: 4, doors: [1] })
  const s = K.east(k, -65.05, 2650.8, 2666.8)
  shopRow(k, s, 0.4, 15.6, 5, 25.1, { kind: 1, frame: white, doors: [1, 3], bulk: 0.35 })
  canopy(k, s, 0.2, 15.8, 25.35, 1.9, 0x355b56)
  sign(k, s, 'records', 11.6, 25.88, 0.06, 3.2, 0.62)
  sign(k, s, 'books', 4.6, 25.88, 0.06, 2.6, 0.62)
  const side = K.north(k, -92.2, -65, 2634.8)
  sashes(k, side, 7, 27.6, 1, 1.75, { frame: white, rows: 2, sill: white })
}

// 1300 South Congress: the walk-up coffee stand, its green walls, the red ball
// on the roof and a red hand-lettered wall facing James Street.
const coffee: Model = (k, p) => {
  const green = 0xa9c08a,
    dark = 0x3f6d4c
  shell(k, p[0], { c: green, curb: 0.3, cope: 0xc8482c })
  shell(k, p[1], { c: green, curb: 0.25, cope: dark })
  const [e, n, w] = [K.east(k, -64.55, 2765.9, 2772.15), K.north(k, -69.55, -64.55, 2765.9), K.west(k, -69.55, 2765.9, 2772.15)]
  for (const f of [e, n, w]) {
    plank(k, f, 0xc8482c, f.m, 26.05, 26.62, f.length, 0.03)
    plank(k, f, dark, f.m, 21.2, 22.35, f.length, 0.025)
  }
  sash(k, n, 3.7, 24.9, 1.2, 0.55, { cols: 1 })
  sash(k, n, 3.7, 25.55, 1.2, 0.4, { cols: 1 })
  sign(k, n, 'script', 2.35, 23.55, 0.03, 3.3, 1.42)
  // Order window with a rolled shutter, menu letters either side.
  shopBay(k, e, 1.5, 3.9, 24.1, { kind: 3, frame: dark, bulk: 1.05, bulkColor: dark, lights: 2 })
  e.box(0x8b938e, 2.7, 24.3, 0.16, 2.6, 0.36, 0.28)
  canopy(k, e, 0, 6.2, 24.95, 1.5, 0x5f7c58)
  sign(k, e, 'menu', 5.05, 23.3, 0.03, 1.3, 1.85)
  sign(k, e, 'coffee', 3.1, 26.3, 0.16, 4.4, 0.95, true)
  if (!k.shops && !k.signs) k.g.oval(0xb3241f, ...at(-67.2, 2768.6, 27.35), 0.95, 0.9, 0.95)
  const s = K.east(k, -65.95, 2772.15, 2781.8)
  shopRow(k, s, 0.4, 9.2, 4, 24.1, { kind: 3, frame: dark, bulk: 0.9, bulkColor: dark, doors: [0] })
  canopy(k, s, 0, 9.6, 24.7, 3.1, 0x6d7b70, 3)
  // Pavement tables under the awning.
  for (let i = 0; i < 3; i++) table(k, -63.4, 2774.2 + i * 2.6, i)
}
export function table(k: Kit, u: number, v: number, i: number) {
  if (k.shops || k.signs || !k.near) return
  const y = grade(k, u, v) + 0.15
  const red = [0xb23a2c, 0x3f6d4c, 0xd9a23a][i % 3]
  k.g.cyl(0x8f9693, ...at(u, v, y + 0.72), 0.42, 0.04, 0, 0, 10)
  k.g.cyl(0x55595a, ...at(u, v, y + 0.36), 0.035, 0.72, 0, 0, 6)
  for (const s of [-1, 1]) {
    box(k, red, u + s * 0.72, v, y + 0.45, 0.4, 0.04, 0.4)
    box(k, red, u + s * 0.9, v, y + 0.68, 0.04, 0.42, 0.38)
    for (const d of [-0.16, 0.16]) box(k, 0x55595a, u + s * 0.72, v + d, y + 0.22, 0.34, 0.44, 0.03)
  }
}
const grade = (k: Kit, u: number, v: number) => {
  const [x, , z] = at(u, v, 0)
  return k.ground(x, z)
}

// The tiled, vine-covered house on the Gibson corner with its old billboard.
const tiled: Model = (k, p, b) => {
  shell(k, p[0], { c: 0xd8cdb6, curb: 0 })
  K.pitched(k, b.p, { eave: 33, ridge: 34.4, hip: true, over: 0.55, c: 0xa04a2c, trim: 0x6d3a26 })
  const f = K.east(k, -68.05, 2862.5, 2871.3)
  sashes(k, f, 3, 30.1, 1.1, 1.5, { frame: white, rows: 3, sill: cream })
  shopRow(k, f, 0.6, 8.2, 3, 28.9, { kind: 5, frame: 0x5a3a28, bulk: 0.7, bulkColor: 0xd8cdb6, doors: [1] })
  for (const g of [K.north(k, -82, -68, 2862.3), K.south(k, -82, -68.2, 2871)]) {
    sashes(k, g, 4, 30.1, 0.95, 1.4, { frame: white, rows: 2 })
    sashes(k, g, 4, 27.4, 0.95, 1.4, { frame: white, rows: 2 })
  }
  if (k.shops || k.signs) {
    const s = line(k, -80, 2866)
    sign(k, s, 'billboard', 5.5, 37.6, 0.16, 11, 4.3)
    return
  }
  // Creeper climbs the avenue wall in uneven tongues.
  for (let i = 0; i < 46; i++) {
    const t = (i * 0.618 * 8.8) % 8.8,
      y = 26.9 + ((i * 0.38) % 1) * 5.4,
      r = 0.36 + ((i * 0.27) % 1) * 0.42
    if (Math.abs(((t - 1.47) % 2.93) - 0.0) < 0.35 && y > 29.8 && y < 31.8) continue
    const [x, Y, z] = f.at(t, y, 0.06)
    k.g.oval([0x3f5a2c, 0x4d6a33, 0x34502a][i % 3], x, Y, z, r, r * 0.9, 0.16, 0, 0.306, 0, true)
  }
  const s = line(k, -80, 2866)
  for (const t of [1.5, 5.5, 9.5]) s.box(0x4c4f50, t, 31.6, -0.35, 0.28, 12, 0.28)
  s.box(0x3a3d3e, 5.5, 37.6, 0, 11.3, 4.6, 0.24)
  s.box(0x55595a, 5.5, 35.1, 0.7, 11.3, 0.07, 1.2)
}
// Billboard plane: faces south down the avenue, on the lot behind the house.
const line = (k: Kit, u: number, v: number) => K.line(k, u, v, u + 11, v)

// 1400 block, Gibson corner: grey and rust stucco boxes over a glazed ground
// floor with a dining terrace under the oaks.
const modern: Model = (k, p) => {
  shell(k, p[0], { c: 0x9b9489, cope: char })
  const rust = 0xa75f42
  const f = K.east(k, -81.25, 2898.1, 2914.3),
    n = K.north(k, -107.3, -81.3, 2898.05),
    s = K.south(k, -109.1, -88.3, 2922.35),
    w = K.west(k, -109.15, 2900.4, 2922.3)
  plank(k, f, rust, 8.1, 36.6, 40.95, 16.2, 0.03)
  plank(k, n, rust, 6.2, 36.6, 40.95, 12.4, 0.03)
  for (const y of [33.4, 37.4]) {
    sashes(k, f, 4, y, 2.5, 2.3, { cols: 3 })
    sashes(k, n, 6, y, 2.3, 2.3, { cols: 3 })
    sashes(k, s, 5, y, 1.8, 2.1, { cols: 2 })
    sashes(k, w, 5, y, 1.8, 2.1, { cols: 2 })
  }
  shopRow(k, f, 0.3, 15.9, 5, 31.7, { kind: 5, frame: char, doors: [2] })
  shopRow(k, n, 0.3, 25.6, 8, 31.6, { kind: 5, frame: char, doors: [1, 5] })
  canopy(k, f, -0.2, 16.4, 32.4, 2.5, char)
  canopy(k, n, -0.2, 14, 32.4, 1.8, char)
  band(k, f, char, 36.5, 0.22, 0.12)
  band(k, n, char, 36.5, 0.22, 0.12)
  rail(k, f, 0, 16.2, 40.95, -0.3, char)
  sign(k, f, 'kitchen', 8.1, 32.75, 0.1, 4.6, 0.6, true)
}
// Parking levels and flats behind the 1400 block.
const garage: Model = (k, p) => {
  shell(k, p[0], { c: 0xb6ab98, cope: char })
  for (let i = 0; i < p[0][0].length; i++) {
    const f = facet(k, p, i)
    if (f.length < 6) continue
    const n = Math.max(1, Math.round(f.length / 4.6))
    for (let j = 0; j < 5; j++) {
      const y = 30.6 + j * 3.45
      if (j < 2) {
        // A dim deck: lit ceiling, dark middle, columns and two guard cables.
        plank(k, f, 0x4a4a46, f.m, y + 0.5, y + 2.3, f.length - 1)
        plank(k, f, 0x262a2c, f.m, y + 0.5, y + 1.75, f.length - 1, 0.055)
        for (const h of [0.8, 1.1]) plank(k, f, 0x8b8f8e, f.m, y + h, y + h + 0.04, f.length - 1, 0.065)
        for (let i = 0; i <= n; i++) plank(k, f, 0xb6ab98, 0.8 + ((f.length - 1.6) * i) / n, y + 0.4, y + 2.4, 0.5, 0.08)
        plank(k, f, 0x8f887a, f.m, y - 0.45, y + 0.5, f.length - 0.6, 0.07)
      } else sashes(k, f, n, y, 1.7, 1.9, { cols: 2, tone: smoke })
    }
  }
}
const facet = (k: Kit, p: Plates, i: number) => {
  const r = p[0][0],
    [a, b] = [r[i], r[(i + 1) % r.length]]
  return wall(k.g, a, b, 0)
}

// 1400 block south: one dark glass storey under a deep steel canopy.
const burger: Model = (k, p) => {
  shell(k, p[0], { c: 0x4a4844, cope: black })
  shell(k, p[1], { c: 0x8f8574 })
  shell(k, p[2], { c: 0x9ba0a0, curb: 0 })
  const f = K.east(k, -66.15, 2926.5, 2948)
  shopRow(k, f, 0.4, 21.1, 7, 33, { kind: 6, frame: black, doors: [1, 5], bulk: 0.2 })
  canopy(k, f, 0, 21.5, 33.75, 2.6, black)
  sign(k, f, 'burgers', 5.6, 34.1, 0.32, 8.4, 0.72, true)
  sign(k, f, 'linen', 16.4, 34.1, 0.32, 5.4, 0.56, true)
  const n = K.north(k, -84.7, -66.2, 2926.45)
  shopRow(k, n, 0.4, 14, 4, 32.9, { kind: 6, frame: black, bulk: 0.2 })
  const s = K.south(k, -84.8, -66.2, 2948.05)
  shopRow(k, s, 4, 18.2, 4, 33, { kind: 4, frame: black, bulk: 0.4 })
}
// The bandstand in the oak garden beside the old feed store.
const stage: Model = (k, p) => {
  if (k.shops || k.signs) {
    sign(k, K.line(k, -79, 2991.5, -71.5, 2991.5), 'taco', 3.75, 36.4, 0.1, 3.9, 2.45, true)
    return
  }
  const [ring] = p[0]
  k.g.cap(ring, 34.4, 0x7c4a32)
  for (let i = 0; i < 3; i++) {
    const f = facet(k, p, i)
    f.box(0x5c3a26, f.m, 34.25, 0, f.length, 0.3, 0.14)
    f.box(timber, 0.1, 32.3, 0.05, 0.16, 4, 0.16)
    f.box(0x6e4a30, f.m, 30.9, 0, f.length, 0.6, 0.1)
  }
  k.g.cap(ring, 31.2, 0x8a6544)
  // Free-standing sign among the grasses, both faces on the shop sheet.
  for (const u of [-77, -73.8]) box(k, 0x4d3b2e, u, 2991.45, 34, 0.16, 5, 0.16)
  for (let i = 0; i < 26; i++) {
    const u = -82 + ((i * 7.3) % 15),
      v = 2976 + ((i * 3.7) % 15)
    const y = grade(k, u, v)
    for (let j = 0; j < 7; j++) {
      const a = j * 0.9 + i,
        r = 0.5
      k.g.quad(at(u, v, y), at(u + 0.03, v, y), at(u + r * Math.cos(a), v + r * Math.sin(a), y + 0.75), at(u + r * 0.96 * Math.cos(a), v + r * 0.9 * Math.sin(a), y + 0.8), [0xb7ab77, 0x9da06a, 0x7d9068][j % 3])
    }
  }
}

// 1412 South Congress, the old feed store: a tan box, a tin porch on posts
// over the pavement and garden, and the ghost of its first painted sign.
const taco: Model = (k, p) => {
  shell(k, p[0], { c: 0xc6ab84, cope: 0x5c7a68, curb: 0.7 })
  const f = K.east(k, -66.85, 2993.6, 3008.5),
    n = K.north(k, -110, -67, 2993.55),
    s = K.south(k, -110, -67, 3008.5)
  shopRow(k, f, 0.5, 14.4, 5, 35, { kind: 5, frame: 0x3f6552, bulk: 0.8, bulkColor: 0xb0936c, doors: [2], lights: 3, transom: 0.55 })
  canopy(k, f, -0.4, 15.4, 36, 3.3, 0x8f9793, 4, 0.7)
  canopy(k, n, 0, 30, 35.7, 3, 0x8f9793, 8, 0.6)
  shopRow(k, n, 1, 27, 7, 34.7, { kind: 5, frame: 0x3f6552, bulk: 0.9, bulkColor: 0xb0936c, doors: [1, 4], lights: 3 })
  plank(k, f, 0x5c7a68, f.m, 36.35, 36.5, f.length, 0.05)
  sign(k, f, 'tacos', 7.45, 37.05, 0.1, 5.2, 0.95)
  sign(k, s, 'feed', 30, 36.4, 0.03, 13.5, 2.1)
  for (let i = 0; i < 6; i++) sash(k, s, 5 + i * 6.6, 34.3, 1.7, 1, { cols: 4, rows: 2, frame: 0x3f6552 })
}

// 1500 block, north to south: mural corner, costume shop, a two-storey brick
// gallery, a sheet-metal hall and the limestone boot store at Monroe.
const block15: Model = (k, p) => {
  shell(k, p[0], { c: 0xb9ab96, cope: white })
  shell(k, p[1], { c: 0xa79d8c })
  shell(k, p[2], { c: 0xc7b79c, brick: true, cope: 0x6d4a37 })
  shell(k, p[3], { c: 0xb1a48f })
  shell(k, p[4], { c: 0xb39a80, brick: true, cope: 0x7a5a45 })
  shell(k, p[5], { c: 0xcabda0, cope: 0x9d8d70 })
  shell(k, p[6], { c: 0xa9a08e, roof: 0x9aa09f })
  const n = K.north(k, -93.7, -67.3, 3027.1)
  plank(k, n, 0x37304a, n.m, 32, 34.3, n.length, 0.02)
  sign(k, n, 'guitar', 13.2, 36.45, 0.05, 26, 4.5)
  const a = K.east(k, -67.25, 3027.2, 3036.6)
  shopRow(k, a, 0.3, 9.1, 3, 36.4, { kind: 0, frame: 0x2b211b, bulk: 0.35, bulkColor: 0x3a2a20, doors: [1] })
  plank(k, a, 0x2f2620, a.m, 36.6, 38.7, a.length, 0.05)
  canopy(k, a, 0, 9.4, 36.9, 1.7, 0x2b211b)
  sign(k, a, 'hats', 4.7, 37.75, 0.12, 3.1, 0.75, true)
  // Costume shop: harlequin board above striped and checkered fronts.
  const c = K.east(k, -67.25, 3036.6, 3056.4)
  plank(k, c, 0xe8e2d2, c.m, 33.2, 36.6, c.length, 0.02)
  if (!k.shops && !k.signs)
    for (let i = 0; i < 44; i++) plank(k, c, i % 2 ? 0x1f1d22 : 0xf2eee2, 0.225 + i * 0.45, 33, 36.2, 0.45, 0.03)
  shopRow(k, c, 1, 18.8, 6, 35.9, { kind: 1, frame: 0x5a2a86, bulk: 0.55, bulkColor: 0xd8353a, doors: [2, 4], pier: 0.7 })
  plank(k, c, 0x241a24, c.m, 36.1, 40.3, c.length - 0.4, 0.2)
  sign(k, c, 'masks', c.m, 38.2, 0.24, 18.6, 4)
  if (!k.shops && !k.signs) {
    c.box(0x33302c, c.m, 38.2, 0.09, c.length - 0.4, 4.2, 0.16)
    // A plaster juggler on the parapet keeps the block's skyline.
    const [x, y, z] = c.at(11.4, 40.3, -0.3)
    for (const [r, h, col] of [[0.62, 0.5, 0xd8353a], [0.5, 1.25, 0xf2eadb], [0.44, 1.85, 0x2b7f8a], [0.3, 2.4, 0xf0b32e], [0.24, 2.85, 0xe7b9a2]] as number[][])
      k.g.oval(col, x, y + h, z, r, 0.42, r)
    k.g.cyl(0x2b7f8a, x, y + 3.25, z, 0.14, 0.5, 0, 0, 8)
    for (const s of [-1, 1]) k.g.oval(0xf0b32e, x + s * 0.72, y + 2.1, z, 0.2, 0.2, 0.2)
  }
  const g = K.east(k, -67.3, 3056.4, 3070)
  shopRow(k, g, 0.3, 13.3, 4, 36.7, { kind: 7, frame: 0x26231f, bulk: 0.6, bulkColor: 0xf0ece0, doors: [1, 3], transom: 0.6 })
  if (!k.shops && !k.signs) for (let i = 0; i < 38; i++) plank(k, g, i % 2 ? 0x1f1d22 : 0xf0ece0, 0.2 + i * 0.354, 34.1 + (i % 2) * 0.18, 34.45, 0.354, 0.08)
  sashes(k, g, 4, 38.5, 1.5, 2, { frame: 0xc79a2f, cols: 2, rows: 3, sill: 0x6d4a37 })
  band(k, g, 0x1d1c1f, 37.45, 0.7, 0.14)
  sign(k, g, 'folkart', g.m, 37.45, 0.18, 4.6, 0.62)
  canopy(k, g, 0, 13.6, 37.1, 2.2, 0x9c2f28, 0, 0.5)
  const h = K.east(k, -67.4, 3072.6, 3084.6)
  shopRow(k, h, 0.4, 11.6, 4, 37.6, { kind: 2, frame: 0x3a3a38, bulk: 0.5, bulkColor: 0x7a5a45, doors: [2], transom: 0.7 })
  K.awning(k, h, 0.2, 11.8, 38.3, 1.7, [0x2f4b3c])
  sashes(k, h, 5, 39.3, 1.3, 1.2, { cols: 3, rows: 2, frame: 0x3a3a38, sill: 0x7a5a45 })
  sign(k, h, 'denim', 6, 41.15, 0.08, 3.6, 0.72)
  // Limestone front: rough courses, iron stars, blue canvas and the pole sign.
  const s = K.east(k, -68.55, 3084.6, 3117.7),
    m = K.south(k, -95, -68.7, 3117.75)
  for (const f of [s, m]) if (!k.shops && !k.signs) rubble(k, f, 34, 40.1)
  shopRow(k, s, 1, 32, 9, 37.4, { kind: 0, frame: 0x4a3322, bulk: 0.9, bulkColor: 0xbda987, doors: [4], pier: 1.3 })
  for (const [t, T] of [[14, 19.3], [24, 30]]) K.awning(k, s, t, T, 38, 1.5, [0x24406e])
  canopy(k, s, 0.4, 13, 38.1, 2.2, 0x5b6260, 4, 0.5)
  if (!k.shops && !k.signs)
    for (let i = 0; i < 8; i++) star(k, i < 6 ? s : m, i < 6 ? 2.8 + i * 5.5 : 6 + (i - 6) * 9, 39.15, 0.42)
  const pole = K.south(k, -69, -62, 3119.6)
  sign(k, pole, 'boots', 3.3, 45.6, 0.2, 4.2, 2.9, true)
  if (k.signs) {
    const back = K.north(k, -69, -62, 3119.2)
    sign(k, back, 'boots', 3.7, 45.6, 0.2, 4.2, 2.9, true)
  }
  if (k.shops || k.signs) return
  box(k, 0x4b2f22, -65.7, 3119.4, 40, 0.36, 9, 0.36)
  box(k, 0x2a1c15, -65.7, 3119.4, 45.6, 4.4, 3.1, 0.38)
  boot(k, -66.4, 3115.4, 37.9)
}
function star(k: Kit, f: ReturnType<typeof K.east>, t: number, y: number, r: number) {
  const start = k.g.pos.length / 3
  k.g.vertex(...f.at(t, y, 0.2), 0x9d5b35)
  for (let i = 0; i <= 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2,
      q = i % 2 ? r * 0.42 : r
    k.g.vertex(...f.at(t + q * Math.cos(a), y + q * Math.sin(a), 0.08), i % 2 ? 0x6e3a22 : 0xb06a3e)
    if (i) k.g.idx.push(start, start + i, start + i + 1)
  }
}
// Irregular limestone blocks: three course heights and six tones.
function rubble(k: Kit, f: ReturnType<typeof K.east>, lo: number, hi: number) {
  if (!k.near) return
  let y = lo,
    row = 0
  while (y < hi - 0.1) {
    const h = [0.32, 0.24, 0.4][row % 3]
    let t = -((row * 0.37) % 0.6),
      i = 0
    while (t < f.length) {
      const w = 0.5 + ((row * 7 + i * 13) % 11) * 0.085,
        a = Math.max(0, t),
        b = Math.min(f.length, t + w)
      if (b - a > 0.08) {
        const tone = [0xd5c49d, 0xc4b08a, 0xdccdaa, 0xb9a47c, 0xcdbb95, 0xe2d6b8][(row * 5 + i * 3) % 6]
        plank(k, f, tone, (a + b) / 2, y + 0.018, Math.min(hi, y + h) - 0.018, b - a - 0.035, 0.022)
      }
      t += w
      i++
    }
    y += h
    row++
  }
}
// The fibreglass boot over the corner door.
function boot(k: Kit, u: number, v: number, y: number) {
  const c = 0xb3201f
  k.g.cyl(c, ...at(u, v, y + 1.45), 0.36, 1.9, 0, 0, 10)
  k.g.cyl(0xe9e2d0, ...at(u, v, y + 2.38), 0.4, 0.14, 0, 0, 10)
  k.g.oval(c, ...at(u, v, y + 0.45), 0.42, 0.42, 0.42)
  k.g.oval(c, ...at(u + 0.62, v, y + 0.3), 0.72, 0.26, 0.32, 0, 0.306)
  box(k, 0x2b1a14, u + 0.45, v, y + 0.05, 1.5, 0.1, 0.5)
  box(k, 0x2b1a14, u - 0.2, v, y - 0.05, 0.34, 0.3, 0.46)
}

const block16: Model = (k, p) => {
  shell(k, p[0], { c: 0xe2dccd, cope: char })
  const f = K.east(k, -67.6, 3135.6, 3172)
  shopRow(k, f, 0.6, 35.8, 10, 39.4, { kind: 2, frame: black, bulk: 0.3, doors: [1, 4, 8], pier: 0.8 })
  canopy(k, f, 0, 36.4, 39.9, 1.9, char)
  sign(k, f, 'shoes', 7, 40.65, 0.08, 3, 0.66)
  sign(k, f, 'gallery', 18, 40.65, 0.08, 4, 0.66)
  sign(k, f, 'juice', 29, 40.65, 0.08, 3, 0.66)
  const n = K.north(k, -92, -67.6, 3135.5)
  shopRow(k, n, 0.6, 9, 3, 39.4, { kind: 2, frame: black, bulk: 0.3 })
}
const next16: Model = (k, p) => {
  shell(k, p[0], { c: 0x3c4146, cope: black })
  const f = K.east(k, -68.8, 3172.6, 3195.6)
  shopRow(k, f, 0.6, 22.4, 6, 40, { kind: 5, frame: 0x6d5038, doors: [2], pier: 0.6 })
  canopy(k, f, 0, 23, 40.5, 2.2, timber)
}

// 1221 South Congress at Academy: buff brick piers, bronze glass, four floors.
const luxury: Model = (k, p) => {
  shell(k, p[0], { c: 0xbca98c, brick: true, cope: umber })
  shell(k, p[1], { c: 0xbca98c, brick: true, cope: umber })
  for (const i of [2, 3]) shell(k, p[i], { c: 0x4b4a47, curb: 0.2 })
  const w = K.west(k, -28.15, 2675, 2713.8),
    w2 = K.west(k, -26.45, 2646.6, 2675),
    n = K.north(k, -26.4, 34.5, 2646.5),
    s = K.south(k, -28.1, 1.2, 2713.85),
    e = K.east(k, 1.25, 2675.4, 2713.8),
    e2 = K.east(k, 34.55, 2646.5, 2675.4)
  for (const f of [w, w2, n, s, e, e2]) {
    const c = Math.round(f.length / 4.85),
      street = f === w || f === w2 || f === n
    for (let j = 0; j < 3; j++) sashes(k, f, c, 26.4 + j * 3.6, street ? 3.6 : 2.6, 2.7, { cols: 4, rows: 2, frame: 0x2e2a27, sill: umber })
    band(k, f, umber, 25.75, 0.42, 0.16)
    if (!street) continue
    for (let i = 0; i < c; i++)
      shopBay(k, f, (f.length * i) / c + 0.55, (f.length * (i + 1)) / c - 0.55, 25.2, { kind: i % 3 === 0 ? 4 : 2, frame: 0x3b3129, bulk: 0.25, door: i % 4 === 1 })
  }
  K.awning(k, w2, 1, 27, 25.5, 1.6, [0xc97a2f])
  sign(k, w, 'linen', 19, 25.75, 0.2, 5, 0.42, true)
}

// A shaded kiosk on the triangle where The Circle leaves the avenue.
const booth: Model = (k, p) => {
  shell(k, p[0], { c: 0xe8e2d3, curb: 0.15, cope: 0x2f6b63 })
  const f = K.west(k, -26.75, 2740.6, 2747.2)
  shopRow(k, f, 0.5, 6.1, 2, 24.4, { kind: 3, frame: 0x2f6b63, bulk: 0.95, bulkColor: 0x2f6b63 })
  canopy(k, f, -0.2, 6.8, 24.9, 2.2, 0x2f6b63, 2)
  sign(k, f, 'juice', 3.3, 25.0, 0.1, 2.3, 0.5)
}

// 1301-1303: an ice cream window in the narrow end, a noodle bar behind.
const icecream: Model = (k, p) => {
  const pink = 0xd23a78
  shell(k, p[0], { c: 0xf1ead9, cope: pink, curb: 0.3 })
  shell(k, p[1], { c: 0x3e4247, cope: black })
  shell(k, p[2], { c: 0x2e3135, cope: 0xc23a8f, curb: 0.25 })
  const n = K.north(k, -30, -25.1, 2766.55),
    w = K.west(k, -30.05, 2766.6, 2779)
  shopRow(k, n, 0.3, 4.6, 2, 24.4, { kind: 3, frame: pink, bulk: 0.9, bulkColor: 0x55b7b0 })
  shopRow(k, w, 0.3, 12, 4, 24.4, { kind: 3, frame: pink, bulk: 0.8, bulkColor: 0x55b7b0, doors: [2] })
  for (const f of [n, w]) K.awning(k, f, 0, f.length, 24.85, 1.2, [pink, 0xf7f1e4], 0.6)
  sign(k, n, 'icecream', 2.5, 25.05, 0.12, 3.6, 0.72, true)
  sign(k, w, 'icecream', 6, 25.05, 0.12, 4.4, 0.8, true)
  const r = K.west(k, -32.05, 2780.4, 2795.6)
  shopRow(k, r, 0.4, 14.8, 5, 24.6, { kind: 5, frame: black, bulk: 0.5, bulkColor: 0x5b2a2a, doors: [1] })
  sign(k, r, 'noodles', 7.6, 26.05, -2.6, 4.4, 0.8, true)
  if (k.lamps) for (const y of [24.95, 25.13]) K.onto(k.lamps, r).plate(0xff4fae, r.m, y, 0.06, r.length - 0.2, 0.05)
}

const tattoo: Model = (k, p) => {
  shell(k, p[0], { c: 0xc9742f, cope: 0x7a3f1c })
  shell(k, p[1], { c: 0xb0662c })
  shell(k, p[2], { c: 0xa5281f, cope: 0x651712 })
  const f = K.west(k, -29.65, 2808.9, 2819.8)
  shopRow(k, f, 0.4, 10.4, 3, 26.3, { kind: 1, frame: 0x3a1f14, bulk: 0.6, bulkColor: 0x7a3f1c, doors: [1] })
  sashes(k, f, 4, 27.9, 1.1, 1.7, { frame: 0xf0d9a5, rows: 2, sill: 0x7a3f1c })
  K.awning(k, f, 0.2, 10.7, 26.9, 1.4, [0x7a1f1a])
  const n = K.north(k, -29.5, -14.2, 2808.9)
  sashes(k, n, 5, 27.9, 1, 1.6, { frame: 0xf0d9a5, rows: 2 })
  const r = K.west(k, -32.85, 2819.8, 2826.6)
  shopRow(k, r, 0.3, 6.5, 2, 26.6, { kind: 7, frame: 0x2a1512, bulk: 0.7, bulkColor: 0x651712, doors: [1] })
  K.awning(k, r, 0, 6.8, 27.2, 1.5, [0xc2261d])
  blade(k, r, 'tattoo', 0.6, 28.4, 0.95, 1.5, 0.46)
}

// The music room: black stucco falling with the hill, a red door under a
// scalloped marquee, pink curtains and a turquoise blade sign.
const club: Model = (k, p) => {
  shell(k, p[0], { c: 0x2d2f33, cope: 0x1c1d20 })
  const f = K.west(k, -31.8, 2827.1, 2838.4)
  shopRow(k, f, 0.4, 3.9, 2, 26.5, { kind: 7, frame: 0x1d1c1e, bulk: 0.85, bulkColor: 0x54504b })
  shopRow(k, f, 7.4, 10.9, 2, 26.5, { kind: 7, frame: 0x1d1c1e, bulk: 0.85, bulkColor: 0x54504b })
  if (!k.shops && !k.signs) {
    const y = K.soil(k, f, 5.6) + 0.1
    plank(k, f, 0xb21f1c, 5.6, y, y + 2.45, 1.9, 0.08)
    f.box(0x1c1d20, 5.6, y + 1.2, 0.1, 0.04, 2.4, 0.03)
    for (const s of [-1, 1]) k.g.cyl(0x17181a, ...f.at(5.6 + s * 0.3, y + 1.25, 0.11), 0.03, 0.4, 0, 0, 6)
    // Curtains drawn across the street windows.
    for (const t of [2.15, 9.15]) plank(k, f, 0xa9455a, t, 25.1, 26.3, 3.1, 0.08)
    // Vaulted canvas over the door, flat awnings either side.
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 8,
        b = ((i + 1) * Math.PI) / 8,
        q = (r: number, d: number) => f.at(5.6 - 1.9 * Math.cos(r), 26.75 + 0.62 * Math.sin(r), d)
      k.g.quad(q(a, 2.7), q(b, 2.7), q(b, 0.05), q(a, 0.05), i % 2 ? 0x1b1c1e : 0x26272a)
      k.g.quad(f.at(5.6 - 1.9 * Math.cos(a), 26.6, 2.7), f.at(5.6 - 1.9 * Math.cos(b), 26.6, 2.7), q(b, 2.7), q(a, 2.7), 0x202124)
    }
    f.box(0x26282b, 5.6, 28.1, 1.2, 0.12, 0.12, 2.4)
  }
  K.awning(k, f, 0.1, 3.7, 27, 1.3, [0x1f2022], 0.6)
  K.awning(k, f, 7.5, 11.2, 27, 1.3, [0x1f2022], 0.6)
  blade(k, f, 'club', 5.6, 29, 1.7, 3.3, 1.6)
}

const whiteBrick: Model = (k, p) => {
  shell(k, p[0], { c: 0xe6ded3, brick: true, cope: 0xb7a99a })
  const f = K.west(k, -29.85, 2838.9, 2850.9)
  shopRow(k, f, 0.6, 11.4, 4, 27.9, { kind: 5, frame: 0x26443c, bulk: 0.55, bulkColor: 0xb7a99a, doors: [1], pier: 0.7 })
  K.awning(k, f, 0.4, 11.6, 28.5, 1.5, [0x26443c, 0xe9e2d2])
  sign(k, f, 'cafe', 6, 29.35, 0.06, 2.4, 0.6)
}

const pale: Model = (k, p) => {
  shell(k, p[0], { c: 0x7f4a36, brick: true, cope: 0xd9cfbc })
  shell(k, p[1], { c: 0xf0ebdf, cope: 0xf0ebdf })
  const a = K.west(k, -32.25, 2851.5, 2859.5),
    f = K.west(k, -31.45, 2859.6, 2869.6)
  shopRow(k, a, 0.4, 7.6, 2, 28.6, { kind: 1, frame: 0x2b2521, bulk: 0.5, doors: [0] })
  canopy(k, a, 0, 8, 29.1, 1.6, 0x2b2521)
  sashes(k, a, 3, 29.7, 1.2, 1.2, { cols: 3, rows: 2 })
  // Curved parapet of the white front.
  if (!k.shops && !k.signs)
    for (let i = 0; i < 12; i++) {
      const w = f.length / 12,
        h = 0.75 * Math.sin((Math.PI * (i + 0.5)) / 12)
      plank(k, f, 0xf0ebdf, (i + 0.5) * w, 31.1, 31.2 + h, w + 0.01, 0.02)
      plank(k, f, 0xb79b74, (i + 0.5) * w, 31.12 + h, 31.24 + h, w + 0.01, 0.05)
    }
  shopRow(k, f, 0.7, 9.3, 3, 29.3, { kind: 2, frame: 0x9a7348, bulk: 0.35, bulkColor: 0xf0ebdf, doors: [1], pier: 0.5, transom: 0.8 })
  sign(k, f, 'denim', 5, 30.4, 0.08, 3.4, 0.72)
}

// 1333 South Congress: grey-brown brick, black sash, a skeletal steel balcony
// at the north-west corner.
const brick3: Model = (k, p) => {
  const c = 0x86776a
  shell(k, p[0], { c, brick: true, cope: 0x2d2c2b })
  shell(k, p[1], { c: 0x55504a, curb: 0.1, roof: 0x8c857a })
  shell(k, p[2], { c: 0x5c5f60, curb: 0.1 })
  const w = K.west(k, -31.2, 2882, 2900.8),
    s = K.south(k, -31.4, -7.4, 2900.85),
    n = K.north(k, -24.4, -7.4, 2872.55),
    a = K.west(k, -24.45, 2872.6, 2882),
    e = K.east(k, -7.35, 2872.6, 2899)
  for (const [f, count] of [[w, 4], [s, 5], [n, 4], [a, 2], [e, 5]] as [typeof w, number][])
    for (const y of [32.8, 36.6]) sashes(k, f, count, y, 2.1, 2.5, { cols: 2, rows: 3, frame: 0x1f2022 })
  shopRow(k, w, 0.5, 18.3, 4, 31, { kind: 4, frame: 0x1f2022, doors: [1], pier: 0.9 })
  shopRow(k, s, 0.8, 23, 5, 31.2, { kind: 5, frame: 0x1f2022, doors: [3], pier: 1.1 })
  band(k, w, 0x2d2c2b, 31.7, 0.5, 0.12)
  band(k, s, 0x2d2c2b, 31.7, 0.5, 0.12)
  canopy(k, w, 0, 18.8, 31.45, 1.5, 0x2d2c2b)
  sign(k, w, 'gallery', 5, 31.72, 0.2, 3, 0.42, true)
  const b = K.west(k, -30.5, 2872.6, 2882)
  shopRow(k, b, 0.4, 9, 3, 30.9, { kind: 5, frame: 0x1f2022, doors: [1] })
  sign(k, b, 'kitchen', 4.7, 31.45, 0.1, 3.6, 0.55, true)
  if (k.shops || k.signs) return
  for (const y of [31.9, 35.8, 39.7]) {
    box(k, 0x2b2c2d, -27.4, 2877.3, y, 6.1, 0.22, 9.5)
    rail(k, b, 0, 9.4, y, 0.02, 0x2b2c2d)
    rail(k, K.north(k, -30.5, -24.4, 2872.6), 0, 6.1, y, 0.02, 0x2b2c2d)
  }
  for (const [u, v] of [[-30.4, 2872.7], [-30.4, 2877.3], [-30.4, 2881.9], [-24.6, 2872.7]]) box(k, 0x2b2c2d, u, v, 35.6, 0.24, 9, 0.24)
}

const bungalow: Model = (k, p, b) => {
  shell(k, p[0], { c: 0x7f9a93, siding: true, curb: 0 })
  K.pitched(k, b.p, { eave: 33.4, ridge: 36.6, over: 0.7, c: 0x5b5a58, axis: 'u' }, { c: 0x7f9a93, siding: true })
  const f = K.west(k, -22.45, 2919.5, 2931.4)
  porch(k, f, 2.4, 0xefe8d8)
  shopRow(k, f, 1, 10.9, 3, 32.4, { kind: 2, frame: 0xefe8d8, bulk: 0.7, bulkColor: 0x7f9a93, doors: [1], pier: 1 })
  sign(k, f, 'books', 6, 33.1, 2.45, 2.2, 0.5)
  for (const g of [K.north(k, -22.4, -7.3, 2919.45), K.south(k, -22.4, -7.4, 2931.45)]) sashes(k, g, 4, 31.3, 0.95, 1.5, { frame: 0xefe8d8, rows: 2 })
}
function porch(k: Kit, f: ReturnType<typeof K.west>, deep: number, c: number) {
  if (k.shops || k.signs) return
  const y = K.soil(k, f, f.m) + 0.35
  f.box(0x8a7f6d, f.m, y - 0.4, deep / 2, f.length, 0.8, deep)
  f.box(c, f.m, y + 2.75, deep / 2, f.length + 0.3, 0.16, deep + 0.4)
  for (let i = 0; i < 4; i++) f.box(c, 0.2 + ((f.length - 0.4) * i) / 3, y + 1.38, deep - 0.12, 0.16, 2.76, 0.16)
}
const gabled: Model = (k, p, b) => {
  shell(k, p[0], { c: 0xe5dcc6, siding: true, curb: 0 })
  K.pitched(k, b.p, { eave: 37.1, ridge: 40.7, over: 0.6, c: 0x6a5046, axis: 'u' }, { c: 0xe5dcc6, siding: true })
  const f = K.west(k, -23, 2948, 2957)
  shopRow(k, f, 1, 7.6, 2, 33.7, { kind: 1, frame: 0x2f5d3f, bulk: 0.7, bulkColor: 0xe5dcc6, doors: [1], pier: 0.9 })
  sashes(k, f, 2, 34.7, 1.1, 1.6, { frame: 0x2f5d3f, rows: 2, sill: white })
  K.awning(k, f, 0.4, 8.2, 34.2, 1.3, [0x2f5d3f, 0xefe8d8])
  sashes(k, K.south(k, -21, -3, 2957.7), 4, 34.7, 1, 1.6, { frame: 0x2f5d3f, rows: 2 })
  sashes(k, K.north(k, -21, -3, 2947.9), 4, 34.7, 1, 1.6, { frame: 0x2f5d3f, rows: 2 })
}

// The 1953 education wing behind the church.
const school: Model = (k, p) => {
  shell(k, p[0], { c: 0xb79a72, brick: true, cope: 0xd8d2c2 })
  for (const f of [K.west(k, 18.85, 3079.1, 3113.4), K.east(k, 36.95, 3079.1, 3113.4)])
    for (let j = 0; j < 3; j++) sashes(k, f, 9, 36.7 + j * 3.45, 2.3, 1.7, { cols: 3, rows: 2, frame: 0x5e6d5c, sill: 0xd8d2c2 })
  for (const f of [K.north(k, 18.9, 36.9, 3079.05), K.south(k, 18.9, 36.9, 3113.45)])
    for (let j = 0; j < 3; j++) sashes(k, f, 3, 36.7 + j * 3.45, 1.6, 1.7, { cols: 2, rows: 2, frame: 0x5e6d5c })
}

// 1603 South Congress: a white concrete frame stepped back over a glazed
// ground floor, planted balconies between fins.
const hotel16: Model = (k, p) => {
  shell(k, p[0], { c: 0xe9e6dd, cope: 0xe9e6dd })
  shell(k, p[1], { c: 0xdfdbd0 })
  shell(k, p[2], { c: 0xdfdbd0 })
  const w = K.west(k, -31.7, 3135.8, 3203),
    n = K.north(k, -31.4, 2, 3135.75),
    e = K.east(k, 2.05, 3135.8, 3153.2)
  for (const f of [w, n, e]) {
    const c = Math.round(f.length / 5.2)
    for (let j = 0; j < 3; j++) {
      const y = 40.6 + j * 3.05
      plank(k, f, 0x3a4347, f.m, y, y + 2.45, f.length - 0.8, 0.03)
      if (!k.shops && !k.signs) pane(f, smoke, f.m, y + 1.2, 0.05, f.length - 1, 2.3, c * 3, j * 9)
      band(k, f, 0xefece4, y - 0.28, 0.42, 0.95)
      for (let i = 0; i <= c; i++) if (!k.shops && !k.signs) f.box(0xefece4, 0.3 + ((f.length - 0.6) * i) / c, y + 1.2, 0.45, 0.24, 2.9, 0.9)
      rail(k, f, 0.4, f.length - 0.4, y - 0.1, 0.88, 0x3f4446)
    }
    shopRow(k, f, 0.5, f.length - 0.5, c, 39.6, { kind: 5, frame: 0x6d5038, doors: [2, 7], bulk: 0.25 })
  }
  sign(k, w, 'cafe', 8, 39.95, 0.98, 2, 0.4, true)
}

const models: Record<keyof typeof shops, Model> = {
  corner,
  motel,
  motelMid: motel,
  motelTall: motel,
  motelBack: motel,
  motelRear: motel,
  coffee,
  hotelLong: hotel,
  hotelLobby: hotel,
  hotelRooms: hotel,
  hotelNorthwest: hotel,
  hotelSouthwest: hotel,
  hotelNortheast: hotel,
  hotelSoutheast: hotel,
  tiled,
  modern,
  garage,
  burger,
  stage,
  taco,
  block15,
  block16,
  next16,
  luxury,
  booth,
  cream: icecream,
  tattoo,
  club,
  whiteBrick,
  pale,
  brick3,
  bungalow,
  gabled,
  church,
  school,
  hotel16,
  trailer: trailers,
  trailer2: trailers,
  stall: trailers,
}
export function soco(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, lamps?: Batch) {
  const name = socoName(b.id)
  if (!name) return
  const start = g.uv.length
  models[name](kit({ g, ground, near, lamps }), socoPlates(b), b)
  probeWindows(g, start, probe)
}
export function socoDisplays(b: Building, shops: Batch, ground: Ground) {
  models[socoName(b.id)!]?.(kit({ shops, ground }), socoPlates(b), b)
}
export function socoSigns(b: Building, signs: Batch, ground: Ground) {
  models[socoName(b.id)!]?.(kit({ signs, ground }), socoPlates(b), b)
}
