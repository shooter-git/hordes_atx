import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cullGrove, grove, treeShadows } from '../src/trees'
import { StreetVisibility } from '../src/streetVisibility'
import { creekRuns } from '../src/visibleRuns'
import { Horde } from '../src/horde'
import type { Player, Simulation } from '../src/sim'

function camera(yaw = 0, fov = 70, x = 0) {
  const camera = new T.PerspectiveCamera(fov, 1, 0.01, 400)
  camera.position.set(x, 2, 0)
  camera.rotation.y = yaw
  camera.updateMatrixWorld()
  return camera
}
function view(yaw = 0, fov = 70, x = 0, shadow?: T.Frustum) {
  const v = new StreetVisibility()
  v.begin(camera(yaw, fov, x), [], shadow)
  return v
}
test('tree attributes survive equal count swaps, skipped uploads, empty frames, shadows and reflections', (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const ctx = { beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {}, ellipse() {}, fill() {} }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ getContext: () => ctx }) },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const trees = grove(
    [
      [1, -50],
      [1, 50],
      [2, -60],
      [2, 60],
    ],
    (x, z) => 0.07 * z
  )
  const [wood, leaf] = trees.children.map((m) => (m as T.Mesh<T.InstancedBufferGeometry>).geometry)
  const channels = [
    wood.attributes.base,
    wood.attributes.tip,
    wood.attributes.color,
    leaf.attributes.branch,
    leaf.attributes.spread,
  ] as T.InstancedBufferAttribute[]
  const source = channels.map((a) => Array.from(a.array))
  const check = (ids: number[]) => {
    assert.equal(wood.instanceCount, 10 * ids.length)
    assert.equal(leaf.instanceCount, 15 * ids.length)
    channels.forEach((a, i) => {
      const n = source[i].length / 4
      assert.deepEqual(
        Array.from(a.array.slice(0, n * ids.length)),
        ids.flatMap((id) => source[i].slice(id * n, (id + 1) * n))
      )
      assert.deepEqual(a.updateRanges, ids.length ? [{ start: 0, count: ids.length * n }] : [])
    })
  }
  cullGrove(trees, view())
  check([0, 2])
  const versions = channels.map((a) => a.version)
  cullGrove(trees, view(0, 15))
  assert.deepEqual(
    channels.map((a) => a.version),
    versions
  )
  cullGrove(trees, view(Math.PI))
  check([1, 3])
  cullGrove(trees, view(Math.PI / 2))
  check([])
  cullGrove(trees)
  check([0, 1, 2, 3])
  cullGrove(trees, view())
  check([0, 2])
  // The trees the light can see lead, and its pass stops after them.
  cullGrove(trees, view(0, 70, 0, view(-Math.PI).frustum))
  check([1, 3, 0, 2])
  assert.deepEqual([wood.userData.lit, leaf.userData.lit], [20, 30])
  const [trunk, canopy] = trees.children as T.Mesh<T.InstancedBufferGeometry>[]
  for (const m of [trunk, canopy]) {
    const all = m.geometry.instanceCount
    const pass = [null, null, null, null, m.geometry, null, null] as unknown as Parameters<T.Mesh['onBeforeShadow']>
    m.onBeforeShadow(...pass)
    assert.equal(m.geometry.instanceCount, all / 2)
    assert.equal(m.geometry.drawRange.count, 6)
    m.onAfterShadow(...pass)
    assert.equal(m.geometry.instanceCount, all)
    assert.equal(m.geometry.drawRange.count, Infinity)
  }
  treeShadows(false, trees)
  assert.ok(!trunk.castShadow && !canopy.castShadow)
  treeShadows(true, trees)
  assert.ok(trunk.castShadow && canopy.castShadow)
  // At extreme angles even a card with its centre outside the view must
  // survive if wind or the furthest corner could bring it back on screen.
  const card = leaf.attributes.branch,
    spread = leaf.attributes.spread
  let tested = 0
  for (let angle = -100; angle <= 100; angle++) {
    const visibility = view(angle * 0.004, 15)
    cullGrove(trees, visibility)
    const kept = new Set<number>()
    for (let i = 0; i < wood.instanceCount; i += 10) kept.add(wood.attributes.base.getZ(i))
    for (let i = 0; i < card.count; i++) {
      const j = i * 4,
        center = new T.Vector3().fromArray(source[3], j)
      const r = 0.5 * Math.hypot(source[4][j], source[4][j + 1]) + 0.099
      if (!visibility.frustum.intersectsSphere(new T.Sphere(center, r))) continue
      assert.ok(kept.has(source[0][40 * Math.floor(i / 15) + 2]))
      tested++
    }
  }
  assert.ok(tested > 50)
  assert.equal(spread.count, 60)
})

test('creek selection preserves input order, end fragments and water visible under walls', () => {
  const g = new T.BufferGeometry()
  const pos = []
  for (let i = 0; i < 49; i++) {
    const z = i >= 24 && i < 48 ? 50 : -50
    pos.push(-1, -4, z, 1, -4, z, 0, -4, z - 1)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const ix = Array.from({ length: 147 }, (_, i) => i)
  g.setIndex(ix)
  const runs = creekRuns(g)
  const v = view()
  v.wall(-10, -10, 10, -10, Math.sqrt(200), 12)
  assert.ok(v.covers(0, -50, 2, -4))
  const actual = () => Array.from(g.index!.array.slice(0, g.drawRange.count))
  runs.select(v)
  assert.deepEqual(actual(), [...ix.slice(0, 72), ...ix.slice(144)])
  const version = g.index!.version
  runs.select(v)
  assert.equal(g.index!.version, version)
  runs.select(view(Math.PI))
  assert.deepEqual(actual(), ix.slice(72, 144))
  runs.select(view(Math.PI / 2))
  assert.equal(g.drawRange.count, 0)
  runs.select()
  assert.deepEqual(actual(), ix)
})

test('distant actor phases, colors and matrices are packed together and only used prefixes upload', () => {
  const horde = new Horde()
  const p = { id: 'p', x: 0, z: 0, y: 0 } as Player
  const zombies = [-60, 50, -40, 30].map((z, i) => ({
    id: String(i),
    x: 0,
    y: 0,
    z,
    yaw: i,
    kind: ['runner', 'crawler', 'heavy', 'shambler'][i],
    speed: 0,
    phase: i + 0.23,
  }))
  const sim = { state: { zombies, players: { p } }, ground: () => 0 } as unknown as Simulation
  const far = horde.children.find((o) => o instanceof T.InstancedMesh) as T.InstancedMesh
  const attrs = [
    far.geometry.attributes.phase,
    far.geometry.attributes.palette,
    far.instanceMatrix,
  ] as T.InstancedBufferAttribute[]
  horde.update(sim, p, 0, 0)
  const expected = attrs.map((a) => Array.from(a.array.slice(0, 4 * a.itemSize)))
  // In the order of the list: the distant ones are not sorted (src/nearSet.ts).
  for (const [v, ids] of [
    [view(), [0, 2]],
    [view(Math.PI), [1, 3]],
    [view(Math.PI / 2), []],
    [undefined, [0, 1, 2, 3]],
  ] as const) {
    horde.update(sim, p, 0, 0, v?.frustum)
    assert.equal(far.count, ids.length)
    attrs.forEach((a, i) => {
      const n = a.itemSize
      assert.deepEqual(
        Array.from(a.array.slice(0, n * ids.length)),
        ids.flatMap((id) => expected[i].slice(id * n, id * n + n))
      )
      assert.deepEqual(a.updateRanges, ids.length ? [{ start: 0, count: n * ids.length }] : [])
    })
  }
})

test('turns preserve skinned pose and facial animation while displaced corpses stay visible', () => {
  const control = new Horde(),
    trimmed = new Horde()
  const p = { id: 'p', x: 0, z: 0, y: 0 } as Player
  const zombies = ['heavy', 'runner', 'crawler', 'shambler'].map((kind, i) => ({
    kind,
    id: 'near' + i,
    x: 0,
    y: 0,
    z: 7 + i,
    yaw: i,
    speed: 1.2,
    phase: i,
    climb: 0.7,
    attack: 0.52,
    dead: i === 3 ? 0.2 : 0,
  }))
  const sim = { state: { zombies, players: { p } }, ground: () => 0 } as unknown as Simulation
  const models = (h: Horde) => h.children.filter((o) => o instanceof T.SkinnedMesh) as T.SkinnedMesh[]
  // On High. Below it a body out of view is given up to one in view, as at the end here.
  for (let j = 0; j < 12; j++) {
    for (const z of zombies) z.z -= 0.03
    control.update(sim, p, 2, 1 / 60)
    trimmed.update(sim, p, 2, 1 / 60, view(j === 11 ? Math.PI : 0).frustum)
    assert.equal(models(trimmed).filter((m) => m.visible).length, j === 11 ? 4 : 1)
    control.updateMatrixWorld(true)
    trimmed.updateMatrixWorld(true)
    for (const [i, m] of models(trimmed).entries()) {
      const c = models(control)[i]
      assert.deepEqual(m.morphTargetInfluences, c.morphTargetInfluences)
      for (const [k, b] of m.skeleton.bones.entries())
        assert.deepEqual(b.matrixWorld.elements, c.skeleton.bones[k].matrixWorld.elements)
      if (i === 3 || j % 5 !== 0) continue
      const v = new T.Vector3()
      for (let vertex = 0; vertex < m.geometry.attributes.position.count; vertex++) {
        m.getVertexPosition(vertex, v)
        assert.ok(v.length() < 3.2)
      }
    }
  }
  const shown = () => models(trimmed).filter((m) => m.visible).length
  trimmed.update(sim, p, 0, 1 / 60, view(0).frustum)
  assert.equal(shown(), 0)
  trimmed.update(sim, p, 0, 1 / 60, view(Math.PI).frustum)
  assert.equal(shown(), 4)
})
