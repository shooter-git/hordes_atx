import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { icon } from '../src/landmarks'
import { seaholm } from '../src/seaholm'
import type { Building, World } from '../src/world'
import views from './views.json'

const data = readFileSync('public/data/world.json')
const world: World = JSON.parse(data.toString())
const city = new City(world)
const homes = world.buildings.find((b) => b.id === '125542')!
const independent = world.buildings.find((b) => b.landmark === 'independent')!

test('the world, source heights and skyline tiles refer to one Seaholm revision', () => {
  const source = JSON.parse(readFileSync('pipeline/sources.json', 'utf8'))
  const manifest = JSON.parse(readFileSync('public/skyline/manifest.json', 'utf8'))
  const digest = createHash('sha256').update(data).digest('hex')
  assert.equal(source.outputSHA256, digest)
  assert.equal(manifest.source, source.outputSHA256)
  const lines = readFileSync('docs/buildings.csv', 'utf8').split(/\r?\n/)
  for (const [id, update] of Object.entries(source.towerUpdates) as [
    string,
    { name: string; heightM: number; levels: number },
  ][]) {
    const buildings = world.buildings.filter((b) => b.id === id)
    assert.equal(buildings.length, 1, id)
    assert.equal(buildings[0].h, update.heightM)
    const rows = lines.filter((l) => l.startsWith(id + ','))
    assert.equal(rows.length, 1, id)
    const fields = rows[0].split(',')
    assert.equal(fields[1], update.name)
    assert.equal(Number(fields[3]), update.heightM)
    assert.equal(Number(fields[6]), update.levels)
    assert.equal(fields[11], id === '463431' ? 'Survey outline with exterior references and estimated details' : 'landmark approximation')
  }
  assert.equal(homes.h, 103.94)
})

function center(b: Building) {
  const xs = b.p.map((v) => v[0]),
    zs = b.p.map((v) => v[1])
  return city.pos((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2)
}

test('Pfluger Bridge sees Seaholm in front of the Independent with its upper floors clear', () => {
  const view = views.find((v) => v.name === 'Pfluger Bridge east')!
  const angle = Math.PI / 180
  const camera = new PerspectiveCamera(view.fov, 16 / 9, 0.045, 5900)
  const x = (view.lon + 97.74) * 96200,
    z = (30.2747 - view.lat) * 110980
  camera.position.set(x, view.elevation || city.ground(x, z) + 1.7, z)
  camera.rotation.set(view.pitch * angle, -view.yaw * angle, 0, 'YXZ')
  camera.updateMatrixWorld()
  const a = center(homes),
    b = center(independent)
  const front = new Batch(),
    rear = new Batch()
  seaholm(homes, a.y, front)
  icon(independent, b.x, b.y, b.z, rear, new Batch())
  const near = front.mesh(),
    far = rear.mesh()
  const ray = new Raycaster()
  const hits = (x: number, y: number) => {
    ray.setFromCamera(new Vector2(x / 480 - 1, 1 - y / 270), camera)
    return ray.intersectObjects([near, far])
  }
  // In the 2022 reference the shorter slab hides the lower floors of the
  // Independent. The same sightlines missed the old 61.49 m extrusion.
  for (const px of [110, 125, 140]) {
    const row = hits(px, 218)
    assert.equal(row[0]?.object, near, 'foreground at x=' + px)
    assert.ok(
      row.some((h) => h.object === far),
      'overlap at x=' + px
    )
    assert.ok(city.visible(camera.position, row[0].point, homes.id))
    assert.equal(hits(px, 85)[0]?.object, far, 'upper tower at x=' + px)
  }
  const top = new Vector3(a.x, a.y + homes.h, a.z).project(camera)
  assert.ok(Math.abs((top.x + 1) * 480 - 119) < 8)
  assert.ok(Math.abs((1 - top.y) * 270 - 165) < 8)
  near.geometry.dispose()
  far.geometry.dispose()
})

test('the offline height crosswalk uses unique pairs and the current City footprints', () => {
  const rows = readFileSync('docs/heights.csv', 'utf8').trim().split(/\r?\n/).slice(1)
  const buildings = new Map(world.buildings.map((b) => [b.id, b]))
  const ids = new Set<string>(),
    ways = new Set<string>()
  let matched = false
  for (const row of rows) {
    const [id, way, , , iou, area, osmArea, height, reference, difference, percent, , status] =
      row.split(',')
    const b = buildings.get(id)
    assert.ok(b && /^\d+(-\d+)?$/.test(id), id)
    assert.ok(!ids.has(id) && !ways.has(way), id)
    ids.add(id)
    ways.add(way)
    let twiceArea = 0
    for (let i = 0; i < b.p.length; i++) {
      const [x, z] = b.p[i],
        [X, Z] = b.p[(i + 1) % b.p.length]
      twiceArea += x * Z - z * X
    }
    const footprint = Math.abs(twiceArea) / 2
    assert.ok(Math.abs(footprint - Number(area)) <= 0.005001, id)
    const ratio = Number(iou),
      otherArea = Number(osmArea)
    const shared = (ratio * (footprint + otherArea)) / (1 + ratio)
    assert.ok(ratio >= 0.72 && ratio <= 1 && shared <= Math.min(footprint, otherArea) + 0.01, id)
    assert.equal(Number(height), b.h, id)
    const delta = b.h - Number(reference)
    const pct = (100 * delta) / Number(reference)
    assert.ok(Math.abs(delta - Number(difference)) <= 0.00001, id)
    assert.ok(Math.abs(pct - Number(percent)) <= 0.000051, id)
    assert.equal(status, Math.abs(pct) <= 3 + 1e-10 ? 'within_3pct' : 'review', id)
    if (id === homes.id) {
      assert.equal(way, '516271460')
      assert.ok(ratio > 0.95 && Number(reference) === 104)
      matched = true
    }
  }
  assert.ok(matched)
})
