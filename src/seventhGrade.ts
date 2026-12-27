import terrain from './data/seventhGrade.json'
import { inAvenue } from './avenuePlan'

// Work in street axes. The high and low carriageways converge eastward.
// A coarse downtown grid alone bridges the bank and tips both lanes.
export function sample(p: (typeof terrain)[number], u: number, v: number, y: number, edge: number) {
  const a = u - p.u,
    b = v - p.v
  const t = Math.min(1, Math.min(a, b, p.width - a, p.height - b) / edge)
  if (t <= 0) return y
  const x = a / p.step,
    z = b / p.step,
    i = Math.floor(z) * p.cols + Math.floor(x),
    j = i + p.cols
  const s = x % 1,
    r = z % 1,
    q = p.cm
  const h = ((q[i] * (1 - s) + q[i + 1] * s) * (1 - r) + (q[j] * (1 - s) + q[j + 1] * s) * r) * 0.01
  return y + (h - y) * t
}
export function seventhGrade(x: number, z: number, y: number) {
  if (x < -806 || x > -498 || z < 230 || z > 550) return y
  const [u, v] = inAvenue(x, z)
  return sample(terrain[1], u, v, sample(terrain[0], u, v, y, 9), 4)
}
// Carry the Ninth Street surface across the terrain boundary at z=180.
// Both neighboring tiles call this with the same fitted game elevation.
export function ninthSoil(u: number, v: number, dem: number, h: number) {
  const edge = Math.max(Math.min(u + 844, -588 - u, v - 346, 466 - v),Math.min(u+844,-702-u,v-444,588-v),Math.min(u+846,-698-u,v-546,696-v),Math.min(u+850,-692-u,v-648,912-v),Math.min(u+902,-834-u,v-744,792-v))
  if (edge <= 0) return dem
  // Recess the DEM under the separate walk, lawn and alley surfaces.
  const apron = Math.min(1, Math.max(0, Math.min(u + 710, -604 - u, v - 348, 450 - v) / 4))
  const garden = Math.min(1,Math.max(0,Math.min(u+820,-714-u,v-454,558-v)/4))
  const fifth = Math.max(0,Math.min(1,(u+821)/4,(-716-u)/4,(v-779)/4,(884-v)/4))
  const sixth = Math.max(0,Math.min(1,(u+821)/4,(-714-u)/4,(v-669)/4,(773-v)/4))
  const hill = Math.max(0,Math.min(1,(u+821)/4,(-714-u)/4,(v-562)/4,(667-v)/4))
  const west = Math.min(1, Math.max(0, Math.min(u+819,-714-u,v-347,449-v)/4))
  const retaining = Math.max(0,Math.min(1,(u+784)/3,(-765-u)/3,(v-462)/3,(514-v)/3))
  const bank = Math.min(1, Math.max(0, Math.min(u+816,-781-u,v-346,400-v)/4))
  return dem + Math.min(1, edge / 10) * (h - 0.19 - 0.48 * (apron + garden + hill + sixth + fifth) - 0.53*west - 2.15*bank - 3.35*retaining - dem)
}

export function westSoil(x: number, z: number, dem: number, h: number) {
  const [u, v] = inAvenue(x, z)
  const weight = Math.min(
    1,
    Math.max(
      0,
      Math.min(
        x + 950,
        -520 - x,
        z - 180,
        680 - z,
        Math.max(-610 - x, z - 236),
        Math.max(-550 - x, 550 - z)
      ) / 6
    )
  )
  if (!weight) return ninthSoil(u, v, dem, h)
  // Keep the coarse tile out of the steep west bank and its lower kerb.
  const bank = Math.max(0, Math.min(1, (u + 560) / 8, (-408 - u) / 10, (v - 640) / 9, (689 - v) / 8))
  // Local relief under the surveyed parking aprons. Smoothly lower
  // the coarse mesh at the abrupt lips of the paved areas, without
  // changing the street grade, pedestrian surfaces or tree bases.
  const apron = (left: number, top: number, right: number, bottom: number) =>
    Math.min(1, Math.max(0, 1 + Math.min(u - left, right - u, v - top, bottom - v) / 3))
  const cut = Math.max(
    0.71 * apron(-550, 699, -542, 711),
    0.51 * apron(-541, 682.55, -535.6, 701),
    0.65 * apron(-581, 573, -555, 580),
    0.53 * apron(-595, 612, -589, 650),
    0.39 * apron(-414, 480, -401, 504),
    0.32 * apron(-536, 591, -502, 641),
    0.27 * apron(-557, 537, -528, 553),
    0.24 * apron(-447, 616, -435, 624),
    0.19 * apron(-615, 612, -606, 664),
    0.2 * apron(-593, 582, -585, 616),
    0.18 * apron(-486, 493, -470, 501),
    0.22 * apron(-490, 672, -486, 676),
    0.09 * apron(-435, 661, -429, 665),
    0.08 * apron(-535, 445, -529, 451)
  )
  return ninthSoil(u, v, dem + weight * (h - 0.16 - 0.16 * bank - cut - dem), h)
}
