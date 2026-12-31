import * as T from 'three'
import { wind } from './balloon'
import { heatGlsl, heatUniforms } from './heatShade'
import { skyUniforms } from './skyLight'

// Smoke standing over the town from fires nobody is putting out. Each column
// is a ribbon turned to the eye, drawn by the graphics card from a little
// noise; all of them are one draw. They stand where they stand on the map and
// lean with the wind that carries the balloon. None is ever in front of the
// Capitol: one that would be thins away.

/** Where they rise, on the map, and how big a fire it is. */
export const plumes = [
  { x: -700, z: -760, size: 1.25 },
  { x: 1010, z: 300, size: 1.15 },
  { x: -2150, z: 420, size: 0.95 },
  // At the end of Congress, looking south from the hill.
  { x: -930, z: 2560, size: 1.1 },
]
const capitol = { x: -48, z: 45 }
const steps = 18
/** Metres up to where one can no longer be told from the haze. */
export const height = 600
/** Half its width at a share of that height. */
export const girth = (up: number) => 16 + 150 * up ** 0.8

const vertex = `
attribute vec3 foot;attribute vec2 along;
uniform vec4 lean;uniform float shown[${plumes.length}];uniform float density;
varying vec2 vAt;varying float vUp,vShown,vSeed,vHaze;
void main(){
  float t=along.x,size=foot.y,up=t*t*.35+t*.65;
  int n=int(position.x);
  vShown=shown[n];vSeed=position.x*17.3;
  // Straight up from the heat, then over with the wind.
  float reach=pow(up,1.55);
  vec3 way=vec3(lean.x,0.,lean.y);
  float high=up*${height}.*size;
  vec3 at=vec3(foot.x,lean.w,foot.z)+vec3(0.,high-14.,0.)+way*reach*lean.z*size;
  vec3 rise=normalize(vec3(0.,1.,0.)+way*1.55*pow(max(up,.001),.55)*lean.z/${height}.);
  vec3 side=normalize(cross(rise,at-cameraPosition));
  float wide=(16.+150.*pow(up,.8))*size;
  at+=side*along.y*wide;
  vAt=vec2(along.y,log(1.+high/32.)*1.55);vUp=up;
  float far=distance(at,cameraPosition),thick=density*exp(-clamp(.5*(at.y+cameraPosition.y)-30.,0.,900.)/420.)*far;
  // However thick the haze, they are seen through it.
  vHaze=max(.55,exp(-thick*thick));
  gl_Position=vShown>.004?projectionMatrix*viewMatrix*vec4(at,1.):vec4(2.,2.,2.,1.);
}`
const fragment = `
uniform float time,dark;uniform vec3 hazeEdge,hazeZenith,hazeGlow,hazeSun;uniform vec2 toLight;
varying vec2 vAt;varying float vUp,vShown,vSeed,vHaze;
${heatGlsl}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float value(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float billow(vec2 p){float a=value(p),b=value(p*2.13+a*.9+4.7);
#ifdef FINE
  return .5*a+.29*b+.21*value(p*4.4+b*1.3);
#else
  return .62*a+.38*b;
#endif
}
void main(){
  // Billows swell as they climb: the pattern is even in the height's logarithm.
  vec2 p=vec2(vAt.x*1.25+vSeed,vAt.y*1.9-time*.085);
  float n=billow(p),m=billow(p+vec2(toLight.x*.16,-.2+toLight.y*.16));
  float edge=abs(vAt.x)*1.12,body=1.-edge-(.66-n)*1.25;
  float a=smoothstep(.0,.42,body)*mix(.96,.5,smoothstep(.1,.9,vUp))*smoothstep(1.,.58,vUp)*vShown;
  if(a<.006)discard;
  if(heatOn.x>0.){
    // To a thermal camera only the fire, and what has just left it, is there.
    float core=exp(-vUp*12.)*(.45+n)*(1.-.4*edge);
    a*=smoothstep(.04,.4,core);
    gl_FragColor=vec4(heatOut(.34+.9*core).rgb,a);
    return;
  }
  // Sooty where it leaves the fire, browner and thinner above, lit on one side.
  float shade=clamp(.5+(n-m)*2.4,0.,1.);
  vec3 soot=mix(vec3(.035,.032,.03),vec3(.15,.135,.122),smoothstep(.0,.8,vUp));
  vec3 c=soot*(hazeEdge*(.55+.8*shade)+hazeZenith*.5+hazeGlow*.35*shade);
  // At night the fire lights the foot of it from inside.
  float flick=.8+.2*value(vec2(time*2.3,vSeed))+.12*value(vec2(time*7.,vSeed+3.));
  float fire=exp(-vUp*17.)*(.35+1.1*n)*(1.-.55*edge);
  c+=vec3(1.,.3,.055)*fire*flick*dark*.85;
  c+=vec3(.5,.13,.03)*exp(-vUp*5.5)*shade*flick*dark*.2;
  c=mix(hazeEdge+hazeGlow*.2,c,vHaze);
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const bearing = (from: { x: number; z: number }, x: number, z: number) => Math.atan2(x - from.x, from.z - z)
/** How much of one shows from here, 0 to 1: none that crosses the Capitol. */
export function clearOfCapitol(eye: { x: number; z: number }, p: { x: number; z: number; size: number }, lean: { x: number; z: number; reach: number }) {
  const middle = bearing(eye, capitol.x, capitol.z)
  let least = Infinity,
    side = 0
  for (const up of [0, 0.25, 0.5, 0.75, 1]) {
    const k = up ** 1.55 * lean.reach * p.size,
      x = p.x + lean.x * k,
      z = p.z + lean.z * k,
      away = turn(bearing(eye, x, z) - middle),
      half = Math.atan2(girth(up) * p.size, Math.hypot(x - eye.x, z - eye.z))
    // From one side of it to the other between two heights is across it.
    if (side && Math.sign(away) !== side && Math.abs(away) < 1.6) return 0
    side = Math.sign(away)
    least = Math.min(least, Math.abs(away) - half)
  }
  return T.MathUtils.smoothstep(least, 0.05, 0.13)
}
/** Which way they lean at an hour, and how far over their tops are, in metres. */
export function leaning(hours: number) {
  const { toward, speed } = wind(70, hours)
  return { x: Math.sin(toward), z: -Math.cos(toward), reach: 90 + 34 * speed }
}

export class Plumes extends T.Mesh<T.BufferGeometry, T.ShaderMaterial> {
  private shown = plumes.map(() => 0)
  private started = false
  constructor() {
    const g = new T.BufferGeometry(),
      position: number[] = [],
      foot: number[] = [],
      along: number[] = [],
      index: number[] = []
    plumes.forEach(({ x, z, size }, n) => {
      for (let i = 0; i <= steps; i++)
        for (const s of [-1, 1]) {
          position.push(n, 0, 0)
          foot.push(x, size, z)
          along.push(i / steps, s)
        }
      const at = n * (steps + 1) * 2
      for (let i = 0; i < steps * 2; i += 2) index.push(at + i, at + i + 1, at + i + 3, at + i, at + i + 3, at + i + 2)
    })
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('foot', new T.Float32BufferAttribute(foot, 3))
    g.setAttribute('along', new T.Float32BufferAttribute(along, 2))
    g.setIndex(index)
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: {
        ...skyUniforms, ...heatUniforms, lean: { value: new T.Vector4() }, shown: { value: plumes.map(() => 0) }, density: { value: 0 },
        time: { value: 0 }, dark: { value: 0 }, toLight: { value: new T.Vector2() },
      },
    }))
    this.frustumCulled = false
    // Behind every other thing that lets light through.
    this.renderOrder = -2
  }
  update(eye: T.Camera, hours: number, night: number, fog: T.FogExp2, seconds: number, dt: number, amount: number, quality: number) {
    const u = this.material.uniforms,
      lean = leaning(hours)
    this.visible = amount > 0
    if (!this.visible) return
    if (quality >= 2 !== 'FINE' in (this.material.defines ??= {})) {
      if (quality >= 2) this.material.defines.FINE = ''
      else delete this.material.defines.FINE
      this.material.needsUpdate = true
    }
    plumes.forEach((p, i) => {
      const want = clearOfCapitol(eye.position, p, lean)
      this.shown[i] = this.started ? this.shown[i] + T.MathUtils.clamp(want - this.shown[i], -dt * 0.5, dt * 0.5) : want
      u.shown.value[i] = this.shown[i]
    })
    this.started = true
    u.lean.value.set(lean.x, lean.z, lean.reach, 20)
    u.time.value = seconds % 3600
    u.dark.value = night
    u.density.value = fog.density * 0.5
    // The side of the billows the light is on, across the view.
    const e = eye.matrixWorld.elements,
      s = skyUniforms.hazeSun.value
    u.toLight.value.set(Math.sign(e[0] * s[0] + e[2] * s[2]) || 1, 0.8)
  }
}
