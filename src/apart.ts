// Keeps the infected out of one another. Neighbours who overlap ease apart as
// they go, so a mob presses close and wraps round someone but nobody stands
// inside anybody else.
import { seeds } from './attacks'
import type { Zombie } from './sim'

const cell = 0.9
// Nor inside whoever they are after: pressed from behind, the first ones stop
// this far off (metres), where their hands and faces fill the view.
const berth = 1.05
// How wide a body is to its neighbours: shoulders may still brush.
const room = (m: Zombie) => (m.kind === 'heavy' ? 0.42 : m.kind === 'crawler' ? 0.4 : 0.29)
// The first of the bodies in each square, and after each the next one there.
const cells = new Map<number, number>()
let next = new Int32Array(256),
  wide = new Float64Array(256)
const key = (x: number, z: number) => x * 65536 + z

type Way = { x: number; z: number }
/** Works out how fast each is pressed aside (metres a second), into `out`. The ones with room are left out. `players`: those on foot. */
export function apart(
  list: Zombie[],
  out: Map<Zombie, Way>,
  players: readonly { x: number; y: number; z: number }[] = []
) {
  out.clear()
  cells.clear()
  if (next.length < list.length) {
    next = new Int32Array(2 * list.length)
    wide = new Float64Array(2 * list.length)
  }
  for (let q = list.length - 1; q >= 0; q--) {
    const m = list[q],
      k = key(Math.floor(m.x / cell), Math.floor(m.z / cell))
    next[q] = cells.get(k) ?? -1
    cells.set(k, q)
    wide[q] = room(m)
  }
  for (let q = 0; q < list.length; q++) {
    const m = list[q]
    let px = 0,
      pz = 0,
      n = 0
    const cx = Math.floor(m.x / cell),
      cz = Math.floor(m.z / cell),
      own = wide[q]
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = cells.get(key(cx + i, cz + j)) ?? -1; k >= 0; k = next[k]) {
          if (k === q) continue
          const o = list[k],
            want = own + wide[k]
          let dx = m.x - o.x,
            dz = m.z - o.z
          const off = dx * dx + dz * dz
          if (off >= want * want || Math.abs(o.y - m.y) > 1) continue
          let d = Math.sqrt(off)
          const gap = want - d
          if (d < 1e-3) {
            // On the very same spot: each has a way of its own to go.
            const a = Number(m.id.slice(1)) * 2.4 || 0
            dx = Math.sin(a)
            dz = Math.cos(a)
            d = 1
          }
          // A runner or a Heavy shoulders the slower ones aside.
          const push =
            (o.act === 'burst' || o.kind === 'runner' || o.kind === 'heavy') && m.kind === 'shambler'
              ? 1.6
              : 1
          const by = (push * gap) / want / d
          px += dx * by
          pz += dz * by
          n++
        }
    // Between several it gives way by their mean: the sum would throw it back and forth.
    const share = Math.max(1, n * 0.45)
    px /= share
    pz /= share
    for (const p of players) {
      const dx = m.x - p.x,
        dz = m.z - p.z,
        d = Math.hypot(dx, dz)
      if (d >= berth || d < 1e-3 || Math.abs(p.y - m.y) > 1) continue
      // Nobody is pushed on past this, however many are behind it.
      const inward = Math.min(0, (px * dx + pz * dz) / d),
        k = ((berth - d) * 1.4 - inward) / d
      px += dx * k
      pz += dz * k
    }
    const l = Math.hypot(px, pz)
    if (l > 0.02) {
      const v = Math.min(1.6, l * 7)
      out.set(m, { x: (px / l) * v, z: (pz / l) * v })
    }
  }
}

/**
 * Its own step and the press of the others together (metres a second). One held
 * up works its way along the ones in front, now to one side and now to the
 * other, and where it all but balances it stands: a packed crowd leans, it does
 * not shiver. Every couple of seconds it has another go. `lately` is how it has
 * been pressed over the last moments: whoever has just been held up gives way a
 * little longer, or it would step in and be put back again at every step.
 */
export function among(
  m: Pick<Zombie, 'id' | 'speed'>,
  going: Way,
  press: Way,
  tick: number,
  lately: Way = press
): Way | undefined {
  const own = seeds(m.id) * 47,
    turn = tick / 150 + own,
    again = turn % 1 < 0.35
  const speed = Math.hypot(going.x, going.z) || 1,
    by = Math.hypot(press.x, press.z) > Math.hypot(lately.x, lately.z) ? press : lately,
    p = Math.hypot(by.x, by.z) || 1,
    against = (w: Way) => -(w.x * going.x + w.z * going.z) / speed,
    into = Math.max(0, against(press), against(lately)),
    ahead = Math.min(1, into),
    // Along the ones in its way, not through them.
    round = ((Math.floor(turn) * 0.618 + own) % 1 < 0.5 ? 1 : -1) * Math.min(speed, 1.1) * ahead
  const x = going.x * (1 - ahead) + press.x - (by.z / p) * round,
    z = going.z * (1 - ahead) + press.z + (by.x / p) * round
  return Math.hypot(x, z) < (m.speed ? 0.2 : again ? 0.25 : 0.5) ? undefined : { x, z }
}

/** How much further one reaches over the shoulders of whoever holds it up (metres). */
export const over = (press: Way | undefined, m: Way, to: Way) =>
  press && press.x * (to.x - m.x) + press.z * (to.z - m.z) < 0 ? 0.4 : 0
