import { strict as assert } from 'node:assert'
import test from 'node:test'
import { SkinnedMesh, Vector3 } from 'three'
import { Horde } from '../src/horde'
import type { Simulation, Player } from '../src/sim'

const viewer = { id: 'p', x: 0, y: 0, z: -2 } as Player
const zombies = Array.from('abcdefghijkl', (id, index) => ({
  id,
  x: 0,
  y: 0,
  z: 0,
  kind: 'shambler',
  yaw: 0,
  phase: 0.42 * index,
  speed: 0,
  hp: 90,
  attack: 0,
}))
const sim = { state: { players: { p: viewer }, zombies }, ground: () => 0 } as unknown as Simulation
const group = new Horde()
group.update(sim, viewer, 1, 1 / 60)
const cast = group.children.filter((o): o is SkinnedMesh => o instanceof SkinnedMesh)
const hand = (bone: number) => bone === 4 || bone === 8
const sleeve = (bone: number) => hand(bone) || bone === 3 || bone === 7

// A texture seam counts as a join only when both sides move together.
// Mixed skin weights or a reversed face make the directed edge unmatched.
test('all shoulders, elbows, wrists, fingertips, waist and knees close with opposing edge pairs', () => {
  assert.equal(cast.length, 12)
  for (const actor of cast) {
    const g = actor.geometry
    const { position: p, skinWeight: w, skinIndex: b, uv } = g.attributes
    const edges = new Map<number, number>()
    const seen = new Map<string, number>()
    const index = Array.from({ length: p.count }, (_, i) => {
      const key = [p.getX(i), p.getY(i), p.getZ(i), b.getX(i), b.getY(i), w.getX(i), w.getY(i)].join()
      const old = seen.get(key)
      if (old !== undefined) return old
      seen.set(key, i)
      return i
    })
    const tile = (i: number) => Math.floor(uv.getX(i) * 2) + Math.floor(uv.getY(i) * 4) * 2
    const corners = g.index!.array
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i],
        c = corners[i % 3 === 2 ? i - 2 : i + 1]
      if (sleeve(b.getX(a)) && sleeve(b.getX(c)))
        assert.equal(tile(a), tile(c), 'skin crosses a cloth cell')
      const key = index[a] * p.count + index[c]
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
    for (const [key, count] of edges) {
      const a = Math.floor(key / p.count),
        c = key % p.count,
        bone = b.getX(a)
      if (bone === 2 || bone >= 11) continue
      const y = p.getY(a)
      if (y > 1.43 || y < 0.118) continue
      // The neckline and the base of the neck sit inside the shirt.
      if (bone === 1 && y > 1.36 && Math.abs(p.getX(a)) < 0.1) continue
      if (edges.get(c * p.count + a) === count) continue
      assert.fail('unmatched seam at ' + [bone, p.getX(a), y, p.getZ(a)].join(', '))
    }
  }
})

test('cuffs stay together through sprints, crawling and upright reaches', () => {
  const seamPairs = cast.map((actor) => {
    const { position: p, skinIndex: b } = actor.geometry.attributes
    const seen = new Map<string, number>()
    const pairs: number[][] = []
    for (let i = 0; i < p.count; i++) {
      if (!sleeve(b.getX(i))) continue
      const key = [p.getX(i), p.getY(i), p.getZ(i)].join()
      if (seen.has(key)) pairs.push([seen.get(key)!, i])
      seen.set(key, i)
    }
    assert.equal(pairs.length, 24)
    return pairs
  })
  const a = new Vector3(),
    b = new Vector3()
  for (let frame = 0; frame < 60; frame++) {
    for (const actor of zombies) {
      actor.attack = Math.max(0, 1.26 - frame / 30)
      actor.kind = frame < 20 ? 'runner' : frame < 40 ? 'crawler' : 'shambler'
      actor.speed = actor.kind === 'runner' ? 4 : 1
      actor.z -= actor.speed / 30
    }
    group.update(sim, viewer, 1, 1 / 30)
    group.updateMatrixWorld(true)
    cast.forEach((actor, id) => {
      assert.ok(actor.visible)
      for (const [i, j] of seamPairs[id]) {
        actor.getVertexPosition(i, a)
        actor.getVertexPosition(j, b)
        assert.ok(a.distanceTo(b) < 1e-6)
      }
    })
  }
})

test('the lower hem stays on the pelvis and uses a separate belt texture boundary', () => {
  for (const actor of cast) {
    const g = actor.geometry
    const { position: p, skinWeight: w, skinIndex: b, uv } = g.attributes
    const seam = new Map<string, number[]>()
    const tile = (i: number) => Math.floor(uv.getX(i) * 2) + Math.floor(uv.getY(i) * 4) * 2
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y < 0.921 || y > 0.932 || sleeve(b.getX(i))) continue
      const key = [p.getX(i), y, p.getZ(i)].join()
      const side = seam.get(key) ?? []
      side.push(i)
      seam.set(key, side)
      assert.equal(b.getX(i), 0)
      assert.equal(w.getX(i), 1)
    }
    assert.equal(seam.size, 32)
    for (const pair of seam.values()) {
      assert.equal(pair.length, 2)
      const [a, c] = pair
      assert.ok(uv.getY(a) !== uv.getY(c))
    }
    const indices = g.index!.array
    for (let j = 0; j < indices.length; j++) {
      const i = indices[j]
      if (p.getY(i) < 0.917 || p.getY(i) > 0.932 || b.getX(i) !== 0) continue
      const other = indices[j % 3 === 2 ? j - 2 : j + 1]
      assert.equal(tile(i), tile(other))
    }
  }
})
