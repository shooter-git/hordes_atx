// How the dead turn over as they fall: the speed each part of a body starts
// with, against the body as a whole, which the simulation carries (src/falls.ts).
// The points are those of Collapse in src/horde.ts: hips, chest, neck, then
// shoulder, elbow, hip and knee of each side, and the ends: skull, hands, ankles.
import { Vector3 } from 'three'
import { fateOf, type Fate } from './falls'
import type { Zombie } from './sim'

const knees = [6, 10],
  arms = [4, 8, 12, 13]

/** The speeds to start from, and how far the legs still hold the body up (1 as it stood, 0 not at all). */
export function tumble(points: Vector3[], z: Zombie, rng: () => number, fate: Fate = fateOf(z)) {
  const f = z.fell,
    sin = Math.sin(z.yaw),
    cos = Math.cos(z.yaw)
  // The throw in the body's own frame: x to its right, z behind it.
  const x = f ? f.x * cos + f.z * sin : 0,
    back = f ? -(f.x * sin - f.z * cos) : 0,
    v = Math.hypot(x, back),
    ux = v > 0.05 ? x / v : 0,
    uz = v > 0.05 ? back / v : rng() < 0.6 ? -1 : 1
  const out = points.map(() => new Vector3((rng() - 0.5) * 0.5, 0, (rng() - 0.5) * 0.5))
  // Tipped over about its middle, the head going one way and the feet the other.
  const tip = (dx: number, dz: number, w: number) => {
    for (const [i, p] of points.entries()) {
      const k = w * (p.y - 0.85)
      out[i].x += dx * k
      out[i].z += dz * k
      out[i].y -= w * ((p.x - points[0].x) * dx + (p.z - points[0].z) * dz)
    }
  }
  const spin = (w: number) => {
    for (const [i, p] of points.entries()) {
      out[i].x += w * (p.z - points[0].z)
      out[i].z -= w * (p.x - points[0].x)
    }
  }
  // The knees give and the hips come straight down.
  const fold = (down: number, forward: number) => {
    for (const i of [0, 1, 2, 3, 5, 7, 9, 11]) out[i].y -= down
    for (const i of knees) out[i].z -= forward * (0.7 + rng() * 0.6)
  }
  const side = rng() < 0.5 ? -1 : 1
  let legs = 0
  // How long each foot stays where it stood: a body goes down over its feet.
  const stay: [number, number] = [0, 0],
    walking = z.speed > 2.4
  if (fate === 'thrown') {
    stay[side > 0 ? 1 : 0] = 0.07
    tip(ux, uz, Math.min(4.6, 2 + v * 0.45))
    for (const o of out) o.y += Math.min(0.7, 0.2 + v * 0.07)
    // The hands are left behind.
    for (const i of [12, 13]) out[i].addScaledVector(new Vector3(-ux, 0.5, -uz), Math.min(1.6, v * 0.3))
    legs = 0.5
  } else if (fate === 'blown') {
    tip(ux, uz, (rng() < 0.7 ? 1 : -1) * (2.6 + 3.2 * rng()))
    spin(side * 4 * rng())
    for (const o of out) o.y += f!.up * (0.8 + 0.4 * rng())
    for (const i of [...arms, ...knees, 14, 15]) out[i].add(new Vector3(rng() - 0.5, rng() - 0.3, rng() - 0.5).multiplyScalar(3))
  } else if (fate === 'spun') {
    spin(side * (5.5 + Math.min(4, v)))
    tip(ux * 0.6 + side * 0.6, uz * 0.6, 1.5)
    fold(0.35, 0.2)
    for (const i of arms) out[i].y += 0.9
    legs = 0.3
    stay[side > 0 ? 0 : 1] = 0.3
  } else if (fate === 'headlong') {
    // The legs stop and the rest does not.
    tip(0.25 * side * rng(), -1, Math.min(3.4, 1.7 + Math.max(0, -back) * 0.4))
    fold(0.5, walking ? -0.9 : 0.5)
    if (!walking) stay.fill(0.2)
    for (const i of [12, 13]) out[i].z -= 1.4 * rng()
    if (f?.part === 'leg') out[knees[side > 0 ? 1 : 0]].addScaledVector(new Vector3(ux, 0.2, uz), 2.4)
  } else if (fate === 'knees') {
    fold(1.1, 1.3)
    tip(0.3 * side, -1, 0.75)
    stay.fill(0.5)
  } else {
    fold(1.5, 1.7)
    stay[0] = 0.3
    stay[1] = 0.3 + 0.12 * side
    tip(ux, uz, 0.35 + v * 0.3)
    // A shot through the head takes only the head along.
    const snap = f?.part === 'head' ? Math.min(4, 1.6 + v) : 0
    for (const [i, k] of [[2, 0.6], [11, 1]]) {
      out[i].x += ux * snap * k
      out[i].z += uz * snap * k
    }
  }
  return { speeds: out, legs, stay, flies: fate === 'blown', jerks: f?.part !== 'head' && rng() < 0.24 }
}

/** How a body came to rest: on its back, its front or its side, and which way its head lies from its hips. */
export type Rest = { x: number; z: number; way: number; on: 0 | 1 | 2 }
const facing = new Vector3()
export function restOf(points: Vector3[], chest: { x: number; y: number; z: number; w: number }): Rest {
  const up = facing.set(0, 0, -1).applyQuaternion(chest as never).y
  return {
    x: points[0].x,
    z: points[0].z,
    way: Math.atan2(points[2].x - points[0].x, points[0].z - points[2].z),
    on: up > 0.35 ? 0 : up < -0.35 ? 1 : 2,
  }
}
