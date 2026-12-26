import type { Player, Sfx } from './sim'

// What the player's own shots and blows did, on the crosshair: small white
// ticks for a body, wider orange ones for a head, and for a kill a white cross
// with red ends that closes. Each has a dark edge, for they show against blood
// and pale shirts alike. Nobody else's hits show. One shell can do all three at once, and
// then only the best of them does. A box of fireworks going off somewhere
// (snap) marks its kills and nothing else.
export type Result = 'body' | 'head' | 'kill'
const rank: Record<Result, number> = { body: 1, head: 2, kill: 3 }
const shown: Record<Result, number> = { body: 0.11, head: 0.17, kill: 0.24 }

export const resultOf = (e: Sfx): Result => (e.kill ? 'kill' : e.name === 'head' ? 'head' : 'body')
/** The best of what this player did in these events. A car's own knocks don't count. */
export function best(events: readonly Sfx[], me: string): Result | undefined {
  let top: Result | undefined
  for (const e of events) {
    if (e.type !== 'hit' || e.by !== me || e.name === 'ram' || (e.name === 'snap' && !e.kill)) continue
    const r = resultOf(e)
    if (!top || rank[r] > rank[top]) top = r
  }
  return top
}

const tick = (x: number, y: number, from: number, to: number) => `M${20 + x * from} ${20 + y * from}L${20 + x * to} ${20 + y * to}`
const cross = (from: number, to: number) => [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => tick(x, y, from, to)).join('')
const lines: Record<Result, string> = { body: cross(6, 10), head: cross(7, 13), kill: cross(6.5, 14) }
const drawn = (what: Result) => `<path class="edge" d="${lines[what]}"/><path d="${lines[what]}"/>` + (what === 'kill' ? `<path class="core" d="${cross(6.5, 9.5)}"/>` : '')

export class HitMark {
  private what?: Result
  private left = 0
  private count = 0
  /** The mark to draw this frame, or nothing. */
  update(events: readonly Sfx[], p: Pick<Player, 'id'>, dt: number) {
    this.left -= dt
    const now = best(events, p.id)
    // A kill is not wiped off by the next pellet to land.
    if (now && (this.left <= 0 || rank[now] >= rank[this.what!])) {
      this.what = now
      this.left = shown[now]
      this.count++
    }
    if (this.left <= 0 || !this.what) return ''
    // The count makes a fresh element, so that the cross closes each time.
    return `<svg class="${this.what}" data-n="${this.count % 9}" viewBox="0 0 40 40" aria-hidden="true">${drawn(this.what)}</svg>`
  }
}
