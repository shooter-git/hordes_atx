import * as T from 'three'
import { baked } from './lighting'

// Segment-length coordinates preserve slab joints and a small bevel along
// raised curb edges. Lighting uses the same AO, sun and lamp atlases as roads.
export const concrete = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
baked(concrete)
const inject = concrete.onBeforeCompile
concrete.onBeforeCompile = function (s, r) {
  inject.call(this, s, r)
  s.vertexShader =
    'varying vec2 slab;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slab=uv;')
  s.fragmentShader =
    'varying vec2 slab;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 tile=vec2(slab.x*.54,slab.y*.66);
    vec2 edge=abs(fract(tile+.5)-.5);
    vec2 aa=max(vec2(.001),fwidth(tile));
    vec2 seam=1.-smoothstep(vec2(.004),vec2(.007)+aa*.6,edge);
    float grain=fract(sin(dot(floor(tile*43.),vec2(47.5,14.2)))*5543.21);
    float aging=fract(sin(dot(floor(tile),vec2(16.8,69.3)))*823.6);
    // Grass strips share the baked material and texture-coordinate channel
    // with the concrete. Use soft mowing bands in place of the slab joints.
    if(slab.y>20.){
      float blade=fract(sin(dot(floor(tile*87.),vec2(7.35,53.4)))*2492.73);
      float band=.075*sin(slab.x*1.45+slab.y*.61);
      float fine=1.-smoothstep(.018,.08,max(aa.x,aa.y));
      diffuseColor.rgb*=.91+band+.06*aging+((blade-.5)*.39+(grain-.5)*.31)*fine;
    }else{
    diffuseColor.rgb*=.84+.13*aging+.09*grain;
    diffuseColor.rgb*=1.-.31*max(seam.x,seam.y)*(1.-smoothstep(.018,.08,max(aa.x,aa.y)));
    }
  `
    )
}
