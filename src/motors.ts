// What each vehicle sounds like: which recordings it plays, and how speed and
// load drive them. Takes are numbered as in pipeline/sfx-sources.json; see
// docs/vehicle-recordings.md for what each one is.

export type Layer = { key: string; volume: number; rate: number }
export type Voice = {
  /** Take of motor-idle heard standing still, its level, and its rate at rest and flat out. */
  idle?: [take: number, volume: number, rest: number, full: number]
  /** Take of motor-run heard under way, its level, and its rate from walking pace to flat out. */
  run?: [take: number, volume: number, low: number, high: number]
  /** Take of motor-run that replaces `run` when nobody is pedalling. */
  coast?: [take: number, volume: number, low: number, high: number]
  /** Forward gears. An engine with several climbs through each in turn. */
  gears?: number
  /** Take of motor-start played as someone takes the wheel, and its rate. */
  start?: [take: number, rate: number]
  /** Tyres that howl under hard braking. */
  skid?: boolean
  /** Air brakes, let go as it comes to a stand, and their rate. */
  air?: number
  /** Sounds whenever it is off the ground, even hanging still. */
  hovers?: boolean
}

export const voices: Record<string, Voice> = {
  Sedan: { idle: [1, 0.23, 1, 1.5], run: [1, 0.5, 0.72, 1.28], gears: 5, start: [1, 1.08], skid: true },
  Pickup: { idle: [2, 0.27, 0.94, 1.4], run: [2, 0.52, 0.66, 1.12], gears: 4, start: [2, 0.94], skid: true },
  'Police cruiser': { idle: [3, 0.25, 1, 1.5], run: [3, 0.62, 0.78, 1.5], gears: 4, start: [3, 1], skid: true },
  'State trooper SUV': { idle: [4, 0.25, 1, 1.45], run: [4, 0.5, 0.7, 1.26], gears: 6, start: [4, 1], skid: true },
  'City bus': { idle: [5, 0.29, 1, 1.35], run: [5, 0.6, 0.62, 1.1], gears: 3, start: [5, 1.06], air: 1 },
  'Fire truck': { idle: [6, 0.27, 0.94, 1.4], run: [6, 0.66, 0.8, 1.4], gears: 5, start: [5, 0.9], air: 0.86 },
  'Pontoon boat': { idle: [7, 0.3, 0.9, 1.25], run: [7, 0.56, 0.62, 1.08], start: [6, 0.72] },
  'Golf cart': { idle: [8, 0.22, 0.82, 1.3], start: [6, 1.05] },
  // Electric cars hum at a crawl, then the motor's own note climbs with speed.
  'Tesla Model 3': { idle: [9, 0.14, 1, 1.7], run: [9, 0.36, 0.62, 1.85], skid: true },
  'Tesla Model Y': { idle: [9, 0.15, 0.84, 1.4], run: [9, 0.38, 0.5, 1.5], skid: true },
  Cybertruck: { idle: [10, 0.13, 0.7, 1.05], run: [10, 0.4, 0.55, 1.5], skid: true },
  Cybercab: { idle: [11, 0.12, 1.5, 2.1], run: [13, 0.44, 0.75, 1.35], skid: true },
  Waymo: { idle: [11, 0.13, 1.12, 1.6], run: [11, 0.4, 0.6, 1.4], skid: true },
  Zoox: { idle: [10, 0.12, 1.05, 1.5], run: [12, 0.42, 0.7, 1.3], skid: true },
  // Eight big propellers: a quadcopter's chorus at under half speed.
  Grackle: { run: [8, 0.72, 0.4, 0.56], hovers: true },
  Bike: { run: [14, 0.62, 0.7, 1.3], coast: [15, 0.32, 0.7, 1.3] },
  Pedicab: { run: [16, 0.9, 0.6, 1.05] },
  'E-scooter': { run: [17, 0.32, 0.75, 1.7] },
}

/** Every recording a vehicle can play from the on-demand groups. */
export const takes = (v: Voice) =>
  [
    v.idle && 'motor-idle#' + v.idle[0],
    v.run && 'motor-run#' + v.run[0],
    v.coast && 'motor-run#' + v.coast[0],
    v.start && 'motor-start#' + v.start[0],
  ].filter((k): k is string => !!k)

export type Motor = { speed: number; load: number; gear: number }
const clamp = (v: number) => Math.max(0, Math.min(1, v))

// Where first gear ends and each later one begins, as a share of top speed.
const shift = (gear: number, gears: number) => (gear / gears) ** 0.85

/** The gear for a speed. It changes down later than up, so a steady speed never hunts. */
export function gearAt(share: number, gear: number, gears: number) {
  while (gear < gears - 1 && share > shift(gear + 1, gears)) gear++
  while (gear > 0 && share < shift(gear, gears) * 0.86) gear--
  return gear
}

/** Follows a vehicle: its speed (m/s), how hard it is pulling (-1 to 1) and its gear. */
export function follow(m: Motor, v: Voice, speed: number, top: number, accel: number, dt: number) {
  const pull = Math.max(-1, Math.min(1, ((speed - m.speed) / Math.max(dt, 0.001) / accel) * 1.6))
  m.load += (pull - m.load) * (1 - Math.exp(-dt / 0.14))
  m.speed = speed
  m.gear = gearAt(clamp(speed / top), m.gear, v.gears ?? 1)
}

/** Engine speed from idle (0) to the red line (1). */
export function revs(m: Motor, v: Voice, top: number) {
  const share = clamp(m.speed / top),
    gears = v.gears ?? 1
  if (gears === 1) return share
  // First gear pulls from rest. The others start part-way up, each a little higher.
  const low = m.gear ? shift(m.gear, gears) * 0.86 : 0,
    high = shift(m.gear + 1, gears),
    floor = m.gear ? 0.36 + (0.16 * m.gear) / gears : 0
  return clamp(floor + (0.78 + (0.22 * m.gear) / (gears - 1) - floor) * clamp((share - low) / (high - low)))
}

/** The loops a vehicle plays now: at most an idle and one running take. */
export function layers(m: Motor, v: Voice, top: number): { idle?: Layer; run?: Layer } {
  const r = revs(m, v, top),
    // Throttle opens an engine up; lifting off lets it fall back.
    effort = 0.8 + 0.2 * Math.max(0, m.load) - 0.22 * Math.max(0, -m.load),
    out: { idle?: Layer; run?: Layer } = {}
  if (v.idle) {
    const [take, volume, rest, full] = v.idle
    // Alone, the idle take is the whole engine; otherwise it hands over early.
    const level = v.run ? Math.cos((clamp(r / 0.42) * Math.PI) / 2) : 1 + 0.5 * r
    if (level > 0.01) out.idle = { key: 'motor-idle#' + take, volume: volume * level, rate: rest + (full - rest) * r }
  }
  const run = v.coast && m.load < 0.05 ? v.coast : v.run
  if (run && (v.idle || v.hovers || m.speed > 0.2)) {
    const [take, volume, low, high] = run
    const level = v.idle ? Math.sin((clamp(r / 0.42) * Math.PI) / 2) * (0.72 + 0.28 * r) : 0.55 + 0.45 * r
    if (level > 0.01)
      out.run = { key: 'motor-run#' + take, volume: volume * level * effort, rate: low + (high - low) * r }
  }
  return out
}
