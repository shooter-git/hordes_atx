// The city's batches keep their vertex arrays after the graphics card has a
// copy. On a desktop that costs nothing visible. A phone's browser closes a
// page that holds too much, and inside All the Spaces the app measures a
// creation's script memory: there those copies are most of it. This drops the copies the game never reads again, as soon as each batch is built:
// - road and walk batches and the freeway's decks keep only their positions and
//   indices, which vehicles settling on them, curb heights and a shot's ray
//   read; facades stay whole, for the windows a shot goes through;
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
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh'
import { ahead } from './ahead'
import { asphalt, concrete, Downtown, earth, facade, fixtureHooks } from './downtown'
import { fleetArrays } from './fleetModel'
import { free } from './free'
import { countyGarage } from './garagePlan'
import { isLent, lend } from './lent'
import { normals } from './meshMath'
import { dropTree } from './paving'
import type { GameView } from './render'
import type { Simulation } from './sim'
import { slices } from './slices'
import { completeIndices, cullDecor, dropIndex, lendIndex, type StreetVisibility } from './streetVisibility'
import { uploader } from './upload'

type Piece = [id: string, paint0: number, paint1: number, lamp0: number, lamp1: number]
type Kept = { buffer?: WebGLBuffer; firsts: Map<number, Float32Array> }

const read = new Set<T.Material>([asphalt, concrete, earth, facade])
const ground = new Set<T.Material>([asphalt, concrete, earth])
// What things rest on. The decks share their material with walls and columns.
const floor = (o: T.Mesh) => !!o.userData.deck || (o.material instanceof T.Material && ground.has(o.material))
const everything = { visible: () => true } as unknown as StreetVisibility

// What a ray meets of a batch that has let go of the rest: its bare shape. Where
// one strikes, three.js goes on to read the pattern and the light there, so a shot
// at the county garage, which is concrete like the walks, cost its whole picture.
// The tree is made when a ray first comes near. Every blast sends 84.
const shapes = new WeakMap<T.BufferGeometry, T.Mesh>()
const reach = new T.Box3()
function castShape(this: T.Mesh, ray: T.Raycaster, hits: T.Intersection[]) {
  const g = this.geometry
  reach.copy(g.boundingBox!).applyMatrix4(this.matrixWorld)
  if (reach.distanceToPoint(ray.ray.origin) > ray.far || !ray.ray.intersectsBox(reach)) return
  let shape = shapes.get(g)
  if (!shape) {
    const bare = new T.BufferGeometry().setAttribute('position', g.attributes.position)
    const indices = completeIndices(g)
    if (indices) bare.setIndex(new T.BufferAttribute(indices, 1))
    // Indirect, as in src/paving.ts: the triangles stay in the order they are drawn in.
    bare.boundsTree = new MeshBVH(bare, { indirect: true, targetLeafSize: 32 })
    shapes.set(g, (shape = new T.Mesh(bare, this.material)))
  }
  shape.matrixWorld = this.matrixWorld
  acceleratedRaycast.call(shape, ray, hits)
}
// And of one that has let go of everything, nothing.
const castNothing = () => {}

function droppable(o: T.Object3D): o is T.Mesh {
  if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh) return false
  if ([o.material].flat().some((m) => read.has(m)) || floor(o) || o.name === countyGarage) return false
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
// And its light follows its shape, but where a garage or a street was cut in.
function shaped(position: T.BufferAttribute, index: T.BufferAttribute, into: T.TypedArray) {
  const found = normals(position.array, index.array)
  into.set(found)
  free(found)
}

export function lighten(view: GameView) {
  const city = view.city
  // The vehicles' vertices are never read again either.
  fleetArrays.keep = false
  const gl = view.renderer.getContext() as WebGL2RenderingContext
  const kept = new WeakMap<T.BufferGeometry, Kept>()
  const prepared = new WeakSet<T.Group>()
  // Each batch goes to the graphics card at once, so its copy can go now
  // rather than when it first comes into view.
  const upload = uploader(view.renderer, view.camera)

  function prepare(group: T.Group) {
    const pieces = (group.userData.fixtures as Piece[] | undefined) ?? []
    for (const o of group.children) {
      const drop = droppable(o)
      if (o instanceof T.Mesh && !(o instanceof T.InstancedMesh)) {
        groundOnly(o)
        // A block left behind is never drawn again.
        if (drop || read.has(o.material) || floor(o)) o.geometry.addEventListener('dispose', gone)
      }
      if (!drop || kept.has(o.geometry)) continue
      const g = o.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      if (!g.boundingBox) g.computeBoundingBox()
      cullDecor(o, everything)
      lendIndex(g, true)
      o.raycast = castNothing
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
          free(this.array)
          this.array = null as unknown as T.TypedArray
        })
    }
  }

  function gone({ target: g }: { target: T.BufferGeometry }) {
    dropIndex(g)
    const shape = shapes.get(g)?.geometry.boundsTree as MeshBVH | undefined
    if (shape) dropTree(shape)
    const { boundsTree } = g as { boundsTree?: MeshBVH }
    if (boundsTree) dropTree(boundsTree)
    else if (g.index && !isLent(g.index)) free(g.index.array)
    for (const attribute of Object.values(g.attributes)) free(attribute.array)
  }
  // Ground: only positions and indices are read again (src/settle.ts, src/paving.ts, castShape).
  function groundOnly(o: T.Mesh) {
    const g = o.geometry
    if (kept.has(g) || !floor(o)) return
    if (Object.values(g.attributes).some((a) => !(a instanceof T.BufferAttribute) || a.usage !== T.StaticDrawUsage)) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    if (!g.boundingBox) g.computeBoundingBox()
    kept.set(g, { firsts: new Map() })
    cullDecor(o, everything)
    lendIndex(g, false)
    o.raycast = castShape
    for (const [name, attribute] of Object.entries(g.attributes) as [string, T.BufferAttribute][])
      if (name !== 'position') attribute.onUpload(release)
  }
  // What `fill` works out needs no keeping, only the vertices that differ from it.
  function give(attribute: T.BufferAttribute, fill: (into: T.TypedArray) => void) {
    const { array, itemSize: n } = attribute,
      found = array.slice(),
      at = new Set<number>()
    fill(found)
    // Not in a function of its own: `at` would live as long as what is lent below.
    for (let i = 0; i < array.length; i++) if (array[i] !== found[i]) at.add((i / n) | 0)
    free(found)
    if (at.size > attribute.count / 2) return
    const places = [...at],
      own = new Float32Array(places.flatMap((i) => [...array.slice(i * n, i * n + n)]))
    lend(attribute, (into) => {
      fill(into)
      places.forEach((i, k) => into.set(own.subarray(k * n, k * n + n), i * n))
    })
    free(array)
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
    const { position, normal, uv } = attributes as Record<string, T.BufferAttribute>
    give(uv, (into) => lay(position, into))
    if (index) give(normal, (into) => shaped(position, index, into))
    // Only the far bands' making needed it.
    free(o.userData.coarse?.array)
    delete o.userData.coarse
  }
  // Nothing reads these vertices again: the far bands, creeks and crossings.
  function drawnOnly(o: T.Mesh) {
    const g = o.geometry
    if (kept.has(g)) return
    if (!g.boundingSphere) g.computeBoundingSphere()
    kept.set(g, { firsts: new Map() })
    o.raycast = castNothing
    for (const attribute of Object.values(g.attributes) as T.BufferAttribute[])
      if (attribute instanceof T.BufferAttribute && attribute.usage === T.StaticDrawUsage) attribute.onUpload(release)
  }
  function release(this: T.BufferAttribute) {
    free(this.array)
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
    for (const o of city.gardens.children[0]?.children ?? []) if (o instanceof T.Mesh && !(o.geometry instanceof T.InstancedBufferGeometry)) drawnOnly(o)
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
  await slices(ahead(city.world))
  return new View(sim, city)
}

/**
 * Streams the city in around a point, a slice at a time, dropping each block's
 * copies as it goes, so the page never holds the whole city twice.
 */
export async function slicedCity(view: GameView, x: number, z: number, quality: number, after?: () => void | Promise<void>) {
  const memory = lighten(view)
  await slices(view.city.streaming(x, z, quality, true), 30, after)
  memory.fresh()
}
