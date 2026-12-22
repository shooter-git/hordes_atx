import { withoutZilker } from './zilker'
import { landings } from './landingPlan'
import * as T from 'three'
import { grove } from './trees'
import { within } from './city'
import { Batch, random, type V } from './mesh'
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
/** Yields between stretches of shore. */
export function* shoring(world: World, ground: (x: number, z: number) => number): Generator<void, T.Group> {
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
  const vegetation = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  vegetation.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 bankPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bankPoint=position;')
    s.fragmentShader =
      'varying vec3 bankPoint;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 patchCoord=floor(bankPoint*vec3(8.,21.,8.));
      float fleck=fract(sin(dot(patchCoord,vec3(13.456,39.992,29.56)))*142.074);
      float dry=smoothstep(.09,.48,bankPoint.y);
      diffuseColor.rgb*=mix(vec3(.38,.49,.48),vec3(1.),dry);
      diffuseColor.rgb*=1.+.31*(fleck-.5)*(1.-smoothstep(7.,65.,distance(bankPoint,cameraPosition)));
    `
      )
  }
  const cellIndices = new Map<Batch, { continuous: number[]; detail: number[] }>()
  const cells = new Map<number, Batch>()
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
    const spare = new Batch()
    const cluster = (x: number, z: number) => {
      // Laid out all the same, so that the rest of this shore stays as it was.
      if (!mine(x, z)) return spare
      const key = Math.floor(x / 640) * 1000 + Math.floor(z / 640)
      if (!cells.has(key)) cells.set(key, new Batch())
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
        g.vertex(x + u, y - 0.43 * r, z + v * 0.85, 0x5b584f)
        g.vertex(x + u * w, y + scale * r * (0.67 + 0.35 * rnd()), z + v * w * 0.76, color)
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
          let y = ground(X, Z)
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
        const g = cluster(x, z)
        if (!cellIndices.has(g)) cellIndices.set(g, { continuous: [], detail: [] })
        const parts = cellIndices.get(g)!
        g.idx = parts.continuous
        const colors = [0x655b47, 0x847c4c, 0x737c39, 0x84914c, 0x827e49]
        const k = g.pos.length / 3
        for (let i = 0; i < Math.min(row.length, next.length); i++) {
          if (i > 0 && Math.hypot(row[i][0] - next[i][0], row[i][2] - next[i][2]) > 7.5) break
          g.vertex(...row[i], colors[i], 0, 0, 0.77 + 0.34 * rnd())
          g.vertex(...next[i], colors[i], 0, 0, 0.77 + 0.34 * rnd())
          if (i > 0) {
            const t = k + i * 2
            g.idx.push(t - 2, t - 1, t, t, t - 1, t + 1)
          }
        }
        // Wet face at the seam between the lake and sloped terrain.
        g.quad(row[0], next[0], [next[0][0], -0.51, next[0][2]], [x, -0.51, z], 0x62513e)
        g.idx = parts.detail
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
          g.oval(
            rnd() < 0.5 ? 0x596531 : 0x61783a,
            X,
            Y + 0.36 * size,
            Z,
            size * 1.52,
            size * 0.86,
            size * 1.21,
            0.11,
            rnd() * 6,
            0.15,
            true
          )
          if (rnd() < 0.53) rush(g, X - v * size, Y, Z + u * size, size * 0.81)
        }
      }
    }
  }
  yield* dress(first, random(36072), (x, z) => !park?.has(x, z), false)
  if (park) yield* dress(world, random(20417), (x, z) => park.has(x, z), true)
  for (const batch of cells.values()) {
    yield
    const { continuous, detail } = cellIndices.get(batch)!
    batch.idx = continuous.concat(detail)
    const mesh = batch.mesh(vegetation)
    // A single draw per visible patch. Distant reflections only need the
    // continuous shoreline. Omit small detail beyond the patch range.
    const nearCount = batch.idx.length,
      farCount = continuous.length
    const bounds = mesh.geometry.boundingSphere!
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      const far = camera.position.distanceToSquared(bounds.center) > (400 + bounds.radius) ** 2
      mesh.geometry.setDrawRange(0, far ? farCount : nearCount)
    }
    mesh.castShadow = false
    mesh.name = 'Limestone, grasses and rushes'
    group.add(mesh)
  }
  return group
}
