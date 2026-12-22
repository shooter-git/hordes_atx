import gloveShade from '../src/data/gloveShade.json'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, Box3, Vector3 } from 'three'
import { glove } from '../src/gloves'
import { Hands, pickup } from '../src/gear'
import { weapons, type Player, type Sfx } from '../src/sim'

test('stitched glove meshes have complete attributes and mirrored reach', () => {
  const hands = [glove(-1), glove(1)]
  for (const m of hands) {
    const g = m.geometry
    const n = g.attributes.position.count
    assert.equal(atob(gloveShade).length, n)
    for (const a of Object.values(g.attributes)) {
      assert.equal(a.count, n)
      assert.ok(a.array.every(Number.isFinite))
    }
    assert.ok(g.index!.array.every((i) => i < n))
    assert.ok(g.index!.count / 3 < 5400)
  }
  const [a, b] = hands.map((m) => new Box3().setFromObject(m, true))
  assert.ok(Math.abs(a.max.x + b.min.x) < 0.006)
  assert.ok(Math.abs(a.min.x + b.max.x) < 0.006)
})

test('all 26 held items remain finite across the animation sequence and share the local reflection texture', () => {
  const hands = new Hands()
  const p = {
    id: 'p',
    gear: Object.keys(weapons).map((name) => ({ name })),
    slot: 0,
    hp: 100,
    speed: 4,
    yaw: 0,
    reload: 0,
  } as Player
  const env = new Set()
  assert.equal(p.gear.length, 26)
  for (const [slot, { name }] of p.gear.entries()) {
    p.slot = slot
    for (let i = 0; i < 36; i++) {
      hands.update(p, 1 / 60, [])
      hands.updateMatrixWorld(true)
      hands.traverseVisible((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
    // What is on show: the muzzle flash waits out of sight at its full size.
    const box = new Box3()
    hands.traverseVisible((o) => {
      if (o instanceof Mesh) box.union(new Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld))
    })
    assert.ok(box.getSize(new Vector3()).length() < 2.5)
    pickup(name).traverse((o) => {
      if (o instanceof Mesh && o.material.isMeshStandardMaterial) env.add(o.material.envMap)
    })
  }
  assert.equal(env.size, 1)
  assert.ok(!env.has(null))
})

test('all 26 finishes match the offline occlusion bake and keep their own pattern', async () => {
  const { default: bake } = await import('../src/data/propShade.json', { with: { type: 'json' } })
  const keys: string[] = []
  const offsets = new Set<number>()
  for (const name of Object.keys(weapons)) {
    let shaded = 0
    pickup(name).traverse((m) => {
      if (!(m instanceof Mesh) || !m.material.isMeshStandardMaterial) return
      const key = name + '/' + m.name
      keys.push(key)
      const { position, uv } = m.geometry.attributes
      const data = atob((bake as Record<string, string>)[key])
      assert.equal(position.count, data.length)
      offsets.add(uv.getY(0))
      for (let i = 0; i < position.count; i++) {
        if (uv.getX(i) > 0.15) shaded++
        assert.ok(Math.abs(1 - data.charCodeAt(i) / 255 - uv.getX(i)) < 1e-6)
        assert.equal(uv.getY(i), uv.getY(0))
      }
    })
    assert.ok(shaded > 0, name)
  }
  assert.equal(offsets.size, 26)
  assert.deepEqual(keys.sort(), Object.keys(bake).sort())
})

test('a slide recoils but an exposed hammer stays on its gun', () => {
  const hands = new Hands()
  const travel = (name: string) => {
    const p = { id: 'p', gear: [{ name }], slot: 0, hp: 100, speed: 0, yaw: 0, reload: 0 } as Player
    for (let i = 0; i < 30; i++) hands.update(p, 1 / 60, [])
    hands.update(p, 1 / 60, [{ type: 'shot', id: 'p', name, x: 0, y: 0, z: 0 } as Sfx])
    return hands.getObjectByName('motion')!.position.z
  }
  assert.ok(travel('Pistol') > 0.01)
  for (const name of ['Revolver', 'Flare gun', 'Lever-action', 'Double-barrel']) assert.equal(travel(name), 0, name)
})
