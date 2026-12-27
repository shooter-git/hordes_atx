import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, Box3, BoxGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { StreetVisibility, completeIndices, cullDecor, lendIndex, splitting } from '../src/streetVisibility'

test('an occluder must cover all bearings, be closer, and hide the entire height', () => {
  const view = new StreetVisibility()
  const camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  camera.updateMatrixWorld()
  view.begin(camera, [])
  view.wall(-10, -10, 10, -10, Math.sqrt(200), 10)
  assert.ok(view.covers(0, -50, 2, 15))
  assert.ok(!view.covers(0, -50, 2, 40))
  assert.ok(!view.covers(0, -5, 2, 1))
  assert.ok(!view.covers(47, -50, 4, 1))
  assert.ok(!view.covers(0, 50, 2, 1))
  assert.ok(view.visible(new Box3(new Vector3(-2, -1, -10), new Vector3(2, 8, -8))))
  view.begin(camera, [])
  assert.ok(!view.covers(0, -50, 2, 15))
})
test('a low wall in front leaves the tower behind it to hide what it did', () => {
  const camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  camera.updateMatrixWorld()
  type Wall = [number, number, number, number, number, number]
  const tower: Wall = [-40, -40, 40, -40, Math.sqrt(3200), 90],
    shed: Wall = [-10, -10, 10, -10, Math.sqrt(200), 3]
  for (const walls of [
    [tower, shed],
    [shed, tower],
  ]) {
    const view = new StreetVisibility()
    view.begin(camera, [])
    for (const w of walls) view.wall(...w)
    assert.ok(view.covers(0, -90, 4, 60))
    // Between the two, only the shed hides, and only what is low.
    assert.ok(view.covers(0, -30, 2, 3))
    assert.ok(!view.covers(0, -30, 2, 20))
    assert.ok(!view.covers(0, -90, 4, 200))
  }
})
test('decorative culling restores all indexed triangles for other passes', () => {
  const camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  const view = new StreetVisibility()
  const g = new BoxGeometry(6, 6, 6, 8, 8, 8).translate(0, 0, -50)
  const mesh = new Mesh(g)
  const before = Array.from(g.index!.array).sort()
  camera.updateMatrixWorld()
  view.begin(camera, [])
  view.wall(-10, -10, 10, -10, Math.sqrt(200), 10)
  cullDecor(mesh, view)
  assert.equal(g.drawRange.count, 0)
  cullDecor(mesh)
  assert.equal(g.drawRange.count, g.index!.count)
  assert.deepEqual(Array.from(g.index!.array).sort(), before)
})

test('a batch split ahead of time and never in view is not drawn', () => {
  const nowhere = { visible: () => false } as unknown as StreetVisibility
  const mesh = new Mesh(new BoxGeometry(6, 6, 6, 8, 8, 8))
  for (const _ of splitting(mesh));
  cullDecor(mesh, nowhere)
  assert.equal(mesh.geometry.drawRange.count, 0)
})

test('off-camera shadow casters survive partitioning on High, then leave on Low', () => {
  const camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  const view = new StreetVisibility()
  const light = new DirectionalLight()
  light.position.set(0, 12, 30)
  light.target.position.set(0, 0, 30)
  light.updateMatrixWorld()
  light.target.updateMatrixWorld()
  light.shadow.updateMatrices(light)
  const g = new BoxGeometry(6, 6, 6, 8, 8, 8).translate(0, 0, 30)
  const mesh = new Mesh(g)
  camera.updateMatrixWorld()
  view.begin(camera, [], light.shadow.getFrustum())
  cullDecor(mesh, view)
  assert.equal(g.drawRange.count, g.index!.count)
  view.begin(camera, [])
  cullDecor(mesh, view)
  assert.equal(g.drawRange.count, 0)
})

test('a batch with one index sends the same triangles as one with two', () => {
  const camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  const view = new StreetVisibility()
  const blocks = () => {
    // Four blocks around the camera, so some portions are always out of view.
    const parts = [0, 1, 2, 3].map((k) => new BoxGeometry(6, 6, 6, 8, 8, 8).translate(k % 2 ? 90 : -90, 0, k < 2 ? -90 : 90))
    return new Mesh(mergeGeometries(parts)!)
  }
  const plain = blocks(),
    whole = blocks(),
    packed = blocks()
  for (const mesh of [plain, whole, packed]) cullDecor(mesh, { visible: () => true } as unknown as StreetVisibility)
  lendIndex(whole.geometry, false)
  lendIndex(packed.geometry, true)
  assert.deepEqual(completeIndices(whole.geometry), completeIndices(plain.geometry))
  const drawn = (mesh: Mesh) => Array.from(mesh.geometry.index!.array.slice(0, mesh.geometry.drawRange.count))
  const counts = new Set<number>()
  for (const yaw of [0, 0.8, 1.6, 2.4, 3.2, 4, 0]) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    view.begin(camera, [])
    for (const mesh of [plain, whole, packed]) cullDecor(mesh, view)
    counts.add(plain.geometry.drawRange.count)
    for (const mesh of [whole, packed]) {
      assert.deepEqual(drawn(mesh), drawn(plain))
      assert.equal(mesh.geometry.index!.array.byteLength, plain.geometry.index!.array.byteLength)
    }
  }
  assert.ok(counts.size > 1)
})
