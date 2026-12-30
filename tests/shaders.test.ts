import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { made, rehearse } from '../src/shaders'
import { sharesProcessor } from '../src/graphics'
import { SteadyLights } from '../src/steadyLights'

test('A rehearsed frame draws nothing and orders each shader once for each target', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    paint = new T.MeshLambertMaterial(),
    depth = new T.MeshDepthMaterial(),
    a = new T.Mesh(new T.BoxGeometry(), paint),
    b = new T.Mesh(new T.BoxGeometry(), paint),
    crowd = new T.InstancedMesh(new T.BoxGeometry(), paint, 4)
  scene.add(new T.DirectionalLight(), a, b, crowd)
  let target: { texture: { uuid: string } } | null = null
  const drawn: unknown[] = [],
    ordered: { target: unknown; material: unknown; side: unknown; scene: boolean; lights: number }[] = []
  const real = (...args: unknown[]) => void drawn.push(args)
  const renderer = {
    renderBufferDirect: real,
    properties: { get: () => ({}) },
    getRenderTarget: () => target,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget: (to: typeof target) => void (target = to),
    compile(only: T.Object3D, _camera: T.Camera, around: T.Scene) {
      let lights = 0
      around.traverseVisible((o) => (lights += +!!(o as T.Light).isLight))
      only.traverse((o) =>
        ordered.push({
          target,
          material: (o as T.Mesh).material,
          side: depth.side,
          scene: !!around.isScene,
          lights,
        })
      )
    },
  }
  const draw = (o: T.Mesh, m: T.Material, s: T.Scene | null = scene) =>
    renderer.renderBufferDirect(camera, s, o.geometry, m, o, null)
  const steps = rehearse(renderer as unknown as T.WebGLRenderer, scene, () => {
    // A shadow pass comes first: no scene, and a material the object doesn't wear.
    draw(a, depth, null)
    for (const o of [a, b, crowd]) draw(o, paint)
    target = { texture: { uuid: 'street' } }
    // Passes share a depth material and change it from draw to draw.
    depth.side = T.BackSide
    draw(a, paint)
  })
  assert.equal(ordered.length, 0)
  steps.next()
  // The listing takes one turn and every shader its own.
  assert.equal(renderer.renderBufferDirect, real)
  assert.equal([...steps].length, 3)
  assert.equal(drawn.length, 0)
  assert.deepEqual(
    ordered.map((o) => [o.target === null, o.material === depth, o.scene, o.lights]),
    [
      [true, true, false, 1],
      [true, false, true, 1],
      [true, false, true, 1],
      [false, false, true, 1],
    ]
  )
  assert.equal(ordered[0].side, T.FrontSide)
  assert.equal(depth.side, T.BackSide)
  assert.equal(a.material, paint)
  assert.ok(!Object.hasOwn(scene, 'traverseVisible'))
  assert.equal(renderer.renderBufferDirect, real)
  // And a frame that fails leaves the renderer drawing.
  assert.throws(() =>
    rehearse(renderer as unknown as T.WebGLRenderer, scene, () => {
      throw Error('lost')
    }).next()
  )
  assert.equal(renderer.renderBufferDirect, real)
})

test('Waiting for shaders lets the page go on, with or without word from the driver', async () => {
  for (const says of [true, false]) {
    let asked = 0,
      forced = 0
    const shares: number[] = []
    const program = (after: number) => ({ isReady: () => ++asked > after, getUniforms: () => forced++ })
    await made(
      {
        info: { programs: [program(0), program(5)] },
        extensions: { has: () => says },
        getContext: () => ({ isContextLost: () => false }),
      } as unknown as T.WebGLRenderer,
      (share) => shares.push(share)
    )
    assert.equal(forced, says ? 0 : 2)
    assert.ok(shares.length && shares.every((s) => s >= 0 && s <= 1), String(shares))
  }
})

test('Graphics built into a processor are told from a card', () => {
  for (const name of [
    'ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001636) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (Intel, Intel(R) UHD Graphics 630 (0x00003E9B) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (AMD, AMD Radeon(TM) Vega 8 Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)',
  ])
    assert.ok(sharesProcessor(name), name)
  for (const name of [
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 2060 (0x00001F15) Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (AMD, AMD Radeon RX 6800 XT Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)',
    'Apple GPU',
    '',
  ])
    assert.ok(!sharesProcessor(name), name)
})

test('Hiding a lamp dims it without changing how many lights there are', () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(),
    city = new T.Group(),
    hands = new T.Group(),
    dome = new T.PointLight(0xffc589, 100, 155, 1.7),
    muzzle = new T.PointLight(0xffbd73, 0.68, 1.1)
  city.position.set(5, 0, 0)
  city.add(dome.translateY(68))
  hands.add(muzzle)
  camera.add(hands)
  const lights = new SteadyLights(dome, muzzle)
  scene.add(city, camera, lights)
  const seen = () => {
    const list: T.PointLight[] = []
    lights.update()
    scene.traverseVisible((o) => {
      if (o instanceof T.PointLight && o.layers.test(camera.layers)) list.push(o)
    })
    return list
  }
  let [a, b, ...rest] = seen()
  assert.deepEqual(rest, [])
  assert.deepEqual(
    [a.intensity, a.distance, a.decay, a.color.getHex(), ...a.position],
    [100, 155, 1.7, 0xffc589, 5, 68, 0]
  )
  assert.equal(b.intensity, 0.68)
  city.visible = hands.visible = false
  ;[a, b, ...rest] = seen()
  assert.deepEqual([a?.intensity, b?.intensity, rest.length], [0, 0, 0])
  city.visible = hands.visible = true
  ;[a, b] = seen()
  lights.only(dome)
  assert.deepEqual([a.intensity, b.intensity], [100, 0])
  // A fire goes on lighting a kept picture, though what burns is hidden for it.
  hands.visible = false
  seen()
  lights.only(dome)
  lights.steady(muzzle, { at: new T.Vector3(3, 1, 2), hue: 0xff8030, power: 37 })
  assert.deepEqual([b.intensity, b.color.getHex(), ...b.position], [37, 0xff8030, 3, 1, 2])
})
