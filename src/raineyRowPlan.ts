import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// The old houses of Rainey Street, now bars. Footprints come from the City's
// 2023 register, squared to the street; roofs, porches and yards are inferred
// from published photographs (docs/rainey-street.md). All in the frame of
// avenuePlan, with heights in metres above the lake datum.
type Rect = [number, number, number, number]
export type House = {
  // Which way the front faces: 1 looks west across the street, -1 east.
  side: 1 | -1
  body: Rect
  floor: number
  eave: number
  rise: number
  // First and last v of the porch, its depth and whether it has its own gable.
  porch?: [number, number, number, boolean]
  wall: number
  trim: number
  roof: number
  door: number
  sign?: string
  number?: string
  // Corrugated metal instead of shingles.
  metal?: boolean
  // Lap siding, board and batten, or shingles in the gable.
  shingled?: boolean
}
const sage = 0x8d9a8c,
  white = 0xece8dc,
  char = 0x4a4744
export const bangersId = '676016',
  terraceId = '698949'
export const houses: Record<string, House> = {
  '717630': { side: -1, body: [619, 1407.4, 629.4, 1423], floor: 12.9, eave: 3.1, rise: 2.5, porch: [1409, 1420.6, 2.2, false], wall: 0xb9c4c2, trim: white, roof: 0x5b5a57, door: 0x39535c, number: '96' },
  '490606': { side: -1, body: [605.6, 1429.5, 630.4, 1442.1], floor: 12.95, eave: 3.6, rise: 3.3, porch: [1430.4, 1441.2, 2.5, true], wall: 0xcfc4a8, trim: white, roof: 0x4d4b49, door: 0x7c2f2b, sign: 'COLD BEER', number: '94' },
  '512683': { side: -1, body: [601, 1503.6, 631.2, 1515.6], floor: 12.9, eave: 3.5, rise: 3.4, porch: [1504.6, 1511.6, 3, true], wall: 0x6f7f7e, trim: 0xd8d2c0, roof: 0x55504b, door: 0xc08a3e, sign: 'COCKTAILS', number: '609' },
  '696673': { side: -1, body: [618.4, 1517, 630.2, 1526.8], floor: 13, eave: 3.3, rise: 2.7, porch: [1518, 1525.8, 2.3, false], wall: 0xe4dccb, trim: 0x566a5a, roof: 0x7a4636, door: 0x566a5a, number: '88' },
  '683606': { side: -1, body: [610.9, 1529.4, 626.2, 1541.3], floor: 12.95, eave: 3.2, rise: 3, porch: [1530, 1536.4, 2.2, true], wall: 0x7e5d4e, trim: 0xe0d3b8, roof: char, door: 0x2f3f46, sign: 'PINTS', number: '88' },
  '621769': { side: -1, body: [609.6, 1544.2, 628.4, 1557.5], floor: 12.5, eave: 3.3, rise: 3, porch: [1545.4, 1556.4, 2.5, false], wall: 0x5d675f, trim: 0xc9b48a, roof: 0x3c3a39, door: 0xb8783c, sign: 'GARDEN BAR', number: '86' },
  '463549': { side: -1, body: [617.7, 1621.6, 629.2, 1633.1], floor: 9.3, eave: 3.2, rise: 2.9, porch: [1624, 1630.6, 2.4, true], wall: 0xd5cfbd, trim: white, roof: 0x5e5a56, door: 0x376069, number: '78' },
  '503486': { side: -1, body: [614.2, 1637.4, 627.7, 1650.6], floor: 9.15, eave: 3.2, rise: 2.9, porch: [1640.8, 1646, 2.2, true], wall: 0x9aa8ab, trim: white, roof: 0x524f4d, door: 0x8b3a2e, sign: 'KARAOKE', number: '76' },
  '485700': { side: 1, body: [666.4, 1535.2, 692, 1544.4], floor: 12.85, eave: 3.5, rise: 3, porch: [1536.2, 1543.4, 2.5, true], wall: 0xbf9361, trim: 0x2f6a6c, roof: 0x6a4a3c, door: 0x2f6a6c, sign: 'TACOS', number: '87' },
  '570997': { side: 1, body: [664.4, 1549, 687.8, 1560.6], floor: 12.8, eave: 3.2, rise: 3.1, porch: [1550, 1556, 2.4, true], wall: 0x84443c, trim: white, roof: 0x474543, door: 0x25282b, sign: 'SPORTS BAR', number: '85' },
  '654535': { side: 1, body: [662.5, 1565.5, 685.5, 1578.7], floor: 12.3, eave: 3.1, rise: 3.2, porch: [1566, 1572.4, 2.4, true], wall: sage, trim: white, roof: 0x8f8d88, door: 0x65302a, sign: 'BUNGALOW', number: '83' },
  '486829': { side: 1, body: [659.4, 1598.3, 668.8, 1611], floor: 10.25, eave: 3, rise: 2.4, porch: [1600.4, 1607.4, 2.2, false], wall: 0xb7a68a, trim: 0x4c4b48, roof: 0x8b8d8c, door: 0x4a5a50, metal: true, number: '81' },
  '503354': { side: 1, body: [684, 1602.3, 693, 1613.2], floor: 10.15, eave: 4, rise: 1.6, wall: 0x5a5049, trim: 0x2e2c2a, roof: 0x9b9c99, door: 0x2e2c2a, metal: true },
  '676016': { side: 1, body: [661, 1614, 690.8, 1634.5], floor: 9.5, eave: 3.5, rise: 5.2, wall: 0x93453a, trim: 0x5a5048, roof: 0x57534f, door: 0x2f3b42, sign: 'BEER GARDEN', number: '79', shingled: true },
  '634480': { side: 1, body: [661.2, 1639.9, 680.8, 1652], floor: 9.3, eave: 3.2, rise: 2.9, porch: [1641, 1651, 2.4, false], wall: 0x58666b, trim: 0xcdb98f, roof: 0x45433f, door: 0xcdb98f, sign: 'PATIO BAR', number: '77' },
  '612499': { side: 1, body: [661, 1653.7, 677, 1665.8], floor: 9.1, eave: 3.2, rise: 2.8, porch: [1655, 1661.4, 2.4, true], wall: 0xa79a82, trim: 0x3c3a36, roof: 0x4a4744, door: 0x7a3d2a, sign: 'ICE BAR', number: '75' },
  '510459': { side: 1, body: [665.6, 1689.9, 690, 1695.3], floor: 8.7, eave: 2.9, rise: 1.5, porch: [1690.2, 1695, 2.2, false], wall: 0x8b8f8a, trim: white, roof: 0x9b9c99, door: 0x7c5a34, metal: true },
  '735605': { side: 1, body: [665, 1696.2, 677.3, 1700.6], floor: 8.7, eave: 2.8, rise: 1.3, wall: 0x6f7f74, trim: white, roof: 0x9b9c99, door: 0x7c5a34, sign: 'OPEN LATE', metal: true, number: '73' },
  '700306': { side: 1, body: [664.8, 1768.3, 672.6, 1778], floor: 7, eave: 3, rise: 2.1, porch: [1770, 1776, 2, false], wall: 0xc7bda5, trim: white, roof: 0x6b6863, door: 0x4f6470 },
  '733782': { side: 1, body: [604.6, 1785.8, 614, 1794.8], floor: 10.1, eave: 2.9, rise: 2.1, porch: [1787, 1793, 2.2, false], wall: 0xd8d0bc, trim: white, roof: 0x6b6863, door: 0x5c4637 },
}
// Flat-roofed stores, bars and stages in the back yards.
export const sheds: Record<string, [Rect, number, number, number]> = {
  '625640': [[599.9, 1527.8, 609.4, 1541.6], 12, 16.9, 0x6d6257],
  '596889': [[603.2, 1518.8, 612.8, 1527], 12.4, 17, 0x4c5a5c],
  '531778': [[598.9, 1543.5, 603, 1550.1], 11.4, 15.6, 0x7a7f7a],
  '463535': [[614.7, 1515.8, 617.6, 1518.5], 12.4, 15.4, 0x8a6a48],
  '716989': [[598.6, 1552.7, 604.2, 1558.1], 10.8, 15.1, 0x8d8371],
  '485164': [[600.3, 1634.3, 605, 1648.7], 7.6, 11.6, 0x7e8583],
  '502500': [[686.5, 1638.5, 691.4, 1643.7], 8.6, 12.4, 0x6f5a45],
  '465039': [[690.3, 1635.5, 692.5, 1637.8], 8.6, 11.4, 0x7a7f7a],
  '505140': [[685.5, 1653, 691.3, 1663.4], 8.4, 12.9, 0x544b45],
  '726108': [[686.6, 1681.3, 690.6, 1686.2], 8.2, 11.6, 0x6f5a45],
  '720551': [[724.4, 1496, 730.6, 1502.8], 12, 15.6, 0x9a988f],
  '504905': [[600, 1806.2, 601.5, 1809.8], 9.6, 12.6, 0x7a7f7a],
  '506043': [[613.7, 1782.8, 616.6, 1785.6], 8.6, 11.7, 0x7a7f7a],
}
// Kitchens on wheels in the lot between the two groups of bars.
export const trailers: Record<string, [number, number, number, number, 1 | -1, number, string]> = {
  '533744': [667.5, 1676.7, 5.7, 8.5, 1, 0x3f7f86, 'TACOS'],
  '617603': [676.7, 1677.3, 5.8, 8.55, 1, 0xb8432f, 'PIZZA'],
  '486594': [657.5, 1686.7, 6, 8.4, -1, 0xd9a634, 'KEBAB'],
  '468019': [665.2, 1686.5, 4, 8.45, -1, 0xd8d5cb, 'COFFEE'],
  '490411': [671, 1686.4, 4.9, 8.5, -1, 0x5a7d4b, 'NOODLES'],
  '704796': [680.4, 1686.5, 6.4, 8.5, -1, 0x71485f, 'WINGS'],
}
// Open yards: extent, level and surface. Gravel (0) and brick (2) follow the
// ground and ignore the level; decks (1) are flat.
export const yards: Record<string, [Rect, number, 0 | 1 | 2][]> = {
  '654535': [
    [[653.2, 1572.6, 662.4, 1579], 0, 0],
    [[653.2, 1565.4, 660, 1568], 0, 0],
  ],
  '570997': [
    [[656.4, 1556.6, 664.2, 1560.8], 12.6, 1],
    [[653.2, 1548.6, 662, 1552], 0, 0],
  ],
  '485700': [
    [[655.6, 1532.6, 666.2, 1535.1], 12.55, 1],
    [[653.2, 1541.6, 663.8, 1548.4], 0, 0],
  ],
  '698949': [[[654.4, 1581, 658.7, 1594.4], 11.05, 1]],
  '486829': [[[653, 1596.6, 659.2, 1612.6], 0, 0]],
  '676016': [
    [[652.8, 1613.6, 676.4, 1623.8], 0, 2],
    [[652.8, 1624.4, 660.8, 1636.8], 0, 0],
  ],
  '634480': [[[652.8, 1638, 658.6, 1652.8], 0, 0]],
  '612499': [[[652.4, 1653, 661, 1668.4], 0, 0]],
  '533744': [[[652.8, 1669.2, 692, 1689.4], 0, 0]],
  '735605': [[[652.8, 1690, 664.8, 1702], 0, 0]],
  '683606': [
    [[626.6, 1536.9, 632.4, 1541.4], 12.75, 1],
    [[628.6, 1528, 636, 1536.6], 0, 0],
  ],
  '621769': [[[631, 1542.6, 635.6, 1558.4], 0, 0]],
  '512683': [[[631.4, 1512, 635.8, 1527], 0, 0]],
  '463549': [[[629.4, 1619.8, 636.4, 1651.4], 0, 0]],
  '490606': [[[631, 1442.2, 637.4, 1446.4], 12.75, 1]],
}
// Low street fences as [u, v, U, V, level, white pickets].
export const fences: Record<string, [number, number, number, number, number, boolean][]> = {
  '654535': [[652.9, 1573, 652.9, 1578.4, 11.6, false]],
  '570997': [[656.4, 1556.8, 656.4, 1560.6, 12.6, false]],
  '676016': [[652.8, 1624.4, 652.8, 1633.8, 9.1, true]],
  '612499': [[652.6, 1662.2, 652.6, 1667.4, 8.7, false]],
  '533744': [
    [653, 1669.6, 653, 1674.4, 8.5, true],
    [653, 1683.4, 653, 1689, 8.4, true],
  ],
  '683606': [[632.4, 1537, 632.4, 1541.2, 12.75, false]],
  '463549': [[636.2, 1634, 636.2, 1638.6, 8.85, false]],
}
// Picnic tables as [u, v, deck level or 0 for the ground, umbrella colour or 0].
type Table = [number, number, number, number]
export const tables: Record<string, Table[]> = {
  '654535': [
    [655, 1574.9, 0, 0xc9b48a],
    [657.8, 1576.9, 0, 0],
  ],
  '570997': [
    [658, 1558.7, 12.6, 0x84443c],
    [661.6, 1558.7, 12.6, 0],
  ],
  '676016': [
    [655.4, 1616.4, 0, 0],
    [655.4, 1620.4, 0, 0],
    [664.4, 1616.2, 0, 0],
    [664.4, 1619.8, 0, 0],
    [668.6, 1616.2, 0, 0],
    [668.6, 1619.8, 0, 0],
    [672.8, 1616.2, 0, 0],
    [672.8, 1619.8, 0, 0],
  ],
  '612499': [
    [654.8, 1664.8, 0, 0x37606a],
    [658.2, 1664.8, 0, 0],
  ],
  '533744': [
    [658.6, 1672.6, 0, 0xb8432f],
    [663.8, 1681.4, 0, 0],
    [669.6, 1681.6, 0, 0xd9a634],
    [675.2, 1681.2, 0, 0],
    [680.8, 1681.6, 0, 0x3f7f86],
    [659, 1680.6, 0, 0],
    [683.6, 1674.4, 0, 0],
  ],
  '683606': [[630.2, 1539.2, 12.75, 0x6f7f74]],
  '512683': [[633.4, 1517.4, 0, 0xc08a3e]],
  '463549': [[633.2, 1636.2, 0, 0xc9b48a]],
  '490606': [[634.2, 1444.3, 12.75, 0x7c2f2b]],
}
// Timber service poles on the east verge, north to south.
export const poles: [number, number, number][] = [
  [652.9, 1511.5, 12.3],
  [652.5, 1546, 12.2],
  [652.4, 1579.4, 11.2],
  [652.1, 1611.4, 9.4],
  [651.9, 1636.4, 8.8],
  [651.9, 1668.4, 8.5],
  [652.4, 1702, 8.3],
]
const rect = ([u, v, U, V]: Rect, base: number | null, top: number): BrazosPlate => [
  [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)],
  base,
  top,
]
const plans = new Map<string, BrazosPlate[]>()
for (const [id, h] of Object.entries(houses))
  if (id === bangersId)
    // The north bay is an open dining hall under the main roof.
    plans.set(id, [
      rect([661, 1623.8, 690.8, 1634.5], null, h.floor + h.eave),
      rect([676.4, 1614, 690.8, 1623.8], null, h.floor + h.eave),
    ])
  else plans.set(id, [rect(h.body, null, h.floor + h.eave)])
plans.set(terraceId, [
  rect([658.8, 1580, 687.6, 1595.4], null, 18.6),
  rect([672, 1583, 686, 1594.6], 18.6, 21.9),
])
for (const [id, [r, , top]] of Object.entries(sheds)) plans.set(id, [rect(r, null, top)])
for (const [id, [u, v, w, y]] of Object.entries(trailers))
  plans.set(id, [rect([u - w / 2, v - 1.15, u + w / 2, v + 1.15], null, y + 2.9)])
for (const [id, rows] of Object.entries(fences))
  for (const [u, v, U, V, y] of rows) plans.get(id)!.push(rect([u - 0.06, v, U + 0.06, V], null, y + 1.12))

export const isRaineyRow = (id: string) => plans.has(id)
export const raineyRowPlates = (b: Building) => plans.get(b.id) ?? []
export const serviceId = '485700'
export function raineyRowPosts(id: string) {
  const posts = (tables[id] ?? []).map(([u, v]) => ({ at: avenue(u, v), r: 0.75 }))
  const h = houses[id]
  if (h?.porch) {
    const [a, b, d] = h.porch,
      u = h.side === 1 ? h.body[0] - d + 0.3 : h.body[2] + d - 0.3
    for (const v of [a + 0.35, b - 0.35]) posts.push({ at: avenue(u, v), r: 0.26 })
  }
  if (id === serviceId) for (const [u, v] of poles) posts.push({ at: avenue(u, v), r: 0.17 })
  return posts.map(({ at: [x, z], r }) => ({ x, z, r }))
}
// Canopy points surveyed over roofs that are now drawn as solid houses.
export function rowCleared(p: Point) {
  if (p[0] < -20 || p[1] < 1380 || p[1] > 1960) return false
  for (const [id, list] of plans)
    for (const [ring, , top] of list) {
      if (top - (houses[id]?.floor ?? top - 3) < 1.3) continue
      let inside = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[i],
          [c, d] = ring[j]
        if (b > p[1] !== d > p[1] && p[0] < ((c - a) * (p[1] - b)) / (d - b) + a) inside = !inside
      }
      if (inside) return true
    }
  return false
}
