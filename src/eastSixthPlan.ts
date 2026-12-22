import { avenue } from './avenuePlan'
import type { BrazosPlate } from './brazosPairPlan'
import type { Building } from './world'

// Party-wall rows on East Sixth between Trinity and Sabine. Lot lines follow
// the City register and OpenStreetMap, roof levels are 2017 lidar medians.
// Avenue frame, metres above the lake datum. See docs/east-sixth-rows.md for
// what each front is based on and what is inferred.
export const north4 = '528844',
  south4 = '588021',
  south5 = '655340',
  cornerId = '464572',
  liner1 = '570473',
  liner2 = '715096',
  officeId = '512818'
const rect = (u: number, U: number, v: number, V: number, top: number, base: number | null = null): BrazosPlate => [
  [avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)],
  base,
  top,
]
const ring = (top: number, ...p: [number, number][]): BrazosPlate => [p.map(([u, v]) => avenue(u, v)), null, top]
type Row = { foot: number; plates: BrazosPlate[] }
export const rows: Record<string, Row> = {
  [north4]: {
    foot: 14,
    plates: [
      rect(327.4, 334.1, 753.7, 773.5, 25.2), // 0: 400
      rect(334.1, 341.2, 753.7, 773.5, 25.3), // 1: 402
      rect(341.2, 348.3, 758.7, 773.6, 25.4), // 2: 404
      rect(348.3, 356, 758.2, 773.6, 24.6), // 3: 406
      rect(356, 362.5, 734.6, 773.6, 25.1), // 4: 408
      rect(362.5, 369.3, 734.6, 773.7, 25.1), // 5: 410
      rect(369.3, 374.3, 734.6, 773.7, 24.4), // 6: 412
      rect(374.3, 379.8, 751, 773.7, 21.4), // 7: 414
      rect(379.8, 386.5, 751.6, 773.8, 23), // 8: 416
      rect(386.5, 398, 768.4, 773.8, 22.6), // 9: 418
      rect(398, 412.4, 758.4, 773.9, 25.3), // 10: 422
      // Rear wings.
      rect(327.4, 334.1, 734.4, 753.7, 22.3),
      rect(334.1, 348.3, 734.5, 753.7, 24.2),
      rect(341.2, 348.3, 753.7, 758.7, 24.2),
      rect(348.3, 356, 742.5, 758.2, 24),
      rect(351.3, 356, 734.5, 742.5, 24.6),
      rect(387.1, 398, 734.7, 768.4, 25.1), // 16: hall behind 418
      rect(398, 412.4, 734.7, 753.5, 22.2),
      rect(398, 412.4, 753.5, 758.4, 26.3),
      rect(379.8, 386.5, 747.7, 751.6, 21.3),
      rect(369.6, 374.1, 756.5, 763, 27.5, 24.4),
      rect(323.5, 327.4, 737.6, 753.8, 21.5, 21.2), // 21: Trinity awning
    ],
  },
  [south4]: {
    foot: 14,
    plates: [
      rect(327.3, 335.1, 797.9, 836.8, 27.4), // 0: 401
      rect(335.1, 345.1, 797.9, 836.9, 27.6), // 1: 403
      rect(345.1, 355, 797.9, 836.6, 27.5), // 2: 407
      rect(355, 374.8, 798, 835.6, 26.1), // 3: 409
      rect(374.8, 384.2, 798.1, 836.5, 22.2), // 4: 415
      rect(384.2, 392.9, 798.1, 836.7, 26.4), // 5: 419
      rect(392.9, 401.6, 798.1, 836.8, 26.1), // 6: 421
      rect(401.6, 411.4, 798.2, 808, 21.5), // 7: 423
      rect(401.6, 411.4, 808, 817, 23.3),
      rect(401.6, 411.4, 817, 836.8, 19),
      rect(323, 327.3, 797.7, 826.4, 21.15, 20.9), // 10: gallery floor
      rect(323, 327.3, 797.7, 826.4, 26.1, 25.85), // 11: gallery roof
    ],
  },
  [south5]: {
    foot: 13,
    plates: [
      rect(435.8, 444.6, 798.1, 837.2, 25.4), // 0: 501
      rect(444.6, 450.9, 798.1, 837.2, 24.9), // 1: 503
      rect(450.9, 461.8, 798.1, 837.2, 21.2), // 2: 505
      rect(461.8, 467, 798.1, 816.8, 20.5), // 3: 509
      rect(467, 471.5, 798.1, 816.8, 20.7), // 4: 511
      rect(471.5, 477.7, 798.1, 831, 20.8), // 5: 513
      rect(477.7, 485.4, 798.2, 819.7, 21.1), // 6: 515
      rect(485.4, 492.2, 798.2, 823.7, 21.7), // 7: 517
      rect(492.2, 498.9, 798.2, 817.5, 21.6), // 8: 519
      rect(498.9, 505.9, 798.3, 804.5, 22), // 9: 521
      rect(505.9, 519.8, 798.3, 806, 24.2), // 10: 525
      rect(498.9, 505.9, 804.5, 836.5, 20.6),
      rect(505.9, 519.8, 806, 829, 20.6), // 12: 525 rear
      rect(505.9, 515, 829, 836.6, 19.4),
      rect(492.2, 498.9, 817.5, 829, 19.8),
      rect(519.8, 524.2, 823, 836.7, 18.3),
      rect(433.3, 445.2, 795.4, 798.1, 20.9, 20.6), // 16: canopy
      rect(431.5, 435.8, 805.5, 833.6, 20.5, 20.2), // 17: Neches awning
    ],
  },
  [cornerId]: {
    foot: 12,
    plates: [
      rect(544.4, 565.1, 752, 774.6, 23.4), // 0: 600
      rect(565.1, 583.1, 767.5, 774.2, 18.3), // 1: 606
      rect(565.1, 571.6, 752, 767.5, 18.3),
      rect(544.4, 565.9, 735.4, 752, 19.9), // 3: Red River wing
      rect(574.5, 580.8, 755.4, 761.1, 16.8),
    ],
  },
  [liner1]: { foot: 12, plates: [ring(23.6, [544.5, 802], [544.5, 809.2], [580.7, 809.2], [580.7, 798.2], [548.6, 798.2])] },
  [liner2]: { foot: 11, plates: [ring(21.9, [592.8, 798.8], [592.8, 809.4], [629.2, 809.4], [629.2, 802.8], [625.5, 798.8])] },
  [officeId]: { foot: 12, plates: [rect(564.8, 607.6, 818.1, 861.3, 31.2), rect(582.5, 588.5, 846, 855, 35.1, 31.2)] },
}
export const isEastSixth = (id: string) => Object.hasOwn(rows, id)
export const eastSixthPlates = (b: Building) => (isEastSixth(b.id) ? rows[b.id].plates : [])

// Iron columns under the Trinity Street gallery of 401.
export const galleryColumns = Array.from({ length: 10 }, (_, i): [number, number] => [323.25, 798 + i * 3.12])
export const canopyColumns: [number, number][] = [
  [433.6, 795.65],
  [439.2, 795.65],
  [444.9, 795.65],
]
// Painted concrete barriers of the widened-walk trial, one row in each kerb
// lane: owner, first and last u, road centre at both, offset from the centre.
export type Barrier = { u: number; v: number; turn: number; seed: number }
const runs: [string, number, number, number, number, number][] = [
  [south4, 226, 302, 784.3, 787.4, 5.6],
  [south4, 334, 408, 787.8, 786.9, 4.2],
  [south5, 442, 517, 787, 788.2, 4.9],
]
const wrecks: [number, number][] = [
  [431.4, 790.7],
  [471.5, 783.6],
]
export const barriers = (id: string): Barrier[] =>
  runs.flatMap(([owner, a, b, v, V, off]) => {
    if (owner !== id) return []
    const list: Barrier[] = []
    for (const s of [-1, 1])
      for (let u = a, i = 0; u <= b; u += 3.12, i++) {
        // A way through after every third block, and room for the wrecks.
        if (i % 4 === 3) continue
        const q = v + ((V - v) * (u - a)) / (b - a) + s * off
        if (wrecks.some(([x, y]) => Math.hypot(x - u, y - q) < 5)) continue
        const n = Math.abs(Math.sin(u * 7.13 + s * 3.7))
        list.push({ u, v: q, turn: n > 0.93 ? 0.34 * s : 0, seed: Math.floor(n * 997) })
      }
    return list
  })
export function eastSixthPosts(id: string) {
  const at = (u: number, v: number, r: number) => {
    const [x, z] = avenue(u, v)
    return { x, z, r }
  }
  return [
    ...(id === south4 ? galleryColumns : id === south5 ? canopyColumns : []).map(([u, v]) => at(u, v, 0.1)),
    ...barriers(id).flatMap(({ u, v, turn }) => [-1.2, -0.6, 0, 0.6, 1.2].map((t) => at(u + t * Math.cos(turn), v + t * Math.sin(turn), 0.31))),
  ]
}
