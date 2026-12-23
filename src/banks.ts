import { withoutZilker } from './zilker'
import { landings } from './landingPlan'
import * as T from 'three'
import { grove, Planting } from './trees'
import { within } from './city'
import { Batch, random, type V } from './mesh'
import { normals, sphere } from './meshMath'
import { finish, weather } from './weathering'
import { atOnce } from './slices'
import { inLane } from './clearance'
import type { World, Point } from './world'
import shore from './data/lakeside.json'
import districts from './data/districts.json'

// Inferred cover along the north bank visible from Lou Neff and Pfluger.
// The City shoreline controls placement; individual trees aren't surveyed.
type Stand = { x: number; z: number; y: number; height: number; width: number }
export function riverStand(world: World, ground: (x: number, z: number) => number) {
  const rng = random(11072)
  const stand: Stand[] = []
  const nearby = ([x, z]: Point) => x > -2120 && x < -1030 && z > 540 && z < 1230
  const buildings = world.buildings
    .filter((b) => b.p.some(nearby))
    .map(({ p }) => {
      const xs = p.map(([x]) => x),
        zs = p.map(([, z]) => z)
      return {
        p,
        x0: Math.min(...xs) - 5.5,
        x1: Math.max(...xs) + 5.5,
        z0: Math.min(...zs) - 5.5,
        z1: Math.max(...zs) + 5.5,
      }
    })
  const trunks = [...(shore.trees as Point[]), ...(world.trees ?? [])].filter(nearby)
  const roads = [...world.roads, ...(world.sidewalks ?? []), { p: shore.track as Point[], w: 10 }].filter(
    (r) => r.p.some(nearby)
  )
  // Wider trees need additional lateral clearance for the moving leaf cards.
  const buffer = (w: number) => ({
    ...world,
    roads: roads.map((r) => ({ ...r, foot: false, w: r.w + w })),
  })
  const low = buffer(3),
    edge = buffer(6.2),
    inland = buffer(11)
  for (const ring of world.water) {
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [a, b] = ring[(i + 1) % ring.length]
      if (x < -2010 || x > -1120 || z - 0.5 * x < 1620 || z - 0.5 * x > 1730 || a >= x) continue
      const length = Math.hypot(a - x, b - z),
        u = (a - x) / length,
        v = (b - z) / length
      for (let along = rng() * 2.7; along < length; along += 1.8 + rng() * 2.2) {
        const lineX = x + u * along,
          lineZ = z + v * along
        // Uneven patches of taller overstory with low branches on the water side.
        const growth = 0.5 + 0.27 * Math.sin(0.037 * lineX) + 0.23 * Math.sin(0.109 * lineZ)
        // Opposite the pedestrian bridge, a dense stand hugs the narrow
        // strip between the trail and the water. West of Lamar it grows inland.
        const dense = lineX > -1454 && lineX < -1352
        const behindTrail = lineX > -1758 && lineX < -1610
        for (const tall of [true, false]) {
          if (tall && !dense && rng() > 0.44 + growth * 0.55) continue
          const reach = dense ? 1.8 + rng() * 2.4 : behindTrail ? 12 + rng() * 8 : 2.2 + rng() * 9
          const offset = tall ? reach : 0.95 + rng() * 1.25
          const X = lineX - offset * v,
            Z = lineZ + offset * u,
            y = ground(X, Z)
          if (y < 0.02 || y > 5.5 || inLane(tall ? edge : low, X, Z)) continue
          const broad = tall && !inLane(inland, X, Z)
          if (
            world.water.some((p) => within(X, Z, p)) ||
            buildings.some(
              (b) => X > b.x0 && X < b.x1 && Z > b.z0 && Z < b.z1 && within(X, Z, b.p, tall ? 5.5 : 2.5)
            )
          )
            continue
          if (trunks.some((p) => (p[0] - X) ** 2 + (p[1] - Z) ** 2 < (tall && !dense ? 7.8 : 2.7)))
            continue
          const height = tall ? (dense ? 9 : 7) + growth * 6 + rng() * 4 : 2.1 + growth * 2 + rng() * 1.7
          const width = broad ? 5 + 3.3 * rng() : tall ? 3.7 + rng() * 0.65 : 2.05 + 0.44 * rng()
          stand.push({ x: X, z: Z, y, height, width })
          trunks.push([X, Z])
        }
      }
    }
  }
  return stand
}

// Infill only inside the mapped wood polygons around the Confluence and
// the two bridge approaches. The boundary is measured, the stems are inferred.
export function eastStand(world: World, ground: (x: number, z: number) => number) {
  const rng = random(122629)
  const nearby = ([x, z]: Point) => x > -640 && x < 110 && z > 1260 && z < 1830
  const trees = [...(shore.trees as Point[]), ...(world.trees ?? [])].filter(nearby)
  const features = world.buildings.filter((b) => b.p.some(nearby))
  const trails = Object.values(landings.walks).map((p) => ({ p, w: 3.1 }))
  const paths = [...world.roads, ...(world.sidewalks ?? []), ...trails].filter((r) => r.p.some(nearby))
  const avoid = (diameter: number) => ({
    ...world,
    roads: paths.map((r) => ({ ...r, w: r.w + diameter, foot: false })),
  })
  const wide = avoid(8.7),
    narrow = avoid(3.2)
  const stand: Stand[] = []
  for (const ring of landings.woods) {
    const X = ring.map((p) => p[0]),
      Z = ring.map((p) => p[1])
    const right = Math.max(...X),
      bottom = Math.min(1708, Math.max(...Z))
    for (let iz = Math.min(...Z); iz < bottom; iz += 3.1)
      for (let ix = Math.min(...X); ix < right; ix += 3.1) {
        const x = ix + rng() * 3.1,
          z = iz + rng() * 3.1
        if (!within(x, z, ring) || inLane(narrow, x, z)) continue
        const y = ground(x, z)
        if (y < 0.03 || world.water.some((p) => within(x, z, p))) continue
        const tall = !inLane(wide, x, z) && rng() > 0.19
        const width = tall ? 5.95 + 2.7 * rng() : 2.15 + rng()
        const radius = width * 0.55
        if (
          landings.docks.some((d) => within(x, z, d.p, radius)) ||
          features.some((b) => within(x, z, b.p, radius)) ||
          trees.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < radius * radius)
        )
          continue
        const height = tall ? 6.6 + 4.9 * rng() + 2 * Math.sin(x * 0.09) ** 2 : 2.6 + 3.3 * rng()
        stand.push({ x, z, y, width, height })
        trees.push([x, z])
      }
  }
  return stand
}

// Reuse the distant grove's shared materials, wind and leaf atlas. Its one
// trunk and three leaf sprays per tree cost two draws for the whole bank.
function riparian(stand: Stand[], ground: (x: number, z: number) => number) {
  const group = grove(
    stand.map((s) => [s.x, s.z]),
    ground,
    true
  )
  const [wood, leaf] = group.children as T.Mesh[]
  const { base, tip } = wood.geometry.attributes
  const { branch, spread } = leaf.geometry.attributes
  const bounds = new T.Box3()
  const rng = random(6237)
  stand.forEach(({ x, z, y, width, height }, i) => {
    tip.setXYZ(i, x, y + height * 0.6, z)
    base.setW(i, 0.014 * height + 0.03)
    const shade = 0.46 + rng() * 0.37
    for (let j = 0; j < 3; j++) {
      const k = i * 3 + j
      branch.setXYZ(
        k,
        x + (rng() - 0.5) * 0.17 * width,
        y + height * (0.31 + 0.207 * j),
        z + (rng() - 0.5) * 0.17 * width
      )
      spread.setXYZW(
        k,
        width * (j === 2 ? 0.81 : 0.99),
        height * (0.58 + rng() * 0.07),
        rng() * 0.13 - 0.065,
        shade * (0.56 + j * 0.26)
      )
    }
    bounds.expandByPoint(new T.Vector3(x, y, z))
    bounds.expandByPoint(new T.Vector3(x, y + height, z))
  })
  const sphere = bounds.expandByScalar(7).getBoundingSphere(new T.Sphere())
  wood.geometry.boundingSphere = sphere
  leaf.geometry.boundingSphere = sphere.clone()
  group.name = 'North bank canopy and understory'
  return group
}

// Only small visual additions at the waterline. Heights are sampled from the
// world DEM and all distances are metres. No path or water collision changes.
export const embankment = (world: World, ground: (x: number, z: number) => number) => atOnce(shoring(world, ground))

/** The strip of bank between the coarse terrain and the water, in the ground's own material. */
class Skirt {
  private at: number[] = []
  private uv: number[] = []
  readonly idx: number[] = []
  private posts = new Map<number, number>()
  /** A post is shared by the lengths on both sides of it, so that no seam shows between them. */
  post(id: number, [x, y, z]: V, u = x, v = z) {
    let k = this.posts.get(id)
    if (k === undefined) {
      this.posts.set(id, (k = this.at.length / 3))
      this.at.push(x, y, z)
      this.uv.push(u / 8, v / 8)
    }
    return k
  }
  geometry() {
    const g = new T.BufferGeometry(),
      position = new Float32Array(this.at),
      index = new (position.length / 3 > 65535 ? Uint32Array : Uint16Array)(this.idx)
    const n = normals(position, index),
      packed = new Int8Array((n.length / 3) * 4)
    for (let i = 0, k = 0; i < n.length; i += 3, k += 4) for (let j = 0; j < 3; j++) packed[k + j] = Math.round(n[i + j] * 127)
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.setAttribute('normal', new T.BufferAttribute(packed, 4, true))
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.uv), 2))
    g.setIndex(new T.BufferAttribute(index, 1))
    g.boundingSphere = sphere(position)
    return g
  }
}

/** Small things by the water. The renderer asks here before it goes through the children. */
class Near extends T.Group {
  readonly isLOD = true
  readonly autoUpdate = true
  update(camera: T.Camera) {
    for (const o of this.children) {
      const { center, radius } = (o as T.Mesh).geometry.boundingSphere!
      o.visible = camera.position.distanceToSquared(center) < (400 + radius) ** 2
    }
  }
}

/** Limestone by the water, marked in its first pattern coordinate, and the reeds beside it. */
function stones() {
  const m = finish(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  m.onBeforeCompile = (s) => {
    s.uniforms.weatherMap = weather
    s.vertexShader =
      'varying vec4 bankPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bankPoint=vec4(position,uv.x);')
    s.fragmentShader =
      'varying vec4 bankPoint;uniform sampler2D weatherMap;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      float rocky=step(.5,bankPoint.w),relief=0.;
      vec3 facet=normalize(cross(dFdx(bankPoint.xyz),dFdy(bankPoint.xyz))+vec3(1e-7));
      {
        // Level faces are read from above, steep ones along their own run.
        vec2 run=normalize(vec2(facet.z,-facet.x)+vec2(1e-6,0.));
        float level=step(.6,abs(facet.y));
        vec2 on=mix(vec2(dot(bankPoint.xz,run),bankPoint.y*1.6),bankPoint.xz,level);
        vec3 pit=texture2D(weatherMap,on/.83).rgb;
        vec3 worn=texture2D(weatherMap,on/3.1+.37).rgb;
        // Beds a hand high, wandering, and washed out on top.
        float bed=bankPoint.y*7.5+1.6*worn.g+.4*sin(bankPoint.x*1.3+bankPoint.z);
        float seam=pow(abs(cos(bed)),9.)*(1.-.75*level);
        relief=.12*pit.r+1.1*worn.g+.4*pit.g-.7*seam;
        vec3 stone=diffuseColor.rgb*(.42+.3*pit.r+.4*pit.g+.6*worn.g)*(1.-.42*seam);
        // Grey lichen above, iron stain where the rain runs.
        stone=mix(stone,vec3(.2,.205,.185)*(.7+.6*pit.r),level*smoothstep(.5,.68,worn.g)*.55);
        stone=mix(stone,stone*vec3(1.06,.9,.72),(1.-level)*worn.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,stone,rocky);
      }
      float dry=smoothstep(.09,.48,bankPoint.y);
      diffuseColor.rgb*=mix(vec3(.42,.47,.45),vec3(1.),dry);
    `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      #ifdef FINE_DETAIL
      if(rocky>.5){
        vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),flat3=normalize(cross(px,py));
        normal=normalize(mix(normal,flat3*sign(dot(flat3,normal)),.45));
        // Pits and beds stand out of the light a little; none of it past a few metres.
        vec2 rise=vec2(dFdx(relief),dFdy(relief))*.035*(1.-smoothstep(9.,30.,length(vViewPosition)));
        vec3 r1=cross(py,normal),r2=cross(normal,px);
        float area=dot(px,r1);
        normal=normalize(abs(area)*normal-sign(area)*(rise.x*r1+rise.y*r2));
      }
      #endif
    `
        )
  }
  return m
}

/** Yields between stretches of shore. */
export function* shoring(
  world: World,
  ground: (x: number, z: number) => number,
  earth: T.Material = new T.MeshStandardMaterial()
): Generator<void, T.Group> {
  const group = new T.Group()
  group.name = 'Lady Bird Lake margins'
  // The first map's shore is laid out as it was before the park joined it.
  const park = world.zilker,
    first = withoutZilker(world)
  const stand = riverStand(first, ground)
  if (stand.length) group.add(riparian(stand, ground))
  yield
  const east = eastStand(first, ground)
  yield
  if (east.length) {
    const canopy = riparian(east, ground)
    canopy.name = 'Confluence and eastern lake woodland'
    group.add(canopy)
  }
  yield
  const vegetation = stones()
  type Cell = { skirt: Skirt; stones: Batch; plants: Planting }
  const cell = (): Cell => ({ skirt: new Skirt(), stones: new Batch(), plants: new Planting() })
  const cells = new Map<number, Cell>()
  function* dress(world: World, rnd: () => number, mine: (x: number, z: number) => boolean, later: boolean): Generator<void> {
    // Keep shrubs, rock outcrops and reed clusters away from decks, trails
    // and boat landings. Rail centreline comes from the existing OSM extract.
    const keepClear = {
      ...world,
      roads: [
        ...world.roads
          .filter((r) => r.bridge != null || r.foot)
          .map((r) => ({ ...r, foot: false, w: r.w + 4.8 })),
        { p: shore.track as Point[], w: 10 },
        ...Object.values(landings.walks).map((p) => ({ p, w: 5.8 })),
        ...districts.docks.map(([x, z]) => ({
          p: [
            [+x - 0.5, +z],
            [+x + 0.5, +z],
          ] as Point[],
          w: 15,
        })),
      ],
    }
    const spare = cell()
    const cluster = (x: number, z: number) => {
      // Laid out all the same, so that the rest of this shore stays as it was.
      if (!mine(x, z)) return spare
      const key = Math.floor(x / 640) * 1000 + Math.floor(z / 640)
      if (!cells.has(key)) cells.set(key, cell())
      return cells.get(key)!
    }
    const dry = (x: number, z: number) =>
      !inLane(keepClear, x, z) &&
      !inLane(world, x, z) &&
      !landings.docks.some((d) => within(x, z, d.p, 1.4))
    const palette = [0x8f8b77, 0xa69371, 0x93866d, 0x847b6a, 0xad9e82]
    // Irregular, weathered limestone slabs with a darker undercut.
    function outcrop(g: Batch, x: number, y: number, z: number, r: number) {
      const first = g.pos.length / 3
      const color = palette[Math.floor(rnd() * palette.length)]
      const twist = rnd() * 6.28,
        scale = 0.32 + 0.36 * rnd()
      for (let j = 0; j < 6; j++) {
        const t = twist + (j * Math.PI) / 3,
          u = Math.cos(t) * r,
          v = Math.sin(t) * r
        const w = 0.69 + 0.21 * rnd()
        // On the park's steep banks each foot goes down to its own ground.
        const foot = y - 0.43 * r
        g.vertex(x + u, later ? Math.min(foot, park!.bare(x + u, z + v * 0.85) - 0.2) : foot, z + v * 0.85, 0x5b584f, 1)
        g.vertex(x + u * w, y + scale * r * (0.67 + 0.35 * rnd()), z + v * w * 0.76, color, 1)
        const a = first + j * 2,
          b = first + ((j + 1) % 6) * 2
        g.idx.push(a, a + 1, b, b, a + 1, b + 1)
      }
      for (let j = 1; j < 5; j++) g.idx.push(first + 1, first + 2 * j + 3, first + 2 * j + 1)
    }
    function rush(g: Batch, x: number, y: number, z: number, r: number) {
      const turn = rnd() * Math.PI * 2
      const bright = rnd() > 0.41
      for (let j = 0; j < 7; j++) {
        const t = turn + j * 2.39996,
          dx = Math.cos(t),
          dz = Math.sin(t)
        const w = 0.048 + r * 0.068
        const u = x + dx * r * 0.32,
          v = z + dz * r * 0.32
        const tipX = u + dx * r * 0.27 + 0.13,
          tipZ = v + dz * r * 0.18 + 0.045
        const high = y + r * (0.43 + 0.84 * rnd())
        const k = g.pos.length / 3
        g.vertex(u + w * dz, y - 0.23, v - w * dx, 0x39452c)
        g.vertex(u - w * dz, y - 0.23, v + w * dx, 0x435030)
        g.vertex(tipX, high, tipZ, bright ? 0xa89c51 : 0x7e924b)
        g.idx.push(k, k + 1, k + 2)
      }
    }
    const bare = later ? (x: number, z: number) => park!.bare(x, z) : ground
    // Follow the exact lake ring and give consecutive strips common end
    // points. Cover negative DEM samples on the dry side of coarse cells.
    for (const ring of world.water) {
      const path: Point[] = []
      for (let j = 0; j < ring.length; j++) {
        const [x, z] = ring[j],
          [X, Z] = ring[(j + 1) % ring.length]
        const n = Math.ceil(Math.hypot(X - x, Z - z) / 4.45)
        for (let k = 0; k < n; k++) path.push([x + ((X - x) * k) / n, z + ((Z - z) * k) / n])
      }
      const fit = ([x, z]: Point, i: number) => {
        const [a, b] = path[(i + path.length - 1) % path.length],
          [c, d] = path[(i + 1) % path.length]
        if (later ? !mine(x, z) || x < -2960 : x < -2350 || x > 680 || z < 410 || z > 2850)
          return { row: [] as V[], u: 0, v: 0, clear: false }
        const len = Math.hypot(c - a, d - b) || 1
        const u = (b - d) / len,
          v = (c - a) / len
        const clear = dry(x, z)
        const wave = 0.11 * Math.sin(x * 0.43 + z * 0.23) + 0.068 * rnd()
        const row: V[] = []
        for (const r of [0, 1.23, 3.6, 7.5, 10.5]) {
          const X = x + u * r,
            Z = z + v * r
          // Terminate the skirt before crossing a deck, path or tight bend.
          if (!dry(X, Z)) break
          const rough = r < 4
          let y = bare(X, Z)
          if (rough) y = Math.max(y + 0.11 + wave, 0.23 + 0.026 * r + wave)
          else if (r < 4) y = Math.max(y - 0.055, 0.094)
          else if (r < 8) y = Math.max(y - 0.075, 0.02)
          else y -= 0.26
          row.push([X, y, Z])
        }
        return { row, u, v, clear }
      }
      const profile: ReturnType<typeof fit>[] = []
      for (const [i, p] of path.entries()) {
        if (i % 200 === 199) yield
        profile.push(fit(p, i))
      }
      let drift = 0.5
      for (let j = 0; j < path.length; j++) {
        if (j % 200 === 0) yield
        const [x, z] = path[j]
        if (!later && (x < -2320 || x > 640 || z < 430 || z > 2810)) continue
        const { row, u, v, clear } = profile[j],
          next = profile[(j + 1) % path.length].row
        if (!row.length || !next.length) continue
        if (Math.abs(row[0][1]) > 6.2 || Math.abs(next[0][1]) > 6.2) continue
        const { skirt, stones: g, plants } = cluster(x, z)
        // The park's own sheet of ground runs on under the water.
        if (!later) {
          const post = (n: number, i: number, p: V) => skirt.post((n % path.length) * 8 + i, p)
          for (let i = 0; i < Math.min(row.length, next.length); i++) {
            if (i > 0 && Math.hypot(row[i][0] - next[i][0], row[i][2] - next[i][2]) > 7.5) break
            // Each corner once had a shade of its own. What follows still counts on the numbers.
            rnd()
            rnd()
            if (i > 0) {
              const [a, b, c, d] = [post(j, i - 1, row[i - 1]), post(j + 1, i - 1, next[i - 1]), post(j, i, row[i]), post(j + 1, i, next[i])]
              skirt.idx.push(a, c, b, c, d, b)
            }
          }
          // Wet face at the seam between the lake and sloped terrain. Its
          // pattern runs on from the bank's instead of straight down.
          const foot = (n: number, [X, , Z]: V) =>
            skirt.post((n % path.length) * 8 + 7, [X, -0.51, Z], X - 0.6 * profile[n % path.length].u, Z - 0.6 * profile[n % path.length].v)
          const [a, b, c, d] = [post(j, 0, row[0]), post(j + 1, 0, next[0]), foot(j, row[0]), foot(j + 1, next[0])]
          skirt.idx.push(a, b, c, c, b, d)
        }
        if (!clear || row[0][1] > 3.7) continue
        drift = 0.74 * drift + 0.26 * rnd()
        if (drift > 0.51 || rnd() < 0.17) {
          outcrop(g, x, row[0][1] - 0.117, z, 0.49 + rnd() * 0.93)
          if (rnd() < 0.4)
            outcrop(
              g,
              x - u * 0.72 - v * 0.81,
              row[0][1] - 0.26,
              z - v * 0.72 + u * 0.81,
              0.47 + rnd() * 0.59
            )
        } else {
          for (let i = 0; i < 2; i++) {
            const offset = 0.68 * rnd()
            rush(
              g,
              x + u * offset - v * i * 0.547,
              row[0][1] - 0.027,
              z + v * offset + u * i * 0.547,
              0.47 + rnd() * 0.76
            )
          }
        }
        // The park's own banks are mown to the rocks.
        if (row.length < 3 || later) continue
        const [X, Y, Z] = row[rnd() < 0.64 ? 2 : 1]
        if (rnd() < 0.38) {
          const size = 0.43 + rnd() * 1.05
          // Two numbers more, for a tone and a turn that leaves do not need.
          rnd()
          rnd()
          plants.shrub([X, Y - 0.1, Z], size * 1.05, size * 1.5)
          if (rnd() < 0.53) rush(g, X - v * size, Y, Z + u * size, size * 0.81)
        }
      }
    }
  }
  yield* dress(first, random(36072), (x, z) => !park?.has(x, z), false)
  if (park) yield* dress(world, random(20417), (x, z) => park.has(x, z), true)
  for (const { skirt, stones, plants } of cells.values()) {
    yield
    if (skirt.idx.length) {
      const bank = new T.Mesh(skirt.geometry(), earth)
      bank.receiveShadow = true
      bank.name = 'Lake bank'
      group.add(bank)
    }
    // Distant reflections only need the continuous shoreline. The rest is
    // left out past the patch range.
    const near = new Near()
    if (stones.idx.length) near.add(stones.mesh(vegetation))
    plants.attach(near)
    if (!near.children.length) continue
    for (const mesh of near.children) mesh.castShadow = false
    near.name = 'Limestone, grasses and rushes'
    group.add(near)
  }
  return group
}
