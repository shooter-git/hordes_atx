import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { dropAfterUpload } from '../src/device'
import { free } from '../src/free'

test('only whole buffers are given back, and once', () => {
  const whole = new Float32Array(64).fill(1),
    shared = new Float32Array(64).fill(2),
    part = shared.subarray(0, 32),
    list = [1, 2, 3]
  free(whole, part, list, null, undefined)
  free(whole)
  assert.equal(part[31], 2)
  assert.deepEqual(list, [1, 2, 3])
  // Browsers without the means keep it until they collect it.
  assert.equal(whole.length, 'transfer' in ArrayBuffer.prototype ? 0 : 64)
})

test('a phone keeps no pixels of a sent picture, and others keep them all', () => {
  const picture = () => new T.DataTexture(new Uint8Array(64).fill(7), 4, 4)
  const phone = dropAfterUpload(picture(), true),
    desktop = dropAfterUpload(picture(), false)
  assert.equal(phone.image.data!.length, 64)
  phone.onUpdate!(phone)
  assert.equal(phone.image.data, null)
  assert.deepEqual([phone.image.width, phone.image.height], [4, 4])
  assert.equal(desktop.onUpdate, null)
  assert.equal(desktop.image.data![63], 7)
})

test('what the browser will not give back is left as it was', () => {
  const kept = new Float32Array(4)
  Object.defineProperty(kept.buffer, 'transfer', { value: () => { throw new TypeError('kept') } })
  const next = new Float32Array(4)
  free(kept, next)
  assert.equal(kept.length, 4)
  assert.equal(next.length, 0)
})
