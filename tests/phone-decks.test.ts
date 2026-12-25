// A phone drops its copies of the vertices it has sent to the graphics card
// (src/memory.ts). What cars and dropped items rest on has to stay.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import type { GameView } from '../src/render'

const slab = (y: number, material: T.Material) => new T.Mesh(new T.BoxGeometry(20, 1, 20).translate(0, y - 0.5, 0), material)

test('a car left on a freeway deck still finds it after a phone has dropped its copies', async () => {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync('.cache/phone-decks-')
  const load = T.TextureLoader.prototype.load
  const before = { document: globalThis.document, fetch: globalThis.fetch }
  try {
    await build({
      stdin: { contents: "export { lighten } from './src/memory'; export { settle } from './src/settle'", resolveDir: process.cwd() },
      bundle: true,
      format: 'esm',
      platform: 'node',
      packages: 'external',
      define: { 'import.meta.env.BASE_URL': "'/'" },
      outfile: folder + '/decks.mjs',
    })
    T.TextureLoader.prototype.load = () => new T.Texture()
    const context = new Proxy({}, { get: () => () => ({}) })
    Object.assign(globalThis, {
      document: { baseURI: 'file:///', fonts: { load: () => new Promise(() => {}) }, createElement: () => ({ getContext: () => context }) },
      fetch: () => new Promise(() => {}),
    })
    const { lighten, settle } = (await import(pathToFileURL(folder + '/decks.mjs').href)) as typeof import('../src/memory') & typeof import('../src/settle')
    // A deck shares its material with the walls and columns under it.
    const stone = new T.MeshLambertMaterial(),
      deck = slab(6, stone),
      wall = slab(3, stone),
      group = new T.Group().add(deck, wall)
    deck.userData.deck = true
    const city = {
      cells: new Map(),
      children: [],
      stream() {},
      settled: undefined as unknown as (g: T.Group) => T.Group,
      gardens: { children: [] },
      land: { children: [] },
      bands: Object.assign(new T.Group(), { update() {} }),
    }
    // Being sent to the graphics card is what lets a copy go.
    const renderer = {
      getContext: () => ({ getParameter: () => ({}) }),
      getRenderTarget: () => null,
      setRenderTarget() {},
      render: (scene: T.Object3D) =>
        scene.traverse((o) => {
          if (o instanceof T.Mesh) for (const a of Object.values(o.geometry.attributes) as T.BufferAttribute[]) a.onUploadCallback()
        }),
    }
    lighten({ city, renderer, camera: new T.Camera() } as unknown as GameView)
    city.settled(group)
    assert.ok(deck.geometry.attributes.position.array, 'the deck keeps its positions')
    assert.equal(deck.geometry.attributes.normal.array, null, 'and nothing else')
    assert.equal(wall.geometry.attributes.position.array, null, 'a wall keeps none')
    const rest = (meshes: T.Mesh[], y: number) => {
      const o = new T.Group()
      settle(o, { x: 1, y, z: 2 }, 0, meshes)
      return o.position.y
    }
    assert.ok(Math.abs(rest([deck, wall], 6.1) - 6) < 0.01, 'a dropped item lies on the deck')
    // Should a dropped one be offered all the same, the picture goes on.
    assert.equal(rest([wall], 3.1), 3.102)
  } finally {
    Object.assign(globalThis, before)
    T.TextureLoader.prototype.load = load
    rmSync(folder, { recursive: true, force: true })
  }
})
