import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, MeshBasicMaterial, Raycaster, SkinnedMesh, Vector3 } from 'three'
import { Horde } from '../src/horde'
import { hash } from '../src/mesh'
import type { Simulation, Player } from '../src/sim'

test('all 12 near outfits have continuous face contours and stay below the former mesh budget', () => {
  const viewer = { id: 'viewer', x: 0, y: 0, z: -3 } as Player
  const zombies = Array.from('abcdefghijkl', id => ({
    id, x: 0, y: 0, z: 0, kind: 'shambler', hp: 90, speed: 0, yaw: 0, phase: 0
  }))
  assert.equal(new Set(zombies.map(z => hash(z.id) % 12)).size, 12)
  const sim = {state: {zombies, players: {viewer}}, ground: () => 0} as unknown as Simulation
  const horde = new Horde()
  horde.update(sim, viewer, 1, 1 / 60)
  const actors = horde.children.filter((o): o is SkinnedMesh => o instanceof SkinnedMesh)
  assert.equal(actors.length, 12)
  assert.equal(new Set(actors.map(o => o.material)).size, 1)

  // Sample the unposed mesh along the eye line, through both sides of the
  // mouth and up to the brows. Rays from the front must hit outward faces.
  const ray = new Raycaster(new Vector3(), new Vector3(0, 0, 1), 0, .5)
  const material = new MeshBasicMaterial()
  const noses = new Set<number>()
  for (const actor of actors) {
    const mesh = new Mesh(actor.geometry, material)
    assert.equal(actor.skeleton.bones.length, 13)
    assert.ok(mesh.geometry.index!.count / 3 < 7800)
    assert.ok(mesh.geometry.attributes.position.count < 5500)
    const depth = (x: number, y: number) => {
      ray.ray.origin.set(x, y, -.4)
      const hit = ray.intersectObject(mesh, false)[0]
      assert.ok(hit && hit.point.z < -.11, [x, y].join(' '))
      assert.equal(mesh.geometry.attributes.skinIndex.getX(hit.face!.a), 2)
      return -hit.point.z
    }
    const tip = depth(0, 1.576)
    noses.add(Math.round(tip * 1000))
    for (const s of [-1, 1]) {
      const socket = depth(s * .036, 1.623)
      assert.ok(socket < depth(s * .036, 1.647))
      assert.ok(tip - socket > .028)
      for (const y of [1.525, 1.542, 1.573, 1.606, 1.629, 1.647]) {
        depth(s * .019, y)
        depth(s * .054, y)
      }
    }
  }
  assert.ok(noses.size >= 3)
  material.dispose()
})
