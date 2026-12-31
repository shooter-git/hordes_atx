// Pages of a shared run with a short line between them, for the co-op tests.
import { readFileSync } from 'node:fs'
import { createSim, type Command, type Player, type Role, type Simulation } from '../src/sim'
import type { World } from '../src/world'
import { Together, type Company, type Mate } from '../src/ats/together'
import { under } from '../src/under'

export const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
;(globalThis as { document?: unknown }).document = { documentElement: { classList: { toggle() {}, remove() {} } } }

type Hear = (body: unknown, from: string) => void
type Page = { together: Together; sim: Simulation; ears: Map<string, Hear>; crowd: ((a: Mate[]) => void)[] }
/** Pages joined by a line with a short delay, whose people come and go. */
export class Room {
  now = 0
  /** Ticks a message is under way. */
  delay = 2
  readonly here = new Map<string, Mate>()
  readonly pages = new Map<string, Page>()
  readonly snaps: string[] = []
  private readonly values = new Map<string, unknown>()
  private wire: { at: number; go: () => void }[] = []
  constructor() {
    // How the line does is judged by the clock, which goes with the ticks here.
    performance.now = () => (this.now * 1000) / 60
  }

  private post(from: string, to: string, kind: string, body: unknown) {
    const text = JSON.stringify(body ?? null)
    if (kind === 'snap') this.snaps.push(text)
    this.wire.push({ at: this.now + this.delay, go: () => this.pages.get(to)?.ears.get(kind)?.(JSON.parse(text), from) })
  }
  private tell() {
    for (const { crowd } of this.pages.values()) for (const f of crowd) f([...this.here.values()])
  }
  /** A page of someone's: `who` is their name, on the relay, and `mark` what it knows their browser by. */
  async enter(id: string, who?: string, saved?: string, role: Role = 'runner', mark = who) {
    const ears = new Map<string, Hear>(),
      crowd: Page['crowd'] = [],
      here = this.here
    here.set(id, who ? { id, who: mark, name: who } : { id })
    const company = {
      me: { id },
      session: {
        get players() {
          return [...here.values()]
        },
        get: (key: string) => this.values.get(key) ?? null,
        set: async (key: string, value: unknown) => {
          this.values.set(key, value)
          for (const to of this.pages.keys()) this.post(id, to, 'set ' + key, value)
        },
        onChange: (key: string, f: Hear) => ears.set('set ' + key, f),
        on: (kind: string, f: Hear) => ears.set(kind, f),
        onPlayers: (f: (a: Mate[]) => void) => crowd.push(f),
        send: (kind: string, body: unknown, to: string) => this.post(id, to, kind, body),
      },
    } as unknown as Company
    const sim = await createSim(world, [id], role)
    if (saved) {
      // As src/main.ts loads one.
      sim.load(under(saved, id))
      for (const other of Object.keys(sim.state.players)) if (other !== id) sim.leave(other)
      delete sim.state.saver
    }
    const together = new Together(company, () => role)
    this.pages.set(id, { together, sim, ears, crowd })
    this.tell()
    if (together.run) together.follow(sim, together.run)
    else together.own(sim)
    await this.go(40)
    return this.at(id)
  }
  /** The relay has given up on them: their page is closed. */
  async quit(id: string) {
    this.pages.delete(id)
    this.here.delete(id)
    this.tell()
    await this.go(12)
  }
  at(id: string) {
    const { together, sim } = this.pages.get(id)!
    return { together, sim, s: sim.state, p: sim.state.players[id] }
  }
  get owner() {
    return [...this.pages.keys()].find((id) => this.at(id).together.owns())!
  }
  async go(ticks: number, commands: { [id: string]: Command } = {}, out: string[] = []) {
    for (let i = 0; i < ticks; i++) {
      this.now++
      const due = this.wire.filter((m) => m.at <= this.now)
      this.wire = this.wire.filter((m) => m.at > this.now)
      for (const m of due) m.go()
      await null
      for (const [id, { together, sim }] of this.pages) {
        if (out.includes(id)) continue
        together.frame(sim, id, sim.step(together.commands(sim, id, { ...commands[id] })), 1 / 60)
      }
    }
  }
  static async of(...names: string[]) {
    const room = new Room()
    for (const [i, name] of names.entries()) {
      await room.enter('p' + (i + 1), name)
      if (!i) calm(room.at('p1').sim)
    }
    return room
  }
}
export const calm = (sim: Simulation) => {
  sim.state.infiltration = false
  sim.state.zombies = []
}
export const run = (sim: Simulation, seconds: number, commands: { [id: string]: Command } = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.step(commands)
}
export const spot = (sim: Simulation) => {
  const c = sim.state.sectors.find((a) => a.name === 'Congress')!
  return sim.free(c.x, c.z)
}
/** Friends in the street, a step apart, with nobody about. */
export async function party(...ids: string[]) {
  const sim = await createSim(world, ids, 'runner'),
    at = spot(sim)
  calm(sim)
  for (const [i, id] of ids.entries()) Object.assign(sim.state.players[id], { ...at, x: at.x + i * 1.2, inside: '', roof: '' })
  run(sim, 0.1)
  return { sim, s: sim.state, ...sim.state.players } as { sim: Simulation; s: Simulation['state'] } & { [id in 'a' | 'b' | 'c' | 'd']: Player }
}
export const beside = (p: Player, q: Player) => Object.assign(p, { x: q.x + 1.2, y: q.y, z: q.z, yaw: -Math.PI / 2, inside: q.inside, roof: q.roof, vy: 0 })
