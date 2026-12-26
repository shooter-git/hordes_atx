import * as T from 'three'
import { courses } from './creekBeds'
import { Batch } from './mesh'
import { skyGlsl, skyUniforms } from './skyLight'
import { bottom, clearWater, nearing, wallerWater } from './wallerWater'
import { stillWater, weir } from './waterlooPlan'
import type { World } from './world'

/** The creeks' water: level across, reaching a little into both banks, and that of Waterloo Park. */
export function creekWater(w: World) {
  const g = new Batch()
  if (!w.creeks?.length || w.terrain.step !== 10) return g
  for (const course of courses)
    course.forEach((p, i) => {
      const last = course[i - 1],
        still = stillWater(p.x, p.z),
        // Waterloo Park's pond and the creek up to its weir have a course of their own.
        ends = still && last && !stillWater(last.x, last.z) && last.z < p.z,
        t = ends ? (weir - last.z) / (p.z - last.z) : 1,
        { x, z, y, left, right, u, v } = ends ? { ...last, x: last.x + (p.x - last.x) * t, z: weir } : p
      const k = g.pos.length / 3,
        clear = nearing(x, z)
      // The last number is how near the bank it is, for creekMaterial. The rim
      // goes down into the bank, so that no light shows under it.
      for (const [d, h, e] of [
        [-left - 0.5, 0.35, 1],
        [-left, 0, 0.93],
        [0, 0, 0],
        [right, 0, 0.93],
        [right + 0.5, 0.35, 1],
      ])
        g.vertex(x - d * v, y - h, z + d * u, clear ? bottom(x - d * v, z) : 0x517477, -clear, e)
      if (i && (ends || !still))
        for (const e of [0, 1, 2, 3]) g.idx.push(k + e - 5, k + e, k + e - 4, k + e - 4, k + e, k + e + 1)
      if (ends) wallerWater(g, [[x - right * v, z + right * u], [x + left * v, z - left * u], y])
    })
  return g
}

// Reuse the lake's tiled wave derivatives and time, including when the
// reflector is outside the view. The standard shader lights the small waves
// using the current sun, probes and shadow maps.
export function creekMaterial(mirror: T.ShaderMaterial) {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, metalness: 0.08, roughness: 0.14 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.streamTime = mirror.uniforms.clock
    shader.uniforms.streamWaves = mirror.uniforms.waves
    Object.assign(shader.uniforms, skyUniforms)
    shader.vertexShader =
      'varying vec4 streamPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    streamPoint=vec4(position.xz,uv.yx);
   `
      )
    shader.fragmentShader =
      `
     uniform float streamTime;
     uniform sampler2D streamWaves;
     varying vec4 streamPoint;
     ${skyGlsl}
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
    diffuseColor.rgb=mix(vec3(.062,.088,.058),vec3(.19,.176,.118),shore);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.061,.035),wet);
    diffuseColor.rgb*=1.+.16*ripple.z+(.22+.66*shore)*gravel.z;
   `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    vec2 slope=(.05*ripple.xy+.03*ripple.zw+.03*smallWave)*(1.-.65*shore);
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
    clearWater(shader)
  }
  return material
}
