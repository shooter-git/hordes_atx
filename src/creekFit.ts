import * as T from 'three'
import { Batch } from './mesh'
import { atOnce } from './slices'
import type { World } from './world'

type Corner = [number, number, number]
type Plane = (p: Corner) => number
// Preserve the original bank distance while clipping each source triangle.
function clip(polygon: Corner[], side: Plane) {
  const result: Corner[] = []
  let a = polygon[polygon.length - 1]
  if (!a) return result
  let da = side(a)
  for (const b of polygon) {
    const db = side(b)
    if (da * db < 0) {
      const t = da / (da - db)
      result.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])])
    }
    if (db >= 0) result.push(b)
    a = b
    da = db
  }
  return result
}

// The height raster interpolates bilinearly, whereas the terrain renderer
// uses two planes per square. Cut exactly at their shared NE–SW diagonal.
export const fitCreeks = (source: Batch, t: World['terrain'], land: T.Group) => atOnce(fittingCreeks(source, t, land))
export function* fittingCreeks(source: Batch, t: World['terrain'], land: T.Group) {
  const result = new Batch()
  const wet = new Set<number>()
  // The index must reference viable triangles after conversion to GPU coordinates.
  const coordinate = (idx: number) => Math.fround(result.pos[idx])
  const elevations = new Float32Array(t.cols * t.rows)
  for (const tile of land.children) {
    const p = (tile as T.Mesh).geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = Math.round((p.getX(i) - t.x) / t.step),
        z = Math.round((p.getZ(i) - t.z) / t.step)
      elevations[z * t.cols + x] = p.getY(i)
    }
  }
  yield
  const points: Corner[] = []
  for (let i = 0; i < source.pos.length / 3; i++) {
    points.push([
      (source.pos[3 * i] - t.x) / t.step,
      (source.pos[3 * i + 2] - t.z) / t.step,
      source.uv[2 * i + 1],
    ])
  }
  for (let k = 0; k < source.idx.length; k += 3) {
    if (k % 600 === 0) yield
    const a = points[source.idx[k]],
      b = points[source.idx[k + 1]],
      c = points[source.idx[k + 2]]
    const right = Math.min(t.cols - 1, Math.max(a[0], b[0], c[0]))
    const bottom = Math.min(t.rows - 1, Math.max(a[1], b[1], c[1]))
    for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x < right; x++) {
      for (let z = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); z < bottom; z++) {
        const q = clip(
          clip(
            clip(
              clip([a, b, c], (p) => p[0] - x),
              (p) => 1 + x - p[0]
            ),
            (p) => p[1] - z
          ),
          (p) => 1 + z - p[1]
        )
        if (q.length < 3) continue
        const i = z * t.cols + x
        for (const upper of [true, false]) {
          const poly = clip(q, (p) => (upper ? 1 : -1) * (1 + x + z - p[0] - p[1]))
          if (poly.length < 3) continue
          const start = result.pos.length / 3
          for (const [u, v, edge] of poly) {
            const dx = u - x,
              dz = v - z
            const h = upper
              ? elevations[i] * (1 - dx - dz) + elevations[i + 1] * dx + elevations[i + t.cols] * dz
              : elevations[i + 1] * (1 - dz) +
                elevations[i + t.cols] * (1 - dx) +
                elevations[i + t.cols + 1] * (dx + dz - 1)
            result.vertex(t.x + u * t.step, h + 0.025, t.z + v * t.step, 0x517477, 0, edge)
          }
          for (let j = 2; j < poly.length; j++) {
            const a = start * 3,
              b = (start + j - 1) * 3,
              c = (start + j) * 3
            const area =
              (coordinate(b) - coordinate(a)) * (coordinate(c + 2) - coordinate(a + 2)) -
              (coordinate(c) - coordinate(a)) * (coordinate(b + 2) - coordinate(a + 2))
            if (Math.abs(area) < 1e-7) continue
            result.idx.push(start, start + j - 1, start + j)
            wet.add(Math.floor(z / 3) * t.cols + Math.floor(x / 3))
          }
        }
      }
    }
  }
  return {
    surface: result,
    refine: (x: number, z: number) => wet.has(Math.floor(z / 3) * t.cols + Math.floor(x / 3)),
  }
}

// Reuse the lake's tiled wave derivatives and time, including when the
// reflector is outside the view. The standard shader lights the small waves
// using the current sun, probes and shadow maps.
export function creekMaterial(mirror: T.ShaderMaterial) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, metalness: 0.08, roughness: 0.21 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.streamTime = mirror.uniforms.clock
    shader.uniforms.streamWaves = mirror.uniforms.waves
    shader.vertexShader =
      'varying vec3 streamPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    streamPoint=vec3(position.xz,uv.y);
   `
      )
    shader.fragmentShader =
      `
     uniform float streamTime;
     uniform sampler2D streamWaves;
     varying vec3 streamPoint;
   ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 flow=streamPoint.xy;
    vec4 ripple=texture2D(streamWaves,(flow-streamTime*vec2(.23,.38))/8.4)-.502;
    vec2 smallWave=texture2D(streamWaves,(flow+streamTime*vec2(.082,-.21))/3.1).rg-.502;
    vec4 gravel=texture2D(streamWaves,flow/2.7)-.502;
    float shore=smoothstep(.43,.99,streamPoint.z+.16*gravel.x+.07*ripple.y);
    float wet=smoothstep(.86,1.,streamPoint.z+.099*gravel.w);
    diffuseColor.rgb=mix(vec3(.024,.091,.083),vec3(.117,.13,.077),shore);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.061,.035),wet);
    diffuseColor.rgb*=1.+.16*ripple.z+(.22+.66*shore)*gravel.z;
   `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    vec2 slope=(.134*ripple.xy+.09*ripple.zw+.082*smallWave)*(1.-.65*shore);
    normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
   `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor+=wet*.45;
   `
        )
  }
  return material
}
