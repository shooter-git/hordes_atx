import { bazooka, rocketLauncher, stays } from './launchers'

// The hands' work on each kind of action: keyed moves of the gun, the left
// and right hands and the gun's own parts through one reload, and through the
// stroke between two shots. Times are fractions of the reload the simulation
// runs, so the last beat is always done when the gun can fire again.
export type Move = { x: number; y: number; z: number; rx: number; ry: number; rz: number }
export const still = (): Move => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 })
// [time, x, y, z, rx, ry, rz]
export type Key = [number, ...number[]]
const names = ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const
export function along(keys: Key[], t: number, out: Move = still()) {
  let i = 0
  while (i < keys.length - 1 && t > keys[i + 1][0]) i++
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]
  const u = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 1
  const k = u * u * (3 - 2 * u)
  for (let j = 0; j < 6; j++) {
    const p = a[j + 1] ?? 0, q = b[j + 1] ?? 0
    out[names[j]] = p + (q - p) * k
  }
  return out
}
// The same keys without a stop at each: how something heavy is swung about.
export function sweep(keys: Key[], t: number, out: Move = still()) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++
  const long = keys[i + 1][0] - keys[i][0], u = Math.min(1, Math.max(0, (t - keys[i][0]) / long))
  for (let j = 1; j <= 6; j++) {
    const at = (k: number) => keys[k][j] ?? 0
    const slope = (k: number) => (k < 0 || k > keys.length - 2 ? 0 : (at(k + 1) - at(k)) / (keys[k + 1][0] - keys[k][0]))
    // Level where it turns back, so it never swings past a key.
    const lean = (k: number) => {
      const a = slope(k - 1), b = slope(k)
      return a * b > 0 ? Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.abs(a), 3 * Math.abs(b)) : 0
    }
    const v = 1 - u
    out[names[j - 1]] = at(i) * v * v * (1 + 2 * u) + at(i + 1) * u * u * (3 - 2 * u) + long * u * v * (v * lean(i) - u * lean(i + 1))
  }
  return out
}
export const between = (t: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
// Up over a, held, and down again over the same length before b.
export const hump = (t: number, a: number, up: number, down: number, b: number) => between(t, a, up) * (1 - between(t, down, b))

export type Kind = 'mag' | 'gate' | 'tube' | 'break' | 'cylinder' | 'single' | 'span' | 'nock' | 'toss' | 'rear'
// Nothing to rack after a fresh magazine: the nail gun has no slide, and the
// scoped rifle's bolt has already been worked after the last shot.
export const racked = (name: string) => name !== 'Nail gun' && name !== 'Scoped rifle'
export const kinds: Record<string, Kind> = {
  Pistol: 'mag', Rifle: 'mag', 'Scoped rifle': 'mag', 'Nail gun': 'mag',
  Shotgun: 'tube', 'Lever-action': 'gate', 'Double-barrel': 'break',
  Revolver: 'cylinder', 'Flare gun': 'single', Crossbow: 'span', 'Compound bow': 'nock',
  [rocketLauncher]: 'toss', [bazooka]: 'rear',
}
// What works the action between shots, and when after the shot (seconds).
export const strokes: Record<string, { kind: 'bolt' | 'lever' | 'pump'; from: number; to: number }> = {
  'Scoped rifle': { kind: 'bolt', from: 0.2, to: 0.86 },
  'Lever-action': { kind: 'lever', from: 0.13, to: 0.52 },
  Shotgun: { kind: 'pump', from: 0.2, to: 0.62 },
}

// rod: the closed fist again, square to what it holds and turned along it.
export type Fist = 'support' | 'mag' | 'rod'
export type Work = {
  gun: Move
  // The left hand: at its rest on the gun (0) or following its own path (1).
  left: Move
  leftFree: number
  fist: Fist
  right: Move
  // The right hand off the grip, 0 to 1.
  rightFree: number
  parts: Map<string, Move & { hide?: boolean }>
  // A round in the working hand.
  round?: Move
  // Seconds since the whole weapon was let go.
  gone?: number
}
export const idle = (): Work => ({ gun: still(), left: still(), leftFree: 0, fist: 'support', right: still(), rightFree: 0, parts: new Map() })
export type Job = {
  u: number
  time: number
  empty: boolean
  rounds: number
  // Where the magazine or port is, and which way the well slopes.
  well: { x: number; y: number; z: number; slant: number }
  long: boolean
  has: (part: string) => boolean
}
// Beats that knock the gun: [time, lift, tilt back, roll]. They cross into the
// recoil spring as they pass, so a magazine seats with a shove.
export const beats: Record<Kind, (j: { empty: boolean }) => [number, number, number, number][]> = {
  mag: (j) => [[0.1, -0.05, -0.3, 0.2], [0.57, 0.24, 1.1, -0.4], ...(j.empty ? ([[0.77, 0, 0.5, 0.6], [0.835, 0, -1.5, -0.3]] as [number, number, number, number][]) : [])],
  tube: () => [[0.9, 0, 0.7, 0.2], [0.95, 0, -0.9, 0]],
  gate: () => [[0.5, 0.06, 0.2, 0.25]],
  break: () => [[0.1, -0.1, -1.4, 0], [0.38, -0.05, -0.4, 0], [0.57, -0.05, -0.4, 0], [0.86, 0.12, 1.9, 0]],
  cylinder: () => [[0.13, 0, 0, 0.7], [0.26, 0.1, 1.1, 0], [0.56, -0.04, -0.4, 0.2], [0.87, 0, 0, -1.4]],
  single: () => [[0.14, -0.05, -1, 0], [0.45, -0.05, -0.4, 0], [0.84, 0.1, 1.3, 0]],
  span: () => [[0.5, 0, 0.9, 0], [0.8, -0.03, -0.3, 0]],
  nock: () => [[0.72, 0, 0, 0.25]],
  toss: () => [[0.77, -0.12, -0.5, 0.3]],
  rear: () => [[0.35, 0.03, 0.15, -0.1], [0.6, 0.1, 0.35, -0.35], [0.7, -0.05, 0.1, 0.3], [0.94, -0.14, -0.45, 0.25]],
}
const part = (w: Work, name: string, hide = false) => {
  let m = w.parts.get(name)
  if (!m) w.parts.set(name, (m = { ...still() }))
  m.hide = hide
  return m
}

// A spent tube comes off the shoulder, muzzle first and straight down out of the
// view of what it has hit, and is flung away to the left below it: `t` seconds
// after its shot, over before the shot is.
export const letGo = 0.78
export function cast(t: number): Work {
  const w = idle()
  w.gun = sweep([
    [stays, 0, 0, 0],
    [0.62, -0.05, -0.12, -0.08, -0.2, 0.08, 0.12],
    [letGo, -0.31, -0.22, -0.2, -0.24, 0.66, 0.6],
    [0.98, -0.25, -0.46, -0.12, -0.5, 0.9, 0.8],
  ], t)
  part(w, 'load', true)
  if (t < letGo) return w
  w.gone = t - letGo
  // The hands part once it has left them.
  w.left = { x: -0.05, y: 0.017 - 0.25 * w.gone, z: -0.3 + 0.2 * w.gone, rx: 0, ry: 0, rz: 0 }
  w.leftFree = between(w.gone, 0, 0.12)
  return w
}

export function reload(kind: Kind, j: Job): Work {
  if (kind === 'toss') {
    // The next one comes up from the right side, where it hung, and the left
    // hand takes hold of it on the way.
    const t = j.u * j.time, away = 0.4, w = cast(stays + Math.min(t, away))
    if (t >= away) {
      const { x, y, z, rx, ry, rz } = w.gun
      w.gun = sweep([
        [away, x, y, z, rx, ry, rz],
        [0.66, 0.06, -0.62, 0.06, 0.5, 0.2, -0.2],
        [1.15, 0.05, -0.12, -0.1, 0.42, 0.06, -0.12],
        [1.85, 0.005, 0.035, -0.02, 0.05, 0, 0.02],
        [j.time, 0, 0, 0],
      ], t)
      w.parts.clear()
      w.leftFree = 1 - between(t, 0.6, 1.1)
      w.gone = undefined
    }
    return w
  }
  const w = idle(), { u, well } = j
  const s = Math.sin(well.slant), c = Math.cos(well.slant)
  // d metres out of the well, along its slope.
  const out = (d: number) => ({ y: -d * c, z: d * s })
  if (kind === 'mag') {
    const turn = hump(u, 0, 0.13, 0.62, 0.72), rack = j.empty ? hump(u, 0.64, 0.74, 0.86, 1) : 0
    // Tip the well in toward the left hand, then level off for the slide.
    w.gun = j.long
      ? { x: -0.03 * turn, y: 0.06 * turn + 0.02 * rack, z: 0.02 * turn, rx: 0.24 * turn + 0.03 * rack, ry: 0.16 * turn + 0.1 * rack, rz: -0.46 * turn + 0.22 * rack }
      : { x: -0.06 * turn - 0.05 * rack, y: 0.075 * turn + 0.045 * rack, z: 0.05 * turn + 0.05 * rack, rx: 0.4 * turn + 0.05 * rack, ry: 0.2 * turn + 0.16 * rack, rz: -0.34 * turn - 0.2 * rack }
    // The old magazine: let fall from an empty gun, drawn out of a loaded one.
    const mag = part(w, 'mag')
    const pulled = j.empty ? 0.5 * 9.8 * (Math.max(0, u - 0.1) * j.time) ** 2 : 0.3 * between(u, 0.12, 0.25) + 0.05 * between(u, 0.09, 0.13)
    // The new one: up from the belt, lined up under the well, then home.
    const below = 0.3 * (1 - between(u, 0.3, 0.44)) + 0.055 * (1 - between(u, 0.52, 0.57)) + 0.05 * (1 - between(u, 0.44, 0.52))
    const fresh = u > 0.29
    const d = fresh ? below : pulled
    const o = out(d)
    const drift = fresh ? 1 - between(u, 0.32, 0.47) : j.empty ? 0 : between(u, 0.15, 0.25)
    Object.assign(mag, { x: -0.07 * drift, y: o.y, z: o.z + 0.05 * drift, rx: 0.35 * drift, rz: -0.4 * drift, hide: !fresh && (d > 0.42 || u > 0.27) })
    const reach = j.empty ? 0.27 : 0.03
    // The left hand leaves the gun, fetches and seats, and comes home.
    const grab = j.empty ? between(u, 0, 0.12) : 1
    const hand = fresh || !j.empty ? { x: well.x + mag.x, y: well.y + mag.y, z: well.z + mag.z, rx: mag.rx, ry: 0, rz: mag.rz } : { x: -0.09, y: well.y - 0.3 * grab, z: well.z + 0.04, rx: 0.2, ry: 0, rz: -0.3 }
    // Its heel gives the last push.
    hand.y -= 0.022 * between(u, 0.5, 0.57)
    w.fist = u > (j.empty ? 0.2 : 0.06) && u < (j.empty ? 0.9 : 0.72) ? 'mag' : 'support'
    w.left = hand
    w.leftFree = between(u, 0, j.empty ? 0.12 : 0.1) * (1 - between(u, j.empty ? 0.88 : 0.64, j.empty ? 0.99 : 0.8))
    if (j.empty) {
      // Over the top (or to the side handle) to run the action.
      const to = between(u, 0.6, 0.72), pull = between(u, 0.74, 0.79) * (1 - between(u, 0.815, 0.835))
      const at = j.long ? { x: -0.045, y: 0.09, z: -0.06 } : { x: -0.012, y: 0.115, z: 0.005 }
      const travel = j.long ? 0.06 : 0.038
      const lift = Math.sin(to * Math.PI) * -0.05
      hand.x += (at.x - hand.x) * to + lift
      hand.y += (at.y - hand.y) * to
      hand.z += (at.z + travel * between(u, 0.74, 0.79) - hand.z) * to
      hand.rx += ((j.long ? -0.9 : -1.35) - hand.rx) * to
      hand.rz += ((j.long ? -0.2 : 0) - hand.rz) * to
      // Held open until it is let go.
      const open = j.long ? pull : Math.max(1 - between(u, 0.815, 0.835), pull)
      part(w, 'action').z = open
    }
    void reach
    return w
  }
  if (kind === 'tube') {
    const roll = hump(u, 0, 0.1, 0.78, 0.88), pump = j.empty ? hump(u, 0.88, 0.91, 0.925, 0.955) : 0
    w.gun = { x: -0.03 * roll, y: 0.085 * roll, z: 0.03 * roll, rx: 0.26 * roll, ry: 0.16 * roll, rz: -0.5 * roll }
    const n = Math.max(1, Math.min(4, j.rounds)), first = 0.1, step = 0.68 / n
    const i = Math.min(n - 1, Math.floor((u - first) / step)), v = (u - first - i * step) / step
    const inside = u > first && u < first + 0.68
    // Each shell: up from the belt, to the port, thumbed forward into the tube.
    const h = along([
      [0, well.x - 0.09, well.y - 0.3, well.z + 0.1, 0.3, 0, -0.3],
      [0.42, well.x - 0.012, well.y - 0.05, well.z + 0.04, 0.1, 0, -0.1],
      [0.56, well.x, well.y - 0.028, well.z + 0.02],
      [0.74, well.x, well.y - 0.02, well.z - 0.035],
      [1, well.x - 0.09, well.y - 0.3, well.z + 0.1, 0.3, 0, -0.3],
    ], inside ? v : u <= first ? 0 : 1)
    w.left = h
    w.fist = u > 0.05 && u < 0.84 ? 'mag' : 'support'
    w.leftFree = between(u, 0, first) * (1 - between(u, 0.78, 0.88))
    if (inside && v < 0.72) w.round = { ...h, x: h.x + 0.004, y: h.y + 0.028, z: h.z - 0.03, rx: 0, rz: 0 }
    part(w, 'pump').z = pump
    w.left.z += 0
    return w
  }
  if (kind === 'gate') {
    // One round a cycle, pressed through the gate in the receiver's right side.
    // The rifle lies over on its left, so the gate faces up to the eye.
    w.gun = { x: -0.07, y: 0.02, z: 0, rx: 0.12, ry: 0.02, rz: 1.1 }
    const h = along([
      [0, 0.07, -0.2, 0.05, 0.4, 0, 0.3],
      [0.4, 0.045, 0.03, -0.02, 0.2, 0, 0.5],
      [0.62, 0.03, 0.035, -0.055, 0.1, 0, 0.5],
      [1, 0.07, -0.2, 0.05, 0.4, 0, 0.3],
    ], u)
    w.right = h
    w.rightFree = 1
    if (u > 0.06 && u < 0.6) w.round = { ...h, x: h.x - 0.004, y: h.y - 0.02, z: h.z - 0.03, rx: 0, rz: 0 }
    return w
  }
  if (kind === 'break' || kind === 'single') {
    const pair = kind === 'break'
    const open = hump(u, 0.05, 0.15, 0.8, 0.86)
    // Muzzle down on its hinge, breech up to the eye.
    w.gun = j.has('barrels')
      ? { x: -0.045 * open, y: 0.02 * open, z: 0.04 * open, rx: 0.2 * open, ry: 0.2 * open, rz: -0.12 * open }
      : { x: -0.045 * open, y: 0.05 * open, z: 0.04 * open, rx: -0.3 * open, ry: 0.3 * open, rz: -0.35 * open }
    part(w, 'barrels').rx = -open
    const load = part(w, 'load')
    // Spent shells jump clear; fresh ones go in one after the other.
    load.hide = u > 0.17 && u < (pair ? 0.56 : 0.46)
    const drop = pair ? [0.38, 0.57] : [0.46]
    const h = along(
      pair
        ? [[0, -0.02, 0.02, -0.2], [0.16, -0.12, -0.3, 0.05, 0.3, 0, -0.3], [0.31, -0.05, 0.08, 0.09, 0.5, 0, -0.4], [0.38, -0.018, 0.045, 0.02, 0.3, 0, -0.3], [0.46, -0.03, 0.09, 0.07, 0.5, 0, -0.4], [0.57, 0.005, 0.045, 0.02, 0.3, 0, -0.3], [0.68, -0.07, -0.02, 0, 0.2, 0, -0.2], [0.78, -0.03, -0.03, -0.2]]
        : [[0, -0.05, -0.1, 0], [0.18, -0.12, -0.3, 0.05, 0.3, 0, -0.3], [0.36, -0.03, 0.07, 0.05, 0.4, 0, -0.4], [0.46, -0.012, 0.045, -0.01, 0.3, 0, -0.3], [0.64, -0.05, -0.03, -0.09, 0.1, 0, -0.2], [0.84, -0.03, 0, -0.12]],
      u
    )
    w.left = h
    w.fist = u > 0.08 && u < 0.74 ? 'mag' : 'support'
    w.leftFree = between(u, 0.05, 0.15) * (1 - between(u, 0.7, 0.82))
    if (u > 0.2 && u < drop[drop.length - 1]) w.round = { ...h, x: h.x + 0.012, y: h.y - 0.005, z: h.z - 0.035, rx: -0.1, rz: 0 }
    return w
  }
  if (kind === 'cylinder') {
    const open = hump(u, 0.06, 0.14, 0.8, 0.88)
    const tip = hump(u, 0.17, 0.25, 0.3, 0.42), fill = hump(u, 0.34, 0.46, 0.62, 0.74)
    // Out to the left, muzzle up to clear it, muzzle down to fill it, shut.
    w.gun = { x: -0.06 * open, y: 0.05 * open + 0.03 * tip, z: 0.03 * open, rx: 0.12 * open + 0.7 * tip - 0.3 * fill, ry: 0.15 * open, rz: -0.25 * open }
    part(w, 'cylinder').rz = open
    part(w, 'load', u > 0.26 && u < 0.52)
    part(w, 'rod').z = hump(u, 0.22, 0.26, 0.28, 0.32)
    const h = along([
      [0, -0.06, -0.12, 0],
      [0.14, -0.075, -0.03, -0.03, 0.1, 0, -0.5],
      [0.3, -0.075, -0.02, -0.03, 0.1, 0, -0.5],
      [0.38, -0.12, -0.3, 0.05, 0.3, 0, -0.3],
      [0.5, -0.05, 0.06, 0.08, 0.7, 0, -0.4],
      [0.56, -0.045, 0.045, 0.035, 0.6, 0, -0.3],
      [0.64, -0.06, 0.05, 0.07, 0.6, 0, -0.4],
      [0.78, -0.085, -0.02, -0.02, 0.1, 0, -0.6],
      [0.87, -0.05, -0.01, -0.03, 0.1, 0, -0.5],
      [1, -0.12, -0.3, 0.05],
    ], u)
    w.left = h
    w.fist = 'mag'
    w.leftFree = between(u, 0, 0.1) * (1 - between(u, 0.9, 1))
    if (u > 0.36 && u < 0.55) w.round = { ...h, x: h.x + 0.01, y: h.y - 0.01, z: h.z - 0.035, rx: 0, rz: 0 }
    return w
  }
  if (kind === 'span') {
    const dip = hump(u, 0, 0.16, 0.5, 0.64), lay = hump(u, 0.56, 0.66, 0.84, 0.97)
    w.gun = { x: -0.05 * dip - 0.02 * lay, y: -0.02 * dip + 0.02 * lay, z: 0.07 * dip, rx: -0.42 * dip - 0.08 * lay, ry: 0.18 * dip + 0.1 * lay, rz: -0.1 * dip - 0.25 * lay }
    // The hand hauls the string from the limbs back to the latch.
    const pull = between(u, 0.2, 0.5)
    part(w, 'string').z = pull - 1
    part(w, 'load', u < 0.68)
    const h = along([
      [0, -0.03, -0.02, -0.25],
      [0.18, -0.02, 0.085, -0.3, 0, 0, -0.7],
      [0.22, -0.01, 0.075, -0.3, 0, 0, -0.7],
      [0.5, -0.01, 0.075, -0.09, 0.2, 0, -0.7],
      [0.6, -0.13, -0.25, 0.02, 0.3, 0, -0.3],
      [0.74, -0.03, 0.09, -0.16, 0.1, 0, -0.6],
      [0.8, -0.02, 0.075, -0.18, 0.1, 0, -0.6],
      [0.96, -0.04, -0.03, -0.25],
    ], u)
    w.left = h
    w.fist = u > 0.08 && u < 0.9 ? 'mag' : 'support'
    w.leftFree = between(u, 0, 0.14) * (1 - between(u, 0.84, 0.97))
    return w
  }
  if (kind === 'rear') {
    // Down off the shoulder and round under the eye until the open back is in
    // front of it, muzzle out to the right. Then the same way back.
    const low = [0.13, -0.24, -0.18, 0.16, -0.5, 0.06] as const, open = [0.4, -0.25, -0.47, -0.48, -1.15, 0] as const
    w.gun = sweep([[0, 0, 0, 0], [0.05, 0, 0.01, -0.03, 0.04], [0.13, ...low], [0.24, ...open], [0.5, open[0] - 0.01, open[1], open[2], -0.46, -1.13, 0.02], [0.74, ...open], [0.86, ...low], [0.96, 0, 0.012, -0.01, 0.02], [1, 0, 0, 0]], u)
    // How far the next rocket still is from its place, up from the belt and in
    // from behind. The hand has it by the motor, as far as the hand can go.
    const seat = well.z - 0.268, inside = 0.255, home = 0.62
    const r = sweep([
      [0.12, -0.02, -0.5, 0.52, 1.1, 0.5],
      [0.2, -0.05, -0.36, 0.56, 0.95, 0.35],
      [0.29, -0.03, -0.06, 0.58, 0.3, 0.06],
      [0.345, 0, 0, 0.525],
      [0.46, 0, 0, inside],
      [0.535, 0, 0, inside],
      [home, 0, 0, 0],
    ], u)
    part(w, 'load', u < home)
    if (u > 0.1 && u < home) w.round = { ...r, x: well.x + r.x, y: well.y + r.y, z: seat + r.z }
    // Back round behind the tail to push it home, onto the near side to snap the
    // latch on it, and past the open end to the front grip again: the arm never
    // reaches across the tube.
    const s = Math.sin(r.rx), c = Math.cos(r.rx), grip = 0.078, tail = 0.25 + 0.052
    const from = { x: grip * c * Math.sin(r.ry), y: -grip * s, z: grip * c * Math.cos(r.ry) }
    const past = u > 0.46 ? sweep([[0.46, 0, 0, grip], [0.485, -0.045, -0.035, grip + 0.06], [0.515, -0.03, -0.02, tail + 0.02], [0.535, 0, 0, tail]], u) : undefined
    const at = past ?? from
    const hand = { x: well.x + r.x + at.x, y: well.y + r.y + at.y + 0.07, z: seat + r.z + at.z, rx: r.rx - 1.335, ry: r.ry, rz: 0 }
    w.left = u < home + 0.01 ? hand : sweep([
      [home + 0.01, hand.x, hand.y, hand.z, hand.rx],
      [0.665, well.x + 0.05, well.y + 0.16, well.z + 0.03, -1.3],
      [0.695, well.x + 0.055, well.y + 0.095, well.z - 0.045, -1.335],
      [0.72, well.x + 0.055, well.y + 0.097, well.z - 0.045, -1.335],
      [0.75, well.x + 0.08, well.y + 0.02, well.z + 0.07, -1.2],
      [0.785, well.x - 0.08, well.y - 0.05, well.z + 0.03, -0.9],
      [0.825, well.x - 0.3, well.y - 0.02, well.z - 0.3, -0.4],
      [0.9, -0.05, -0.06, -0.3, 0],
    ], u)
    w.fist = u > 0.09 && u < 0.81 ? 'rod' : 'support'
    w.leftFree = between(u, 0.03, 0.12) * (1 - between(u, 0.82, 0.92))
    return w
  }
  // A bow: an arrow from the quiver, laid across the rest and clipped on.
  const lay = hump(u, 0, 0.3, 0.7, 0.98)
  w.gun = { x: -0.03 * lay, y: -0.02 * lay, z: 0.02 * lay, rx: 0.05 * lay, ry: 0.08 * lay, rz: -0.24 * lay }
  const carry = along([
    [0, -0.16, -0.32, 0.2, -0.5, 0.2, 0],
    [0.3, -0.16, -0.32, 0.2, -0.5, 0.2, 0],
    [0.56, -0.035, 0.012, 0.14, -0.08, 0.05, 0],
    [0.72, 0, 0, 0, 0, 0, 0],
    [1, 0, 0, 0],
  ], u)
  const load = part(w, 'load', u < 0.3)
  Object.assign(load, carry)
  w.left = { x: carry.x - 0.012, y: carry.y + 0.03 + 0.02, z: carry.z + 0.2, rx: 0.3, ry: 0, rz: -0.5 }
  w.fist = 'mag'
  w.leftFree = 1
  return w
}

// The stroke between two shots, v from 0 to 1. The part's own travel is given
// as a fraction; the hand that works it moves with it.
export function stroke(kind: 'bolt' | 'lever' | 'pump', v: number, handle: { x: number; y: number; z: number }): Work {
  const w = idle()
  if (kind === 'pump') {
    const back = hump(v, 0, 0.42, 0.5, 0.95)
    part(w, 'pump').z = back
    w.gun.rx = 0.03 * back
    w.gun.z = 0.012 * back
    return w
  }
  if (kind === 'lever') {
    const open = hump(v, 0, 0.45, 0.52, 1)
    part(w, 'lever').rx = open
    w.gun = { x: 0, y: -0.006 * open, z: 0.01 * open, rx: 0.07 * open, ry: 0, rz: -0.05 * open }
    return w
  }
  // Up, back, forward, down. The right hand leaves the grip for the handle.
  const up = hump(v, 0.18, 0.32, 0.72, 0.84), back = hump(v, 0.32, 0.5, 0.55, 0.72)
  const bolt = part(w, 'bolt')
  bolt.rz = up
  bolt.z = back
  const at = hump(v, 0, 0.18, 0.84, 1)
  w.right = {
    x: handle.x + 0.012 - 0.03 * up,
    y: handle.y + 0.07 + 0.035 * up,
    z: handle.z + 0.075 * back,
    // Palm over the handle, knuckles forward.
    rx: 0.3, ry: 0, rz: 1.2,
  }
  w.rightFree = at
  w.gun = { x: 0, y: -0.004 * at, z: 0.006 * back, rx: 0.012 * back, ry: 0.01 * at, rz: -0.07 * up - 0.03 * at }
  return w
}
