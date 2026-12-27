import { byRaised, byViaduct, passesUnder } from './creekStreets'
import { straddles } from './lamarPlan'
import { westEighthBounds } from './westEighthRoad'
import { westTenthBounds } from './westTenthRoad'
import {sideIndex,sideRoads,sideEntrances,westRoad} from './sideStreets'
import { upperSoil } from './avenueGrade'
import { bayMouths } from './avenueBays'
import { avenue, inAvenue } from './avenuePlan'
import { congressBlock } from './congressStreet'
import { brazosCorner, studioApron, studioStreet, studioWidth, paving as fittedRoad } from './pavedEdges'
import { westSeventh, seventhWalk } from './seventhStreet'
import { socoBreaks, socoCurb } from './southStreet'
import { socoRoad } from './socoPlan'
import { apron, driveways } from './southCongress'
import { cut } from './roadJoin'
import { boulevard } from './trees'
import { inLane } from './clearance'
import { onBuses } from './groundsPlan'
import { onTrack } from './railPlan'
import { siteCleared } from './worksPlan'
import { meeting } from './seamStreets'
import { Batch, type V } from './mesh'
import type { Road, World } from './world'

// Distances from the first City junction, in metres. Include the
// transitions to the City 2023 driveway returns in the asphalt stations.
function entrances(r: Road, side: number): [number, number][] {
  // City 647950, 625829 and the parking strip along Congress.
  if(studioStreet(r)) return side<0 ? [[11,13.76],[65.84,70.98]] : [[66.67,73.98]]
  const drop=sideEntrances(r,side)
  if(drop)return drop
  if(r.name==='COLORADO ST'&&r.p[0][1]===1213.3)return side<0?[[58.74,69.43]]:[[57.68,69.54],[70.49,81.17]]
  if(r.name==='BRAZOS ST'&&r.p[0][1]===1294.6)return side>0?[[48.85,63.8],[68.21,76.68]]:[[30.35,46.46],[48.81,57.95],[61.83,75.29]]
  if(r.name==='W CESAR CHAVEZ ST'&&r.p[0][1]===1255.5&&side<0)return [[62.7,81.58]]
  if(r.name==='E CESAR CHAVEZ ST'&&r.p[0][1]===1255.5&&side<0)return [[26.69,39.54],[63.67,72.04]]
  if (r.name === 'W 2ND ST' && r.p[0][1] === 1151.4)
    return side < 0
      ? [[62.57, 73.92]]
      : [
          [75.36, 83.07],
          [65.88, 73.41],
        ]
  if (r.name === 'E 2ND ST' && r.p[0][1] === 1151.4)
    return side > 0
      ? [
          [37.29, 44.69],
          [93.24, 100.74],
        ]
      : [[74.41, 87.86]]
  if (r.name === 'COLORADO ST' && r.p[0][1] === 1111.2 && side < 0) return [[70.08, 80.27]]
  if (r.name === 'BRAZOS ST' && r.p[0][1] === 1192.8) return side > 0 ? [[58.29, 75.9]] : [[53.65, 60.16]]
  if (r.name === 'CONGRESS AVE' && r.p[0][1] === 1049.2 && side > 0) return [[29.79, 39.37]]
  // The drive of the lot at Eleventh.
  if (congressBlock(r) === 1000 && side < 0) {
    const south = inAvenue(...r.p[0])[1]
    return [[south - 299.2, south - 288.4]]
  }
  if (r.name === 'BRAZOS ST' && r.p[0][1] === 1089.5)
    return side > 0
      ? [
          [46.01, 57.63],
          [76.5, 85.29],
        ]
      : [[51.89, 59.71]]
  if (r.name === 'COLORADO ST' && r.p[0][1] === 1009.1)
    return side < 0
      ? [[58.1, 72.79]]
      : [
          [38, 51.79],
          [52.92, 62.21],
        ]
  if (r.name === 'E 3RD ST' && side < 0) return [[66.93, 75.91]]
  if (r.name === 'W 3RD ST')
    return side < 0
      ? [
          [22.56, 32.16],
          [64.34, 73.64],
        ]
      : [[54.16, 63.31]]
  if (r.name === 'W 4TH ST' && side > 0) return [[66.43, 74]]
  if (r.name === 'E 4TH ST')
    return side > 0
      ? [
          [67.91, 75.77],
          [84.04, 90],
          [91.28, 100.81],
        ]
      : [[68.99, 74.23]]
  if (r.name === 'W 4TH ST' && side < 0) return [[66.1, 72.58]]
  if (r.name === 'CONGRESS AVE' && r.p[0][1] === 941.7 && side > 0) return [[25.9, 34.32]]
  if (r.name === 'COLORADO ST' && r.p[0][1] === 901.8)
    return side > 0
      ? [
          [51.7, 57.1],
          [61.56, 72.57],
        ]
      : [[18.86, 25.64]]
  if (r.name === 'BRAZOS ST' && r.p[0][1] === 983.2) return side > 0 ? [[52.02, 62.79]] : [[50.52, 55.76]]
  if (r.name === 'W 6TH ST' && side === 1) return [[66.45, 71.84]]
  if (r.name === 'W 5TH ST') return side === -1 ? [[65.19, 72.47]] : [[66.04, 71.09]]
  if (r.name === 'E 5TH ST') return [side === 1 ? [69.41, 74.61] : [68.07, 77.01]]
  if (r.name === 'E 6TH ST')
    return side === 1
      ? [[68.04, 74.59]]
      : [
          [37.25, 52.71],
          [68.04, 74.59],
        ]
  if (r.name === 'E 7TH ST') return [[68.12, 74.78]]
  if (r.name === 'COLORADO ST' && r.p[0][1] === 801)
    return side < 0
      ? [
          [30.15, 41.54],
          [43.51, 49.45],
          [51.25, 66.87],
        ]
      : [[39.03, 48.34]]
  if (r.name === 'BRAZOS ST' && r.p[0][1] === 881) return side > 0 ? [[40.17, 54.48]] : [[38.31, 48.7]]
  return []
}

// The kerb leaves out the parking bays of upper Congress, which have their own.
function bayGaps(r: Road, side: number) {
  if (congressBlock(r) < 600) return []
  const [south, north] = r.p.map((p) => inAvenue(...p)[1])
  return bayMouths(south, north, side > 0)
}

function walkWidth(r: Road, side: number, station: number) {
  if(studioStreet(r))return studioWidth(station,side)
  const section=sideRoads[sideIndex(r)-16]
  if(section)return section.walk[side===-1?0:1]
  switch (r.name) {
    case 'CONGRESS AVE':
      return 2.05
    case 'W CESAR CHAVEZ ST':
      return side<0?4.75:3.6
    case 'E CESAR CHAVEZ ST':
      return side>0?3.82:3.04
    case 'W 2ND ST':
      return side < 0 ? 10.35 : 4.9
    case 'E 2ND ST':
      return side > 0 ? 4.9 : 4.88
    case 'W 3RD ST':
      return side < 0 ? 5.9 : 3.5
    case 'E 3RD ST':
      return side > 0 ? 6 : 3.5
    case 'W 4TH ST':
      // The inset parking bay stops short of the wheel barriers. Follow
      // its northern edge rather than carrying the tower sidewalk across it.
      if (side > 0) return 7.9
      return 2.87 + 3.53 * Math.max(0, Math.min(1, (station - 67) / 6), Math.min(1, (31 - station) / 3))
    case 'E 4TH ST':
      return side > 0 ? 5.9 : 8.2
    case 'COLORADO ST':
      if (side < 0 && r.p[0][1] === 1111.2) return 6.85
      if (side < 0 && r.p[0][1] === 1009.1) return 8.3
      if (side < 0 && r.p[0][1] === 901.8) return 5.2
      if (side < 0 && r.p[0][1] === 801) return 6.4
      return 3.5
    case 'BRAZOS ST':
      if (side > 0 && r.p[0][1] === 1192.8) return 6.95
      return side === 1 ? (r.p[0][1] === 983.2 ? 7.4 : 5.4) : 3.5
    case 'W 6TH ST':
      return side === 1 ? 5.2 : 3.5
    case 'W 5TH ST':
      return side === 1 ? 7.5 : 6.6
    case 'E 5TH ST':
    case 'E 6TH ST':
      return 6.6
    default:
      return 3.5
  }
}

export function curbLine(batch: Batch, r: Road, world: World, ground: (x: number, z: number) => number) {
  if (westSeventh(r)) return seventhWalk(batch, ground)
  const fit = fittedRoad(r)
  const circle = westTenthBounds(r) ?? westEighthBounds(r)
  // The south-west return belongs to the Congress to Brazos reach only.
  if (fit && r.name === 'E 6TH ST' && r.p[0][1] === 735.7) brazosCorner(batch, ground)
  // The ends of the two curb runs are cut separately at a junction.
  // Carry the subslab under both lips, below the road and walk surfaces.
  if (fit) {
    // Stream each landing with its approach so a cold start at Brazos
    // does not depend on loading the Fifth and Congress detail cell.
    const fill =
      r.name === 'CONGRESS AVE' && r.p[0][1] === 1151.4
        ? [
            [-29.35, 1117.61, 1.85, 4.04],
            [-50.38, 1116.25, 2.89, 5.5],
            [-49.75, 1210.5, 1.75, 5.25],
            [-28.75, 1210.38, 1.0, 4.62],
          ]
        : r.name === 'COLORADO ST' && r.p[0][1] === 1111.2
          ? [
              [-165.25, 1115.5, 4.44, 5.5],
              [-164.75, 1210.25, 2.25, 4.5],
            ]
          : r.name === 'BRAZOS ST' && r.p[0][1] === 1192.8
          ? [[82,1117,7.5,4],[86.5,1211.125,2.125,5.5]]
          : r.name === 'COLORADO ST' && r.p[0][1] === 1009.1
            ? [
                [-164.8, 1005.1, 3.3, 3.5],
                [-164.9, 1102.45, 3.6, 1.6],
                [-157.1, 1094.97, 4.06, 1.45],
              ]
            : r.name === 'BRAZOS ST' && r.p[0][1] === 1089.5
              ? [
                  [88.6, 1102.1, 1.2, 1.68],
                  [87.7, 1005.6, 2.6, 3.6],
                ]
              : r.name === 'CONGRESS AVE' && r.p[0][1] === 1049.2
                ? [
                    [-49.33, 1101.88, 0.53, 0.46],
                    [-29.02, 1100.99, 0.65, 1.25],
                    [-48.7, 1005.1, 0.9, 3.5],
                    [-27.8, 1005.1, 1.3, 3.7],
                  ]
                : r.name === 'CONGRESS AVE' && r.p[0][1] === 840.8
                  ? [
                      [-162.3, 990.3, 0.8, 3.6],
                      [-48.7, 990.7, 0.8, 3.2],
                      [-27.7, 990.1, 0.8, 3.8],
                      [89.3, 990.9, 0.6, 3.4],
                      [-161.3, 901.7, 0.6, 0.6],
                      [-49.3, 901.9, 1, 1],
                      [-28.1, 901.9, 0.8, 0.8],
                      [87.3, 901.7, 0.8, 1],
                      [-127.75, 878.04, 0.75, 0.1],
                      [-161.3, 792.3, 0.8, 0.8],
                      [-47.9, 791.5, 0.6, 0.6],
                      [-27.1, 791.5, 0.8, 0.8],
                      [91.3, 792.3, 0.6, 0.6],
                      [-161.3, 884.3, 0.8, 1.2],
                      [-49.1, 884.5, 0.8, 1.2],
                      [-28.1, 884.7, 0.6, 1],
                      [87.3, 883.9, 1, 1.6],
                    ]
                  : []
    if (studioStreet(r)) studioApron(batch, ground)
    for (const [u, v, w, h] of fill) {
      const base = batch.pos.length / 3
      for (const a of [-0.54, w + 0.54])
        for (const b of [-0.54, h + 0.54]) {
          const [x, z] = avenue(u + a, v + b)
          batch.vertex(x, ground(x, z) + 0.024, z, 0xb5afa2, a, b)
        }
      batch.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
    }
  }
  const garden = boulevard(r)
  const soco = socoRoad(r)
  if (r.foot || r.bridge != null || ((r.measured?.before ?? r.w) < 8 && !garden) || /IH 35|RAMP|EXPY/.test(r.name ?? '')) return
  const w = r.w * 0.5
  let start = 0
  for (let i = 1; i < r.p.length; i++) {
    const [x, z] = r.p[i - 1],
      [X, Z] = r.p[i]
    const d = Math.hypot(X - x, Z - z)
    if (d < 0.1) continue
    const u = (X - x) / d,
      v = (Z - z) / d
    // From Sixth to Eleventh the brick begins right behind the kerb.
    const lip = fit && congressBlock(r) >= 600
    const n = fit ? fit.cuts.length - 1 : Math.ceil(d / 2.5)
    const join = cut(r, i)
    const meet = meeting(r, i)
    for (const s of [-1, 1]) {
      // The central refuge at San Antonio has its own surveyed rim.
      // Drawing a second pair of curbs here leaves open, pointed ends.
      if (r.name==='W 12TH ST' && r.p.length===4) {
        if (r.p[0][0]===-397.7 && s===(r.p[1][1]>-20 ? -1 : 1)) continue
        if (r.p[0][0]===-604.2 && s===(r.p[1][1]>-88 ? -1 : 1)) continue
        if (r.p[0][0]===-501.4 && s===(r.p[1][1]>-53 ? -1 : 1)) continue
      }
      const section = sideRoads[sideIndex(r) - 16]?.id
      function p(along: number, side: number, raise: number): V {
        // Continue the cut through the curb, then limit it across wide lawns.
        const sunk = meet?.sunk(along) ?? 0
        // Where the park's kerb takes over there is no walk behind it.
        if (sunk && side > 0.27) side = 0.27 + (side - 0.27) * (1 - sunk)
        raise -= sunk * (side > 0.3 ? 0.1 : 0.047)
        along += join(along, meet ? meet.across(along, (w + Math.min(side, 0.35)) * s) : (w + Math.min(side, 0.35)) * s)
        const lateral = fit ? fit.offset(along, (w + side) * s) : meet ? meet.across(along, (w + side) * s) : (w + side) * s
        const a = x + along * u + v * lateral,
          b = z + along * v - u * lateral
        return [a, ground(a, b) + raise, b]
      }
      const entries = driveways(r, i).filter((drive) => drive.side === s)
      // Lot aprons on the outside of the eastbound Twelfth carriageway.
      const mouths = fit ? entrances(r, s) :
        r.name==='W 12TH ST' && r.p[0][0]===-604.2 && r.p[1][1]>-88 && i===2 && s===1
          ? [[7.07,19.53],[55.97,60.67],[66.32,71.24]] : (meet?.gaps(s) ?? []).filter(([a, b]) => b > 0 && a < d)
      const open = fit ? bayGaps(r, s) : (meet?.gaps(s, 1) ?? [])
      const cuts = fit
        ? fit.cuts.slice()
        : entries.length || mouths.length || open.length
          ? Array.from({ length: n + 1 }, (_, k) => (d * k) / n)
          : []
      for (const [lo, hi] of open)
        for (const a of fit ? [lo - 1.2, lo, hi, hi + 1.2] : [lo, hi]) cuts.push(Math.max(0, Math.min(d, a)))
      for (const { start, end } of entries) cuts.push(start - 0.85, start, end, end + 0.85)
      for (const [lo, hi] of mouths) cuts.push(...[lo, lo + 1, hi - 1, hi].map((a) => meet ? Math.max(0, Math.min(d, a)) : a))
      if (soco) {
        for (let k = 0; k <= n; k++) cuts.push((d * k) / n)
        cuts.push(...socoBreaks(x, z, u, v, d))
        cuts.sort((a, b) => a - b)
      }
      // The foot of the garden stair at 708 replaces the north curb.
      // Distances run west from the Rio Grande junction.
      const gardenStair = section === 1273 && s < 0
      if (gardenStair) cuts.push(78.93, 80.77)
      if (entries.length || mouths.length || open.length || gardenStair) cuts.sort((a, b) => a - b)
      for (let j = 0; j < (soco || entries.length || mouths.length || open.length || gardenStair ? cuts.length - 1 : n); j++) {
        const a = Math.max(circle?.start ?? 0, cuts[j] ?? (d * j) / n),
          b = Math.min(circle?.end ?? d, cuts[j + 1] ?? (d * (j + 1)) / n)
        if (open.some(([lo, hi]) => (a + b) / 2 > lo && (a + b) / 2 < hi)) continue
        if (b - a < 0.001 || (fit && (a < fit.first - 1e-5 || b > fit.last + 1e-5))) continue
        if (gardenStair && a >= 78.93 && b <= 80.77) continue
        // San Antonio bends directly into upper Seventh. The median
        // ends at u -422.4 so both arms share the same approach.
        if (section === 352 && (a < 6.1 || (s > 0 && b < 82.05))) continue
        if (section === 353 && a < 10) continue
        if (section === 1213 && ((s < 0 && (a < 36 || b > 102)) || (s > 0 && (a < 11 || b > 100)))) continue
        if (section === 1214 && ((s > 0 && a < 36) || (s < 0 && a < 11) || b > 99)) continue
        // The eastbound slip road diverges here. Its own outside
        // curb and island replace the edge of the through carriageway.
        if(r.name==='W CESAR CHAVEZ ST'&&r.p[0][1]===1255.5&&s>0&&a<107.4)continue
        const drive = entries.find((e) => (a + b) * 0.5 >= e.start && (a + b) * 0.5 <= e.end)
        const clear = (along: number, side: number) => {
          const [cx, , cz] = p(along, side, 0)
          return !inLane(world, cx, cz, r)
        }
        // South Congress has parking aprons and full pavements of its own.
        if (soco) {
          const [cx, , cz] = p((a + b) / 2, 1, 0)
          if (socoCurb(cx, cz)) continue
        }
        if (!clear(a, 0.27) || !clear(b, 0.27) || !clear((a + b) * 0.5, 0.92)) continue
        // A kerb at the head of a retaining wall would hang down its face.
        if (straddles([p(a, 0.1, 0), p((a + b) / 2, 1.7, 0)].map(([x, , z]) => [x, z]))) continue
        // Nor may one just off the side of a bridge run down across the creek.
        const [ox, , oz] = p((a + b) / 2, 0.9, 0)
        if (byRaised(ox, oz, 4) && !byRaised(ox, oz)) continue
        // A viaduct has kerbs of its own.
        if (byViaduct(ox, oz, 4) && !passesUnder(r)) continue
        if (onBuses(ox, oz)) continue
        // Trains cross on the level, and the dig's fence stands where two kerbs were.
        if (onTrack(ox, oz) || siteCleared(ox, oz)) continue
        // The lawn inside the Sandra Muraida Way roundabout, whose kerb is 8.5 m out.
        if ((ox + 1461.5) ** 2 + (oz - 828.6) ** 2 < 55) continue
        // Break for cross streets and bridge approaches. These narrow, modeled
        // curb bands supplement the separately mapped sidewalk centerlines.
        if (garden && !soco) {
          // Flush drainage strip between pavement marking and curb reveal.
          // Stop at each intersection. Height stays below the paint.
          const strip = (
            startAt: number,
            endAt: number,
            left: number,
            right: number,
            y: number,
            color: number
          ) => {
            batch.quad(
              p(startAt, left, y),
              p(startAt, right, y),
              p(endAt, right, y),
              p(endAt, left, y),
              color
            )
          }
          strip(a, b, -0.28, 0.015, 0.092, 0x827f75)
          if (drive) {
            apron(batch, drive, a, b, p)
            continue
          }
          if (j % 13 === 5 && b - a > 1.12) {
            const startAt = (a + b) / 2 - 0.4
            strip(startAt, startAt + 0.8, -0.278, -0.015, 0.107, 0x2f3130)
            for (let t = 0; t < 8; t++)
              strip(startAt + t * 0.1, startAt + t * 0.1 + 0.048, -0.26, -0.033, 0.117, 0x555752)
          }
          // Graded verge lies under the mapped sidewalk network. Bound its
          // width at crossing streets and follow the same road sample spacing.
          const end = r.w < 8 ? 6.4 : 8.5
          const cuts = [0.94, 2.6, 4.6, end]
          const colors = [0x55583a, 0x59603a, 0x5c6138, 0x5d5c38]
          for (let m = 1; m < cuts.length; m++) {
            const l = cuts[m - 1],
              h = cuts[m]
            if (!clear(a, h) || !clear(b, h) || !clear((a + b) / 2, (l + h) / 2)) break
            const k = batch.pos.length / 3
            for (const along of [a, b]) {
              batch.vertex(...p(along, l, 0.006), colors[m - 1], start + along, 32 + l)
              batch.vertex(...p(along, h, 0.006), colors[m], start + along, 32 + h)
            }
            batch.idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
          }
        }
        const row = (along: number) => {
          const mouth = mouths.reduce(
            (scale, [lo, hi]) => Math.min(scale, Math.max(0, lo + 1 - along, along - hi + 1)),
            1
          )
          const blend = entries.reduce(
            (k, e) => Math.min(k, Math.abs(along - e.start) / 0.85, Math.abs(along - e.end) / 0.85),
            mouth
          )
          const add = (side: number, h: number, c: number) => {
            const low = fit ? 0.083 : 0.092 - (0.024 * side) / 1.8
            batch.vertex(...p(along, side, h > 0 ? low + (h - low) * blend : h), c, start + along, side)
          }
          add(0, -0.09, 0x48443c)
          add(0, 0.154, 0x9a968a)
          add(0.036, 0.177, 0xd5ccba)
          add(0.234, 0.178, 0xc8c1b5)
          add(0.264, 0.156, 0x827c71)
          const court = s<0&&r.name==='W CESAR CHAVEZ ST'&&r.p[0][1]===1213.3&&along>=40.44&&along<=69.24
          if(court){
            add(.27,.136,0xaba69c)
            add(.28,.117,0xbfb5a8)
            add(.29,.089,0xc5bfb3)
            add(.29,-.13,0x746c5e)
            return
          }
          // The strip behind the kerb runs out where a bay slants away from it.
          const near = lip ? open.reduce((n, [lo, hi]) => Math.min(n, Math.abs(along - lo), Math.abs(along - hi)), 1.2) / 1.2 : 1
          const reach = lip ? 0.3 + 0.35 * near : fit ? walkWidth(r, s, along) : 0
          // At the split the median curb has no full-width walk.
          // Keep the intermediate joints inside the narrow outer lip.
          add(section && westRoad(section) ? Math.min(0.94, 0.16 + 0.3 * reach) : lip ? 0.28 + 0.33 * near : 0.94, 0.141, 0xb8b2a5)
          if (fit) {
            add(section && westRoad(section) ? Math.max(0.34, reach * 0.6) : lip ? 0.29 + 0.34 * near : reach * 0.6, 0.111, 0xbfb5a8)
            add(reach, 0.089, 0xc5bfb3)
            // Close the outside face where the fitted sidewalk crosses
            // the recessed 10 m terrain on steep cross streets.
            const [x,,z]=p(along,reach,0)
            add(reach, upperSoil(x,z) ? -1.65 : -0.13, 0x746c5e)
          } else {
            const [x,,z]=p(along,.94,0)
            add(0.94,upperSoil(x,z)?-1.65:-.13,0x746c5e)
          }
        }
        const k = batch.pos.length / 3
        row(a)
        row(b)
        const width = fit ? 9 : 7
        for (let t = k; t < k + width - 1; t++) {
          const end = t + width
          if ((fit || r.name === 'CONGRESS AVE') && s > 0)
            batch.idx.push(t, end, t + 1, end, end + 1, t + 1)
          else batch.idx.push(t, t + 1, end, end, t + 1, end + 1)
        }
        // Close the end beside a bay.
        if (fit)
          for (const [at, from] of [
            [a, k],
            [b, k + width],
          ])
            if (open.some(([lo, hi]) => Math.abs(at - lo) < 1e-4 || Math.abs(at - hi) < 1e-4))
              for (let t = 1; t < width - 1; t++)
                batch.idx.push(from, from + t, from + t + 1, from, from + t + 1, from + t)
      }
    }
    start += d
  }
}
