import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Coated } from '../src/coatings'
import { atelier } from '../src/atelier'

for (const compact of [true, false]) {
  test(
    'Blender ' + (compact ? 'enamel' : 'walnut') + ' preserves faces and color runs after quantization',
    () => {
      const mesh = new Coated()
      mesh.box(0x333a40, 0, 0, 0, 1, 1, 1)
      const offset = mesh.pos.length / 3
      const start = mesh.idx.length
      atelier(mesh, compact)
      const g = mesh.geo()
      const { position, normal, coating, color } = g.attributes
      const faces = mesh.idx.slice(start)
      assert.equal(coating.count, position.count)
      assert.equal(color.count, position.count)
      assert.ok(position.array.every(Number.isFinite))
      assert.ok(normal.array.every(Number.isFinite))
      assert.ok(faces.length > 15000 && faces.length <= 30000 && faces.length % 3 === 0)
      const used = new Set(faces)
      assert.equal(used.size, position.count - offset)
      for (const index of used) assert.ok(index >= offset && index < position.count)
      const a = new Vector3(),
        b = new Vector3(),
        c = new Vector3()
      for (let i = 0; i < faces.length; i += 3) {
        a.fromBufferAttribute(position, faces[i])
        b.fromBufferAttribute(position, faces[i + 1])
        c.fromBufferAttribute(position, faces[i + 2])
        assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-23, 'collapsed face ' + i / 3)
      }
    }
  )
}
