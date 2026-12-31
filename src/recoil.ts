import type { Player, Zombie } from './sim'

// How each weapon behaves in the hand, for the simulation and the animation
// alike. Angles are radians, times seconds, distances metres. These are game
// figures chosen for feel; none describes a real maker's product.
export type Feel = {
  // Scatter of a single shot from the hip and down the sights.
  hip: number
  aimed: number
  // What a shot adds to the scatter, as a multiple, and how high that builds.
  bloom: number
  most: number
  // Extra scatter at a walking pace.
  move: number
  // How far a shot lifts and turns the view, and the time constant it settles with.
  climb: number
  drift: number
  settle: number
  // What a hit does to a body: seconds off balance and metres driven back.
  stagger: number
  push: number
  // Pace while carrying it.
  carry: number
  // Melee and throws: when in the move it connects or leaves the hand.
  // Then how wide a swing reaches to each side
  // for every metre ahead, and how many bodies one swing goes through.
  contact: number
  arc: number
  cleave: number
  // How much more a swing does to a head, and how much less force it has
  // left for each body after the first.
  skull: number
  fade: number
}
const base: Feel = {
  hip: 0, aimed: 0, bloom: 0, most: 0, move: 0,
  climb: 0, drift: 0, settle: 0.2,
  stagger: 0, push: 0, carry: 1,
  contact: 0, arc: 0.75, cleave: 3, skull: 1.6, fade: 0.6,
}
const f = (o: Partial<Feel>): Feel => ({ ...base, ...o })
export const feels: Record<string, Feel> = {
  Pistol: f({ hip: 0.0045, aimed: 0.0011, bloom: 0.55, most: 2, move: 0.005, climb: 0.02, drift: 0.005, settle: 0.13, stagger: 0.05, push: 0.05 }),
  Revolver: f({ hip: 0.005, aimed: 0.0009, bloom: 0.8, most: 1.6, move: 0.006, climb: 0.055, drift: 0.01, settle: 0.19, stagger: 0.3, push: 0.22 }),
  // Tight for a burst; held down from the hip it climbs and opens up.
  Rifle: f({ hip: 0.012, aimed: 0.0009, bloom: 0.95, most: 5, move: 0.006, climb: 0.022, drift: 0.0032, settle: 0.24, stagger: 0.06, push: 0.06, carry: 0.98 }),
  Shotgun: f({ hip: 0.008, aimed: 0.004, move: 0.004, climb: 0.062, drift: 0.013, settle: 0.24, stagger: 0.65, push: 0.75, carry: 0.98 }),
  'Scoped rifle': f({ hip: 0.01, aimed: 0.0001, move: 0.008, climb: 0.05, drift: 0.008, settle: 0.32, stagger: 0.8, push: 0.55, carry: 0.99 }),
  'Lever-action': f({ hip: 0.006, aimed: 0.0006, bloom: 0.7, most: 1.4, move: 0.006, climb: 0.04, drift: 0.007, settle: 0.21, stagger: 0.4, push: 0.28, carry: 0.98 }),
  'Double-barrel': f({ hip: 0.01, aimed: 0.005, move: 0.004, climb: 0.075, drift: 0.018, settle: 0.27, stagger: 0.75, push: 0.95, carry: 0.98 }),
  Crossbow: f({ hip: 0.007, aimed: 0.0003, move: 0.007, climb: 0.012, drift: 0.002, settle: 0.16, stagger: 0.4, push: 0.2, carry: 0.97 }),
  'Nail gun': f({ hip: 0.012, aimed: 0.007, bloom: 0.08, most: 0.9, move: 0.004, climb: 0.0042, drift: 0.003, settle: 0.09, stagger: 0.02, carry: 0.98 }),
  'Flare gun': f({ hip: 0.008, aimed: 0.003, move: 0.006, climb: 0.028, drift: 0.005, settle: 0.2, stagger: 0.2 }),
  'Compound bow': f({ hip: 0.006, aimed: 0.0003, move: 0.009, climb: 0.006, drift: 0.004, settle: 0.14, stagger: 0.4, push: 0.18 }),
  // The gas goes out of the back: they shove, but hardly climb. What they do to
  // a body is the blast's.
  'Rocket launcher': f({ hip: 0.006, aimed: 0.002, move: 0.006, climb: 0.006, drift: 0.002, settle: 0.3, carry: 0.95, stagger: 1.2, push: 1.6 }),
  Bazooka: f({ hip: 0.006, aimed: 0.002, move: 0.006, climb: 0.006, drift: 0.002, settle: 0.3, carry: 0.93, stagger: 1.2, push: 1.6 }),
  // Each tool has a job. The bat drives three back and the road sign four,
  // neither killing at once. The crowbar and the golf club are for skulls, near
  // and far. The machete is the quickest and wants the head. The shovel and the
  // fire axe kill with no need to aim, and the sledgehammer everything in front
  // of it, slowly. The chainsaw holds what it
  // touches. The guitar does all of that and soon breaks.
  Chainsaw: f({ stagger: 0.12, carry: 0.93, arc: 0.6, cleave: 2 }),
  'Baseball bat': f({ stagger: 0.8, push: 0.9, contact: 0.11, arc: 0.9 }),
  Crowbar: f({ stagger: 0.7, push: 0.25, contact: 0.11, arc: 0.7, cleave: 2, skull: 2.4 }),
  'Fire axe': f({ stagger: 0.6, push: 0.3, contact: 0.2, carry: 0.97, arc: 0.65, cleave: 2 }),
  Machete: f({ stagger: 0.35, push: 0.1, contact: 0.09, arc: 0.85 }),
  'Golf club': f({ stagger: 0.8, push: 1.5, contact: 0.15, arc: 0.8, cleave: 2, skull: 2.4 }),
  Guitar: f({ stagger: 0.55, push: 0.4, contact: 0.19, carry: 0.98, arc: 0.8 }),
  'Road sign': f({ stagger: 0.9, push: 0.8, contact: 0.21, carry: 0.97, arc: 0.95, cleave: 4 }),
  Sledgehammer: f({ stagger: 0.9, push: 1, contact: 0.26, carry: 0.94, arc: 0.6, cleave: 5, fade: 0 }),
  Shovel: f({ stagger: 0.7, push: 0.45, contact: 0.17, carry: 0.98, arc: 0.85, cleave: 2 }),
  'Thermal imager': f({}),
  // What a blast does to those who live through it.
  'Propane tank': f({ contact: 0.3, carry: 0.92, stagger: 1.2, push: 1.6 }),
  Molotov: f({ contact: 0.2 }),
  Fireworks: f({ contact: 0.2, stagger: 0.6, push: 0.4 }),
  'Pipe bomb': f({ contact: 0.2, stagger: 1.2, push: 1.6 }),
  'Cinder block': f({ contact: 0.24, stagger: 0.7, push: 0.5, carry: 0.94 }),
}
export const feelOf = (name: string) => feels[name] ?? base

// The view's kick after a shot: up and side are added to where the player is
// looking, heat widens the scatter. All three die away on their own.
export type Recoil = { up: number; side: number; heat: number }
const round = (v: number) => Math.round(v * 1e6) / 1e6
export const sightLine = (p: { yaw: number; pitch: number; recoil?: Recoil }) => ({
  yaw: p.yaw + (p.recoil?.side ?? 0),
  pitch: Math.min(1.5, p.pitch + (p.recoil?.up ?? 0)),
})
export function settle(p: Player, dt: number) {
  const r = p.recoil
  if (!r) return
  const w = feelOf(p.gear[p.slot]?.name)
  const k = Math.exp(-dt / w.settle)
  r.up = round(r.up * k)
  r.side = round(r.side * k)
  r.heat = round(Math.max(0, r.heat - dt * (0.9 + r.heat * 2.2)))
  if (r.up < 1e-4 && Math.abs(r.side) < 1e-4 && !r.heat) delete p.recoil
}
// Two even numbers in 0..1 for a shot. They come from the weapon's own count
// rather than the shared random stream, so a player's own copy of a shared
// run lands its shots where the owner's does.
export function roll(p: Player): [number, number] {
  const { name, ammo, reserve } = p.gear[p.slot]
  let h = 2166136261
  for (const c of p.id + name) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ (ammo * 7919 + reserve * 104729), 1597334677)
  const mix = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519)
    h = Math.imul(h ^ (h >>> 13), 3266489917)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
  return [mix(), mix()]
}
// The scatter a shot fired now would have, as a half angle.
export function scatter(p: Player, name = p.gear[p.slot].name) {
  const w = feelOf(name)
  const still = p.aim ? w.aimed : w.hip
  // Carried by a craft, the arms are steady however fast it goes.
  const moving = p.vehicle || p.seat ? 0.35 : Math.min(1.6, Math.abs(p.speed) / 4.6) + (p.vy ? 1.2 : 0)
  return still * (1 + (p.recoil?.heat ?? 0)) + w.move * moving * (p.aim ? 0.4 : 1)
}
// Turn a line of sight by the shot's scatter, evenly over its disc.
export function stray(dir: { x: number; y: number; z: number }, angle: number, [u, v]: [number, number]) {
  if (!angle) return dir
  const r = angle * Math.sqrt(u), a = v * Math.PI * 2
  const flat = Math.hypot(dir.x, dir.z) || 1
  // Right of the line, and up across it.
  const rx = -dir.z / flat, rz = dir.x / flat
  const ux = -dir.y * rz, uy = flat, uz = dir.y * rx
  const s = r * Math.cos(a), t = r * Math.sin(a)
  const x = dir.x + rx * s + ux * t, y = dir.y + uy * t, z = dir.z + rz * s + uz * t
  const d = Math.hypot(x, y, z)
  return { x: x / d, y: y / d, z: z / d }
}
export function kick(p: Player, name: string, [u, v]: [number, number]) {
  const w = feelOf(name)
  if (!w.climb) return
  const hold = p.aim ? 0.85 : 1
  const r = (p.recoil ??= { up: 0, side: 0, heat: 0 })
  r.up = round(r.up + w.climb * hold * (0.86 + 0.28 * u))
  // Most guns walk a little to the right of a right-handed grip.
  r.side = round(r.side + w.drift * hold * (v * 2 - 0.72))
  r.heat = round(Math.min(w.most, r.heat + w.bloom))
}

// How firmly a body stands: a hit throws a walker, rocks a heavy and does
// nothing to the biggest.
const footing: Partial<Record<Zombie['kind'], number>> = { heavy: 0.35, crawler: 0.5, gorger: 0, brood: 0, drowned: 0, spire: 0, howler: 0 }
export const footingOf = (m: Zombie) => footing[m.kind] ?? 1
// Damage below the knee that brings a walker down to a crawl.
export const legless = 45
