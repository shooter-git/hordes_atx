import { BufferAttribute, ShapeUtils, Vector2, type BufferGeometry } from 'three'
import { free } from './free'
import { byCorner, corner, cutting, pit } from './worksPlan'

// Opens the terrain over the convention center's dig exactly along its wall,
// at every level of detail, and lays the corner towards the creek lower.
type P2 = [number, number]
const /** How far soil lies under what is walked on, as everywhere in the terrain. */
  under = 0.085
const box = [-100, 1060, 196, 1412]
let holes: P2[][] | undefined
const opened = () =>
  (holes ??= [pit, cutting].flatMap((p) => ShapeUtils.triangulateShape(p.map(([x, z]) => new Vector2(x, z)), []).map((t) => t.map((i): P2 => [p[i][0], p[i][1]]))))
/** The part of a convex outline on the left of a line, and the part on its right. */
function split(p: P2[], [ax, az]: P2, [bx, bz]: P2): [P2[], P2[]] {
  const out: [P2[], P2[]] = [[], []],
    side = p.map(([x, z]) => (bx - ax) * (z - az) - (bz - az) * (x - ax))
  p.forEach((q, i) => {
    const j = (i + 1) % p.length,
      [s, t] = [side[i], side[j]]
    if (s >= 0) out[0].push(q)
    if (s <= 0) out[1].push(q)
    if (s * t >= 0) return
    const k = s / (s - t),
      m: P2 = [q[0] + (p[j][0] - q[0]) * k, q[1] + (p[j][1] - q[1]) * k]
    out[0].push(m)
    out[1].push(m)
  })
  return out
}
const area = (p: P2[]) => Math.abs(p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - q[1] * p[(i + 1) % p.length][0], 0)) / 2
/** What is left of a convex outline when a triangle is taken out of it. */
function without(p: P2[], hole: P2[]): P2[][] {
  const xs = p.map((q) => q[0]),
    zs = p.map((q) => q[1])
  if (hole.every((q) => q[0] <= Math.min(...xs)) || hole.every((q) => q[0] >= Math.max(...xs)) || hole.every((q) => q[1] <= Math.min(...zs)) || hole.every((q) => q[1] >= Math.max(...zs))) return [p]
  const out: P2[][] = []
  let rest = p
  for (let i = 0; i < 3 && rest.length > 2; i++) {
    const [a, b, c] = [hole[i], hole[(i + 1) % 3], hole[(i + 2) % 3]],
      inner = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? 0 : 1,
      parts = split(rest, a, b)
    if (area(parts[1 - inner]) > 1e-4) out.push(parts[1 - inner])
    rest = parts[inner]
  }
  // The hole does not reach this piece: leave it whole.
  return area(rest) > 1e-4 ? out : [p]
}
const quarters = (p: P2[], times: number): P2[][] => {
  if (!times) return [p]
  const [a, b, c] = p,
    m = (q: P2, r: P2): P2 => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2],
    [d, e, f] = [m(a, b), m(b, c), m(c, a)]
  return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]].flatMap((t) => quarters(t as P2[], times - 1))
}
/** The very last thing done to a tile, over the creek's own ground too. */
export function lowerCorner({ attributes: { position } }: BufferGeometry) {
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    if (!byCorner(x, z)) continue
    const h = corner(x, z, y + under) - under
    if (h > y - 1e-3) continue
    position.setY(i, h)
  }
}
/**
 * Takes the dig out of a tile's triangles, whatever they are by now, and hands
 * back the coarse ones. What is left of a triangle keeps its plane.
 */
export function openSite(g: BufferGeometry, coarse: ArrayLike<number>): ArrayLike<number> {
  const { position, uv } = g.attributes,
    fine = g.index!.array,
    pos: number[] = [],
    tex: number[] = [],
    // The pieces of each triangle that was cut: both lists share most of them.
    cut = new Map<string, number[] | undefined>()
  const pieces = (t: number[]): number[] | undefined => {
    const p = t.map((k): P2 => [position.getX(k), position.getZ(k)])
    if (p.every((q) => q[0] < box[0]) || p.every((q) => q[0] > box[2]) || p.every((q) => q[1] < box[1]) || p.every((q) => q[1] > box[3])) return
    const mean = t.reduce((s, k) => s + position.getY(k), 0) / 3,
      spots = [[(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3], ...p]
    // The creek's own squares are drawn as fine as this anyway.
    const low = area(p) > 20 && spots.some(([x, z]) => byCorner(x, z) && corner(x, z, mean) < mean - 0.02)
    let parts = low ? quarters(p, 2) : [p]
    for (const h of opened()) parts = parts.flatMap((q) => without(q, h))
    if (!low && parts.length === 1 && parts[0] === p) return
    const out: number[] = [],
      [o, a, b] = p,
      d = (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    if (Math.abs(d) < 1e-6) return
    for (const q of parts) {
      const first = position.count + pos.length / 3,
        way = q.reduce((s, r, k) => s + r[0] * q[(k + 1) % q.length][1] - r[1] * q[(k + 1) % q.length][0], 0)
      for (const [x, z] of q) {
        const s = ((x - o[0]) * (b[1] - o[1]) - (z - o[1]) * (b[0] - o[0])) / d,
          r = ((a[0] - o[0]) * (z - o[1]) - (a[1] - o[1]) * (x - o[0])) / d
        pos.push(x, position.getY(t[0]) * (1 - s - r) + position.getY(t[1]) * s + position.getY(t[2]) * r, z)
        tex.push(x / 8, z / 8)
      }
      for (let k = 2; k < q.length; k++) out.push(first, ...(way < 0 ? [first + k - 1, first + k] : [first + k, first + k - 1]))
    }
    return out
  }
  const clip = (list: ArrayLike<number>) => {
    const out: number[] = []
    for (let k = 0; k < list.length; k += 3) {
      const t = [list[k], list[k + 1], list[k + 2]],
        key = [...t].sort((a, b) => a - b).join()
      if (!cut.has(key)) cut.set(key, pieces(t))
      out.push(...(cut.get(key) ?? t))
    }
    return out
  }
  const lists = [clip(fine), clip(coarse)]
  if (![...cut.values()].some(Boolean)) return coarse
  const join = (a: ArrayLike<number>, b: number[]) => {
    const out = new Float32Array(a.length + b.length)
    out.set(a)
    out.set(b, a.length)
    free(a)
    return out
  }
  g.setAttribute('position', new BufferAttribute(join(position.array, pos), 3))
  g.setAttribute('uv', new BufferAttribute(join(uv.array, tex), 2))
  g.setIndex(lists[0])
  return lists[1]
}
