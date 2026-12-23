import { clamp } from './city'
import { lookout } from './balloon'
import { feelOf } from './recoil'
import type { Command, Player, Pos, Vehicle } from './sim'

// Craft with no cabin round the people in them: the paramotor's harness and
// the balloon's basket. They look about freely, and shoot, reload and throw
// with their own hands.
export const openCraft = (v?: Vehicle): boolean => !!(v?.wing || v?.bag)
/** In the air, whatever it flies by. */
export const aloft = (v: Vehicle) => !(v.air ?? v.wing ?? v.bag ?? { landed: true }).landed

// How far a body strapped in can turn its head and shoulders to each side:
// past the shoulder, though not straight back through the cage.
export const arc = 2.6
const turn = Math.PI * 2
export const looking = (yaw: number, most = arc) => clamp(yaw - turn * Math.round(yaw / turn), -most, most)
/** Who stands in a basket can turn right round. */
export const reachOf = (v?: Vehicle) => (v?.bag ? Infinity : arc)

// Metres a second the craft carries everything on it, over the ground.
export const carried = (v: Vehicle) => v.bag ? { x: v.bag.vx, y: v.bag.vy, z: v.bag.vz } : ({
  x: Math.sin(v.yaw) * v.speed,
  y: v.wing?.landed === false ? v.wing.vy : 0,
  z: -Math.cos(v.yaw) * v.speed,
})

// Where the eyes of someone aboard are. The picture is drawn from here and
// the shots leave from here.
export const wingEye = 1.54
export const eyeIn = (v: Vehicle, p: Player): Pos => v.bag ? lookout(v, p) : ({ x: p.x, y: p.y + wingEye, z: p.z })

// ---- The swing under a wing ----
// Pilot and motor hang seven metres below the fabric. A shot pushes them the
// other way, and they swing back on the lines: a pistol hardly shows, both
// barrels of a shotgun heel the pilot over by a few degrees.
export type Sway = { roll: number; nod: number; vr: number; vn: number }
const rate = 2.3,
  damping = 0.32,
  most = 0.19
const fine = (v: number) => Math.round(v * 1e6) / 1e6
export function shoved(v: Vehicle, name: string, yaw: number) {
  const push = feelOf(name).climb,
    w = v.wing
  if (!w || !push) return
  const across = Math.sin(yaw - v.yaw),
    ahead = Math.cos(yaw - v.yaw)
  const s = (w.sway ??= { roll: 0, nod: 0, vr: 0, vn: 0 })
  s.vr = fine(s.vr - across * push * 2.6)
  s.vn = fine(s.vn + ahead * push * 2.6)
  if (w.landed) return
  // The wing itself gives a little: a touch of bank away from the shot, and
  // a little of its way for one fired ahead.
  w.bank -= across * push * 0.55
  v.speed = Math.max(0, v.speed - ahead * push * 1.6)
}
export function swing(v: Vehicle, dt: number) {
  const w = v.wing,
    s = w?.sway
  if (!w || !s) return
  s.vr -= (rate * rate * s.roll + 2 * damping * rate * s.vr) * dt
  s.vn -= (rate * rate * s.nod + 2 * damping * rate * s.vn) * dt
  s.roll = fine(clamp(s.roll + s.vr * dt, -most, most))
  s.nod = fine(clamp(s.nod + s.vn * dt, -most, most))
  s.vr = fine(s.vr)
  s.vn = fine(s.vn)
  if (Math.abs(s.roll) + Math.abs(s.nod) + Math.abs(s.vr) + Math.abs(s.vn) < 8e-4) delete w.sway
}

// ---- What the pilot's Fire works ----
// Their own weapon first, then the equipment the kits on a wing or a balloon
// add, named after the kit.
export const hands = 'arms'
const works = { wing: ['flares', 'duster'], bag: ['rimgun', 'bombs', 'fireworks', 'anchor'] } as const
export const wingModes = (v: Vehicle): string[] => [hands, ...works[v.bag ? 'bag' : 'wing'].filter((k) => v.kits?.[k])]
export const wingMode = (v: Vehicle) => (v.mode && wingModes(v).includes(v.mode) ? v.mode : hands)

// ---- The controls or the gun ----
// A pilot under a wing holds the brake toggles. To shoot they clip those to the
// risers and draw; to go back they holster and reach up again. It takes a
// moment each way, and only a gun that is all the way out fires.
export const drawTime = 0.85
const stowTime = 0.75,
  pull = 0.6
/** How far the gun is out: 0 on the controls, 1 ready to fire. */
export const drawn = (v?: Vehicle) => (v?.wing ? (v.wing.out ?? 0) : 1)
/**
 * One tick of the pilot's hands. A press of what only a gun can do draws it, a
 * press of Use changes over, and pulling the brakes goes back to them. Presses
 * count, not holds: a trigger still down through a flare does not draw again.
 * `own`: Fire works the pilot's own weapon, not a kit.
 */
export function changeOver(v: Vehicle, c: Command, own: boolean, dt: number) {
  const w = v.wing!,
    was = w.asked ?? 0
  const wants = (own && c.fire) || c.aim || c.reload ? 1 : 0,
    brakes = c.brake || (c.forward ?? 0) < -pull ? 2 : 0
  if (c.use) w.gun = !w.gun
  else if (brakes && !(was & 2)) w.gun = false
  else if ((wants && !(was & 1)) || c.cycle || c.slot !== undefined) w.gun = true
  w.asked = wants | brakes
  w.out = clamp((w.out ?? 0) + (w.gun ? dt / drawTime : -dt / stowTime), 0, 1)
  return w.out === 1
}

/** Whether this player's own weapon is in their hands, on foot or in an open craft. */
export const armed = (p: Player, v?: Vehicle) => !p.vehicle || openCraft(v)
/** The pilot is at the balloon's own gun. */
export const gunning = (p: Player, v?: Vehicle) => !!v?.bag && v.driver === p.id && wingMode(v) === 'rimgun'
/** Fire goes where the crosshair is, for whatever Fire works. */
export const sighting = (p: Player, v?: Vehicle) => armed(p, v) && (drawn(v) === 1 || wingMode(v!) !== hands) && !(v?.bag && v.driver === p.id && ['bombs', 'anchor'].includes(wingMode(v)))
