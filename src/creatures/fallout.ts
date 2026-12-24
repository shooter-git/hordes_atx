// What the creatures leave about: slicks underfoot and things they have
// thrown, stepped with the simulation.
import { clamp, dist } from '../city'
import type { Player, Pos, Simulation } from '../sim'
import type { Hurled, Slick } from './arena'

/** What a slick does to someone standing in it: pace left, and damage a second. */
export const slicks: Record<string, { pace: number; dps: number }> = {
  bile: { pace: 0.55, dps: 5 },
  silk: { pace: 0.4, dps: 0 },
  slime: { pace: 0.7, dps: 0 },
}
/** A thrown thing's blow: damage, and how wide it is. */
export const throws: Record<string, { damage: number; r: number }> = {
  body: { damage: 22, r: 0.8 },
  bin: { damage: 26, r: 0.7 },
  bench: { damage: 32, r: 0.9 },
  door: { damage: 28, r: 0.8 },
}
export const underfoot = (list: readonly Slick[] | undefined, p: Pos) =>
  list?.find((k) => Math.abs(k.y - p.y) < 1.5 && Math.abs(k.x - p.x) < k.r && dist(k, p) < k.r)

/** How fast someone on foot goes where they stand. */
export function pace(list: readonly Slick[] | undefined, p: Player) {
  if (!list?.length || p.vehicle || p.seat || p.inside) return 1
  const under = underfoot(list, p)
  return under ? (slicks[under.kind]?.pace ?? 1) : 1
}

export function fallout(sim: Simulation) {
  const s = sim.state,
    a = sim.arena
  if (s.slicks?.length) {
    for (const k of s.slicks) k.left -= a.dt
    if (s.slicks.some((k) => k.left <= 0)) s.slicks = s.slicks.filter((k) => k.left > 0)
    if (s.tick % 12 === 0)
      for (const p of a.players) {
        if (p.hp <= 0 || p.vehicle || p.seat || p.inside) continue
        const dps = slicks[underfoot(s.slicks, p)?.kind ?? '']?.dps
        if (dps) p.hp = Math.max(0, p.hp - (dps * 12) / 60)
      }
  }
  if (!s.hurled?.length) return
  s.hurled = s.hurled.filter((h) => fly(sim, h))
}

/** Between two messages, a copy of the run keeps thrown things moving. */
export function drift(list: readonly Hurled[], dt: number) {
  for (const h of list) {
    h.age += dt
    h.vy -= 9.81 * dt
    h.x += h.vx * dt
    h.y += h.vy * dt
    h.z += h.vz * dt
  }
}

function fly(sim: Simulation, h: Hurled) {
  const a = sim.arena,
    was = { x: h.x, y: h.y, z: h.z }
  drift([h], a.dt)
  const { damage, r } = throws[h.what] ?? throws.body
  const thrower = a.find(h.by).zombie
  for (const p of a.players) {
    if (p.hp <= 0 || p.inside || Math.abs(p.y + 0.9 - h.y) > 1.3 || Math.hypot(p.x - h.x, p.z - h.z) > r + 0.35) continue
    const ride = p.vehicle || p.seat,
      v = ride ? a.find(ride).vehicle : undefined
    if (v) a.wreck(v, damage, p)
    else {
      p.hp = Math.max(0, p.hp - Math.min(h.hit, damage))
      p.hurt = 4
      const n = Math.hypot(h.vx, h.vz) || 1
      a.fling(p, (h.vx / n) * 5, (h.vz / n) * 5)
    }
    a.cue('hurl-hit', { x: h.x, y: h.y, z: h.z, id: p.id })
    return false
  }
  for (const v of a.vehicles)
    if (Math.abs(v.y + 0.8 - h.y) < 1 && Math.abs(v.x - h.x) < 7 && Math.abs(v.z - h.z) < 7 && a.gap(v, h.x, h.z) < 0.1) {
      a.wreck(v, damage * 0.6)
      a.cue('hurl-metal', { x: h.x, y: h.y, z: h.z, id: v.id })
      return false
    }
  const floor = a.support(h.x, h.z, was.y + 0.4)
  if (floor.inside || h.y <= floor.y + 0.25 || h.age > 8) {
    const at = floor.inside ? was : { x: h.x, y: floor.y, z: h.z }
    a.cue('hurl-land', { ...at, id: h.id })
    a.smash(at.x, at.z, r + 0.4, damage)
    // A thrown body stays where it fell, for whoever finds it.
    if (h.what === 'body' && thrower && !floor.inside) {
      const o = a.spawn({ x: at.x, y: floor.y, z: at.z }, '', 'shambler', thrower)
      if (h.look !== undefined) o.look = h.look
      a.slay(o)
    }
    return false
  }
  return true
}

/** The throw that lands on a point t seconds later. */
export function arc(from: Pos, to: Pos, speed: number) {
  const d = Math.hypot(to.x - from.x, to.z - from.z),
    t = clamp(d / speed, 0.35, 2.2)
  return { vx: (to.x - from.x) / t, vy: (to.y - from.y) / t + 0.5 * 9.81 * t, vz: (to.z - from.z) / t }
}
