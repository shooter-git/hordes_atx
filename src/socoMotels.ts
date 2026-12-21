import { avenue } from './avenuePlan'
import type { Building } from './world'
import { shops, type socoPlates } from './socoPlan'
import * as K from './southKit'
import { at, awning, box, canopy, char, plank, rail, sash, sashes, shell, shopRow, sign, white, type Kit } from './southKit'

type Model = (k: Kit, p: ReturnType<typeof socoPlates>, b: Building) => void
const doors = [0x2f8f8d, 0xd8622f, 0xe0b13a, 0xb93549]
const earth = (k: Kit, u: number, v: number) => {
  const [x, z] = avenue(u, v)
  return k.ground(x, z)
}

// The 1938 motor court at 1220. The office and cafe front the avenue with a
// steel-columned porch, three long room blocks run back in parallel, and the
// blade sign stands over the drive on James Street.
export const motel: Model = (k, p, b) => {
  if (b.id === shops.motel) return office(k, p, b)
  if (b.id === shops.motelRear) {
    shell(k, p[0], { c: 0xe9e2d2, curb: 0.3 })
    for (const f of [K.east(k, -90.4, 2677, 2691.4), K.west(k, -106.8, 2682.7, 2692.5), K.north(k, -105.4, -99.4, 2670.35)])
      sashes(k, f, Math.round(f.length / 3), 26, 1.3, 1.4, { frame: white, rows: 2 })
    return
  }
  const [u, U, v, V, low, high, storeys] = {
    [shops.motelMid]: [-94.2, -89, 2694.6, 2746, 23.6, 27.1, 1],
    [shops.motelTall]: [-107.85, -102.15, 2694.6, 2746.2, 25, 30.7, 2],
    [shops.motelBack]: [-135, -125.7, 2690.2, 2731.9, 28, 33.6, 2],
  }[b.id]!
  shell(k, p[0], { c: 0xece6d8, brick: true, curb: 0.12, cope: 0x2f8f8d })
  const f = K.east(k, U, v, V),
    back = K.west(k, u, v, V)
  const n = Math.round((V - v) / 4.3),
    w = (V - v) / n
  for (let s = 0; s < storeys; s++) {
    for (let i = 0; i < n; i++) {
      const t = w * (i + 0.5),
        y = storeys === 1 ? Math.max(K.soil(k, f, t) + 0.12, 0) : (s ? low + 2.95 : K.soil(k, f, t) + 0.12)
      plank(k, f, doors[(i + s) % 4], t - 1.05, y, y + 2.1, 0.95, 0.05)
      sash(k, f, t + 0.7, y + 0.95, 1.6, 1.15, { frame: white, cols: 2 })
      if (k.near && !k.shops && !k.signs) {
        f.box(0xc4bfb2, t + 0.7, y + 0.6, 0.18, 0.7, 0.42, 0.36)
        f.box(0x2a2c2d, t - 1.38, y + 1.05, 0.08, 0.05, 0.12, 0.05)
        if (k.lamps) K.onto(k.lamps, f).box(0xffd79a, t - 1.05, y + 2.32, 0.1, 0.16, 0.2, 0.12)
      }
    }
    sashes(k, back, n, (s ? low + 2.95 : low + 1.2) + 1.2, 0.8, 0.6, { frame: white, cols: 1 })
  }
  if (storeys === 1) canopy(k, f, 0, f.length, high - 0.05, 1.5, 0x2f8f8d, 0, 0.2)
  else {
    if (!k.shops && !k.signs) {
      f.box(0xd8d2c4, f.m, low + 2.86, 0.72, f.length, 0.16, 1.44)
      for (let i = 0; i <= n; i++) f.box(0x2f8f8d, Math.min(f.length - 0.1, i * w + 0.05), (low + high) / 2 - 0.3, 1.4, 0.08, high - low + 0.6, 0.08)
      // Outside stair at the south end.
      for (let i = 0; i < 14; i++) f.box(0xb9b3a5, -0.4 - i * 0.29, low + 2.76 - i * 0.2, 0.72, 0.3, 0.06, 1.2)
    }
    rail(k, f, 0, f.length, low + 2.95, 1.42, 0x2f8f8d)
    canopy(k, f, 0, f.length, high, 1.55, 0x2f8f8d, 0, 0.12)
  }
}
const office: Model = (k, p) => {
  shell(k, p[0], { c: 0xeee7d7, cope: 0xc2382d })
  shell(k, p[1], { c: 0xe4dccb, cope: 0x2f8f8d })
  shell(k, p[2], { c: 0xe4dccb })
  const a = K.east(k, -64.5, 2694.4, 2717.3),
    c = K.east(k, -65.7, 2717.3, 2733.9),
    n = K.east(k, -65.3, 2685.5, 2694.4)
  shopRow(k, n, 0.4, 8.5, 3, 24, { kind: 3, frame: 0x2f8f8d, doors: [1] })
  awning(k, n, 0, 8.9, 24.6, 1.5, [0xc2382d, 0xf4eee0])
  shopRow(k, a, 0.4, 22.5, 7, 24, { kind: 5, frame: white, doors: [2, 5], bulk: 0.55, bulkColor: 0x2f8f8d })
  canopy(k, a, 0, 22.9, 24.55, 2.4, 0x5f8a6a, 6, 0.4)
  shopRow(k, c, 5, 16.2, 4, 24, { kind: 5, frame: 0xc2382d, doors: [1], bulk: 0.4, bulkColor: 0xeee7d7 })
  canopy(k, c, 0, 16.6, 24.6, 2.6, 0x5f8a6a, 4, 0.3)
  sign(k, c, 'cafe', 11, 24.95, 0.08, 1.9, 0.46)
  const s = K.south(k, -81.3, -65.6, 2733.9)
  sashes(k, s, 4, 22.7, 1.6, 1.2, { frame: white })
  // Blade sign over a changeable board, mast clear of the walk.
  if (k.signs) {
    const north = K.north(k, -70, -64, 2738.6),
      south = K.south(k, -70, -64, 2739.1)
    for (const g of [north, south]) {
      sign(k, g, 'motel', 3, 30.9, 0.02, 3.35, 8.6, true)
      sign(k, g, 'board', 3, 25.4, 0.04, 3.7, 2.45, true)
    }
    return
  }
  if (k.shops) return
  for (const u of [-68, -66]) box(k, 0x8c1f27, u, 2738.85, 25.5, 0.22, 9, 0.22)
  box(k, 0x3b1013, -67, 2738.85, 25.4, 3.72, 2.5, 0.34)
  box(k, 0x7d1620, -67, 2738.85, 32.2, 1.1, 5.6, 0.3)
  pool(k)
}
// The kidney-shaped pool north of the office.
function pool(k: Kit) {
  const c: [number, number] = [-77.5, 2677.5],
    y = earth(k, ...c) + 0.1
  const ring = (r: number) =>
    Array.from({ length: 22 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / 11,
        q = r * (1 + 0.16 * Math.cos(2 * a) - 0.12 * Math.sin(a))
      return [c[0] + 3.2 * q * Math.cos(a), c[1] + 5.3 * q * Math.sin(a)]
    })
  const outer = ring(1.42),
    rim = ring(1.08),
    water = ring(1)
  for (const [p, h, tone] of [[outer, 0, 0xc9c0ae], [rim, 0.07, 0xeae6da], [water, 0.09, 0x3aa7b4]] as const) {
    const s = k.g.pos.length / 3
    k.g.vertex(...at(c[0], c[1], y + h), tone)
    p.forEach(([u, v], i) => {
      k.g.vertex(...at(u, v, (tone === 0xc9c0ae ? earth(k, u, v) + 0.1 : y) + h), tone)
      k.g.idx.push(s, s + 1 + i, s + 1 + ((i + 1) % p.length))
    })
  }
  if (!k.near) return
  for (let i = 0; i < 7; i++) {
    const v = 2672 + i * 1.8,
      u = -71.7,
      h = earth(k, u, v) + 0.12
    box(k, [0xd8622f, 0x2f8f8d, 0xe0b13a][i % 3], u, v, h + 0.32, 1.5, 0.06, 0.62)
    box(k, [0xd8622f, 0x2f8f8d, 0xe0b13a][i % 3], u + 0.7, v, h + 0.55, 0.5, 0.05, 0.62, 0, 0)
  }
  // Slatted fence between the pool and the avenue.
  for (let i = 0; i < 38; i++) {
    const v = 2669.5 + i * 0.41,
      h = earth(k, -67.4, v)
    box(k, i % 2 ? 0x9b7a55 : 0x8b6c49, -67.4, v, h + 0.85, 0.05, 1.7, 0.36)
  }
}

// The 1930s court hotel at 1316, grey-green stucco bungalows behind a slatted
// fence and creeper, low shingled roofs and small paired casements.
export const hotel: Model = (k, p, b) => {
  const c = 0x858b7a,
    roof = 0x55554f,
    skin = { c, curb: 0 }
  shell(k, p[0], skin)
  const ring = p[0][0]
  const gable = (eave: number, ridge: number, axis: 'u' | 'v', plan = ring) =>
    K.pitched(k, plan, { eave, ridge, axis, over: 0.45, c: roof, trim: 0x6d7365 }, { c })
  if (b.id === shops.hotelLong) {
    gable(26.6, 28.1, 'u')
    const s = K.south(k, -109.3, -67.5, 2810.55),
      n = K.north(k, -109.3, -67.5, 2803.6)
    for (const f of [s, n])
      for (let i = 0; i < 9; i++) {
        const t = 2.6 + i * 4.6,
          y = Math.max(23.2, K.soil(k, f, t) + 0.1)
        sash(k, f, t, y + 1, 1.0, 1.15, { frame: white, cols: 2, sill: white })
        if (f === s) plank(k, f, 0x3f4a42, t + 1.7, y, y + 2.05, 0.9, 0.05)
      }
    entrance(k)
  } else if (b.id === shops.hotelLobby) {
    gable(27.8, 30.4, 'v', [avenue(-77.3, 2819), avenue(-77.3, 2833.9), avenue(-65.4, 2833.9), avenue(-65.4, 2819)])
    const f = K.east(k, -65.1, 2820.5, 2831.9)
    shopRow(k, f, 1, 10.4, 4, 26.5, { kind: 5, frame: 0x3f4a42, bulk: 0.6, bulkColor: c, doors: [1] })
    canopy(k, f, 0.4, 11, 27, 1.8, 0x6e4c33)
    sashes(k, K.south(k, -83.4, -69, 2834), 4, 25, 1, 1.2, { frame: white })
  } else if (b.id === shops.hotelRooms) {
    K.pitched(k, ring, { eave: 31.3, ridge: 32.2, hip: true, over: 0.4, c: roof, trim: 0x6d7365 })
    for (const f of [K.south(k, -108, -90, 2834.9), K.north(k, -108.6, -91, 2814), K.east(k, -89.7, 2818, 2832), K.west(k, -108.65, 2817, 2833)])
      for (const y of [25.6, 28.7]) sashes(k, f, Math.round(f.length / 3.2), y, 1, 1.4, { frame: white, cols: 2 })
  } else {
    // Paired bungalows share a party ridge.
    const northern = b.id === shops.hotelNorthwest || b.id === shops.hotelNortheast
    const [u, U] = b.id === shops.hotelNorthwest || b.id === shops.hotelSouthwest ? [-109, -86.3] : [-84.1, -67.3]
    const [lo, hi, y0, y1] = northern ? [2838.8, 2846.3, 27.6, 29.1] : [2846.5, 2852.6, 29.1, 27.7]
    if (!k.shops && !k.signs) {
      k.g.quad(at(u - 0.4, lo - (northern ? 0.5 : 0), y0), at(U + 0.4, lo - (northern ? 0.5 : 0), y0), at(U + 0.4, hi + (northern ? 0 : 0.5), y1), at(u - 0.4, hi + (northern ? 0 : 0.5), y1), roof)
      for (const e of [u, U]) k.g.quad(at(e, lo, 27.4), at(e, hi, 27.4), at(e, hi, y1), at(e, lo, y0), c)
    }
    const f = northern ? K.north(k, u, U, 2838.75) : K.south(k, u, U, 2852.6)
    const n = Math.round((U - u) / 4.4)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * f.length) / n,
        y = K.soil(k, f, t) + 0.1
      sash(k, f, t - 0.8, y + 0.8, 1, 1.1, { frame: white })
      plank(k, f, 0x3f4a42, t + 0.7, y, y + 2, 0.9, 0.05)
    }
    if (U > -70) sashes(k, K.east(k, U, lo, hi), 2, 25.9, 1, 1.1, { frame: white })
  }
}
// The lot-side stair, its vine arbour and oval name board, and the street
// fence with bamboo behind.
function entrance(k: Kit) {
  const f = K.north(k, -70, -65, 2801.9)
  sign(k, f, 'hotel', 2.5, 25, 0.1, 1.9, 0.95)
  if (k.signs) sign(k, K.south(k, -70, -65, 2802.1), 'hotel', 2.5, 25, 0.1, 1.9, 0.95)
  if (k.shops || k.signs) return
  box(k, char, -67.5, 2802, 24, 0.09, 2, 0.09)
  for (const u of [-73.4, -70.8]) for (const v of [2801, 2803.2]) box(k, 0x5d4a38, u, v, 24.6, 0.13, 3.4, 0.13)
  for (let i = 0; i < 7; i++) box(k, 0x5d4a38, -72.1, 2800.6 + i * 0.45, 26.35, 3.4, 0.12, 0.07)
  for (let i = 0; i < 16; i++)
    k.g.oval([0x5d7a3a, 0x6d8c45, 0x486430][i % 3], ...at(-73.6 + ((i * 0.618) % 1) * 3.2, 2800.5 + ((i * 0.31) % 1) * 3.1, 26.55 + (i % 3) * 0.1), 0.52, 0.2, 0.46, 0, 0, 0, true)
  if (!k.near) return
  for (const [a, b] of [[2811.2, 2819.6], [2834.5, 2861]])
    for (let v = a; v < b; v += 0.34) {
      const y = earth(k, -66.4, v)
      box(k, [0x6f5a45, 0x7a644d, 0x655240][Math.floor(v * 3) % 3], -66.4, v, y + 0.9, 0.06, 1.8, 0.29)
    }
  for (let v = 2835; v < 2861; v += 0.8) {
    const y = earth(k, -67.6, v),
      h = 3.4 + ((v * 7.3) % 1) * 1.6
    box(k, 0x8a9a4f, -67.6 - ((v * 3.1) % 1) * 0.5, v, y + h / 2, 0.05, h, 0.05, 0, ((v * 5.7) % 1) * 0.12 - 0.06)
    for (let j = 0; j < 4; j++) k.g.oval(j % 2 ? 0x6f8f3c : 0x56752f, ...at(-67.6, v + ((j * 0.37 + v) % 0.6) - 0.3, y + h * (0.45 + j * 0.17)), 0.42, 0.34, 0.42, 0, j, 0, true)
  }
}
