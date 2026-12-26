// Writes src/data/springsCliff.json: the beds of the cliff at Barton Springs, for
// src/springsCliff.ts to read. They are laid against the ground as the game
// draws it, triangle by triangle, which takes too long to do on a phone. Run
// after anything that changes the ground, the shelf or the cliff there:
//
//   npx tsx pipeline/springs-cliff.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cliffFoot, laidBeds, waver, type Bed, type Data, type Joint, type Spot } from '../src/springsCliff'
import { shapes } from '../src/springsGround'
import { dice } from '../src/springsKit'
import { springsSheet } from '../src/springsSheet'
import { unpackZilker, type Zilker } from '../src/zilker'

const west = -3109.4,
  east = -2984.8,
  brink = 1263,
  grain = 0.1

/** Columns lie this far apart along the cliff, and places in them as far as `grain`. */
const pace = 0.05
const [X, Z, wide, deep] = [-3112, 1239, 2580, 256]
const column = (x: number) => Math.max(0, Math.min(wide - 1, Math.round((x - X) / pace)))
/** The first column at or beyond a place. */
const next = (x: number) => X + Math.ceil((x - X) / pace) * pace
/** The ground as it is drawn there, and what one walks on. */
export function drawnGround(park: Zilker) {
  const sheet = springsSheet(park)
  let done = sheet.next()
  while (!done.done) done = sheet.next()
  const position = done.value.earth.getAttribute('position').array,
    index = done.value.earth.getIndex()!.array
  // The highest triangle over each place, and nothing where one walks.
  const slope = new Float32Array(wide * deep).fill(-Infinity)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3,
      ax = (position[a] - X) / pace,
      bx = (position[b] - X) / pace,
      cx = (position[c] - X) / pace,
      az = (position[a + 2] - Z) / grain,
      bz = (position[b + 2] - Z) / grain,
      cz = (position[c + 2] - Z) / grain,
      whole = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
    // A wall has no width from above.
    if (Math.abs(whole) < 1e-3) continue
    const last = Math.min(deep - 1, Math.max(az, bz, cz) + 1e-3),
      right = Math.min(wide - 1, Math.max(ax, bx, cx) + 1e-3)
    for (let q = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-3)); q <= right; q++)
      for (let r = Math.max(0, Math.ceil(Math.min(az, bz, cz) - 1e-3)); r <= last; r++) {
        const s = ((bx - q) * (cz - r) - (bz - r) * (cx - q)) / whole,
          t = ((cx - q) * (az - r) - (cz - r) * (ax - q)) / whole
        if (s < -1e-3 || t < -1e-3 || s + t > 1.001) continue
        const k = q * deep + r
        slope[k] = Math.max(slope[k], s * position[a + 1] + t * position[b + 1] + (1 - s - t) * position[c + 1])
      }
  }
  // The outlines of the plan, the first of two that overlap laid last.
  const which = new Int16Array(wide * deep).fill(-1)
  for (let i = shapes.length - 1; i >= 0; i--) {
    const { p, x, X: right, z, Z: bottom } = shapes[i]
    if (right < X || x > X + wide * pace || bottom < Z || z > Z + deep * grain) continue
    for (let q = Math.max(0, Math.ceil((x - X) / pace)); q <= Math.min(wide - 1, (right - X) / pace); q++) {
      const at = X + q * pace,
        cut: number[] = []
      for (let k = 0, j = p.length - 1; k < p.length; j = k++) if (p[k][0] > at !== p[j][0] > at) cut.push((p[k][1] + ((p[j][1] - p[k][1]) * (at - p[k][0])) / (p[j][0] - p[k][0]) - Z) / grain)
      cut.sort((m, n) => m - n)
      for (let k = 1; k < cut.length; k += 2) for (let r = Math.max(0, Math.ceil(cut[k - 1])); r <= Math.min(deep - 1, cut[k]); r++) which[q * deep + r] = i
    }
  }
  for (let k = 0; k < which.length; k++) if (which[k] >= 0 && shapes[which[k]].floor) slope[k] = -Infinity
  const place = (x: number, z: number) => column(x) * deep + Math.max(0, Math.min(deep - 1, Math.round((z - Z) / grain)))
  const walked = (x: number, z: number) => {
    const w = which[place(x, z)]
    return w >= 0 && !!shapes[w].floor
  }
  const ground = (x: number, z: number) => {
    const q = column(x) * deep,
      v = Math.max(0, Math.min(deep - 1.001, (z - Z) / grain)),
      r = Math.floor(v),
      m = slope[q + r],
      n = slope[q + r + 1]
    return m === -Infinity || n === -Infinity ? Math.max(m, n) : m + (n - m) * (v - r)
  }
  /** The height of the ground there, or of what one walks on. */
  const level = (x: number, z: number) => {
    const w = which[place(x, z)]
    return (w < 0 ? undefined : shapes[w].floor?.y(x, z)) ?? ground(x, z)
  }
  // The triangles again, by the metre along the cliff: an upright one is in none of the above.
  const near: number[][] = []
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    if (Math.max(position[a + 2], position[b + 2], position[c + 2]) < Z) continue
    for (let q = Math.max(0, Math.floor(Math.min(position[a], position[b], position[c]) - X)); q <= Math.min(130, Math.max(position[a], position[b], position[c]) - X); q++) (near[q] ??= []).push(i)
  }
  /** Whether anything of the ground stands before a place, within a step, for one who looks straight at the cliff. */
  const hidden = (x: number, y: number, z: number) =>
    near[Math.floor(x - X)]?.some((i) => {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3],
        [ax, ay, bx, by, cx, cy] = [position[a] - x, position[a + 1] - y, position[b] - x, position[b + 1] - y, position[c] - x, position[c + 1] - y],
        whole = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax),
        s = (bx * cy - by * cx) / whole,
        t = (cx * ay - cy * ax) / whole
      if (Math.abs(whole) < 1e-9 || s < 0 || t < 0 || s + t > 1) return false
      const at = z - (s * position[a + 2] + t * position[b + 2] + (1 - s - t) * position[c + 2])
      return at > 0.003 && at < 1.2
    }) ?? false
  return { slope, walked, ground, level, hidden }
}

/** The beds, laid twice: which ends have a neighbour is known only when all of them lie. */
export const laid = (land: ReturnType<typeof drawnGround>) => lay(land, lay(land, []).beds)
function lay(land: ReturnType<typeof drawnGround>, before: Bed[]) {
  const { slope, walked, ground, level } = land
  // On each column the search for a level goes on from the foot of the row below.
  const start = Int16Array.from({ length: wide }, (_, q) => Math.max(0, Math.round((cliffFoot(X + q * pace) - 0.6 - Z) / grain)))
  /** Where the slope comes up to a level, behind the shelf if that is in the way. */
  const meets = (x: number, h: number, foot = false) => {
    const q = column(x)
    for (let i = start[q]; Z + i * grain < brink; i++) {
      const here = slope[q * deep + i]
      if (here < h) continue
      if (foot) start[q] = i
      const before = i ? slope[q * deep + i - 1] : -Infinity
      // The wall behind what one walks on stands somewhere between the two.
      return Z + grain * (before > -Infinity && before < h ? i - 1 + (h - before) / (here - before) : Math.max(0, i - 1))
    }
    return brink
  }

  const out: Bed[] = [],
    joints: Joint[] = []
  let lo = 1.3
  for (let row = 0; lo < 9.2; row++) {
    const high = 0.28 + 0.5 * dice(row, 11)
    /** Where a bed's middle, its foot and its top lie against the slope, and whether the shelf runs before it. */
    const known: ReturnType<typeof look>[] = []
    const lie = (x: number) => {
      const q = column(x)
      return (known[q] ??= look(X + q * pace))
    }
    const look = (u: number) => {
      let low = meets(u, lo, true)
      const z = meets(u, lo + high * 0.6),
        up = meets(u, lo + high)
      const behind = z - low > 0.4 && [0.35, 0.7, 1.05, 1.4].some((d) => z - d > low && walked(u, z - d))
      // Behind the shelf the slope begins at its back wall.
      if (behind || walked(u, z - 0.35)) for (low = z; z - low < 1.5 && ground(u, low - grain) >= lo && !walked(u, low - grain); ) low -= grain
      // And before whatever still rises in front of it.
      for (let s = low - grain; z - s < 1.5 && !walked(u, s); s -= grain) if (ground(u, s) > lo + 0.1 * high) low = s
      // On the lip of the shelf its top lies level with the walk, or it would stick out in a wedge where that slopes.
      let walk = Infinity
      if (!behind && up - z > 1.4) for (let s = z; s < z + 1.6 && walk === Infinity; s += grain) if (walked(u, s)) walk = level(u, s)
      return { z, behind: behind || walked(u, z - 0.35), low: z - low > 1.5 ? z : low, up: up - z > 1.4 ? z : up, walk: walk + 0.04 }
    }
    let last: Bed | undefined
    for (let x = west + 1.7 * dice(row, 12), i = 0; x < -2986.5; i++) {
      const from = x,
        long = 2.4 + 8.5 * dice(from, row) ** 1.4,
        end = Math.min(east, from + long),
        n = Math.max(3, Math.round(long / 0.95)),
        // Every other bed stands back a little, so that one passes behind the next.
        set = i % 2 ? 0.13 : 0,
        lap = dice(from, row, 8)
      x = end + (lap < 0.75 ? -0.25 - 0.25 * lap : 0.05 + 0.36 * (lap - 0.75))
      // Some have fallen, and where the slope is all soil there are fewer.
      if (dice(row, from, 5) < (lo > 7.4 ? 0.2 : lo > 6.2 ? 0.12 : 0.04)) {
        last = undefined
        continue
      }
      // Its face, with a step at every joint. Where the slope crosses the shelf it is broken off.
      type Place = { u: number; face: number; z: number; low: number; up: number; walk: number; gone: boolean }
      const line: Place[] = []
      const put = (u: number, stands: number) => {
        const { z, behind, low, up, walk } = lie(u),
          // In front of the slope all along its foot, and of the shelf's back wall by no more than a hand.
          face = Math.min(z - Math.max(0.06, stands - set), low - (set ? 0.05 : behind ? 0.13 : 0.18))
        line.push({ u, face, z, low, up, walk, gone: z >= brink - 0.5 || walked(u, face + 0.3) || walk < lo + 0.76 * high })
      }
      for (let k = 0; k <= n; k++) {
        const u = from + ((end - from) * (k + (k % n ? 0.5 * (dice(from, k, 1) - 0.5) : 0))) / n,
          stands = walked(u, lie(u).z - 0.35) ? 0.12 + 0.1 * dice(k, from, row) : 0.14 + 0.62 * waver(u, row + 30, 2.7) + 0.16 * dice(k, from, row)
        put(u, stands)
        if (k % n && dice(k, from, row + 5) < 0.4) put(u + 0.05, Math.max(0.05, stands - 0.3 * (dice(k, row, from) - 0.35)))
      }
      // Between its corners too it stands out past the ground as that is drawn. Where it cannot, it is broken off.
      for (let k = 1; k < line.length; k++) {
        const [p, q] = [line[k - 1], line[k]]
        let dig = 0
        for (let u = next(p.u); u < q.u; u += pace) {
          const { z, low } = lie(u)
          dig = Math.max(dig, p.face + ((q.face - p.face) * (u - p.u)) / (q.u - p.u) - Math.min(z - 0.06, low - 0.04))
        }
        if (dig > 0.6 || Math.abs(p.z - q.z) > 0.9) q.gone = true
        else for (const e of [p, q]) e.face -= dig
      }
      const at = (u: number): Place => {
        const k = Math.max(1, line.findIndex((p) => p.u >= u)),
          [p, q] = [line[k - 1], line[k]],
          t = (u - p.u) / (q.u - p.u),
          mix = (i: 'face' | 'z' | 'low' | 'up') => p[i] + (q[i] - p[i]) * t
        return { u, face: mix('face'), z: mix('z'), low: mix('low'), up: mix('up'), walk: Math.min(p.walk, q.walk), gone: p.gone || q.gone }
      }
      /** How much of its height there can be seen over what lies before it. */
      const bare = (u: number) => {
        const { face, walk, gone } = at(u)
        return gone ? 0 : (Math.min(lo + high, walk) - Math.max(lo, highest(level, u, face))) / high
      }
      const parts: [number, number][] = []
      for (let u = next(from), open = false; u < end; u += pace) {
        const seen = bare(u)
        if (seen < 0.8) {
          // Broken off before the ground has covered its end.
          while (open && parts.at(-1)![1] > parts.at(-1)![0] && bare(parts.at(-1)![1]) < 0.88) parts.at(-1)![1] -= pace
          open = false
        } else if (open) parts.at(-1)![1] = u
        else if (seen > 0.88) {
          parts.push([u, u])
          open = true
        }
      }
      /** How far back its side shows at an end, before the soil beside that covers half of it. */
      const side = (u: number, s: number) => {
        const { face } = at(u)
        let d = 0
        while (d < 0.6 && [0.05, 0.15, 0.25].every((o) => level(u - s * o, face + d) < lo + 0.5 * high)) d += 0.04
        return d
      }
      // Where a bank rises beside it, it ends before the bank, or its side would run out in a wedge.
      for (const part of parts)
        for (const [i, s] of [[0, 1], [1, -1]] as const) {
          if (Math.abs(part[i] - (i ? end : from)) < 0.1) continue
          for (let u = part[i], k = 0; k < 40; k++, u += s * pace)
            if (side(u, s) > 0.34) {
              part[i] = u
              break
            }
        }
      for (const [a, b] of parts) {
        if (b - a < 1.4) continue
        const part = line.filter((p) => p.u > a && p.u < b)
        const spots: Spot[] = [],
          /** Its height there, as a part of the whole, and how far the face has worn back. */
          spot = (p: Place, tall: number, worn = 0, plain = false): Spot => {
            const foot = lo + (plain ? 0 : Math.min(0.07, 0.12 * high) * waver(p.u, row + 70, 0.8)),
              top = lo + high * tall + (plain ? 0 : Math.min(0.13, 0.24 * high) * (waver(p.u, row + 60, 1.9) - 0.5))
            const back = Math.max(p.z + 0.6, p.up + 0.12),
              crown = Math.min(p.walk, Math.max(top, foot + 0.74 * high)),
              behind = level(p.u, back)
            // Behind, its top goes under whatever is there.
            return { u: p.u, face: p.face + worn, back, rear: Math.min(crown + 0.05, (behind === -Infinity ? crown : behind) - 0.05), foot, top: crown }
          }
        /** The end face, and the facets of the corner before it. */
        const corner = (u: number, s: number) => {
          const d = (k: number) => dice(u, row, 40 + k),
            one = 0.09 + 0.1 * d(1),
            two = one + 0.16 + 0.22 * d(2),
            h = 0.78 + 0.12 * d(3),
            p = at(u),
            // No further back than where the slope would cover the foot.
            worn = Math.min(one, 0.45 * (p.z - p.face), Math.max(0.03, p.low - p.face - 0.04)),
            first = spot(p, h, worn, true),
            next = spot(at(u + s * one), h + (1 - h) * (0.3 + 0.3 * d(4)), worn * 0.4, true),
            // Its end goes back while half of it still shows, and turns away behind it before the slope would bring it to a point.
            turn = Math.min(first.back - 0.04, Math.max(first.face + 0.16, Math.min(meets(u, lo + 0.34 * high), meets(u - s * 0.15, lo + 0.34 * high)))),
            reach = 0.5 + 0.3 * d(5),
            far = spot(at(u + s * reach), 0.98),
            // That turn is for the soil to cover. Where it would lie open, the corner at the back is worn down to the soil instead.
            // Not where the next bed in the row stands against it.
            beside = before.some((c) => c.row === row && (s > 0 ? c.spots[2].u < u - 0.05 && c.spots.at(-3)!.u > u - 0.3 : c.spots.at(-3)!.u > u + 0.05 && c.spots[2].u < u + 0.3)),
            open = !beside && [0, 0.1, 0.2, 0.35, 0.5, 0.65, 0.8].some((t) => level(u + s * (reach * t - 0.06), turn + (far.back - turn) * t) < first.top - (t ? 0.02 : 0.45 * high)),
            heel = open ? Math.min(turn, Math.max(first.face + 0.16, first.face + 0.58 * (first.top - Math.max(first.foot, level(u - s * 0.05, first.face + 0.02))))) : turn,
            // Square to the face, where that runs in slantwise.
            lean = Math.max(0, Math.min(0.6, (next.face - first.face) / one)) * (heel - first.face),
            sunk = (p: Spot, x: number, z: number) => (open ? Math.min(p.rear, Math.max(p.foot + 0.05, level(x, z) - 0.03)) : p.top),
            [low, end] = [sunk(first, u - s * 0.05, heel), sunk(far, far.u, far.back)]
          const list = [{ ...far, face: far.back - 0.02, top: end, rear: end }, { ...first, u: u - s * lean, face: heel, back: heel, top: low, rear: low }, first, next, spot(at(u + s * two), 0.98)]
          return { list: s > 0 ? list : list.reverse(), two, u, reach, heel, deep: far.back, open }
        }
        const [left, right] = [corner(a, 1), corner(b, -1)]
        spots.push(...left.list)
        // Between them, with what has broken from the upper edge: broad and shallow, and level at its bottom.
        const [m, q] = [a + left.two + 0.14, b - right.two - 0.14],
          chips: [number, number, number][] = []
        for (let u = m + 0.2 + 1.6 * dice(a, row, 50), k = 0; u < q - 1.2; k++) {
          const wide = 0.45 + 0.9 * dice(u, k, 51)
          if (u + wide + 0.4 < q) chips.push([u, u + wide, 0.06 + 0.1 * dice(u, k, 52)])
          u += wide + 1.2 + 3.4 * dice(u, k, 53)
        }
        const marks = [...part.filter((p) => p.u > m && p.u < q).map((p) => ({ u: p.u, own: true })), ...chips.flatMap(([c, d]) => [c - 0.16, c, d, d + 0.2].map((u) => ({ u, own: false })))].sort((p, r) => p.u - r.u)
        for (const { u, own } of marks) {
          // A step in the face stays; else no two places lie closer than a hand.
          const near = Math.abs(u - spots.at(-1)!.u)
          if (near < 0.03 || (near < 0.09 && !own)) continue
          const chip = chips.find(([c, d]) => u > c - 0.01 && u < d + 0.01)
          spots.push(spot(at(u), chip ? 1 - chip[2] : 1))
        }
        spots.push(...right.list)
        for (const p of spots.slice(2, -2))
          for (const { u, reach, heel, deep, open } of [left, right]) {
            const t = Math.abs(p.u - u) / reach
            if (t >= 1) continue
            p.back = Math.min(p.back, Math.max(p.face, heel + (deep - heel) * t))
            p.rear = open ? Math.min(p.rear, Math.max(p.foot + 0.05, level(p.u, p.back) - 0.03)) : p.top + (p.rear - p.top) * t
          }
        // Nothing juts out in a point: whatever would is left out of the line.
        for (let k = 2; k < spots.length - 2; k++)
          if (spots.length > 8 && bend(spots, k) < 66) {
            spots.splice(Math.max(3, Math.min(spots.length - 4, k)), 1)
            k = 1
          }
        // Where the ground still comes over its face or up to its edge, it is brought out past it, or left out.
        const bed: Bed = { row, tone: Math.floor(5 * dice(from, row, 4)), lo, spots }
        for (let go = 0; go < 14; go++) {
          // With a little to spare, for the file holds whole centimetres.
          const low = covered(bed, land, 0.02)
          if (!low.length) {
            out.push(bed)
            break
          }
          for (const k of low) spots[k].face -= 0.05
        }
        if (out.at(-1) !== bed) continue
        // Bringing it out may have drawn a corner narrow: its side turns until it is square enough again.
        for (const [k, s] of [[1, -1], [spots.length - 2, 1]] as const) for (let go = 0; go < 20 && bend(spots, k - s) < 64; go++) spots[k].u += s * 0.03
        // The dark behind an open joint.
        const gap = last ? spots[2].u - last.spots.at(-3)!.u : 0
        if (last && gap > 0.02 && gap < 0.3) {
          const [p, r] = [last.spots.at(-3)!, spots[2]]
          joints.push({ a: p.u - 0.05, b: r.u + 0.05, z: Math.max(p.face, r.face) + 0.06, lo: lo - 0.02, hi: lo + high * 0.72 })
        }
        last = bed
      }
    }
    lo += high
  }
  return { beds: out, joints }
}

/** The angle of a bed's face at one place, from above. */
const bend = (s: Spot[], k: number) => corners([[s[k - 1].u, s[k - 1].face], [s[k].u, s[k].face], [s[k + 1].u, s[k + 1].face]], 1)
/** The angle in degrees at one corner of a closed outline. */
function corners(p: [number, number][], i: number) {
  const [a, b, c] = [p[(i + p.length - 1) % p.length], p[i], p[(i + 1) % p.length]],
    [u, v, x, y] = [a[0] - b[0], a[1] - b[1], c[0] - b[0], c[1] - b[1]]
  return (Math.acos(Math.max(-1, Math.min(1, (u * x + v * y) / (Math.hypot(u, v) * Math.hypot(x, y))))) * 180) / Math.PI
}
/** The highest of what lies within a step before a face. */
const highest = (level: (x: number, z: number) => number, u: number, face: number) => Math.max(level(u, face - 0.03), level(u, face - 0.2), level(u, face - 0.45), level(u, face - 0.8), level(u, face - 1.2))
/** The corners of a bed between which the ground hides more than a fifth of its face, or comes up to its upper edge. */
export function covered({ spots }: Bed, { level, hidden }: Pick<ReturnType<typeof drawnGround>, 'level' | 'hidden'>, spare = 0) {
  const out = new Set<number>()
  for (let i = 3; i < spots.length - 2; i++) {
    const [p, q] = [spots[i - 1], spots[i]]
    for (let k = 0, n = Math.ceil((q.u - p.u) / pace); k <= n; k++) {
      const t = k / n,
        u = p.u + (q.u - p.u) * t,
        face = p.face + (q.face - p.face) * t,
        foot = p.foot + (q.foot - p.foot) * t,
        top = p.top + (q.top - p.top) * t,
        before = highest(level, u, face)
      if (top - before > 0.8 * (top - foot) + spare && level(u, face + 0.07) < top - spare && ![0.22, 0.5, 0.75, 0.96].some((h) => hidden(u, foot + (top - foot) * h, face + 0.05 * (1 - h) + spare))) continue
      out.add(i - 1).add(i)
      break
    }
  }
  return [...out]
}
/** The narrowest angle in each outline of a bed's front: along its unrolled face, and from above. */
export function narrowest({ spots }: Bed) {
  const front = spots.slice(2, -2)
  let run = 0
  const along = front.map((p, i) => (run += i ? Math.hypot(p.u - front[i - 1].u, p.face - front[i - 1].face) : 0)),
    round = [...front.map((p, i): [number, number] => [along[i], p.top]), ...front.map((p, i): [number, number] => [along[i], p.foot]).reverse()],
    above = spots.map((p): [number, number] => [p.u, p.face])
  return {
    round: Math.min(...round.map((_, i) => corners(round, i))),
    above: Math.min(...above.slice(1, -1).map((_, i) => corners(above, i + 1))),
    height: Math.min(...front.map((p) => p.top - p.foot)) / Math.max(...front.map((p) => p.top - p.foot)),
  }
}

/** The same in whole centimetres, each place told from the one before it. */
export function packed({ beds, joints }: ReturnType<typeof laid>): Data {
  const cm = (v: number) => Math.round(v * 100) + 0,
    lo: number[] = [],
    out: Data = { lo, beds: [], u: [], face: [], back: [], rear: [], foot: [], top: [], joints: joints.map((j) => [j.a, j.b, j.z, j.lo, j.hi].map(cm)) }
  for (const b of beds) {
    lo[b.row] = cm(b.lo)
    out.beds.push([b.row, b.tone, b.spots.length])
    let [u, face] = [0, 0]
    for (const s of b.spots) {
      const [x, z, foot, top] = [cm(s.u), cm(s.face - 1200), cm(s.foot) - lo[b.row], cm(s.top)]
      out.u.push(x - u)
      out.face.push(z - face)
      out.back.push(cm(s.back - 1200) - z)
      out.rear.push(cm(s.rear) - top)
      out.foot.push(foot)
      out.top.push(top - foot - lo[b.row])
      u = x
      face = z
    }
  }
  for (let i = 0; i < lo.length; i++) lo[i] ??= 0
  return out
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = readFileSync('public/data/zilker.bin'),
    park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer),
    data = JSON.stringify(packed(laid(drawnGround(park))))
  writeFileSync('src/data/springsCliff.json', data + '\n')
  console.log(JSON.stringify({ bytes: data.length + 1, beds: laidBeds(JSON.parse(data) as Data).beds.length }))
}
