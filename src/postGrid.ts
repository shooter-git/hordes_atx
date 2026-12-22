/** A trunk or post standing at a point. A tree also has a height and a crown. */
export type Post = { x: number; y: number; z: number; r: number; h?: number; w?: number }

const none: Post[] = []
const fields = 6
// Squares unpacked at a time: a street's worth for everyone who walks there.
const most = 1024

/**
 * The city's 38,000 trunks and posts by 8 m square, six numbers each. A square
 * is unpacked when someone first walks there, and all are dropped again once
 * there are many.
 */
export class PostGrid {
  private rows: Float64Array
  /** Where each square's rows start; they run on to the next square's. */
  private starts = new Map<number, number>()
  private open = new Map<number, Post[]>()

  constructor(list: Post[] = []) {
    const keys = Float64Array.from(list, (p) => Math.floor(p.x / 8 + 4096) * 8192 + Math.floor(p.z / 8 + 4096))
    // Those of one square keep the order they came in.
    const order = Uint32Array.from(keys, (_, i) => i).sort((a, b) => keys[a] - keys[b] || a - b)
    this.rows = new Float64Array(list.length * fields)
    order.forEach((from, i) => {
      const { x, y, z, r, h, w } = list[from]
      this.rows.set([x, y, z, r, h ?? NaN, w ?? NaN], i * fields)
      if (!i || keys[order[i - 1]] !== keys[from]) this.starts.set(keys[from], i)
    })
  }

  near(square: number) {
    const known = this.open.get(square)
    if (known) return known
    const start = this.starts.get(square)
    if (start === undefined) return none
    const { rows } = this,
      key = (i: number) => Math.floor(rows[i * fields] / 8 + 4096) * 8192 + Math.floor(rows[i * fields + 2] / 8 + 4096)
    const found: Post[] = []
    for (let i = start; i * fields < rows.length && key(i) === square; i++) {
      const at = i * fields,
        post: Post = { x: rows[at], y: rows[at + 1], z: rows[at + 2], r: rows[at + 3] }
      if (rows[at + 4] === rows[at + 4]) {
        post.h = rows[at + 4]
        post.w = rows[at + 5]
      }
      found.push(post)
    }
    if (this.open.size >= most) this.open.clear()
    this.open.set(square, found)
    return found
  }
}
