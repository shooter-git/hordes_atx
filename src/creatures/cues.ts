// What each thing a creature does sounds like and does to the street: the
// recordings to layer, how hard the ground jumps, and how far off the city
// notices. `Arena.cue(name, at)` plays one. Only recordings already in
// public/sfx are used.
export type Cue = {
  /** Recording, loudness, playback rate, seconds after the event. */
  sounds: readonly (readonly [key: string, gain: number, rate: number, after?: number])[]
  /** How hard it shakes the view of someone six metres away. */
  shake?: number
  /** Grit knocked up at the spot: how many puffs, and how wide (metres). */
  dust?: readonly [count: number, spread: number]
  /** Fluid thrown up at the spot: how many drops, and the colour. */
  spray?: readonly [count: number, colour: number, speed?: number]
  /** Birds within this many metres take off, and glass rattles. */
  startle?: number
  /** Told of something that matters: from behind a house it keeps its sound up to this many hertz, where others go dull. */
  clear?: number
  /** For how many seconds the song gives way to it. */
  over?: number
  /** Never twice in the same rhythm, and now and then one fewer. */
  loose?: true
  /** At least this many seconds between two from the same creature. */
  every?: number
}
export const cues: Record<string, Cue> = {}
/** Adds a creature's own cues, from its module. */
export function addCues(more: Record<string, Cue>) {
  Object.assign(cues, more)
}
