import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { Scenery } from '../src/scenery'

test('approach prepares sections, jumps show a complete group and retreat releases buffers', () => {
  let released = 0
  const material = new T.MeshBasicMaterial()
  material.addEventListener('dispose', () => assert.fail('dispose only owned geometry'))
  const block = new Scenery(function* (target) {
    for (let i = 0; i < 4; i++) {
      const piece = new T.BoxGeometry()
      piece.addEventListener('dispose', () => released++)
      target.add(new T.Mesh(piece, material))
      yield
    }
  }, 100)
  assert.equal(block.updateDistance(111), false)
  assert.equal(block.children.length, 0)
  block.updateDistance(80)
  assert.equal(block.children.length, 1)
  assert.equal(block.visible, false)
  block.updateDistance(240)
  assert.equal(released, 1)
  assert.equal(block.updateDistance(-1), true)
  assert.equal(block.children.length, 4)
  assert.ok(block.visible)
  assert.equal(block.updateDistance(5), true)
  assert.equal(block.updateDistance(-5), true)
  assert.equal(released, 1)
  assert.equal(block.updateDistance(400), true)
  assert.equal(released, 5)
  assert.equal(block.children.length, 0)
  for (let i = 0; i < 8; i++) block.updateDistance(10)
  assert.equal(block.children.length, 4)
  assert.equal(block.updateDistance(-1), true)
  assert.equal(block.updateDistance(-2), false)
})
