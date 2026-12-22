import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { needsReflection, seesWater, waterSquares } from '../src/lake'
import { StreetVisibility } from '../src/streetVisibility'
import type { World } from '../src/world'

test('shoreline queries retain planar images for the bridge, lake and roof but skip inland cameras', () => {
  const { water, roads }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const deck = roads.find((r) => r.bridge != null && r.name === 'CONGRESS AVE')!
  const [x, z] = deck.p[Math.floor(deck.p.length / 2)]
  for (const q of [1, 2, 3]) {
    assert.equal(needsReflection(water, new Vector3(x, 15, z), q), true)
    assert.equal(needsReflection(water, new Vector3(178, 19, 882), q), false)
    assert.equal(needsReflection(water, new Vector3(178, 65, 882), q), true)
    for (const [x, z] of water[0]) assert.equal(needsReflection(water, new Vector3(x, 1, z), q), true)
  }
  assert.equal(needsReflection(water, new Vector3(x, 100, z), 0), false)
  assert.equal(needsReflection(water, new Vector3(x, 0, z), 2), false)
})

const facing = (x: number, y: number, z: number, tx: number, tz: number) => {
  const camera = new PerspectiveCamera(75, 16 / 9, 0.08, 4000)
  camera.position.set(x, y, z)
  camera.lookAt(tx, y, tz)
  camera.updateMatrixWorld()
  return camera
}
test('the lake is mirrored when its water shows, not when it is behind the camera or a wall', () => {
  const shore = [[[-40, 100], [40, 100], [40, 240], [-40, 240]]] as World['water']
  const squares = waterSquares(shore)
  for (const [x, z] of [[-39, 101], [39, 239], [0, 170], [39, 101]])
    assert.ok(squares.some((b) => b.min.x <= x && b.max.x >= x && b.min.z <= z && b.max.z >= z), `${x},${z}`)
  const view = new StreetVisibility(),
    eye = new Vector3(0, 3, 0)
  // A long facade eight metres in front.
  const at = [-40, 0, 8, 40, 0, 8, 40, 30, 8, -40, 30, 8]
  const wall = new Mesh(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(at, 3)))
  const sees = (camera: PerspectiveCamera, walls: Mesh[] = [], quality = 2) => {
    view.begin(camera, walls)
    return seesWater(squares, eye, quality, view)
  }
  assert.equal(sees(facing(0, 3, 0, 0, 50)), true)
  assert.equal(sees(facing(0, 3, 0, 0, -50)), false)
  assert.equal(sees(facing(0, 3, 0, 0, 50), [wall]), false)
  eye.set(0, 3, -400)
  assert.equal(sees(facing(0, 3, -400, 0, 50)), false, 'out of range')
})
