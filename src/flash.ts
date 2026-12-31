import * as T from 'three'
import { heatGlsl, heatUniforms } from './heatShade'

// The light at a muzzle for the frame or two a shot burns: a ragged star seen
// from behind and tongues of fire along the bore, cut from noise so no two
// shots share a shape. One draw, additive, small on the screen.
const vertex = `
attribute vec3 spot; attribute float leaf;
varying vec2 at; varying float card;
uniform float turn, length_, wide;
void main(){
  at=uv*2.-1.; card=leaf;
  vec3 p=spot;
  float c=cos(turn),s=sin(turn);
  p.xy=mat2(c,s,-s,c)*p.xy;
  p.xy*=wide; p.z*=length_;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment = `
varying vec2 at; varying float card;
uniform float seed, power, spikes; uniform vec3 tint;
${heatGlsl}
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  float glow;
  if(card<.5){
    // Seen from behind: a few uneven spikes round a hot core.
    float r=length(at),a=atan(at.y,at.x);
    float n=noise(vec2(a*spikes/3.14159*1.5+seed*17.,seed*7.))*.6+noise(vec2(a*spikes+seed*31.,3.))*.4;
    float edge=.24+.78*n*n;
    glow=smoothstep(edge,edge*.12,r)*.8+smoothstep(.3,0.,r)*1.1;
  }else{
    // From the side: a tongue that swells, necks and breaks up.
    float x=at.x*.5+.5,y=at.y;
    float body=sin(pow(x,.55)*3.14159)*(.42+.4*noise(vec2(x*5.+seed*13.,seed*5.+card)));
    float ragged=noise(vec2(x*7.-seed*9.,y*3.+seed*21.+card*4.));
    glow=smoothstep(body,body*.15,abs(y)+ragged*.22*x)*(1.-x*x*.75);
  }
  glow*=power;
  vec3 c=mix(tint*vec3(1.,.34,.06),tint*vec3(1.,.72,.3),smoothstep(.05,.5,glow));
  c=mix(c,vec3(1.,.95,.8),smoothstep(.55,1.15,glow));
  gl_FragColor=vec4(c*glow*2.4,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(heatOn.x>0.)gl_FragColor=heatOut(min(1.,glow));
}`
// How big each one burns: across, along, spikes, and its colour.
const shapes: Record<string, [number, number, number, number]> = {
  Pistol: [0.075, 0.15, 3, 0xffffff], Revolver: [0.13, 0.27, 4, 0xffffff], Rifle: [0.115, 0.3, 5, 0xffffff],
  Shotgun: [0.18, 0.48, 4, 0xffffff], 'Double-barrel': [0.22, 0.54, 4, 0xffffff], 'Scoped rifle': [0.17, 0.42, 4, 0xffffff],
  'Lever-action': [0.14, 0.36, 4, 0xffffff], 'Flare gun': [0.12, 0.27, 5, 0xff8c80],
  // What drives a rocket goes out of the back: only a lick of it follows out of the mouth.
  'Rocket launcher': [0.2, 0.34, 6, 0xffe6cc], Bazooka: [0.18, 0.4, 6, 0xffdcb8],
}
export class MuzzleFlash extends T.Mesh<T.BufferGeometry, T.ShaderMaterial> {
  private age = 1
  private strength = 0
  private lit = 0
  constructor() {
    const spot: number[] = [], uv: number[] = [], leaf: number[] = [], index: number[] = []
    const card = (corners: number[][], k: number) => {
      const n = leaf.length
      corners.forEach((c, i) => {
        spot.push(...c)
        uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0)
        leaf.push(k)
      })
      index.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
    card([[-1, -1, -0.04], [1, -1, -0.04], [1, 1, -0.04], [-1, 1, -0.04]], 0)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3, x = Math.cos(a) * 0.55, y = Math.sin(a) * 0.55
      card([[-x, -y, 0.02], [-x, -y, -1], [x, y, -1], [x, y, 0.02]], i + 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('spot', new T.Float32BufferAttribute(spot, 3))
    g.setAttribute('position', new T.Float32BufferAttribute(spot, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('leaf', new T.Float32BufferAttribute(leaf, 1))
    g.setIndex(index)
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: T.DoubleSide,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor,
      uniforms: { seed: { value: 0 }, power: { value: 0 }, spikes: { value: 4 }, turn: { value: 0 }, length_: { value: 0.1 }, wide: { value: 0.05 }, tint: { value: new T.Color(1, 1, 1) }, ...heatUniforms },
    }))
    this.visible = false
    this.frustumCulled = false
    this.name = 'flash'
  }
  light(name: string) {
    const s = shapes[name]
    if (!s) return
    const u = this.material.uniforms
    // Golden-ratio steps never land two shots on the same shape.
    const k = (++this.lit * 0.61803398875) % 1
    this.age = 0
    this.strength = 0.85 + 0.35 * k
    u.seed.value = k * 9 + 0.37
    u.turn.value = k * 6.283
    u.spikes.value = s[2] + Math.floor(k * 2.99)
    u.wide.value = s[0] * (0.8 + 0.5 * ((k * 7) % 1))
    u.length_.value = s[1] * (0.7 + 0.65 * ((k * 5) % 1))
    ;(u.tint.value as T.Color).setHex(s[3])
    this.show()
  }
  private show() {
    this.visible = this.age < 0.055
    this.material.uniforms.power.value = this.strength * Math.max(0, 1 - this.age / 0.06) ** 1.4
  }
  update(dt: number, dim = 1) {
    this.age += dt
    this.show()
    this.material.uniforms.power.value *= dim
  }
}
