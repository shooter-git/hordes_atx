import * as T from 'three'

// What everything looks like to a thermal camera (src/thermalView.ts, which
// sets the numbers here). Each material works its temperature out in its usual
// shader, behind a switch that all of them share, so that nothing has to be
// made when a camera comes on. The scale is that of src/thermal.ts: 0 a clear
// night sky, 1 a fire.

// Typed arrays, for the reason given in src/skyLight.ts.
const share = (n: number) => ({ value: new Float32Array(n) as unknown as number[] })
export const heatUniforms = {
  // Whether a camera is looking (-1: goggles, which see light), then paving, walls and roofs.
  heatOn: share(4),
  // Where the sun stood in the afternoon, and how much of it the walls still hold.
  heatSun: share(4),
  // The lake, how far bodies stand out, whether this is a room, and the street's level.
  heatAir: share(4),
}
/** How large one of the camera's squares is a metre off. */
export const heatDot = { value: 0 }

// A shader that also has to do on a page of its own, without `patchHeat`, asks
// whether there is HEAT.
export const heatGlsl = `
#ifndef HEAT
#define HEAT
uniform vec4 heatOn,heatSun,heatAir;
// Three steps of a ramp, one to a channel: ten bits of it in an ordinary
// picture, which still blends and blurs as the temperature itself would. The
// last channel holds nothing but what is hottest.
vec4 heatOut(float h){
  h=3.*clamp(h,0.,1.);
  return vec4(clamp(vec3(h,h-1.,h-2.),0.,1.),1.);
}
// A body so warm, 0 to 1, among what is round it.
float heatBody(float w){return mix(heatAir.z>.5?heatOn.z+.05:heatOn.y,.96,clamp(w*heatAir.y,0.,1.));}
float heatHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float heatGrain(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(heatHash(i),heatHash(i+vec3(1.,0.,0.)),f.x),mix(heatHash(i+vec3(0.,1.,0.)),heatHash(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(heatHash(i+vec3(0.,0.,1.)),heatHash(i+vec3(1.,0.,1.)),f.x),mix(heatHash(i+vec3(0.,1.,1.)),heatHash(i+1.),f.x),f.y),f.z);
}
// The air between takes a little of the difference with it.
float heatFar(float h,float far){return mix(h,.16,1.-exp(-far/1900.));}
// Glass: the air of the room behind it does not show. It is as cold as the
// night, one pane a little less than the next, and mirrors the sky.
float heatPane(float dice,vec3 n,vec3 view){
  mat3 back=mat3(viewMatrix);
  vec3 ray=normalize(-view)*back,r=reflect(ray,n*back);
  float edge=1.-abs(dot(ray,n*back));
  return heatFar(mix(heatOn.z-.02+.05*(dice-.5)+.02*step(.93,dice),r.y>0.?mix(.13,.02,min(1.,r.y*2.)):heatOn.y,.16+.6*edge*edge*edge),length(view));
}
// Earth and what grows on it are colder than paving.
float heatGround(vec3 tone,vec3 view,float green){
  vec3 at=cameraPosition-view*mat3(viewMatrix);
  float grain=heatGrain(at*.6)*.5+heatGrain(at*4.1)*.5-.5;
  return heatFar(heatOn.y-.025-.055*green+(.4-sqrt(dot(tone,vec3(.2126,.7152,.0722))))*.16+grain*.045,length(view));
}
// Nothing here may come near a body's warmth, or an empty street looks lived in.
// Whatever says nothing about itself: masonry, metal and paint, by its colour,
// the way it faces, how high it is and where the sun was.
float heatOf(vec3 tone,vec3 n,vec3 view,float metal){
  mat3 back=mat3(viewMatrix);
  vec3 w=n*back,ray=-view*back,at=cameraPosition+ray;
  float far=length(view),up=w.y,shade=sqrt(max(0.,dot(tone,vec3(.2126,.7152,.0722))));
  float grain=heatGrain(at*.9)*.6+heatGrain(at*3.7)*.4-.5;
  // Seen edge on, a surface mirrors what is behind it.
  float edge=1.-clamp(dot(n,view)/max(far,1e-3),0.,1.);edge*=edge*edge;
  if(heatAir.z>.5){
    // A room: warm air under the ceiling, a cold floor.
    float h=heatOn.z+.06-.045*up+(.4-shade)*.2+grain*.03;
    return mix(h,heatOn.z+.05,.5*edge+.4*metal);
  }
  // What faces the sky is a walk at the street's level and a roof above it.
  float h=mix(heatOn.z,mix(heatOn.w,heatOn.y-.01,exp(-max(0.,at.y-heatAir.w)/3.)),smoothstep(.3,.85,up));
  // The street warms what stands in it and what looks down on it.
  h+=.04*smoothstep(.2,.9,-up)+.02*(1.-abs(up))*exp(-max(0.,at.y-heatAir.w)/6.);
  h+=heatSun.w*max(0.,dot(w,heatSun.xyz))*(1.2-shade);
  h+=min(.02,(.42-shade)*.1)+grain*.035;
  vec3 r=reflect(ray/max(far,1e-3),w);
  h=mix(h,r.y>0.?mix(.13,.02,min(1.,r.y*2.)):heatOn.y,min(.75,.45*edge+.6*metal));
  return heatFar(h,far);
}
#endif
`

let patched = false
/** Give every built-in material its temperature. Call before the first draw. */
export function patchHeat() {
  if (patched) return
  patched = true
  const chunk = T.ShaderChunk as Record<string, string>
  // The very first and the very last thing in all of them. A shader with more
  // to say sets `heat`, or adds to what the rest works out in `warmer`. What
  // light goes through heat does not, but for holes in a picture (`sheer`).
  chunk.dithering_pars_fragment += heatGlsl + 'float heat=-1.,warmer=0.,sheer=-1.;\n'
  chunk.dithering_fragment += `
#ifdef OPAQUE
// Less than nothing is a pair of night vision goggles (src/nightView.ts), told
// by alpha what is no lamp however light it is: a body, and what lies flat,
// such as road paint right under a street lamp. They are focused on the
// street: what is held within 1.2 m of the eye is a blur.
if(heatOn.x<0.&&heat>=0.)gl_FragColor.a=.9;
#if defined(LAMBERT)||defined(STANDARD)||defined(PHONG)
if(heatOn.x<0.&&abs(dot(normal,viewMatrix[1].xyz))>.9)gl_FragColor.a=.9;
#endif
#if defined(HELD)||defined(GRIPPED)
if(heatOn.x<0.&&dot(vViewPosition,vViewPosition)<1.5)gl_FragColor.a=0.;
#endif
#endif
if(heatOn.x>0.){
#if defined(OPAQUE)||defined(ALPHA_TO_COVERAGE)||defined(LAMBERT)||defined(STANDARD)||defined(PHONG)
  float cover=gl_FragColor.a;
  if(heat<0.){
  #ifdef STANDARD
    heat=heatOf(diffuseColor.rgb,normal,vViewPosition,metalnessFactor);
  #elif defined(LAMBERT)||defined(PHONG)
    heat=heatOf(diffuseColor.rgb,normal,vViewPosition,0.);
  #else
    // A lamp, a sign, a dial: a little warmer than what it hangs on.
    heat=heatOn.z+.01+.04*sqrt(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)));
  #endif
  }
  gl_FragColor=heatOut(heat+warmer);
  #ifdef ALPHA_TO_COVERAGE
  gl_FragColor.a=cover;
  #elif !defined(OPAQUE)
    #ifdef USE_MAP
  if(sheer<0.)sheer=diffuseColor.a;
    #endif
  if(sheer>=0.){
    gl_FragColor.a=sheer;
    #ifdef PREMULTIPLIED_ALPHA
    gl_FragColor.rgb*=sheer;
    #endif
  }
  #endif
#else
  // A shaft or a pool of light is nothing at all.
  gl_FragColor=vec4(0.);
#endif
}
`
  for (const lib of Object.values(T.ShaderLib) as { uniforms?: Record<string, unknown> }[])
    if (lib.uniforms) Object.assign(lib.uniforms, heatUniforms)
}
