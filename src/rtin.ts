// A square of a height grid in as few triangles as keep it within a limit: a
// right-triangulated irregular network, after Evans, Kirkpatrick and Townsend
// (2001). Neighbouring triangles always share whole edges, and pieces made to
// the same limit meet within it.

type Plan = { corners: Uint16Array; parents: number; errors: Float32Array; used: Uint32Array }
const plans = new Map<number, Plan>()
function plan(size: number): Plan {
  let p = plans.get(size)
  if (p) return p
  const count = size * size * 2 - 2,
    corners = new Uint16Array(count * 4)
  for (let i = 0; i < count; i++) {
    let id = i + 2,
      ax = 0,
      ay = 0,
      bx = 0,
      by = 0,
      cx = 0,
      cy = 0
    if (id & 1) bx = by = cx = size
    else ax = ay = cy = size
    while ((id >>= 1) > 1) {
      const mx = (ax + bx) >> 1,
        my = (ay + by) >> 1
      if (id & 1) {
        bx = ax
        by = ay
        ax = cx
        ay = cy
      } else {
        ax = bx
        ay = by
        bx = cx
        by = cy
      }
      cx = mx
      cy = my
    }
    corners.set([ax, ay, bx, by], i * 4)
  }
  p = {
    corners,
    parents: count - size * size,
    errors: new Float32Array((size + 1) ** 2),
    used: new Uint32Array((size + 1) ** 2),
  }
  plans.set(size, p)
  return p
}

export interface Net {
  /** Column and row of each vertex. Rows go south, and triangles face up. */
  at: Uint16Array
  index: number[]
}
/**
 * size is a power of two; heights are read at (size + 1) squared posts. A
 * triangle whose box split() asks to divide always is, down to single squares.
 */
export function rtin(
  size: number,
  height: (c: number, r: number) => number,
  limit: number,
  split?: (c0: number, r0: number, c1: number, r1: number) => boolean
): Net {
  const { corners, parents, errors, used } = plan(size),
    n = size + 1
  errors.fill(0)
  used.fill(0)
  for (let i = corners.length / 4 - 1; i >= 0; i--) {
    const ax = corners[i * 4],
      ay = corners[i * 4 + 1],
      bx = corners[i * 4 + 2],
      by = corners[i * 4 + 3],
      mx = (ax + bx) >> 1,
      my = (ay + by) >> 1,
      cx = mx + my - ay,
      cy = my + ax - mx,
      m = my * n + mx
    let error = Math.max(errors[m], Math.abs((height(ax, ay) + height(bx, by)) / 2 - height(mx, my)))
    if (i < parents)
      error = Math.max(error, errors[((ay + cy) >> 1) * n + ((ax + cx) >> 1)], errors[((by + cy) >> 1) * n + ((bx + cx) >> 1)])
    if (split && error <= limit && split(Math.min(ax, bx, cx), Math.min(ay, by, cy), Math.max(ax, bx, cx), Math.max(ay, by, cy)))
      error = Infinity
    errors[m] = error
  }
  const at: number[] = [],
    index: number[] = []
  const vertex = (x: number, y: number) => (used[y * n + x] ||= at.push(x, y) / 2) - 1
  const visit = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => {
    const mx = (ax + bx) >> 1,
      my = (ay + by) >> 1
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && errors[my * n + mx] > limit) {
      visit(cx, cy, ax, ay, mx, my)
      visit(bx, by, cx, cy, mx, my)
    } else index.push(vertex(ax, ay), vertex(bx, by), vertex(cx, cy))
  }
  visit(0, 0, size, size, size, 0)
  visit(size, size, 0, 0, 0, size)
  return { at: Uint16Array.from(at), index }
}

/** Edges that belong to one triangle only, in its winding. */
export function rim(index: ArrayLike<number>) {
  const open = new Map<number, [number, number]>()
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = index[i + k],
        b = index[i + ((k + 1) % 3)],
        back = b * 1048576 + a
      if (open.has(back)) open.delete(back)
      else open.set(a * 1048576 + b, [a, b])
    }
  return [...open.values()]
}
