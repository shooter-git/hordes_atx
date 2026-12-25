import { MeshBVH } from 'three-mesh-bvh'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { animateWing, wingModel } from '../src/wingModel'
import { packedWing } from '../src/paramotor'
import type { Vehicle } from '../src/sim'

test('All eight tapes stay fixed on the harness and follow their canopy junctions', () => {
  const cab = wingModel(true)
  const rig = cab.getObjectByName('rig')!
  const straps = cab.getObjectByName('webbing') as T.InstancedMesh
  const lines = cab.getObjectByName('suspension') as T.Mesh
  const v = { wing: packedWing(), driver: 'p', speed: 7 } as Vehicle
  const leads = cab.getObjectByName('leaders') as T.InstancedMesh
  const fixed: T.Vector3[] = []
  assert.equal(straps.count, 8)
  for (const [inflation, brake, bank, pitch] of [
    [0, 0, 0, 0],
    [0.46, 0, 0, -0.87],
    [1, 0, -0.56, -1.4],
    [1, 0.35, 0.56, -1.1],
    [1, 1, 0, 0],
  ]) {
    Object.assign(v.wing!, { inflation, brake, bank, landed: inflation < 1 })
    animateWing(cab, v, 1 / 60, 2.17, pitch)
    cab.updateMatrixWorld(true)
    const points = lines.geometry.attributes.position
    const ends = Array.from({ length: points.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(points, i).applyMatrix4(lines.matrixWorld)
    )
    for (let i = 0; i < straps.count; i++) {
      const m = new T.Matrix4()
      straps.getMatrixAt(i, m)
      m.premultiply(straps.matrixWorld)
      const bot = rig.worldToLocal(new T.Vector3(0, -0.5, 0).applyMatrix4(m))
      const top = new T.Vector3(0, 0.5, 0).applyMatrix4(m)
      fixed[i] ??= bot.clone()
      assert.ok(fixed[i].distanceTo(bot) < 0.0001)
      for (let j = 0; j < 3; j++) {
        leads.getMatrixAt(3 * i + j, m)
        m.premultiply(leads.matrixWorld)
        const foot = new T.Vector3(0, -0.5, 0).applyMatrix4(m)
        const split = new T.Vector3(0, 0.5, 0).applyMatrix4(m)
        assert.ok(top.distanceTo(foot) < 0.0001)
        assert.ok(ends.some((p) => split.distanceTo(p) < 0.0001))
      }
    }
  }
  assert.equal(rig.position.z, 0)
})

test('Looking down leans over the jacket and keeps the pack out of the lap view', () => {
  const cab = wingModel(true)
  const v = { wing: packedWing(), driver: 'p', speed: 10.7 } as Vehicle
  const camera = new T.PerspectiveCamera(70, 852 / 393, 0.01, 10)
  const pitch = -1.4
  cab.rotation.x = -pitch
  for (const landed of [true, false]) {
    Object.assign(v.wing!, { landed, inflation: landed ? 0.68 : 1 })
    animateWing(cab, v, 1 / 60, camera.aspect, pitch)
    cab.updateMatrixWorld(true)
    const center = new T.Raycaster()
    center.setFromCamera(new T.Vector2(0, 0), camera)
    assert.equal(center.intersectObject(cab).length, 0)
    for (const x of [-0.1, 0, 0.1]) {
      const ray = new T.Raycaster()
      ray.setFromCamera(new T.Vector2(x, -0.94), camera)
      const hit = ray.intersectObject(cab)[0]
      assert.ok(hit)
      cab.getObjectByName('pack')!.traverse((o) => assert.ok(hit.object !== o))
    }
  }
})

test('Lines stay clear of the propeller cage through inflation and both sleeves through flare', () => {
  const cab = wingModel(true)
  const v = { wing: packedWing(), driver: 'p', speed: 5 } as Vehicle
  const rig = cab.getObjectByName('rig')!
  const mesh = (name: string) => cab.getObjectByName(name) as T.Mesh
  const jacket = mesh('jacket')
  jacket.geometry.boundsTree = new MeshBVH(jacket.geometry, { indirect: true })
  const arms = ['left glove', 'right glove', 'upper-1', 'upper1'].map((name) => {
    const part = mesh(name)
    return { part, tree: new MeshBVH(part.geometry, { indirect: true }), inv: new T.Matrix4() }
  })
  function verify(part: T.Mesh, matrix: T.Matrix4, width: number, checkArm: boolean) {
    if (checkArm)
      for (const { part: arm, tree, inv } of arms) {
        assert.ok(
          !tree.intersectsGeometry(part.geometry, new T.Matrix4().multiplyMatrices(inv, matrix)),
          arm.name + ' intersects ' + part.name + ' at ' + v.wing!.inflation
        )
      }
    // Closest distance to the hub over the depth of both hoops, allowing for
    // the tube radius, the line thickness and a conservative 3 mm margin.
    const a = rig.worldToLocal(new T.Vector3(0, -0.5, 0).applyMatrix4(matrix))
    const b = rig.worldToLocal(new T.Vector3(0, 0.5, 0).applyMatrix4(matrix))
    const d = b.sub(a)
    if (d.z < 0) {
      a.add(d)
      d.negate()
    }
    const lo = Math.max(0, (0.337 - a.z) / (d.z || 1e-10))
    const hi = Math.min(1, (0.603 - a.z) / (d.z || 1e-10))
    if (lo > hi) return
    a.y -= 0.86
    const t = T.MathUtils.clamp(-(a.x * d.x + a.y * d.y) / (d.x * d.x + d.y * d.y || 1), lo, hi)
    a.addScaledVector(d, t)
    assert.ok(Math.hypot(a.x, a.y) > 0.734 + width, part.name + ' at ' + v.wing!.inflation)
  }
  for (const aspect of [393 / 852, 1, 852 / 393]) {
    for (const [brake, bank] of [
      [0, 0],
      [1, 0],
      [0, -0.56],
      [0.5, 0.56],
    ]) {
      for (const inflation of [0, 0.52, 0.68, 0.78, 0.85, 0.92, 1]) {
        Object.assign(v.wing!, {
          inflation,
          landed: inflation < 1,
          bank: inflation < 1 ? 0 : bank,
          brake,
        })
        animateWing(cab, v, 1 / 60, aspect)
        cab.updateMatrixWorld(true)
        for (const { inv, part } of arms) inv.copy(part.matrixWorld).invert()
        for (const { inv, part, tree } of arms.slice(2)) {
          assert.ok(
            tree.intersectsGeometry(
              jacket.geometry,
              new T.Matrix4().multiplyMatrices(inv, jacket.matrixWorld)
            ),
            part.name + ' separated from jacket'
          )
        }
        for (const name of ['webbing', 'leaders']) {
          const part = mesh(name) as T.InstancedMesh
          const m = new T.Matrix4()
          for (let i = 0; i < part.count; i++) {
            part.getMatrixAt(i, m)
            verify(
              part,
              m.premultiply(part.matrixWorld),
              name === 'webbing' ? 0.009 : 0.004,
              name === 'webbing'
            )
          }
        }
        for (const side of [-1, 1]) {
          const brakeLine = mesh('brake' + side)
          verify(brakeLine, brakeLine.matrixWorld, 0.0034, true)
        }
      }
    }
  }
})
