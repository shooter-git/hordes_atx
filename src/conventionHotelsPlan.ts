import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building, Point } from './world'

// The two hotels beside the convention center. Both stood when the 2017
// survey was flown, so every roof level below is a lidar median. Avenue
// frame, metres above the lake datum (docs/convention-hotels.md).
export const glassId = '718540',
  paleId = '588439'
type Edge = [number, number]
const lot = (uv: Edge[], base: number | null, top: number): BrazosPlate => [uv.map(([u, v]): Point => avenue(u, v)), base, top]
const rect = (u: number, v: number, U: number, V: number, base: number | null, top: number) => lot([[u, v], [u, V], [U, V], [U, v]], base, top)
export const conventionHotels: Record<string, { foot: number; plates: BrazosPlate[] }> = {
  [glassId]: {
    foot: 7,
    plates: [
      // Three overlapping slabs with dark slots between them.
      lot([[541.7, 1247.5], [541.7, 1262.5], [567.2, 1262.5], [567.2, 1237.4], [559.6, 1237.4], [559.6, 1247.5]], null, 137.5),
      rect(568.1, 1229.1, 615.4, 1268.5, null, 137.6),
      rect(616.3, 1237.4, 624.3, 1262.5, null, 137.5),
      rect(616.3, 1262.5, 624.3, 1270, null, 112),
      rect(616.3, 1270, 624.3, 1280, null, 78),
      lot([[541.4, 1262.5], [541.4, 1309], [544.1, 1309], [544.1, 1318.1], [585, 1318.1], [585, 1268.5], [568.1, 1268.5], [568.1, 1262.5]], null, 42.6),
      lot([[585, 1268.5], [585, 1318.2], [624.3, 1318.2], [624.3, 1280], [616.3, 1280], [616.3, 1268.5]], null, 49.7),
      rect(575, 1245, 603, 1256.4, 137.6, 146.8),
    ],
  },
  [paleId]: {
    foot: 10,
    plates: [
      rect(457, 907.2, 497, 926, null, 120.3),
      lot([[497, 907.4], [497, 991.1], [517, 991.3], [517, 911.3], [507.3, 911.3], [507.3, 907.5]], null, 120.3),
      rect(450, 908, 457, 924.4, null, 103),
      rect(461, 910, 474, 921, 120.3, 123.8),
      rect(500, 944, 514, 953, 120.3, 123.6),
      rect(500, 968, 514, 981, 120.3, 123.4),
      rect(457, 926, 497, 991, null, 44.2),
      rect(438.5, 907, 450, 924.4, null, 48.4),
      rect(436, 924.4, 457, 938, null, 44.6),
      rect(436, 938, 457, 968.7, null, 40.6),
      rect(432.3, 968.7, 449, 993.5, null, 40.6),
      rect(449, 968.7, 457, 991, null, 44.1),
      // Porte-cochere roof over the Neches Street drive.
      rect(427.6, 938, 436, 956, 18.7, 20),
    ],
  },
}
export const isConventionHotel = (id: string) => Object.hasOwn(conventionHotels, id)
export const conventionHotelPlates = (b: Building) => (isConventionHotel(b.id) ? conventionHotels[b.id].plates : [])
