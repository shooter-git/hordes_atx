import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { Box3, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { City } from '../src/city'
import type { World } from '../src/world'
import views from './views.json'

const bytes = readFileSync('public/data/world.json')
const world: World = JSON.parse(bytes.toString())
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex')

type Tile = {
  x: number
  z: number
  levels: { lod: number; path: string; count: number; triangles: number; bytes: number; sha256: string }[]
}

test('decode each distant mesh with the runtime loader and verify world placement', async () => {
  const path = 'public/skyline/'
  const manifest: { size: number; source: string; tiles: Tile[] } = JSON.parse(
    readFileSync(path + 'manifest.json', 'utf8')
  )
  assert.equal(manifest.source, hash(bytes))
  const ids = new Set(world.buildings.map((b) => b.id))
  const counts = new Map<string, [number, number]>()
  for (const row of readFileSync('docs/skyline.csv', 'utf8').trim().split('\n').slice(1)) {
    const [id, , , height, tile] = row.split(',')
    assert.ok(!ids.has(id), 'duplicate building ' + id)
    ids.add(id)
    const count: [number, number] = counts.get(tile) ?? [0, 0]
    count[0]++
    if (Number(height) >= 10) count[1]++
    counts.set(tile, count)
  }
  assert.ok(counts.size > 0)
  await MeshoptDecoder.ready
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  for (const { x, z, levels } of manifest.tiles) {
    const key = x + '_' + z
    const countsByLevel = counts.get(key)
    assert.ok(countsByLevel, key)
    counts.delete(key)
    assert.deepEqual(
      levels.map((l) => l.count),
      countsByLevel.filter(Boolean),
      key
    )
    const size = manifest.size
    // The frustum test in FarBuildings must account for whole buildings
    // extending beyond the tile of their first footprint corner.
    const box = new Box3(
      new Vector3(x * size - 140, -30, z * size - 140),
      new Vector3((x + 1) * size + 140, 155, (z + 1) * size + 140)
    )
    for (const [i, level] of levels.entries()) {
      assert.equal(level.lod, i)
      const buffer = readFileSync(path + level.path)
      assert.equal(buffer.length, level.bytes)
      assert.equal(hash(buffer), level.sha256)
      const { scene } = await loader.parseAsync(Uint8Array.from(buffer).buffer, '')
      const bounds = new Box3().setFromObject(scene, true)
      assert.ok(!bounds.isEmpty() && box.containsBox(bounds), level.path)
      let triangles = 0
      scene.traverse((mesh) => {
        if (!(mesh instanceof Mesh)) return
        const geometry = mesh.geometry
        triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3
        geometry.dispose()
      })
      assert.equal(triangles, level.triangles, level.path)
    }
  }
  assert.equal(counts.size, 0)
})

test('frame the river towers and both Sixth Street storefront groups', () => {
  const city = new City(world)
  function camera(i: number) {
    const v = views[i],
      x = (v.lon + 97.74) * 96200,
      z = (30.2747 - v.lat) * 110980
    const cam = new PerspectiveCamera(v.fov, 16 / 9, 0.045, 5900)
    cam.position.set(x, v.elevation || city.ground(x, z) + 1.7, z)
    cam.rotation.set((v.pitch * Math.PI) / 180, (-v.yaw * Math.PI) / 180, 0, 'YXZ')
    cam.updateMatrixWorld()
    return cam
  }
  function frame(cam: PerspectiveCamera, x: number, z: number, h: number) {
    const projected = new Vector3(x, city.ground(x, z) + h, z).project(cam)
    assert.ok(
      Math.max(Math.abs(projected.x), Math.abs(projected.y), Math.abs(projected.z)) < 1,
      'offscreen subject at ' + x + ',' + z + ' projected ' + projected.toArray()
    )
    return projected.x
  }
  const travis = world.buildings.find((b) => b.id === '681625')
  assert.ok(travis && Math.abs(travis.h - 171.3) < 1)
  const river = camera(7)
  assert.ok(frame(river, -26, 1625, travis.h) < frame(river, 44, 1511, 312.42))
  for (const i of [1, 3]) {
    const west = camera(i)
    assert.ok(frame(west, -1056, 773, 210.31) < frame(west, -1006, 1014, 181.05))
  }
  for (const [i, left, right] of [
    [10, [194.78, 872.59], [253.07, 891.48]],
    [6, [335.5, 917.8], [346.48, 921.28]],
  ] as const) {
    const street = camera(i)
    const a = frame(street, left[0], left[1], 4),
      b = frame(street, right[0], right[1], 4)
    assert.ok(a < 0 && b > 0, 'street subject must span the center of view ' + i)
  }
})
