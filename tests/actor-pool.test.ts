import assert from 'node:assert/strict'
import test from 'node:test'
import { Frustum, PerspectiveCamera, SkinnedMesh, Vector3 } from 'three'
import { Eyeshine } from '../src/eyeshine'
import { Horde, looks } from '../src/horde'
import { hash } from '../src/mesh'
import type { Simulation, Player } from '../src/sim'

test('actors sharing a mesh keep independent blinking and head poses when their viewer order flips', () => {
  const actors = ['a', 'y'].map((id, i) => ({
    id,
    x: i * 2 - 1,
    y: 0,
    z: 0,
    kind: 'shambler',
    hp: 90,
    speed: 0,
    yaw: 0,
    phase: 0,
    dead: 0,
  }))
  assert.equal(hash(actors[0].id) % looks, hash(actors[1].id) % looks)
  const sim = { state: { zombies: actors, players: {} }, ground: () => 0 } as unknown as Simulation
  const viewer = { x: -1, y: 1.6, z: -3 } as Player
  const fixed = new Horde(),
    swapped = new Horde()
  const visible = (h: Horde) =>
    h.children.filter((o): o is SkinnedMesh => o instanceof SkinnedMesh && o.visible)
  const peaks = [0, 0],
    flips = new Set<SkinnedMesh>()
  let independent = 0
  for (let tick = 0; tick < 540; tick++) {
    viewer.x = -1
    fixed.update(sim, viewer, 1, 1 / 60)
    viewer.x = tick % 2 ? 1 : -1
    swapped.update(sim, viewer, 1, 1 / 60)
    const controls = visible(fixed)
    const models = visible(swapped)
    assert.equal(models.length, 2)
    assert.equal(models[0].geometry, models[1].geometry)
    assert.notEqual(models[0].skeleton, models[1].skeleton)
    assert.notEqual(models[0].morphTargetInfluences, models[1].morphTargetInfluences)
    const weights = actors.map((actor, i) => {
      const mesh = models.find((m) => m.position.x === actor.x)!
      if (!i) flips.add(mesh)
      const baseline = controls.find((m) => m.position.x === actor.x)!
      const weight = mesh.morphTargetInfluences![0]
      assert.ok(weight >= 0 && weight <= 1)
      assert.equal(weight, baseline.morphTargetInfluences![0])
      assert.equal(mesh.morphTargetInfluences![1], baseline.morphTargetInfluences![1])
      assert.deepEqual(
        mesh.skeleton.bones[2].quaternion.toArray(),
        baseline.skeleton.bones[2].quaternion.toArray()
      )
      peaks[i] = Math.max(peaks[i], weight)
      return weight
    })
    if (Math.abs(weights[0] - weights[1]) > 0.6) independent++
  }
  assert.equal(flips.size, 2)
  assert.ok(peaks.every((peak) => peak > 0.94))
  assert.ok(independent > 3)
  const mesh = visible(swapped)[0]
  const target = mesh.geometry.morphAttributes.position![0]
  const { skinIndex, position } = mesh.geometry.attributes
  const v = new Vector3()
  const sides = new Set<number>()
  for (let i = 0; i < target.count; i++) {
    v.fromBufferAttribute(target, i)
    if (!v.lengthSq()) continue
    assert.equal(skinIndex.getX(i), 2)
    assert.ok(v.length() < 0.035)
    assert.ok(Math.abs(position.getY(i) - 1.623) < 0.04)
    sides.add(Math.sign(position.getX(i)))
  }
  assert.deepEqual(sides, new Set([-1, 1]))
  for (const a of actors) {
    a.hp = 0
    a.dead = 0.1
  }
  swapped.update(sim, viewer, 1, 1 / 60)
  assert.ok(visible(swapped).every((m) => m.morphTargetInfluences![0] === 0))
})

test('the crowd tells whose eyes have seen you, near ones and far ones alike', () => {
  // At Ultra a body has bones of its own up to 46 m.
  for (const d of [34, 44, 56, 70]) {
    const eyes = (alert: number, inside = '') => {
      const horde = new Horde(),
        m = { id: 'a', x: 0, y: 0, z: -d, kind: 'runner', hp: 90, speed: 0, yaw: Math.PI, phase: 0, dead: 0, alert, inside: '' },
        shine = horde.children.find((o) => o instanceof Eyeshine) as Eyeshine
      let most = 0
      for (let i = 0; i < 60; i++) {
        horde.update({ state: { zombies: [m], players: {} }, ground: () => 0 } as unknown as Simulation, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, inside } as Player, 3, 1 / 60, undefined, 1, undefined, { lamp: 1 } as Parameters<Horde['update']>[7])
        most = Math.max(most, shine.geometry.instanceCount)
      }
      return most
    }
    assert.deepEqual([eyes(0), eyes(7)], [0, 1], d + ' m')
  }
})

test('upright neighbors draw in their upper bodies without shifting the soles or root', () => {
  const pair = (gap: number) => {
    const actors = ['a', 'm'].map((id, i) => ({
      id,
      x: gap * (i - 0.5),
      y: 0,
      z: 0,
      hp: 100,
      kind: 'shambler',
      yaw: 0,
      speed: 0,
      phase: 0,
    }))
    const sim = { state: { zombies: actors, players: {} }, ground: () => 0 } as unknown as Simulation
    const viewer = { x: 0, y: 1.6, z: -3 } as Player
    const horde = new Horde()
    // Change the pool slot order throughout the ease into the crowded pose.
    for (let k = 0; k < 35; k++) {
      viewer.x = k % 2 ? 0.7 : -0.7
      horde.update(sim, viewer, 2, 1 / 60)
    }
    horde.updateMatrixWorld(true)
    const meshes = horde.children.filter((m): m is SkinnedMesh => m.visible && m instanceof SkinnedMesh)
    const point = new Vector3()
    const poses = actors.map((actor) => {
      const m = meshes.find((m) => m.position.x === actor.x)!
      assert.deepEqual(m.position.toArray(), [actor.x, 0, 0])
      const { skinIndex, position } = m.geometry.attributes
      let left = Infinity,
        right = -Infinity,
        sole = Infinity
      for (let i = 0; i < position.count; i++) {
        m.getVertexPosition(i, point).applyMatrix4(m.matrixWorld)
        sole = Math.min(sole, point.y)
        if ([1, 3, 4, 7, 8].includes(skinIndex.getX(i))) {
          left = Math.min(left, point.x)
          right = Math.max(right, point.x)
        }
      }
      return { left, right, sole, head: m.skeleton.bones[2].getWorldPosition(point).x }
    })
    return {
      span: poses[0].right - poses[1].left + gap,
      sole: poses.map((p) => p.sole),
      heads: poses[1].head - poses[0].head,
    }
  }
  const baseline = pair(2)
  const neighbors = pair(0.55)
  assert.deepEqual(neighbors.sole, baseline.sole)
  assert.ok(neighbors.heads > 0.55)
  assert.ok(neighbors.span < baseline.span - 0.15)
  // A tiny residual offset must still lean away from the neighboring torso.
  assert.ok(pair(0.02).heads > 0)
})

test('camera zoom spends the existing near budget on magnified subjects in view', () => {
  const actors = Array.from({ length: 16 }, (_, i) => ({
    id: 'street-' + i,
    x: 0,
    y: 0,
    z: i < 4 ? 5 + i : -(30 + i),
    kind: 'shambler',
    hp: 90,
    speed: 0,
    yaw: 0,
    phase: 0,
    dead: 0,
  }))
  const sim = { state: { zombies: actors, players: {} }, ground: () => 0 } as unknown as Simulation
  const viewer = { x: 0, y: 1.6, z: 0 } as Player
  const camera = new PerspectiveCamera(16, 1, 0.045, 180)
  const frustum = new Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const crowd = new Horde()
  const count = () => crowd.children.filter((m) => m instanceof SkinnedMesh && m.visible).length
  crowd.update(sim, viewer, 0, 1 / 60, frustum)
  assert.equal(count(), 0)
  crowd.update(sim, viewer, 0, 1 / 60, frustum, 5)
  assert.ok(count() > 0 && count() <= 9)
  crowd.update(sim, viewer, 0, 1 / 60, frustum)
  assert.equal(count(), 0)
})
