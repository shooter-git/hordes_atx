import { avenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'

export const guadStack = '548904'
const polygon = (...points: Point[]) => points.map(([u, v]) => avenue(u, v))
// Feet above the design datum, translated to the existing landmark top.
// Do not fit these floors to the demolished building on the 2017 flight.
const above = (ft: number) => 285.28525 + (ft - 875) * 0.3048
export const officeFloor = above(147),
  garden = above(165),
  lastOffice = above(411),
  services = above(427),
  poolDeck = above(445),
  shoulder = above(671),
  loft = above(810),
  lounge = above(824),
  skyOpening = above(839),
  beam = above(860),
  cap = above(875)
// The diagonal faces the northwest view corridor. Keep the northeast
// corner free around the Brown House. All loops face outwards.
const offices = polygon([-443.2, 704.8], [-482, 750.4], [-482, 766.8], [-401, 766.8], [-401, 704.8])
const flats = polygon([-442.5, 705.5], [-467, 735.1], [-467, 754], [-402, 754], [-402, 705.5])
const high = polygon(
  [-442.5, 705.5],
  [-467, 735.1],
  [-467, 754],
  [-416, 754],
  [-416, 746],
  [-402, 746],
  [-402, 705.5]
)
const penthouse = polygon(
  [-442.5, 705.5],
  [-467, 735.1],
  [-467, 754],
  [-420, 754],
  [-420, 740],
  [-402, 740],
  [-402, 705.5]
)
export const skylineDeck: Plates = [
  [offices, officeFloor, poolDeck],
  [flats, poolDeck, shoulder],
  [high, shoulder, loft],
  [penthouse, loft, lounge],
  [penthouse, lounge, cap],
]
export function stackPlates(b: Building): Plates {
  return [[b.p, null, officeFloor], ...skylineDeck]
}
