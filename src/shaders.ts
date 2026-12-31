// A browser makes each shader the first time it's drawn with, and a frame
// waits for it. The first frame of a run needs dozens, and on Windows each
// takes seconds: together they froze the page for minutes. So a frame is
// rehearsed behind the menu. Its draws are listed rather than drawn, and every
// shader they need is ordered at once, for the graphics driver to make side by
// side while the page goes on answering.
import * as T from 'three'

type Program = { isReady(): boolean; getUniforms(): unknown }

// What three keys a program by besides the material: how the object is drawn.
const shape = (o: T.Object3D, g: T.BufferGeometry) =>
  [
    (o as T.InstancedMesh).isInstancedMesh && 'instanced',
    (o as T.InstancedMesh).instanceColor && 'tinted',
    (o as T.SkinnedMesh).isSkinnedMesh && 'skinned',
    (o as T.Points).isPoints && 'points',
    Object.keys(g.attributes).sort(),
    Object.keys(g.morphAttributes),
    o.receiveShadow && 'shaded',
  ].join()

// How a material stands as it's met. Passes share some and change them between
// draws (shadow passes their depth material, a glass pane its side).
function stance(material: T.Material) {
  const { version: _, ...held } = material
  return held
}

/** Stands in, for a rehearsal, for what is out of sight until it is needed. */
export function twin(o: T.Mesh) {
  const many = o as T.InstancedMesh
  if (!many.isInstancedMesh) return new T.Mesh(o.geometry, o.material)
  const one = new T.InstancedMesh(o.geometry, o.material, 1)
  if (many.instanceColor) one.setColorAt(0, new T.Color())
  return one
}

/**
 * Runs `draw`, a frame of `stage` as the game draws it, without drawing. Then,
 * a step each, every material is compiled for the target, lights and way of
 * drawing it was met with, and the pictures it wears are collected.
 */
export function* rehearse(
  renderer: T.WebGLRenderer,
  stage: T.Scene,
  draw: () => void,
  pictures = new Set<T.Texture>()
): Generator<void, void> {
  const orders: (() => void)[] = []
  const met = new Set<string>()
  const lit = new Map<T.Scene, { lights: T.Object3D[]; bare: T.Scene }>()
  const real = renderer.renderBufferDirect
  renderer.renderBufferDirect = (camera, scene, geometry, material, object) => {
    // Shadow passes name no scene; their programs still count its lights.
    const home = (scene as T.Scene | null) ?? stage
    const target = renderer.getRenderTarget()
    const depth = material as T.MeshDepthMaterial
    const key = [
      target?.texture.uuid,
      scene?.uuid,
      material.uuid,
      material.side,
      material.alphaTest,
      !!depth.map,
      !!depth.alphaMap,
      shape(object, geometry),
    ].join()
    if (met.has(key)) return
    met.add(key)
    let around = lit.get(home)
    if (!around) {
      const lights: T.Object3D[] = []
      home.traverseVisible((o) => {
        if ((o as T.Light).isLight) lights.push(o)
      })
      // The same lights without the scene's fog and sky, for shadow passes.
      const bare = {
        isScene: false,
        traverseVisible: (visit: (o: T.Object3D) => void) => lights.forEach(visit),
      }
      lit.set(home, (around = { lights, bare: bare as unknown as T.Scene }))
    }
    const { lights, bare } = around
    const one = object as T.Mesh
    const held = stance(material),
      face = renderer.getActiveCubeFace(),
      level = renderer.getActiveMipmapLevel()
    // Stands in for the scene to walk: this one object, dressed as it's drawn.
    const only = {
      traverse: (visit: (o: T.Object3D) => void) => visit(one),
      traverseVisible: () => {},
    } as unknown as T.Object3D
    orders.push(() => {
      const was = one.material,
        now = stance(material)
      // The scene itself holds the light state its materials read from. Its
      // lights are known: spare a walk over the city for every shader.
      if (scene) home.traverseVisible = (visit) => lights.forEach(visit)
      one.material = material
      Object.assign(material, held)
      renderer.setRenderTarget(target, face, level)
      try {
        renderer.compile(only, camera, scene ? home : bare)
        const { uniforms } = renderer.properties.get(material) as {
          uniforms?: Record<string, T.IUniform>
        }
        for (const worn of [
          ...Object.values(material),
          ...Object.values(uniforms ?? {}).map((u) => u?.value),
        ])
          if (
            worn instanceof T.Texture &&
            !worn.isRenderTargetTexture &&
            !(worn instanceof T.DepthTexture) &&
            worn.version
          )
            pictures.add(worn)
      } finally {
        one.material = was
        Object.assign(material, now)
        renderer.setRenderTarget(null)
        if (scene) delete (home as Partial<T.Scene>).traverseVisible
      }
    })
  }
  try {
    draw()
  } finally {
    renderer.renderBufferDirect = real
  }
  for (const order of orders) {
    yield
    order()
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Sends pictures to the graphics card one by one: together they took the first frame a second. */
export async function sent(renderer: T.WebGLRenderer, pictures: Iterable<T.Texture>) {
  for (const picture of pictures) {
    renderer.initTexture(picture)
    await pause(0)
  }
}

/**
 * Waits for every shader ordered so far. Browsers that can say when one is
 * done are asked now and then; the rest take them one at a time, a task each.
 */
export async function made(renderer: T.WebGLRenderer, report?: (share: number) => void) {
  const programs = [...(renderer.info.programs ?? [])] as unknown as Program[]
  if (!renderer.extensions.has('KHR_parallel_shader_compile')) {
    for (const [i, program] of programs.entries()) {
      program.getUniforms()
      report?.((i + 1) / programs.length)
      await pause(0)
    }
    return
  }
  let waiting = programs.filter((p) => !p.isReady())
  // A lost context never answers, and a run can always make the rest itself.
  const patience = performance.now() + 120_000
  while (waiting.length && performance.now() < patience && !renderer.getContext().isContextLost()) {
    report?.(1 - waiting.length / programs.length)
    await pause(40)
    waiting = waiting.filter((p) => !p.isReady())
  }
}
