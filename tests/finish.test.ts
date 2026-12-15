import test from 'node:test'
import assert from 'node:assert/strict'
import { patina } from '../src/patina'
import { glove } from '../src/gloves'

test('glove seam paths and surface directions follow each mirrored vertex', () => {
  const [a, b] = [glove(-1), glove(1)].map((m) => m.geometry.attributes)
  const pos = a.position
  let near = 0
  for (let i = 0; i < pos.count; i++) {
    assert.ok(Math.abs(a.position.getX(i) + b.position.getX(i)) < 1e-6)
    assert.equal(a.position.getY(i), b.position.getY(i))
    assert.equal(a.position.getZ(i), b.position.getZ(i))
    assert.ok(Math.abs(a.normal.getX(i) + b.normal.getX(i)) < 1e-4)
    assert.ok(Math.abs(a.normal.getY(i) - b.normal.getY(i)) < 1e-4)
    assert.ok(Math.abs(a.normal.getZ(i) - b.normal.getZ(i)) < 1e-4)
    assert.equal(a.uv.getX(i), b.uv.getX(i))
    assert.equal(a.uv.getY(i), b.uv.getY(i))
    if (Math.abs(a.uv.getY(i)) < 2) near++
  }
  assert.ok(near > 60)
})

test('finish tile is deterministic, mipmapped and has sparse scratches', () => {
  const a = patina(),
    b = patina()
  assert.deepEqual(a.image.data, b.image.data)
  assert.equal(a.generateMipmaps, true)
  const pixels = a.image.data!
  assert.equal(pixels.length, 256 * 256 * 4)
  let worn = 0
  for (let i = 2; i < pixels.length; i += 4) {
    if (pixels[i] > 80) worn++
    assert.equal(pixels[i + 1], 255)
  }
  assert.ok(worn > 0 && worn < 256 * 256 * 0.07)
})

test('cloth patches stay on individual shells including through the thumb bend', () => {
  for (const side of [-1, 1]) {
    const g = glove(side).geometry
    const { panelIndex, uv, position } = g.attributes
    assert.equal(panelIndex.count, position.count)
    const extents = new Map<number, number>()
    for (let i = 0; i < panelIndex.count; i++) {
      const id = panelIndex.getX(i)
      extents.set(id, Math.max(extents.get(id) ?? 0, uv.getX(i)))
    }
    assert.equal(extents.size, 4)
    assert.ok(extents.get(2)! > 125)
    const ix = g.index!
    for (let i = 0; i < ix.count; i += 3) {
      const group = panelIndex.getX(ix.getX(i))
      assert.equal(panelIndex.getX(ix.getX(i + 1)), group)
      assert.equal(panelIndex.getX(ix.getX(i + 2)), group)
    }
  }
})
