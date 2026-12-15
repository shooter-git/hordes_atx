import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { settle } from '../src/settle'

test('props and both axles sit on the top street surface at any heading', () => {
  const plane = new T.PlaneGeometry(80, 80).rotateX(-Math.PI / 2)
  const vertices = plane.attributes.position
  const level = (x: number, z: number) => 0.073 + 0.09 * x - 0.045 * z
  for (let i = 0; i < vertices.count; i++) {
    vertices.setY(i, level(vertices.getX(i), vertices.getZ(i)))
  }
  const street = new T.Mesh(plane)
  const terrain = street.clone()
  terrain.position.y = -0.15
  terrain.updateMatrixWorld()
  const group = new T.Group()
  for (const yaw of [0, 1.4, Math.PI, 4.3, 5.8]) {
    for (const [width, length] of [
      [0, 0],
      [0.9, 1.66],
      [1.11, 3.93],
    ]) {
      settle(group, { x: 0, y: 0, z: 0 }, yaw, [terrain, street], width, length)
      for (const u of [-1, 1])
        for (const v of [-1, 1]) {
          const p = group.localToWorld(new T.Vector3(u * (width || 0.26), 0, v * (length || 0.4)))
          const error = p.y - level(p.x, p.z)
          assert.ok(Math.abs(error) < 0.003, 'ground mismatch ' + error)
        }
    }
  }
})
