import type { Building, Point } from './world'
import { avenue as a } from './avenuePlan'

// West 7th and 8th, on both sides of San Antonio. The survey roof
// perimeter includes galleries and covered additions. Keep the City ring
// at the base. The inset upper bodies have their own elevations.
export const history = '502652',
  faulk = '697943',
  john = '677592',
  pierre = '484179',
  eugene = '571499',
  walter = '594417',
  robinson = '506710',
  houston = '570361',
  coach = '697151',
  chateau = '503402',
  northCottage = '463982',
  northFlats = '591340',
  boarding = '612248',
  service = '570544',
  shed = '718789',
  westShop = '590321',
  eastShop = '732956'

export type Plate = [Point[], number | null, number]
export function rectangle(u: number, v: number, U: number, V: number): Point[] {
  return [a(u, v), a(u, V), a(U, V), a(U, v)]
}
function step(u: number, v: number, U: number, V: number, base: number, top: number): Plate {
  return [rectangle(u, v, U, V), base, top]
}
export const westEaves: Record<string, number> = {
  [history]: 40.66,
  [faulk]: 52.32,
  [john]: 37.09,
  [pierre]: 34.72,
  [eugene]: 32.48,
  [walter]: 35.34,
  [robinson]: 34.48,
  [houston]: 35.74,
  [coach]: 35.21,
  [chateau]: 31.87,
  [northCottage]: 34.04,
  [northFlats]: 32.71,
  [boarding]: 35.39,
  [service]: 24.95,
  [shed]: 21.73,
  [westShop]: 21.43,
  [eastShop]: 22.19,
}
export function isBremond(id: string) {
  return Object.hasOwn(westEaves, id)
}
export function bremondPlates(b: Building): Plate[] {
  const h = westEaves[b.id]
  if (!h) return []
  const out: Plate[] = [[b.p, null, h]]
  switch (b.id) {
    case history:
      out.push(
        step(-447.9, 475.22, -432.7, 496, h, 42.12),
        step(-442.83, 487.01, -439.48, 492.9, 42.12, 44.38)
      )
      break
    case faulk:
      out.push(step(-460.1, 520.23, -449.73, 529.77, h, 55.64))
      break
    case john:
      out.push(
        step(-426.57, 624.9, -412.92, 638.63, h, 40.97),
        step(-426.34, 638.63, -420.51, 641.68, h, 41.04),
        step(-414.32, 625.37, -410.02, 630.42, h, 41.08)
      )
      break
    case pierre:
      out.push(
        step(-452.77, 628, -444.26, 640.1, h, 38.6),
        step(-448.27, 619.3, -443.21, 628, h, 37.02),
        step(-453.35, 635.14, -449, 639.72, 38.6, 41.69)
      )
      break
    case eugene:
      out.push(
        step(-481.56, 625.41, -468.62, 641.3, h, 35.14),
        step(-480.54, 616.5, -468.86, 624.8, h, 36.11)
      )
      break
    case walter:
      out.push(
        step(-484.75, 574.95, -469.38, 582.92, h, 42.72),
        step(-483.36, 582.92, -475.3, 588.74, h, 42.53)
      )
      break
    case robinson:
      out.push(step(-485.93, 595.91, -473.18, 608.79, h, 41.88))
      break
    case houston:
      out.push(
        step(-430.32, 581.75, -414.49, 598.19, h, 39.28),
        step(-437.74, 581.8, -430.32, 588.84, h, 38.93)
      )
      break
    case coach:
      out.push(step(-454.84, 574.4, -444.85, 581.69, h, 36.41))
      break
    case chateau:
      out.push(
        step(-535.57, 574.62, -510.36, 582.9, h, 40.67),
        step(-524.95, 582.9, -511.22, 586.96, h, 40.55),
        step(-544.68, 574.54, -535.57, 581.19, h, 36.25),
        [[a(-543.8, 585.23), a(-538.74, 603.24), a(-523.55, 603.37), a(-531.72, 585.23)], h, 33.84],
        step(-516.6, 575.26, -512.32, 579.23, 40.67, 44.79)
      )
      break
    case northCottage:
      out.push(step(-527.8, 606.54, -513.2, 614.41, h, 35.98))
      break
    case northFlats:
      out.push(step(-521.89, 648.13, -507.21, 658.35, h, 34.94))
      break
    case service:
      out.push(step(-533.24, 605.95, -529.72, 609.42, h, 27.1))
      break
    case westShop:
      out.push(
        step(-556.58, 623.03, -548.38, 649.55, h, 22.79),
        step(-555.31, 614.66, -546.81, 621.58, h, 23.96)
      )
      break
    case eastShop:
      out.push(step(-542.26, 626.68, -533.47, 648.17, h, 24.17))
      break
  }
  return out
}
// Stair faces and the simulation's sloping foot support use the same
// landings. The bottom of each residential run meets the local walk.
export const historyFlights = [
  [461.33, 464.89, 29.75, 31.21, 9],
  [464.89, 466.94, 31.21, 31.26, 1],
  [466.94, 469.233, 31.26, 32.193, 6],
  [469.233, 470.38, 32.193, 32.66, 3],
  [470.38, 472.19, 32.66, 32.75, 1],
  [472.19, 474.17, 32.75, 33.5, 5],
  [474.17, 475.36, 33.5, 33.5, 1],
] as const
// At the top tread: centre u,v, rise datum, width, run, outward direction, toe elevation.
export const porches = {
  johnSouth: [-419.053, 641.23, 29.65, 2.44, 4.74, 0, 1, 25.94],
  johnEast: [-409.68, 631.845, 29.65, 2.44, 4.74, 1, 0, 27.45],
  pierre: [-451.54, 642.22, 27.61, 2.66, 3.12, 0, 1, 25.32],
  eugene: [-474.66, 643.19, 28.96, 3, 4.25, 0, 1, 26.41],
  houston: [-409.43, 589.68, 32.46, 2.34, 3.57, 1, 0, 31.38],
  chateau: [-522.656, 587.23, 31.95, 3.86, 4.21, 0, 1, 28.61],
  east: [-509.06, 582.53, 31.97, 2.09, 2.9, 1, 0, 30.91],
  boarding: [-508.3, 640.72, 28.04, 2.12, 2.76, 1, 0, 26.97],
  cottage: [-513.07, 614.56, 30.64, 2.18, 3.13, 1, 0, 29.78],
  robinson: [-487.71, 602.39, 30.93, 2.72, 1.99, -1, 0, 30.43],
} as const
const runs = Object.values(porches)
export function westWalk(u: number, v: number, h: number) {
  if (v > 460.3 && v < 475.4 && Math.abs(u + 440.21) < 5.39) {
    const weight = Math.max(
      0,
      Math.min(1, ((v < 469.233 ? 2.42 : 5.39) - Math.abs(u + 440.21)) / 0.41, (v - 460.3) / 1.03)
    )
    for (const [a, b, y, Y] of historyFlights)
      if (v <= b) {
        const t = Math.max(0, (v - a) / (b - a))
        return h + weight * (y + (Y - y) * t - h)
      }
  }
  if (v < 576 || v > 650 || u < -530 || u > -400) return h
  for (const [x, z, y, w, n, a, b, toe] of runs) {
    const d = (u - x) * a + (v - z) * b,
      l = Math.abs((u - x) * b - (v - z) * a)
    if (d < -0.48 || d > n || l > w / 2 + 0.24) continue
    const weight = Math.max(0, Math.min(1, (w / 2 + 0.24 - l) / 0.27, (d + 0.48) / 0.48))
    return h + weight * (y + ((toe - y) * Math.max(0, d)) / n - h)
  }
  return h
}
