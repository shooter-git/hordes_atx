import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { lampAtlas, poolGlsl, poolVertex, shopLow, solarHour, streetLit } from '../src/poolLight'
import { riverPlans } from '../src/riverPlan'
import { riverSurface } from '../src/riverSurface'
import { shopPaint } from '../src/shopGlass'
import { layPaint } from '../src/streetPaint'
import { windowPaint } from '../src/windowGrid'

type Shader = Parameters<T.Material['onBeforeCompile']>[0]
const made = (m: T.Material) => {
  const s = { uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader } as Shader
  m.onBeforeCompile(s, undefined as never)
  return s
}

test('what is painted on a street takes the light of its lamps as the asphalt does', () => {
  const road = readFileSync('src/lighting.ts', 'utf8')
  // The same colour, hours and strength, or a white line would be darker than the road it is on.
  for (const s of ['vec3(1.2,.7,.28)*gridPower*', 'smoothstep(6.35,7.9,', 'smoothstep(16.7,18.1,']) {
    assert.ok(poolGlsl.includes(s), s)
    assert.ok(road.includes(s), 'asphalt ' + s)
  }
  for (const m of [windowPaint({ value: 0 }, { value: null }), shopPaint({ value: 0 })]) {
    const s = made(m)
    assert.equal(s.uniforms.streetLamps, lampAtlas)
    assert.equal(s.uniforms.lampHour, solarHour)
    assert.ok(s.vertexShader.includes('vPooled=vec3(') && s.vertexShader.includes('varying vec3 vPooled'))
    assert.ok(s.fragmentShader.includes('streetLamps,vPooled.xy') && s.fragmentShader.includes('uniform sampler2D streetLamps'))
  }
})

test('lines and crossings are marked for it, and windows and walls are not', () => {
  const g = new Batch()
  // A window, a shop's display and a wall of a kind, told by U alone.
  const codes = [-9000, -712, 1000]
  codes.forEach(() => g.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], 0xffffff))
  for (let i = 0; i < g.uv.length; i += 2) g.uv[i] = codes[i >> 3]
  const before = g.uv.slice(),
    start = g.pos.length / 3
  layPaint(g, [[-600, 0.02, 1200], [-590, 0.02, 1200], [-590, 0.02, 1201], [-600, 0.02, 1201]], 0xffffff)
  const [low, high] = poolVertex()
    .match(/step\((\d+)\.,uv\.y\)\*step\(uv\.y,(\d+)\.\)/)!
    .slice(1)
    .map(Number)
  const lit = (from: number) => Array.from({ length: g.uv.length / 2 - from }, (_, i) => g.uv[2 * (from + i) + 1] > low && g.uv[2 * (from + i) + 1] < high)
  streetLit(g, start)
  assert.deepEqual(g.uv.slice(0, 2 * start), before)
  assert.ok(lit(start).every(Boolean) && !lit(0).slice(0, start).some(Boolean))
  // Twice is once.
  const once = g.uv.slice()
  streetLit(g)
  assert.deepEqual(g.uv.slice(2 * start), once.slice(2 * start))
  // Among shop windows, whose own code is -512, only what is laid flat.
  const shop = new Batch()
  shop.vertex(0, 0, 0, 0, -512 + 3, 2)
  shop.vertex(0, 0, 0, 0, -90, 200)
  streetLit(shop, 0, shopLow)
  assert.deepEqual([...shop.uv], [-509, 2, -90, 200 + 4096])
})

test('all the paint of a river bridge is marked, wherever in the city it lies', () => {
  for (const p of riverPlans) {
    const paving = new Batch(),
      lines = new Batch()
    riverSurface(paving, lines, p, () => 0)
    assert.ok(lines.pos.length > 300)
    streetLit(lines)
    for (let i = 0; i < lines.uv.length; i += 2) assert.ok(lines.uv[i + 1] > 3096 && Math.abs(lines.uv[i]) < 700, p.id)
  }
})
