import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { handheld } from './device'
import { heatUniforms } from './heatShade'
import { arms, type Player, type Sfx } from './sim'
import { skyUniforms } from './skyLight'

// The picture in the night vision goggles, and what a bare eye makes of the
// dark. The street is drawn once more brightly lit than it is, before the film
// curve: past it a black coat in a blackout is nothing at all, and nothing done
// to the finished picture would bring it back. Four small passes make an image
// tube's picture of that: green, round, grainy, lamps with a disc about them.

const { clamp, smoothstep } = T.MathUtils
const luma = (c: T.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b

// The film curve of three.js (ACESFilmicToneMapping).
const fit = (v: number) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081)
/** A colour of the scene as the screen shows it at an exposure, for what is mixed in after the film curve. */
export function filmed(c: T.Color, exposure: number) {
  const mix = (m: number[]) => c.setRGB(m[0] * c.r + m[1] * c.g + m[2] * c.b, m[3] * c.r + m[4] * c.g + m[5] * c.b, m[6] * c.r + m[7] * c.g + m[8] * c.b)
  c.multiplyScalar(exposure / 0.6)
  mix([0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777])
  c.setRGB(fit(c.r), fit(c.g), fit(c.b))
  mix([1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602])
  return c.setRGB(clamp(c.r, 0, 1), clamp(c.g, 0, 1), clamp(c.b, 0, 1)).convertLinearToSRGB()
}

/** The light there is where the eye is, from the scene's own: `deck` how deep in a parking deck, whose lamps give `lamps`. */
export const lightAt = (hemi: T.HemisphereLight, sun: T.DirectionalLight, deck = 0, lamps = 0) =>
  (hemi.intensity * (luma(hemi.color) + luma(hemi.groundColor)) * 0.5 + sun.intensity * luma(sun.color) * 0.3) * (1 - 0.86 * deck) + 0.93 * deck * lamps

/** How far the tubes turn the light up. `lit`: how much of it comes from lamps nearby, 0 to 1. */
export const gainOf = (light: number, lit: number) => clamp(3.1 / Math.max(light, 1e-3), 1.4, 24) * (1 - 0.55 * lit)
/** How much of the picture is lost in too much light, 0 to 1. `fog`: per metre, at the eye. */
export const washOf = (light: number, lit: number, inside: boolean, fog = 0) =>
  Math.min(1, smoothstep(light, 0.45, 1.6) + (inside ? 0 : 0.55 * lit) + 0.35 * Math.min(1, fog * 20))

/** Whether anything in this frame blinds eyes in the dark: a shot of one's own that has a flash, or a blast within 25 m. */
export const dazzling = (events: Sfx[], p: Player) =>
  events.some((e) => {
    if (e.type === 'blast' || (e.type === 'ignite' && e.name === 'thermite')) return Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < 25
    if (e.id !== p.id || (e.type !== 'shot' && e.type !== 'flame')) return false
    const w = arms(e.name)
    return e.type === 'flame' || (!!w && (['shot', 'scope', 'spread'].includes(w.kind) || (w.kind === 'blast' && !!w.reload)))
  })

/**
 * What a shot does to eyes in the dark. Whatever repeats within `hold` seconds
 * only keeps it going, so no weapon can make the picture change more than once
 * in a second, and it always goes down, never up.
 */
export class Dazzle {
  static readonly hold = 0.35
  private left = 0
  /** 0 to 1, for the goggles: there in a moment, gone in a second or two. */
  shock = 0
  get on() {
    return this.left > 0
  }
  update(bang: boolean, dt: number) {
    this.left = bang ? Dazzle.hold : Math.max(0, this.left - dt)
    this.shock = this.on ? Math.min(1, this.shock + dt / 0.08) : this.shock * Math.exp(-dt / 0.9)
    if (this.shock < 0.004) this.shock = 0
  }
}

/** Eyes that get used to the dark while no lamp is on. A lamp or a shot spoils that at once. */
export class DarkEyes {
  private far = 0
  /** 0 to 1, in steps, or a phone's kept picture of the street would be drawn anew in every frame. */
  keen = 0
  /** least: how much of it a shot leaves. */
  update(dark: boolean, dazzled: boolean, dt: number, least = 0.17) {
    const to = dark ? (dazzled ? least : 1) : 0
    // Eyes that had not got that far yet are not helped by a shot.
    if (!(dazzled && dark && this.far < to)) this.far += (to - this.far) * (1 - Math.exp(-dt / (to > this.far ? 2.6 : 0.13)))
    this.keen = Math.round(24 * this.far) / 24
  }
  /** At once, for a picture. */
  set(far: number) {
    this.far = this.keen = far
  }
  /**
   * What they make of the light, times. `dark`: how much of the daylight is gone; `power`: of the grid; `high`: what the scene does already from high up.
   * Enough for shapes: at three times a street in a blackout showed more than it does with the lamp, and the goggles were hardly missed.
   */
  wide(dark: number, power: number, high = 1) {
    return Math.max(1, (1 + dark * (1.3 - 0.8 * power)) / high) ** this.keen
  }
}

/** Seconds: a hand to the brow, black while the tubes come down, and the picture coming up; the way back closes and is black. */
export const lids = { hand: 0.16, black: 0.15, up: 0.25, close: 0.08, off: 0.1 }
/** The goggles coming down over the eyes and going up again. Asked again halfway, they turn round where they are. */
export class Lids {
  // 0 to 1 the hand, to 2 black, to 3 the picture coming up.
  private at = 0
  update(down: boolean, dt: number) {
    while (dt > 0) {
      const k = down ? Math.floor(this.at) : Math.ceil(this.at) - 1
      if (k < 0 || k > 2) return
      const takes = down ? [lids.hand, lids.black, lids.up][k] : [0, lids.off, lids.close][k],
        left = (down ? k + 1 - this.at : this.at - k) * takes,
        step = Math.min(dt, left)
      this.at = step === left ? (down ? k + 1 : k) : this.at + ((down ? 1 : -1) * step) / takes
      dt -= step
    }
  }
  /** At once: somebody goes down, or a picture is taken. */
  set(down: boolean) {
    this.at = down ? 3 : 0
  }
  /** Whether the eye is behind the tubes, black or not. */
  get shut() {
    return this.at > 1
  }
  get open() {
    return smoothstep(this.at, 2, 3)
  }
}

/** The tube's picture: its share of the screen's height, or of its width; through a scope; and its rows at High. */
export const disc = { tall: 0.84, wide: 0.98, scope: 0.9, rows: 720 }
/** How far across a lamp's disc is, to its edge, in degrees: the same near and far, as in a real tube. */
const halo = 1.25

// Shared by the passes. `grade` is 0 where the picture already is as the
// screen shows it.
const common = `
uniform float grade;
vec3 seen(vec3 c){
  if(grade<=0.)return c;
  c=min(c,vec3(64.))*grade/.6;
  c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;
  c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);
  c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
  return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
}
// Red counts for more than it does to an eye, blue for next to nothing, and leaves shine.
float tube(vec3 c){
  float leaf=max(0.,c.g-max(c.r,c.b))/(c.r+c.g+c.b+.04);
  return min(1.,dot(c,vec3(.5,.42,.08))*(1.+1.1*smoothstep(.03,.14,leaf)));
}
// Alpha is 0 for what is held near, 0.9 for a body, which is never a lamp, and else 1.
float close(float a){return clamp(1.-a/.9,0.,1.);}
`
// A quarter as wide and high: red the light, green what is a lamp, blue what is
// held close. Every pixel of the sixteen is read, or a far lamp would twinkle.
const quarter = `
uniform sampler2D view;uniform float bulb;
${common}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy)*4,edge=textureSize(view,0)-1;float s=0.,lamp=0.,near=0.;
  for(int i=0;i<16;i++){
    vec4 t=texelFetch(view,min(at+ivec2(i%4,i/4),edge),0);vec3 c=seen(t.rgb);
    s+=tube(c);near+=close(t.a);lamp+=smoothstep(bulb-.01,bulb+.025,dot(c,vec3(.4,.45,.15)))*smoothstep(.92,.98,t.a);
  }
  // Six pixels make a whole lamp. A star is one or two, and gets no disc.
  gl_FragColor=vec4(s/16.,clamp((lamp-2.)*.25,0.,1.),near/16.,1.);
}`
// What reaches further than its own place. Red: the disc about a lamp. The tube
// is focused on the street, so what is held close is a blur that runs over what
// lies behind it: green all the light about here, blue the light of what is
// close, alpha how much of the view that takes.
const spread = `
uniform sampler2D small;
uniform vec2 far; // how wide a disc and a blur are, in texels
void main(){
  vec2 at=gl_FragCoord.xy,px=1./vec2(textureSize(small,0));float disc=0.,n=0.;vec3 sum=vec3(0.);
  // Wider than the taps are apart, as through a scope, and it reads them coarser.
  float coarse=max(0.,log2(far.x/3.5));
  for(int i=0;i<49;i++){
    vec2 o=vec2(float(i%7),float(i/7))/3.-1.;float r=length(o);
    disc=max(disc,textureLod(small,(at+o*far.x)*px,coarse).g*(1.-smoothstep(.3,1.04,r)));
    float w=1.-smoothstep(.8,1.1,r);vec3 t=textureLod(small,(at+o*far.y)*px,0.).rgb;
    sum+=w*vec3(t.r,t.r*t.b,t.b);n+=w;
  }
  gl_FragColor=vec4(disc,sum/n);
}`
// Two texels that remember how light the picture was, and how much of it was
// lamps: the left one follows at once, the right one slowly. Each number takes
// two channels, or steps too small for one of them would be lost and it would
// stop short.
const memory = `
uniform sampler2D small,held;uniform vec2 rate;uniform float glare;
void main(){
  float g=0.;
  for(int i=0;i<49;i++)g+=textureLod(small,(vec2(float(i%7),float(i/7))+.5)/7.,5.).g;
  vec4 was=texelFetch(held,ivec2(gl_FragCoord.xy),0);
  vec2 now=vec2(textureLod(small,vec2(.5),16.).r,min(1.,glare*g/49.));
  now=clamp(mix(was.rg+was.ba/255.,now,gl_FragCoord.x<1.?rate.x:rate.y),0.,1.)*255.;
  gl_FragColor=vec4(floor(now)/255.,fract(now));
}`
const green = `
uniform sampler2D view,small,wide,held;
uniform vec3 square; // its lower left corner on the screen, and its side
uniform float bright,open;
uniform vec4 look; // grain, shock, wash, and a number of its own for each grain
${common}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 at=(gl_FragCoord.xy-square.xy)/square.z,q=at-.5;float r=2.*length(q);
  if(r>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
  vec4 t=texture2D(view,at),w=texture2D(wide,at);
  float s=tube(seen(t.rgb)),own=close(t.a),over=smoothstep(.04,.9,w.a);
  s=mix(mix(s,(w.g-w.b)/max(.04,1.-w.a),own),min(.6,w.b/max(.02,w.a)),over);
  vec4 a=texelFetch(held,ivec2(0),0),b=texelFetch(held,ivec2(1,0),0);
  vec2 quick=a.rg+a.ba/255.,slow=b.rg+b.ba/255.;
  float mean=max(quick.r,slow.r),wash=min(.85,look.z+min(.4,slow.g));
  float g=clamp(.4/max(mean,.01),.45,.8)*(1.-.42*look.y);
  // The screen of a tube is hard: twice the light is more than twice as bright.
  float o=.36*pow(s*g/.36,1.4)+.42*w.r+.1*textureLod(small,at,5.).r*smoothstep(.3,.6,mean);
  // Grain of two sizes, and here and there a spark.
  vec2 cell=floor(at*560.),clump=floor(at*250.);
  float n=hash(cell+look.w*vec2(37.,17.))+.6*hash(clump+look.w*vec2(11.,53.)+91.)-.8;
  o+=look.x*(n*(.12+.1*(1.-smoothstep(.12,.42,mean)))*sqrt(clamp(o,.03,1.))+.16*step(.9994,hash(cell+look.w*vec2(23.,71.)+7.)));
  o=clamp(mix(o,.62+.2*o,wash),0.,1.);
  vec3 c=mix(vec3(.004,.012,.007),vec3(.035,.15,.05),smoothstep(0.,.25,o));
  c=mix(c,vec3(.17,.5,.18),smoothstep(.2,.58,o));
  c=mix(c,vec3(.42,.78,.38),smoothstep(.52,.82,o));
  c=mix(c,vec3(.72,.95,.62),smoothstep(.78,1.,o));
  float rim=min(1.,r/(.7+.3*open));
  gl_FragColor=vec4(c*bright*open*(1.-.28*rim*rim*rim*rim)*(1.-smoothstep(.965,1.,rim)),1.);
}`

const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform>) =>
  new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
      blending: T.NoBlending,
      depthTest: false,
      depthWrite: false,
    })
  )
const plate = (width: number, height: number, mipmaps = false, smooth = mipmaps) =>
  new T.WebGLRenderTarget(width, height, {
    type: T.UnsignedByteType,
    colorSpace: T.NoColorSpace,
    internalFormat: 'RGBA8',
    generateMipmaps: mipmaps,
    minFilter: mipmaps ? T.LinearMipmapLinearFilter : smooth ? T.LinearFilter : T.NearestFilter,
    magFilter: smooth ? T.LinearFilter : T.NearestFilter,
    depthBuffer: false,
  })

export type Through = {
  /** What the picture is graded at without them. */
  exposure: number
  /** The Brightness setting's share of the picture. */
  bright: number
  /** What goes into the haze at Low and Medium, where it is mixed in after the film curve. */
  haze: T.Color
  /** 1, or less for whoever asked for less movement. */
  calm: number
  /** How far the blur of what is held reaches, as a share of the picture. */
  soft: number
  now: number
  dt: number
  /** Whether materials grade into the target themselves, as they do for the screen. */
  direct: boolean
}

export class NightView {
  readonly dazzle = new Dazzle()
  readonly lids = new Lids()
  /** The eye behind the tube: it sees the square of the screen that the picture fills. */
  readonly tube = new T.PerspectiveCamera(60, 1)
  /** Rows the whole height of the screen would have at the picture's own scale, for what is drawn as points and lines. */
  lines = 1
  /** How far the light is turned up, and how much of the picture is lost in too much of it. */
  gain = 0
  wash = 0
  private lit = 0
  private side = 0
  private rows = 0
  private corner = new T.Vector2()
  private view?: T.WebGLRenderTarget
  private small?: T.WebGLRenderTarget
  private wide?: T.WebGLRenderTarget
  private held: T.WebGLRenderTarget[] = []
  private direct = false
  private fresh = true
  private screen = new T.Vector2()
  private was = new T.Color()
  private haze = new T.Color()
  private uniforms = {
    view: { value: null as T.Texture | null },
    small: { value: null as T.Texture | null },
    held: { value: null as T.Texture | null },
    grade: { value: 0 },
    // How light a lamp is at least. In a blackout road paint and pale shirts
    // in one's own beam come near it; among street lamps a lit window counts.
    bulb: { value: 0.97 },
    rate: { value: new T.Vector2(1, 1) },
    glare: { value: 20 },
    square: { value: new T.Vector3() },
    wide: { value: null as T.Texture | null },
    far: { value: new T.Vector2() },
    look: { value: new T.Vector4() },
    bright: { value: 1 },
    open: { value: 1 },
  }
  private quads = (({ view, small, wide, far, held, grade, bulb, rate, glare, square, look, bright, open }) => ({
    quarter: pass(quarter, { view, grade, bulb }),
    spread: pass(spread, { small, far }),
    memory: pass(memory, { small, held, rate, glare }),
    green: pass(green, { view, small, wide, held, grade, square, look, bright, open }),
  }))(this.uniforms)

  /**
   * Once a frame, with the goggles over the eyes or not. Says whether the
   * picture is theirs, if only black yet.
   */
  wear(down: boolean, bang: boolean, dt: number) {
    this.lids.update(down, dt)
    this.dazzle.update(bang, dt)
    if (!this.lids.shut) this.gain = 0
    return this.lids.shut
  }
  /** Follows the light where the eye is. `close`: what more is lost, for a lamp or a flame right before them. */
  adjust(light: number, lit: number, inside: boolean, fog: number, dt: number, close = 0) {
    const gain = gainOf(light, lit),
      wash = Math.min(1, washOf(light, lit, inside, fog) + close),
      // At once while nothing is to be seen.
      k = this.gain && this.lids.open ? 1 - Math.exp(-dt / 0.5) : 1
    this.gain += (gain - this.gain) * k
    this.wash += (wash - this.wash) * k
    this.lit = lit
  }
  /** Sets the tube before the eye, and how fine its picture is. */
  aim(r: T.WebGLRenderer, eye: T.PerspectiveCamera, quality: number, scoped: boolean) {
    const { x, y } = r.getDrawingBufferSize(this.screen),
      { tube } = this
    // By fours, for the small picture.
    this.side = 4 * Math.floor(Math.min((scoped ? disc.scope : disc.tall) * y, disc.wide * x) / 4)
    this.rows = quality < 2 ? this.side : Math.min(disc.rows, this.side)
    this.lines = (y * this.rows) / this.side
    this.corner.set(Math.floor((x - this.side) / 2), Math.floor((y - this.side) / 2))
    tube.position.copy(eye.position)
    tube.quaternion.copy(eye.quaternion)
    tube.near = eye.near
    tube.far = eye.far
    tube.fov = (360 / Math.PI) * Math.atan((Math.tan((eye.fov * Math.PI) / 360) * this.side) / y)
    tube.updateProjectionMatrix()
    tube.updateMatrixWorld()
    return tube
  }
  // A material keeps one program for what is drawn straight to the screen and
  // one for what the composer draws, as in src/thermalView.ts.
  private targets(direct: boolean, rows: number) {
    if (this.view && this.direct !== direct) this.release()
    this.direct = direct
    if (!this.view) {
      this.view = Object.assign(
        new T.WebGLRenderTarget(rows, rows, {
          type: direct ? T.UnsignedByteType : T.HalfFloatType,
          colorSpace: direct ? T.SRGBColorSpace : T.NoColorSpace,
          // As the numbers they are, whatever the shader is told.
          internalFormat: direct ? 'RGBA8' : null,
          samples: direct || handheld ? 0 : 4,
        }),
        { isXRRenderTarget: direct }
      )
      this.small = plate(rows / 4, rows / 4, true)
      this.wide = plate(rows / 4, rows / 4, false, true)
      this.held = [plate(2, 1), plate(2, 1)]
      this.fresh = true
    }
    this.view.setSize(rows, rows)
    this.small!.setSize(rows / 4, rows / 4)
    this.wide!.setSize(rows / 4, rows / 4)
    this.uniforms.view.value = this.view.texture
    this.uniforms.small.value = this.small!.texture
    this.uniforms.wide.value = this.wide!.texture
    return this.view
  }
  render(r: T.WebGLRenderer, scene: T.Scene, { exposure, bright, haze, calm, soft, now, dt, direct }: Through) {
    const view = this.targets(direct, this.rows),
      u = this.uniforms,
      { autoClear, toneMappingExposure } = r,
      alpha = r.getClearAlpha(),
      graded = exposure * this.gain,
      seen = skyUniforms.hazeSeen.value,
      heat = heatUniforms.heatOn.value
    r.getClearColor(this.was)
    r.autoClear = false
    if (direct) {
      r.toneMappingExposure = graded
      filmed(this.haze.copy(haze), graded).toArray(seen)
    }
    seen[3] = +direct
    // Less than nothing: the goggles, and not a thermal camera (src/heatShade.ts).
    heat[0] = -1
    r.setRenderTarget(view)
    r.setClearColor(0x000000, 1)
    r.clear()
    r.render(scene, this.tube)
    heat[0] = seen[3] = 0
    r.toneMappingExposure = toneMappingExposure
    u.grade.value = direct ? 0 : graded
    u.bulb.value = 0.97 - 0.06 * this.lit
    r.setRenderTarget(this.small!)
    this.quads.quarter.render(r)
    u.far.value.set(((halo / this.tube.fov) * this.rows) / 4, (soft * this.rows) / 4)
    r.setRenderTarget(this.wide!)
    this.quads.spread.render(r)
    // Black, it takes in the new place at once.
    if (this.fresh || !this.lids.open) u.rate.value.set(1, 1)
    else u.rate.value.set(1 - Math.exp(-dt / 0.08), 1 - Math.exp(-dt / 0.9))
    this.fresh = false
    u.held.value = this.held[0].texture
    this.held.reverse()
    r.setRenderTarget(this.held[0])
    this.quads.memory.render(r)
    u.held.value = this.held[0].texture
    u.square.value.set(this.corner.x, this.corner.y, this.side)
    u.look.value.set(calm * clamp(this.gain / 17, 0.7, 1.5), calm * this.dazzle.shock, this.wash, Math.floor(now * (calm < 1 ? 8 : 24)) % 997)
    u.bright.value = bright
    u.open.value = this.lids.open
    r.setRenderTarget(null)
    this.quads.green.render(r)
    r.setClearColor(this.was, alpha)
    r.autoClear = autoClear
  }
  /** The passes over the picture, a step each and into the kind of target it is used with, for a rehearsal (src/shaders.ts). */
  *rehearse(r: T.WebGLRenderer, direct: boolean) {
    this.targets(direct, 4)
    const { quarter, spread, memory, green } = this.quads
    for (const [quad, target] of [[quarter, this.small!], [spread, this.wide!], [memory, this.held[0]], [green, null]] as const) {
      r.setRenderTarget(target)
      quad.render(r)
      r.setRenderTarget(null)
      yield
    }
  }
  get on() {
    return !!this.view
  }
  /** Gives the memory back. */
  release() {
    for (const t of [this.view, this.small, this.wide, ...this.held]) t?.dispose()
    this.view = this.small = this.wide = undefined
    this.held = []
    const { view, small, wide, held } = this.uniforms
    view.value = small.value = wide.value = held.value = null
  }
}
