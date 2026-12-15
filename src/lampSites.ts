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
import { boulevard } from './trees'

export const bridgeFixtures = (r: Road) =>
  r.bridge != null && /^(S CONGRESS AVE|CONGRESS AVE|S 1ST ST|S LAMAR BLVD)$/.test(r.name ?? '')

// Shared deck stations, in metres along each mapped span. The cap hangs
// inward of its support. Use the same span and offsets for the light map.
export const bridgeLamp = { first: 18, spacing: 41, reach: 1.948 }

export function lampSites(
  world: World,
  road: Road,
  index: number,
  place: (a: number, b: number, side: number, reach: number) => void
) {
  const deck = bridgeFixtures(road),
    half = road.w / 2
  if (road.foot || (!deck && half <= 4 && !boulevard(road))) return
  const [x, z] = road.p[index - 1],
    [endX, endZ] = road.p[index]
  const length = Math.hypot(endX - x, endZ - z)
  if (!deck && length <= 24) return
  const u = (endX - x) / length,
    v = (endZ - z) / length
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
  // Use fitted curb offsets for both render and light pool. Move the pole
  // at the transit stop eight metres east to clear both canopies.
  const fit = fittedRoad(road)
  if (fit && road.name === 'CONGRESS AVE') {
    // Four candidates on the west walk, inferred from the 2017 flight.
    // Match their cadence across the street. Leave the corner landing open.
    if (road.p[0][1] === 1049.2) {
      // Approximate 28 m cadence in the 2017 returns west of Congress.
      // Keep the east supports in the same sidewalk strip, off the patio.
      for (const [a, b] of [
        [14.4, 2.32],
        [42.75, 1.85],
        [69.87, 1.98],
        [99.15, 2.31],
      ])
        place(a, fit.offset(a, half + b), 1, 1.9)
      for (const a of [14.1, 42.45, 77.1, 97.86]) place(a, fit.offset(a, -half - 1.02), -1, 1.9)
      return
    }
    const lower = road.p[0][1] === 941.7
    for (const a of lower ? [10.0, 37.6, 67.37, 94.35] : [13, 41, 68.5, 97])
      for (const side of [-1, 1]) {
        const b = fit.offset(a, side * (half + (side > 0 ? 2.36 : 1.65)))
        place(a, b, side, 1.9)
      }
    return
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
        const b = fit.offset(a, side * (half + 0.58))
        // Short lantern standards face the historic Sixth Street hotel.
        const lantern =
          side === 1 &&
          ((road.name === 'BRAZOS ST' && road.p[0][1] === 778.1 && a < 60) ||
            (road.name === 'E 6TH ST' && a >= 76))
        if (!inLane(world, x + u * a + v * b, z + v * a - u * b, road)) place(a, b, side, lantern ? 0 : 2)
      }
    }
    return
  }
  for (let a = deck ? bridgeLamp.first : 12; a < length; a += deck ? bridgeLamp.spacing : 32) {
    for (const side of [-1, 1]) {
      const b = side * (deck ? half : half + 0.58)
      const X = x + u * a + v * b,
        Z = z + v * a - u * b
      if (road.name === 'W RIVERSIDE DR' && onCreekRoad(X, Z)) continue
      if (!deck && (inLane(world, X, Z, road) || isDrive(X, Z, 0.43))) continue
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
      place(a, b, side, deck ? bridgeLamp.reach : campus ? 0 : 2)
    }
  }
}
