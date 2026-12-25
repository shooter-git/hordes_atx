import * as T from 'three'

// Rain round the eye. Every drop has a place in a box that follows the camera
// and is worked out on the graphics card, so nothing is sent to it in a storm
// but the time. The drops stand still in the world as you walk through them.
const box = [26, 15, 26]
const counts = [900, 1300, 2200, 3000]
/** Metres a second: a stiff wind from the north. */
export const gust = { x: 1.5, y: -9.2, z: 2.4 }

const vertex = `
attribute vec4 seed;
uniform vec3 speed,box;uniform float time,pixel,shelter,roof[8];
varying vec2 vAt;varying float vFar;varying float vShare;
void main(){
  vec3 at=mod(seed.xyz*box+speed*time*(.88+.24*seed.w)-cameraPosition,box)-.5*box;
  float far=length(at);
  vec3 along=normalize(speed+vec3(seed.w-.5,0.,seed.x-.5));
  vec3 side=normalize(cross(along,at));
  // Never thinner than a pixel: a far drop fades instead of flickering.
  float wide=max(.0055,far*pixel);
  vShare=.0055/wide;
  vFar=far;
  vAt=position.xy+.5;
  // Nothing falls inside the shelter you stand in, nor on that side if its
  // roof goes on.
  float gone=step(length(at.xz),shelter)+step(far,1.7)+roof[int(mod(floor(atan(at.z,at.x)/.7853982+.5)+8.,8.))];
  vec3 p=cameraPosition+at+along*position.y*(.42+.4*seed.w)+side*position.x*wide;
  gl_Position=gone>0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment = `
uniform vec3 tint;uniform float amount,lamp;
varying vec2 vAt;varying float vFar;varying float vShare;
void main(){
  float shape=(1.-abs(2.*vAt.x-1.))*smoothstep(0.,.25,vAt.y)*smoothstep(1.,.6,vAt.y);
  float a=amount*shape*min(1.,vShare*1.7)*.5*(1.-smoothstep(8.,13.,vFar));
  if(a<.004)discard;
  gl_FragColor=vec4(tint+vec3(1.,.93,.81)*lamp*.5/(1.+.3*vFar*vFar),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export class Rain extends T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial> {
  private roofed = 0
  /** 1 where a roof goes on, in eight directions from the eye: east, then toward the south. */
  readonly roof = new Array<number>(8).fill(0)
  constructor() {
    const g = new T.InstancedBufferGeometry(), quad = new T.PlaneGeometry(1, 1), most = counts[3]
    g.index = quad.index
    g.setAttribute('position', quad.getAttribute('position'))
    const seed = new Float32Array(most * 4)
    // Evenly spread without a pattern: the plastic number's sequence.
    for (let i = 0; i < most; i++)
      [0.8191725134, 0.6710436067, 0.5497004779, 0.4503].forEach((k, j) => (seed[4 * i + j] = (0.5 + k * (i + 1)) % 1))
    g.setAttribute('seed', new T.InstancedBufferAttribute(seed, 4))
    g.instanceCount = 0
    super(g, new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: {
        speed: { value: new T.Vector3(gust.x, gust.y, gust.z) }, box: { value: new T.Vector3(...box) }, time: { value: 0 },
        pixel: { value: 0.001 }, shelter: { value: 0 }, tint: { value: new T.Color() }, amount: { value: 0 }, lamp: { value: 0 }, roof: { value: [] as number[] },
      },
    }))
    this.frustumCulled = false
    this.renderOrder = 6
    this.material.uniforms.roof.value = this.roof
  }
  /** shelter: metres round the eye that a roof or a cabin keeps dry. */
  update(amount: number, shelter: number, seconds: number, quality: number, phone: boolean, sky: T.Color, lamp: number, pixel: number, dt: number) {
    const u = this.material.uniforms
    this.geometry.instanceCount = amount > 0.01 && shelter < 13 ? Math.round(counts[phone ? 0 : quality] * Math.min(1, 0.3 + amount)) : 0
    this.roofed += (shelter - this.roofed) * Math.min(1, dt * 5)
    // Kept small: a shader's time grows coarse after some hours.
    u.time.value = seconds % 1800
    u.amount.value = amount
    u.shelter.value = this.roofed
    u.pixel.value = pixel * 0.9
    u.lamp.value = lamp
    ;(u.tint.value as T.Color).copy(sky).multiplyScalar(1.9)
  }
}
