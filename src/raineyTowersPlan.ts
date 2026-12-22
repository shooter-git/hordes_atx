import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// Rainey Street's towers in the street-aligned frame: u runs from Red River
// towards East Avenue, v from Cesar Chavez towards the lake. Heights are
// absolute metres above the lake datum. Roofs that stood in the 2017 lidar are
// measured; the later towers use published or mapped heights (docs/rainey-towers.md).
export const quincyId = '654779',
  modernId = 'osm-1124723253',
  // The garden shed beside the tower that replaced its neighbours. It keeps
  // its record, and the tower's masses follow the shed in its plate list.
  paseoId = '702890',
  vesperId = '596939',
  homewoodId = '554750',
  fairfieldId = '468166',
  cambriaId = '573890',
  seventyId = '465553',
  riverId = '531641',
  skyhouseId = '490581',
  deckId = '485242',
  windsorId = '735118',
  milagoId = '733708',
  natiivoId = '652429',
  eastId = '716378',
  shoreId = '611277',
  camdenId = '548152',
  shopsId = '504311'

type Edge = [number, number]
const lot = (uv: Edge[], base: number | null, top: number): BrazosPlate => [
  uv.map(([u, v]): Point => avenue(u, v)),
  base,
  top,
]
const rect = (u: number, v: number, U: number, V: number, base: number | null, top: number) =>
  lot(
    [
      [u, v],
      [u, V],
      [U, V],
      [U, v],
    ],
    base,
    top
  )

type Tower = { foot: number; h: number; plates: BrazosPlate[] }
export const towers: Record<string, Tower> = {
  [quincyId]: {
    foot: 10,
    h: 113,
    plates: [
      rect(552.5, 1409.7, 588.9, 1484.5, null, 48.2),
      rect(565.6, 1410.3, 588.4, 1484.1, 48.2, 121.2),
      rect(570, 1428, 584, 1468, 121.2, 126),
    ],
  },
  [modernId]: {
    foot: 10,
    h: 200.558,
    plates: [
      rect(597, 1447.2, 635.5, 1485.5, null, 53.6),
      rect(600.4, 1450.4, 633.6, 1483.6, 53.6, 206.6),
      rect(606, 1456, 628, 1478, 206.6, 213),
    ],
  },
  [paseoId]: {
    foot: 6,
    h: 172.8,
    plates: [
      rect(604.5, 1619.7, 614.2, 1629.1, null, 12.6),
      // Two storeys of shops set back under the garage.
      rect(600.6, 1563, 634.2, 1616.6, null, 18.6),
      rect(598.1, 1560.5, 636.5, 1619, 18.6, 50.4),
      rect(603, 1565.4, 631.6, 1605, 50.4, 58.8),
      rect(599.4, 1561.8, 635.4, 1605.4, 58.8, 141.4),
      rect(604.2, 1561.8, 635.4, 1600.4, 141.4, 175.4),
      rect(611, 1569, 629, 1592, 175.4, 182.3),
    ],
  },
  [vesperId]: {
    foot: 9.5,
    h: 138.68,
    plates: [
      rect(698.8, 1505.3, 736.4, 1545.5, null, 41.4),
      rect(702.2, 1508.6, 733.6, 1542.4, 41.4, 144.6),
      rect(708, 1514, 722, 1537, 144.6, 150.9),
    ],
  },
  [homewoodId]: {
    foot: 8,
    h: 56.71,
    plates: [
      rect(699.5, 1547.2, 735.9, 1603.2, null, 26.6),
      rect(711, 1547.8, 732.2, 1602, 26.6, 65.2),
      rect(716, 1564, 728, 1583, 65.2, 68.6),
    ],
  },
  [fairfieldId]: {
    foot: 7,
    h: 58.5,
    plates: [
      rect(699.8, 1605.3, 737.8, 1628.6, 14.4, 27.4),
      rect(702.4, 1608, 734, 1626.4, null, 14.4),
      rect(701.4, 1606, 737, 1625.6, 27.4, 65.4),
      rect(712, 1610, 724, 1621, 65.4, 68.5),
    ],
  },
  [cambriaId]: {
    foot: 6,
    h: 53.3,
    plates: [
      rect(699.9, 1639.9, 736.2, 1688.2, 13.4, 24.2),
      rect(703.4, 1650, 730, 1685, null, 13.4),
      rect(705.6, 1641, 735.4, 1658.4, 24.2, 60),
      rect(716.4, 1658.4, 735.4, 1687.6, 24.2, 60),
      rect(716, 1644, 727, 1655, 60, 63.2),
    ],
  },
  [seventyId]: {
    foot: 2.5,
    h: 128,
    plates: [
      rect(599.2, 1652.7, 635.2, 1715.9, null, 28.6),
      rect(607, 1662, 627.6, 1706, 28.6, 36.4),
      rect(600.4, 1655.4, 634.4, 1713.6, 36.4, 134.1),
      rect(620, 1657, 633.6, 1676, 134.1, 139.4),
    ],
  },
  [riverId]: {
    foot: 5,
    h: 152.4,
    plates: [
      rect(661.4, 1724, 726.6, 1746.6, null, 20.4),
      rect(657.8, 1721.4, 731.2, 1748.4, 20.4, 50.2),
      rect(660.4, 1723.4, 715.4, 1746.8, 50.2, 150.4),
      rect(715.4, 1725.6, 727.6, 1745, 50.2, 143.4),
      rect(672, 1728, 704, 1742, 150.4, 157),
    ],
  },
  [skyhouseId]: {
    foot: 3.5,
    h: 81.54,
    plates: [
      rect(652.8, 1792.3, 677.6, 1838.6, null, 77.7),
      rect(652.8, 1838.6, 677.4, 1847, null, 73.8),
      rect(657.4, 1801, 673, 1832, 77.7, 82.8),
      rect(660.5, 1809, 670, 1824, 82.8, 85.7),
    ],
  },
  [deckId]: {
    foot: 3.5,
    h: 30.38,
    plates: [rect(652.5, 1858.7, 689.1, 1919.5, null, 28.6), rect(684.6, 1905, 689.1, 1912, 28.6, 33)],
  },
  [windsorId]: {
    foot: 3,
    h: 104.13,
    plates: [
      rect(652.6, 1920.2, 689.4, 1951.6, null, 30.9),
      rect(653.7, 1951.6, 688.7, 1977.5, null, 105.4),
      rect(662, 1956, 680, 1972, 105.4, 108.5),
      rect(660.2, 1977.5, 663.8, 1983.4, null, 16),
      rect(679.5, 1977.5, 687.6, 1983.1, null, 16),
    ],
  },
  [milagoId]: {
    foot: 3,
    h: 46.45,
    plates: [
      rect(593.2, 1842.6, 604.4, 1866, null, 47.1),
      lot(
        [
          [604.4, 1842.8],
          [604.4, 1933.6],
          [611, 1937.6],
          [618.3, 1941],
          [623.4, 1942.2],
          [631, 1942.2],
          [631, 1842.8],
        ],
        null,
        47.1
      ),
      lot(
        [
          [592.8, 1866],
          [592.8, 1881.2],
          [599.6, 1881.2],
          [599.2, 1926],
          [604.4, 1933.6],
          [604.4, 1866],
        ],
        null,
        14.2
      ),
      rect(631, 1845.8, 633.8, 1933.2, null, 29.4),
      rect(609, 1856, 626, 1872, 47.1, 51),
      rect(609, 1892, 626, 1910, 47.1, 51),
    ],
  },
  [natiivoId]: {
    foot: 5,
    h: 109.1,
    plates: [
      rect(698.2, 1886, 731.4, 1921.6, null, 14.4),
      rect(695.8, 1883.5, 734, 1924, 14.4, 39.4),
      rect(698.8, 1886.6, 732.6, 1921.4, 39.4, 113.2),
      rect(708, 1893, 724, 1915, 113.2, 117.4),
    ],
  },
  [eastId]: {
    foot: 4.5,
    h: 174.65,
    plates: [
      rect(696.3, 1925.5, 731.6, 1992.2, null, 43.6),
      rect(699.4, 1929, 729.4, 1973.4, 43.6, 175.8),
      rect(702.4, 1973.4, 726.4, 1979.6, 43.6, 168),
      rect(706, 1937, 722, 1964, 175.8, 182.1),
    ],
  },
  [shoreId]: {
    foot: 4,
    h: 78.65,
    plates: [
      // Hotel along Davis Street, its east wing and pool court.
      rect(550.6, 1513, 592.6, 1532.4, null, 66.4),
      rect(541.9, 1518.9, 550.6, 1532.4, null, 62),
      rect(571.6, 1532.4, 592.4, 1555.6, null, 65.8),
      rect(541.9, 1532.4, 571.6, 1556, null, 25.7),
      rect(556, 1517.4, 568, 1528, 66.4, 69.8),
      // Shared deck and the condominium tower.
      rect(549, 1556, 590, 1571.4, null, 25),
      rect(548.8, 1571.4, 566, 1611.6, null, 25.6),
      lot(
        [
          [566, 1571.4],
          [566, 1614.6],
          [568.4, 1618.4],
          [572.4, 1622.2],
          [577, 1624.6],
          [584.4, 1625.8],
          [587, 1621],
          [589.6, 1612.4],
          [592.2, 1594.6],
          [592.2, 1571.4],
        ],
        null,
        79.6
      ),
      rect(557.4, 1595.8, 566, 1614.4, 25.6, 72.6),
      rect(568.4, 1597, 578, 1611, 79.6, 85.8),
    ],
  },
  [camdenId]: {
    foot: 10,
    h: 27,
    plates: [
      rect(653.4, 1408.9, 737.6, 1428.4, null, 38.1),
      rect(653.6, 1428.4, 674.4, 1498.4, null, 38.1),
      rect(704.6, 1428.4, 721.4, 1498.8, null, 38.1),
      rect(674.4, 1482.2, 704.6, 1498.6, null, 38.1),
      rect(674.4, 1428.4, 704.6, 1482.2, null, 34),
      rect(721.4, 1428.4, 736.4, 1437.4, null, 38.1),
    ],
  },
  [shopsId]: {
    foot: 9.5,
    h: 25.8,
    plates: [
      rect(655.3, 1501.6, 681.2, 1530, null, 38),
      rect(681.2, 1517.2, 691.7, 1530, null, 34.2),
    ],
  },
}
export const isRaineyTower = (id: string) => Object.hasOwn(towers, id)
export const raineyTowerHeight = (id: string) => (Object.hasOwn(towers, id) ? towers[id].h : undefined)
export const raineyTowerPlates = (b: Building) => (Object.hasOwn(towers, b.id) ? towers[b.id].plates : [])
// Public trees surveyed before the two newest sites were cleared.
export const raineyCleared = ([x, z]: Point) => {
  const dx = x + 33,
    dz = z - 1
  if (dx < 0 || dz < 1200) return false
  return [paseoId, riverId, vesperId].some((id) =>
    towers[id].plates.some(([ring, base]) => {
      if (base === null && id === paseoId && ring === towers[id].plates[0][0]) return false
      let inside = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[i],
          [c, d] = ring[j]
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
      }
      return inside
    })
  )
}
