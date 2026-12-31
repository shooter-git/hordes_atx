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
    // Barton Springs tells its depth, a metre more than it is: pale over the
    // gravel, green over the weed, and blue where it is deep.
    if(streamPoint.w>.5){
      float deep=streamPoint.w-1.;
      vec4 broad=texture2D(streamWaves,flow/71.)-.502,patches=texture2D(streamWaves,flow/17.+ripple.xy*.03)-.502;
      vec4 stones=texture2D(streamWaves,flow/5.3+ripple.xy*.05,1.5)-.502;
      float weed=smoothstep(-.06,.2,broad.x+.7*patches.y+.25*stones.x),rock=smoothstep(.1,.34,broad.z+.6*patches.w+.3*stones.y);
      vec3 floor=mix(vec3(.21,.215,.15),vec3(.045,.085,.028),weed);
      floor=mix(floor,vec3(.36,.37,.29),rock*(1.-.6*weed))*(1.+.5*stones.z);
      vec3 through=exp(-deep*vec3(1.05,.3,.42));
      diffuseColor.rgb=floor*through+vec3(.003,.034,.027)*(1.-through.g)*1.3;
      shore=0.;wet=0.;
    }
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
        .replace(
          '#include <opaque_fragment>',
          `
    // Wide water between tall trees: they stand in it upside down, under the sky.
    if(streamPoint.w>.5){
      vec3 toward=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-toward,normal),viewMatrix);
      ray.y=abs(ray.y);
      float bearing=atan(ray.z,ray.x);
      float crowns=(.19+.07*sin(bearing*9.+streamPoint.x*.06)+.045*sin(bearing*23.-streamPoint.x*.11)+.02*sin(bearing*61.))*(.5+.65*abs(ray.z));
      float tree=1.-smoothstep(crowns-.03,crowns+.045,ray.y);
      vec3 seen=mix(clearSky(ray),hazeEdge*vec3(.075,.105,.04)*(.6+2.*ray.y),tree);
      float glancing=1.-max(0.,dot(toward,normal));
      outgoingLight=mix(outgoingLight,seen,.02+.9*glancing*glancing*glancing*glancing*glancing);
    }
    // Flat and cold to a thermal camera, like the lake.
    if(heatOn.x>0.){heat=heatFar(heatAir.x+.02+.1*(ripple.x+smallWave.y)+.07*shore,length(vViewPosition));sheer=1.;}
    #include <opaque_fragment>
   `
        )
    clearWater(shader)
  }
  return material
}
