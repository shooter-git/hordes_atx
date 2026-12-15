import assert from 'node:assert/strict'
import test from 'node:test'
import { DataTexture, MeshLambertMaterial, SkinnedMesh } from 'three'
import { Horde } from '../src/horde'
import { eyelidWeight } from '../src/portrait'
import type { Simulation, Player } from '../src/sim'

test('twelve fitted outfits share one mipmapped surface and close both eyes without moving the jaw', () => {
  const viewer = { id: 'p', x: 0, y: 0, z: -2 } as Player
  const zombies = Array.from('abcdefghijkl', id => ({
    id, x: 0, y: 0, z: 0, kind: 'shambler', hp: 90, speed: 0, yaw: 0, phase: 0
  }))
  const sim = {state: {zombies, players: {viewer}}, ground: () => 0} as unknown as Simulation
  const horde = new Horde()
  horde.update(sim, viewer, 1, 1 / 60)
  const near = horde.children.filter((a): a is SkinnedMesh => a instanceof SkinnedMesh)
  const material = near[0].material
  assert.ok(material instanceof MeshLambertMaterial)
  const atlas = material.map
  assert.ok(atlas instanceof DataTexture && atlas.generateMipmaps)
  assert.ok(atlas.image.data instanceof Uint8Array)
  assert.equal(atlas.image.data.byteLength, 512 * 1024 * 4)
  assert.equal(atlas.image.data[0], 255)
  assert.equal(near.length, 12)
  for (const mesh of near) {
    assert.equal(mesh.material, material)
    const geo = mesh.geometry
    assert.ok(geo.index!.count / 3 < 7200)
    const { position, uv, skinIndex } = geo.attributes
    const delta = geo.morphAttributes.position![mesh.morphTargetDictionary!.blink]
    assert.equal(delta.count, position.count)
    assert.ok(geo.morphTargetsRelative)
    const eyes = [0, 0]
    let painted = 0
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      assert.ok(u >= 0 && u <= 1 && v >= 0 && v <= 1)
      if (u || v) painted++
      const dy = delta.getY(i), dz = delta.getZ(i)
      if (!dy && !dz) continue
      assert.equal(skinIndex.getX(i), 2)
      const y = position.getY(i)
      assert.ok(y > 1.60 && y < 1.65)
      if (dy) eyes[Number(position.getX(i) > 0)]++
    }
    assert.ok(eyes.every(count => count >= 12))
    assert.ok(painted > 1000)
  }
})

test('eyelids reopen more slowly than they close, then rest', () => {
  assert.equal(eyelidWeight(0, 0), 0)
  assert.equal(eyelidWeight(.073, 0), 1)
  assert.ok(eyelidWeight(.073 + .06, 0) > eyelidWeight(.073 - .06, 0))
  assert.equal(eyelidWeight(.24, 0), 0)
  assert.equal(eyelidWeight(2, 0), 0)
})
