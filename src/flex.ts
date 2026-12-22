import * as T from 'three'
import type { Pivot } from './arsenal'

// Parts that bend instead of turning: a bowstring, its cams, a saw's chain.
// Each gets a copy of its mesh the first time, and the corners are moved by
// hand when it changes. The copies are small: a few thousand corners at most.

type Points = Record<string, Pivot>
export interface Flex {
  move(amount: number, side?: number): void
}
function own(mesh: T.Mesh) {
  const g = mesh.geometry.clone()
  mesh.geometry = g
  mesh.frustumCulled = false
  const p = g.getAttribute('position') as T.BufferAttribute
  p.setUsage(T.DynamicDrawUsage)
  return { p, base: (p.array as Float32Array).slice() }
}
// A string held at its two ends and pulled by the middle, amount metres
// back and a little to the side, past the archer's cheek.
export class Bowstring implements Flex {
  private p: T.BufferAttribute
  private base: Float32Array
  private at = 0
  constructor(mesh: T.Mesh, private along: 0 | 1, private middle: number, private end: number) {
    const o = own(mesh)
    this.p = o.p
    this.base = o.base
  }
  move(pull: number, side = 0) {
    if (Math.abs(pull - this.at) < 1e-5) return
    this.at = pull
    const a = this.p.array as Float32Array, b = this.base
    for (let i = 0; i < a.length; i += 3) {
      const u = b[i + this.along] - this.middle, reach = u > 0 ? this.end - this.middle : this.end + this.middle
      const k = Math.max(0, 1 - Math.abs(u) / reach)
      a[i + 2] = b[i + 2] + pull * k
      if (side) a[i] = b[i] + side * k
    }
    this.p.needsUpdate = true
  }
}
// The two wheels of a compound bow, rolling opposite ways as it is drawn.
export class Cams implements Flex {
  private p: T.BufferAttribute
  private base: Float32Array
  private at = 0
  constructor(mesh: T.Mesh, private y: number, private z: number) {
    const o = own(mesh)
    this.p = o.p
    this.base = o.base
  }
  move(angle: number) {
    if (Math.abs(angle - this.at) < 1e-4) return
    this.at = angle
    const a = this.p.array as Float32Array, b = this.base, c = Math.cos(angle), s = Math.sin(angle)
    for (let i = 0; i < a.length; i += 3) {
      const k = b[i + 1] > 0 ? 1 : -1, y = b[i + 1] - k * this.y, z = b[i + 2] - this.z
      a[i + 1] = k * this.y + y * c - k * z * s
      a[i + 2] = this.z + z * c + k * y * s
    }
    this.p.needsUpdate = true
  }
}
// A chain on its bar: along the top, round the nose, back underneath.
export class Chain implements Flex {
  private p: T.BufferAttribute
  // How far along the loop each corner sits, and how far out from the bar.
  private s: Float32Array
  private out: Float32Array
  private round: number
  private run: number
  private at = -1
  constructor(mesh: T.Mesh, private tail: number, private nose: number, private y: number, private r: number) {
    const { p, base } = own(mesh)
    this.p = p
    this.run = tail - nose
    this.round = 2 * this.run + 2 * Math.PI * r
    this.s = new Float32Array(p.count)
    this.out = new Float32Array(p.count)
    for (let i = 0; i < p.count; i++) {
      const v = base[i * 3 + 1] - y, z = base[i * 3 + 2]
      if (z <= tail && z >= nose) {
        this.out[i] = Math.abs(v)
        this.s[i] = v > 0 ? tail - z : this.run + Math.PI * r + z - nose
      } else {
        const end = z < nose ? nose : tail, a = z < nose ? Math.atan2(end - z, v) : Math.atan2(z - end, -v)
        this.out[i] = Math.hypot(v, z - end)
        this.s[i] = (z < nose ? this.run : 2 * this.run + Math.PI * r) + a * r
      }
    }
  }
  // amount: metres the chain has run.
  move(amount: number) {
    if (amount === this.at) return
    this.at = amount
    const a = this.p.array as Float32Array, { run, r, round, y, nose, tail } = this
    for (let i = 0; i < this.s.length; i++) {
      const s = (this.s[i] + amount) % round, o = this.out[i], k = i * 3
      if (s < run) {
        a[k + 1] = y + o
        a[k + 2] = tail - s
      } else if (s < run + Math.PI * r) {
        const t = (s - run) / r
        a[k + 1] = y + o * Math.cos(t)
        a[k + 2] = nose - o * Math.sin(t)
      } else if (s < 2 * run + Math.PI * r) {
        a[k + 1] = y - o
        a[k + 2] = nose + s - run - Math.PI * r
      } else {
        const t = (s - 2 * run - Math.PI * r) / r
        a[k + 1] = y - o * Math.cos(t)
        a[k + 2] = tail + o * Math.sin(t)
      }
    }
    this.p.needsUpdate = true
  }
}

// What a model has that bends.
export function flexible(name: string, parts: Map<string, T.Object3D>, at: Points) {
  const out: { string?: Flex; cams?: Flex; chain?: Flex; nock?: Pivot['at']; travel: number } = { travel: 0 }
  const string = parts.get('string')
  if (string instanceof T.Mesh && name === 'Compound bow' && at.nock && at.camTop) {
    out.nock = at.nock.at
    out.travel = 0.225
    out.string = new Bowstring(string, 1, at.nock.at[1], at.camTop.at[1])
    const cams = parts.get('cams')
    if (cams instanceof T.Mesh) out.cams = new Cams(cams, at.camTop.at[1], at.camTop.at[2])
  } else if (string instanceof T.Mesh && name === 'Crossbow' && at.nock && at.tip) {
    out.nock = at.nock.at
    // Let go, it lies straight between the limb tips.
    out.travel = at.nock.at[2] - at.tip.at[2]
    out.string = new Bowstring(string, 0, 0, Math.abs(at.tip.at[0]))
  }
  const chain = parts.get('chain')
  if (chain instanceof T.Mesh && at.chainNose && at.chainTail)
    out.chain = new Chain(chain, at.chainTail.at[2], at.chainNose.at[2], at.chainNose.at[1], at.chainRadius.at[0])
  return out
}
