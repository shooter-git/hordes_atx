// Keeps the creatures' bodies: fetches each kind's model behind the menu, gives
// every creature near the player a body of its own, and draws what they spill,
// throw and shake loose. src/horde.ts owns one and asks it first; any kind it
// can't draw yet falls to the horde's ordinary bodies.
import * as T from 'three'
import type { ActorLight } from '../actorLight'
import { infectedReady, sculpted } from '../infected'
import type { Kind, Player, Sfx, Simulation, Zombie } from '../sim'
import { warmth } from '../thermal'
import { bestiary, everybody, speciesOf } from './bestiary'
import { Doors, lightLair } from './brood'
import { broodlingSpecies } from './broodling'
import { cues } from './cues'
import { minds } from './minds'
import { hearth } from './flesh'
import { Mess } from './mess'
import { closeSheets, loadModel, type Model } from './model'
import { Wake } from './wake'
import { scars } from './scars'

export type Scene = {
  sim: Simulation
  player: Player
  quality: number
  dt: number
  /** Daylight, 0 to 1. */
  day: number
  /** Where the camera is. */
  eye: T.Vector3
  view?: T.Frustum
  mess: Mess
  /** What shows on the lake. */
  wake: Wake
  /** Vehicles something is hanging off: radians about their length and their width. */
  lean: Map<string, { roll: number; pitch: number }>
  /** How strong the light is in whatever has put a room's own lights out. */
  gloom: { glow: number }
  /** The world the creatures stand in, for pieces that come off them. */
  world: T.Object3D
  /** The drawn ground (kerbs and decks included) under a point, near its height. */
  floor(p: { x: number; y: number; z: number }): number
  /** Makes a sound and its effects from here, in step with what is drawn: a name in cues.ts. */
  cue(name: string, at: T.Vector3, id: string): void
}
export interface CreatureView {
  readonly object: T.Object3D
  update(m: Zombie, s: Scene): void
  dispose(): void
}
export type Species = {
  /** public/models/creatures/<file>.bin and its sheets. */
  file: string
  /** Called once per creature, when its model is here. */
  make(model: Model, m: Zombie): CreatureView
}

const spin = new T.Vector3()
export class Menagerie extends T.Group {
  readonly mess = new Mess()
  readonly wake = new Wake()
  readonly gloom = { glow: 0.62 }
  private readonly doors: Doors
  readonly lean = new Map<string, { roll: number; pitch: number }>()
  /** The bodies on their way, once src/horde.ts has asked for them. */
  loading?: Promise<void>
  private readonly models = new Map<string, Model>()
  private readonly views = new Map<string, CreatureView>()
  private readonly thrown = new Map<string, T.Object3D>()
  private readonly heard = new Map<string, number>()
  private readonly told: Sfx[] = []
  private readonly shadow = new T.Vector3()
  private sim?: Simulation
  private clock = 0
  /** Daylight now, 0 to 1, for whatever gives off its own light. */
  day = 1
  /** The one in play, for whoever makes shaders ahead of a run. */
  static current?: Menagerie
  constructor(private readonly light: ActorLight) {
    super()
    Menagerie.current = this
    lightLair(light)
    this.doors = new Doors(light)
    this.add(this.mess, this.wake.mesh, this.doors)
    // Here from the start, so that its shader is made with the rest.
    scars(this)
  }
  /** Fetches every kind's body, one after another. Never fails: a kind without one keeps its stand-in. */
  async load(renderer: T.WebGLRenderer, small: boolean) {
    if (typeof document === 'undefined') return
    for (const species of everybody()) {
      if (this.models.has(species.file)) continue
      try {
        this.models.set(species.file, await loadModel(species.file, renderer, this.light, small))
      } catch (e) {
        console.warn('The ' + species.file + ' failed to load', e)
      }
    }
    closeSheets()
  }
  ready(kind: Kind) {
    const species = bestiary[kind]
    return !!species && this.models.has(species.file)
  }
  /** Whether a Brood has this room, alive or dead. */
  taken(sim: Simulation, room: string) {
    return (sim.active ?? sim.state.zombies).some((m) => m.kind === 'brood' && m.inside === room)
  }
  /** The moves a kind knows, for looking at them one by one (bench/showroom.mjs). */
  moves(kind: Kind) {
    return minds[kind]?.moves
  }
  /** One of each kind that is here, for making their shaders ahead (src/ats/warm.ts). */
  samples() {
    // Kept: their shaders last as long as they do.
    const out: CreatureView[] = []
    for (const [kind, species] of [...Object.entries(bestiary), ['crawler', broodlingSpecies] as const]) {
      const model = this.models.get(species.file)
      if (model) out.push(species.make(model, { id: 'sample', kind, x: 0, y: 0, z: 0, yaw: 0, hp: 1, mass: 0 } as unknown as Zombie))
    }
    return out
  }
  /** Before drawing: the tick's events. Adds the sounds the bodies made since. */
  hear(events: Sfx[], p: Player) {
    for (const e of events) {
      if (e.type !== 'beast') continue
      const cue = cues[e.name]
      if (!cue) continue
      const at = this.shadow.set(e.x, e.y, e.z)
      if (Math.hypot(e.x - p.x, e.z - p.z) > 130) continue
      if (cue.dust && !p.inside) this.mess.dust(at, ...cue.dust)
      if (cue.spray) this.mess.spray(at, cue.spray[0], cue.spray[1], cue.spray[2])
      if (cue.startle && !p.inside && Math.hypot(e.x - p.x, e.z - p.z) < 90) this.mess.startle(at, 6)
    }
    events.push(...this.told)
    this.told.length = 0
  }
  /** Draws those it can and returns the rest. */
  draw(list: Zombie[], sim: Simulation, p: Player, quality: number, dt: number, floor: Scene['floor'], view?: T.Frustum): Zombie[] {
    this.clock += dt
    if (this.sim !== sim) {
      this.sim = sim
      for (const v of this.views.values()) v.dispose()
      this.views.clear()
    }
    const eye = new T.Vector3(p.x, p.y + 1.6, p.z)
    const scene: Scene = {
      sim, player: p, quality, dt, day: this.day, eye, view, floor, mess: this.mess, wake: this.wake, lean: this.lean, gloom: this.gloom, world: this,
      cue: (name, at, id) => {
        const every = cues[name]?.every ?? 0,
          key = name + id
        if (every && this.clock < (this.heard.get(key) ?? 0)) return
        this.heard.set(key, this.clock + every)
        const e: Sfx = { type: 'beast', id, name, x: at.x, y: at.y, z: at.z }
        this.told.push(e)
        const cue = cues[name]
        if (cue?.dust && !p.inside && at.distanceTo(eye) < 90) this.mess.dust(at, ...cue.dust)
      },
    }
    this.lean.clear()
    hearth.value.w = 0
    const rest: Zombie[] = [],
      seen = new Set<string>()
    for (const m of list) {
      const species = speciesOf(m),
        model = species && this.models.get(species.file)
      if (!model) {
        rest.push(m)
        continue
      }
      seen.add(m.id)
      let v = this.views.get(m.id)
      if (!v) {
        v = species.make(model, m)
        this.views.set(m.id, v)
        this.add(v.object)
      }
      v.update(m, scene)
      const warm = m.kind === 'drowned' ? -1 : warmth(m)
      v.object.traverse((o) => {
        const own = ((o as T.Mesh).material as T.Material | undefined)?.userData?.warmth as { value: number } | undefined
        if (own) own.value = warm
      })
    }
    for (const [id, v] of this.views)
      if (!seen.has(id)) {
        v.dispose()
        this.views.delete(id)
      }
    this.fling(sim)
    this.wake.update(dt)
    this.doors.update(sim, !!p.inside, eye, this.day, dt)
    this.mess.update(dt, eye, p.inside ? undefined : sim.state.slicks, floor)
    return rest
  }
  // Whatever is in the air: a body with its limbs trailing, or a piece of the street.
  private fling(sim: Simulation) {
    const list = sim.state.hurled ?? []
    for (const h of list) {
      let o = this.thrown.get(h.id)
      if (!o) {
        o = new T.Group()
        const body = h.what === 'body' && infectedReady() ? sculpted(h.look ?? 0) : undefined
        if (body) {
          const b = body.skeleton.bones
          for (const [i, x, z] of [[3, 2.2, -0.9], [4, 0.5, 0], [7, 2.7, 0.7], [8, 0.8, 0], [5, 0.5, -0.4], [6, -0.9, 0], [9, -0.3, 0.5], [10, -0.5, 0], [2, -0.6, 0.5]] as const) b[i].rotation.set(x, 0, z)
          body.position.y = -0.95
          o.add(body)
        } else o.add(litter(h.what))
        this.thrown.set(h.id, o)
        this.add(o)
      }
      o.position.set(h.x, h.y, h.z)
      spin.set(h.vz, 0, -h.vx).normalize()
      o.quaternion.setFromAxisAngle(spin, h.age * 5.5)
    }
    for (const [id, o] of this.thrown)
      if (!list.some((h) => h.id === id)) {
        this.remove(o)
        this.thrown.delete(id)
      }
  }
}

const finishes: { [what: string]: readonly [size: [number, number, number], colour: number] } = {
  bin: [[0.55, 1, 0.55], 0x33423f],
  bench: [[1.7, 0.12, 0.5], 0x7b5233],
  door: [[1.05, 1.1, 0.09], 0x59636b],
}
function litter(what: string) {
  const [size, colour] = finishes[what] ?? finishes.bin
  const mesh = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color: colour, roughness: 0.6, metalness: 0.3 }))
  mesh.castShadow = true
  return mesh
}
