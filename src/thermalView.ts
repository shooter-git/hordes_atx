import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { handheld } from './device'
import { heatDot, heatUniforms } from './heatShade'
import { sunlight } from './skyLight'
import { surroundings } from './thermal'

// The picture of a thermal camera. The street is drawn once, small, as
// temperatures (src/heatShade.ts), in place of the normal picture; one pass
// over the screen makes a sensor's picture of that.

/** The camera on the Grackle's nose, or the one in the hands, and which way round its greys go. */
export type Seeing = { kind: 'aircraft' | 'imager'; black: boolean }

/**
 * Rows of the picture, how many squares it is wide at least, and how much of
 * the sensor's noise there is. The imager's screen shows the middle of it:
 * about 225 rows of 300, on a wide window and on an upright phone.
 */
export const sensors = { aircraft: { rows: 480, across: 0, noise: 0.6 }, imager: { rows: 288, across: 334, noise: 1 } }
/** New pictures a second. */
export const rate = 30
/** Seconds from black to a clear picture once it is on: noise first, and then the street out of it. */
export const waking = 0.24

const afternoon = sunlight(16)
/** The city's temperatures for a picture, or no camera at all. */
export function setHeat(on: boolean, hour = 0, wet = 0, inside = false, level = 0) {
  heatUniforms.heatOn.value[0] = +on
  if (!on) return
  const { street, wall, roof, lake, contrast } = surroundings(hour, wet),
    // Walls that had the sun are warm until midnight or so.
    since = (((hour - 16) % 24) + 24) % 24,
    held = since < 12 ? Math.exp(-since / 5) : Math.max(0, sunlight(hour % 24).y)
  ;[street, wall, roof].forEach((v, i) => (heatUniforms.heatOn.value[i + 1] = v))
  const sun = since < 12 ? afternoon : sunlight(hour % 24)
  sun.toArray(heatUniforms.heatSun.value)
  heatUniforms.heatSun.value[3] = 0.1 * held * (1 - 0.6 * wet)
  ;[lake, contrast, +inside, level].forEach((v, i) => (heatUniforms.heatAir.value[i] = v))
}
/**
 * What the gain takes for the middle of a picture at the least: a little over
 * the paving, or the walls of a room. A black sky would otherwise draw a warm
 * road up into the colours of a body.
 */
function middle() {
  const [, street, wall] = heatUniforms.heatOn.value
  return 1.12 * (heatUniforms.heatAir.value[2] ? wall : street)
}

const fragment = `
uniform sampler2D heat;
uniform vec4 size; // of the sensor's picture, and one over it
uniform vec4 look; // its noise, black for hot, a number of its own for each picture, and how awake it is
uniform float least; // of the gain's middle
varying vec2 v;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float warm(vec3 c){return (c.r+c.g+c.b)/3.;}
// Four taps that make one smooth surface of the sensor's squares.
vec3 smoothed(vec2 uv){
  vec2 p=uv*size.xy-.5,f=fract(p),i=p-f;
  vec2 a=(1.-f)*(1.-f)*(1.-f)/6.,d=f*f*f/6.,b=2./3.-.5*f*f*(2.-f),c=1.-a-b-d;
  vec2 g=a+b,h=c+d,l=(i-.5+b/g)*size.zw,r=(i+1.5+d/h)*size.zw;
  return (textureLod(heat,vec2(l.x,l.y),0.).rgb*g.x+textureLod(heat,vec2(r.x,l.y),0.).rgb*h.x)*g.y+
    (textureLod(heat,vec2(l.x,r.y),0.).rgb*g.x+textureLod(heat,vec2(r.x,r.y),0.).rgb*h.x)*h.y;
}
// Black sky, slate streets, then what lives: bone, amber, white.
vec3 whiteHot(float t){
  vec3 c=mix(vec3(0.),vec3(.016,.024,.036),smoothstep(0.,.08,t));
  c=mix(c,vec3(.105,.135,.172),smoothstep(.06,.2,t));
  c=mix(c,vec3(.235,.285,.34),smoothstep(.17,.33,t));
  c=mix(c,vec3(.43,.475,.515),smoothstep(.3,.43,t));
  c=mix(c,vec3(.64,.62,.57),smoothstep(.41,.54,t));
  c=mix(c,vec3(.86,.63,.36),smoothstep(.5,.65,t));
  c=mix(c,vec3(.98,.68,.31),smoothstep(.62,.76,t));
  c=mix(c,vec3(1.,.83,.53),smoothstep(.75,.87,t));
  return mix(c,vec3(1.,.985,.94),smoothstep(.85,.98,t));
}
vec3 blackHot(float t){
  vec3 c=mix(vec3(.78,.81,.82),vec3(.6,.64,.66),smoothstep(0.,.2,t));
  c=mix(c,vec3(.38,.42,.45),smoothstep(.17,.38,t));
  c=mix(c,vec3(.2,.215,.23),smoothstep(.36,.5,t));
  return mix(c,vec3(.012,.008,.006),smoothstep(.47,.88,t));
}
void main(){
  vec3 c=smoothed(v);
  float h=warm(c),near=warm(textureLod(heat,v,2.6).rgb),wide=warm(textureLod(heat,v,4.6).rgb),all=warm(textureLod(heat,v,16.).rgb);
  // The gain follows the whole picture a little, and small differences are
  // drawn out against what is round them, as such cameras do.
  float mid=clamp(all,least,.34),t=h<mid?.32*pow(h/mid,1.45):.32+.68*(h-mid)/(1.-mid);
  float d=h-near,e=h-wide;
  t+=1.1*d/(1.+18.*abs(d))+.9*e/(1.+9.*abs(e));
  // What is hot bleeds into the glass.
  vec3 low=textureLod(heat,v,2.3).rgb,far=textureLod(heat,v,4.3).rgb;
  float bloom=.5*low.b+.9*far.b;
  // Every sensor's square has its own noise, and every column its own error.
  vec2 cell=floor(v*size.xy);
  float grain=hash(cell+look.z*vec2(37.,17.))+hash(cell+look.z*vec2(11.,53.)+91.)-1.;
  float noise=.03*grain+.012*(hash(vec2(cell.x,7.))-.5)+.012*(hash(vec2(cell.y,look.z))-.5);
  // Just switched on, it has more noise than picture.
  float up=smoothstep(.15,.9,look.w);
  t=clamp(mix(look.y>.5?.55:.16,t,up)+noise*(look.x+4.*(1.-up)),0.,1.);
  bloom*=up;
  vec3 o=look.y>.5?blackHot(t+.25*bloom):whiteHot(t)+bloom*vec3(.62,.3,.09)*(1.-.6*t);
  // Rows, only just, and the lens darkens to its corners.
  float row=abs(fract(v.y*size.y)-.5)*2.;
  o*=1.-.05*row*row;
  vec2 q=v-.5;
  o*=(1.-.75*dot(q,q))*smoothstep(0.,.35,look.w);
  gl_FragColor=vec4(o,1.);
}`

export class ThermalView {
  private target?: T.WebGLRenderTarget
  private direct = false
  private screen = new T.Vector2()
  private drawn = -Infinity
  private since = 0
  private last = ''
  private was = new T.Color()
  readonly quad = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: { heat: { value: null }, size: { value: new T.Vector4() }, look: { value: new T.Vector4() }, least: { value: 0 } },
      vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
    })
  )
  // A material keeps one program for what is drawn straight to the screen and
  // one for what the composer draws. The target has to look like the one that
  // is in use, or switching on would make every shader again.
  private aim(direct: boolean, width: number, height: number) {
    if (this.target && this.direct !== direct) this.release()
    this.direct = direct
    this.target ??= Object.assign(
      new T.WebGLRenderTarget(1, 1, {
        type: T.UnsignedByteType,
        colorSpace: direct ? T.SRGBColorSpace : T.NoColorSpace,
        // As the numbers they are, whatever the shader is told.
        internalFormat: 'RGBA8',
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
        // Bodies far off are a square or two high.
        samples: handheld ? 0 : 4,
      }),
      { isXRRenderTarget: direct }
    )
    this.target.setSize(width, height)
    return this.target
  }
  /**
   * Draws the scene as this camera sees it. `now` in seconds: between two of
   * its pictures the screen keeps the last.
   */
  render(r: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, seeing: Seeing, now: number, direct: boolean) {
    const { rows, across, noise } = sensors[seeing.kind],
      { x, y } = r.getDrawingBufferSize(this.screen),
      height = Math.min(Math.max(rows, Math.round((across * y) / x)), y),
      width = Math.max(1, Math.round((height * x) / y)),
      key = [x, y, seeing.kind, seeing.black].join()
    // A little early will do, or a screen of 60 would sometimes wait for its third.
    if (key === this.last && now >= this.drawn && now - this.drawn < 0.85 / rate) return false
    if (!this.on) this.since = now
    this.last = key
    this.drawn = now
    const target = this.aim(direct, width, height),
      { autoUpdate } = r.shadowMap,
      { autoClear } = r,
      alpha = r.getClearAlpha(),
      { background } = scene,
      u = (this.quad.material as T.ShaderMaterial).uniforms
    heatDot.value = (2 * Math.tan((camera.fov * Math.PI) / 360)) / height
    r.getClearColor(this.was)
    // Shadows fall where they fell: nothing that casts one is drawn.
    r.shadowMap.autoUpdate = false
    r.autoClear = false
    scene.background = null
    r.setRenderTarget(target)
    r.setClearColor(0x000000, 1)
    r.clear()
    r.render(scene, camera)
    r.setRenderTarget(null)
    r.setClearColor(this.was, alpha)
    u.heat.value = target.texture
    u.size.value.set(width, height, 1 / width, 1 / height)
    u.look.value.set(noise, +seeing.black, Math.floor(now * rate) % 997, Math.min(1, (now - this.since) / waking))
    u.least.value = middle()
    this.quad.render(r)
    scene.background = background
    r.autoClear = autoClear
    r.shadowMap.autoUpdate = autoUpdate
    return true
  }
  get on() {
    return !!this.target
  }
  /** Gives the memory back. */
  release() {
    this.target?.dispose()
    this.target = undefined
    this.last = ''
    ;(this.quad.material as T.ShaderMaterial).uniforms.heat.value = null
  }
}
