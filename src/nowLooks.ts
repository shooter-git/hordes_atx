import type { Building } from './world'
import { isGone, nowHeight, nowRows } from './nowPlan'
import { garage, hall, house, laboratory, limestone, office, store, tower, walkup, type Style } from './uptownLooks'
import type { Look } from './uptownKit'
import { isShed } from './substationPlan'

// Materials of the buildings in src/data/buildingsNow.json. The new towers
// follow street photographs of 2025 and 2026 and their architects' own pages;
// the older blocks follow street photographs of 2017 to 2025, and only where
// the City has recorded no work since (docs/buildings-now.md).
const granite = 0xb18d7f, // Sunset red, as on the Capitol.
  pale = 0xd9d0bf,
  white = 0xe6e5df,
  bronze = 0x4a3f38
const blank = (paint: number, rest: Partial<Look> = {}): Style => ({ kind: 'shed', look: { clad: 'plain', paint, trim: 0x8b8880, street: 'blank', ...rest } })
/** Glass from slab to slab between thin bands. */
const curtain = (glass: number, band: number, rest: Partial<Look> = {}) =>
  office(band, { clad: 'plain', ribbon: true, glass, frame: 0x8fa0a6, w: 1, h: 0.76, sill: 0.12, deep: 0.08, pitch: 1.6, floor: 4.2, ...rest })
const flats = (paint: number, trim: number, rest: Partial<Look> = {}) => tower(paint, trim, { foot: undefined, street: 'lobby', ...rest })
/** Restyle the parts of one building by their height above its street. */
const steps = (id: string, base: Style, ...parts: [number, Style][]): Style => ({
  ...base,
  tier: (top) => parts.find(([h]) => top - nowRows[id].y < h)?.[1] ?? base,
})
let rows: Record<string, Style> | undefined
// Built on first use: the shared looks and this table import one another.
const table = (): Record<string, Style> => {
  const redOffice = (rest: Partial<Look> = {}): Style => ({
    kind: 'office',
    look: office(granite, { clad: 'stone', pitch: 2.9, floor: 4.6, w: 0.68, h: 0.8, sill: 0.1, deep: 0.34, panes: 2, glass: 0x4d626d, frame: bronze, fins: 2.9, parapet: 1.4, foot: { clad: 'plain', paint: 0x5b5450, h: 8.6 }, ...rest }),
  })
  const plant = blank(0xb9bab4, { parapet: 0.2 })
  const teal = curtain(0x2d5666, 0x79b9b0, { pitch: 1.55, floor: 4.55, foot: { clad: 'stone', paint: 0xc6b797, h: 5 }, street: 'shops' })
  const unionTower = (id: string) => {
    const slab: Style = { kind: 'tower', look: flats(0xd8d5cd, 0x5a3b30, { w: 0.62, h: 0.62, sill: 0.18, pitch: 3, floor: 3.05, balcony: 0, parapet: 1.2 }) }
    return steps(id, slab, [14, { kind: 'office', look: office(0xa06a50, { clad: 'brick', pitch: 3.6, floor: 4.2, w: 0.6, h: 0.6 }) }], [99, slab], [120, plant])
  }
  return {
    // Two blocks of flats by the rail plaza on the east side, from street photographs of December 2019:
    // white plaster, and blue-grey panels over dark brown brick.
    '528818': { kind: 'tower', look: flats(0xe2dfd8, 0x6f7478, { balcony: 3, w: 0.5, floor: 3.4 }) },
    '465277': { kind: 'tower', look: tower(0x74808a, 0x3f4448, { balcony: 3, w: 0.52, floor: 3.4, foot: { clad: 'brick', paint: 0x5a4438, h: 7 } }) },
    // Two State offices in red granite and glass: finished outside, not yet moved into.
    'now-1501': steps('now-1501', redOffice(), [28, redOffice({ glass: 0x5f7884 })], [38, redOffice()], [99, plant]),
    'now-1500': steps('now-1500', redOffice({ paint: 0x6b574c, foot: { clad: 'plain', paint: 0x8f8477, h: 5.2 } }), [24, redOffice({ paint: 0x6b574c, foot: { clad: 'plain', paint: 0x8f8477, h: 5.2 } })], [99, plant]),
    // Zilker Point: sea-green glass, with sunshades down its bowed east side.
    'now-218': steps('now-218', { kind: 'office', look: teal }, [23, { kind: 'office', look: teal }], [28, { kind: 'office', look: { ...teal, bands: true, floor: 1.5, h: 0.8, sill: 0.1, trim: 0xb9d3cf } }], [34, { kind: 'office', look: teal }], [99, plant]),
    // Villas on 24th: folded white panels over a dark pleated garage, and a glass crown.
    'now-2313': steps(
      'now-2313',
      { kind: 'tower', look: flats(white, 0xf1f0ea, { w: 0.52, h: 0.74, sill: 0.13, pitch: 2.6, floor: 2.84, balcony: 0, panes: 1, glass: 0x2f4c5e, fins: 2.6, parapet: 1.2 }) },
      [18, { kind: 'office', look: office(0x45474a, { clad: 'plain', w: 0.3, h: 0.3, sill: 0.4, pitch: 3, floor: 3.5, fins: 1.1, glass: 0x1e2224, parapet: 1.1, foot: { clad: 'plain', paint: 0x2f3133, h: 5 } }) }],
      [90, { kind: 'tower', look: flats(white, 0xf1f0ea, { w: 0.52, h: 0.74, sill: 0.13, pitch: 2.6, floor: 2.84, balcony: 0, panes: 1, glass: 0x2f4c5e, fins: 2.6, parapet: 1.2 }) }],
      [99, { kind: 'office', look: curtain(0x5b929b, 0xd9e2e0, { floor: 3.4 }) }]
    ),
    // Icon: slender white uprights and a double-height glass crown.
    'now-2200': steps(
      'now-2200',
      { kind: 'tower', look: flats(0xe9eae7, 0xf4f4f0, { w: 0.58, h: 0.84, sill: 0.08, pitch: 2.3, floor: 2.86, balcony: 0, panes: 1, glass: 0x5d7f96, fins: 2.3, parapet: 1.3, foot: { clad: 'plain', paint: 0x2b2a2b, h: 5.6 } }) },
      [99, { kind: 'office', look: curtain(0x7ba3ad, 0xe6eae8, { floor: 6.9, h: 0.88, sill: 0.05, pitch: 1.4 }) }]
    ),
    // Infinity Views: two glazed floors over open parking, under a broad white roof.
    'now-809': steps('now-809', { kind: 'office', look: curtain(0x44808b, 0x33464d, { floor: 4.7, h: 0.86, sill: 0.07, pitch: 2.1, trim: 0xe9e8e2, brim: 1.7, parapet: 0.35, foot: { clad: 'concrete', paint: 0xb6ab98, h: 5 } }) }, [15, { kind: 'office', look: curtain(0x44808b, 0x33464d, { floor: 4.7, h: 0.86, sill: 0.07, pitch: 2.1, trim: 0xe9e8e2, brim: 1.7, parapet: 0.35, foot: { clad: 'concrete', paint: 0xb6ab98, h: 5 } }) }], [99, plant]),
    // The football hall: tall ribs of tan metal over a glazed foot.
    'now-1925': { kind: 'store', look: store('plain', 0xb98f5f, 0x8f6a42, { w: 0, h: 0.01, fins: 1.05, street: 'blank', floor: 9, roof: 0xe4e3dd, parapet: 1.2 }) },
    // The engineering building: a bar of grey and white panels over limestone and terracotta.
    '507893': steps(
      '507893',
      { kind: 'lab', look: laboratory({ clad: 'plain', paint: 0xd3d8da, trim: 0xb8bfc2, w: 0.52, h: 0.62, sill: 0.2, pitch: 1.9, floor: 4.5, deep: 0.16, bands: true, glass: 0x4a6b7d, foot: undefined, sills: false, parapet: 1.6 }) },
      [7, { kind: 'lab', look: limestone({ w: 0.76, h: 0.7, sill: 0.12, floor: 6, arched: false, foot: undefined, glass: 0x3d4f57, tile: false, roof: 0x8f8d87 }) }],
      [11, { kind: 'office', look: curtain(0x3d5058, 0xb9643c, { floor: 4.2, h: 0.5, sill: 0.25, parapet: 0.6 }) }],
      [34, { kind: 'lab', look: laboratory({ clad: 'plain', paint: 0xd3d8da, trim: 0xb8bfc2, w: 0.52, h: 0.62, sill: 0.2, pitch: 1.9, floor: 4.5, deep: 0.16, bands: true, glass: 0x4a6b7d, foot: undefined, sills: false, parapet: 1.6 }) }],
      [99, plant]
    ),
    '510490': steps('510490', { kind: 'office', look: office(0xd5cfc2, { ribbon: true, h: 0.5, foot: { clad: 'concrete', paint: 0xa9a294, h: 5.6 } }) }, [16, { kind: 'office', look: office(0xd5cfc2, { ribbon: true, h: 0.5, foot: { clad: 'concrete', paint: 0xa9a294, h: 5.6 } }) }], [99, plant]),
    // RiverSouth: blue glass over five garage decks behind bronze blades.
    '588686': steps(
      '588686',
      { kind: 'office', look: curtain(0x3f5f86, 0x54709a, { floor: 4.1, h: 0.84, sill: 0.08, pitch: 1.5, parapet: 1.6 }) },
      [21, { kind: 'garage', look: garage('plain', 0x55504a, { fins: 0.8, floor: 3.4, pitch: 9, parapet: 1.1, foot: { clad: 'stone', paint: 0xc3ab86, h: 5.4 } }) }],
      [60, { kind: 'office', look: curtain(0x3f5f86, 0x54709a, { floor: 4.1, h: 0.84, sill: 0.08, pitch: 1.5, parapet: 1.6 }) }],
      [99, plant]
    ),
    // Horizon Bank: dark garage strips between bands of glass, then glass to the roof.
    '663192': steps(
      '663192',
      { kind: 'office', look: curtain(0x4a6791, 0x7f97bd, { floor: 4, h: 0.8, sill: 0.1, parapet: 1.8 }) },
      [64, { kind: 'office', split: [27, { kind: 'office', look: curtain(0x1f2529, 0x7f9bb4, { floor: 3.5, h: 0.52, sill: 0.3, foot: { clad: 'concrete', paint: 0xa6a49d, h: 5.6 } }) }], look: curtain(0x4a6791, 0x7f97bd, { floor: 4, h: 0.8, sill: 0.1, parapet: 1.8 }) }],
      [99, plant]
    ),
    // Union on San Antonio and Waterloo Tower: slabs of flats over their garages.
    '512858': unionTower('512858'),
    '696525': unionTower('696525'),
    '594352': steps(
      '594352',
      { kind: 'tower', look: flats(0xdcd9d0, 0x55585a, { w: 0.56, h: 0.6, sill: 0.2, pitch: 3, floor: 2.95, balcony: 0, glass: 0x4d6675, parapet: 1.2 }) },
      [23, { kind: 'garage', look: garage('concrete', 0x8f8c86, { street: 'lobby' }) }],
      [95, { kind: 'tower', look: flats(0xdcd9d0, 0x55585a, { w: 0.56, h: 0.6, sill: 0.2, pitch: 3, floor: 2.95, balcony: 0, glass: 0x4d6675, parapet: 1.2 }) }],
      [99, plant]
    ),
    // The old opera house on Academy Drive: a tall hall under a plain white roof.
    '652537': { kind: 'store', look: store('plain', 0xb7a48c, 0x6f6558, { w: 0.16, h: 0.3, sill: 0.5, pitch: 6, floor: 5.4, street: 'blank', roof: 0xe2e0da, parapet: 0.5 }) },
    // The Loren: a pale stone grid filled with teal glass, over two storeys of grey stone.
    '432169': { kind: 'office', look: office(0xc2b5a4, { clad: 'stone', pitch: 4.6, floor: 3.9, w: 0.8, h: 0.82, sill: 0.08, deep: 0.35, panes: 2, glass: 0x2f6a70, frame: 0x6a6258, foot: { clad: 'stone', paint: 0x9d978d, h: 7.4 } }) },
    // State offices about the Capitol, most of them in the same red granite.
    '486339': steps(
      '486339',
      { kind: 'office', look: office(0xe2d8c2, { clad: 'stone', pitch: 5.6, floor: 4.1, w: 0.8, h: 0.42, sill: 0.3, deep: 0.55, panes: 4, glass: 0x2a333b, parapet: 1.2 }) },
      [8.5, { kind: 'office', look: office(0xb9a496, { clad: 'stone', pitch: 5.6, floor: 4, w: 0.72, h: 0.42, sill: 0.3, deep: 0.55, panes: 4, glass: 0x2a333b }) }]
    ),
    '570309': { kind: 'office', look: office(0xbd9a68, { clad: 'brick', pitch: 4.6, floor: 5, w: 0.16, h: 0.92, sill: 0.04, deep: 0.2, panes: 1, glass: 0x2a2e30 }) },
    '677012': { kind: 'office', look: office(0xcfc0a4, { clad: 'stone', pitch: 3.3, floor: 4.3, w: 0.7, h: 0.6, sill: 0.2, panes: 3, glass: 0x4b6270, foot: { clad: 'stone', paint: 0xb58f78, h: 5 } }) },
    '732950': { kind: 'office', look: office(0xb39f95, { clad: 'stone', pitch: 3.1, floor: 4.2, w: 0.17, h: 0.88, sill: 0.06, deep: 0.35, panes: 1, trim: 0xcfc5bb, glass: 0x23292c, foot: { clad: 'stone', paint: 0x9f8880, h: 5 } }) },
    '698916': { kind: 'office', look: curtain(0x262d31, 0x3a4246, { floor: 3.9, h: 0.86, sill: 0.06, trim: 0xc9c2b4 }) },
    '677882': { kind: 'office', look: office(0x9a6250, { clad: 'brick', pitch: 3.2, floor: 4, w: 0.4, h: 0.5 }) },
    // The insurance annex beside the old Land Office: upright ribs with dark glass between them.
    '683563': { kind: 'office', look: office(0xb5a398, { clad: 'stone', pitch: 2.3, floor: 4.4, w: 0.42, h: 0.95, sill: 0.02, deep: 0.5, panes: 1, sills: false, glass: 0x23292c }) },
    '485600': { kind: 'office', look: office(0xd5c9b0, { clad: 'stone', pitch: 1.8, floor: 4.6, w: 0.5, h: 0.86, sill: 0.07, deep: 0.6, panes: 1, glass: 0x2b3135 }) },
    '717464': { kind: 'office', look: curtain(0x35566b, white, { floor: 4.3, h: 0.56, sill: 0.24 }) },
    '719933': { kind: 'office', look: office(0xd9d3c3, { pitch: 3.6, floor: 3.7, w: 0.8, h: 0.6, sill: 0.2, deep: 0.9, glass: 0x3a4951 }) },
    '654319': { kind: 'office', look: office(0xdedcd5, { ribbon: true, floor: 3.7, h: 0.56, sill: 0.22, glass: 0x46616d, foot: { clad: 'plain', paint: 0x5a5c5b, h: 5 } }) },
    '714806': { kind: 'office', look: office(0xcbb999, { clad: 'stone', pitch: 2.9, floor: 4, w: 0.36, h: 0.56, sill: 0.24, deep: 0.3, panes: 1, glass: 0x35566a, foot: { clad: 'stone', paint: 0xc0ab8a, h: 8.2 } }) },
    '465998': { kind: 'office', look: office(0xd6d5cd, { pitch: 3.7, floor: 3, w: 0.52, h: 0.52, deep: 0.5 }) },
    // Garages.
    '592310': { kind: 'garage', look: garage('concrete', 0x7d5a4f) },
    '529639': { kind: 'garage', look: garage('concrete', 0x6f6058) },
    '625277': { kind: 'garage', look: garage('concrete', 0x86594c) },
    '611055': { kind: 'garage', look: garage('brick', 0x8f4f3d, { street: 'shops' }) },
    '698178': { kind: 'garage', look: garage('plain', 0xd8b26a, { street: 'shops' }) },
    '119940': { kind: 'garage', look: garage('plain', 0xd8c7a5) },
    '624194': { kind: 'garage', look: garage('concrete', 0xc9bfa9) },
    // Colleges, hotels and flats.
    '622995': { kind: 'hall', look: hall({ paint: 0xb98f62, arched: true, pitch: 3.6, floor: 4.4, w: 0.5, h: 0.58, foot: undefined, tile: false, roof: 0x8f8a80 }) },
    '733914': { kind: 'tower', look: flats(0x9d3f37, 0xd9c9a8, { w: 0.42, h: 0.52, sill: 0.26, balcony: 0, pitch: 3.6 }) },
    '696594': { kind: 'tower', look: flats(0xcbb999, 0x5f5247, { w: 0.42, h: 0.52, sill: 0.26, balcony: 0, pitch: 3.6 }) },
    '257277': { kind: 'tower', look: flats(0xcdbfa6, 0xe9e2d2, { w: 0.56, balcony: 2, pitch: 3.8 }) },
    '596833': { kind: 'tower', look: flats(0xb0714e, 0xd8c8ad, { clad: 'brick', w: 0.44, h: 0.48, sill: 0.28, balcony: 0, pitch: 3.4 }) },
    '652015': { kind: 'hall', look: hall({ clad: 'concrete', paint: white, trim: 0xf0efe9, pitch: 6, floor: 6, w: 0.26, h: 0.66, sill: 0.1, foot: undefined, tile: false, roof: 0xb7b5ae, parapet: 0.8 }) },
    // Cooling towers and a tank of chilled water on the campus.
    'now-1': blank(0x8d948f, { roof: 0x6f7472, parapet: 0.9 }),
    'now-3': blank(0x9aa09a, { roof: 0x6f7472, parapet: 0.9 }),
    'now-4': blank(0xd4d1c6, { roof: 0xc9c8c0, parapet: 0.3 }),
    'now-21': blank(0xcfc6b2, { parapet: 0.04 }),
    'now-522': blank(0xb39a7c, { clad: 'brick' }),
    '567913': blank(0x8a908c, { roof: 0x6f7472, parapet: 0.9 }),
  }
}
const pick = <T,>(list: T[], n: number) => list[Math.abs(n) % list.length]
const metal = blank(0xb6bbb8, { parapet: 0.12, fins: 0.9, trim: 0xa4aaa7, roof: 0xc3c7c4 })
export const nowNamed = (id: string) => (isShed(id) ? metal : (rows ??= table())[id])
/** A look by the kind that OpenStreetMap gives a building. */
export function nowGuess(b: Building): Style | undefined {
  const row = nowRows[b.id]
  if (!row || isGone(b.id)) return
  const h = nowHeight(row),
    n = +b.id.replace(/\D/g, '') || 7,
    k = (n * 31 + (n >> 5)) % 9973,
    floor = row.f && h / row.f > 2.6 && h / row.f < 6 ? { floor: h / row.f } : {}
  switch (row.k) {
    case 1:
      return row.r || h < 8 ? { kind: 'house', look: house(pick([0xe4ddcb, 0xc7cfc6, 0xd7c49d, 0xb9c3cc, 0xa2715a], k), 0xf1ede2, pick([0x5e5853, 0x6d655c, 0x77675a], k >> 3)) } : undefined
    case 2:
      return h > 13
        ? { kind: 'tower', look: flats(pick([0xd6ccb8, 0xb58c6a, 0xc7c2b6, 0xe0dbd0], k), pick([0x4b4f52, 0xeee6d6], k >> 2), { balcony: 2, w: 0.56, ...floor }) }
        : { kind: 'walkup', look: walkup(pick(['brick', 'plain'] as const, k), pick([0xa56f52, 0xcdbd9f, 0xb7b2a2], k >> 2), 0xeee7d8, { balcony: 2, roof: row.r ? 0x665e57 : 0x8d877d }) }
    case 3:
      return { kind: 'office', look: office(pick([pale, 0xc3ad8c, 0xb48a7a], k), { clad: k % 2 ? 'stone' : 'concrete', w: 0.6, ...floor }) }
    case 4:
      return { kind: 'store', look: store(pick(['brick', 'plain', 'stone'] as const, k), pick([0xa0694c, 0xcfc2a8, 0xd3c5a7, 0x8c5741], k >> 2), pick([0xe3d9c5, 0x4a4540], k >> 4)) }
    case 5:
      return { kind: 'garage', look: garage('concrete', pick([0xc6bdab, 0xb9b1a2, 0xcfc3ae], k)) }
    case 6:
      return { kind: row.r ? 'church' : 'hall', look: hall({ clad: pick(['stone', 'brick'] as const, k), paint: pick([0xd3c6aa, 0xa9704f], k), arched: true, foot: undefined, pitch: 4.6, floor: Math.max(5, h * 0.6), w: 0.3, h: 0.68, sill: 0.16, glass: 0x3a3550, tile: false, roof: 0x6a5a4c }) }
    case 7:
      return { kind: 'hall', look: hall({ paint: pick([0xb39a7c, 0xab8f70, 0xc3a77e], k), ...(row.r ? {} : { roof: undefined }), ...floor }) }
    case 8:
      return blank(pick([0xb9ad9a, 0x9a958c, 0xc9bfae], k))
    case 9:
      return { kind: 'tower', look: flats(pick([0xd2c5ad, 0xc3a886, 0xdad5c9], k), 0x6b5a4c, { balcony: 0, w: 0.42, h: 0.5, sill: 0.27, pitch: 3.7, ...floor }) }
  }
}
