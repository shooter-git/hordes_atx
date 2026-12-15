import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { pickup, Hands } from '../src/gear'
import type { Player } from '../src/sim'
import art from '../src/data/form.json'

const designs = [
  ['Pistol', art.ash],
  ['Shotgun', art.cedar],
  ['Rifle', art.olive],
  ['Scoped rifle', art.sand],
  ['Revolver', art.steel],
  ['Flare gun', art.ember],
  ['Lever-action', art.hickory],
  ['Double-barrel', art.briar],
] as const

test('eight complete Blender silhouettes use the exported topology and split normals in the game', () => {
  const hands = new Hands()
  for (const [name, design] of designs) {
    const p = { id: 'p', gear: [{ name }], hp: 100, slot: 0, reload: 0, speed: 0, yaw: 0 } as Player
    for (let i = 0; i < 30; i++) hands.update(p, 1 / 60, [])
    const world = pickup(name)
    let total = 0
    for (const [part, source] of Object.entries(design)) {
      const g = (hands.getObjectByName(part) as T.Mesh).geometry
      assert.equal(g, (world.getObjectByName(part) as T.Mesh).geometry)
      const { position, normal } = g.attributes
      const indices = g.index!.array
      const expected = Buffer.from(source.triangles, 'base64')
      const points = Buffer.from(source.points, 'base64')
      assert.equal(position.count * 9, points.length)
      assert.equal(indices.length * 2, expected.length)
      assert.equal(new Set(indices).size, position.count)
      const a = new T.Vector3(),
        b = a.clone(),
        c = a.clone()
      for (let i = 0; i < indices.length; i += 3) {
        const u = indices[i],
          v = indices[i + 1],
          w = indices[i + 2]
        assert.equal(u, expected.readUInt16LE(2 * i))
        assert.equal(v, expected.readUInt16LE(2 * i + 2))
        assert.equal(w, expected.readUInt16LE(2 * i + 4))
        a.fromBufferAttribute(position, u)
        b.fromBufferAttribute(position, v)
        c.fromBufferAttribute(position, w)
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-23, name + ' ' + part + ' ' + i)
      }
      for (let i = 0; i < position.count; i++) {
        a.set(points.readInt8(i * 9 + 6), points.readInt8(i * 9 + 7), points.readInt8(i * 9 + 8))
        b.fromBufferAttribute(normal, i)
        assert.ok(Math.abs(b.length() - 1) < 1e-5)
        assert.ok(b.dot(a.normalize()) > 0.99999)
      }
      total += indices.length / 3
    }
    // The later handguns and long guns are simpler than the original four.
    assert.ok(total >= 3000 && total < 22000, name + ' ' + total)
  }
})
