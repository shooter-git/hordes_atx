import { pool, waterLevel } from './fountainPlan'
import { within } from './city'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { Batch, random } from './mesh'
import { heatGlsl, heatUniforms } from './heatShade'
import { rods, skyUniforms, veil, weatherHaze } from './skyLight'
import type { StreetVisibility } from './streetVisibility'
import type { Point } from './world'

// Periodic height derivatives in two wavelength bands. Integer wave numbers
// join across the edges. Mip filtering keeps small ripples stable at grazing
// angles and avoids sampling a high-frequency sine in every lake pixel.
function slopes() {
  const n = 128,
    data = new Uint8Array(n * n * 4),
    rng = random(27691)
  const coefficients = Array.from({ length: 22 }, (_, j) => {
    const k = j < 11 ? 3.5 : 11.3
    const a = (rng() - 0.5) * 1.78 + 0.42
    const mag = k * (0.69 + rng() * 0.72)
    return {
      x: Math.round(mag * Math.cos(a)),
      z: Math.round(mag * Math.sin(a)),
      phase: rng() * Math.PI * 2,
      amp: 25 * (0.67 + rng() * 0.59),
      index: j < 11 ? 0 : 2,
    }
  })
  const acc = new Float32Array(data.length)
  for (const c of coefficients) {
    const phaseScale = (Math.PI * 2) / n
    const sine = Array.from(
      { length: n },
      (_, i) => (c.amp * Math.sin(i * phaseScale + c.phase)) / Math.hypot(c.x, c.z)
    )
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const idx = (j * n + i) * 4 + c.index
        const s = sine[(i * c.x + j * c.z) & (n - 1)]
        acc[idx] += c.x * s
        acc[idx + 1] += c.z * s
      }
  }
  for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, 128 + acc[i]))
  const texture = new T.DataTexture(data, n, n, T.RGBAFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipMapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// Soft shoreline attenuation from the City's mapped water edge. The mask
// modulates color and wind exposure only. It never alters navigation.
// It reaches further west where the world does, on the same texels.
function shallows(polygons: Point[][], west: number) {
  const n = 512,
    cols = n + west,
    data = new Uint8Array(cols * n)
  const kernel = Array.from({ length: 81 }, (_, i) => {
    const x = (i % 9) - 4,
      z = Math.floor(i / 9) - 4
    return { x, z, w: Math.round(255 * Math.exp(-0.21 * (x * x + z * z))) }
  })
  for (const p of polygons) {
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      const samples = Math.ceil(Math.hypot(X - x, Z - z) / 3)
      for (let j = 0; j < samples; j++) {
        const u = Math.floor((x + ((X - x) * j) / samples + 2500) / 7) + west
        const v = Math.floor((z + ((Z - z) * j) / samples + 160) / 7)
        if (u < 0 || u >= cols || v < 0 || v >= n) continue
        for (const k of kernel) {
          const a = u + k.x,
            b = v + k.z
          if (a < 0 || a >= cols || b < 0 || b >= n) continue
          data[a + b * cols] = Math.max(data[a + b * cols], k.w)
        }
      }
    }
  }
  const texture = new T.DataTexture(data, cols, n, T.RedFormat)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

const reflectionRange = [0, 145, 205, 265]

// The fragment shader fades out the planar image before the inland
// cutoff. Keep the full view available to rooftop and inspection cameras.
export function needsReflection(polygons: Point[][], eye: T.Vector3, quality: number) {
  if (!quality || eye.y <= 0.064) return false
  if (eye.y > 44) return true
  return polygons.some((p) => within(eye.x, eye.z, p, reflectionRange[quality] + 1))
}

const level = 0.064
// The lake in squares, each as a flat box a little wider than its water.
export function waterSquares(polygons: Point[][], size = 48) {
  const boxes: T.Box3[] = []
  for (const p of polygons) {
    const xs = p.map(([x]) => x),
      zs = p.map(([, z]) => z)
    for (let x = Math.min(...xs); x < Math.max(...xs); x += size)
      for (let z = Math.min(...zs); z < Math.max(...zs); z += size)
        if (within(x + size / 2, z + size / 2, p, size * 0.71))
          boxes.push(new T.Box3(new T.Vector3(x, level - 0.05, z), new T.Vector3(x + size, level + 0.05, z + size)))
  }
  return boxes
}
/** Whether any water near enough to reflect is in view. */
export function seesWater(squares: T.Box3[], eye: T.Vector3, quality: number, view: StreetVisibility) {
  const far = eye.y > 44 ? Infinity : (reflectionRange[quality] + 1) ** 2
  return squares.some((b) => {
    const x = Math.max(b.min.x - eye.x, 0, eye.x - b.max.x),
      z = Math.max(b.min.z - eye.z, 0, eye.z - b.max.z)
    return x * x + z * z <= far && view.open(b)
  })
}

export function lake(polygons: Point[][], sunset: { value: number }, before?: Point[][]) {
  const zilker = !!before
  const west = zilker ? 184 : 0
  const g = new Batch()
  for (const p of polygons) g.cap(p, 0, 0xffffff)
  const geo = g.geo().rotateX(Math.PI / 2)
  // The lake and the fountain are never in the near field together.
  // Reuse the existing target and its ripple textures for the lower bowl.
  const bowl = new Batch()
  bowl.cap(pool, 0, 0xffffff)
  const fountain = bowl.geo().rotateX(Math.PI / 2)
  const mirror = new Reflector(geo, {
    textureWidth: 512,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.0002,
  })
  mirror.rotation.x = -Math.PI / 2
  mirror.position.y = level
  const m = mirror.material as T.ShaderMaterial
  const clock = { value: 0 },
    reflect = { value: 0 },
    sun = { value: new T.Vector3(0.2, 0.51, 0.83).normalize() },
    waves = slopes(),
    edge = shallows(polygons, west)
  Object.assign(m.uniforms, {
    clock,
    reflecting: reflect,
    dusk: sunset,
    solar: sun,
    waves: { value: waves },
    shore: { value: edge },
    weatherHaze,
    ...skyUniforms,
    ...heatUniforms,
  })
  m.addEventListener('dispose', () => {
    fountain.dispose()
    waves.dispose()
    edge.dispose()
  })
  m.side = T.DoubleSide
  m.vertexShader =
    'varying vec3 wp;\n' +
    m.vertexShader.replace('void main() {', 'void main(){ wp=(modelMatrix*vec4(position,1.)).xyz;')
  m.fragmentShader = `
 varying vec3 wp;
 varying vec4 vUv;
 uniform float clock, reflecting, dusk, weatherHaze;
 uniform vec3 solar, hazeEdge;
 uniform vec4 hazeLow, skyDeck, hazeSeen;
 ${veil}
 ${rods}
 ${heatGlsl}
 uniform sampler2D tDiffuse, waves, shore;
 #include <logdepthbuf_pars_fragment>
 void main(){
  #include <logdepthbuf_fragment>
  vec2 pos=wp.xz;
  vec3 sight=normalize(wp-cameraPosition);
  float d=length(wp-cameraPosition);
  bool still=wp.y>40.;
  float bank=still ? .38 : texture2D(shore,(pos+vec2(${2500 + west * 7}.,160.))/vec2(${(512 + west) * 7}.,3584.)).r;
  if(still)pos=pos*2.3+clock*vec2(.34,.16);
  vec4 swell=texture2D(waves,(pos-clock*vec2(1.34,.61))/38.)-.502;
  vec2 wind=texture2D(waves,(pos-clock*vec2(.46,.15))/8.7).ba-.502;
  vec2 broad=texture2D(waves,(pos-clock*vec2(2.2,.76))/157.).rg-.502;
  float exposure=(1.-.49*bank)*(.84+.62*broad.y);
  vec2 slope=(.075*swell.xy+.081*swell.zw+.124*wind+.026*broad)*exposure;
  if(still)slope*=.31;
  vec3 normalW=normalize(vec3(slope.x,1.,slope.y));
  float cosine=abs(dot(sight,normalW));
  float fresnel=.032+.968*pow(clamp(1.-cosine,0.,1.),5.);
  vec3 sky=mix(vec3(.40,.52,.60),vec3(.032,.053,.1),dusk);
  // Under a closed sky the water has that sky's colour, and no sun in it.
  sky=mix(sky,hazeEdge*.72,skyDeck.w);
  vec3 deep=mix(vec3(.030,.062,.052),vec3(.004,.015,.022),dusk);
  deep=mix(deep,mix(vec3(.062,.088,.052),vec3(.008,.021,.015),dusk),bank);
  if(still)deep=mix(vec3(.063,.154,.103),vec3(.006,.021,.014),dusk);
  vec3 reflected=reflect(sight,normalW);
  vec2 uv=vUv.xy/max(.01,vUv.w);
  vec3 slopeView=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
  float bend=mix(.46,.16,smoothstep(12.,245.,d));
  vec2 offset=vec2(-slopeView.x*.47,-slopeView.z)*bend;
  float margin=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  vec3 env=sky*(1.-.41*bank-.34*max(0.,reflected.y));
  if(reflecting>.5){
    float roof=still ? 0. : smoothstep(44.,70.,cameraPosition.y);
    float fade=1.-smoothstep(reflecting*.74,reflecting,distance(wp.xz,cameraPosition.xz));
    vec3 reflectedColor=texture2D(tDiffuse,clamp(uv+offset*smoothstep(.0,.026,margin),.002,.998)).rgb;
    env=mix(env,reflectedColor,smoothstep(-.01,.025,margin)*max(roof,fade));
  }
  float glint=pow(max(0.,dot(reflected,solar)),460.);
  vec3 sunColor=mix(vec3(1.,.50,.21),vec3(1.,.96,.8),smoothstep(.0,.45,solar.y));
  vec3 surface=mix(deep,env,.104+.64*fresnel);
  if(still)surface=mix(deep,env,.14+.71*fresnel);
  surface*=1.-.26*bank+.44*slope.x;
  surface+=sunColor*glint*smoothstep(-.02,.11,solar.y)*(2.3-1.82*bank)*skyDeck.y;
  gl_FragColor=vec4(mix(surface,sky,smoothstep(920.,3150.,d)),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Smoke and fog hide the water as they do its banks (src/skyLight.ts).
  float over=max(0.,cameraPosition.y-hazeLow.z)*hazeLow.y;
  float lost=d*(weatherHaze+hazeLow.x*(over<.02?1.:(1.-exp(-over))/over));
  // three.js hands other materials the haze's colour in the screen's own space.
  vec3 hazeFar=linearToOutputTexel(vec4(hazeEdge,1.)).rgb;
  #ifdef TONE_MAPPING
  if(hazeSeen.w>0.)hazeFar=hazeSeen.rgb;
  #endif
  if(darkEyes.x>0.)gl_FragColor.rgb=nightFar(gl_FragColor.rgb,d);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,hazeFar+hazeGlow*hazeVeil(sight),1.-exp(-lost*lost));
  if(darkEyes.x>0.)gl_FragColor.rgb=nightEyes(gl_FragColor.rgb);
  // To a thermal camera: flat, cold, and nothing under it. The wind's streaks
  // turn up what is a little less cold.
  if(heatOn.x>0.)gl_FragColor=heatOut(heatFar(heatAir.x+.05*bank+.025*(swell.x+broad.y)+.02*(1.-fresnel),d));
 }`
  const render = mirror.onBeforeRender.bind(mirror)
  let q = 1,
    prev = -100
  let light: T.DirectionalLight | undefined
  const squares = waterSquares(polygons)
  const orientation = new T.Quaternion(),
    eye = new T.Vector3()
  mirror.onBeforeRender = (...args) => {
    const cam = args[2],
      pos = cam.position
    if (!light)
      light = args[1].children.find((o): o is T.DirectionalLight => o instanceof T.DirectionalLight)
    if (light) sun.value.subVectors(light.position, light.target.position).normalize()
    // Heat has no mirror picture worth a pass of its own.
    const active = reflect.value > 0 && !(heatUniforms.heatOn.value[0] > 0)
    if (
      active &&
      (clock.value - prev > 0.08 ||
        q > 1 ||
        Math.abs(orientation.dot(cam.quaternion)) < 0.9997 ||
        eye.distanceToSquared(pos) > 1)
    ) {
      render(...args)
      orientation.copy(cam.quaternion)
      eye.copy(pos)
      prev = clock.value
    }
  }
  return {
    mirror,
    select(x: number, z: number, quality: number) {
      const campus = Math.hypot(x - 36.7, z + 1018) < 145
      const shape = campus ? fountain : geo
      if (mirror.geometry !== shape) {
        mirror.geometry = shape
        mirror.position.y = campus ? waterLevel : level
        prev = -100
      }
      mirror.visible = campus || z > (quality > 1 ? -200 : 580) || (zilker && x < -1700)
    },
    /** Draw the reflection again next time, however fresh it is. */
    forget() {
      prev = -100
    },
    /** Whether to mirror the city this frame: only when some of the water shows. */
    update(quality: number, t: number, eye: T.Vector3, look?: () => StreetVisibility) {
      q = quality
      clock.value = t
      const campus = mirror.geometry === fountain
      const active =
        mirror.visible &&
        (campus
          ? quality >= 2 && eye.y > waterLevel && within(eye.x, eye.z, pool, 78)
          : needsReflection(polygons, eye, quality) && (!look || seesWater(squares, eye, quality, look())))
      if (active && !reflect.value) prev = -100
      reflect.value = active ? (campus ? 76 : reflectionRange[q]) : 0
      return active
    },
  }
}
