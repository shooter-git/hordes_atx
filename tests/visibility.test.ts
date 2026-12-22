import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, Box3, BoxGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { StreetVisibility, cullDecor } from '../src/streetVisibility'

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
test('a low front does not undo what a taller wall behind it hides', () => {
  const view = new StreetVisibility(),
    camera = new PerspectiveCamera(65, 1, 0.01, 2000)
  camera.updateMatrixWorld()
  const porch = () => view.wall(-10, -10, 10, -10, Math.sqrt(200), 3),
    tower = () => view.wall(-60, -40, 60, -40, Math.sqrt(5200), 90)
  // The same answer in either order.
  for (const walls of [[porch, tower], [tower, porch]]) {
    view.begin(camera, [])
    for (const w of walls) w()
    assert.ok(view.covers(0, -200, 5, 60), 'behind the tower')
    assert.ok(!view.covers(0, -200, 5, 400), 'taller than the tower')
    assert.ok(!view.covers(0, -45, 5, 60), 'the tower itself')
    assert.ok(view.covers(0, -45, 5, 1), 'low things behind the porch')
    assert.ok(!view.covers(150, -45, 5, 1), 'beside both')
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
