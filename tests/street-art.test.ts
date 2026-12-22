import * as T from 'three'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { shopPaint, shops } from '../src/storefront'
import { streetSheet } from '../src/streetSheets'
import { shopAtlas } from '../src/shopAtlas'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const street = profileStreets(clearRoads(w), w)

test('street interiors share a two-layer atlas and use the existing day/night clock', () => {
  const night = { value: 0 },
    m = shopPaint(night)
  const shader = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof m.onBeforeCompile>[0]
  m.onBeforeCompile(shader, {} as T.WebGLRenderer)
  assert.equal(shader.uniforms.shopNight, night)
  assert.match(shader.fragmentShader, /texture2D\(shopAtlas/)
  assert.match(shader.vertexShader, /vShop=uv/)
  const atlas = shopAtlas()
  assert.equal(shader.uniforms.shopAtlas.value, atlas)
  const { width, height, data } = atlas.image
  assert.equal(width, 1024)
  assert.equal(height, 576)
  const pixels = data as Uint8Array
  for (let scene = 0; scene < 8; scene++) {
    const offset: number = (scene % 4) * 256 + Math.floor(scene / 4) * 96 * width
    let solid = 0,
      lights = 0
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 256; x++) {
        const k: number = 4 * (offset + y * width + x)
        assert.equal(pixels[k + 3], 255)
        if (pixels[k] > 220) lights++
        if (pixels[k + 3 + 192 * width * 4]) solid++
      }
    assert.ok(lights > 40 && solid > 200 && solid < 19000)
  }
  m.dispose()
})

test('district glazing covers dark frontage, keeps custom rows and stays in the decor batch', () => {
  let triangles = 0,
    entrances = 0
  const seen = new Map<string, number[]>()
  for (const b of w.buildings) {
    const g = new Batch()
    shops([b], city.ground, g, street)
    triangles += g.idx.length / 3
    if (['641304', '734425'].includes(b.id)) assert.equal(g.pos.length, 0)
    const kinds: number[] = []
    for (let j = 0; j < g.uv.length; j += 2) {
      if (g.uv[j] >= -100) continue
      const kind = Math.floor((g.uv[j] + 512) / 4)
      // 13 is plain glazing over the shops (glassPane).
      assert.ok(kind >= 0 && kind <= 13)
      if (kind === 9) {
        const [x, y, z] = g.pos.slice(1.5 * j, 1.5 * j + 3)
        assert.ok(!inLane(street, x, z))
        assert.ok(Math.abs(y - city.ground(x, z) - 0.027) < 0.00001)
        entrances++
      }
      kinds.push(kind)
    }
    if (kinds.length) seen.set(b.id, kinds)
  }
  // Uptown walls carry their own windows and decks, so the shared overlay leaves them alone.
  for (const id of ['592649', '625411', '573761']) {
    assert.equal(streetSheet(id), 'uptown')
    assert.ok(!seen.has(id), id)
  }
  for (const id of ['528308', '588021', '527469', '463431', '588686']) {
    assert.ok(
      seen.get(id)?.some((k) => k < 6),
      id
    )
  }
  assert.equal(seen.get('677681')?.filter((k) => k === 8).length, 8 * 4)
  for (const [id, kind, n] of [
    ['484073', 10, 7],
    ['507047', 11, 6],
    ['507047', 12, 9],
  ] as const)
    assert.equal(seen.get(id)?.filter((k) => k === kind).length, n * 4)
  // Every area that gets its own fronts leaves this shared set.
  assert.ok(entrances > 2500)
  assert.ok(triangles < 750000)
})

test('the six Congress bays nearest the start vary independently and keep matching door glass', () => {
  const front = w.buildings.find((b) => b.id === '655370')
  assert.ok(front)
  const g = new Batch()
  shops([front], city.ground, g, street)
  const windows: number[][] = [],
    doors: number[][] = []
  for (let i = 0; i < g.uv.length; i += 8) {
    const kind = Math.floor((g.uv[i] + 512) / 4)
    if (kind >= 6) continue
    const j = 1.5 * i
    const x = (g.pos[j] + g.pos[j + 3]) * 0.5,
      z = (g.pos[j + 2] + g.pos[j + 5]) * 0.5
    if (x > -155 || z < 443 || z > 482) continue
    const width = (Math.floor(g.uv[i + 1] / 2) % 100) * 0.5
    const row = [kind, Math.floor(g.uv[i + 1] / 200), Math.floor((g.uv[i] + 512) / 2) % 2]
    if (width === 1) doors.push(row)
    else windows.push(row)
  }
  assert.equal(windows.length, 6)
  assert.deepEqual(doors, windows)
  assert.equal(new Set(windows.map(([kind]) => kind)).size, 6)
  const levels = windows.map(([, light]) => light)
  assert.ok(Math.max(...levels) - Math.min(...levels) >= 14)
})
