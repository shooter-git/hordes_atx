import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { garageTerrain } from '../src/garageTerrain'
import { ParkingFill } from '../src/parkingFill'
import { parkingPoint, parkingSites } from '../src/parkingSites'

test('Distant parking cuts close individually and reopen only with their streamed interiors', () => {
  const patches = new Map<string, number[]>()
  const probes = new Map<string, T.Raycaster>()
  for (const [id, u, v] of [
    ['626486', 7.779, 9.241],
    ['653987', 22.512, 26.764],
    ['465780w', 0, 5],
  ] as const) {
    const p = parkingSites.find((q) => q.id === id)!
    const g = new T.PlaneGeometry(180, 180, 18, 18)
    g.rotateX(-Math.PI / 2)
    g.translate(p.x, p.base, p.z)
    const xyz: number[] = []
    garageTerrain(g, Array.from(g.index!.array), p, xyz)
    assert.ok(xyz.length > 0 && xyz.length % 9 === 0)
    const [x, z] = parkingPoint(p, u, v)
    const ray = new T.Raycaster(new T.Vector3(x, p.base + 50, z), new T.Vector3(0, -1, 0))
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    assert.equal(ray.intersectObject(mesh).length, 0)
    const key = p.building ?? p.id
    patches.set(key, xyz)
    probes.set(key, ray)
    g.dispose()
    mesh.material.dispose()
  }
  const fill = new ParkingFill(patches)
  const visible = (id: string) => probes.get(id)!.intersectObject(fill).length > 0
  for (const id of probes.keys()) {
    assert.ok(visible(id))
    fill.show([{ id }], false)
    fill.update()
    for (const k of probes.keys()) assert.equal(visible(k), k !== id)
    fill.show([{ id }], true)
    fill.update()
    assert.ok(visible(id))
  }
  fill.show(
    [...probes.keys()].map((id) => ({ id })),
    false
  )
  fill.update()
  assert.ok(!fill.visible && fill.geometry.drawRange.count === 0)
  fill.geometry.dispose()
})
