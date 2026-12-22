import * as T from 'three'
import { duskFlight, windTime } from './gridPower'
import { random } from './mesh'

// At dusk the colony under the Congress Avenue bridge streams out east along
// the lake. Real winter flights are far smaller than the summer ones; this one
// is an artistic choice. One draw call, moved entirely in the vertex shader.
const count = 3000
let material: T.ShaderMaterial | undefined
export function bats() {
  const rng = random(8095564),
    pos: number[] = [],
    seed: number[] = [],
    idx: number[] = []
  for (let i = 0; i < count; i++) {
    const s = [rng(), rng(), rng(), rng()]
    // Nose, tail and two wing tips; the shader folds the tips up and down.
    for (const p of [[0, 0, 0.055], [0, 0, -0.06], [-0.15, 1, -0.015], [0.15, 1, -0.015]]) {
      pos.push(...p)
      seed.push(...s)
    }
    const k = i * 4
    idx.push(k, k + 1, k + 2, k, k + 3, k + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seed, 4))
  geometry.setIndex(idx)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(-140, 30, 1440), 480)
  material ??= new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]),
    vertexShader: `
      attribute vec4 seed;
      uniform float batTime,flight;
      #include <fog_pars_vertex>
      vec3 path(float t){
        // Out from the crevices below the deck, together above the water, then
        // up and apart over the east side.
        vec2 along=vec2(-.303,.953),out_=vec2(.953,.303);
        float wide=mix((seed.y-.5)*120.,(seed.y-.5)*(16.+90.*t*t),smoothstep(0.,.16,t));
        vec2 p=vec2(-482.,1396.)+along*wide+out_*(12.+760.*t);
        p+=along*(24.*sin(t*7.+batTime*.05)+3.*sin(t*61.+seed.z*40.));
        float y=9.6+smoothstep(.01,.12,t)*(7.+11.*seed.z)+t*t*62.*(.5+seed.x)+1.4*sin(t*83.+seed.w*30.);
        return vec3(p.x,y,p.y);
      }
      void main(){
        float t=fract(seed.x+batTime*(.0165+.004*seed.z));
        vec3 c=path(t),d=normalize(path(t+.0015)-c),r=normalize(cross(d,vec3(0.,1.,0.)));
        float beat=sin(batTime*(48.+14.*seed.z)+seed.w*6.28);
        float size=step(seed.w,flight)*smoothstep(0.,.01,t)*(1.-smoothstep(.93,1.,t));
        // Far off, keep each one large enough to hold a pixel.
        size*=1.25+2.2*smoothstep(30.,330.,distance(c,cameraPosition));
        vec3 q=c+size*(r*position.x*(1.-.25*beat*beat)+d*position.z+vec3(0.,1.,0.)*position.y*.1*beat);
        vec4 mvPosition=viewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(.018,.015,.014,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  })
  material.uniforms.batTime = windTime
  material.uniforms.flight = duskFlight
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Congress Avenue bats'
  return mesh
}
