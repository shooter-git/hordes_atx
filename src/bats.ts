import * as T from 'three'
import { duskFlight, windTime } from './gridPower'
import { random } from './mesh'
import { heatGlsl, heatUniforms } from './heatShade'
import { skyUniforms } from './skyLight'

// At dusk the colony under the Congress Avenue bridge streams out down
// the lake. Real winter flights are far smaller than the summer ones; this one
// is an artistic choice. One draw call, moved entirely in the vertex shader.
const count = 4000
let material: T.ShaderMaterial | undefined
export function bats() {
  const rng = random(8095564),
    pos: number[] = [],
    seed: number[] = [],
    idx: number[] = []
  for (let i = 0; i < count; i++) {
    const s = [rng(), rng(), rng(), rng()]
    // Nose, tail and two wing tips; the shader folds the tips up and down.
    for (const p of [[0, 0, 0.07], [0, 0, -0.085], [-0.16, 1, -0.02], [0.16, 1, -0.02]]) {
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
  geometry.boundingSphere = new T.Sphere(new T.Vector3(-330, 30, 1740), 480)
  material ??= new T.ShaderMaterial({
    side: T.DoubleSide,
    fog: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]),
    vertexShader: `
      attribute vec4 seed;
      uniform float batTime,flight;
      #include <fog_pars_vertex>
      vec3 path(float t){
        // Out from the crevices below the deck, together down the middle of the
        // lake as it bends south-east, then up and apart. The curve follows
        // the mid-channel line of the mapped water.
        const vec2 a=vec2(-500.,1450.),b=vec2(-370.,1520.),c=vec2(-215.,1720.),d=vec2(-160.,2034.);
        float k=1.-t;
        vec2 p=k*k*k*a+3.*k*k*t*b+3.*k*t*t*c+t*t*t*d;
        vec2 way=normalize(k*k*(b-a)+2.*k*t*(c-b)+t*t*(d-c)),along=vec2(-way.y,way.x);
        float wide=(seed.y-.5)*mix(150.,16.+90.*t*t,smoothstep(0.,.2,t));
        p+=along*(wide+9.*sin(t*9.+batTime*.05)+3.*sin(t*61.+seed.z*40.))+way*10.*k;
        float y=10.2+smoothstep(0.,.07,t)*(6.+7.*seed.z)+smoothstep(.1,.9,t)*(10.+34.*seed.y)+1.4*sin(t*83.+seed.w*30.);
        return vec3(p.x,y,p.y);
      }
      void main(){
        float t=fract(seed.x+batTime*(.0165+.004*seed.z));
        vec3 c=path(t),d=normalize(path(t+.0015)-c),r=normalize(cross(d,vec3(0.,1.,0.)));
        float beat=sin(batTime*(48.+14.*seed.z)+seed.w*6.28);
        float size=step(seed.w,flight)*smoothstep(0.,.01,t)*(1.-smoothstep(.93,1.,t));
        // Far off, keep each one large enough to hold a pixel.
        size*=clamp(.026*distance(c,cameraPosition),1.4,9.);
        vec3 q=c+size*(r*position.x*(1.-.25*beat*beat)+d*position.z+vec3(0.,1.,0.)*position.y*.1*beat);
        vec4 mvPosition=viewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      ${heatGlsl}
      void main(){
        gl_FragColor=vec4(.018,.015,.014,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        if(heatOn.x>0.)gl_FragColor=heatOut(.6);
      }`,
  })
  Object.assign(material.uniforms, skyUniforms, heatUniforms)
  material.uniforms.batTime = windTime
  material.uniforms.flight = duskFlight
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Congress Avenue bats'
  return mesh
}
