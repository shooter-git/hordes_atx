import { peaseTrees } from './peaseTrees'
import {westChord,sideIndex,sideRoads,sidePaint,countyPaint,busLane,busStencil} from './sideStreets'
import { avenue, inAvenue, eighthTree, fourthTree, thirdTree, secondTree, gatewayTree,oldGatewayTree,sideTree,retiredTree } from './avenuePlan'
import { paving as fittedRoad } from './pavedEdges'
import { inLane } from './clearance'
import type { Batch, V } from './mesh'
import type { Road, Point, World } from './world'

// Previously clipped City points that now clear the measured road edge.
// On the north side of W Sixth the inventory falls within the old roadway.
// Keep the spacing and seat the trunks in the nearest strip of pavement.
const restored: [Point, Point?][] = [
  [[-484.8, 992.3]],
  [[-483.1, 985.7]],
  [[-480.7, 979.3]],
  [[-474.8, 961]],
  // Leave tree 4943 and 5000 out of the two active garage drives.
  [[-331.2, 889.7]],
  [[-324.8, 867.7]],
  [[-447.3, 876.1]],
  [[-258.3, 960.9]],
  [[-166, 824.7]],
  [[-310.7, 824.2]],
  [[-308.6, 816.5]],
  [[-193.4, 753.6]],
  [[-154.6, 765]],
  [[-288.8, 723]],
  [[-299.8, 719]],
  [[-261.8, 634.7]],
  [[-226.7, 647]],
  [[-344.3, 706.1], avenue(-115.6, 775.52)],
  [[-351.4, 704.4], avenue(-122.88, 775.48)],
  [[-361.3, 700.5], avenue(-133.49, 775.38)],
  [[-370.6, 697.6], avenue(-143.23, 775.32)],
]

// The junction center shifts with the curb line. All adjoining display
// segments share the same endpoint. Preserve the original signal key.
const junctions: [Point, Point][] = [
  [[-139.5, 320.9], avenue(-33.05, 348)],
  [[-107.1, 216.1], avenue(-32.9, 238.3)],
]
const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1]
export const surveyNode = (p: Point) => junctions.find(([, to]) => same(p, to))?.[0] ?? p
const display = (p: Point) => junctions.find(([from]) => same(p, from))?.[1] ?? p

export function crossStreet(r: Road) {
  if (r.p.length !== 2 || r.bridge != null || r.foot) return 0
  const side=sideIndex(r)
  if(side)return side
  const start = surveyNode(r.p[0])
  if(same(start,[-440.1,1255.5])&&/^[WE] CESAR CHAVEZ ST$/.test(r.name??''))return 15
  if((same(start,[-564.1,1213.3])&&r.name==='COLORADO ST')||(same(start,[-309.2,1294.6])&&r.name==='BRAZOS ST'))return 3
  if (same(start, [-404.4, 1151.4]) && /^[WE] 2ND ST$/.test(r.name ?? '')) return 14
  if (
    (same(start, [-530.9, 1111.2]) && r.name === 'COLORADO ST') ||
    (same(start, [-276.1, 1192.8]) && r.name === 'BRAZOS ST')
  )
    return 3
  if (same(start, [-372.8, 1049.2]) && /^[WE] 3RD ST$/.test(r.name ?? '')) return 13
  if (
    (same(start, [-496.8, 1009.1]) && r.name === 'COLORADO ST') ||
    (same(start, [-241.8, 1089.5]) && r.name === 'BRAZOS ST')
  )
    return 3
  if (same(start, [-337.1, 941.7]) && /^[WE] 4TH ST$/.test(r.name ?? '')) return 12
  if (
    (same(start, [-463.6, 901.8]) && r.name === 'COLORADO ST') ||
    (same(start, [-207.6, 983.2]) && r.name === 'BRAZOS ST')
  )
    return 3
  if (same(start, [-305.8, 840.8]) && /^[WE] 5TH ST$/.test(r.name ?? '')) return 5
  if (same(start, [-430.7, 801]) && r.name === 'COLORADO ST') return 3
  if (same(start, [-177.5, 881]) && r.name === 'BRAZOS ST') return 4
  if (same(start, [-271.3, 735.7]) && /^[WE] 6TH ST$/.test(r.name ?? '')) return 6
  if (r.name === 'BRAZOS ST' && fittedRoad(r)) return 1
  if (r.name === 'COLORADO ST' && fittedRoad(r)) return 2
  if (same(start, [-238.5, 635.7]) && /^[WE] 7TH ST$/.test(r.name ?? '')) return 7
  if (same(start, [-204.1, 531.5]) && /^[WE] 8TH ST$/.test(r.name ?? '')) return 8
  if (r.name === 'W 11TH ST' && same(start, [-231.8, 176.8])) return 11
  if (r.name === 'E 11TH ST' && same(start, [24.2, 259.1])) return 11
  if (same(start, [-169.6, 426.4]) && /^[WE] 9TH ST$/.test(r.name ?? '')) return 9
  if (same(start, junctions[0][0]) && /^[WE] 10TH ST$/.test(r.name ?? '')) return 10
  if (same(start, junctions[1][0]) && /^[WE] 11TH ST$/.test(r.name ?? '')) return 11
  return 0
}

export function northStreets(w: World, source: World) {
  if (!w.roads.some((r) => crossStreet(r) === 11)) return w
  const affected: Road[] = []
  const roads = w.roads.map((road) => {
    // The City routes trace two separate carriageways around a median.
    // A full 16 m of asphalt on each one buried the sidewalk and bank
    // and removed the line of trees along the south curb.
    if (road.name === 'W 12TH ST' && road.p.length===4 && same(road.p[0],[-397.7,-17.6]) && same(road.p[3],[-501.4,-50.8])) {
      const south = road.p[1][1] > -20
      const copy = { ...road, w:south?8.55:8.37,
        p:[road.p[0],avenue(-397,south?109:96.3),avenue(-481,south?108.3:95.38),road.p[3]] }
      affected.push(copy)
      return copy
    }
    // West of San Antonio the refuge narrows to a metre near Nueces.
    // Keep the two original junction keys and follow each travel lane.
    if (road.name === 'W 12TH ST' && road.p.length===4 && same(road.p[0],[-501.4,-50.8]) && same(road.p[3],[-604.2,-85.5])) {
      const south = road.p[1][1] > -53
      const copy = { ...road, w:south?8.28:8.72,
        p:[road.p[0],avenue(-504,south?107.82:94.98),avenue(-590,south?107.21:94.40),road.p[3]] }
      affected.push(copy)
      return copy
    }
    // Two tapered turn pockets on block 0192 meet a common graph
    // junction at each end. Preserve the outer curb on the straight runs.
    if (road.name === 'W 12TH ST' && road.p.length===4 && same(road.p[0],[-604.2,-85.5]) && same(road.p[3],[-708.4,-118.6])) {
      const south = road.p[1][1] > -88
      const copy = { ...road, w:south?8.04:8.28,
        p:[road.p[0],avenue(-610,south?107.15:93.80),avenue(-699,south?106.17:93.31),road.p[3]] }
      affected.push(copy)
      return copy
    }
    // West of Rio Grande the north carriageway narrows beside the
    // curb extension. The parking strip widens again at the median bend.
    if (road.name === 'W 12TH ST' && road.p.length===4 && same(road.p[0],[-708.4,-118.6]) && same(road.p[3],[-811.7,-151.4])) {
      const south = road.p[1][1] > -120
      const copy = { ...road, w:south?6.12:4.97,
        p:[road.p[0],avenue(-719,south?104.09:94.26),avenue(-805,south?105.64:93.84),road.p[3]] }
      affected.push(copy)
      return copy
    }
    const r = westChord(road)
    if (r !== road) affected.push(r)
    const n = crossStreet(r)
    if (n>=16 && r.w !== sideRoads[n-16].width*2) {
      const copy={ ...r, w: sideRoads[n-16].width*2 }
      affected.push(copy)
      return copy
    }
    // Seventh has a display taper. Keep the City keys, walks and trees intact.
    if ((n < 9 || n >= 12) && !r.p.some((p) => p !== display(p))) return r
    const copy = {
      ...r,
      p: r.p.map(display),
      w: n === 9 ? 15 : n === 10 ? 15.8 : n === 11 ? (same(r.p[0], [-231.8, 176.8]) ? 15.8 : 20.5) : r.w,
    }
    affected.push(copy)
    return copy
  })
  const result = { ...w, roads }
  const changed = { ...w, roads: affected }
  if (w.trees && source.trees) {
    // Four old canopy centres fall inside occupied buildings along West Twelfth.
    // Retain the trees rooted in the open court on San Antonio.
    const trees = w.trees.filter((p) => !same(p,[-691.1,-94.2]) && !same(p,[-685.2,-0.3]) && !same(p,[-606.3,-27.9]) && !same(p,[-596.7,-41.7]) && !retiredTree(p)&&!oldGatewayTree(p)&&!inLane(changed, ...p))
    const kept = new Set(trees)
    // Restore rejected stations seated in sidewalk openings. Apply offsets before sign, lamp and
    // furniture clearance so they all see the same tree positions.
    for (const p of source.trees)
      if (!kept.has(p) && (eighthTree(p) || fourthTree(p) || thirdTree(p) || secondTree(p)||gatewayTree(p)||sideTree(p))) {
        kept.add(p)
        trees.push(p)
      }
    for (const p of source.trees) {
      if (kept.has(p) || p[0] < -190 || p[0] > -100 || p[1] < 215 || p[1] > 420) continue
      const u = p[0] * Math.cos(0.306) + p[1] * Math.sin(0.306)
      if (
        u > -48 &&
        u < -42 &&
        !inLane(result, ...p) &&
        !trees.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.65)
      )
        trees.push(p)
    }
    for (const p of source.trees) {
      const [u,v]=inAvenue(...p)
      if(((u> -699 && u< -612 && v>111.3 && v<116) || (u< -429 && u> -482 && v>113 && v<115) || (u> -590 && u< -503 && v>112.25 && v<116)) && !kept.has(p) && !inLane(result,...p)) trees.push(p)
    }
    for (const [original, moved] of restored) {
      const sourcePoint = source.trees.find((p) => same(p, original))
      if (!sourcePoint || kept.has(sourcePoint)) continue
      const point = moved ?? sourcePoint
      if (!inLane(result, ...point)) trees.push(point)
    }
    // Seat the W 11th tree beside the curb cut of lot 640276.
    // Two pairs of duplicate stem records along Rio Grande, one coincident.
    const stem = trees.find(p=>same(p,[-710,-84.7]))
    result.trees = trees.filter(p=>!same(p,[-714,-69.4]) && (!same(p,[-710,-84.7]) || p===stem)).map((p) => same(p,[-585,56.1]) ? avenue(-538.64,228.66) : sideTree(p) ?? eighthTree(p) ?? fourthTree(p) ?? thirdTree(p) ?? secondTree(p) ?? gatewayTree(p) ?? p)
    if (w.buildings.some(b=>b.id==='622559')) result.trees = peaseTrees(result.trees,result)
  }
  // Only trim walks against the changed sections. Shorten perpendicular
  // curb returns up to the first point that clears both road edges.
  if (w.sidewalks)
    result.sidewalks = w.sidewalks.flatMap((r) => {
      const near = (p: Point) => inLane(changed, ...p)
      if (!r.p.some(near)) return [r]
      const segments: Road[] = []
      for (let j = 1; j < r.p.length; j++) {
        const [x, z] = r.p[j - 1],
          [a, b] = r.p[j]
        const n = Math.ceil(Math.hypot(a - x, b - z) / 0.25)
        let first: Point | undefined, last: Point | undefined
        for (let i = 0; i <= n && n; i++) {
          const p: Point = [x + ((a - x) * i) / n, z + ((b - z) * i) / n]
          if (!near(p)) {
            first ??= p
            last = p
            if (i < n) continue
          }
          if (first && last && Math.hypot(last[0] - first[0], last[1] - first[1]) > 0.49)
            segments.push({ ...r, p: [first, last] })
          first = last = undefined
        }
      }
      return segments
    })
  return result
}

// The two chords west of West Avenue form one three-lane, westbound
// exit. The next block east uses the surveyed four-lane profile.
export function westSixthExit(r: Road) {
  return r.name === 'W 6TH ST' && !r.foot && r.p.length === 3 && same(r.p[0], [-1019.1, 488.1])
}

// Seventh and Ninth run east, Eighth and Tenth west. City chords start at Congress.
// The sign is positive when the lane travels away from the avenue.
export function direction(r: Road) {
  if (westSixthExit(r)) return 1
  const street = crossStreet(r)
  if(street>=16)return sideRoads[street-16].direction
  if (street === 1) return 1
  if (street < 5 || street >= 11) return 0
  return (street % 2 ? 1 : -1) * (r.name?.startsWith('E ') ? 1 : -1)
}

// Pitch between traffic lanes. The space outside the edge stripes remains
// unmarked, and the asphalt wear follows the same offsets as the paint.
export function crossSection(n: number, road: Road) {
  if(n>=16){const {lanes,span}=sideRoads[n-16];return {lanes,span}}
  if(n===15)return {lanes:6,span:2.54}
  if (n === 14) return { lanes: 2, span: 3.08 }
  if (n === 13) return { lanes: 2, span: 2.95 }
  if (n === 12) return { lanes: 3, span: 3 }
  if (n === 3) return { lanes: 2, span: 3.2 }
  if (n === 4) return { lanes: 3, span: 3.2 }
  if (n === 5) return road.name === 'W 5TH ST' ? { lanes: 4, span: 3 } : { lanes: 3, span: 3.1 }
  if (n === 1) return { lanes: 2, span: 3.2 }
  if (n === 2) return { lanes: 3, span: 3.2 }
  if (n === 6) return { lanes: 4, span: 3 }
  if (n === 7) return { lanes: 4, span: road.name === 'E 7TH ST' ? 3.06 : 3.12 }
  if (n === 8 && road.name === 'W 8TH ST') return { lanes: 2, span: 3.35 }
  if (n === 8 || n === 9) return { lanes: 3, span: 3.1 }
  if (n === 10) return { lanes: 2, span: 3.35 }
  return { lanes: 4, span: 2.92 }
}

// Both Fourth approaches gain a second inbound lane near Congress.
// OSM 1583020212 and 1583020213 end at different stations.
export const fourthPocket = (r: Road, s: number) =>
  Math.max(0, Math.min(1, ((r.name === 'W 4TH ST' ? 57 : 59.65) - s) / 10))

export function crossPaint(
  r: Road,
  g: Batch,
  ground: (x: number, z: number) => number,
  first: number,
  last: number
) {
  const n = crossStreet(r)
  if (!n) return
  const [[x, z], [a, b]] = r.p
  const length = Math.hypot(a - x, b - z),
    u = (a - x) / length,
    v = (b - z) / length
  const fitted = fittedRoad(r)
  function point(s: number, d: number): V {
    if (fitted) d = fitted.offset(s, d)
    const px = x + u * s + v * d,
      pz = z + v * s - u * d
    return [px, ground(px, pz) + 0.111, pz]
  }
  const white = 0xdddcd2
  function mark(from: number, d: number, to: number, e: number, w = 0.115, color = white) {
    const f = w / (2 * Math.hypot(to - from, e - d)),
      ds = (e - d) * f,
      dd = (from - to) * f
    g.quad(
      point(from - ds, d - dd),
      point(from + ds, d + dd),
      point(to + ds, e + dd),
      point(to - ds, e - dd),
      color
    )
  }
  const { lanes, span } = crossSection(n, r)
  const limits = n >= 16 && countyPaint(sideRoads[n - 16], mark, first, last)
  if (limits) {
    first = limits.first
    last = limits.last
  }
  const bus=busLane(n,first,last)
  if(bus)busStencil(bus,mark)
  const steps = Math.ceil((last - first) / 3.5),
    step = (last - first) / steps
  for (let j = 0; j < steps; j++) {
    const start = first + j * step,
      end = start + step
    if(n>=16 && sideRoads[n-16].id!==667){sidePaint(sideRoads[n-16],mark,start,end,j%2===1);continue}
    // From Colorado eastward the two through lanes fan out with
    // the extra turn pockets. The slip itself runs past the island.
    if(n===15&&r.name==='W CESAR CHAVEZ ST'){
      const fraction=(s:number)=>Math.max(0,Math.min(1,(108-s)/37))
      const change=(s:number)=>-span*fraction(s)
      const line=(k:number,s:number)=>span*k+change(s)
      for(const side of [-1,1]){
        mark(start,change(start)+side*.11,end,change(end)+side*.11,.105,0xd5a345)
        if(j%2===1)mark(start+.19,line(side,start+.19),end-.31,line(side,end-.31))
      }
      mark(start,line(-2,start),end,line(-2,end))
      if(start>105)mark(start,span*2,end,span*2)
      if(j%2===1&&end<92)mark(start+.19,line(2,start+.19),end-.31,line(2,end-.31))
      if(j%2===1&&end<73)mark(start+.19,line(3,start+.19),end-.31,line(3,end-.31))
      continue
    }
    if (n === 13 || n === 14) {
      for (const side of [-1, 1]) {
        mark(start, side * 0.11, end, side * 0.11, 0.11, 0xd5a345)
        mark(start, side * span, end, side * span)
      }
      continue
    }
    if (n === 12) {
      const shift = (s: number) => 1.5 * fourthPocket(r, s)
      for (const d of [-0.11, 0.11]) mark(start, d - shift(start), end, d - shift(end), 0.105, 0xd5a345)
      if (j % 2 === 1 && shift(end) === 1.5) mark(start + 0.19, 1.5, end - 0.31, 1.5)
      for (const d of [-1, 1]) mark(start, d * (span + shift(start)), end, d * (span + shift(end)))
      continue
    }
    // The northbound approach to Sixth gains a lane at v810.57.
    // Open it out on the east side while the opposing lane continues.
    if (n === 4 || sideRoads[n-16]?.id===667) {
      const taper = (s: number) => Math.max(0, Math.min(1, (s - (length - 37)) / 11))
      const divider = (s: number) => 1.6 * taper(s)
      for (const side of [-0.11, 0.11])
        mark(start, divider(start) + side, end, divider(end) + side, 0.105, 0xd5a345)
      if (j % 2 === 1 && taper(start) === 1) mark(start + 0.19, -1.6, end - 0.31, -1.6)
      for (const side of [-1, 1])
        mark(start, side * (span + divider(start)), end, side * (span + divider(end)))
      continue
    }
    for (let k = 1; k < lanes; k++) {
      const d = span * (k - lanes / 2)
      if ((n===15&&k===3) || n === 3 || (n === 11 && k === 2) || (n === 2 && k === 1))
        for (const side of [-0.11, 0.11]) mark(start, d + side, end, d + side, 0.105, 0xd5a345)
      else if (j % 2 === 1) mark(start + 0.19, d, end - 0.31, d)
    }
    for (const side of [-1, 1]) {
      const edge = (side * lanes * span) / 2
      mark(start, edge, end, edge)
      if (n === 11) mark(start, edge + side * 1.8, end, edge + side * 1.8)
    }
  }
  if ((n >= 2 && n <= 4) || (n > 8 && n !== 12) || last - first < 15) return
  // Lane order is left to right as seen by traffic. OSM turn:lanes on the
  // final approaches to Congress and Colorado constrain the Eighth arrows.
  const dir = n === 12 ? -1 : direction(r)
  const station = dir === 1 ? last - 9 : first + 9
  const through: Point[] = [
    [1.95, 0],
    [0.39, -0.57],
    [0.68, -0.13],
  ]
  const left: Point[] = [
    [-0.58, 0.13],
    [-0.58, 0.68],
    [-1, 0.57],
    [-0.44, 1.25],
    [0.1, 0.57],
    [-0.29, 0.68],
    [-0.29, 0.13],
  ]
  const right: Point[] = [
    [-2.28, 0.13],
    [0.55, 0.13],
    [0.55, -0.64],
    [1.24, -0.46],
    [0.4, -1.25],
    [-0.45, -0.46],
    [0.26, -0.64],
    [0.26, -0.13],
    [-2.28, -0.13],
  ]
  const onlyLeft: Point[] = [
    [-2.28, -0.13],
    [0.58, -0.13],
    [0.58, 0.57],
    [1.04, 0.46],
    [0.44, 1.25],
    [-0.16, 0.46],
    [0.3, 0.57],
    [0.3, 0.13],
    [-2.28, 0.13],
  ]
  for (let i = 0; i < lanes; i++) {
    if (n === 12 && i === 0) continue
    const center = span * ((lanes - 1) / 2 - i)
    const east = r.name === 'E 4TH ST'
    const shape: Point[] =
      (n === 5 && i === 0) || (n === 12 && east && i === 1)
        ? onlyLeft
        : (n === 8 && lanes === 3 && i === 2) || (n === 12 && !east && i === 2)
          ? right
          : [
              ...through,
              [-2.28, -0.13],
              [-2.28, 0.13],
              ...((n === 8 && i === 0) || (n === 12 && !east && i === 1) ? left : []),
              [0.68, 0.13],
              [0.39, 0.57],
            ]
    if (((n === 12 && east) || (n === 5 && lanes === 3)) && i === 2)
      shape.splice(
        through.length,
        0,
        ...left
          .slice()
          .reverse()
          .map(([x, z]): Point => [x, -z])
      )
    const start = g.pos.length
    const vertices = shape.map(([s, d]) => point(station + dir * s, dir * (center + d)))
    g.cap(
      vertices.map(([x, , z]) => [x, z]),
      0,
      white
    )
    for (let k = 0; k < vertices.length; k++) g.pos[start + 3 * k + 1] = vertices[k][1]
  }
}
