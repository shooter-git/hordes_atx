import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { SkinnedMesh } from 'three'
import { Horde } from '../src/horde'
import type { Simulation, Player } from '../src/sim'

function cast(attack = 0) {
  const viewer = { id: 'p', x: 0, y: 0, z: -2 } as Player
  const zombies = Array.from('abcdefghijkl', (id) => ({
    id,
    x: 0,
    y: 0,
    z: 0,
    phase: 0,
    yaw: 0,
    kind: 'shambler',
    hp: 90,
    attack,
  }))
  const sim = { state: { zombies, players: { p: viewer } }, ground: () => 0 } as unknown as Simulation
  const group = new Horde()
  group.update(sim, viewer, 1, 1 / 60)
  return group.children.filter((m): m is SkinnedMesh => m instanceof SkinnedMesh)
}

test('all twelve skins use a single bounded face cell, confined to the head', () => {
  const sheet = readFileSync('public/surfaces/cast.ktx2')
  assert.deepEqual(
    [20, 24, 40].map((i) => sheet.readUInt32LE(i)),
    [1536, 1024, 11]
  )
  const actors = cast()
  assert.equal(actors.length, 12)
  const appearances = new Map<number, number>()
  for (const actor of actors) {
    const { complexion, feature, skinIndex } = actor.geometry.attributes
    const cells = new Set<number>()
    let eyes = 0
    for (let i = 0; i < complexion.count; i++) {
      const alpha = complexion.getZ(i)
      assert.ok(alpha >= 0 && alpha <= 1)
      if (!alpha) continue
      assert.equal(skinIndex.getX(i), 2)
      const u = complexion.getX(i) * 3,
        v = complexion.getY(i) * 2
      assert.ok(u % 1 > 0.04 && u % 1 < 0.96 && v % 1 > 0.04 && v % 1 < 0.96)
      cells.add(Math.floor(u) + Math.floor(v) * 3)
      if (feature.getY(i) === 16 && Math.abs(feature.getX(i)) === 4) {
        eyes++
        assert.equal(alpha, 1)
      }
    }
    assert.equal(eyes, 2)
    assert.equal(cells.size, 1)
    const [cell] = cells
    appearances.set(cell, (appearances.get(cell) ?? 0) + 1)
  }
  assert.deepEqual([...appearances.values()], [2, 2, 2, 2, 2, 2])
})

test('jaw movement clears the lips, leaves the upper teeth anchored and never intersects the blink target', () => {
  const resting = cast(),
    lunging = cast(0.63)
  resting.forEach((actor, id) => {
    const { position, feature, skinIndex } = actor.geometry.attributes
    const [blink, jaw] = actor.geometry.morphAttributes.position!
    assert.equal(actor.morphTargetDictionary!.jaw, 1)
    let moving = 0
    for (let i = 0; i < position.count; i++) {
      if (!jaw.getY(i) && !jaw.getZ(i)) continue
      moving++
      assert.equal(skinIndex.getX(i), 2)
      assert.ok(feature.getY(i) <= 6)
      assert.equal(blink.getY(i), 0)
      assert.equal(blink.getZ(i), 0)
      assert.ok(jaw.getY(i) < 0 && jaw.getY(i) > -0.04)
      assert.ok(jaw.getZ(i) >= 0)
    }
    assert.equal(moving, 7 * 17)
    const a = actor.morphTargetInfluences![1],
      b = lunging[id].morphTargetInfluences![1]
    assert.ok(b <= 1 && b - a > 0.54)
  })
})

test('a second player and an infected of the same identity use separate bodies and skins', () => {
  const viewer = { id: 'a', x: 0, y: 0, z: -2 } as Player
  const other = { id: 'b', x: 0, y: 0, z: 0, speed: 0, yaw: 0 }
  const sim = {
    state: { players: { a: viewer, b: other }, zombies: [] },
    ground: () => 0,
  } as unknown as Simulation
  const h = new Horde()
  h.update(sim, viewer, 1, 1 / 60)
  const mesh = h.children.find((m): m is SkinnedMesh => m instanceof SkinnedMesh)!
  const team = mesh.material
  assert.equal(mesh.morphTargetInfluences![1], 0)
  assert.equal(mesh.geometry.morphAttributes.normal!.length, 2)
  for (const target of mesh.geometry.morphAttributes.normal!) {
    assert.ok(target.array.every(Number.isFinite))
    assert.ok(target.array.some((x) => Math.abs(x) > 0.05))
  }
  h.update(
    {
      state: { players: { a: viewer }, zombies: [{ ...other, kind: 'shambler', phase: 0, hp: 90 }] },
      ground: () => 0,
    } as unknown as Simulation,
    viewer,
    1,
    1 / 60
  )
  assert.equal(mesh.visible, false)
  const infected = h.children.find((m): m is SkinnedMesh => m instanceof SkinnedMesh && m.visible)!
  assert.ok(infected.morphTargetInfluences![1] > 0)
  assert.notEqual(infected.material, team)
})

test('both shoulders and the neck share weights with the chest across the full wardrobe', () => {
  for (const mesh of cast()) {
    const { skinIndex, skinWeight } = mesh.geometry.attributes
    const blended = new Set<string>()
    for (let i = 0; i < skinIndex.count; i++) {
      const a = skinWeight.getX(i),
        b = skinWeight.getY(i)
      assert.ok(Math.abs(a + b - 1) < 1e-6 && a >= 0 && b >= 0)
      if (a > 0.05 && b > 0.05) blended.add([skinIndex.getX(i), skinIndex.getY(i)].join('-'))
    }
    assert.deepEqual(
      blended,
      new Set(['1-0', '1-2', '3-1', '7-1', '3-4', '7-8', '5-0', '9-0', '5-6', '9-10'])
    )
  }
})
