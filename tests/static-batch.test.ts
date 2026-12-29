import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Batch, paint, lit } from '../src/mesh'

function panel(b = new Batch()) {
  b.quad([0, 0, 0], [4, 0, 0], [4, 3, 1], [0, 3, 0], 0x010203, -9999.125, 256, 1, 5200.75)
  return b
}

test('static batches keep positions, topology, bounds and fine linear shades', () => {
  const b = panel()
  const reference = b.geo()
  for (const mat of [paint, lit]) {
    const mesh = b.mesh(mat),
      g = mesh.geometry
    const { position, normal, color, uv } = g.attributes
    assert.ok(mesh.castShadow && mesh.receiveShadow)
    assert.deepEqual(position.array, reference.attributes.position.array)
    assert.deepEqual(g.index?.array, reference.index?.array)
    assert.ok(g.index?.array instanceof Uint16Array)
    assert.deepEqual(g.boundingSphere, reference.boundingSphere)
    assert.equal(uv, undefined)
    assert.ok(normal.normalized && normal.array instanceof Int8Array)
    // Each vertex starts on a multiple of four bytes.
    assert.equal(normal.itemSize, 4)
    assert.ok(color.normalized && color.array instanceof Uint16Array)
    assert.equal(
      position.array.byteLength + normal.array.byteLength + color.array.byteLength,
      22 * position.count
    )
    for (let i = 0; i < position.count; i++) {
      const high = new T.Vector3().fromBufferAttribute(reference.attributes.normal, i)
      const low = new T.Vector3().fromBufferAttribute(normal, i)
      assert.ok(low.distanceTo(high) < 0.007)
      assert.equal(new T.Color().fromBufferAttribute(color, i).getHex(), 0x010203)
    }
  }
  assert.deepEqual(b.geo().attributes.uv.array, reference.attributes.uv.array)
})

test('custom materials retain precise shader and raycast UVs even without a map', () => {
  const b = panel(),
    mat = paint.clone()
  const mesh = b.mesh(mat)
  const original = new T.Mesh(b.geo(), mat)
  assert.deepEqual(mesh.geometry.attributes.uv.array, original.geometry.attributes.uv.array)
  const ray = new T.Raycaster(new T.Vector3(2, 1, 5), new T.Vector3(0, 0, -1))
  const hit = ray.intersectObject(mesh)[0],
    source = ray.intersectObject(original)[0]
  assert.ok(hit.uv && hit.normal && source.normal)
  assert.deepEqual(hit.uv, source.uv)
  assert.equal(hit.distance, source.distance)
  assert.ok(hit.normal.distanceTo(source.normal) < 0.007)
})

test('shared materials keep UVs while a texture or shader override is present', () => {
  const b = panel(),
    texture = new T.Texture()
  const map = paint.map,
    shader = lit.onBeforeCompile
  try {
    paint.map = texture
    lit.onBeforeCompile = () => {}
    for (const material of [paint, lit])
      assert.deepEqual(b.mesh(material).geometry.attributes.uv.array, new Float32Array(b.uv))
  } finally {
    paint.map = map
    lit.onBeforeCompile = shader
    texture.dispose()
  }
})

test('editable and subclass geometry keeps raw float channels and UVs', () => {
  class Editable extends Batch {}
  for (const g of [panel().geo(), panel(new Editable()).mesh().geometry]) {
    for (const key of ['position', 'normal', 'color', 'uv']) {
      assert.ok(g.attributes[key].array instanceof Float32Array)
      assert.equal(g.attributes[key].normalized, false)
    }
  }
})

test('out-of-range and sub-quantum color channels survive unmodified', () => {
  for (const k of [4.25, -0.5, 1e-7]) {
    const b = panel()
    b.vertex(0, 0, 0, 0x0000ff, 0, 0, k)
    const { color, normal } = b.mesh(lit).geometry.attributes
    assert.ok(color.array instanceof Float32Array)
    assert.deepEqual(color.array, new Float32Array(b.rgb))
    assert.equal(normal.getZ(4), 0)
  }
})

test('large batches preserve the index at the 16-bit primitive restart boundary', () => {
  const b = new Batch()
  b.pos = new Array(65536 * 3).fill(0)
  b.rgb = new Array(65536 * 3).fill(0)
  b.idx.push(0, 1, 65535)
  const g = b.mesh().geometry
  assert.deepEqual(g.index?.array, new Uint32Array(b.idx))
  assert.equal(g.attributes.normal.getX(65535), 0)
})

test('a batch put by in between, or taken into another, makes the same geometry', () => {
  const fill = (b: Batch, put = () => {}) => {
    panel(b)
    put()
    b.box(0x5a6b7c, 3, 2, -1, 1, 2, 3, 0.4)
    put()
    b.quad([-0, 1, 0], [4, 1, 0], [4, 3, 1], [0, 3, 0], 0x010203, 0, 0)
    return b
  }
  const plain = fill(new Batch()),
    packed = new Batch(),
    whole = new Batch()
  fill(packed, () => packed.pack())
  const first = panel(),
    rest = new Batch()
  rest.box(0x5a6b7c, 3, 2, -1, 1, 2, 3, 0.4)
  rest.quad([-0, 1, 0], [4, 1, 0], [4, 3, 1], [0, 3, 0], 0x010203, 0, 0)
  whole.take(first)
  whole.take(rest)
  for (const b of [packed, whole]) {
    assert.deepEqual(b.size, { vertices: plain.pos.length / 3, indices: plain.idx.length })
    for (const material of [undefined, paint]) {
      const [a, c] = [plain.geo(material), b.geo(material)]
      assert.deepEqual(c.attributes, a.attributes)
      assert.deepEqual(c.index!.array, a.index!.array)
      assert.deepEqual(c.boundingSphere, a.boundingSphere)
    }
  }
})

test('a leaf with both its faces on the same corners still looks somewhere', () => {
  const g = new Batch()
  for (const [x, y, z] of [[0, 0, 0], [1, 0, 0], [0, 2, 1]]) g.vertex(x, y, z, 0x658765)
  g.triangle(0, 1, 2)
  g.triangle(0, 2, 1)
  const n = g.mesh(new T.MeshBasicMaterial()).geometry.attributes.normal
  for (let i = 0; i < 3; i++) assert.deepEqual([n.getX(i), n.getY(i), n.getZ(i)], [0, 1, 0])
})
