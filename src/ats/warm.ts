// A browser makes each shader the first time it draws with it. On a device
// drawing on its processor that takes about a second a shader, and the first
// frame of a run needs dozens: the page stops answering long enough for the
// app to take it for frozen. Behind the menu, this draws each material once,
// alone, into one pixel, so the first frame finds them made: its shader is
// ordered, asked after until it is there, and only then drawn with. A graphics
// card makes them side by side instead (src/shaders.ts).
import * as T from 'three'
import { loadGear, pickup } from '../gear'
import type { GameView } from '../render'
import type { Player } from '../sim'
import type { Pending } from './pending'

// A layer nothing else uses: the camera sees only the one object (and the lights).
const layer = 31

type Drawn = T.Mesh | T.Points | T.Line

// The object and any of its parents that are hidden for now (held gear at
// the menu, far blocks): shown only for the one-pixel draw.
function hidden(o: T.Object3D) {
  const list: T.Object3D[] = []
  for (let x: T.Object3D | null = o; x; x = x.parent) if (!x.visible) list.push(x)
  return list
}

// One object for each material in each way of drawing it: the variants three
// keys its programs by (instancing, skinning, morphs, vertex colours).
function representatives(scene: T.Scene) {
  const found = new Map<string, Drawn>()
  scene.traverse((o) => {
    const d = o as Drawn
    if (!(d as T.Mesh).isMesh && !(d as T.Points).isPoints && !(d as T.Line).isLine) return
    const g = d.geometry
    const variant = [
      (d as T.InstancedMesh).isInstancedMesh,
      (d as T.SkinnedMesh).isSkinnedMesh,
      !!g.morphAttributes.position,
      !!g.attributes.color,
      !!g.attributes.uv,
      !!g.attributes.normal,
      (g as T.InstancedBufferGeometry).isInstancedBufferGeometry,
    ].join('')
    for (const m of [d.material].flat()) {
      const key = m.uuid + variant
      if (!found.has(key)) found.set(key, d)
    }
  })
  return [...found.values()]
}

type Program = { isReady(): boolean }

/** `queue`: what the processor has yet to draw. `strip` takes off what plainGear() leaves out. */
export async function warm(view: GameView, player: Player, queue: Pending, strip: () => void) {
  const { renderer, scene, camera } = view
  // The weapon in hand is made as a run starts: make it now. A bottle lying
  // about has the weapons' other two finishes, plain and glass.
  await loadGear()
  const lying = pickup('Molotov')
  scene.add(lying)
  view.hands.update(player, 0, [])
  // Bodies the crowd makes only when one comes near: one of each, for now.
  // The modelled creatures come behind the menu; give them a moment to arrive.
  await Promise.race([view.horde.menagerie.loading, new Promise((resolve) => setTimeout(resolve, 12000))])
  const creatures = view.horde.menagerie.samples()
  for (const c of creatures) view.horde.add(c.object)
  // The vehicles' shaders: every body, pane, kit and driver's view shares
  // these few, so one of each kind is enough.
  const { loadFleet, sampler } = await import('../fleetModel')
  const { roostModel } = await import('../roostModel')
  const { balloonModel } = await import('../balloonModel')
  await loadFleet()
  const vehicles = sampler()
  // The wash of light on the Grackle's roof, and the balloon's cloth and fire.
  vehicles.add(roostModel(), balloonModel())
  scene.add(vehicles)
  scene.updateMatrixWorld(true)
  const lights: T.Light[] = []
  // Not the lamps on no layer: a stand-in shines for each (src/steadyLights.ts).
  scene.traverse((o) => {
    if ((o as T.Light).isLight && o.layers.mask) lights.push(o as T.Light)
  })
  const viewport = renderer.getViewport(new T.Vector4())
  const cameraMask = camera.layers.mask
  const shadows = renderer.shadowMap.autoUpdate
  for (const light of lights) light.layers.enable(layer)
  strip()
  let programs = 0
  for (const o of representatives(scene)) {
    const g = o.geometry
    const was = {
      mask: o.layers.mask,
      culled: o.frustumCulled,
      count: g.drawRange.count,
      instances: (o as T.InstancedMesh).isInstancedMesh ? (o as T.InstancedMesh).count : undefined,
      instanceCount: (g as T.InstancedBufferGeometry).instanceCount,
    }
    const unhidden = hidden(o)
    for (const x of unhidden) x.visible = true
    o.layers.enable(layer)
    o.frustumCulled = false
    // A triangle is enough to make the shader; a whole batch would only cost time.
    g.drawRange.count = Math.min(was.count, 3)
    if (was.instances !== undefined) (o as T.InstancedMesh).count = Math.min(1, was.instances)
    if ((g as T.InstancedBufferGeometry).isInstancedBufferGeometry)
      (g as T.InstancedBufferGeometry).instanceCount = Math.min(1, was.instanceCount)
    camera.layers.set(layer)
    renderer.shadowMap.autoUpdate = false
    renderer.setViewport(0, 0, 1, 1)
    try {
      renderer.compile({ traverse: (visit: (o: T.Object3D) => void) => visit(o), traverseVisible: () => {} } as unknown as T.Object3D, camera, scene)
      const all = (renderer.info.programs ?? []) as unknown as Program[]
      if (all.length > programs) {
        // Asked for a new one: the page goes on until it is there.
        const patience = performance.now() + 60_000
        while (!all.every((p) => p.isReady()) && performance.now() < patience && !renderer.getContext().isContextLost())
          await new Promise((resolve) => setTimeout(resolve, 8))
        programs = all.length
      }
      renderer.render(scene, camera)
    } finally {
      renderer.setViewport(viewport)
      for (const x of unhidden) x.visible = false
      renderer.shadowMap.autoUpdate = shadows
      camera.layers.mask = cameraMask
      o.layers.mask = was.mask
      o.frustumCulled = was.culled
      g.drawRange.count = was.count
      if (was.instances !== undefined) (o as T.InstancedMesh).count = was.instances
      if ((g as T.InstancedBufferGeometry).isInstancedBufferGeometry)
        (g as T.InstancedBufferGeometry).instanceCount = was.instanceCount
    }
    await queue.done()
  }
  // And what the thermal imager and the goggles draw over the screen.
  renderer.setViewport(0, 0, 1, 1)
  for (const _ of view.passes()) await queue.done()
  renderer.setViewport(viewport)
  for (const light of lights) light.layers.disable(layer)
  for (const c of creatures) view.horde.remove(c.object)
  scene.remove(vehicles, lying)
}

/**
 * Held gear and pickups reflect a studio light map. Three turns such a map into
 * a filtered cube map the first time it's drawn: on the processor that takes
 * seconds in one go. Here (only where the processor draws) it's left off,
 * checked before every frame so gear made later goes without it too. Gives
 * what does it now.
 */
export function plainGear(view: GameView) {
  const done = new WeakSet<T.Material>()
  const strip = (o: T.Object3D) => {
    const m = (o as T.Mesh).material
    if (!m) return
    for (const material of [m].flat()) {
      if (done.has(material)) continue
      done.add(material)
      const lit = material as T.MeshStandardMaterial
      if (lit.envMap?.mapping === T.EquirectangularReflectionMapping) {
        lit.envMap = null
        lit.needsUpdate = true
      }
    }
  }
  const all = () => view.scene.traverse(strip)
  const before = view.scene.onBeforeRender
  view.scene.onBeforeRender = function (...args) {
    all()
    before.apply(this, args)
  }
  return all
}
