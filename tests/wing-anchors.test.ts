import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import { animateWing, wingModel } from '../src/wingModel'
import { packedWing } from '../src/paramotor'

function vertices(mesh: Mesh) {
  const p = mesh.geometry.attributes.position
  const points = new Map<string, Vector3>()
  for (let i = 0; i < p.count; i++) {
    const vertex = new Vector3().fromBufferAttribute(p, i)
    points.set(vertex.toArray().join(','), vertex)
  }
  return points
}
for (const cockpit of [true, false])
  test(
    (cockpit ? 'Cockpit' : 'Exterior') + ' keeps all load lines and brake leads attached',
    () => {
      const model = wingModel(cockpit)
      const mesh = (name: string) => model.getObjectByName(name) as Mesh
      const cells = mesh('cells'),
        lines = mesh('suspension')
      // Use the actual common cap centers and skin vertices. The 96
      // suspension anchors join 48 nose seams with two contacts each.
      const skin = vertices(cells),
        threads = vertices(lines)
      const anchors = [...threads].filter(([key]) => skin.has(key))
      assert.equal(anchors.length, 96 + 2 * 48)
      const wing = packedWing()
      const vehicle = {
        name: 'Paramotor',
        id: 'paramotor',
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        inside: '',
        roof: '',
        hp: 100,
        speed: 4,
        driver: 'p',
        wing,
      }
      model.position.set(5, 9, -4)
      model.rotation.y = 0.65
      for (const [inflation, brake, bank] of [
        [0, 0, 0],
        [0.5, 0, 0],
        [1, 0, 0],
        [1, 0.5, 0],
        [1, 1, -0.55],
        [0.34, 0.82, 0.36],
        [0, 0, 0],
      ]) {
        Object.assign(wing, { inflation, brake, bank, landed: inflation < 1 })
        animateWing(model, vehicle, 1 / 60, cockpit ? 0.48 : 1.6)
        model.updateMatrixWorld(true)
        for (const [key, endpoint] of anchors) {
          const a = endpoint.clone().applyMatrix4(lines.matrixWorld)
          const b = skin.get(key)!.clone().applyMatrix4(cells.matrixWorld)
          assert.ok(a.distanceTo(b) < 0.0001, 'separation at ' + [inflation, brake, bank, key])
        }
        for (const s of [-1, 1]) {
          const lead = mesh('brake' + s),
            toggle = mesh('toggle' + s)
          const bottom = new Vector3(0, -0.5, 0).applyMatrix4(lead.matrixWorld)
          const top = new Vector3(0, 0.5, 0).applyMatrix4(lead.matrixWorld)
          assert.ok(
            bottom.distanceTo(new Vector3(0, 0.04, -0.044).applyMatrix4(toggle.matrixWorld)) <
              0.0001
          )
          const straps = mesh('webbing') as InstancedMesh
          const m = new Matrix4()
          straps.getMatrixAt(s < 0 ? 3 : 7, m)
          const guide = new Vector3(0, 0.5, 0).applyMatrix4(m).applyMatrix4(straps.matrixWorld)
          assert.ok(top.distanceTo(guide) < 0.0001)
          if (inflation === 1) {
            const expected = new Vector3(s * 0.325, 0.715, -0.285).applyMatrix4(lines.matrixWorld)
            assert.ok(top.distanceTo(expected) < 0.0001)
          }
        }
      }
    }
  )
