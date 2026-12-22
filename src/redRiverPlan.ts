import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

// Music rooms along Red River Street. Party lines follow the City register
// and OpenStreetMap; roof levels are 2017 lidar medians. Avenue frame, metres
// above the lake datum. See docs/red-river.md for what is inferred.
export const barbecueId = '720073',
  cornerId = '654506',
  pizzaId = '590198',
  garageId = '592919',
  shedId = '486057',
  creamId = '655419',
  yardId = '677821',
  patternId = '622792',
  seventhId = '512710',
  shelterId = '675353'
const rect = (u: number, v: number, U: number, V: number, top: number): BrazosPlate => [
  [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)],
  null,
  top,
]
type Room = { foot: number; plates: BrazosPlate[] }
export const venues: Record<string, Room> = {
  [barbecueId]: { foot: 9.6, plates: [rect(545, 536.6, 563.5, 556.8, 19.6)] },
  [cornerId]: {
    foot: 13,
    plates: [rect(509.7, 363, 522.7, 372.9, 24.3), rect(506.1, 372.9, 522.8, 377.4, 20), rect(506.1, 377.4, 522.8, 387.7, 18.9)],
  },
  [pizzaId]: {
    foot: 14,
    plates: [
      rect(500.4, 580.6, 521.6, 589.3, 24.4),
      rect(503.9, 589.3, 520.6, 596.9, 21.9),
      rect(503.9, 596.9, 520.6, 604.7, 21.6),
      rect(507, 604.7, 520.6, 620, 21.6),
      rect(500.6, 604.7, 507, 620, 23.1),
    ],
  },
  [garageId]: { foot: 9, plates: [rect(543.2, 610.4, 577.2, 620.9, 19.6)] },
  [shedId]: { foot: 12.8, plates: [rect(542, 626.7, 545.6, 666.2, 19.5), rect(545.6, 626.7, 566.1, 666.2, 20.6)] },
  [creamId]: { foot: 12.4, plates: [rect(567.8, 644, 577.2, 665.6, 18.5)] },
  [yardId]: { foot: 9.6, plates: [rect(578.5, 626.7, 595.8, 645, 18.1)] },
  [patternId]: { foot: 9.6, plates: [rect(595.8, 647.7, 608.2, 666, 17.8), rect(608.2, 650.5, 613.5, 666, 17.6), rect(613.5, 654.5, 618.3, 666, 17.6)] },
  [seventhId]: {
    foot: 10,
    plates: [
      rect(545.2, 689.6, 557.1, 697.5, 20.2),
      rect(557.1, 690.1, 573.8, 697.5, 20.2),
      rect(545.2, 697.5, 579.2, 707.8, 20.7),
      rect(542.4, 707.8, 571.4, 721.7, 23.2),
      rect(544.2, 721.7, 571.3, 729.3, 22.8),
      rect(580.8, 690, 604, 709.6, 19.2),
      rect(604, 695, 620.5, 713.5, 17.6),
      rect(620.6, 690.4, 628.8, 703.8, 16.2),
    ],
  },
  // The day shelter at Seventh and Neches. Its hall roof really slopes both
  // ways from a ridge at v 638; each fall is one or two level steps here.
  [shelterId]: {
    foot: 16.8,
    plates: [
      rect(435.5, 626, 453.5, 652.5, 27.6),
      rect(453.5, 626.2, 473, 638, 31.8),
      rect(453.5, 638, 473, 650, 33.3),
      rect(458, 650, 473, 658, 31.4),
      rect(458, 658, 473, 664.9, 28.6),
      rect(449, 652.5, 458, 664.9, 27.3),
      rect(473, 640, 477.3, 664.9, 27.5),
      rect(435.5, 658.5, 449, 666.9, 25),
      rect(435.5, 652.5, 449, 658.5, 23.3),
    ],
  },
}
export const isVenue = (id: string) => Object.hasOwn(venues, id)
export const venuePlates = (b: Building) => (isVenue(b.id) ? venues[b.id].plates : [])
