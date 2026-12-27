// The quiet interface: a panel is on the screen while it has something to say,
// so that when one appears it means something. Settings has the full one, and
// holding Tab (D-pad left) brings it up for a look.
import { weapons, type Player } from './sim'

// Seconds a panel stays after what brought it up is over.
const stay = { ammo: 4, name: 3, health: 2 }
export type Shown = {
  /** The magazine: just used or swapped, nearly empty, or aboard something. */
  ammo: boolean
  /** The name of what is in the hands, for a moment after it changes. */
  name: boolean
  /** From the first scratch until a moment after it has healed. */
  health: boolean
  /** With somewhere to go, or the wheel to hold. */
  bearing: boolean
}
/** A quarter of a magazine or less. */
export const low = (p: Player) => {
  const a = p.gear[p.slot]
  return !!a && a.ammo <= weapons[a.name].mag / 4
}
export class Quiet {
  private ammo = 0
  private name = 0
  private health = 0
  private was = ''
  private held = ''
  step(p: Player, dt: number, waypoint: boolean): Shown {
    const a = p.gear[p.slot],
      held = p.id + ' ' + a?.name,
      now = held + ' ' + a?.ammo + ' ' + a?.reserve,
      aboard = !!(p.vehicle || p.seat)
    if (now !== this.was) this.ammo = stay.ammo
    if (held !== this.held) this.name = stay.name
    this.was = now
    this.held = held
    if (p.hp < 99.5) this.health = stay.health
    const shown = {
      ammo: this.ammo > 0 || p.reload > 0 || p.aim || aboard || low(p),
      name: this.name > 0,
      health: this.health > 0,
      bearing: waypoint || aboard || !!p.rig?.phase && p.rig.phase !== 'spent',
    }
    this.ammo -= dt
    this.name -= dt
    this.health -= dt
    return shown
  }
}
