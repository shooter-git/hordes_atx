// The city's batches keep their vertex arrays after the graphics card has a
// copy. On a desktop that costs nothing visible. A phone's browser closes a
// page that holds too much, and inside All the Spaces the app measures a
// creation's script memory: there those copies are most of it. This drops the copies the game never reads again, as soon as each batch is built:
// - ground, road and walk batches keep only their positions and indices,
//   which vehicles settling on them and curb heights read (their rays go
//   through a stand-in that has nothing else); facades stay whole, for the
//   effects' rays; the terrain's far bands keep only their index;
// - big decoration batches are split for street culling first (that reads the
//   vertices once and keeps rewriting only the index, which stays);
// - a broken street fixture is folded away on the graphics card instead, from
//   the first vertex of each fixture, kept aside;
// - the modelled vehicles give up their vertices as they are drawn.
import * as T from 'three'
import { asphalt, concrete, Downtown, earth, facade, fixtureHooks } from './downtown'
import { fleetArrays } from './fleetModel'
import { countyGarage } from './garagePlan'
import type { GameView } from './render'
import type { Simulation } from './sim'
import { slices } from './slices'
import { cullDecor, type StreetVisibility } from './streetVisibility'

type Piece = [id: string, paint0: number, paint1: number, lamp0: number, lamp1: number]
type Kept = { buffer?: WebGLBuffer; firsts: Map<number, Float32Array> }

const read = new Set<T.Material>([asphalt, concrete, earth, facade])
const ground = new Set<T.Material>([asphalt, concrete, earth])
const everything = { visible: () => true } as unknown as StreetVisibility

function droppable(o: T.Object3D): o is T.Mesh {
  if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return false
  if ([o.material].flat().some((m) => read.has(m)) || o.name === countyGarage) return false
  const g = o.geometry
  if (g instanceof T.InstancedBufferGeometry || g.userData.fine || o.userData.fine) return false
  if (Object.keys(g.morphAttributes).length) return false
  const plain = (a: unknown) =>
    a instanceof T.BufferAttribute && !(a instanceof T.InstancedBufferAttribute) && a.usage === T.StaticDrawUsage
  return Object.values(g.attributes).every(plain) && (!g.index || g.index.usage === T.StaticDrawUsage)
}

export function lighten(view: GameView) {
  const city = view.city
  // The vehicles' vertices are never read again either.
  fleetArrays.keep = false
  const gl = view.renderer.getContext() as WebGL2RenderingContext
  const kept = new WeakMap<T.BufferGeometry, Kept>()
  const prepared = new WeakSet<T.Group>()
  const holder = new T.Scene()
  holder.overrideMaterial = new T.MeshBasicMaterial()
  const target = new T.WebGLRenderTarget(1, 1)

  function prepare(group: T.Group) {
    const pieces = (group.userData.fixtures as Piece[] | undefined) ?? []
    for (const o of group.children) {
      if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh)) groundOnly(o)
      if (!droppable(o) || kept.has(o.geometry)) continue
      const g = o.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      if (!g.boundingBox) g.computeBoundingBox()
      cullDecor(o, everything)
      const position = g.attributes.position as T.BufferAttribute
      const record: Kept = { firsts: new Map() }
      const at = o === group.userData.paint ? 1 : o === group.userData.lamps ? 3 : 0
      if (at)
        for (const piece of pieces) {
          const from = piece[at] as number
          if ((piece[at + 1] as number) > from) record.firsts.set(from, position.array.slice(from * 3, from * 3 + 3) as Float32Array)
        }
      kept.set(g, record)
      for (const attribute of Object.values(g.attributes) as T.BufferAttribute[])
        attribute.onUpload(function (this: T.BufferAttribute) {
          if (this === position) record.buffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING)
          this.array = null as unknown as T.TypedArray
        })
    }
  }

  // Upload a batch at once, drawing nothing, so its copy goes now rather
  // than when it first comes into view.
  function upload(groups: T.Group[]) {
    const meshes = groups.flatMap((group) => group.children.filter((o): o is T.Mesh => o instanceof T.Mesh))
    const saved = meshes.map((m) => [m.frustumCulled, m.visible, m.geometry.drawRange.count] as const)
    const shown = groups.map((group) => group.visible)
    for (const m of meshes) {
      m.frustumCulled = false
      m.visible = true
      m.geometry.drawRange.count = 0
    }
    for (const group of groups) group.visible = true
    holder.children = groups
    const previous = view.renderer.getRenderTarget()
    view.renderer.setRenderTarget(target)
    view.renderer.render(holder, view.camera)
    view.renderer.setRenderTarget(previous)
    holder.children = []
    meshes.forEach((m, i) => {
      ;[m.frustumCulled, m.visible, m.geometry.drawRange.count] = saved[i]
    })
    groups.forEach((group, i) => (group.visible = shown[i]))
  }

  // Ground: rays see only positions and the index in use (the terrain swaps
  // its index between near and far detail), so the rest can go.
  function groundOnly(o: T.Mesh) {
    const g = o.geometry
    if (kept.has(g) || !(o.material instanceof T.Material) || !ground.has(o.material)) return
    if (Object.values(g.attributes).some((a) => !(a instanceof T.BufferAttribute) || a.usage !== T.StaticDrawUsage)) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    if (!g.boundingBox) g.computeBoundingBox()
    kept.set(g, { firsts: new Map() })
    const bare = new T.BufferGeometry()
    bare.setAttribute('position', g.attributes.position)
    bare.boundingSphere = g.boundingSphere
    bare.boundingBox = g.boundingBox
    const proxy = new T.Mesh(bare, o.material)
    o.raycast = (raycaster, hits) => {
      bare.index = g.index
      bare.drawRange = g.drawRange
      proxy.matrixWorld.copy(o.matrixWorld)
      const from = hits.length
      T.Mesh.prototype.raycast.call(proxy, raycaster, hits)
      for (let i = from; i < hits.length; i++) hits[i].object = o
    }
    for (const [name, attribute] of Object.entries(g.attributes) as [string, T.BufferAttribute][])
      if (name !== 'position') attribute.onUpload(release)
  }
  // The far bands of terrain: nothing reads their vertices again.
  function bandsOnly(o: T.Mesh) {
    const g = o.geometry
    if (kept.has(g)) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    kept.set(g, { firsts: new Map() })
    for (const attribute of Object.values(g.attributes) as T.BufferAttribute[])
      if (attribute instanceof T.BufferAttribute && attribute.usage === T.StaticDrawUsage) attribute.onUpload(release)
  }
  function release(this: T.BufferAttribute) {
    this.array = null as unknown as T.TypedArray
  }

  function fresh() {
    const groups: T.Group[] = []
    for (const c of city.cells.values())
      for (const group of [c.group, c.details])
        if (group && !prepared.has(group)) {
          prepared.add(group)
          prepare(group)
          groups.push(group)
        }
    if (groups.length) upload(groups)
  }

  fixtureHooks.collapse = (mesh, from, to) => {
    const record = kept.get(mesh.geometry)
    if (!record || mesh.geometry.attributes.position.array) return false
    const first = record.firsts.get(from)
    if (first && record.buffer) {
      const data = new Float32Array((to - from) * 3)
      for (let i = 0; i < data.length; i += 3) data.set(first, i)
      gl.bindBuffer(gl.ARRAY_BUFFER, record.buffer)
      gl.bufferSubData(gl.ARRAY_BUFFER, from * 12, data)
    }
    return true
  }

  // Settle each block as soon as it's built, not after the step that built
  // several: a dense block's copies and builder arrays are what peak.
  const settle = <T extends T.Group | undefined>(group: T) => {
    if (group && !prepared.has(group)) {
      prepared.add(group)
      prepare(group)
      upload([group])
    }
    return group
  }
  city.settled = settle
  const stream = city.stream.bind(city)
  city.stream = (x, z, quality, immediate) => {
    stream(x, z, quality, immediate)
    fresh()
  }
  // The terrain and its far bands were made with the city.
  for (const tile of city.land.children) if (tile instanceof T.Mesh) groundOnly(tile)
  for (const band of city.bands.children) if (band instanceof T.Mesh) bandsOnly(band)
  upload([city.land, city.bands])
  fresh()
  return { fresh }
}

/** Builds the view with its city a slice at a time, as a host or a phone needs. */
export async function slicedView(sim: Simulation, View: new (sim: Simulation, city?: Downtown) => GameView) {
  let steps: Generator<void, void> | undefined
  const city = new Downtown(sim, (s) => (steps = s))
  if (steps) await slices(steps)
  return new View(sim, city)
}

/**
 * Streams the city in around a point, a slice at a time, dropping each block's
 * copies as it goes, so the page never holds the whole city twice.
 */
export async function slicedCity(view: GameView, x: number, z: number, quality: number, after?: () => void) {
  const memory = lighten(view)
  await slices(view.city.streaming(x, z, quality, true), 30, after)
  memory.fresh()
}
