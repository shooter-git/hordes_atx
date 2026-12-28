// When a new run begins, and how fast its hours go by.
import type { State } from './sim'

/** The hour a new run begins, 17:40: the sun is going down and the windows are lit. */
export const usualHour = 17 + 2 / 3
/** Seconds of play to a game hour unless another clock is picked: dark in a little over three minutes, light again within the hour. */
export const usualClock = 240
/** What it was until new games began at dusk. */
export const slowClock = 1800
/** Begins a run at that hour. The first breach is as far off as it is from any other. */
export function beginAt(s: State, hour: number) {
  s.hours = hour
  s.nextWave = hour + 1.25
}
