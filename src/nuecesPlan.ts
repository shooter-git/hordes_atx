import { posadaPlates } from './posadaPlan'
import { avenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import { crowStep, crowEave, crowPlates } from './crowPlan'

export const brown = '715410',
  stratford = '570832',
  posada = '503676',
  merchant = '587877',
  patio = '655571',
  emma = '654552',
  cottage = '529111',
  nueces = '699602',
  eighth = '652313',
  longOffice = '550512',
  school = '700086',
  duplex = '614244',
  paired = '486659',
  square = '698070',
  corner = '625253',
  crow = '718307',
  queen = '549754',
  annex = '720074',
  awning = '594575'
// 2017 class 6 returns. A few very small roofs have no useful interior
// samples. Those retain the municipal height above the apron.
const eaves: Record<string, number> = {
  [brown]: 25.82,
  [stratford]: 27.28,
  [posada]: 25.52,
  [merchant]: 18.66,
  [patio]: 18.44,
  [emma]: 25.37,
  [cottage]: 20.01,
  [nueces]: 20.04,
  [eighth]: 30.91,
  [longOffice]: 26.79,
  [school]: 27.55,
  [duplex]: 28.39,
  [paired]: 24.38,
  [square]: 27.1,
  [corner]: 27.92,
  [crow]: crowEave,
  [queen]: 27.48,
  [annex]: 26.04,
  [awning]: 22.94,
  '550627': 23.42,
  '505747': 23.58,
  '528471': 17.29,
  '652499': 16.59,
  '663109': 18.01,
  '736574': 18.08,
}
export const isNueces = (id: string) => Object.hasOwn(eaves, id)
const rect = (u: number, v: number, U: number, V: number): Point[] => [
  avenue(u, v),
  avenue(u, V),
  avenue(U, V),
  avenue(U, v),
]
// Each ridged roof has an upper setback for collision and baked shadows.
// Visible hips and ridges use the continuous profile in nueces.ts.
export const roofs: Record<string, [number, number, number, number, number, number][]> = {
  [brown]: [[-420.65, 687.73, -401.25, 701.32, 27.55, 4.2]],
  [nueces]: [[-592.47, 708.8, -576.9, 714.45, 22.46, 0.25]],
  [cottage]: [
    [-579.2, 682.82, -572.1, 696.52, 22.14, 2.64],
    [-576.76, 696.32, -571.98, 703.94, 21.57, 1.78],
  ],
  [duplex]: [[-639.1, 468.58, -631.08, 482.22, 30.91, 3.7]],
  [paired]: [
    [-656, 468.25, -642.42, 477.18, 26.73, 4.04],
    [-656, 477.15, -650.55, 482.22, 25.68, 2.24],
    [-647.98, 477.15, -642.26, 482.09, 25.67, 2.22],
  ],
  [square]: [
    [-668.22, 467.61, -658.93, 478.67, 29.92, 4.31],
    [-666.96, 478.58, -659.01, 485.43, 28.11, 2.5],
  ],
  [corner]: [[-695.11, 466.31, -682.46, 476.65, 30.32, 4.72]],
  [queen]: [[-687.91, 528.16, -670.84, 541.14, 31.51, 5.82]],
  '550627': [[-673.65, 475.71, -668.61, 482.66, 24.42, 1.98]],
}
export function nuecesPlates(b: Building): Plates {
  if (b.id === posada) return posadaPlates(b.p, eaves[b.id])
  const y = eaves[b.id],
    result: Plates = [[b.p, null, y]]
  if (b.id === crow) return crowPlates(b.p)
  if (b.id === patio || b.id === awning) {
    result[0][1] = y - 0.228
    // The small covered spaces have open sides. Only the posts touch grade.
    b.p.forEach(([x, z], j) => {
      const [X, Z] = b.p[(j + 1) % b.p.length]
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 3.4)
      for (let i = 0; i < n; i++) {
        const a = x + ((X - x) * i) / n,
          c = z + ((Z - z) * i) / n,
          r = 0.059
        result.push([
          [
            [a - r, c - r],
            [a - r, c + r],
            [a + r, c + r],
            [a + r, c - r],
          ],
          null,
          y - 0.228,
        ])
      }
    })
    return result
  }
  for (const [u, v, U, V, top, hip] of roofs[b.id] ?? []) {
    for (let k = 0; k < 4; k++) {
      const t = (k + 0.5) * 0.25,
        r = (U - u > V - v ? hip : (U - u) * 0.5) * t,
        s = (U - u > V - v ? (V - v) * 0.5 : hip) * t
      result.push([
        rect(u + r, v + s, U - r, V - s),
        y + ((top - y) * k) / 4,
        y + ((top - y) * (k + 1)) / 4,
      ])
    }
  }
  const step = (u: number, v: number, U: number, V: number, h: number) =>
    result.push([rect(u, v, U, V), y, h])
  switch (b.id) {
    case stratford:
      step(-516.4, 749.2, -511, 753, 28.34)
      break
    case merchant:
      step(-563.33, 745.41, -551.21, 766.42, 19.02)
      step(-574.6, 752.1, -570.53, 764.8, 20.36)
      break
    case eighth:
      step(-634.8, 523.45, -628.8, 529.4, 32.62)
      step(-625.2, 537.7, -621.03, 541.47, 32.32)
      break
    case longOffice:
      step(-627.41, 472.06, -625.62, 499.77, 27.72)
      break
    case school:
      step(-691.2, 485.59, -680.27, 495.14, 27.76)
      break
  }
  return result
}

// Front steps in the avenue frame. Pin the landing, then blend the toe
// back into the local ground to keep the foot profile continuous.
// u, v, outward normal, landing depth, landing height, toe height, run
export const thresholds: Record<string, number[]> = {
  [brown]: [-401.166, 694.513, 1, -0.007, 1.96, 22.96, 22.81, 0.52],
  [emma]: [-587.667, 681.742, 0.019, -1, 1.87, 19.24, 17.52, 2.77],
  [cottage]: [-575.655, 682.42, 0, -1, 1.25, 17.04, 16.65, 0.91],
  [nueces]: [-592.562, 711.609, -1, -0.003, 0.22, 16.75, 15.91, 1.66],
  [duplex]: [-632.26, 467.09, 0, -1, 0.32, 22.26, 20.57, 2.91],
  [paired]: [-649.391, 468.239, -0.003, -1, 0.27, 21.47, 21.06, 0.89],
  [square]: [-666.613, 467.557, -0.007, -1, 0.25, 21.27, 20.91, 0.88],
  [corner]: [-695.398, 474.048, -1, -0.016, 0.26, 21.81, 21.11, 1.26],
  [crow]: crowStep,
  [queen]: [-689.42, 534.58, -1, 0, 1.64, 21.35, 19.62, 2.78],
  [annex]: [-672.96, 519.993, -1, -0.01, 0.22, 20.69, 20.42, 0.64],
}
export const entrySteps = [
  [-538.132, 682.369, 0.013493, -0.99991, 0, 16.705, 15.98, 1.72, 1.91],
  [-511.5, 766.92, 0.01864, 0.999826, 0, 16.03, 15.6, 1.48, 1.155],
  [-505.965, 753.922, 1, 0.00145, 0, 16.03, 15.89, 1.48, 1.155],
]
const runs = [...Object.values(thresholds), ...entrySteps]
export function nuecesWalk(u: number, v: number, ground: number) {
  if (u >= crowStep[0] - crowStep[4] && u < crowStep[0] && v > 511.23 && v < 519.9)
    return crowStep[5]
  for (const [x, z, a, b, d, y, toe, run, half = 1.092] of runs) {
    const along = (u - x) * a + (v - z) * b,
      side = Math.abs((u - x) * b - (v - z) * a)
    if (along < -0.33 || along > d + run + 0.34 || side > half) continue
    const ramp = y + (toe - y) * Math.max(0, Math.min(1, (along - d) / run))
    const t = Math.min(1, (half - side) / 0.235, (along + 0.33) / 0.33, (d + run + 0.34 - along) / 0.34)
    return ground + (ramp - ground) * t
  }
  return ground
}
