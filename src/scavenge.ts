import { campus, deputy, officer, trooper } from './posts'
import { supplied, weapons, type Item, type Player, type Zombie } from './sim'
import { imager } from './thermal'

// Loose ammunition on the dead. What a body carries follows from its id, so
// the run's own dice are left alone and every page agrees. A box is of no
// particular kind until somebody walks over it: then it is what their
// emptiest gun takes.
export const box = 'Rounds'
export const finds = {
  // One in so many of the dead has some, and of those in uniform.
  common: 1 / 14, uniform: 1 / 2,
  // How many lie about at most, how long (ticks), how near is near enough, and
  // how far from the middle of the body.
  cap: 40, life: 120 * 60, reach: 1.5, aside: 0.95,
}
const walkers = new Set(['shambler', 'runner', 'crawler', 'heavy'])
// The looks (src/infected.ts) that came with a gun on the belt: the police of
// the city, the county, the state and the campus, and a guardsman.
export const armed = new Set([officer, deputy, trooper, campus, 23])
export const styles = 24
/** The same sum as src/mesh.ts, which says what a body looks like. */
export function look(m: Pick<Zombie, 'id' | 'look'>) {
  if (m.look !== undefined) return m.look
  let h = 27
  for (const c of m.id) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
  return (h >>> 0) % styles
}
const chance = (id: string) => {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
/** Whether this one has ammunition on it. */
export const carries = (m: Zombie) => walkers.has(m.kind) && !m.mother && chance(m.id) < (armed.has(look(m)) ? finds.uniform : finds.common)

// What a box holds for each gun, and what to call it.
const boxes: Record<string, [number, string]> = {
  Pistol: [12, 'pistol rounds'], Revolver: [6, 'revolver rounds'], Rifle: [15, 'rifle rounds'], 'Scoped rifle': [4, 'rifle rounds'],
  'Lever-action': [6, 'rifle rounds'], Shotgun: [5, 'shells'], 'Double-barrel': [4, 'shells'], 'Nail gun': [25, 'nails'],
  Crossbow: [3, 'bolts'], 'Compound bow': [3, 'arrows'], 'Flare gun': [1, 'flares'],
}
const count = (n: number, what: string) => n + ' ' + (n === 1 ? what.replace(/s$/, '') : what)
const room = (g: Item) => !!boxes[g.name] && g.reserve < weapons[g.name].mag * 8
const stock = (g: Item) => (g.ammo + g.reserve) / weapons[g.name].mag
/** Puts a box of rounds with the gun that needs them most, and says what they were. */
export function pocket(p: Player): string | undefined {
  const g = p.gear.filter(room).sort((a, b) => stock(a) - stock(b))[0]
  if (!g) return
  const [n, what] = boxes[g.name], got = Math.min(n, weapons[g.name].mag * 8 - g.reserve)
  g.reserve += got
  return count(got, what)
}

// The last resort. With nothing left to fight with and nobody near, a search
// of every pocket turns up one load.
export const search = { time: 6, clear: 15 }
/** What that is, for a gun. */
export const load = (name: string) => count(weapons[name].mag, boxes[name][1]).replace(/^1 /, 'One ')
// A charged camera is no weapon.
const fights = (g: Item) => g.name !== imager.name
export const destitute = (p: Player) => p.gear.every((g) => !fights(g) || (!g.ammo && !g.reserve))
export function turnUp(p: Player) {
  // No pocket has a rocket in it, and the camera is not for loading.
  const own = [p.gear[p.slot], ...p.gear].filter(fights), gun = own.find((g) => supplied(weapons[g.name])) ?? own.find((g) => !weapons[g.name].reload)
  if (!gun) return
  const w = weapons[gun.name]
  // What is swung or thrown has no magazine: a few more uses.
  gun.ammo = w.reload ? w.mag : Math.ceil(w.mag / 4)
  p.slot = p.gear.indexOf(gun)
  return gun
}
