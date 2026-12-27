import { overCreek } from './creekStreets'
import { westTenthBounds } from './westTenthRoad'
import { parkingSites, parkingPoint } from './parkingSites'
import sideLights from './data/sideLights.json'
import {sideIndex,sideRoads} from './sideStreets'
import gateway from './data/firstStreet.json'
import congressLamps from './data/congressLamps.json'
import { surveyNode } from './northStreets'
import layout from './data/secondStreet.json'
import { avenue, inAvenue } from './avenuePlan'
import { onBrick } from './avenueBays'
import { paving as fittedRoad } from './pavedEdges'
import { westSeventh } from './seventhStreet'
import { riverFor, riverAt } from './riverPlan'
import { riverLamps } from './riverSites'
import { onCreekRoad } from './creekSpans'
import { isFirst, firstAt } from './firstPlan'
import { firstLights, firstStreetLights } from './firstSites'
import { isDrive } from './southCongress'
import type { Road, World } from './world'
import { inLane } from './clearance'
import { meeting } from './seamStreets'
import { inDrive, socoLamp } from './southStreet'
import { quietStreet } from './southPlan'
import { socoRoad } from './socoPlan'
import { boulevard } from './trees'

export const bridgeFixtures = (r: Road) =>
  r.bridge != null && /^(S CONGRESS AVE|CONGRESS AVE|S 1ST ST|S LAMAR BLVD)$/.test(r.name ?? '')

// Shared deck stations, in metres along each mapped span. The cap hangs
// inward of its support. Use the same span and offsets for the light map.
export const bridgeLamp = { first: 18, spacing: 41, reach: 1.948 }

// An estimated light can land directly in a driveway even when its
// pole is several metres out from the door. Keep both the pole and
// its light pool at the same station clear of the full approach.
const drives = parkingSites.map(p=>({
  center: parkingPoint(p,p.gate,0), dx:p.dx, dz:p.dz, half:p.span/2 + .55
}))
function onApproach(x:number,z:number) {
  for(const {center,dx,dz,half} of drives) {
    const a=x-center[0], b=z-center[1]
    if(Math.abs(a)>10||Math.abs(b)>10) continue
    const depth=a*dx+b*dz
    if(depth>=-8 && depth<=.25 && Math.abs(a*dz-b*dx)<half) return true
  }
  return false
}

export function lampSites(
  world: World,
  road: Road,
  index: number,
  place: (a: number, b: number, side: number, reach: number) => void
) {
  const fits = meeting(road, index)
  if (fits) {
    // By the kerb, wherever the street has it. The park's own begin at its end.
    const put = place
    place = (a, b, side, reach) => fits.left(a) > 14 && put(a, fits.across(a, b), side, reach)
  }
  const deck = bridgeFixtures(road),
    half = road.w / 2
  if (road.foot || (!deck && half <= 4 && !boulevard(road))) return
  const [x, z] = road.p[index - 1],
    [endX, endZ] = road.p[index]
  const length = Math.hypot(endX - x, endZ - z)
  if (!deck && length <= 24) return
  const u = (endX - x) / length,
    v = (endZ - z) / length
  // No post stands in a creek beside a narrow bridge.
  const stand = place
  place = (a, b, side, reach) => overCreek(x + u * a + v * b, z + v * a - u * b, 2) || stand(a, b, side, reach)
  // Nor in a parking bay of upper Congress.
  const plain = place
  place = (a, b, side, reach) => {
    const [p, q] = inAvenue(x + u * a + v * b, z + v * a - u * b)
    if (p < -52 || p > -15 || q < 250 || q > 775) return plain(a, b, side, reach)
    const [X, Z] = avenue(...onBrick(p, q, world))
    plain((X - x) * u + (Z - z) * v, (X - x) * v - (Z - z) * u, side, reach)
  }
  const plan = riverFor(road)
  if (plan) {
    if (index !== 1 || road.name === 'S CONGRESS AVE') return
    for (const { s, d, reach } of riverLamps(plan)) {
      const side = Math.sign(d),
        pt = riverAt(plan, s, d - side * reach)
      const X = pt.x - x,
        Z = pt.z - z
      place(u * X + v * Z, v * X - u * Z + side * reach, side, reach)
    }
    return
  }
  if (isFirst(road)) {
    if (index !== 1) return
    // Project every real fixture once into the atlas callback's local
    // axes. The new alignment spans several old City road segments.
    for (const set of [firstLights, firstStreetLights]) {
      const reach = set === firstLights ? 1.3 : 3.15
      for (const { s, d, side } of set) {
        const p = firstAt(s),
          b = d - side * reach
        const X = p.x + p.dz * b - x,
          Z = p.z - p.dx * b - z
        place(u * X + v * Z, v * X - u * Z + side * reach, side, reach)
      }
    }
    return
  }
  const fit = fittedRoad(road)
  function estimated(a:number,b:number,side:number,reach:number) {
    if(!onApproach(x+u*a+v*b,z+v*a-u*b))return place(a,b,side,reach)
    for(let d=.5;d<=7;d+=.5)for(const t of [a+d,a-d]){
      if(t<6||t>length-6)continue
      if(section?.entries.some(([s,l,r])=>s===side && t>l-1 && t<r+1))continue
      const offset=fit?fit.offset(t,side*(half+.58)):b
      const X=x+u*t+v*offset,Z=z+v*t-u*offset
      if(onApproach(X,Z)||inLane(world,X,Z,road)||isDrive(X,Z,.43))continue
      if(world.trees?.some(([a,b])=>(X-a)**2+(Z-b)**2<2.25))continue
      return place(t,offset,side,reach)
    }
  }
  const section=sideRoads[sideIndex(road)-16]
  if(fit&&section){
    // Fitted banner supports and estimates in the gaps. Keep the lanes,
    // inset loading bays and narrow south sidewalk of East Fourth clear.
    for(const [id,side,s,mapped] of sideLights){
      if(id!==section.id)continue
      const emit=mapped?place:estimated
      // The light at San Antonio stands back by the walk, on a long arm.
      if(id===972&&s===9.04){place(s,fit.offset(s,side*(half+3.1)),side,3.5);continue}
      emit(s,fit.offset(s,side*(half+.68)),side,section.bike?2.18:1.93)
    }
    return
  }
  // The banner inventory identifies an equipped subset of the
  // lampposts. Remaining supports use estimated sidewalk spacing.
  if (index === 1 && road.name === 'CONGRESS AVE' && !deck) {
    const start = surveyNode(road.p[0])[1]
    const sites: Record<string, number[][]> = congressLamps
    const block = start===1255.5?[...gateway.lampWest,...gateway.lampEast]:start === 1151.4 ? [...layout.lampWest, ...layout.lampEast] : sites[start]
    if (block) {
      for (const [a, b] of block) {
        const [X, Z] = avenue(a, b)
        const d = (X - x) * v - (Z - z) * u
        place((X - x) * u + (Z - z) * v, d, Math.sign(d), start === 1151.4 ? 1.96 : 1.9)
      }
      return
    }
  }
  if (fit) {
    for (const stop of [12, 44, 76, 108]) {
      for (const side of [-1, 1]) {
        if (stop >= length - 8) continue
        // No separate pavement between the north projection and the City road.
        if (road.name === 'E 7TH ST' && side === 1 && stop === 44) continue
        let a = westSeventh(road) && stop === 108 && side === 1 ? 100 : stop
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 778.1 && side === 1 && stop === 44) a = 53
        if (road.name === 'E 6TH ST' && side === 1 && stop === 108) a = 111
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 881 && side === 1 && stop === 12) a = 15.1
        // Keep supports away from mapped alley and garage flares.
        if (road.name === 'E 6TH ST' && side === -1 && stop === 44) a = 27.6
        if (road.name === 'COLORADO ST' && road.p[0][1] === 801 && stop === 44) a = side < 0 ? 42.42 : 36
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 881 && stop === 44) a = 34
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 983.2 && stop === 76 && side > 0) a = 73.6
        if (road.name === 'COLORADO ST' && road.p[0][1] === 901.8 && stop === 12 && side < 0) a = 13.78
        if (road.name === 'W 5TH ST' && side === 1 && stop === 44) a = 89
        if (road.name === 'W 4TH ST' && stop === 44 && side < 0) a = 51
        if (road.name === 'E 4TH ST' && stop === 76) a = 78.21
        if (road.name === 'E 4TH ST' && side === 1 && stop === 44) a = 40.2
        if (road.name === 'E 5TH ST' && stop === 76) a = 79.1
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 1089.5 && stop === 76 && side > 0) a = 70.12
        if (road.name === 'COLORADO ST' && road.p[0][1] === 1009.1) {
          if (stop === 44 && side > 0) a = 34.25
          if (stop === 76 && side < 0) a = 77.3
        }
        // 2017 class 5/6 gaps beside the garage drives and parking cuts.
        // Place supports behind the curb, with the head over the traffic side.
        if (road.name === 'COLORADO ST' && road.p[0][1] === 1111.2) {
          if (stop === 44) a = 42.13
          if (stop === 76) a = 67.97
        }
        if (road.name === 'BRAZOS ST' && road.p[0][1] === 1192.8) {
          if (stop === 44) a = side === 1 ? 40.6 : 37.12
          if (stop === 76 && side === 1) a = 79.84
        }
        if (road.name === 'W 2ND ST' && road.p[0][1] === 1151.4) {
          if (stop === 44) a = 52.4
          if (stop === 76) a = 85.74
          if (stop === 108) a = 119
        }
        if (road.name === 'E 2ND ST' && road.p[0][1] === 1151.4) {
          if (stop === 44) a = 48
          if (stop === 76) a = side === 1 ? 87.12 : 72
          if (stop === 108) a = 106.2
        }
        if (road.name === 'W 3RD ST' && stop === 12) a = 15.51
        if (road.name === 'W 3RD ST' && stop === 44 && side < 0) a = 39.2
        if (road.name === 'E 3RD ST' && stop === 12) a = 16.2
        if (road.name === 'E 3RD ST' && stop === 76) a = 79.74
        if (road.name === 'W 3RD ST' && side > 0) {
          // Stay between wells 1116–1117, clear of the lot entrance.
          if (stop === 44) a = 45.56
          if (stop === 76) a = 78.46
          if (stop === 108) a = 105.48
        }
        // Keep the standards between the curb returns, clear of the
        // loading lanes, alley and tree wells on the last block.
        if (z===1255.5 && road.name==='E CESAR CHAVEZ ST' && side<0 && stop===44) a=46.3
        if (z===1255.5 && road.name==='W CESAR CHAVEZ ST' && side<0 && stop===76) a=83.4
        if (z===1294.6 && road.name==='BRAZOS ST'){
          if (stop===76) a=81.34
          if (stop===44 && side<0) a=28.92
        }
        if (z===1213.3 && road.name==='COLORADO ST' && side>0 && stop===76) a=83.43
        if(z===1255.5 && road.name==='W CESAR CHAVEZ ST' && side>0 && stop<108){
          const [X,Z]=avenue(stop===44?-85.73:-117.7,stop===44?1342.8:1341.43)
          if(stop!==12)place((X-x)*u+(Z-z)*v,(X-x)*v-(Z-z)*u,side,2)
          continue
        }
        if(stop===12){
          if(road.name==="COLORADO ST"&&z===1009.1&&side>0)a=16.7
          if(road.name==="BRAZOS ST"&&z===881&&side<0)a=16.4
          if(road.name==="COLORADO ST"&&z===801&&side>0)a=16.5
        }
        const b = fit.offset(a, side * (half + 0.58))
        // Short lantern standards face the historic Sixth Street hotel.
        const lantern =
          side === 1 &&
          ((road.name === 'BRAZOS ST' && road.p[0][1] === 778.1 && a < 60) ||
            (road.name === 'E 6TH ST' && a >= 76))
        if (!inLane(world, x + u * a + v * b, z + v * a - u * b, road)) estimated(a, b, side, lantern ? 0 : 2)
      }
    }
    return
  }
  const circle = westTenthBounds(road)
  const soco = socoRoad(road),
    quiet = quietStreet(road)
  for (let a = deck ? bridgeLamp.first : 12; a < length; a += deck ? bridgeLamp.spacing : 32) {
    if (circle && (a < circle.start || a > circle.end)) continue
    for (const side of [-1, 1]) {
      if (quiet && (side > 0 || a % 64 > 32)) continue
      let b = side * (deck ? half : half + 0.58)
      if (soco) b = side * socoLamp(x + u * a + v * b, z + v * a - u * b)
      const X = x + u * a + v * b,
        Z = z + v * a - u * b
      if (road.name === 'W RIVERSIDE DR' && onCreekRoad(X, Z)) continue
      if (!deck && (inLane(world, X, Z, road) || isDrive(X, Z, 0.43) || (soco && inDrive(X, Z)))) continue
      // Short campus lanterns light the pavement directly below them.
      const campus =
        (road.name === 'W 21ST ST' ||
          road.name === 'UNIVERSITY AVE' ||
          road.name === 'WHITIS AVE' ||
          road.name === 'W 20TH ST') &&
        X >= -99 &&
        X <= 58 &&
        Z >= -1019 &&
        Z <= -853
      if (deck) place(a, b, side, bridgeLamp.reach)
      else estimated(a, b, side, campus ? 0 : 2)
    }
  }
}
