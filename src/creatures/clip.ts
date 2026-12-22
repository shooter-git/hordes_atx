// Moves written as poses. A pose turns some bones by degrees about the model's
// own axes (x right, y up, the face toward -z), and may shift one ('hips:at',
// metres). Every bone rests unturned, so {thigh_l: [30, 0, 0]} always means
// the leg swung thirty degrees forward, whatever its parents rest at.
//
// A bone needs a key only where it does something: between its own keys it
// follows a smooth curve that never overshoots them, so an arm can lead and
// the hand arrive late by giving them different times.
import * as T from 'three'

export type Turn = readonly [x: number, y: number, z: number]
export type Pose = { readonly [bone: string]: Turn }
export type ClipSpec = {
  /** Seconds. A looping clip's last key should match its first. */
  time: number
  loop?: boolean
  keys: readonly (readonly [at: number, pose: Pose])[]
}

type Track = { bone: number; shift: boolean; t: number[]; v: number[][]; m: number[][] }
export type Clip = { time: number; loop: boolean; tracks: Track[] }

/** The same pose on the other side: _l and _r trade places. */
export function mirror(pose: Pose): Pose {
  const out: { [bone: string]: Turn } = {}
  for (const [k, [x, y, z]] of Object.entries(pose)) {
    const other = k.replace(/_([lr])(?=$|:|\d)/, (_, s) => (s === 'l' ? '_r' : '_l'))
    out[other] = k.endsWith(':at') ? [-x, y, z] : [x, -y, -z]
  }
  return out
}
export const mirrored = (c: ClipSpec): ClipSpec => ({ ...c, keys: c.keys.map(([t, p]) => [t, mirror(p)]) })
/** Several poses laid over each other; later ones win where they share a bone. */
export const mix = (...poses: Pose[]): Pose => Object.assign({}, ...poses)

export function compile(spec: ClipSpec, bones: readonly string[], name = ''): Clip {
  const tracks = new Map<string, Track>()
  for (const [t, pose] of spec.keys)
    for (const [key, turn] of Object.entries(pose)) {
      const shift = key.endsWith(':at'),
        bone = bones.indexOf(shift ? key.slice(0, -3) : key)
      if (bone < 0) throw new Error(`Clip ${name}: no bone called ${key}`)
      let track = tracks.get(key)
      if (!track) tracks.set(key, (track = { bone, shift, t: [], v: [], m: [] }))
      track.t.push(t)
      track.v.push(shift ? [...turn] : turn.map((d) => (d * Math.PI) / 180))
    }
  for (const k of tracks.values()) {
    const n = k.t.length
    for (let i = 0; i < n; i++)
      k.m.push(
        [0, 1, 2].map((a) => {
          // Fritsch-Carlson: flat at a turning point, else between the two slopes.
          let p = i - 1,
            q = i + 1,
            before = 0,
            after = 0
          if (spec.loop && n > 2) {
            if (p < 0) {
              p = n - 2
              before = spec.time
            }
            if (q >= n) {
              q = 1
              after = spec.time
            }
          } else if (p < 0 || q >= n) return 0
          const s0 = (k.v[i][a] - k.v[p][a]) / Math.max(1e-6, k.t[i] - k.t[p] + before),
            s1 = (k.v[q][a] - k.v[i][a]) / Math.max(1e-6, k.t[q] - k.t[i] + after)
          return s0 * s1 <= 0 ? 0 : (2 * s0 * s1) / (s0 + s1)
        })
      )
  }
  return { time: spec.time, loop: !!spec.loop, tracks: [...tracks.values()] }
}

const euler = new T.Euler(),
  q = new T.Quaternion(),
  was = new T.Quaternion()
/** Writes the clip's pose at a time: turns as quaternions, shifts as metres, a weight at a time. */
export function sample(c: Clip, time: number, turn: Float32Array, shift: Float32Array, weight = 1) {
  const t = c.loop ? ((time % c.time) + c.time) % c.time : Math.min(c.time, Math.max(0, time))
  for (const k of c.tracks) {
    const n = k.t.length
    let i = 0
    while (i < n - 1 && k.t[i + 1] <= t) i++
    const v = [0, 0, 0]
    if (i >= n - 1 || t <= k.t[0]) for (let a = 0; a < 3; a++) v[a] = k.v[t <= k.t[0] ? 0 : n - 1][a]
    else {
      const h = k.t[i + 1] - k.t[i],
        u = (t - k.t[i]) / h,
        u2 = u * u,
        u3 = u2 * u
      for (let a = 0; a < 3; a++)
        v[a] =
          (2 * u3 - 3 * u2 + 1) * k.v[i][a] +
          (u3 - 2 * u2 + u) * h * k.m[i][a] +
          (3 * u2 - 2 * u3) * k.v[i + 1][a] +
          (u3 - u2) * h * k.m[i + 1][a]
    }
    if (k.shift) for (let a = 0; a < 3; a++) shift[k.bone * 3 + a] += (v[a] - shift[k.bone * 3 + a]) * weight
    else {
      q.setFromEuler(euler.set(v[0], v[1], v[2], 'YXZ'))
      const o = k.bone * 4
      if (weight >= 1) q.toArray(turn, o)
      else was.fromArray(turn, o).slerp(q, weight).toArray(turn, o)
    }
  }
}
