import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from 'three'
import catalog from '../src/data/gear.json'
import { pickup } from '../src/gear'
import { settle } from '../src/settle'

test('every collectible rests on the floor and reports its centered footprint', () => {
  const tolerance = 1e-5
  for (const name of Object.keys(catalog.weapons)) {
    const prop = pickup(name)
    // Measure actual vertices. Rotating a cached bounding box can create a false gap.
    const bounds = new Box3().setFromObject(prop, true)
    const center = bounds.getCenter(new Vector3())
    const size = bounds.getSize(new Vector3())
    assert.ok([size.x, size.y, size.z].every((n) => Number.isFinite(n) && n > 0), name)
    assert.ok(Math.abs(bounds.min.y) < tolerance, name + ' floor offset ' + bounds.min.y)
    assert.ok(Math.hypot(center.x, center.z) < tolerance, name + ' off center')
    const [width, depth] = prop.userData.footprint
    assert.ok(Math.abs(width - size.x) < tolerance && Math.abs(depth - size.z) < tolerance, name)

    // A second copy must stay grounded after another instance is placed in the world.
    prop.rotation.y = 1.23
    prop.position.set(-173, 8.4, 420)
    const placed = new Box3().setFromObject(prop, true)
    assert.ok(Math.abs(placed.min.y - prop.position.y) < tolerance, name + ' after placement')
    const other = new Box3().setFromObject(pickup(name), true)
    assert.ok(bounds.equals(other), name + ' changed on reuse')
  }
})

test('collectibles settle on a tilted road even when terrain and pavement heights differ', () => {
  const road = new Mesh(new PlaneGeometry(10, 10), new MeshBasicMaterial())
  road.rotation.set(-Math.PI / 2, 0, 0.12, 'ZXY')
  road.position.set(2, 11, -6)
  road.updateMatrixWorld(true)
  const local = road.matrixWorld.clone().invert()
  for (const name of Object.keys(catalog.weapons)) {
    const prop = pickup(name)
    settle(prop, { x: 2, y: 10.8, z: -6 }, 0.72, [road])
    // In road coordinates the XY plane is the pavement. Inspect the nearest actual vertex.
    prop.applyMatrix4(local)
    const gap = new Box3().setFromObject(prop, true).min.z
    assert.ok(gap >= -1e-5 && gap <= 0.005, name + ' road gap ' + gap)
  }
  road.geometry.dispose()
  road.material.dispose()
})
