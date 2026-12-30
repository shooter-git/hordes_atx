// A made-up downtown for the tests of how a run is paced, a crowd that stands
// about in it, and somebody who shoots back.
import table from '../src/data/events.json'
import { newPace, type Pace, type Pacing } from '../src/pace'
import { createSim, type Command, type Player, type Simulation, type Zombie } from '../src/sim'
import type { World } from '../src/world'

// Blocks of forty metres with streets of twenty between them, as downtown.
const blocks: World['buildings'] = []
for (let i = -5; i < 5; i++)
  for (let j = -5; j < 5; j++) {
    const x = i * 60 + 10,
      z = j * 60 + 10
    blocks.push({ id: `b${i}.${j}`, h: 40, p: [[x, z], [x + 40, z], [x + 40, z + 40], [x, z + 40]] } as World['buildings'][number])
  }
export const grid: World = {
  buildings: blocks,
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }, { name: 'E 6TH ST', p: [[-300, 0], [300, 0]], w: 20 }],
}
// Shop windows along them, three panes of a metre and a half in a row.
export const shops: Pacing['fronts'] = blocks.flatMap(({ id, p: [[x, z]] }) =>
  [0, 1, 2, 3].flatMap((side) =>
    [12, 28].map((f) => {
      const a = (side * Math.PI) / 2,
        to = { x: Math.round(Math.sin(a)), z: -Math.round(Math.cos(a)) }
      return { id, x: x + 20 + to.x * 20 + (to.x ? 0 : f - 20), z: z + 20 + to.z * 20 + (to.x ? f - 20 : 0), to, wide: 1.5, sill: 0.6, left: 1, right: 1, light: 0 }
    })
  )
)
export async function setup(seed = 1, ids = ['one'], crowd = 160) {
  const sim = await createSim(grid, ids)
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, setup: { start: 'congress', horde: 'outbreak' } })
  ids.forEach((id, i) => Object.assign(s.players[id], { x: i * 2, y: 4, z: 0, yaw: 0, pitch: 0 }))
  s.pace = newPace(seed)
  // A quiet crowd standing about, three blocks off and more.
  let n = 0
  for (let k = 0; n < crowd; k++) {
    const a = k * 2.39996,
      r = 130 + (k % 90)
    const at = sim.free(Math.cos(a) * r, Math.sin(a) * r, 0.5)
    if (Math.hypot(at.x, at.z) < 100) continue
    sim.spawn(at, '', 'shambler')
    n++
  }
  return { sim, s, p: s.players[ids[0]] }
}
/** Someone who shoots whoever comes within reach, `skill` of them a second. */
export function fend(sim: Simulation, skill: number, seconds: number, each?: (pace: Pace) => void) {
  const { s, p } = { s: sim.state, p: sim.state.players.one }
  for (let i = 0; i < seconds * 60; i++) {
    sim.step({ one: {} as Command })
    if (skill && i % Math.round(60 / skill) === 0) {
      const m = sim.active.filter((o) => o.hp > 0 && Math.hypot(o.x - p.x, o.z - p.z) < 25).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
      if (m) {
        m.hp = 0
        m.dead = 0.01
        p.kills++
      }
    }
    each?.(s.pace!)
  }
}
export const far = (m: { x: number; z: number }, p: { x: number; z: number }) => Math.hypot(m.x - p.x, m.z - p.z)
/** A run that is well under way, for somebody who does this well. */
export async function under(power: number, seed = 5, ids = ['one'], at = 14) {
  const all = await setup(seed, ids),
    { s } = all
  s.tick = at * 3600
  Object.assign(s.pace!, { power, top: table.power.high, rare: Infinity })
  return { ...all, director: all.sim['director']() }
}
/** The same keys for all of them. */
export const all = (ids: string[], keys: Command = {}) => Object.fromEntries(ids.map((id) => [id, keys]))
/** So many round somebody, the nearest of them so far off. */
export function ring(sim: Simulation, p: Player, list: Zombie[], near: number, gap = 0.35, layers = 10) {
  list.forEach((m, i) => {
    const d = near + (i % layers) * gap
    sim.relocate(m, { x: p.x + Math.sin(i * 2.4) * d, y: p.y, z: p.z + Math.cos(i * 2.4) * d })
    m.alert = 14
  })
}
export const facing = (m: Zombie, p: Player) => Math.cos(Math.atan2(p.x - m.x, m.z - p.z) - m.yaw)
