import sideTreeSites from './data/sideTrees.json'
import gatewayTreeSites from './data/gatewayTrees.json'
import upper from './data/upperCongress.json'
import type { Point } from './world'

const c = Math.cos(0.306),
  s = Math.sin(0.306)
export const avenue = (u: number, v: number): Point => [c * u - s * v, s * u + c * v]
export const inAvenue = (x: number, z: number): Point => [c * x + s * z, -s * x + c * z]
export const artsBlock = '697547',
  sampson = '633923'
export const terraceFloor = 33.98,
  parapet = 34.92,
  canopy = 41.5,
  eave = 25.53
export const towerDepth = 12.2,
  podium = 26.35
// Absolute elevations from classified returns in USGS 3097433c1. Rear
// changes of level are independent of the party lines at the street.
export const shopsWest = [
  { number: 722, end: 588.6, top: 31.71, split: -76.53, back: 35.7, finish: 0xe8dfcf },
  { number: 720, end: 592.9, top: 30.61, finish: 0x9c684f },
  { number: 718, end: 600, top: 32.15, finish: 0xd8bf9b },
  { number: 716, end: 606.9, top: 33.95, split: -80, back: 30.9, finish: 0xceae91 },
  { number: 714, end: 613.9, top: 32.3, split: -80, back: 31.19, finish: 0xab7061 },
  { number: 710, end: 628.5, top: 39.61, finish: 0xdcd0bd },
  { number: 708, end: 635.1, top: 30.53, split: -85.35, back: 32.5, finish: 0xe6e1d7 },
  { number: 706, end: 642.3, top: 31.2, split: -62, back: 36.4, finish: 0xe0cfb2 },
  { number: 704, end: 649.2, top: 30.55, split: -72.2, back: 27.05, finish: 0xb49981 },
  { number: 700, end: 662.6, top: terraceFloor, split: -96, back: 38.4, finish: 0xf0ece4 },
]
// Ground returns distinguish the façades from projecting balconies, roofs
// and canopies. The projections remain in the municipal roof register.
const fronts = [-53.1, -53.36, -53.3, -53.31, -53.34, -53.26, -53.24, -53.32, -53.44, -53.45]
export function westWall(p: Point[]) {
  const street = shopsWest
    .map(({ end }, i) => [
      avenue(fronts[i], i === 9 ? 662.72 : end),
      avenue(fronts[i], i === 0 ? 577.41 : shopsWest[i - 1].end),
    ])
    .reverse()
    .flat()
  return [p[0], ...street, ...p.slice(14)]
}
export function westTop(u: number, v: number, y: number) {
  const lot = shopsWest.find((row) => v < row.end) ?? shopsWest[shopsWest.length - 1]
  if (lot.number === 706 && u < -85.55) return 30
  if (u >= -100.7 && u <= -97.5 && v >= 650.3 && v <= 653.2) return 42.9
  if (lot.number === 700 && u >= -96) {
    if (y >= 40.99 && u <= -53.63 && v <= 662.22 && v >= 649.34) return canopy
    return u > -53.73 || v > 662.39 || v < 649.42 ? parapet : terraceFloor
  }
  return lot.split !== undefined && u < lot.split ? lot.back! : lot.top
}
// Clip the original polygon to parallel surveyed lines. Keep exact shared
// vertices on both sides of each cut, including non-square rear parcels.
export function divide(ring: Point[], axis: 0 | 1, value: number) {
  const lo: Point[] = [],
    hi: Point[] = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    const x = a[axis] - value,
      z = b[axis] - value
    if (x <= 0) lo.push(a)
    if (x >= 0) hi.push(a)
    if (x * z < 0) {
      const t = x / (x - z)
      const p: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      p[axis] = value
      lo.push(p)
      hi.push(p)
    }
  }
  return [lo, hi]
}
export function westLots(p: Point[]) {
  // Cut only the rear. Build the two front corners independently to
  // avoid doubled vertices when adjacent storefronts have different depths.
  let ring = [p[0], p[13], ...p.slice(14)].map(([x, z]) => inAvenue(x, z))
  ring.splice(1, 1, [-53.45, 662.72], [-53.1, 577.41])
  return shopsWest.map((row, i) => {
    const [lot, next] = i + 1 === shopsWest.length ? [ring, []] : divide(ring, 1, row.end)
    ring = next
    const north = i === 0 ? 577.41 : shopsWest[i - 1].end
    const u = fronts[i]
    const outline: Point[] = lot.map(([x, z]) => [x > -55 ? u : x, z])
    const [rear, front] = row.split === undefined ? [[], outline] : divide(outline, 0, row.split)
    const [lower, upper] = row.number === 706 ? divide(rear, 0, -85.55) : [[], rear]
    return { ...row, north, u, front, rear: upper, lower }
  })
}

export function sampsonTop(u: number, v: number) {
  if (Math.abs(u + 67.75) < 1.45 && Math.abs(v - 695.51) < 1.2) return 39.13
  return sampsonSlope(u)
}
export const sampsonSlope = (u: number) => 36.1 + (u + 102) * 0.0169
export const clockPost = avenue(-51.41, 577.675)

export function stonePiers() {
  const lot = shopsWest.findIndex((r) => r.number === 710)
  const { end } = shopsWest[lot],
    north = shopsWest[lot - 1].end
  return Array.from({ length: 6 }, (_, i) => {
    const v = end - ((end - north) * i) / 5,
      r = i === 0 || i === 5 ? 0.26 : 0.185
    return {
      id: artsBlock,
      h: 4.12,
      p: [
        avenue(fronts[lot], v - r),
        avenue(-52.95 + r, v - r),
        avenue(-52.95 + r, v + r),
        avenue(fronts[lot], v + r),
      ],
    }
  })
}
// The City's list has ten trees up to 4 m from the wells its paving survey
// shows between the cars. pipeline/upper_congress.py pairs them.
const bayWells = new Map(upper.trees.map(([x, z, u, v]) => [x + ',' + z, avenue(u, v)]))
export function bayTree([x, z]: Point): Point | undefined {
  if (z > 320 && z < 490) return bayWells.get(x + ',' + z)
}

// Keep the source inventory intact. Move four trees into the furnishing strip
// where the rendered trunks and branches otherwise intersect the awnings.
// Snap the Brazos and Fourth Street rows to the City's mapped sidewalk
// wells. Use the same stations for shadows, clearance and rendering.
export function fourthTree([x, z]: Point): Point | undefined {
  if (x === -249.3 && z === 980.7) return avenue(57.71, 1011.69)
  if (x === -239 && z === 983.6) return avenue(68.41, 1011.75)
  if (x === -451.7 && z === 888.6) return avenue(-163.53, 983.39)
  if (x === -194.9 && z === 915) return avenue(89.13, 930.24)
  if (x === -192.7 && z === 908.5) return avenue(89.28, 923.69)
  if (x === -191 && z === 902.3) return avenue(89.31, 916.93)
  if (x === -188.8 && z === 895.8) return avenue(89.36, 910.35)
  if (x === -278.3 && z === 954.3) return avenue(18.9, 993.39)
  if (x === -272.3 && z === 956.6) return avenue(26.24, 993.39)
  return undefined
}
// Align the 300 block with sidewalk openings from City features 552981,
// 557244, 584073, 712768 and 735986. Clear the angled parking returns.
export function thirdTree([x, z]: Point): Point | undefined {
  if (x === -350.6 && z === 1039.1) return avenue(-24.44, 1095.56)
  if (x === -351.8 && z === 1033.8) return avenue(-24.03, 1091.45)
  if (x === -349.6 && z === 1027.8) return avenue(-23.58, 1086)
  if (x === -345.2 && z === 1004.5) return avenue(-24.31, 1062.21)
  if (x === -339.6 && z === 1002) return avenue(-21.38, 1057.76)
  if (x === -338.9 && z === 991) return avenue(-24.62, 1047.06)
  if (x === -335.4 && z === 988.2) return avenue(-21.53, 1043.33)
  if (x === -336.9 && z === 979.9) return avenue(-26.88, 1037.95)
  if (x === -332.7 && z === 979.5) return avenue(-24.11, 1034.94)
  if (x === -333.3 && z === 968.9) return avenue(-26.88, 1022.87)
  if (x === -330.9 && z === 960.4) return avenue(-26.9, 1016.84)
  if (x === -374.7 && z === 1026.8) return avenue(-48.52, 1092.52)
  if (x === -368.7 && z === 1006.5) return avenue(-48.7, 1071.2)
  if (x === -364.6 && z === 995) return avenue(-49.11, 1056.64)
  if (x === -359.5 && z === 977.6) return avenue(-48.13, 1041.66)
  if (x === -355 && z === 966.2) return avenue(-48.16, 1028.25)
  if (x === -350.5 && z === 956.1) return avenue(-48.04, 1015.51)
  if (x === -371.5 && z === 1019.2) return avenue(-48.24, 1084.02)
  if (x === -341.1 && z === 1048.3) return avenue(-13.79, 1100.72)
  if (x === -333.1 && z === 1050.3) return avenue(-0.59, 1100.2)
  if (x === -323.6 && z === 1052.8) return avenue(6.29, 1100.5)
  if (x === -314.2 && z === 1055.7) return avenue(19.12, 1101.4)
  if (x === -306.6 && z === 1058.6) return avenue(25.99, 1101.26)
  if (x === -298.6 && z === 1061.9) return avenue(35.17, 1101.85)
  if (x === -291.4 && z === 1064.3) return avenue(42.75, 1101.87)
  if (x === -283.8 && z === 1066.8) return avenue(50.75, 1101.92)
  if (x === -468.4 && z === 941.1) return avenue(-163.79, 1037.58)
  if (x === -466.4 && z === 934.9) return avenue(-163.8, 1030.9)
  if (x === -464.2 && z === 928.4) return avenue(-163.84, 1023.99)
  if (x === -462.4 && z === 922.2) return avenue(-163.64, 1017.39)
  if (x === -246.1 && z === 1071.1) return avenue(87.3, 1094.21)
  if (x === -242.9 && z === 1059.9) return avenue(87.28, 1083.12)
  if (x === -240.2 && z === 1052) return avenue(87.36, 1074.27)
  if (x === -238 && z === 1045.5) return avenue(87.54, 1067.69)
  if (x === -233.2 && z === 1030.8) return avenue(87.48, 1051.44)
  if (x === -230.6 && z === 1024.1) return avenue(87.77, 1045.02)
  if (x === -228.8 && z === 1017.3) return avenue(87.65, 1037.9)
  if (x === -222.3 && z === 998.8) return avenue(88.47, 1018.71)
  if (x === -373.6 && z === 1022.9) return avenue(-48.21, 1088.06)
}
// Sidewalk wells and the reconfigured 200 block. Keep a distinction
// between City trunk records and canopy inferred from the 2017 flight.
export function secondTree([x, z]: Point): Point | undefined {
  if (x === -368.8 && z === 1085.1) return avenue(-25.85, 1142.75)
  if (x === -364.7 && z === 1073.2) return avenue(-25.77, 1131.07)
  if (x === -361.1 && z === 1065.6) return avenue(-25.73, 1125.45)
  if (x === -423.5 && z === 1139.6) return avenue(-61.01, 1214.47)
  if (x === -431.7 && z === 1137.7) return avenue(-69.86, 1214.35)
  if (x === -439.0 && z === 1134.9) return avenue(-77.37, 1214.26)
  if (x === -449.1 && z === 1131.7) return avenue(-88.04, 1214.17)
  if (x === -457.1 && z === 1130.0) return avenue(-95.46, 1214.11)
  if (x === -499.0 && z === 1037.2) return avenue(-163.46, 1138.66)
  if (x === -255.6 && z === 1102.8) return avenue(87.84, 1128.62)
  if (x === -331.7 && z === 1070.7) return avenue(6.28, 1119.08)
  if (x === -330.6 && z === 1081.9) return avenue(11.3, 1132)
  if (x === -415.1 && z === 1141.8) return avenue(-51.7, 1213.36)
  // Fit the trunk and grate south of the canopy on City deck 670378.
  if (x === -384.8 && z === 1146.2) return avenue(-21.75, 1210.75)
  if (x === -358.0 && z === 1061.3) return avenue(-21.74, 1119.51)
  if (x === -385.3 && z === 1051.5) return avenue(-50.62, 1118.72)
  if (x === -385.7 && z === 1059.8) return avenue(-48.99, 1125.94)
  if (x === -388.2 && z === 1066.1) return avenue(-49.03, 1132.83)
  if (x === -389.9 && z === 1072.6) return avenue(-49.1, 1139.44)
  if (x === -394.5 && z === 1086.5) return avenue(-49.13, 1154.07)
  if (x === -404.7 && z === 1120.0) return avenue(-49.44, 1188.75)
  if (x === -407.2 && z === 1126.3) return avenue(-49.43, 1195.75)
  if (x === -518.9 && z === 1098.0) return avenue(-163.95, 1203.31)
  if (x === -517.3 && z === 1092.3) return avenue(-163.95, 1197.39)
  if (x === -515.3 && z === 1085.8) return avenue(-163.95, 1190.59)
  if (x === -512.1 && z === 1076.4) return avenue(-163.95, 1180.67)
  if (x === -510.1 && z === 1070.4) return avenue(-163.95, 1174.34)
  if (x === -508.1 && z === 1063.4) return avenue(-163.95, 1167.06)
  if (x === -506.2 && z === 1057.2) return avenue(-163.95, 1160.58)
  if (x === -504.2 && z === 1051.3) return avenue(-163.95, 1154.35)
  if (x === -497.6 && z === 1032.3) return avenue(-163.51, 1134.25)
  if (x === -496.2 && z === 1027.8) return avenue(-163.53, 1129.53)
}
// Retain individual inventory points in the 100 block where the City
// surface survey and new plan show space for a planting well.
const sideWells=new Map(sideTreeSites.positions.map(([x,z,u,v])=>[x+','+z,avenue(u,v)]))
const retired=new Set(sideTreeSites.removed.map(([x,z])=>x+','+z))
export function sideTree([x,z]:Point){
 if(x>=-1064&&x<=290&&z>30&&z<1410)return sideWells.get(x+','+z)
}
export function retiredTree([x,z]:Point){
 return x>=-1064&&x<=290&&z>30&&z<1410&&retired.has(x+','+z)
}
const gatewayWells=new Map(gatewayTreeSites.positions.map(([x,z,u,v])=>[x+','+z,avenue(u,v)]))
const gatewaySuperseded=new Set(gatewayTreeSites.removed.map(([x,z])=>x+','+z))
export function gatewayTree([x,z]:Point) {
  if(x> -245||x< -592||z<1105||z>1350)return
  return gatewayWells.get(x+','+z)
}
export function oldGatewayTree([x,z]:Point){
  return x< -245&&x> -592&&z>1105&&z<1350&&gatewaySuperseded.has(x+','+z)
}
export function treeByShop(p: Point): Point {
  const [x, z] = p
  const planter = sideTree(p) ?? bayTree(p) ?? fourthTree(p) ?? thirdTree(p) ?? secondTree(p) ?? gatewayTree(p)
  if (planter) return planter
  if (x === -228.8 && z === 573) return [-230.47, 572.45]
  // The two wells the City surveyed south of the last bay before Seventh.
  if (x === -248 && z === 614.7) return [-243.65, 615.74]
  if (x === -238.4 && z === 595.2) return [-237.2, 595.6]
  if (x === -245.1 && z === 607.9) return [-243.08, 612.71]
  return p
}
