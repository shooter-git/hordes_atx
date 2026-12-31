import { greatWalk, walkOffset } from './greatWalk'
import { monuments } from './monuments'
import { steps, stepDepth } from './universityPlan'
import campus from './data/university.json'
import { gardenPaths } from './mall'
import { mall } from './civic'
import { canopyLight, crowns } from './canopy'
import { CityBatch } from './cityBatch'
import { random, type Batch } from './mesh'
import { ageColor, ageGlsl, agePars, ageVertex, finish, lawnGlsl, turf, weatherUniforms } from './weathering'
import { grove } from './trees'
import type { Point } from './world'
import * as T from 'three'
export function grounds(ground: (x: number, z: number) => number) {
  const steps = laying(ground)
  for (;;) {
    const { done, value } = steps.next()
    if (done) return value
  }
}
/** The Great Walk by itself, for a street from which the rest of the grounds is not worth its memory. */
export function* walkAfar(ground: (x: number, z: number) => number): Generator<void, T.Mesh> {
  const path = new CityBatch()
  // A little high: at three hundred metres a hand's breadth is lost in the ground.
  greatWalk(path, (x, z) => ground(x, z) + 0.15)
  yield
  const mesh = path.mesh(paving)
  path.release()
  return mesh
}
/** The same a part at a time, for a page that has to keep answering. */
export function* laying(ground: (x: number, z: number) => number): Generator<void, T.Group> {
  const group = new T.Group(),
    grass = new CityBatch(),
    path = new CityBatch(),
    trees: Point[] = [],
    rng = random(3127872501)
  // Approximate ornamental lawns, plaza paving and shaded paths. These use
  // the same axes as the civic buildings, separate from the City road network.
  for (const [cx, cz, angle, width, depth] of [
    [-33, 2, 0.32, 146, 215],
    [...campus.origin, campus.angle, 36, 110],
    [161, -544, 0.32, 20, 230],
  ]) {
    const u = Math.cos(angle),
      v = Math.sin(angle)
    const p = (x: number, z: number): Point => [cx + x * u - z * v, cz + x * v + z * u]
    const at = (x: number, z: number, h: number): [number, number, number] => {
      const [a, b] = p(x, z)
      return [a, ground(a, b) + h, b]
    }
    const capitol = cz === 2,
      ut = cz < -1000
    const curve = (z: number) => (capitol ? walkOffset(z) : 0)
    const field = (
      batch: Batch,
      start: number,
      finish: number,
      w: number,
      bend: number,
      raise: number,
      color: number
    ) => {
      const n = Math.ceil((finish - start) / 3)
      for (let i = 0; i < n; i++) {
        const a = start + ((finish - start) * i) / n,
          b = start + ((finish - start) * (i + 1)) / n
        const line = (z: number, x: number) =>
          at(
            x +
              (batch === path && bend === 0 ? curve(z) : 0) +
              Math.sin(((z - start) / (finish - start)) * Math.PI) * bend,
            z,
            raise
          )
        for (let j = -w; j < w; j += 5) {
          const k = Math.min(w, j + 5)
          batch.quad(line(a, j), line(b, j), line(b, k), line(a, k), color, 1, 1, 0.99)
        }
      }
    }
    yield
    const start = capitol ? 51 : ut ? 47 : -142,
      // The Texas Mall ends at the boulevard. Its bays are counted from the old end, across it.
      open = capitol || ut ? start : -106
    field(grass, open, depth, width, 0, 0.012, 0x748347)
    const walk = ut ? 11 : capitol ? 3.44 : 6
    if (capitol) greatWalk(path, ground)
    else field(path, open, depth, walk, 0, 0.064, ut ? 0xd1ae88 : 0xe0d3b8)
    // Flush transverse paving bands and narrow borders follow the terrain.
    const paving = ut ? 0xa36845 : 0x8c8e8f

    if (!capitol)
      for (let z = open; z < depth; z += 3) {
        const end = Math.min(depth, z + 3)
        for (const side of [-1, 1]) {
          const x = side * (walk - 0.49)
          path.quad(
            at(x + curve(z), z, 0.105),
            at(x + curve(end), end, 0.105),
            at(x + curve(end) + 0.39 * side, end, 0.105),
            at(x + curve(z) + 0.39 * side, z, 0.105),
            paving
          )
        }
        if (!capitol && (z - start) % 9 === 0)
          field(path, z, z + (ut ? 0.452 : 0.153), walk - 0.49, 0, 0.109, paving)
        if (ut && (z - start) % 18 === 0) {
          field(path, z + 0.48, z + 0.713, walk - 0.49, 0, 0.109, 0xf2dec0)
          field(path, z + 0.76, z + 1.17, walk - 0.49, 0, 0.109, paving)
        }
      }
    for (const side of [-1, 1]) {
      if (ut) {
        // A crosswalk, low balustrades and clipped hedges edge the terraces.
        for (const z of [72, 94]) {
          for (let x = 11; x < 35; x += 3) {
            const a = x * side,
              b = (x + 3) * side
            const end = z + (z === 94 ? 19 : 9)
            for (let q = z; q < end; q += 3) {
              const next = Math.min(end, q + 3)
              path.quad(
                at(a, q, 0.083),
                at(a, next, 0.083),
                at(b, next, 0.083),
                at(b, q, 0.083),
                0xc8aa88
              )
            }
            path.quad(
              at(a, z, 0.114),
              at(a, z + 0.32, 0.114),
              at(b, z + 0.32, 0.114),
              at(b, z, 0.114),
              0x975838
            )
            if (z === 94 && x < 17) continue
            path.box(0x415b2c, ...at((x + 1.5) * side, z - 1, 0.454), 3.01, 0.853, 1.39, -angle)
            path.box(0x627336, ...at((x + 1.5) * side, z - 1, 0.879), 2.97, 0.174, 1.31, -angle)
            if (x % 6 === 5) path.box(0xe0c19a, ...at(a, z - 1, 0.58), 0.63, 1.26, 1.48, -angle)
          }
          for (let i = 0; i < 8; i++) {
            const x = side * 12.86,
              w = z - 10 + i * 1.09
            path.box(0x49632e, ...at(x, w, 0.48), 1.23, 0.87, 1.14, -angle)
            path.box(0x657934, ...at(x, w, 0.891), 1.17, 0.16, 1.11, -angle)
            for (let j = 0; j < 3; j++)
              path.box(0x433830, ...at(side * 11.37, w + 0.355 * j, 0.781), 0.056, 0.99, 0.056, -angle)
            path.box(0x524538, ...at(side * 11.37, w + 0.341, 1.29), 0.094, 0.083, 1.11, -angle)
          }
        }
      }

      for (let i = start + 8; i < depth; i += 12) {
        const x = capitol ? 0 : side * ((ut ? 16 : 11) + rng() * 4)
        if (i < open) continue
        if (ut && [79, 91, 103, 139, 163].includes(i)) trees.push(p(x + side * 5, i - 6))
        else if (!capitol) trees.push(p(x, i))
        if (ut && i < depth - 8 && ![67, 79, 91, 103, 139, 163].includes(i)) {
          const seat = side * 11.86
          for (let k = 0; k < 3; k++) {
            path.box(0xa98968, ...at(seat, i + k * 1.92, 0.208), 1.22, 0.603, 1.92, -angle)
            path.box(0xe3c69f, ...at(seat, i + k * 1.92, 0.511), 1.38, 0.186, 1.921, -angle)
          }
        }
        if ((i - start - 8) % 24 === 0 && (!ut || i < 94) && (!capitol || i !== 107 || side < 0)) {
          const pole = side * (ut ? 11.92 : capitol ? 4.44 : 6.8) + curve(i)
          path.cyl(0x333b38, ...at(pole, i, 0.33), 0.23, 0.618)
          path.cyl(0x333b38, ...at(pole, i, 0.74), 0.154, 0.31)
          path.cyl(0x333b38, ...at(pole, i, 3.33), 0.198, 0.178)
          path.cyl(0x333b38, ...at(pole, i, 1.7), 0.084, 3.4)
          path.oval(0xffedbe, ...at(pole, i, 3.64), 0.24, 0.37, 0.24)
        }
      }
    }
    if (capitol) {
      yield
      monuments(path, ground)
      yield
    }
    if (ut) {
      // Tie each broad tread to the grade. The previous full stair flight
      // extended a metre above the players and six metres into the plaza.
      for (let j = 0; j < steps.count; j++) {
        const z = steps.south - (j + 0.5) * stepDepth
        for (let k = -15; k < 15; k++) {
          const x = steps.center + k + 0.5
          path.box(
            j % 2 ? 0xb8a389 : 0xc6ad8e,
            ...at(x, z, 0.069),
            1.004,
            0.157,
            stepDepth + 0.009,
            -angle
          )
          path.box(0x826e59, ...at(x, z + stepDepth * 0.5 - 0.062, 0.123), 1.004, 0.061, 0.127, -angle)
        }
      }
    }
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const z = -1135 + i * 9.81
      const x = 46 - (z + 1135) * 0.092 + sign * (15 + rng() * 1.9)
      trees.push([x, z])
      if (i % 3 === 0) {
        path.cyl(0x423c32, x, ground(x, z) + 1.75, z + 3.1, 0.085, 3.6)
        path.oval(0xf3deaf, x, ground(x, z) + 3.71, z + 3.1, 0.243, 0.36, 0.243)
      }
    }
  }
  yield
  gardenPaths(path, grass, ground)
  yield
  mall(path, ground, trees)
  yield
  group.add(grass.mesh(lawn), path.mesh(paving))
  grass.release()
  path.release()
  yield
  group.add(grove([...trees, ...crowns], ground))
  return group
}

// Shared material callbacks must not close over the source geometry. Lawns
// and the walks across them differ by a uniform, so they need one program.
function park(paved: number) {
  const m = finish(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  m.customProgramCacheKey = () => 'park-ground-2'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, weatherUniforms, { turfMap: turf, paved: { value: paved } })
    s.vertexShader =
      '#ifdef FINE_DETAIL\nvarying vec3 vAge;\n#endif\nvarying vec3 w;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nw=position;' + ageVertex)
    s.fragmentShader =
      'varying vec3 w; uniform float paved;\n' +
      agePars +
      lawnGlsl +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 if(paved>.5){
 ${ageGlsl}
 #ifdef FINE_DETAIL
 // No lane paint lies on these walks, and pale stone does not flake.
 ageWorn=0.;
 #endif
 ${ageColor}
 // The painted posts and rails in this batch are part metal.
 diffuseColor.rgb*=.83+.17*masonry;
 }else diffuseColor.rgb=lawnAt(w.xz,diffuseColor.rgb)*(.97+.05*sin(floor(w.x*.13+w.z*.044)*3.14));
`
      ).replace('#include <opaque_fragment>','if(heatOn.x>0.&&(paved<.5||(normal*mat3(viewMatrix)).y>.8))heat=heatGround(diffuseColor.rgb,vViewPosition,paved<.5?1.:-.8);\n#include <opaque_fragment>')
    canopyLight(s)
  }
  return m
}
const lawn = park(0),
  paving = park(1)
