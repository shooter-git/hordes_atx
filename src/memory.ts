// The city's batches keep their vertex arrays after the graphics card has a
// copy. On a desktop that costs nothing visible. A phone's browser closes a
// page that holds too much, and inside All the Spaces the app measures a
// creation's script memory: there those copies are most of it. This drops the copies the game never reads again, as soon as each batch is built:
// - road and walk batches keep only their positions and indices, which
//   vehicles settling on them and curb heights read (their rays go through a
//   stand-in that has nothing else); facades stay whole, for the effects' rays;
// - terrain tiles go the other way: only those near enough to be drawn are on
//   the graphics card, and leave it again when the player has moved on;
// - big decoration batches are split for street culling first, which reads the
//   vertices once; one index per batch stays, and the part in view is written
//   out only while it's sent (src/lent.ts);
// - the terrain's far bands and what stands in the city from the start keep
//   none of their vertices;
// - a broken street fixture is folded away on the graphics card instead, from
//   the first vertex of each fixture, kept aside;
// - the modelled vehicles give up their vertices as they are drawn.
import * as T from 'three'
import { asphalt, concrete, Downtown, earth, facade, fixtureHooks } from './downtown'
import { fleetArrays } from './fleetModel'
import { countyGarage } from './garagePlan'
import { lend } from './lent'
import type { GameView } from './render'
import type { Simulation } from './sim'
import { slices } from './slices'
import { completeIndices, cullDecor, lendIndex, type StreetVisibility } from './streetVisibility'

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

// The ground's pattern repeats every 8 m, laid by position.
function lay(position: T.BufferAttribute, uv: T.TypedArray) {
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.array[i * 3] / 8
    uv[i * 2 + 1] = position.array[i * 3 + 2] / 8
  }
}
function laid(uv: T.BufferAttribute, position: T.BufferAttribute) {
  const expected = new Float32Array(uv.count * 2)
  lay(position, expected)
  return uv.array.every((v, i) => v === expected[i])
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
      lendIndex(g, true)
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

  // Ground: rays see only positions and indices, so the rest can go.
  function groundOnly(o: T.Mesh) {
    const g = o.geometry
    if (kept.has(g) || !(o.material instanceof T.Material) || !ground.has(o.material)) return
    if (Object.values(g.attributes).some((a) => !(a instanceof T.BufferAttribute) || a.usage !== T.StaticDrawUsage)) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    if (!g.boundingBox) g.computeBoundingBox()
    kept.set(g, { firsts: new Map() })
    const bare = new T.BufferGeometry()
    bare.setAttribute('position', g.attributes.position)
    // The whole batch, in view or not.
    cullDecor(o, everything)
    const whole = completeIndices(g)
    bare.index = whole && g.index && whole !== g.index.array ? new T.BufferAttribute(whole, 1) : g.index
    lendIndex(g, false)
    bare.boundingSphere = g.boundingSphere
    bare.boundingBox = g.boundingBox
    const proxy = new T.Mesh(bare, o.material)
    o.raycast = (raycaster, hits) => {
      proxy.matrixWorld.copy(o.matrixWorld)
      const from = hits.length
      T.Mesh.prototype.raycast.call(proxy, raycaster, hits)
      for (let i = from; i < hits.length; i++) hits[i].object = o
    }
    for (const [name, attribute] of Object.entries(g.attributes) as [string, T.BufferAttribute][])
      if (name !== 'position') attribute.onUpload(release)
  }
  // Terrain keeps its arrays, less what can be told from the rest: many tiles
  // are the same grid, and their pattern is laid by position.
  const grids = new Map<number, T.TypedArray[]>()
  function tileOnly(o: T.Mesh) {
    const { index, attributes } = o.geometry
    if (index) {
      const known = grids.get(index.count) ?? []
      const same = known.find((k) => k.constructor === index.array.constructor && k.every((v, i) => v === index.array[i]))
      if (same) index.array = same
      else grids.set(index.count, [...known, index.array])
    }
    const { position, uv } = attributes as Record<string, T.BufferAttribute>
    if (laid(uv, position)) lend(uv, (into) => lay(position, into))
    // Only the far bands' making needed it.
    delete o.userData.coarse
  }
  // Nothing reads these vertices again: the far bands, creeks and crossings.
  function drawnOnly(o: T.Mesh) {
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
  // The terrain, its far bands and the creeks were made with the city.
  const tiles = city.land.children.filter((o): o is T.Mesh => o instanceof T.Mesh)
  tiles.forEach(tileOnly)
  for (const o of [...city.children, ...city.bands.children])
    if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh) && o.geometry.attributes.position?.count > 900) drawnOnly(o)
  upload([city.bands])
  const sent = new Set<T.Mesh>()
  const update = city.bands.update.bind(city.bands)
  city.bands.update = (x, z, near, far, cover) => {
    update(x, z, near, far, cover)
    for (const tile of tiles) {
      if (tile.visible) sent.add(tile)
      else if (sent.has(tile)) {
        const { center } = tile.geometry.boundingSphere!
        if (Math.hypot(center.x - x, center.z - z) < near + 120) continue
        tile.geometry.dispose()
        sent.delete(tile)
      }
    }
  }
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
