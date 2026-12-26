import type { Player, Zombie } from './sim'

// Both hands into whoever is at arm's length: no harm done, but it breaks off
// their blow and buys a step of room. It works with any weapon in hand, and in
// the middle of a reload. One after another tires the arms, so it is a way
// out of trouble and not a way to stand in it.
export const push = {
  // How far it reaches, half the angle it covers, and how many it moves.
  reach: 1.65, arc: 0.78, most: 3,
  // Seconds they are off balance, metres they go back.
  stun: 0.85, drive: 1.15,
  // Seconds before the next, how much each in a row adds, how many of those
  // it can build to, and how fast that goes when left alone.
  every: 0.9, tire: 0.3, most_tired: 4, rest: 0.55,
  // Seconds the hands are busy: a reload waits and the trigger does nothing.
  busy: 0.32,
}
export type Brace = { busy: number; wait: number; tired: number }

/** Somebody standing close enough in front to be shoved. */
export function atArmsLength(p: Pick<Player, 'x' | 'y' | 'z' | 'yaw' | 'inside'>, m: Zombie, reach = push.reach) {
  if (m.hp <= 0 || m.inside !== p.inside || Math.abs(m.y - p.y) > 1.3) return false
  const x = m.x - p.x, z = m.z - p.z, d = Math.hypot(x, z)
  if (d > reach) return false
  // Nose to nose there is no missing them.
  return d < 0.5 || (x * Math.sin(p.yaw) - z * Math.cos(p.yaw)) / d > Math.cos(push.arc)
}
/** Who a shove moves, nearest first. */
export const shovedBy = (p: Player, list: readonly Zombie[]) =>
  list
    .filter((m) => !m.wall && !m.climb && atArmsLength(p, m))
    .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))
    .slice(0, push.most)

export const rested = (p: Player) => !p.brace?.wait
export function spend(p: Player) {
  const tired = Math.min(push.most_tired, p.brace?.tired ?? 0)
  p.brace = { busy: push.busy, wait: push.every + push.tire * tired, tired: tired + 1 }
}
/** One tick of getting the arms back. */
export function recover(p: Player, dt: number) {
  const b = p.brace!
  b.busy = Math.max(0, b.busy - dt)
  b.wait = Math.max(0, b.wait - dt)
  if (!b.wait) b.tired = Math.max(0, b.tired - push.rest * dt)
  if (!b.wait && !b.tired) delete p.brace
}

// ---- The hands --------------------------------------------------------------
// What is held goes out across the chest and comes back: a long gun at port,
// a tool with its haft crossways, a pistol tipped up behind the free hand.
// Metres and radians in the eye's own frame, at full stretch.
const across = {
  long: { x: -0.1, y: 0.05, z: -0.21, rx: 0.42, ry: 0.5, rz: 0.5 },
  small: { x: 0.05, y: -0.02, z: 0.07, rx: 0.3, ry: 0.1, rz: -0.1 },
  tool: { x: -0.13, y: 0.06, z: -0.2, rx: -0.12, ry: 0.12, rz: 0.85 },
}
// Where the free hand is at full stretch, before the eye, as the handgun is
// drawn back to the hip.
export const palm = { x: -0.07, y: -0.115, z: -0.66, rx: 0.25, ry: 0, rz: 0.2 }
export type Grip = keyof typeof across
const smooth = (v: number) => v * v * (3 - 2 * v)
/** How far out the hands are, this long after a shove: out hard, for whoever is
 * shoved is going back from the first tick, and home. */
export function stretch(t: number) {
  if (t < 0 || t >= 0.46) return 0
  if (t < 0.065) return Math.sin(((t / 0.065) * Math.PI) / 2)
  return t < 0.15 ? 1 : 1 - smooth((t - 0.15) / 0.31)
}
export function thrust(t: number, grip: Grip) {
  const k = stretch(t)
  if (!k) return
  const a = across[grip]
  return { x: a.x * k, y: a.y * k, z: a.z * k, rx: a.rx * k, ry: a.ry * k, rz: a.rz * k, free: grip === 'small' ? Math.max(0, k) : 0 }
}
