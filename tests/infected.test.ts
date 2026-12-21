import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { gesture, readBodies, sculptedBones, sculptedLooks } from '../src/infected'
import { styles } from '../src/horde'

const folder = 'public/models/infected/'
const file = readFileSync(folder + 'infected.bin')
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer
await MeshoptDecoder.ready

test('every look has a sculpted body, and every body both of its sheets', () => {
  assert.equal(sculptedLooks, styles)
  const names = [...readBodies(bytes, true, MeshoptDecoder).keys()]
  assert.equal(names.length, 13)
  const files = new Set(readdirSync(folder))
  for (const name of names) for (const kind of ['color', 'normal']) assert.ok(files.has(`${name}-${kind}.ktx2`), name)
})

for (const small of [false, true])
  test('the ' + (small ? 'phone' : 'full') + ' bodies are whole, weighted and stand on the ground', () => {
    for (const [name, b] of readBodies(bytes, small, MeshoptDecoder)) {
      const { position, normal, uv, skinIndex, skinWeight } = b.geometry.attributes
      const index = b.geometry.index!
      assert.ok(index.count / 3 < (small ? 10000 : 22000), name + ' ' + index.count / 3)
      let low = Infinity,
        high = -Infinity
      const n = new Vector3()
      for (let i = 0; i < position.count; i++) {
        low = Math.min(low, position.getY(i))
        high = Math.max(high, position.getY(i))
        assert.ok(Math.abs(position.getX(i)) < 0.5 && Math.abs(position.getZ(i)) < 0.45, name)
        assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 0.03)
        let sum = 0
        for (let a = 0; a < 4; a++) {
          sum += skinWeight.getComponent(i, a)
          assert.ok(skinIndex.getComponent(i, a) < 18)
        }
        assert.ok(Math.abs(sum - 1) < 1e-4, name + ' weights ' + sum)
        assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1)
        assert.ok(b.part[i] < b.parts.length)
      }
      // Soles where the contact solver expects the old shoes' to be.
      assert.ok(low > 0.004 && low < 0.02, name + ' sole ' + low)
      assert.ok(high > 1.72 && high < 1.86, name + ' crown ' + high)
      for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < position.count)
    }
  })

test('the sculpted skeleton keeps the bones the poses and contacts use, where they were', () => {
  const bones = sculptedBones(0.205)
  bones[0].updateMatrixWorld(true)
  const at = (i: number) => bones[i].getWorldPosition(new Vector3())
  assert.equal(bones.length, 18)
  assert.ok(at(2).distanceTo(new Vector3(0, 1.48, 0)) < 1e-6)
  for (const [i, x] of [
    [11, -0.099],
    [12, 0.099],
  ])
    assert.ok(at(i).distanceTo(new Vector3(x, 0.087, 0)) < 1e-6)
  // A gesture never moves the hips or legs.
  for (const seed of [0.02, 0.1, 0.4, 0.61, 0.9]) {
    gesture(bones, seed, 3, 0.8, 0.3, false, false)
    for (const i of [0, 5, 6, 9, 10, 11, 12]) assert.deepEqual(bones[i].rotation.toArray().slice(0, 3), [0, 0, 0])
  }
  gesture(bones, 0.4, 0, 1, 0, false, false)
  bones[0].updateMatrixWorld(true)
  const chin = new Vector3(0, -0.09, -0.085).applyMatrix4(bones[13].matrixWorld)
  assert.ok(chin.y < 1.5, 'an open jaw drops the chin')
})
