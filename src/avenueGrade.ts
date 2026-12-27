import { westEighthGrade } from './westEighthBank'
import twelfth from './data/twelfthGrade.json'
import {posadaGrade} from './posadaPlan'
import { rioGrade } from './rioGrade'
import { sample, seventhGrade } from './seventhGrade'
import { inAvenue } from './avenuePlan'
import { approachBase } from './cathedralSteps'
import fit from './data/avenueGrade.json'

/** The block between Fifth, Sixth, Rio Grande and Shoal Creek, whose ground came anew with the garages at Fifth and West. */
export const byFifthWest = (x: number, z: number) => x > -1106 && x < -926 && z > 438 && z < 638

// Smoothed class 2 correction, in centimetres. The outer samples are
// zero so the local mesh blends continuously into the 10 m grid.
function correction(x: number, z: number) {
  if (
    x < fit.x ||
    z < fit.z ||
    x >= fit.x + fit.step * (fit.cols - 1) ||
    z >= fit.z + fit.step * (fit.rows - 1)
  )
    return 0
  const a = (x - fit.x) / fit.step,
    b = (z - fit.z) / fit.step
  const i = Math.floor(a) + Math.floor(b) * fit.cols
  const u = a % 1,
    v = b % 1,
    q = fit.cm
  const p = i + fit.cols
  return ((q[i] * (1 - u) + q[i + 1] * u) * (1 - v) + (q[p] * (1 - u) + q[p + 1] * u) * v) * 0.01
}

// East Eleventh climbs from Brazos past the Capitol. The survey includes
// the high bank immediately north of the carriageway. Sample the low side
// separately so interpolation across the bank cannot raise the outer lane.
// USGS 3097433c1 class 2, medians every 3 m from u=90 through u=150,
// ±1.4 m along and ±0.6 m across at v=230.8 and 233.8. Centimetres.
const north = [
  3198, 3212, 3223, 3241, 3258, 3274, 3290, 3306, 3323, 3337, 3350, 3365, 3378, 3392, 3408, 3421, 3442,
  3466, 3493, 3506, 3506,
]
const south = [
  3209, 3227, 3244, 3261, 3279, 3294, 3311, 3329, 3343, 3358, 3370, 3382, 3397, 3411, 3425, 3443, 3462,
  3480, 3494, 3506, 3510,
]
function eleventh(u: number, v: number, h: number) {
  const weight = Math.min(1, (u - 90) / 6, (150 - u) / 6, (v - 223) / 2.5, (237 - v) / 3.2)
  if (weight <= 0) return h
  const q = (u - 90) / 3,
    i = Math.floor(q)
  const at = (row: number[]) => row[i] + (row[i + 1] - row[i]) * (q - i)
  const y = at(north)
  const road = (y + (at(south) - y) * Math.max(0, Math.min(1, (v - 230.8) / 3))) * 0.01
  return h + weight * (road - h)
}
// Ease the crossfall into the level concrete sill over the driveway.
// Fit only the surveyed approach and feather the sides into the sidewalk.
function threshold(h: number, y: number, across: number, along: number, width: number) {
  const weight = Math.max(0, Math.min(1, (width * 0.5 + 1 - Math.abs(across)), (4 - Math.abs(along)) / 3.6))
  return h + weight * (y - h)
}

// The high lawn wraps around an outbuilding above West Avenue. Preserve
// the low patio and the alley without letting the 2 m grid ramp over the
// retaining faces. Both sets of heights come from the 2017 ground returns.
function terraceGrade(u:number, v:number, base:number) {
  const grid = twelfth[8]
  const h = sample(grid,u,v,base,10)
  if (u <= -814 || u >= -784 || v <= 352 || v >= 396) return h
  const limit = (a:number) => Math.min(1, Math.max(0,a))
  let y = h
  if (u < -804 && v < 390) {
    const north = Math.min(v,386)
    const lower = sample(grid,-812,north,base,10) + .145 * (u+812)
    const shelf = sample(grid,Math.min(-808,Math.max(-810,u)),north,base,10)
    const patio = sample(grid,Math.min(u,-808),390,base,10)
    const lawn = sample(grid,-804,Math.min(386,north),base,10)
    const upper = shelf + limit((u+806.69)/.22) * (lawn-shelf)
    const bank = lower + limit((u+810.73)/.22) * (upper-lower)
    const turn = bank + limit((v-387.49)/.22) * (patio-bank)
    y += limit(Math.min(u+814,(-804-u)/2,(v-352)/3,390-v)) * (turn-y)
  }
  if (u > -808 && u < -806 && v > 389 && v < 395) {
    const door = sample(grid,-808,v,base,10)+.09*(u+808)
    y += limit(Math.min(2*(v-389),395-v,-806-u))*(door-y)
  }
  if (u > -810 && v > 392) {
    const lip = sample(grid,u,394,base,10)
    const alley = sample(grid,u,396,base,10)
    const crossing = lip + limit((v-394.23)/.22) * (alley-lip)
    y += limit(Math.min((u+810)/2,(-784-u)/2,(v-392)/2)) * (crossing-y)
  }
  return y
}

function eighthBlock(u:number,v:number,y:number){
  const approach = sample(twelfth[13],u,v,y,10)
  const fifth = sample(twelfth[12],u,v,approach,10)
  const sixth = sample(twelfth[11],u,v,fifth,10)
  return sample(twelfth[10],u,v,westEighthGrade(u,v,sample(twelfth[9],u,v,sixth,10)),10)
}

export function avenueGrade(x: number, z: number, y: number) {
  if (x > 12 && x < 78 && z > 238 && z < 273) return eleventh(...inAvenue(x, z), y + correction(x, z))
  const prior=approachBase(x, z, seventhGrade(x, z, rioGrade(x, z, y + correction(x, z))))
  const base = x > -1104 && x < -789 && z > 140 && z < 680 ? eighthBlock(...inAvenue(x,z),prior) : prior
  if (x > -944 && x < -263 && z > -192 && z < 274) {
    const [u, v] = inAvenue(x, z)
    // The far west corner reaches the old x = -944 grade perimeter.
    const westNinth = base + Math.min(1, (x + 944) / 4) * (terraceGrade(u,v,base)-base)
    const ninth = sample(twelfth[7], u, v, westNinth, 10)
    const court = sample(twelfth[6], u, v, ninth, 10)
    const tenth = sample(twelfth[5], u, v, court, 10)
    const pease = sample(twelfth[4], u, v, tenth, 10)
    // Keep the sidewalk below the 2 m West Avenue retaining wall.
    // A regular 2 m bilinear fit would slope halfway up the masonry.
    if (u > -812 && u < -810 && v > 111 && v < 223) {
      const foot = -810.623 - (v - 112) * 0.00966
      const blend = Math.min(1, v - 111, 223 - v)
      const offset = Math.min(1, Math.max(0, (u - foot - 0.03) / 0.24))
      const edge = sample(twelfth[4], -812 + 2 * offset, v, base, 10)
      return pease + (edge - pease) * blend
    }
    const rio = sample(twelfth[3], u, v, pease, 10)
    const nueces = sample(twelfth[2], u, v, rio, 10)
    const west = sample(twelfth[1], u, v, nueces, 10)
    const street = sample(twelfth[0], u, v, west, 10)
    return threshold(street, 33.71, v - 185.5, u + 480.22, 8)
  }
  if (x > -430 && x < -415 && z > -187 && z < -170) {
    const [u,v] = inAvenue(x,z)
    return threshold(base, 30.56, u + 451.4, v + 43.7, 7.62)
  }
  return x> -749&&x< -697&&z>478&&z<542?posadaGrade(...inAvenue(x,z),base):base
}

// Guadalupe and Trinity continue south to the waterfront approaches.
export function upperSoil(x: number, z: number, margin = 0) {
  const [u, v] = inAvenue(x, z)
  if (u > -850 - margin && u < -586 + margin && v > 224 - margin && v < 470 + margin) return true
  if (u > -850 - margin && u < -244 + margin && v > 72 - margin && v < 247 + margin) return true
  // Rio Grande to Nueces and West Sixth. Keep the full 10 m grid
  // along the patch boundaries at both viewing distances.
  if (x > -1100 - margin && x < -944 + margin && z > 330 - margin && z < 680 + margin) return true
  if (x > -1020 - margin && x < -944 + margin && z > 240 - margin && z < 330 + margin) return true
  if (x > -990 - margin && x < -944 + margin && z > 175 - margin && z < 360 + margin) return true
  if (x > -950 - margin && x < -520 + margin && z > 170 - margin && z < 680 + margin) return true
  // Nueces to Guadalupe around the sloping county complex.
  if (u > -637 - margin && u < -426 + margin && v > 195 - margin && v < 708 + margin) return true
  if (v > 195 - margin && v < 1370 + margin &&
      ((u > -445 - margin && u < -255 + margin) || (u > 182 - margin && u < 352 + margin))) return true
  // Across Tenth at the studio, the two passages share the same cut.
  if (u > 23 - margin && u < 51 + margin && v > 285 - margin && v < 415 + margin) return true
  if (u > -33 - margin && u < 90 + margin && v > 326 - margin && v < 373 + margin) return true
  return (
    v > 207 - margin &&
    v < 940 + margin &&
    ((u > -315 - margin && u < -126 + margin) || (u > 72 - margin && u < 255 + margin))
  )
}

// The terrain has 10 m spacing and paving uses a 4 m survey. Recess
// the underlying soil for low points between vertices, or the terrain
// can cover an entire lane as the road drops towards the intersection.
export function roadbedCut(x: number, z: number) {
  if (!upperSoil(x, z)) return 0
  // The return at Eleventh and the drive just south of Fifth dip
  // between 10 m terrain vertices even after the street fit.
  const [u, v] = inAvenue(x, z)
  const cover = Math.hypot(u + 376, v - 954) < 16 ? 0.25 : Math.hypot(u + 428, v - 226) < 16 ? 0.23 : 0.19
  let depth = cover
  for (let i = -6; i <= 6; i += 2)
    for (let j = -6; j <= 6; j += 2) depth = Math.max(depth, cover - correction(x + i, z + j))
  return depth
}
