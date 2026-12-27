import * as T from 'three'
import { baked } from './lighting'
import { grassFrom } from './slabRow'
import { fallenGlsl, finish, lawnGlsl, turf, weatherUniforms, weatherGlsl } from './weathering'

// Segment-length coordinates preserve slab joints and a small bevel along
// raised curb edges. Lighting uses the same AO, sun and lamp atlases as roads.
export const concrete = finish(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
baked(concrete)
const inject = concrete.onBeforeCompile
concrete.onBeforeCompile = function (s, r) {
  inject.call(this, s, r)
  Object.assign(s.uniforms, { ...weatherUniforms, turfMap: turf })
  s.vertexShader =
    'varying vec2 slab;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n slab=uv;')
  s.fragmentShader =
    'varying vec2 slab;\n' +
    weatherGlsl +
    lawnGlsl +
    fallenGlsl +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 tile=vec2(slab.x*.54,slab.y*.66);
    vec2 edge=abs(fract(tile+.5)-.5);
    vec2 aa=max(vec2(.001),fwidth(tile));
    vec2 seam=1.-smoothstep(vec2(.004),vec2(.007)+aa*.6,edge);
    float aging=fract(sin(dot(floor(tile),vec2(16.8,69.3)))*823.6);
    // Grass strips share the baked material and texture-coordinate channel
    // with the concrete.
    if(slab.y>${grassFrom.toFixed(1)}){
      diffuseColor.rgb=lawnAt(vLightUV*vec2(3600.,4650.)-vec2(2100.,1500.),diffuseColor.rgb);
    }else{
    // Broom-finished slabs: each poured on its own day, greyed by traffic,
    // with rust, gum and a hairline split here and there.
    vec2 walkSite=vLightUV*vec2(3600.,4650.)-vec2(2100.,1500.);
    vec3 fineGrit=vec3(.5,.5,.12);
    #ifdef FINE_DETAIL
    fineGrit=texture2D(weatherMap,walkSite/1.9).rgb;
    #endif
    vec3 soot=texture2D(weatherMap,walkSite.yx/9.3).rgb;
    float close=1.-smoothstep(.018,.08,max(aa.x,aa.y));
    float metre=max(fwidth(walkSite.x),fwidth(walkSite.y));
    diffuseColor.rgb*=vec3(1.05,1.,.93)*(.86+.13*aging+.34*(fineGrit.r-.5)+.42*(soot.g-.5)+.1*(fineGrit.g-.5));
    #ifdef FINE_DETAIL
    // The undersides of decks and stairs share the slabs' plan. Nothing is
    // dropped, trodden or split on those.
    float trodden=step(.3,dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),viewMatrix[1].xyz));
    vec2 spot=walkSite*2.3,home=floor(spot);
    float gum=step(.8,hashAt(home))*(1.-smoothstep(.03,.045+metre*2.,length(fract(spot)-.2-.6*vec2(hashAt(home+2.),hashAt(home+5.)))));
    diffuseColor.rgb*=1.-.3*trodden*gum*(1.-smoothstep(.02,.12,metre));
    float broken=step(.72,aging)*smoothstep(.9-metre*9.,.97,texture2D(weatherMap,walkSite/6.1).a)*(1.-smoothstep(.01,.06,metre));
    diffuseColor.rgb*=1.-.45*trodden*broken;
    #endif
    // Grit settles in the joints and darkens the edges beside them.
    vec2 beside=1.-smoothstep(vec2(.0),vec2(.05),edge);
    diffuseColor.rgb*=1.-.1*max(beside.x,beside.y)*(.4+soot.g);
    diffuseColor.rgb*=1.-.46*max(seam.x,seam.y)*close;
    #ifdef FINE_DETAIL
    vec4 leaf=fallen(walkSite,metre,.015+.2*smoothstep(.56,.72,soot.g));
    diffuseColor.rgb=mix(diffuseColor.rgb,leaf.rgb,trodden*leaf.a);
    #endif
    }
  `
    )
}
