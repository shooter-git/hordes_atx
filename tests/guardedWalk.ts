import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createSim, type Simulation } from '../src/sim'
import { Batch } from '../src/mesh'
import type { siteFrame } from '../src/siteFrame'
import type { Point, World } from '../src/world'

export const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
export const building = (id: string) => world.buildings.find((b) => b.id === id)!
type Post = { x: number; z: number; r: number }
export type Frame = Pick<ReturnType<typeof siteFrame>, 'point' | 'local'>
/** An empty city with one visitor and the site's own poles in place. */
export async function visit(posts: Post[]) {
  const sim = await createSim(world, ['visitor'])
  sim.plant(posts)
  sim.state.zombies = []
  sim.state.vehicles = []
  sim.state.infiltration = false
  return sim
}
export function put(sim: Simulation, frame: Frame, [u, v]: Point) {
  const [x, z] = frame.point(u, v)
  Object.assign(sim.state.players.visitor, { x, z, y: sim.ground(x, z), vy: 0, roof: '', inside: '' })
}
/** Walk through the points in order. Returns where the walker stopped if one could not be reached. */
export function walk(sim: Simulation, frame: Frame, route: Point[]) {
  const p = sim.state.players.visitor
  for (const target of route) {
    const [x, z] = frame.point(...target)
    const distance = () => Math.hypot(x - p.x, z - p.z)
    for (let i = 0; i < 1500 && distance() > 0.12; i++) {
      const y = p.y
      sim.step({ visitor: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z), sprint: distance() > 1.5 } })
      const here = JSON.stringify(frame.local(p.x, p.z).map((n) => +n.toFixed(2)))
      assert.ok(Math.abs(p.y - y) < 0.2, 'jumped in height at ' + here)
      assert.ok(!sim.solid(p.x, p.y + 1.62, p.z), 'head inside a wall at ' + here)
    }
    if (distance() > 0.3) return frame.local(p.x, p.z).map((n) => +n.toFixed(2))
  }
}
/** Sound buffers, no slivers of zero area, and a bounded number of triangles. */
export function check(g: Batch, most: number, name: string) {
  assert.ok([g.pos, g.uv, g.rgb].every((a) => a.every(Number.isFinite)), name)
  assert.equal(g.uv.length * 3, g.pos.length * 2, name)
  assert.ok(g.idx.every((i) => i >= 0 && i * 3 < g.pos.length), name)
  assert.ok(g.idx.length / 3 < most, name + ': ' + g.idx.length / 3 + ' triangles')
  let flat = 0
  for (let i = 0; i < g.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => g.idx[i + k] * 3)
    const e = [0, 1, 2].map((k) => g.pos[b + k] - g.pos[a + k]),
      f = [0, 1, 2].map((k) => g.pos[c + k] - g.pos[a + k])
    if (Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) < 1e-9) flat++
  }
  // A roof whose outline has a point part way along a straight side may own one.
  assert.ok(flat < 2, name + ': ' + flat + ' collapsed triangles')
}
