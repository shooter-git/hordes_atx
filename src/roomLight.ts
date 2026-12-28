import * as T from 'three'
import { gridPower, powerAt } from './gridPower'
import { hash, lit } from './mesh'
import { skyNow } from './skyLight'

// What light there is in a lobby: its lamps while the grid lives, what the
// windows let in, and the signs over the doors, which have a battery. Some
// lobbies are worse off than others from the start.

const share = () => ({ value: new Float32Array(3) as unknown as number[] })
export const roomUniforms = {
  // The lamps' share of their full light, by colour.
  roomLamp: share(),
  // The light from the windows.
  roomDay: share(),
  // What is seen in them: the sky, and the lamps of the street low down.
  roomPane: share(),
  roomStreet: share(),
  // The red of the door signs once the lamps are out, how much of the real
  // lights (your headlamp, a shot) shows, and what light has no one source.
  roomRest: share(),
}
// The glowing parts of the lamps, and the letters over the doors. Both keep to
// one kind of shader with everything else that glows.
export const bulbs = lit.clone(),
  letters = lit.clone()

/** How the lamps of a lobby are doing: 1 as they should be. */
export function condition(id: string, tick: number) {
  const n = (hash(id) >>> 0) % 100
  // One in five has most of its lamps out.
  if (n < 20) return 0.32
  // One in six has a bad connection: mostly on, and then not.
  if (n < 37) {
    const t = tick / 60 + n * 3.7,
      spell = Math.floor(t / 5.3),
      into = t % 5.3
    if ((hash(id + spell) >>> 0) % 5 < 2) return into < 0.9 && Math.floor(into * 9) % 3 ? 0.25 : 1
  }
  return 1
}

export type RoomLight = { sky: number; sun: number; lamp: number }
/**
 * Sets a lobby's light. day: 0 at night to 1. taken: how strongly the thing
 * that has this room glows, if one has. Returns what is left for the lights
 * that fall on people: the sky's, the lamps', and how much a headlamp helps.
 */
export function lightRoom(id: string, at: { x: number; z: number }, tick: number, day: number, brightness: number, taken?: number): RoomLight {
  const power = taken === undefined ? powerAt(at.x, at.z) * condition(id, tick) : 0,
    lamps = power * (0.42 + 0.05 * day),
    { roomLamp, roomDay, roomRest } = roomUniforms
  if (taken === undefined) roomLamp.value.fill(lamps)
  else [0.2, 0.075, 0.03].forEach((v, i) => (roomLamp.value[i] = v * (0.5 + taken)))
  // At night the street's lamps shine in, or the moon does.
  const e = skyNow.edge,
    street = (1 - day) * gridPower.value,
    moon = (1 - day) * brightness
  roomDay.value[0] = e.r * 0.95 * day + 0.075 * street + 0.02 * moon
  roomDay.value[1] = e.g * 1.05 * day + 0.05 * street + 0.03 * moon
  roomDay.value[2] = e.b * 1.1 * day + 0.03 * street + 0.05 * moon
  // By night they are a dark blue over a warm street, not a grey day.
  const { roomPane, roomStreet } = roomUniforms
  ;[0.012, 0.01, 0.014].forEach((v, i) => (roomPane.value[i] = roomDay.value[i] + (v - [0.075, 0.05, 0.03][i]) * street))
  ;[0.13, 0.066, 0.021].forEach((v, i) => (roomStreet.value[i] = v * street))
  const lost = 1 - Math.min(1, power)
  roomRest.value[0] = lost * (taken === undefined ? 1 : 0.5)
  // Lobbies are paved and panelled in dark stuff. Without its lamps a room gives
  // back more of your beam than it would, or you would see bodies and no walls.
  roomRest.value[1] = taken === undefined ? 0.25 + 1.95 * (1 - Math.min(1, lamps * 2.4)) : 1
  roomRest.value[2] = 0.7 * Math.min(1, lamps * 1.7) + 0.3 * day + 0.035 * (1 - day) * brightness
  bulbs.color.setScalar(taken === undefined ? 0.012 + 0.99 * power : 0.012)
  letters.color.setRGB(1 - 0.1 * lost, 1 - 0.985 * lost, 1 - 0.99 * lost)
  return { sky: 1.55 * lamps + 0.5 * day + 0.17 * brightness, sun: 0.06 + 1.1 * lamps, lamp: 1 - 0.75 * Math.min(1, lamps * 2) }
}
/** The colour of the light with no one source. */
export const roomSky = (to: T.Color, lamps: number) => to.setRGB(0.62 + 0.38 * lamps, 0.76 + 0.02 * lamps, 1 - 0.45 * lamps)
