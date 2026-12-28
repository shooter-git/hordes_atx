import { Vector2 } from 'three'

// Fresh blood on what the player wears and holds. It comes and goes with
// src/nerves.ts: x is how much there is, y how wet it still is.

/** The player's own gloves and sleeves. */
export const soiled = { value: new Vector2() }
/** The thing in the player's hands, and everything nobody holds. */
export const spilled = { value: new Vector2() }
export const clean = { value: new Vector2() }
/** How much of the sky's own sheen is left on gloves, 0 to 1: without it they would shine in a dark street. */
export const sheen = { value: 1 }

// Runs and blots over a surface, and drops thrown clear of them. In millimetres.
export const spatter = /* glsl */ `
float bloodHash(vec3 c){ c=fract(c*vec3(.1031,.1131,.0973)); c+=dot(c,c.yzx+33.33); return fract((c.x+c.y)*c.z); }
float bloodNoise(vec3 q){
  vec3 i=floor(q),f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(mix(bloodHash(i),bloodHash(i+vec3(1.,0.,0.)),f.x),mix(bloodHash(i+vec3(0.,1.,0.)),bloodHash(i+vec3(1.,1.,0.)),f.x),f.y),
    mix(mix(bloodHash(i+vec3(0.,0.,1.)),bloodHash(i+vec3(1.,0.,1.)),f.x),mix(bloodHash(i+vec3(0.,1.,1.)),bloodHash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);
}
float splashed(vec3 q,float much){
  float blots=bloodNoise(q*.042+3.)*.62+bloodNoise(q*.115+9.)*.38;
  float line=mix(.84,.5,clamp(much,0.,1.));
  float cover=smoothstep(line,line+.045,blots+.09*(bloodNoise(q*.55)-.5));
  vec3 cell=floor(q/8.);
  float size=bloodHash(cell+17.);
  vec3 at=(cell+.5+.55*(vec3(bloodHash(cell+5.),bloodHash(cell+11.),bloodHash(cell+23.))-.5))*8.;
  float drop=(1.-smoothstep(.7+2.*size*size,1.3+2.2*size*size,length(q-at)))*step(1.-.62*clamp(much,0.,1.),bloodHash(cell+31.));
  return max(cover,drop);
}
`
