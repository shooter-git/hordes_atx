import assert from 'node:assert/strict'
import test from 'node:test'
import { BufferAttribute, BufferGeometry, Float32BufferAttribute } from 'three'
import { CityBatch } from '../src/cityBatch'
import { column, emptyRooms } from '../src/column'
import { Batch, paint, random } from '../src/mesh'
import { finish } from '../src/meshMath'
import { remember } from '../src/remember'

// Everything a builder does to a batch: primitives, retagging the last quad,
// lifting a vertex, reversing a face and reading its own list back.
function furnish(g: Batch) {
  const next = random(7)
  for (let i = 0; i < 900; i++) {
    const [x, y, z] = [next() * 90, next() * 20, next() * 90]
    g.box(0x8d7f6a + i, x, y, z, 1 + next(), 2, 0.3, next() * 3)
    if (i % 7 === 0) g.cyl(0x334455, x, y, z, 0.4, 3, 0, 0.2, 9)
    g.quad([x, y, z], [x + 1, y, z], [x + 1, y + 1, z], [x, y + 1, z], 0xaabbcc, 2, 3, 0.7, 256)
    g.uv.splice(-8, 8, 1, 2, 3, 4, 5, 6, 7, y)
    g.pos[g.pos.length - 2] += 0.5
    const swap = g.idx[g.idx.length - 1]
    g.idx[g.idx.length - 1] = g.idx[g.idx.length - 2]
    g.idx[g.idx.length - 2] = swap
  }
}

test('a city batch makes the same mesh as any other, also in a used buffer', () => {
  const plain = new Batch()
  furnish(plain)
  const wanted = plain.mesh(paint.clone()).geometry
  for (let round = 0; round < 3; round++) {
    const g = new CityBatch()
    furnish(g)
    const made = g.mesh(paint.clone()).geometry
    assert.deepEqual([g.pos.length, g.idx.length], [plain.pos.length, plain.idx.length])
    g.release()
    assert.equal(g.pos.length, 0)
    assert.deepEqual(Object.keys(made.attributes), Object.keys(wanted.attributes))
    for (const name of Object.keys(wanted.attributes))
      assert.deepEqual(made.attributes[name].array, wanted.attributes[name].array, name)
    assert.deepEqual(made.index!.array, wanted.index!.array)
    assert.deepEqual(made.boundingSphere, wanted.boundingSphere)
  }
  emptyRooms()
})

test('a column reads and writes like an array', () => {
  const list = column(),
    array: number[] = []
  for (const a of [list, array] as number[][]) {
    for (let i = 0; i < 300; i++) a.push(i, i + 0.5)
    a.splice(10, 4, 7)
    a.splice(-2, 2, 1, 2, 3)
    a[5] = -4
    a[a.length] = 11
    a.length -= 1
  }
  assert.deepEqual([...list], array)
  assert.deepEqual(list.slice(3, -2), array.slice(3, -2))
  assert.deepEqual(list.map((v) => v * 2), array.map((v) => v * 2))
  assert.equal(list.indexOf(-4), 5)
  assert.equal(list[list.length], undefined)
  assert.equal(JSON.stringify(list), JSON.stringify(array))
  assert.ok(list.every(Number.isFinite))
  assert.throws(() => (list[list.length + 1] = 0))
})

test('normals and bounds match three.js to the last bit', () => {
  const next = random(3),
    n = 400
  const make = () => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    g.setIndex(new BufferAttribute(Uint16Array.from(faces), 1))
    return g
  }
  const points = Array.from({ length: n * 3 }, () => next() * 900 - 450)
  // Shared vertices, flat triangles and one that names a vertex twice.
  const faces = Array.from({ length: 2400 }, () => Math.floor(next() * n)).concat([1, 1, 2, 5, 6, 5, 9, 9, 9])
  const ours = make(),
    theirs = make()
  finish(ours)
  theirs.computeVertexNormals()
  theirs.computeBoundingSphere()
  assert.deepEqual(ours.attributes.normal.array, theirs.attributes.normal.array)
  assert.deepEqual(ours.boundingSphere, theirs.boundingSphere)
})

test('a remembered height is the one the ground gave', () => {
  const height = (x: number, z: number) => Math.sin(x) * z
  const quick = remember(height, 64)
  for (let round = 0; round < 2; round++)
    for (let i = 0; i < 500; i++) assert.equal(quick(i * 0.37 - 80, i * 1.7), height(i * 0.37 - 80, i * 1.7))
})
