import * as T from 'three'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { City } from '../src/city'
import { roomStyle, interior } from '../src/rooms'
import type { World } from '../src/world'

test('nine room finishes share a texture and program in three static draws', () => {
  const map: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(map)
  city.addAccess()
  const seen = new Set<string>()
  const textures = new Set<T.DataTexture>()
  const programs = new Set<string>()
  for (const r of city.access) {
    const style = roomStyle(r)
    if (seen.has(style)) continue
    seen.add(style)
    const shell = interior(r)
    // The letters over the doors stay lit when the lamps go out.
    const [letters, lamps, ...more] = shell.children as T.Mesh[]
    assert.equal(more.length, 0)
    assert.ok(letters.isMesh && lamps.isMesh)
    assert.ok(shell.geometry.index!.count + lamps.geometry.index!.count + letters.geometry.index!.count < 28000 * 3)
    for (const mesh of [shell, lamps, letters]) {
      for (const attr of Object.values(mesh.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite))
    }
    assert.ok(lamps.geometry.getAttribute('color').array.some((c) => c > 1))
    const mat = shell.material as T.Material
    programs.add(mat.customProgramCacheKey())
    // Exercise the current Three shader hooks without a GL context.
    const shader = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof mat.onBeforeCompile>[0]
    mat.onBeforeCompile(shader, {} as T.WebGLRenderer)
    assert.match(shader.vertexShader, /lobbyPoint=position/)
    assert.match(shader.fragmentShader, /lobbyGrain,uv/)
    const size = shader.uniforms.lobbySize.value
    assert.equal(size.x, r.w * 0.5)
    assert.equal(size.y, r.d * 0.5)
    const data = shader.uniforms.lobbyGrain.value as T.DataTexture
    assert.equal(data.image.data!.length, 256 * 256 * 4)
    assert.ok(data.generateMipmaps)
    textures.add(data)
    shell.geometry.dispose()
    lamps.geometry.dispose()
    letters.geometry.dispose()
    mat.dispose()
  }
  assert.equal(seen.size, 9)
  assert.equal(programs.size, 1)
  assert.equal(textures.size, 1)
})
