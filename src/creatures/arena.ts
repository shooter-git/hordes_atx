// What a creature's mind may ask of the simulation and do to it. The
// simulation builds one of these (Simulation.arena); minds never touch it
// directly, so they can be read, tested and changed on their own.
import type { Access, Kind, Player, Pos, Vehicle, Zombie } from '../sim'
import type { Move } from './beast'

/** Something on the ground a creature left: bile, silk, slime. */
export type Slick = Pos & { id: string; r: number; left: number; kind: string }
/** Something a creature threw, in the air. what: 'body' (look says whose) or a fixture's kind. */
export type Hurled = Pos & {
  id: string
  by: string
  what: string
  look?: number
  vx: number
  vy: number
  vz: number
  age: number
  hit: number
}

export interface Arena {
  /** Seconds a tick. */
  readonly dt: number
  readonly tick: number
  readonly hours: number
  /** Faster and keener after dark, slower in the heat (1 in between). */
  readonly temper: number
  readonly players: Player[]
  /** The living and the fallen near enough to a player to be running. */
  readonly awake: readonly Zombie[]
  /** Bodies with something left on them. */
  readonly corpses: readonly Zombie[]
  readonly vehicles: readonly Vehicle[]
  find(id: string | undefined): { player?: Player; zombie?: Zombie; vehicle?: Vehicle }
  room(id: string): Access | undefined

  /** A clear line between two points in the open. */
  visible(a: Pos, b: Pos): boolean
  /** Ground under a point, near the height given. */
  ground(x: number, z: number, y?: number): number
  /** What a body standing here would stand on, roofs included. */
  support(x: number, z: number, y: number): { y: number; id: string; inside?: boolean }
  /** Whether a point is inside a building or the ground: overhangs and decks included. */
  solid(x: number, y: number, z: number): boolean
  /** A building in the way of something r across. */
  blocked(x: number, z: number, r: number): boolean
  water(x: number, z: number): boolean
  /** Standing in fire-fighting foam, which takes most of a body's pace. */
  mired(m: Zombie): boolean
  /** Whether the step from x,z to where it now stands crossed a burning flare line. */
  fenced(m: Zombie, x: number, z: number): boolean
  /** Clearance from a point to a vehicle's bodywork, negative inside it. */
  gap(v: Vehicle, x: number, z: number): number

  /** The floor of a lobby at z, its stairs included. */
  floor(room: Access, z: number): number
  /** Drags a player's feet along the floor, as far as the walls allow. */
  push(p: Player, dx: number, dz: number): void
  /** Turns a small boat over: whoever is driving it goes in. */
  capsize(v: Vehicle, p: Player): void

  /** Whether that roof is a garage: decks with a ceiling, reached on foot, and nothing to leap across. */
  decks(roof: string): boolean
  /** The next point to walk to after someone up in a garage, or out of one after them. Nothing where no garage is between. */
  route(m: Zombie, p: Player): { x: number; z: number } | undefined
  /** Walks a body as any walker goes; how much of the step it made, 0 to 1. */
  walk(m: Zombie, dx: number, dz: number): number
  /** Moves something big: only buildings, water and the map's edge stop it. 0 to 1. */
  stride(m: Zombie, dx: number, dz: number, r: number): number

  /** Hurts a player on foot. name picks the sound and the marks. */
  hurt(p: Player, damage: number, m: Zombie, name?: string): void
  /** Throws a player back, metres a second. */
  fling(p: Player, x: number, z: number, up?: number): void
  /** Moves a player this far at once, as far as the walls let them. */
  nudge(p: Player, x: number, z: number): void
  /**
   * Holds a player at a point for this tick; call it every tick of the hold.
   * They can look, shoot and tear at it (Player.held.grip rises to 1), and
   * come loose on their own as soon as nothing calls this. ledge: what they
   * hold is a roof's edge, and heaving pulls them up.
   */
  hold(p: Player, m: Zombie, at: Pos, ledge?: boolean): void
  release(p: Player): void
  /** Sends a player off a roof, falling, with that push. */
  topple(p: Player, x: number, z: number): void
  wreck(v: Vehicle, amount: number, by?: Player): void
  budge(v: Vehicle, dx: number, dz: number): boolean
  /** Sets off a parked car's alarm. */
  alarm(v: Vehicle): void
  /** Breaks or wears street fixtures within r. Returns the kinds broken. */
  smash(x: number, z: number, r: number, amount: number): string[]
  /** An infected killed by a creature, credited to nobody. */
  slay(o: Zombie): void
  /** Takes a body out of the world altogether. */
  consume(o: Zombie): void
  spawn(at: Pos, inside: string, kind: Kind, mother?: Zombie): Zombie
  /** Every living infected within r in the open, asleep or not. */
  crowd(x: number, z: number, r: number): Zombie[]
  /** The scream heard across districts, which marks who made it. */
  howl(m: Zombie): void
  /** How far a call carries, against as far as it can: less in the rest after a fight (src/pace.ts). */
  readonly carry: number
  /** It has let go of someone nearly dead, or goes by: no call turns it. */
  spared(o: Zombie): boolean
  /** Wakes an infected and points it somewhere. */
  rouse(o: Zombie, at: { x: number; z: number }, seconds: number): void
  slick(at: Pos, r: number, seconds: number, kind: string): void
  hurl(thing: Omit<Hurled, 'id' | 'age'>): void
  /** Leaves something for a player to pick up, unless that id is already out. */
  loot(id: string, name: string, at: Pos): void
  /** A sound and its effects: a name in cues.ts. */
  cue(name: string, at: Pos & { id?: string }): void
  /** Marks the creature on the map. */
  sighted(m: Zombie): void
}

export type Blow = {
  damage: number
  part: string
  by: Player
  /** Where it struck, when that's known. */
  at?: Pos
}

export type Mind = {
  moves: readonly Move[]
  /** One tick of a living creature. False hands the tick back to the ordinary walker. */
  think(a: Arena, m: Zombie, players: Player[]): boolean
  /** What a blow really does: wears the region it hits and returns the damage to take. */
  struck?(a: Arena, m: Zombie, blow: Blow): number
  /** The blow that killed it: chooses a death. */
  died?(a: Arena, m: Zombie, blow: Blow): void
  /** What part of the body a point is on, for shots and swings. */
  part?(m: Zombie, at: Pos): string
  /** Height and half width for being hit, where they aren't the walker's. */
  hull?(m: Zombie): { height: number; girth: number }
  /** Things of its own away from its body that a shot can strike. */
  targets?(a: Arena, m: Zombie): Iterable<Pos & { r: number; part: string }>
  /** Whether it takes up a spot indoors, so nobody walks there from `from`. */
  solid?(m: Zombie, x: number, z: number, from: { x: number; z: number }): boolean
  /** How fast it chases when the ordinary walker has it, metres a second. */
  pace?: number
}
