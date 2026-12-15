import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { riverStand } from '../src/banks'
import { City } from '../src/city'
import { clearRoads } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import shore from '../src/data/lakeside.json'
import districts from '../src/data/districts.json'
import type { Point, Road, World } from '../src/world'
import views from './views.json'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const display = profileStreets(clearRoads(world), world)
const stand = riverStand(display, city.ground)

test('north bank trees stay on dry land and their nominal crowns clear mapped paths', () => {
  assert.ok(stand.length)
  for (const { x, z, y, width, height } of stand) {
    assert.ok(width > 0 && height > 0 && y > 0 && !city.water(x, z))
    assert.equal(y, city.ground(x, z))
    for (const [u, v] of districts.docks) assert.ok(Math.hypot(x - Number(u), z - Number(v)) > width / 2)
  }
  // Independent point-to-segment distances, including endpoints, across all
  // displayed roads and paths. The rail corridor has a 5 m half-width.
  const paths: Road[] = [
    ...display.roads,
    ...(display.sidewalks ?? []),
    { p: shore.track as Point[], w: 10, name: 'rail' },
  ]
  for (const r of paths) {
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [X, Z] = r.p[i],
        dx = X - x,
        dz = Z - z
      const length = dx * dx + dz * dz || 1
      const xmin = Math.min(x, X),
        xmax = Math.max(x, X),
        zmin = Math.min(z, Z),
        zmax = Math.max(z, Z)
      for (const tree of stand) {
        const buffer = (tree.width + r.w) / 2
        if (
          tree.x < xmin - buffer ||
          tree.x > xmax + buffer ||
          tree.z < zmin - buffer ||
          tree.z > zmax + buffer
        )
          continue
        const t = Math.min(1, Math.max(0, ((tree.x - x) * dx + (tree.z - z) * dz) / length))
        const d = Math.hypot(tree.x - x - t * dx, tree.z - z - t * dz)
        assert.ok(d >= buffer, JSON.stringify({ tree, road: r.name, clearance: d - buffer }))
      }
    }
  }
})

test('north bank crowns project below both tower silhouettes at the two river viewpoints', (t) => {
  for (const [i, width, y0, y1] of [
    [1, 350, 365, 500],
    [3, 600, 240, 322],
  ]) {
    const v = views[i],
      camera = new PerspectiveCamera(v.fov, 16 / 9, 0.045, 5900)
    const x = (v.lon + 97.74) * 96200,
      z = (30.2747 - v.lat) * 110980
    camera.position.set(x, v.elevation || city.ground(x, z) + 1.7, z)
    camera.rotation.set((v.pitch * Math.PI) / 180, (-v.yaw * Math.PI) / 180, 0, 'YXZ')
    camera.updateMatrixWorld()
    // Bounding rectangles approximate gross coverage. They intentionally omit
    // leaf transparency, wind, intervening geometry and existing vegetation.
    const area = new Uint8Array(width * (y1 - y0))
    for (const tree of stand) {
      const root = new Vector3(tree.x, tree.y, tree.z).project(camera)
      if (Math.abs(root.z) > 1) continue
      const top = new Vector3(tree.x, tree.y + tree.height, tree.z).project(camera)
      const start = (1 - top.y) * 270,
        bottom = (1 - root.y) * 270
      const center = (root.x + 1) * 480,
        dx = ((bottom - start) * tree.width) / tree.height / 2
      if (center + dx < 0 || center - dx >= width) continue
      // Seaholm and the Independent are sampled above the shoreline.
      assert.ok(start > 218, v.name + ' canopy rises across skyline')
      const left = Math.max(0, Math.round(center - dx)),
        right = Math.min(width, Math.ceil(center + dx))
      for (let row = Math.max(y0, Math.round(start)); row < Math.min(y1, bottom); row++) {
        const offset = (row - y0) * width
        area.fill(1, offset + left, offset + right)
      }
    }
    const share = area.reduce((a, b) => a + b, 0) / area.length
    t.diagnostic(v.name + ' nominal coverage ' + (share * 100).toFixed(1) + '%')
    assert.ok(share > 0 && share < 1, v.name)
  }
})
