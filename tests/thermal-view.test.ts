import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { heatDot, heatUniforms, patchHeat } from '../src/heatShade'
import { Horde } from '../src/horde'
import type { Player, Simulation } from '../src/sim'
import { heats, surroundings, warmth } from '../src/thermal'
import { rate, sensors, setHeat, ThermalView } from '../src/thermalView'

test('every built-in material gets a temperature, once, behind one switch that all of them share', () => {
  patchHeat()
  const { dithering_pars_fragment: before, dithering_fragment: after } = T.ShaderChunk
  patchHeat()
  assert.equal(T.ShaderChunk.dithering_pars_fragment, before)
  assert.equal(T.ShaderChunk.dithering_fragment, after)
  // three.js copies a material's numbers, but for arrays of this sort.
  for (const lib of [T.ShaderLib.basic, T.ShaderLib.lambert, T.ShaderLib.standard, T.ShaderLib.physical]) {
    assert.ok(/<dithering_pars_fragment>/.test(lib.fragmentShader) && /<dithering_fragment>\s*}\s*$/.test(lib.fragmentShader))
    const own = T.UniformsUtils.clone(lib.uniforms)
    for (const name of ['heatOn', 'heatSun', 'heatAir'] as const) assert.equal(own[name].value, heatUniforms[name].value, name)
  }
})

test('every shader of our own says how warm it is, or is not drawn for a thermal camera', () => {
  // The first three are out of its picture (`sense` in src/render.ts), no eyes
  // shine without a lamp, and the last two only put a picture on the screen.
  const without = new Set(['rain.ts', 'friendLamps.ts', 'contact.ts', 'eyeshine.ts', 'background.ts', 'nightView.ts'])
  for (const name of readdirSync('src').filter((f) => f.endsWith('.ts'))) {
    const code = readFileSync('src/' + name, 'utf8')
    if (/new T\.ShaderMaterial\(/.test(code) && !without.has(name) && name !== 'thermalView.ts')
      assert.ok(code.includes('heatOn.x>0.') && code.includes('heatUniforms'), name)
  }
})

test('back from another picture, the shadows are asked for before the street is culled for them', () => {
  // Afterwards, a phone's kept shadows had only what stood in view, until one had walked eight metres.
  const code = readFileSync('src/render.ts', 'utf8'),
    prepare = code.slice(code.indexOf('private prepareScene()'), code.indexOf('  render() {')),
    present = code.slice(code.indexOf('private present('), code.indexOf('private seeing('))
  assert.ok(prepare.indexOf('this.sun.shadow.needsUpdate = true') > 0 && prepare.indexOf('this.sun.shadow.needsUpdate = true') < prepare.indexOf('this.streetShadow.prepare('))
  assert.ok(present.includes('this.night.release()') && !present.includes('shadow.needsUpdate'))
})

test('the city holds the heat of the day in the evening and none of it before dawn', () => {
  const { heatOn, heatSun, heatAir } = heatUniforms
  const at = (hour: number, wet = 0) => {
    setHeat(true, hour, wet, false, 12)
    return { on: heatOn.value[0], street: heatOn.value[1], roof: heatOn.value[3], sun: heatSun.value[3], contrast: heatAir.value[1], level: heatAir.value[3] }
  }
  const evening = at(20), late = at(29)
  assert.equal(evening.on, 1)
  assert.equal(evening.level, 12)
  assert.ok(evening.street > late.street && evening.sun > 4 * late.sun)
  assert.ok(late.roof < late.street)
  assert.ok(at(20, 1).sun < evening.sun)
  assert.ok(Math.abs(late.contrast - surroundings(29, 0).contrast) < 1e-6)
  setHeat(false)
  assert.equal(heatOn.value[0], 0)
})

// As much of a renderer as the camera asks for, and what was asked of it.
function stand(width: number, height: number) {
  const drawn: { target: T.WebGLRenderTarget | null; scene: T.Object3D; shadows: boolean; clear: boolean }[] = []
  let target: T.WebGLRenderTarget | null = null
  const color = new T.Color(0x123456)
  let alpha = 0.25
  const r = {
    autoClear: true,
    shadowMap: { autoUpdate: true },
    getDrawingBufferSize: (v: T.Vector2) => v.set(width, height),
    getClearColor: (c: T.Color) => c.copy(color),
    getClearAlpha: () => alpha,
    setClearColor: (c: T.ColorRepresentation, a: number) => {
      color.set(c)
      alpha = a
    },
    setRenderTarget: (t: T.WebGLRenderTarget | null) => (target = t),
    clear() {},
    render(scene: T.Object3D) {
      drawn.push({ target, scene, shadows: r.shadowMap.autoUpdate, clear: r.autoClear })
    },
  }
  return { r: r as unknown as T.WebGLRenderer, drawn, turn: (w: number, h: number) => ([width, height] = [w, h]), left: () => [color.getHex(), alpha, r.autoClear, r.shadowMap.autoUpdate] }
}

test('a thermal picture is the city drawn once, small, without shadows, and leaves everything as it was', () => {
  const view = new ThermalView(),
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(70, 16 / 9),
    { r, drawn, turn, left } = stand(1920, 1080),
    was = left()
  scene.background = new T.Color(1, 0, 0)
  const { background } = scene
  assert.ok(view.render(r, scene, camera, { kind: 'aircraft', black: false }, 10, true))
  assert.deepEqual(drawn.map((d) => d.scene === scene), [true, false])
  const { target, shadows, clear } = drawn[0]
  assert.deepEqual([target!.height, target!.width], [sensors.aircraft.rows, Math.round((sensors.aircraft.rows * 16) / 9)])
  assert.equal(drawn[1].target, null)
  assert.ok(!shadows && !clear)
  assert.deepEqual(left(), was)
  assert.equal(scene.background, background)
  // A square of the sensor, a metre off.
  assert.ok(Math.abs(heatDot.value * sensors.aircraft.rows - 2 * Math.tan((35 * Math.PI) / 180)) < 1e-9)
  // Straight to the screen a material has the programs of a target marked like this one.
  assert.ok((target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget && target!.texture.colorSpace === T.SRGBColorSpace)
  // Between two of its pictures the screen keeps the last, but not one of another size or way round.
  assert.ok(!view.render(r, scene, camera, { kind: 'aircraft', black: false }, 10 + 0.4 / rate, true))
  assert.ok(view.render(r, scene, camera, { kind: 'aircraft', black: true }, 10 + 0.4 / rate, true))
  turn(1080, 1920)
  assert.ok(view.render(r, scene, camera, { kind: 'aircraft', black: true }, 10 + 0.5 / rate, true))
  assert.equal(drawn.at(-2)!.target!.width, Math.round((sensors.aircraft.rows * 9) / 16))
  assert.ok(view.render(r, scene, camera, { kind: 'imager', black: false }, 11, true))
  // An upright phone has the imager's screen across it, so it is the width that counts.
  assert.equal(drawn.at(-2)!.target!.width, sensors.imager.across)
  turn(1920, 1080)
  assert.ok(view.render(r, scene, camera, { kind: 'imager', black: false }, 11.5, true))
  assert.equal(drawn.at(-2)!.target!.height, sensors.imager.rows)
  // The composer's materials put out light, not colours: another target.
  assert.ok(view.render(r, scene, camera, { kind: 'imager', black: false }, 12, false))
  const other = drawn.at(-2)!.target!
  assert.ok(other !== target && !(other as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget && other.texture.colorSpace === T.NoColorSpace)
  let freed = 0
  other.addEventListener('dispose', () => freed++)
  assert.ok(view.on)
  view.release()
  assert.ok(!view.on && freed === 1)
})

test('from the aircraft bodies are drawn out to three hundred metres on Low, each with its own warmth', () => {
  const p = { id: 'viewer', x: 0, y: 0, z: 0, inside: '', roof: '', hp: 100 } as unknown as Player,
    zombies = [60, 170, 240, 290, 340].map((z, i) => ({ id: 'z' + i, x: 0, y: 0, z, yaw: 0, phase: 0.3, speed: 1, hp: 60, kind: 'shambler', inside: '' })),
    sim = { state: { players: { viewer: p }, zombies }, ground: () => 0 } as unknown as Simulation,
    company = { events: [], model: () => undefined, seat: () => undefined },
    horde = new Horde(),
    far = horde.children.find((o): o is T.InstancedMesh => o instanceof T.InstancedMesh)!
  horde.update(sim, p, 0, 0.05, undefined, 1, undefined, company)
  assert.equal(far.count, 2)
  horde.update(sim, p, 0, 0.05, undefined, 1, undefined, { ...company, reach: 300 })
  assert.equal(far.count, 4)
  const { palette } = far.geometry.attributes
  for (let i = 0; i < 4; i++) {
    const packed = palette.getW(i) % 1,
      own = zombies.map((z) => warmth(z as never))
    assert.ok(own.some((w) => Math.abs(packed - 0.999 * w) < 1e-3))
  }
  assert.ok(heats.survivor < 1)
})
