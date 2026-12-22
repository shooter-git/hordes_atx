import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// The medical district, Symphony Square and the cleared arena beside
// Waterloo Park. Roofs of buildings that stood in 2017 are lidar medians in
// the avenue frame; later towers use their published heights.
export const hospitalId = '652137',
  healthId = '466150',
  learningId = '718847',
  innovationId = '683588',
  wallerId = '726170',
  alexanId = '596831',
  symphonyId = '724656',
  hotelId = '714006',
  arenaId = '502069'
type Edge = [number, number]
const lot = (uv: Edge[], base: number | null, top: number): BrazosPlate => [
  uv.map(([u, v]): Point => avenue(u, v)),
  base,
  top,
]
const rect = (u: number, v: number, U: number, V: number, base: number | null, top: number) =>
  lot([[u, v], [u, V], [U, V], [U, v]], base, top)
type Block = { foot: number; h?: number; plates: BrazosPlate[] }
export const blocks: Record<string, Block> = {
  [hospitalId]: {
    foot: 16,
    plates: [
      // Entrance wing along Fifteenth Street, then its plant.
      rect(439.6, -292.1, 527, -264.7, null, 52.4),
      rect(448, -289, 514, -271, 52.4, 56.6),
      // Bed tower, stair tower, podium and the plant screen.
      rect(456.6, -394, 481, -300.8, null, 60.7),
      rect(466, -420, 481, -394, null, 44.2),
      rect(481, -420, 527, -350.9, null, 39.1),
      rect(481, -350.9, 519, -292.1, null, 39.1),
      rect(461, -388, 474, -308, 60.7, 65.2),
      // Bridge over Fifteenth Street.
      rect(458.1, -264.7, 462.6, -224, 29.2, 34.6),
      rect(465.9, -438.4, 473.2, -420, null, 34.3),
    ],
  },
  [healthId]: {
    foot: 14,
    plates: [
      rect(345.8, -442.6, 389.4, -384, null, 61.7),
      rect(341.4, -442.6, 345.8, -361, null, 53.2),
      rect(389.4, -442.6, 393.8, -384, null, 43.4),
      rect(345.8, -384, 375, -372, null, 61.7),
      rect(375, -384, 393.8, -355.5, null, 44.6),
      rect(345.8, -372, 358, -355.5, null, 61.6),
      rect(358, -372, 375, -355.5, null, 44.6),
      rect(336.4, -355.5, 392.6, -295, null, 40.5),
      rect(346, -480, 356.6, -442.6, null, 61.5),
      // Glazed prow, raised over the walk where it leaves the street line.
      lot([[337.2, -549], [337.2, -480.8], [357, -466.9], [365, -466.9], [369, -472.4], [383.2, -483.2], [404.3, -500], [420, -516], [404.3, -540.1], [400, -548.6]], 29.4, 61.5),
      lot([[340.6, -545], [340.6, -482.8], [360, -470.6], [398, -503.6], [398, -544]], null, 29.4),
    ],
  },
  [learningId]: {
    foot: 24,
    plates: [
      rect(548, -291, 618.8, -283.5, null, 54.3),
      rect(553, -283.5, 618.8, -276, null, 60),
      rect(551, -276, 617, -266.6, null, 54),
    ],
  },
  [innovationId]: {
    foot: 14,
    plates: [
      lot([[466.8, -121.1], [485.4, -84.1], [489.7, -70.4], [494.3, -60.2], [515.8, -62.4], [527.6, -59.9], [526.9, -127.9], [517.5, -135], [479.8, -134.6]], null, 45.4),
      lot([[472, -121.6], [488.4, -88], [492.6, -73], [496.6, -63.4], [515.8, -65], [525, -63], [524.4, -126.4], [516.4, -132], [481.8, -131.6]], 45.4, 100.4),
      rect(494, -118, 514, -84, 100.4, 104.6),
    ],
  },
  [wallerId]: {
    foot: 13,
    plates: [
      lot([[581.6, 170.4], [581.5, 179.9], [584.5, 186.9], [584.5, 199.2], [597.8, 230.4], [632.8, 230.4], [632.8, 226.8], [638.7, 226.8], [638.9, 220.2], [632.8, 220], [632.8, 176], [626.8, 175.9], [626.8, 170.3]], null, 38.4),
      lot([[588, 176], [588, 199], [600, 226.4], [630, 226.4], [630, 178.4], [625, 174.4]], 38.4, 125.4),
      rect(604, 186, 622, 212, 125.4, 130.6),
    ],
  },
  [alexanId]: {
    foot: 19,
    plates: [
      rect(655.2, 183.2, 719.4, 229, null, 41.4),
      rect(659, 187, 712, 210.6, 41.4, 126),
      rect(668, 210.6, 700, 224, 41.4, 112),
      rect(672, 191, 696, 207, 126, 131.4),
    ],
  },
  [symphonyId]: {
    foot: 13,
    plates: [
      lot([[549, 126.9], [549, 161.4], [561.5, 161.4], [561.5, 170.4], [588.8, 170.4], [591, 161.5], [632.8, 161.5], [632.8, 130.3], [587, 130.3], [587, 126.9]], null, 24.6),
      rect(549.8, 128, 631.8, 160.6, 24.6, 55.6),
      rect(575, 135, 612, 153, 55.6, 59.6),
    ],
  },
  [hotelId]: {
    foot: 11,
    plates: [
      rect(615.7, 253.9, 637, 271.7, null, 63.4),
      rect(628.2, 271.7, 655.6, 282.2, null, 63.4),
      rect(645, 282.2, 656, 290.6, null, 45),
      rect(655.6, 272, 697, 290.6, null, 63.4),
      rect(637, 258.4, 681.6, 272, null, 28.6),
      rect(645.2, 290.6, 652.8, 329, null, 29.3),
      rect(652.8, 290.6, 697, 336, null, 30.1),
      rect(697, 262.6, 734.3, 336, null, 27.4),
      rect(662, 276, 692, 287, 63.4, 67),
    ],
  },
  // The arena came down in 2024. Its record stays with nothing standing.
  [arenaId]: { foot: 26, h: 0, plates: [] },
}
export const isWaterlooBlock = (id: string) => Object.hasOwn(blocks, id)
export const waterlooBlockHeight = (id: string) => (Object.hasOwn(blocks, id) ? blocks[id].h : undefined)
export const waterlooBlockPlates = (b: Building) => (Object.hasOwn(blocks, b.id) ? blocks[b.id].plates : [])
