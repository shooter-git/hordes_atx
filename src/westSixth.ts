import { level, opening, pier, shelf, windows, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import { at3, balconies, curtain, deck, each, ground, plantRoom, punched, skirt, storefront, storeys, terraceHouse, type Skin } from './westKit'
import {
  agency,
  agencyLevels,
  bankPlaza,
  bar,
  barn,
  bars,
  beerGarden,
  bookshop,
  chip,
  chips,
  commons,
  corner,
  creekTerrace,
  creekWalk,
  drivethru,
  fifthWest,
  gable,
  ibc,
  limestoneBank,
  loft,
  lofts,
  market,
  marketShops,
  musicHall,
  post,
  postOffice,
  reading,
  residence,
  rio,
  rioFlats,
  shops,
  smallBank,
  store,
  terrace,
  walk,
} from './westSixthPlan'
import type { Batch } from './mesh'
import type { Face } from './frontage'
import type { Building, Point } from './world'

const cream = 0xe3d9c2,
  lime = 0xd8c7a3,
  brick = 0x9c5a42,
  lead = 0x4a5054

/** Coursed blocks in a few close tones, for walls seen at arm's length. */
function rubble(f: Face, a: number, e: number, y: number, Y: number, d: number, c = lime) {
  f.plate(c, (a + e) / 2, (y + Y) / 2, d, e - a, Y - y)
  let k = 0
  for (let h = y; h < Y - 0.12; h += 0.3, k++)
    for (let t = a + (k % 2) * 0.34; t < e - 0.3; t += 0.86)
      if ((k * 5 + Math.floor(t * 3)) % 3) f.plate((k + Math.floor(t)) % 2 ? 0xc9b184 : 0xe0d2b2, t + 0.4, h + 0.15, d + 0.012, 0.8, 0.26)
}

// The food market at Sixth and Lamar. A long curved cream wall with high
// windows and a strutted canopy, a planted roof, and seven office floors.
function foodMarket(o: Pass) {
  const { b, g, near, light } = o,
    s = store
  // Edges from the plaza round to Fifth Street face shoppers.
  const front = (j: number) => j < 41 || j > 43
  each(o, b.p, (f, j) => {
    const w = f.length,
      low = Math.min(level(f, 0.1, o.ground), level(f, w - 0.1, o.ground)),
      head = low + 4.1
    if (w > 3.6 && front(j)) storefront(o, f, head, 40 + j, 0x55605f, 5.2, 0, w, false)
    if (o.displayOnly) return
    skirt(o, f, w > 3.6 && front(j) ? low + 0.2 : head, cream)
    f.plate(cream, f.m, (head + s.low) / 2, 0.06, w, s.low - head)
    if (w > 3.6) {
      const n = Math.max(1, Math.round(w / 5.2))
      windows(f, 0x6f9aa8, f.m, w * 0.86, head + 1, head + 2.7, near ? 0.08 : 0.26, n * 3, 1, 90 + j)
      for (let i = 0; i <= n; i++) f.plate(cream, f.m - w * 0.43 + (i * w * 0.86) / n, head + 1.85, 0.1, 0.8, 1.75)
      shelf(f, 0x7d8886, f.m, w, head + 0.05, 0.16, near ? 2.5 : 1.6, 0xb9bcb2)
      if (near) {
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) * w) / n
          f.plate(0x9fa9a6, t, low + 2, 2.4, 0.09, 4.2)
          f.g.quad(f.at(t - 0.04, head + 2.9, 0.1), f.at(t + 0.04, head + 2.9, 0.1), f.at(t + 0.04, head + 0.2, 2.3), f.at(t - 0.04, head + 0.2, 2.3), 0x9fa9a6)
          light?.quad(f.at(t - 1.6, head, 1.3), f.at(t + 1.6, head, 1.3), f.at(t + 1.6, head, 1.45), f.at(t - 1.6, head, 1.45), 0xffd9a0)
        }
      }
    }
    shelf(f, 0xcdc2a9, f.m, w, s.low - 0.35, 0.35, 0.24)
    if (near && w > 9 && front(j) && j !== 44) {
      // Limestone garden walls round the terrace tables.
      for (const t of w > 20 ? [w * 0.2, w * 0.8] : [w * 0.5]) {
        const y = level(f, t, o.ground)
        f.box(0xd2bb8c, t, y + 0.42, 3.2, Math.min(4, w * 0.36), 0.95, 0.34)
        f.box(0xe6d8b8, t, y + 0.92, 3.2, Math.min(4.2, w * 0.38), 0.08, 0.44)
        f.box(0x57743d, t, y + 1.12, 3.2, Math.min(3.6, w * 0.32), 0.36, 0.24)
      }
    }
    if (j === 44) lettering(f, 'FOOD MARKET', 24, 21, 0.3, 1.9, 0x1f6b53, light)
    if (j === 71) lettering(f, 'FOOD MARKET', f.m, 20.8, 0.3, 1.7, 0x1f6b53, light)
    if (j === 37) lettering(f, 'MARKET', f.m, 20.8, 0.3, 1.6, 0x1f6b53, light)
  })
  if (o.displayOnly) return
  deck(o, b.p, s.low, 0xb3a78e, cream, 0.9)
  // Roof terrace, lawn and shade trees above the shop floor.
  each(o, s.garden, (f) => f.plate(0xd2bb8c, f.m, (s.low + s.gardenTop) / 2, 0, f.length, s.gardenTop - s.low))
  g.cap(s.garden, s.gardenTop, 0x6f8a4c)
  if (near)
    for (let i = 0; i < 12; i++) {
      const [x, y, z] = at3(-1106 + (i % 6) * 9, 820 + Math.floor(i / 6) * 40, i < 6 ? s.gardenTop : s.gardenTop)
      if (i % 6 > 2 && i < 6) continue
      g.cyl(0x6d5a43, x, y + 1.4, z, 0.13, 2.8, 0, 0, 5)
      g.oval(i % 2 ? 0x5b7b44 : 0x7a964f, x, y + 3.7, z, 2.2, 1.8, 2.2)
    }
  const skin: Skin = { glass: 0x58819a, slab: lime, rib: lime, bay: 6.6, panes: 4, slabHigh: 1.15, ribWide: 1.1, deep: 0.42 }
  each(o, s.office, (f, j) => {
    curtain(o, f, s.low, s.officeTop - 3.6, 5, skin, 130 + j * 7)
    curtain(o, f, s.officeTop - 3.6, s.officeTop, 1, { ...skin, slabHigh: 0.3, ribWide: 0.16, slab: 0x6d7779, rib: 0x6d7779 }, 180 + j)
    shelf(f, 0x7c8684, f.m, f.length + 1, s.officeTop, 0.3, 1.6, 0xb5b3a5)
  })
  g.cap(s.office, s.officeTop + 0.3, 0xa9a89d)
  each(o, s.core, (f) => f.plate(0xcfc4aa, f.m, (s.officeTop + s.coreTop) / 2, 0, f.length, s.coreTop - s.officeTop))
  g.cap(s.core, s.coreTop, 0x9b9b93)
  plantRoom(o, -1096, 782, -1066, 802, s.officeTop + 0.3, 81)
}

// 835 West Sixth. Fifteen floors of blue glass, folded at the creek, over an
// open porch with timber soffits.
function creekOffices(o: Pass) {
  const { b, g } = o
  ground(o, walk.low, [0, 1, 2, 3, 4, 5, 7], 0x8d8a80, { doors: { 8: [3.5] }, frame: 0x54595a, lift: 5.4, bay: 6 })
  if (o.displayOnly) return
  each(o, b.p, (f) => shelf(f, 0xd9d6cb, f.m, f.length, walk.low - 0.5, 0.6, 1.8, 0x966a41))
  deck(o, b.p, walk.low + 0.1, 0x76875b, 0xd9d6cb, 0.6)
  const glass: Skin = { glass: 0x477897, slab: 0xc9d1d0, rib: 0xaebbc0, bay: 3, panes: 2, slabHigh: 0.24, ribWide: 0.12, deep: 0.26, spandrel: 0x557e93 }
  each(o, walk.shaft, (f, j) => {
    const split = 33.2
    curtain(o, f, walk.low, split, 4, { ...glass, slab: 0xd9d6cb, rib: 0xd9d6cb, slabHigh: 0.9, ribWide: 0.5, deep: 0.4, bay: 6, panes: 3, spandrel: undefined }, 200 + j * 7)
    curtain(o, f, split, walk.shaftTop, 10, glass, 220 + j * 7)
    if (j === 6 || j === 0) for (const y of storeys(split, walk.shaftTop, 10, 1)) shelf(f, 0xdfe2df, f.m, f.length, y - 0.3, 0.12, 0.8)
  })
  deck(o, walk.shaft, walk.shaftTop, 0xa5a69e, 0xc9d1d0, 1.6)
  each(o, walk.core, (f) => {
    f.plate(0x9aa4a6, f.m, (walk.shaftTop + walk.coreTop) / 2, 0, f.length, walk.coreTop - walk.shaftTop)
    if (o.near) for (let h = walk.shaftTop + 0.6; h < walk.coreTop; h += 0.6) f.plate(0x7f898b, f.m, h, 0.05, f.length, 0.2)
  })
  g.cap(walk.core, walk.coreTop, 0x8d908c)
  plantRoom(o, -1012, 808, -988, 822, walk.shaftTop, 82)
}
function creekLowrise(o: Pass) {
  const { b } = o
  ground(o, terrace.low, [1, 4, 5, 7, 9, 10, 12, 14, 17, 20, 22, 24, 25, 29, 31], 0xa98d68, { doors: { 31: [30] }, frame: 0x4b5153, lift: 4.8 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length
    if (w < 3) return void f.plate(lime, f.m, (terrace.low + terrace.upper) / 2, 0.2, w, terrace.upper - terrace.low)
    curtain(o, f, terrace.low, terrace.upper - 4, 4, { glass: 0x4e7b90, slab: j % 3 ? lime : 0xc7c9c2, rib: j % 3 ? lime : 0xc7c9c2, bay: 5.4, panes: 3, slabHigh: 0.8, ribWide: 0.7, deep: 0.36 }, 260 + j * 5)
    curtain(o, f, terrace.upper - 4, terrace.upper, 1, { glass: 0x5a8799, slab: 0x5c6668, rib: 0x5c6668, bay: 2.7, panes: 1, slabHigh: 0.3, ribWide: 0.12, deep: 0.14 }, 310 + j)
    shelf(f, 0x62696a, f.m, w, terrace.upper, 0.34, 1.3, 0x9b7044)
  })
  o.g.cap(b.p, terrace.upper + 0.34, 0xa7a79c)
  plantRoom(o, -1016, 858, -986, 884, terrace.upper + 0.34, 84)
  plantRoom(o, -950, 800, -924, 822, terrace.upper + 0.34, 85)
}

// 800 West Sixth. Two linked office blocks of buff brick and green glass.
function chipOffices(o: Pass) {
  const { b } = o
  ground(o, 17.6, [1, 16, 17, 21, 25], 0xb59067, { doors: { 21: [48], 3: [30] }, frame: 0x3e484a, lift: 4.6 })
  if (o.displayOnly) return
  const face = (f: Face, y: number, Y: number, n: number, seed: number) => {
    const w = f.length
    if (w < 6) return void f.plate(0xb9835c, f.m, (y + Y) / 2, 0.3, w, Y - y)
    // Glazed bays break the long brick wall.
    const parts = Math.max(1, Math.round(w / 15)),
      p = w / parts
    for (let i = 0; i < parts; i++) {
      if (i % 3 === 1) curtain(o, f, y, Y, n, { glass: 0x4d7c84, slab: 0xc8cdc6, rib: 0x5b686a, bay: 2.6, panes: 1, slabHigh: 0.3, ribWide: 0.1, deep: 0.5 }, seed + i, i * p, (i + 1) * p)
      else punched(o, f, y, Y, n, i % 2 ? 0xc79b6f : 0xb9835c, { bay: 4.2, wide: 2.9, high: 2.05, sill: 0.95, deep: 0.3, glass: 0x4a717a, trim: 0xddd0b4 }, seed + i, i * p, (i + 1) * p)
    }
  }
  each(o, b.p, (f, j) => face(f, 17.6, chip.low, 3, 340 + j * 5))
  deck(o, b.p, chip.low, 0x8f9a78, 0xddd0b4)
  each(o, chip.north, (f, j) => face(f, chip.low, chip.northTop - 0.4, 2, 460 + j * 5))
  each(o, chip.south, (f, j) => face(f, chip.low, chip.southTop - 0.4, 2, 500 + j * 5))
  for (const [p, Y] of [[chip.north, chip.northTop], [chip.south, chip.southTop]] as const) {
    each(o, p, (f) => shelf(f, 0x59605e, f.m, f.length, Y - 0.4, 0.4, 1, 0xa27b50))
    deck(o, p, Y, 0xb4b3a8, 0x59605e, 0.5)
  }
  plantRoom(o, -862, 640, -842, 690, chip.northTop, 86)
  plantRoom(o, -864, 714, -842, 752, chip.southTop, 87)
}

/** A string of warm lamps between two points on a roof deck. */
function festoon(o: Pass, a: Point, e: Point, y: number) {
  const n = 12
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      [x, h, z] = at3(a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, y - 1.6 * t * (1 - t))
    o.g.box(0x2a2a28, x, h + 0.1, z, 0.05, 0.12, 0.05)
    o.light?.box(0xffc56e, x, h, z, 0.09, 0.11, 0.09)
  }
}
function railing(o: Pass, f: Face, y: number, c = 0x2f3335) {
  f.plate(c, f.m, y + 1.08, 0.02, f.length, 0.07)
  if (o.near) {
    for (let h = 0.22; h < 1; h += 0.2) f.plate(c, f.m, y + h, 0.02, f.length, 0.025)
    for (let t = 0.05; t < f.length; t += 1.6) f.plate(c, t, y + 0.54, 0.03, 0.06, 1.08)
  }
}
// West Sixth's beer garden: a brick front house in a deck of picnic tables.
function gardenBar(o: Pass) {
  const { b, g, near } = o
  each(o, b.p, (f, j) => {
    const w = f.length,
      low = Math.min(level(f, 0.1, o.ground), level(f, w - 0.1, o.ground))
    if ([12, 14, 16, 18, 19, 25].includes(j) && w > 4.5) storefront(o, f, barn.low - 0.2, 540 + j, 0x31302c, 4.2)
    if (o.displayOnly) return
    skirt(o, f, low + 0.4, 0x5b4638)
    if (![12, 14, 16, 18, 19, 25].includes(j) || w <= 4.5) {
      f.plate(brick, f.m, (low + barn.low) / 2, 0.04, w, barn.low - low)
      if (w > 12) for (let t = 4; t < w - 2; t += 6) windows(f, 0x3f525a, t, 1.7, low + 1.2, low + 3.4, 0.07, 2, 2, 560 + j)
    }
    shelf(f, 0x3a3634, f.m, w, barn.low - 0.2, 0.3, 0.3)
    railing(o, f, barn.low + 0.1)
  })
  if (o.displayOnly) return
  g.cap(b.p, barn.low + 0.1, 0x94765a)
  each(o, barn.house, (f, j) => {
    punched(o, f, barn.low, barn.houseTop - 0.6, 1, brick, { bay: 4.2, wide: 2.4, high: 2.3, sill: 0.8, deep: 0.24, glass: 0x506871, trim: 0xd0c0a0 }, 580 + j)
    shelf(f, 0xcab58f, f.m, f.length, barn.houseTop - 0.6, 0.6, 0.4)
    if (j === 1) lettering(f, 'BEER HALL', f.m, barn.houseTop - 1.25, 0.44, 1.05, 0xe9ddc0, o.light)
  })
  deck(o, barn.house, barn.houseTop, 0xa9a698, brick, 0.5)
  festoon(o, [-731, 752], [-725, 765], barn.low + 3.4)
  festoon(o, [-750, 760], [-728, 764], barn.low + 3.4)
  if (near)
    for (const [u, v] of [[-730.4, 757], [-728.6, 763], [-737, 763.6]]) {
      g.cyl(0x74777a, ...at3(u, v, barn.low + 1.3), 0.03, 2.4, 0, 0, 5)
      g.cyl(0xb8432f, ...at3(u, v, barn.low + 2.55), 1.5, 0.12, 0, 0, 8)
      g.box(0x8a6643, ...at3(u, v, barn.low + 0.75), 1.9, 0.08, 0.9, -0.306)
    }
}
// A row of bars: brick, plaster and corrugated fronts with terraces on top.
function barRow(o: Pass) {
  const { b, g } = o,
    fronts: [number, number, number, string][] = [
      [0, 14.6, 0x2f4a43, 'GREEN ROOM'],
      [14.6, 30, 0xc7b794, 'SALOON'],
      [30, 43, brick, 'BAR AND GRILL'],
      [43, 57, 0x8a5741, 'RANCH HOUSE'],
    ]
  each(o, b.p, (f, j) => {
    const w = f.length,
      low = Math.min(level(f, 0.1, o.ground), level(f, w - 0.1, o.ground))
    if (j === 3) {
      for (const [a, e, c, name] of fronts) {
        const E = Math.min(e, w)
        storefront(o, f, low + 4.2, 600 + a, 0x2d2c2a, 4.8, a + 0.3, E - 0.3)
        if (o.displayOnly) continue
        const top = a > 40 ? bar.eastTop : bar.low + (a > 14 ? 1.2 : 0.8)
        pier(f, c, (a + E) / 2, E - a - 0.06, low + 4.2, top, 0.2)
        shelf(f, 0x34302c, (a + E) / 2, E - a, top - 0.3, 0.3, 0.42)
        // The tall east front has two rows of loft windows.
        if (a > 40)
          for (let y = low + 6.4; y < top - 2.6; y += 3.6)
            for (let t = a + 2; t < E - 1; t += 3.3) windows(f, 0x44565e, t, 1.8, y, y + 2.1, 0.24, 2, 2, 640 + t)
        lettering(f, name, (a + E) / 2, low + 5.1, 0.28, name.length > 9 ? 0.72 : 0.86, 0xefe4c8, o.light)
      }
      if (!o.displayOnly) skirt(o, f, low + 0.2, 0x4a433c)
      return
    }
    if (o.displayOnly) return
    const c = j === 0 || j === 2 ? 0x7f8a86 : 0x8f5a44
    skirt(o, f, bar.low, c)
    if (o.near && w > 12) for (let t = 3; t < w - 3; t += 7.4) windows(f, 0x3d4d55, t, 2, low + 1.4, low + 3.2, 0.06, 3, 2, 620 + j)
    railing(o, f, bar.low)
  })
  if (o.displayOnly) return
  g.cap(b.p, bar.low, 0x8f755c)
  for (const [p, Y, c, s] of [
    [bar.middle, bar.middleTop, 0xb7aa8b, 640],
    [bar.east, bar.eastTop, 0x8a5741, 660],
  ] as const) {
    each(o, p, (f, j) => punched(o, f, bar.low, Y, 1, c, { bay: 5, wide: 3.4, high: 2.6, sill: 1, deep: 0.2, glass: 0x4a626c }, s + j))
    deck(o, p, Y, 0x9c9a90, c, 0.8)
  }
  festoon(o, [-809, 742], [-795, 763], bar.low + 3.6)
  festoon(o, [-809, 763], [-795, 742], bar.low + 3.6)
  plantRoom(o, -792, 744, -772, 762, bar.middleTop, 88)
}

// 500 West Fifth. Rose-buff precast with ribbon glass, stepped at both ends.
function bankTower(o: Pass) {
  const { b, g } = o,
    c = 0xcdb394,
    glass = 0x4f7f8a
  ground(o, 18.6, [0, 3, 5, 6], 0xb59a7b, { doors: { 7: [22] }, frame: 0x5a4a3d, lift: 5.2, bay: 6.6 })
  if (o.displayOnly) return
  const body = (p: Point[], y: number, Y: number, n: number, seed: number) =>
    each(o, p, (f, j) => {
      const w = f.length
      if (w < 7) return void curtain(o, f, y, Y, n, { glass, slab: c, rib: c, bay: 3, panes: 2, slabHigh: 1.1, ribWide: 0.3, deep: 0.3 }, seed + j)
      const end = Math.min(5.6, w * 0.16)
      punched(o, f, y, Y, n, c, { bay: 3.2, wide: 1.7, high: 1.9, sill: 0.95, deep: 0.34, glass }, seed + j, 0, end)
      curtain(o, f, y, Y, n, { glass, slab: c, rib: 0xb89c7c, bay: 6.2, panes: 4, slabHigh: 1.35, ribWide: 0.5, deep: 0.26 }, seed + 20 + j, end, w - end)
      punched(o, f, y, Y, n, c, { bay: 3.2, wide: 1.7, high: 1.9, sill: 0.95, deep: 0.34, glass }, seed + 40 + j, w - end, w)
      shelf(f, 0xe1d0b4, f.m, w, Y - 0.4, 0.5, 0.66)
    })
  body(b.p, 18.6, ibc.low, 4, 700)
  deck(o, b.p, ibc.low, 0x7f8f62, c)
  body(ibc.step, ibc.low, ibc.stepTop, 3, 760)
  deck(o, ibc.step, ibc.stepTop, 0x9c9a8e, c)
  body(ibc.tower, ibc.low, ibc.towerTop, 8, 800)
  deck(o, ibc.tower, ibc.towerTop, 0xa3a196, c)
  each(o, ibc.crown, (f, j) => curtain(o, f, ibc.towerTop, ibc.crownTop, 1, { glass, slab: c, rib: c, bay: 6.2, panes: 2, slabHigh: 0.7, ribWide: 0.7, deep: 0.2 }, 860 + j))
  deck(o, ibc.crown, ibc.crownTop, 0xa3a196, c, 0.8)
  plantRoom(o, -578, 845, -534, 860, ibc.crownTop, 89)
  if (o.near) for (let i = 0; i < 9; i++) g.oval(0x5b7b44, ...at3(-580 + i * 7, 839.8, ibc.low + 1.1), 1.3, 1, 0.9)
}
type Plain = {
  low: number
  top: number
  floors: number
  retail: number[]
  c: number
  trim: number
  glass: number
  bay: number
  wide: number
  high: number
  frame?: number
  doors?: Record<number, number[]>
  sign?: [number, string, number]
  roof?: [number, number, number, number]
}
/** Straightforward street blocks: shops, punched walls, cornice, plant. */
function plain(o: Pass, d: Plain, seed: number) {
  ground(o, d.low, d.retail, d.c, { doors: d.doors, frame: d.frame ?? lead, lift: 4.3, seed })
  if (o.displayOnly) return
  each(o, o.b.p, (f, j) => {
    punched(o, f, d.low, d.top, d.floors, d.c, { bay: d.bay, wide: d.wide, high: d.high, sill: 0.85, deep: 0.28, glass: d.glass, trim: d.trim }, seed + 9 + j * 3)
    shelf(f, d.trim, f.m, f.length, d.top - 0.35, 0.45, 0.5)
    if (d.sign?.[0] === j) lettering(f, d.sign[1], f.m, d.low + 0.5, 0.42, d.sign[2], 0xefe6cf, o.light)
  })
  deck(o, o.b.p, d.top, 0xb0aea2, d.c, 0.9)
  if (d.roof) plantRoom(o, ...d.roof, d.top, seed)
}

// Fifth and West. A pale faceted blade above a brick and glass garage.
function residences(o: Pass) {
  const { b, g } = o
  ground(o, 16.8, [5, 6, 8], 0x8b8379, { doors: { 4: [20] }, frame: 0x33393c, lift: 4.6 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) =>
    punched(o, f, 16.8, residence.low, 3, j % 2 ? 0x7d7770 : 0xa59b8c, { bay: 4.6, wide: 3.4, high: 1.7, sill: 1, open: true, deep: 0.3 }, 900 + j)
  )
  deck(o, b.p, residence.low, 0x768a59, 0xd8d6cc)
  g.box(0x3f9fb6, ...at3(-790, 868, residence.low + 0.12), 12, 0.2, 4.6, -0.306)
  each(o, residence.tower, (f, j) => {
    const w = f.length
    curtain(o, f, residence.low, residence.towerTop, 36, { glass: 0x4d7892, slab: 0xdfe0da, rib: 0x8fa2ab, bay: 3.1, panes: 2, slabHigh: 0.34, ribWide: 0.12, deep: 0.24 }, 920 + j * 11)
    if (w > 20) {
      const y = storeys(residence.low, residence.towerTop, 36, 1)
      balconies(o, f, w * 0.18, 5.4, y, 1.6, 0xe2e2dc, 0x86969d)
      balconies(o, f, w * 0.74, 7, y, 1.6, 0xe2e2dc, 0x86969d)
      pier(f, 0xdfe0da, w - 0.6, 1.2, residence.low, residence.towerTop + 3, 0.8)
    }
  })
  each(o, residence.tower, (f) => {
    f.plate(0xc3cbcc, f.m, residence.towerTop + 1.6, 0, f.length, 3.2)
    if (o.near) for (let t = 0.7; t < f.length; t += 1.4) f.plate(0x8b989c, t, residence.towerTop + 1.6, 0.05, 0.12, 3)
  })
  g.cap(residence.tower, residence.towerTop + 0.4, 0x9c9d96)
  plantRoom(o, -808, 840, -792, 858, residence.towerTop + 0.4, 91)
}

// Austin's first tall lofts: salmon brick, pale trim and a broad metal eave.
function brickLofts(o: Pass) {
  const { b, g } = o,
    c = 0xb06a4d
  ground(o, loft.low, [11, 15, 17, 19, 20, 22], 0xb8a07c, { doors: { 23: [8] }, frame: 0x454a4a, lift: 4.6 })
  if (o.displayOnly) return
  deck(o, b.p, loft.low, 0x8c9074, 0xd5c6a6)
  const body = (p: Point[], Y: number, n: number, seed: number) =>
    each(o, p, (f, j) => {
      const w = f.length
      punched(o, f, loft.low, Y, n, c, { bay: 3.9, wide: 2.3, high: 2, sill: 0.8, deep: 0.3, glass: 0x4f7079, trim: 0xe0d3b7 }, seed + j)
      if (w > 9) for (let i = 0, m = Math.max(1, Math.round(w / 14)); i < m; i++) balconies(o, f, ((i + 0.5) * w) / m, 4.6, storeys(loft.low, Y, n, 1), 1.7, 0xd9cdb2, 0x3f4b48)
      shelf(f, 0xe0d3b7, f.m, w, Y - 3.6, 0.35, 0.44)
    })
  body(loft.wing, loft.wingTop, 3, 1000)
  deck(o, loft.wing, loft.wingTop, 0xa8a598, c)
  body(loft.tower, loft.towerTop, 13, 1040)
  each(o, loft.tower, (f) => shelf(f, 0x5f7272, f.m, f.length + 1.6, loft.towerTop, 0.4, 2, 0x8f8a7c))
  g.cap(loft.tower, loft.towerTop + 0.4, 0x8b9695)
  g.box(c, ...at3(-882, 862, loft.towerTop + 1.9), 24, 3.2, 8, -0.306)
  g.box(0x5f7272, ...at3(-882, 862, loft.towerTop + 3.6), 26, 0.3, 10, -0.306)
}

// Shoal Creek's advertising house: raw concrete, glass and a rusted screen.
function adHouse(o: Pass) {
  const { b } = o,
    Y = agencyLevels.low
  ground(o, 14.6, [8, 23, 60, 67, 71], 0xa59f92, { doors: { 72: [14] }, frame: 0x3d4143, lift: 4 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length
    if (w < 3.4) return void f.plate(0xb7b0a1, f.m, (14.6 + Y) / 2, 0.16, w, Y - 14.6)
    if (j % 3 === 0) curtain(o, f, 14.6, Y, 2, { glass: 0x4f7480, slab: 0xb7b0a1, rib: 0x4b5254, bay: 2.8, panes: 1, slabHigh: 0.6, ribWide: 0.12, deep: 0.2 }, 1100 + j)
    else punched(o, f, 14.6, Y, 2, j % 3 === 1 ? 0x8b553a : 0xb7b0a1, { bay: 4.4, wide: 3, high: 2, sill: 0.95, deep: 0.24, glass: 0x4f7480 }, 1100 + j)
  })
  deck(o, b.p, Y, 0xb4b2a7, 0xb7b0a1)
  each(o, agencyLevels.north, (f, j) => curtain(o, f, Y, agencyLevels.northTop, 1, { glass: 0x4f7480, slab: 0x8b553a, rib: 0x8b553a, bay: 4.4, panes: 2, slabHigh: 0.7, ribWide: 0.5, deep: 0.3 }, 1200 + j))
  deck(o, agencyLevels.north, agencyLevels.northTop, 0xb4b2a7, 0x8b553a, 0.7)
  plantRoom(o, -1040, 644, -1016, 682, agencyLevels.northTop, 92)
  plantRoom(o, -1040, 698, -984, 722, Y, 93)
}

// The bookshop corner of Sixth and Lamar, in rough limestone with awnings.
function books(o: Pass) {
  const { b, near } = o,
    Y = reading.low
  ground(o, 17.8, [4, 5, 7, 12, 18], 0xcdb98f, { doors: { 31: [18] }, frame: 0x3b4a41, lift: 4.4 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length
    if (w < 3) return void f.plate(lime, f.m, (17.8 + Y) / 2, 0.24, w, Y - 17.8)
    punched(o, f, 17.8, Y, 2, lime, { bay: 5, wide: 3, high: 2.1, sill: 0.95, deep: 0.3, glass: 0x4c6d72, trim: 0xefe5cc }, 1300 + j)
    if (near && w > 12) for (let t = 0.05; t < w - 1; t += 5) rubble(f, t, t + 0.95, 14.4, 17.7, 0.29)
    shelf(f, 0x4d6257, f.m, w, Y - 0.2, 0.32, 0.9, 0x957046)
    if (j === 4) lettering(f, 'OUTDOOR GEAR', w * 0.62, Y - 1.05, 0.4, 1.15, 0x2f463b, o.light)
    if (j === 7) lettering(f, 'CLOTHING', f.m, Y - 1.05, 0.4, 1.1, 0x2f463b, o.light)
  })
  deck(o, b.p, Y, 0xb7b4a6, lime, 0.8)
  for (const [p, T, s] of [[reading.north, reading.northTop, 1350], [reading.stair, reading.stairTop, 1370]] as const) {
    each(o, p, (f, j) => {
      punched(o, f, Y, T, 1, 0xc7a877, { bay: 5, wide: 3.2, high: 1.8, sill: 0.7, deep: 0.24, glass: 0x4c6d72 }, s + j)
      shelf(f, 0x4d6257, f.m, f.length, T - 0.1, 0.3, 1.1, 0x957046)
      if (j === 1 && s === 1350) lettering(f, 'BOOKS', f.m, T - 0.75, 0.36, 1.3, 0x7a2f25, o.light)
    })
    deck(o, p, T + 0.2, 0xb7b4a6, 0x4d6257, 0.3)
  }
  plantRoom(o, -1154, 680, -1110, 722, Y, 94)
}

// The old music hall on Rio Grande: painted plaster and an abstract mural.
function hall(o: Pass) {
  const { b, near } = o,
    Y = 16.1
  each(o, b.p, (f, j) => {
    const w = f.length
    if (j === 5 || j === 6) storefront(o, f, 15.2, 1400 + j, 0x3a2f2c, 5, w * 0.2, w * 0.8, false)
    if (o.displayOnly) return
    skirt(o, f, Y, 0xc49a5a)
    if (j === 0) opening(o, f, 6, 4.4)
    if (j === 4) {
      // Overlapping suns, waves and paper-flag bands, our own design.
      const paint = [0xb83f32, 0x2f7f86, 0xe0a234, 0x7d4a7c, 0xe8dcc0, 0x3f6f45]
      const y0 = level(f, f.m, o.ground) + 0.2,
        n = near ? 26 : 13
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) * w) / n,
          h = 1.4 + 1.1 * (1 + Math.sin(i * 0.8))
        f.plate(paint[i % 3], t, y0 + h / 2, 0.05, w / n + 0.02, h)
        f.plate(paint[(i * 2 + 3) % 6], t, y0 + h + 0.3, 0.06, w / n + 0.02, 0.6)
      }
      if (near)
        for (const [t, r, c] of [[7, 1.5, 2], [20, 1.9, 0], [32, 1.4, 3]]) {
          for (let k = 0; k < 14; k++) {
            const a = (k * Math.PI) / 7,
              e = a + Math.PI / 14,
              y = y0 + 2.7
            f.g.quad(f.at(t, y, 0.08), f.at(t + r * Math.cos(a), y + r * 0.62 * Math.sin(a), 0.08), f.at(t + r * Math.cos(e), y + r * 0.62 * Math.sin(e), 0.08), f.at(t, y, 0.08 + 0.001), paint[c])
          }
          f.plate(paint[4], t, y0 + 2.7, 0.1, r * 0.5, r * 0.36)
        }
    }
    shelf(f, 0x7d3d33, f.m, w, Y - 0.15, 0.35, 0.34)
  })
  if (o.displayOnly) return
  deck(o, b.p, Y, 0xc0bdb0, 0xc49a5a, 0.6)
  plantRoom(o, -696, 950, -676, 976, Y, 95)
}

const drawings: Record<string, (o: Pass) => void> = {
  [market]: foodMarket,
  [creekWalk]: creekOffices,
  [creekTerrace]: creekLowrise,
  [chips]: chipOffices,
  [beerGarden]: gardenBar,
  [bars]: barRow,
  [bankPlaza]: bankTower,
  [corner]: (o) =>
    plain(o, { low: 18.4, top: 23.6, floors: 2, retail: [0, 2, 4, 6, 9, 10], c: 0x8e4d3b, trim: 0xd3c2a0, glass: 0x45616c, bay: 3.8, wide: 2.3, high: 1.5, sign: [9, 'KITCHEN AND BAR', 0.9], roof: [-528, 798, -513, 826] }, 1500),
  [drivethru]: (o) =>
    plain(o, { low: 16.9, top: 22.9, floors: 1, retail: [5, 6], c: 0xc9b48b, trim: 0xeadfc6, glass: 0x4a7178, bay: 5, wide: 3.6, high: 2.6, doors: { 7: [12] }, sign: [6, 'BANK', 1.1], roof: [-650, 846, -628, 868] }, 1540),
  [limestoneBank]: (o) =>
    plain(o, { low: 17.4, top: 34.4, floors: 4, retail: [0, 1], c: 0xd6c39b, trim: 0xefe5cc, glass: 0x477380, bay: 4.4, wide: 3, high: 2.2, doors: { 3: [20] }, sign: [1, 'BANK', 1.2], roof: [-698, 842, -668, 868] }, 1580),
  [smallBank]: (o) =>
    plain(o, { low: 17, top: 28.4, floors: 3, retail: [0, 13], c: 0xb07c58, trim: 0xe2d2b3, glass: 0x3f6470, bay: 4.2, wide: 2.8, high: 2, sign: [1, 'BANK', 1], roof: [-696, 902, -670, 912] }, 1620),
  [fifthWest]: residences,
  [lofts]: brickLofts,
  [agency]: adHouse,
  [bookshop]: books,
  [musicHall]: hall,
  [gable]: (o) =>
    plain(o, { low: 15.4, top: 17.1, floors: 1, retail: [7, 9, 12, 14], c: 0x9a5c44, trim: 0xd7c7a6, glass: 0x4c646d, bay: 9, wide: 1.2, high: 0.5, sign: [14, 'WORKSHOP', 0.7], roof: [-638, 950, -624, 976] }, 1660),
  [rioFlats]: (o) => {
    ground(o, 14.6, [7, 71, 74, 82], 0x9f6b50, { doors: { 22: [12] }, frame: 0x3f4547, lift: 4 })
    if (o.displayOnly) return
    const tones = [0xa7644a, 0xd9ccb0, 0x7e8a88]
    terraceHouse(o, o.b.p, 14.6, rio.top, 4, tones, 1700)
    deck(o, o.b.p, rio.top, 0xb2b0a4, 0xd9ccb0)
    plantRoom(o, -808, 906, -796, 960, rio.top, 96)
  },
  [marketShops]: (o) => {
    ground(o, shops.low, [0, 2, 3, 5, 7, 8, 9], lime, { doors: { 9: [70] }, frame: 0x424b47, lift: 4.8 })
    if (o.displayOnly) return
    deck(o, o.b.p, shops.low, 0x8c9470, lime)
    for (const [p, Y, s] of [[shops.west, shops.westTop, 1800], [shops.east, shops.eastTop, 1840]] as const) {
      each(o, p, (f, j) => {
        curtain(o, f, shops.low, Y, 3, { glass: 0x4d7786, slab: s > 1800 ? 0xb06b4b : lime, rib: s > 1800 ? 0xb06b4b : lime, bay: 5.6, panes: 3, slabHigh: 1.2, ribWide: 0.8, deep: 0.36 }, s + j)
        shelf(f, 0x5a6462, f.m, f.length, Y, 0.34, 1.2, 0x98734a)
      })
      o.g.cap(p, Y + 0.34, 0xb0afa3)
    }
    plantRoom(o, -1322, 898, -1282, 926, shops.westTop + 0.34, 97)
  },
  [commons]: (o) => {
    ground(o, 17.4, [0, 1, 5, 8, 10, 13, 15, 17, 23, 32, 37, 39], 0xa9785a, { doors: { 32: [30] }, frame: 0x434846, lift: 4.4 })
    if (o.displayOnly) return
    const tones = [0xc8b78f, 0xa4664b, 0x90988f]
    terraceHouse(o, o.b.p, 17.4, 29.4, 4, tones, 1900)
    deck(o, o.b.p, 29.4, 0xb2b0a4, 0xc8b78f)
    plantRoom(o, -1330, 972, -1240, 1006, 29.4, 98)
  },
  // A federal post office of the seventies: brown brick piers, deep eaves.
  [postOffice]: (o) => {
    plain(o, { low: 19, top: post.low, floors: 1, retail: [], c: 0xa98765, trim: 0xd4c6a6, glass: 0x46616a, bay: 4, wide: 1.6, high: 1, doors: { 3: [6] } }, 1960)
    if (o.displayOnly) return
    each(o, post.block, (f, j) => punched(o, f, post.low, post.blockTop, 1, 0xa98765, { bay: 4, wide: 1.5, high: 2.8, sill: 1, deep: 0.36, glass: 0x46616a }, 1990 + j))
    deck(o, post.block, post.blockTop, 0xb2afa2, 0xd4c6a6, 0.8)
    each(o, o.b.p, (f, j) => {
      if (j === 14) lettering(f, 'POST OFFICE', f.m, 19.6, 0.4, 1, 0x3b3b39)
    })
  },
}
export function westSixth(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, light?: Batch) {
  const start = g.uv.length
  drawings[b.id]({ b, g, ground, near, light })
  probeWindows(g, start, probe)
}
export function westSixthDisplays(b: Building, g: Batch, ground: Ground) {
  drawings[b.id]({ b, g, ground, near: true, displayOnly: true })
}
