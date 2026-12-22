import type { Batch, V } from './mesh'
import {
  flightFar,
  flightNear,
  flightRise,
  garagePoint,
  padY,
  riser,
  stairBase,
  stairFlights,
  stairPost,
  stairSides,
  stairSlot,
  stairSteps,
  stairWell,
  storey,
} from './garagePlan'

const tread = 0xc8bba6,
  face = 0xb0a28a,
  under = 0x8f8573,
  green = 0x2c6a49,
  slab = 0.24
const at = (u: number, v: number, y: number): V => {
  const [x, z] = garagePoint(u, v)
  return [x, y, z]
}

// The northeast stair as the street sees it: two half flights a storey, side
// by side and hard against the walls, with sawtooth edges, landings between
// them and green metal rails. garagePlan.ts gives the same surfaces to feet.
export function garageStair(g: Batch, near: boolean) {
  const { a, b } = stairSides
  const box = (c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, y), w, h, d, -0.312)
  const landing = (n: number, s: number, y: number) =>
    box(tread, (a + b) / 2, (n + s) / 2, y - slab / 2, b - a, s - n, slab)
  // One half flight between u0 and u1. It climbs from v0 to v1.
  const flight = (u0: number, u1: number, v0: number, v1: number, y: number) => {
    const p = (u: number, t: number, h: number) => at(u, v0 + (v1 - v0) * t, y + h)
    const mid = (t: number) => riser * (0.5 + t * stairSteps)
    // The slab's straight soffit, from the lower landing to the upper one.
    const low = (t: number) => mid(t) - 0.3
    const quad = (c: number, k: [number, number, number][]) =>
      g.quad(p(...k[0]), p(...k[1]), p(...k[2]), p(...k[3]), c)
    quad(under, [
      [u0, 0, low(0)],
      [u1, 0, low(0)],
      [u1, 1, low(1)],
      [u0, 1, low(1)],
    ])
    if (!near) {
      quad(tread, [
        [u0, 0, mid(0)],
        [u1, 0, mid(0)],
        [u1, 1, mid(1)],
        [u0, 1, mid(1)],
      ])
      for (const u of [u0, u1])
        quad(face, [
          [u, 0, low(0)],
          [u, 1, low(1)],
          [u, 1, mid(1)],
          [u, 0, mid(0)],
        ])
      return
    }
    for (let j = 0; j <= stairSteps; j++) {
      const t = j / stairSteps,
        T = (j + 1) / stairSteps,
        h = riser * j,
        H = h + riser
      quad(face, [
        [u0, t, h],
        [u1, t, h],
        [u1, t, H],
        [u0, t, H],
      ])
      if (j === stairSteps) break
      quad(tread, [
        [u0, t, H],
        [u1, t, H],
        [u1, T, H],
        [u0, T, H],
      ])
      for (const u of [u0, u1])
        quad(face, [
          [u, t, low(t)],
          [u, T, low(T)],
          [u, T, H],
          [u, t, H],
        ])
    }
  }
  // A handrail and a lower rail along the slot side of a flight.
  const rail = (u: number, v0: number, v1: number, y: number) => {
    const p = (t: number, h: number) => at(u, v0 + (v1 - v0) * t, y + riser * (0.5 + t * stairSteps) + h)
    for (const h of [0.94, 0.5])
      for (const w of [0.02, -0.02]) {
        const q = (t: number, k: number) => {
          const [x, Y, z] = p(t, h + k * 0.022)
          const [X, Z] = garagePoint(w, 0),
            [ox, oz] = garagePoint(0, 0)
          return [x + X - ox, Y, z + Z - oz] as V
        }
        g.quad(q(0, -1), q(1, -1), q(1, 1), q(0, 1), green)
      }
    for (const t of [0.02, 0.34, 0.66, 0.98]) {
      const v = v0 + (v1 - v0) * t
      box(green, u, v, y + riser * (0.5 + t * stairSteps) + 0.45, 0.035, 0.035, 0.98)
    }
  }
  const slot = (stairSlot.a + stairSlot.b) / 2
  for (let i = 0; i <= stairFlights; i++) {
    const y = stairBase + storey * i
    // The San Antonio deck carries the foot of the stair.
    if (i) landing(flightNear, stairWell.s, y)
    if (i === stairFlights) break
    flight(a, stairSlot.a, flightNear, flightFar, y)
    flight(stairSlot.b, b, flightFar, flightNear, y + flightRise)
    landing(stairWell.n, flightFar, y + flightRise)
    if (!near) continue
    rail(stairSlot.a - 0.035, flightNear, flightFar, y)
    rail(stairSlot.b + 0.035, flightFar, flightNear, y + flightRise)
    // Newels where the rails turn at either end of the slot.
    for (const v of [flightNear + 0.03, flightFar - 0.03])
      box(green, slot, v, (v > -14 ? y + (i ? 0 : 0.5) : y + flightRise) + 0.53, 0.17, 0.045, 1.06)
  }
  const top = stairBase + storey * stairFlights
  if (near) {
    // The top landing stops above the flight below on the west side.
    for (const h of [0.5, 1.03])
      box(green, (a + slot) / 2, flightNear + 0.03, top + h, slot - a, 0.045, 0.045)
    for (let u = a + 0.06; u < slot; u += 0.13)
      box(green, u, flightNear + 0.03, top + 0.52, 0.02, 0.02, 1.0)
    // A green metal screen closes the north end from the street level up.
    const n = stairWell.n + 0.03
    for (const u of [a + 0.03, (a + b) / 2, b - 0.03]) box(green, u, n, 37.13, 0.05, 0.05, 13.2)
    for (let i = 0; i < stairFlights; i++)
      box(green, (a + b) / 2, n, stairBase + flightRise + storey * i + 1.05, b - a, 0.05, 0.05)
  } else box(0x57705f, (a + b) / 2, stairWell.n + 0.03, 37.13, b - a, 0.02, 13.2)
  // One painted column stands by the street door on every storey.
  const { u, v, half } = stairPost
  const soffit = padY - 0.285
  const colors = [0xc8703c, 0xb3323a, 0x9a8f9c, 0xb5aa96]
  for (let i = 0; i < stairFlights; i++) {
    const lo = 30.62 + storey * i,
      hi = Math.min(soffit, lo + storey)
    box(colors[i], u, v, (lo + hi) / 2, half * 2, half * 2, hi - lo)
  }
}
