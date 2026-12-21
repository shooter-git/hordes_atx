import { face, level, opening, pier, shelf, windows, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { balconies, at3, curtain, deck, plantRoom, punched, skirt, storefront, storeys, type Skin } from './westKit'
import {
  amli,
  condo,
  condos,
  condoTower,
  court,
  dance,
  dances,
  federal,
  folded,
  folds,
  garage,
  hotel,
  lab,
  labs,
  northshore,
  proper,
  republic,
  rhode,
  second,
  shore,
  square,
  stateDeck,
} from './secondTowersPlan'
import type { Batch } from './mesh'
import type { Face } from './frontage'
import type { Building, Point } from './world'

const white = 0xe4e1d6,
  bone = 0xd9d3c4,
  shade = 0x8f8f88,
  sky = 0x5e8caf,
  deepBlue = 0x35597a,
  smoke = 0x2b3a48,

  sandstone = 0xcfae7c,
  teal = 0x4f7f82

type Wall = (f: Face, j: number) => void
function each(o: Pass, p: Point[], draw: Wall) {
  for (let j = 0; j < p.length; j++) {
    const f = face(o.g, p, j)
    if (f.length > 0.03) draw(f, j)
  }
}
/** Shops, garage doors or a plain plinth along the surveyed ground wall. */
function ground(
  o: Pass,
  Y: number,
  retail: number[],
  c: number,
  opt: { doors?: Record<number, number[]>; frame?: number; bay?: number; lift?: number; seed?: number } = {}
) {
  each(o, o.b.p, (f, j) => {
    const top = Math.min(Y, Math.max(level(f, 0.1, o.ground), level(f, f.length - 0.1, o.ground)) + (opt.lift ?? 4.5))
    if (retail.includes(j)) {
      storefront(o, f, top, (opt.seed ?? 5) + j * 3, opt.frame ?? 0x343b40, opt.bay ?? 6.2)
      if (!o.displayOnly && top < Y) f.plate(c, f.m, (top + Y) / 2, 0.05, f.length, Y - top)
      if (!o.displayOnly) skirt(o, f, top, 0x4a4b49, 0.01)
      return
    }
    if (o.displayOnly) return
    skirt(o, f, Y, c)
    for (const t of opt.doors?.[j] ?? []) opening(o, f, t, 6.2)
  })
}

// 360 Nueces. White piers run the full height between bar-railed balconies,
// with a glazed prow at each end and a lit lantern under the mast.
function condominiums(o: Pass) {
  const { b, g, near } = o,
    base = 17.4,
    grille = 36.3
  ground(o, base, [7, 9, 11, 13, 15, 17, 18, 19], bone, { doors: { 26: [3] }, frame: 0x6c6a5f })
  if (o.displayOnly) return
  const lines = storeys(base, grille, 6)
  each(o, b.p, (f, j) => {
    const street = [15, 17, 18, 19, 22, 24, 26, 28].includes(j)
    if (j === 11 || j === 13) {
      // Glazed corner over the residents' door.
      curtain(o, f, base, condo.podium, 6, { glass: sky, slab: white, rib: white, bay: 3.2, panes: 2, slabHigh: 0.24, ribWide: 0.3, deep: 0.16 }, 40 + j)
      return
    }
    punched(o, f, base, grille, lines.length, bone, { bay: 4.3, wide: 2.5, high: 1.55, sill: 1.02, open: !street || j > 18, deep: 0.36, glass: 0x5b86a6 }, 61 + j)
    // The paired fans above the upper garage floor.
    f.plate(bone, f.m, (grille + condo.podium) / 2, 0.34, f.length, condo.podium - grille)
    const n = Math.floor(f.length / 4.3)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * f.length) / n
      f.plate(0x26292b, t, grille + 1.5, 0.36, 1.9, 1.7)
      if (near)
        for (let k = -2; k <= 2; k++) {
          const x = t + k * 0.2
          g.quad(f.at(x - 0.05, grille + 0.66, 0.39), f.at(x + 0.05, grille + 0.66, 0.39), f.at(x + 0.05 + k * 0.17, grille + 2.32, 0.39), f.at(x - 0.05 + k * 0.17, grille + 2.32, 0.39), white)
        }
    }
    shelf(f, white, f.m, f.length, condo.podium - 0.1, 0.3, 0.5, shade)
  })
  deck(o, b.p, condo.podium, 0x8d9284, white)
  // Pool terrace on the garage roof beside the tower.
  g.box(0x3f9bb0, ...at3(-668, 1072, condo.podium + 0.1), 5.5, 0.16, 15, -0.306)
  if (near)
    for (let i = 0; i < 6; i++) {
      g.oval(0x50703d, ...at3(-674.4, 1059 + i * 5.6, condo.podium + 2.7), 1.2, 1.5, 1.2)
      g.cyl(0x6c5c45, ...at3(-674.4, 1059 + i * 5.6, condo.podium + 1), 0.09, 2.6, 0, 0, 5)
    }
  const skin: Skin = { glass: sky, slab: 0xcfd6d6, rib: white, bay: 5.2, panes: 3, slabHigh: 0.26, ribWide: 0.34, deep: 0.14 }
  const flats = (p: Point[], y: number, Y: number, floors: number, long: number, seed: number) =>
    each(o, p, (f, j) => {
      const w = f.length
      if (w < 20) {
        curtain(o, f, y, Y, floors, { ...skin, bay: 20, ribWide: w > 9 ? 0.9 : 0.16, panes: Math.max(1, Math.round(w / 1.9)) }, seed + j * 11)
        return
      }
      const n = Math.round(w / long),
        pitch = w / n
      windows(f, 0x4c6e88, f.m, w, y, Y, 0, n * 4, floors, seed + j * 11)
      for (const h of [...storeys(y, Y, floors), Y - 0.3]) f.plate(0xc6c8c0, f.m, h + 0.16, near ? 0.05 : 0.2, w, 0.3)
      for (let i = 0; i <= n; i++) {
        const t = Math.min(w - 0.55, Math.max(0.55, i * pitch))
        // Pairs of fins either side of a glazed strip.
        if (near) pier(f, white, t, 1.1, y, Y + 1.9, 0.95)
        else f.plate(white, t, (y + Y + 1.9) / 2, 0.8, 1.1, Y + 1.9 - y)
        if (i < n) {
          pier(f, white, i * pitch + pitch * 0.3, 0.5, y, Y + 0.5, near ? 0.5 : 0.45)
          balconies(o, f, i * pitch + pitch * 0.62, pitch * 0.5, storeys(y, Y, floors, 1), 1.75, 0xd6d3c8, 0x747b7d)
        }
      }
    })
  flats(condo.wing, condo.podium, condo.wingTop, 9, 6.4, 700)
  deck(o, condo.wing, condo.wingTop, 0x8b9280, white)
  flats(condoTower, condo.podium, condo.roof, 38, 6.9, 900)
  deck(o, condoTower, condo.roof, 0x9ea09b, white, 1.3)
  plantRoom(o, -643, 1036, -624, 1049, condo.roof, 4)
  const house = [[-641, 1062.4], [-634.6, 1062.4], [-634.6, 1050], [-641, 1050]] as Point[]
  house.forEach(([u, v], i) => {
    const [U, V] = house[(i + 1) % 4]
    g.quad(at3(u, v, condo.roof), at3(U, V, condo.roof), at3(U, V, 160), at3(u, v, 160), bone)
  })
  g.cap(house.map(([u, v]) => { const [x, , z] = at3(u, v, 0); return [x, z] as Point }), 160, shade)
  // Lantern and mast.
  const [lx, , lz] = at3(-634.5, 1086.7, 0)
  for (const [y, Y, r] of [[condo.roof, 163.5, 4.4], [163.5, 169.4, 3.5], [169.4, condo.lantern, 2.6]]) {
    g.box(0xa9c6d4, lx, (y + Y) / 2, lz, r, Y - y, r, -0.306)
    o.light?.box(0xe9f1ff, lx, (y + Y) / 2, lz, r - 0.7, Y - y - 0.6, r - 0.7, -0.306)
    for (const h of [y, Y]) g.box(white, lx, h, lz, r + 0.4, 0.36, r + 0.4, -0.306)
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const c = Math.cos(0.306), q = Math.sin(0.306), a = (s * r) / 2, d = (t * r) / 2
      g.box(white, lx + a * c - d * q, (y + Y) / 2, lz + a * q + d * c, 0.34, Y - y, 0.34, -0.306)
    }
  }
  g.cyl(0xc4cbce, lx, 175, lz, 0.32, 6.2, 0, 0, 7)
  g.cyl(0xc4cbce, lx, 181.2, lz, 0.14, 6.4, 0, 0, 6)
}

// 110 San Antonio. Slate window wall between long white floor lines, each
// setback capped with a white frame and a dark strip of recessed balconies.
function lakeTower(o: Pass) {
  const { b, near } = o
  ground(o, shore.low, [0, 3, 4, 6, 8, 9, 14, 15, 17, 19], 0x7f7e78, { doors: { 19: [28] }, frame: 0x2f363b, lift: 5 })
  if (o.displayOnly) return
  deck(o, b.p, shore.low, 0x9a9a8f, 0xb9bab4)
  const skin: Skin = { glass: smoke, slab: 0xc9ccc9, rib: 0x515b63, bay: 3.1, panes: 2, slabHigh: 0.42, ribWide: 0.13, deep: 0.12, spandrel: 0x44515d }
  const mass = (p: Point[], y: number, Y: number, floors: number, seed: number, frame = true) => {
    each(o, p, (f, j) => {
      const w = f.length,
        slot = frame && w > 14 ? 3.4 : 0
      curtain(o, f, y, Y, floors, skin, seed + 31 * j, slot + (slot ? 0.9 : 0), w)
      if (slot) {
        windows(f, 0x3a4b59, 0.9 + slot / 2, slot, y, Y, 0.02, 2, floors, seed + j)
        balconies(o, f, 0.9 + slot / 2, slot, storeys(y, Y, floors, 1), 1.1, 0xc4c6c2, 0x5a646b)
        if (near) pier(f, white, 0.45, 0.9, y, Y + 1.2, 1.25)
        else f.plate(white, 0.45, (y + Y) / 2, 0.9, 0.9, Y - y + 1.2)
        pier(f, white, w - 0.35, 0.7, y, Y + 1.2, 0.7)
        shelf(f, white, f.m, w, Y - 0.2, 1.4, 0.75, 0xbdbdb6)
      }
    })
    deck(o, p, Y, 0xa0a19b, white)
  }
  // Garage screened by a white-lined louvre wall behind the shops.
  each(o, shore.garage, (f, j) => {
    curtain(o, f, shore.low, shore.garageTop, 5, { ...skin, glass: 0x39444d, slabHigh: 0.9, slab: 0xd0d1cc }, 1300 + j * 9)
  })
  deck(o, shore.garage, shore.garageTop, 0x7f8c70, white)
  o.g.box(0x3b93aa, ...at3(-574, 1275, shore.garageTop + 0.12), 18, 0.2, 7, -0.306)
  if (near)
    for (let i = 0; i < 8; i++) {
      o.g.box(0xe8e4d8, ...at3(-583 + i * 2.5, 1281.4, shore.garageTop + 0.3), 0.8, 0.34, 2, -0.306)
      o.g.oval(0x55753f, ...at3(-590, 1254 + i * 5.4, shore.garageTop + 1.6), 1.4, 1.5, 1.4)
    }
  mass(shore.terrace, shore.low, shore.terraceTop, 2, 1400, false)
  mass(shore.west, shore.low, shore.westTop, 11, 1500)
  mass(shore.south, shore.low, shore.southTop, 11, 1600)
  mass(shore.middle, shore.low, shore.middleTop, 25, 1700)
  mass(shore.tower, shore.low, shore.towerTop, 36, 1800)
  plantRoom(o, -541, 1231, -521, 1266, shore.towerTop, 9)
}

// 500 West Second. Folded mirror glass in four offset leaves.
function foldedGlass(o: Pass) {
  const { b } = o
  ground(o, 17.8, [4, 5, 7, 8, 10], 0x55595b, { doors: { 11: [10], 1: [30] }, frame: 0x23292e, lift: 5.6, bay: 7.4 })
  if (o.displayOnly) return
  const skin: Skin = { glass: deepBlue, slab: 0x7d98ab, rib: 0xa7bac6, bay: 3.05, panes: 2, slabHigh: 0.16, ribWide: 0.09, deep: 0.1, spandrel: 0x2e4a63 }
  each(o, b.p, (f, j) =>
    curtain(o, f, 17.8, folds.podium, 4, { ...skin, glass: 0x476a80, slab: 0xc9c6bb, slabHigh: 0.7, rib: 0xc9c6bb, ribWide: 0.4, deep: 0.3, spandrel: undefined, bay: 5.4 }, 2100 + j * 17)
  )
  deck(o, b.p, folds.podium, 0x7e8a72, 0xc9c6bb)
  const leaf = (p: Point[], Y: number, floors: number, seed: number, tint: number) => {
    each(o, p, (f, j) => {
      curtain(o, f, folds.podium, Y, floors, { ...skin, glass: tint }, seed + j * 23)
      // Open screen carried past the roof.
      f.plate(0x6f8da3, f.m, Y + 1.5, 0, f.length, 3)
      if (o.near) for (let i = 0; i <= f.length / 3; i++) f.plate(0xb8c8d1, i * 3, Y + 1.5, 0.06, 0.09, 3)
    })
    o.g.cap(p, Y, 0x8f9695)
  }
  leaf(folds.west, folds.westTop, 22, 2300, 0x3a6489)
  leaf(folds.north, folds.northTop, 25, 2500, 0x32587b)
  leaf(folds.east, folds.eastTop, 23, 2700, 0x3f6d92)
  leaf(folds.tower, folds.towerTop, 26, 2900, deepBlue)
  plantRoom(o, -590, 1179, -537, 1197, folds.towerTop, 21)
}

// 202 Nueces. A cantilevered box of pale blades above a glass lobby, a
// chamfered middle with planted terraces, and a tower of long balconies.
function hotelTower(o: Pass) {
  const { g, near } = o
  ground(o, hotel.lobby, [0, 1, 2], 0x4c4a45, { doors: { 3: [42] }, frame: 0x2a2521, lift: 6, bay: 5.6 })
  if (o.displayOnly) return
  // Charred timber soffit under the box.
  g.cap(hotel.screen, hotel.lobby + 0.02, 0x4b3a2d)
  each(o, hotel.screen, (f) => {
    const y = hotel.lobby,
      Y = hotel.screenTop,
      n = Math.round(f.length / 1.25)
    windows(f, 0x2f3d47, f.m, f.length, y, Y, 0, n, 2, 3100)
    for (let i = 0; i <= n; i++) {
      const t = Math.min(f.length - 0.2, Math.max(0.2, (i * f.length) / n))
      if (near) pier(f, white, t, 0.4, y + 0.5, Y - 0.5, 0.75)
      else f.plate(white, t, (y + Y) / 2, 0.7, 0.44, Y - y)
    }
    for (const h of [y, (y + Y) / 2 - 0.2, Y - 0.6]) shelf(f, white, f.m, f.length, h, 0.6, 0.82, 0xbfbcb2)
  })
  deck(o, hotel.screen, hotel.screenTop, 0x7d8b67, white, 1.1)
  const dark: Skin = { glass: 0x2c4257, slab: 0xc3c6c2, rib: 0x33424e, bay: 3, panes: 2, slabHigh: 0.3, ribWide: 0.1, deep: 0.3 }
  each(o, hotel.middle, (f, j) => curtain(o, f, hotel.screenTop, hotel.middleTop, 6, { ...dark, glass: 0x35504a }, 3200 + j * 7))
  deck(o, hotel.middle, hotel.middleTop, 0x73865d, 0xc3c6c2, 1.1)
  if (near)
    for (let i = 0; i < 9; i++)
      g.oval(i % 2 ? 0x5a7a44 : 0x46683d, ...at3(-667, 1167 + i * 3, hotel.middleTop + 1.2), 0.9, 0.9, 1.3)
  each(o, hotel.tower, (f, j) => {
    const west = j < 3 || j === 6
    curtain(o, f, hotel.screenTop, hotel.towerTop, 28, dark, 3300 + j * 13)
    if (west && f.length > 4)
      balconies(o, f, f.m, f.length - 0.8, storeys(hotel.screenTop, hotel.towerTop, 28, 1).filter((y) => j < 3 || y > hotel.middleTop), 1.35, 0xcfd0ca, 0x81909a, true)
    // Precast blades frame the Second Street and Nueces returns.
    if (j === 4 || j === 5 || j === 3) {
      const n = Math.max(1, Math.round(f.length / 4.4))
      for (let i = 0; i <= n; i++) {
        const t = Math.min(f.length - 0.35, Math.max(0.35, (i * f.length) / n))
        pier(f, bone, t, 0.7, hotel.screenTop, hotel.crownTop, near ? 0.62 : 0.6)
      }
    }
  })
  g.cap(hotel.tower, hotel.towerTop, 0x9d9e98)
  each(o, hotel.crown, (f) => {
    const n = Math.max(1, Math.round(f.length / 1.4))
    f.plate(0x39464f, f.m, (hotel.towerTop + hotel.crownTop) / 2, 0, f.length, hotel.crownTop - hotel.towerTop)
    for (let i = 0; i <= n; i++) f.plate(white, (i * f.length) / n, (hotel.towerTop + hotel.crownTop) / 2 + 0.4, 0.5, 0.55, hotel.crownTop - hotel.towerTop - 0.8)
    for (const h of [hotel.towerTop + 0.4, hotel.crownTop - 0.9]) shelf(f, white, f.m, f.length, h, 0.9, 0.7, shade)
  })
  g.cap(hotel.crown, hotel.crownTop - 0.4, 0x8d8f8a)
}

// 401 West Fourth. A soft-cornered glass shaft with fine bright fins above
// the open plaza on Republic Square.
function squareTower(o: Pass) {
  const { near } = o
  ground(o, square.plaza, [0, 1, 4, 6, 8, 10, 12, 13], 0xb9b4a6, { doors: { 8: [10] }, frame: 0x8d8a80, lift: 7.6, bay: 8.2 })
  if (o.displayOnly) return
  each(o, o.b.p, (f) => shelf(f, 0xd8d4c8, f.m, f.length, square.plaza - 0.6, 0.6, 1.6, 0x9a7650))
  deck(o, o.b.p, square.plaza, 0x7d8a66, 0xd8d4c8)
  each(o, square.garage, (f, j) => {
    const y = square.plaza,
      Y = square.garageTop - 5
    // Pleated metal veil over the parking floors.
    f.plate(0x59646b, f.m, (y + Y) / 2, 0, f.length, Y - y)
    const n = Math.round(f.length / (near ? 1.15 : 2.3))
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * f.length) / n
      f.plate((i + j) % 3 ? 0xa9b2b5 : 0xc6cccb, t, (y + Y) / 2, 0.28, (f.length / n) * 0.46, Y - y)
    }
    for (const h of storeys(y, Y, 9, 1)) f.plate(0x3d474d, f.m, h, 0.3, f.length, 0.16)
    curtain(o, f, Y, square.garageTop, 1, { glass: 0x41677f, slab: white, rib: 0xc6cccb, bay: 3, panes: 2, slabHigh: 0.4, ribWide: 0.12, deep: 0.2 }, 4000 + j)
  })
  deck(o, square.garage, square.garageTop, 0x73855c, white)
  const skin: Skin = { glass: 0x4b7896, slab: 0xb7cbd3, rib: 0xdde4e4, bay: 3.05, panes: 2, slabHigh: 0.2, ribWide: 0.14, deep: 0.34, spandrel: 0x3b617c }
  const shaft = (p: Point[], y: number, Y: number, floors: number, seed: number) => {
    each(o, p, (f, j) => curtain(o, f, y, Y, floors, { ...skin, ribWide: f.length > 6 ? 0.14 : 0.08 }, seed + j * 19))
    deck(o, p, Y, 0x7e8c74, 0xc9d3d3)
  }
  shaft(square.office, square.garageTop, square.officeTop, 21, 4100)
  shaft(square.upper, square.officeTop, square.upperTop, 14, 4300)
  shaft(square.crown, square.upperTop, square.crownTop, 5, 4500)
  plantRoom(o, -472, 1052, -427, 1081, square.crownTop, 33)
}

// 421 West Third. Shops and stoops below a long slab over a planted court.
function courtyardFlats(o: Pass) {
  const { b, near } = o
  ground(o, 17.8, [0, 1, 3, 4, 6, 10, 12, 14, 16, 17, 19], 0x8d8172, { doors: { 19: [38] }, frame: 0x44403a, lift: 4.7, bay: 5.6 })
  if (o.displayOnly) return
  const brick = 0x9b6249
  each(o, b.p, (f, j) => {
    const w = f.length
    if (w < 5) {
      f.plate(0xcfc4ad, f.m, (17.8 + second.shops) / 2, 0.18, w, second.shops - 17.8)
      return
    }
    punched(o, f, 17.8, second.shops, 2, Math.floor(j / 3) % 2 ? 0xcfc4ad : brick, { bay: 3.7, wide: 2.1, high: 2.2, sill: 0.7, deep: 0.3, glass: 0x51707f, trim: 0xd9d0bd }, 5000 + j * 7)
    const n = Math.floor(w / 11)
    for (let i = 0; i < n; i++) balconies(o, f, ((i + 0.5) * w) / n, 3.2, storeys(17.8, second.shops, 2), 1.2, 0xbfc0ba, 0x4f585c)
  })
  deck(o, b.p, second.shops, 0x7f8f68, 0xcfc4ad)
  for (const [p, Y] of [[second.court, second.courtTop], [second.club, second.clubTop]] as const) {
    each(o, p, (f, j) => punched(o, f, second.shops, Y, Y > 32 ? 2 : 1, 0xc9c3b3, { bay: 4, wide: 2.6, high: 2.1, sill: 0.6, deep: 0.2, glass: 0x51707f }, 5200 + j))
    deck(o, p, Y, 0x9a9b90, 0xc9c3b3)
  }
  if (near)
    for (let i = 0; i < 10; i++) {
      const [x, y, z] = at3(-478 + (i % 5) * 16, 1183 + 12 * Math.floor(i / 5), second.shops)
      o.g.cyl(0x6d5a43, x, y + 1.2, z, 0.1, 2.5, 0, 0, 5)
      o.g.oval(0x5b7b44, x, y + 3.2, z, 1.9, 1.7, 1.9)
    }
  each(o, second.tower, (f, j) => {
    const w = f.length,
      y = second.courtTop - 3.6,
      Y = second.towerTop
    if (w < 40) {
      curtain(o, f, y, Y, 15, { glass: 0x4f7f9c, slab: 0xd5d6cf, rib: 0xd5d6cf, bay: 3.2, panes: 2, slabHigh: 0.36, ribWide: 0.2, deep: 0.24 }, 5400 + j)
      return
    }
    // Alternating glazed bows and warm panel bays with recessed balconies.
    const n = 6,
      pitch = w / n
    for (let i = 0; i < n; i++) {
      const a = i * pitch,
        m = a + pitch * 0.62
      if (i % 2 === (j ? 1 : 0)) curtain(o, f, y, Y, 15, { glass: 0x4f7f9c, slab: 0xd5d6cf, rib: 0xd5d6cf, bay: 2.6, panes: 1, slabHigh: 0.36, ribWide: 0.12, deep: 0.5 }, 5500 + i, a, a + pitch)
      else {
        punched(o, f, y, Y, 15, i % 4 === 1 ? 0xb8764c : 0xb7b9b3, { bay: 3.4, wide: 2, high: 1.9, sill: 0.65, deep: 0.24, glass: 0x456476 }, 5600 + i, a, a + pitch)
        balconies(o, f, m, 4, storeys(y, Y, 15, 1), 1.5, 0xc9cac4, 0x5c666a)
      }
    }
    shelf(f, 0xd5d6cf, f.m, w, Y + 0.4, 0.5, 1.4, 0xa9793f)
  })
  deck(o, second.tower, second.towerTop, 0xa3a49c, 0xd5d6cf)
  each(o, second.corner, (f, j) => curtain(o, f, second.towerTop, second.cornerTop, 1, { glass: 0x4f7f9c, slab: white, rib: 0xd5d6cf, bay: 3, panes: 1, slabHigh: 0.4, ribWide: 0.2, deep: 0.2 }, 5800 + j))
  deck(o, second.corner, second.cornerTop, 0x9a9b95, white, 0.6)
  plantRoom(o, -455, 1125, -406, 1144, second.towerTop, 17)
}

// 400 West César Chávez. Tall limestone piers in front of green glass, with
// a recessed attic below a wide dark roof. It mirrors its twin past City Hall.
function lakeOffices(o: Pass) {
  const { b, near } = o
  const shops = [0, 1, 7, 9]
  ground(o, 17.4, shops, 0x94836a, { doors: { 9: [6] }, frame: 0x54483a, lift: 5, bay: 7.1 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length,
      y = 17.4,
      Y = lab.wall
    curtain(o, f, y, Y, 4, { glass: teal, slab: 0x8fb0ac, rib: 0x54666a, bay: 2.4, panes: 1, slabHigh: 0.3, ribWide: 0.08, deep: 0.1, spandrel: 0x7ba19d }, 6000 + j * 9)
    const n = Math.max(1, Math.round(w / 7.1))
    for (let i = 0; i <= n; i++) {
      const t = Math.min(w - 0.75, Math.max(0.75, (i * w) / n))
      pier(f, sandstone, t, 1.5, y - 0.4, Y - (i % 2 ? 2.4 : 0.2), 0.7)
      if (near) for (let k = 1; k < 8; k++) f.plate(0xb79768, t, y + k * 1.8, 0.712, 1.5, 0.04)
    }
    shelf(f, 0x44494a, f.m, w, Y - 0.2, 0.4, 1.1, 0x6b5a45)
  })
  deck(o, b.p, lab.wall, 0x8c9084, 0x8fb0ac, 1.05)
  each(o, lab.attic, (f, j) => {
    curtain(o, f, lab.wall, lab.atticTop, 1, { glass: 0x5d8b8d, slab: 0x5f6b6b, rib: 0x5f6b6b, bay: 2.4, panes: 1, slabHigh: 0.24, ribWide: 0.12, deep: 0.12 }, 6200 + j * 5)
    shelf(f, 0x3d4344, f.m, f.length + 3, lab.atticTop, 0.35, 1.7, 0x80694d)
  })
  o.g.cap(lab.attic, lab.atticTop + 0.34, 0x90928b)
  each(o, lab.frame, (f) => {
    f.plate(0x6c7270, f.m, (lab.atticTop + lab.frameTop) / 2, 0, f.length, lab.frameTop - lab.atticTop)
    if (near) for (let i = 0; i < f.length; i += 0.7) f.plate(0x4d5353, i + 0.35, (lab.atticTop + lab.frameTop) / 2, 0.05, 0.16, 4)
  })
  o.g.cap(lab.frame, lab.frameTop, 0x7f8381)
  plantRoom(o, -481, 1232, -430, 1263, lab.atticTop + 0.34, 41)
}

// 501 West Fifth. Limestone leaves pinwheel round a cube, each sliding past
// the next at a narrow full-height reveal, with scattered slot windows.
function courthouse(o: Pass) {
  const { b, near } = o,
    stone = 0xddd6c5,
    seam = 0xc6bfad
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length,
      Y = court.body,
      base = 17.2
    if (w < 6) {
      skirt(o, f, base, stone, 0.3)
      return void f.plate(stone, f.m, (base + Y) / 2, 0.3, w, Y - base)
    }
    skirt(o, f, base, 0x74746e)
    windows(f, 0x46606c, f.m, w, base, Y, 0.05, Math.round(w / 1.8), 8, 7000 + j * 41)
    const n = Math.max(2, Math.round(w / 11)),
      pitch = w / n
    for (let i = 0; i < n; i++) {
      const cut = 0.55 + 0.45 * ((i * 7 + j * 3) % 3),
        a = i * pitch,
        e = a + pitch - (i === n - 1 ? 0 : cut),
        // The south and east leaves lift clear of the public lobby.
        low = [2, 0].includes(j) && i < n - 1 ? 22.6 + ((i + j) % 2) * 1.2 : base - 0.2,
        high = Y - (i % 2) * 0.9,
        out = near ? 0.62 + 0.24 * (i % 2) : 0.7
      if (near) pier(f, stone, (a + e) / 2, e - a, low, high, out)
      else f.plate(stone, (a + e) / 2, (low + high) / 2, out, e - a, high - low)
      if (near) {
        const rows = Math.round((high - low) / 2.6)
        for (let k = 1; k < rows; k++) f.plate(seam, (a + e) / 2, low + ((high - low) * k) / rows, out + 0.012, e - a, 0.045)
        for (let k = 1; k < 4; k++) f.plate(seam, a + ((e - a) * k) / 4, (low + high) / 2, out + 0.012, 0.045, high - low)
      }
      for (let k = 0; k < 7; k++) {
        const h = 24.6 + k * 3.66,
          wide = 0.9 + 0.9 * ((k * 5 + i * 3 + j) % 3)
        if (h < low + 1 || h > high - 2.2) continue
        const t = a + 1.5 + (e - a - 3 - wide) * (((k * 7 + i * 5 + j * 3) % 8) / 7) + wide / 2
        windows(f, 0x33505e, t, wide, h - 1.35, h + 1.35, out + 0.02, Math.max(1, Math.round(wide)), 1, 7300 + i * 5 + k)
        if (near) f.plate(0xf0ebdd, t, h - 1.42, out + 0.05, wide + 0.16, 0.12)
      }
    }
  })
  deck(o, b.p, court.body, 0xaaa99f, stone, 1.1)
  each(o, court.high, (f, j) => {
    f.plate(stone, f.m, (court.body + court.highTop) / 2, 0, f.length, court.highTop - court.body)
    windows(f, 0x46606c, f.length * 0.6, f.length * 0.4, court.body + 1.4, court.highTop - 0.8, 0.05, 8, 1, 7500 + j)
  })
  deck(o, court.high, court.highTop, 0xaaa99f, stone, 0.8)
  each(o, court.crown, (f) => f.plate(0x8f938f, f.m, (court.highTop + court.crownTop) / 2, 0, f.length, court.crownTop - court.highTop))
  o.g.cap(court.crown, court.crownTop, 0x82857f)
}

// 501 West Third. Brick studios with tall practice-room glass.
function studios(o: Pass) {
  const { b } = o
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length
    skirt(o, f, 13.6, 0x55504a)
    if (w < 9) return void f.plate(0x8f4f3b, f.m, (13.6 + dances.body) / 2, 0.2, w, dances.body - 13.6)
    punched(o, f, 13.6, dances.body, 2, j === 11 || j === 0 ? 0xa35b43 : 0x8f4f3b, { bay: 5.2, wide: 3.5, high: 2.5, sill: 0.75, deep: 0.34, glass: 0x4a6c79, trim: 0xd3c6ac }, 8000 + j * 3)
    shelf(f, 0x3f4547, f.m, w, dances.body - 0.2, 0.3, 0.6)
  })
  deck(o, b.p, dances.body, 0xb9b8ae, 0x8f4f3b, 0.8)
  each(o, dances.high, (f, j) => {
    f.plate(0xb7bab4, f.m, (dances.body + dances.highTop) / 2, 0, f.length, dances.highTop - dances.body)
    windows(f, 0x64899a, f.m, f.length * 0.86, dances.body + 0.5, dances.highTop - 0.2, 0.04, 16, 1, 8100 + j)
  })
  o.g.cap(dances.high, dances.highTop, 0xc4c4bb)
  plantRoom(o, -583, 1144, -528, 1151, dances.body, 6)
}

// The state garage: poured frames, open floors and a stair tower.
function stateParking(o: Pass) {
  const { b, near } = o,
    concrete = 0xc3b9a4
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    const w = f.length,
      y = 16.2,
      Y = garage.low
    skirt(o, f, y, 0xa79c87)
    for (const t of j === 0 ? [32] : j === 3 ? [20] : []) opening(o, f, t, 6.4)
    f.plate(0x1a1e20, f.m, (y + Y) / 2, 0.12, w, Y - y)
    for (let k = 0; k <= 3; k++) {
      const h = y + (k * (Y - y)) / 3
      if (near) shelf(f, concrete, f.m, w, h - 0.2, 1.25, 0.32, 0x8b8577)
      else f.plate(concrete, f.m, h + 0.4, 0.3, w, 1.25)
      if (near) f.plate(0x8a8d8a, f.m, h + 1.36, 0.12, w, 0.06)
    }
    const n = Math.round(w / 8.2)
    for (let i = 0; i <= n; i++) {
      const t = Math.min(w - 0.45, Math.max(0.45, (i * w) / n))
      pier(f, 0xd2c8b3, t, 0.9, y - 3, Y + 1.05, near ? 0.5 : 0.45)
    }
    if (near)
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 3; k++)
          if ((i * 5 + k * 3 + j) % 4) o.light?.quad(f.at((i + 0.3) * (w / n), y + (k + 1) * 3.05 - 0.42, 0.02), f.at((i + 0.7) * (w / n), y + (k + 1) * 3.05 - 0.42, 0.02), f.at((i + 0.7) * (w / n), y + (k + 1) * 3.05 - 0.3, 0.02), f.at((i + 0.3) * (w / n), y + (k + 1) * 3.05 - 0.3, 0.02), 0xcfd8d2)
  })
  deck(o, b.p, garage.low, 0x9b9a92, concrete, 1.05)
  deck(o, garage.west, garage.westTop, 0x9b9a92, concrete, 1.05)
  each(o, garage.west, (f) => f.plate(concrete, f.m, (garage.low + garage.westTop) / 2, 0, f.length, garage.westTop - garage.low))
  for (const [p, y, Y] of [[garage.stair, garage.low, garage.stairTop], [garage.tank, garage.stairTop, garage.tankTop]] as const) {
    each(o, p, (f, j) => {
      punched(o, f, y, Y, 2, 0xcabfa9, { bay: 5.4, wide: 1.6, high: 2.2, sill: 1, deep: 0.2, glass: 0x4b6069 }, 8300 + j)
    })
    deck(o, p, Y, 0x8f9089, 0xcabfa9, 0.7)
  }
  if (near)
    for (let i = 0; i < 7; i++) {
      const u = -588 + i * 5
      o.g.box(0xdcdccf, ...at3(u, 1052, garage.westTop + 0.02), 0.12, 0.02, 10.4, -0.306)
    }
}

// 605 West Fourth. Low brick laboratory above the creek.
function laboratory(o: Pass) {
  const { b } = o
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    skirt(o, f, 13.4, 0x8f5f47)
    shelf(f, 0xcdbda0, f.m, f.length, 13.1, 0.4, 0.2)
    punched(o, f, 13.4, 24.5, 3, 0x9d6a4f, { bay: 3.5, wide: 1.9, high: 1.9, sill: 0.95, deep: 0.26, glass: 0x4b6475, trim: 0xcdbda0 }, 8500 + j * 5)
    shelf(f, 0xd6cab2, f.m, f.length, 24.1, 0.4, 0.42)
  })
  deck(o, b.p, 24.5, 0xb4b2a7, 0x9d6a4f, 0.9)
  plantRoom(o, -692, 1014, -666, 1044, 24.5, 12)
}

const drawings: Record<string, (o: Pass) => void> = {
  [condos]: condominiums,
  [northshore]: lakeTower,
  [folded]: foldedGlass,
  [proper]: hotelTower,
  [republic]: squareTower,
  [amli]: courtyardFlats,
  [labs]: lakeOffices,
  [federal]: courthouse,
  [dance]: studios,
  [stateDeck]: stateParking,
  [rhode]: laboratory,
}
export function secondTowers(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, light?: Batch) {
  const start = g.uv.length
  drawings[b.id]({ b, g, ground, near, light })
  probeWindows(g, start, probe)
}
export function secondTowerDisplays(b: Building, g: Batch, ground: Ground) {
  drawings[b.id]({ b, g, ground, near: true, displayOnly: true })
}
