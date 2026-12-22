import { gridPower } from './gridPower'
import { loadLightImage } from './lightImage'
import { canopyLight } from './canopy'
import * as T from 'three'
import { dropAfterUpload, handheld, smallPicture } from './device'
export const lampAtlas = { value: null as T.Texture | null }
const time = { value: 7.25 }
// These are maps of shade, land cover and paving with a texel every metre or
// two. A phone holds them at half that: a quarter of 85 MB on its graphics card.
const loader = handheld
  ? { loadAsync: async (url: string) => new T.Texture(await smallPicture(url, 0.5)) }
  : new T.TextureLoader()
const pending: Promise<void>[] = []
function surface(name: string) {
  const texture = dropAfterUpload(new T.Texture())
  texture.flipY = false
  pending.push(loadLightImage(texture, loader, import.meta.env.BASE_URL + 'surfaces/' + name + '.png'))
  return texture
}
const textures = [0, 1].map((n) => ({ value: surface('lighting' + n) }))
const cover = surface('cover')
const pavement = surface('pavement')
// What covers the ground at a point, read from the same map the shader uses:
// red is asphalt, green is planting. Undefined until the picture is in.
let peek: CanvasRenderingContext2D | null | undefined
const seen = new Map<number, { road: number; green: number }>()
export function groundCover(x: number, z: number) {
  const image = cover.image as { width: number; height: number } | undefined
  if (!image?.width || typeof document === 'undefined') return
  const u = Math.floor(((x + 2500) / 5000) * image.width), v = Math.floor(((z + 2400) / 5750) * image.height)
  if (u < 0 || v < 0 || u >= image.width || v >= image.height) return
  const key = v * image.width + u
  let found = seen.get(key)
  if (!found) {
    if (peek === undefined) {
      const c = document.createElement('canvas')
      c.width = c.height = 1
      peek = c.getContext('2d', { willReadFrequently: true })
    }
    if (!peek) return
    try {
      peek.drawImage(image as CanvasImageSource, u, v, 1, 1, 0, 0, 1, 1)
      const [r, g] = peek.getImageData(0, 0, 1, 1).data
      found = { road: r / 255, green: g / 255 }
    } catch {
      return
    }
    if (seen.size > 4000) seen.clear()
    seen.set(key, found)
  }
  return found
}
export const lightingReady = Promise.all(pending).then(() => {})
export function groundLight(hour: number) {
  time.value = hour % 24
}

// Three adjoining strips in RGB keep both dimensions within 4K. Differentiate
// the continuous coordinates before choosing the band to avoid mip seams.
const paved = `
  vec2 metres=vLightUV*vec2(3600.,4650.)-vec2(2100.,1500.);
  vec2 px=(metres+vec2(2080.,1680.))/1.05;
  float band=clamp(floor(px.x/1152.),0.,2.);
  vec2 size=vec2(1184.,4096.);
  vec2 atlas=(px+vec2(16.-1152.*band,0.))/size;
  vec3 raw=textureGrad(surveyMap,atlas,dFdx(px)/size,dFdy(px)/size).rgb;
  float paving=(band<.5?raw.r:(band<1.5?raw.g:raw.b));
  if(any(lessThan(px,vec2(0.)))||any(greaterThan(px,vec2(3456.,4096.))))paving=0.;
  float sealed=smoothstep(.22,.64,paving);
  float parking=smoothstep(.75,.96,paving+min(.26,fwidth(paving)*.48));
  vec3 pavingTint=mix(vec3(.36,.335,.295),vec3(.155,.152,.147),parking);
  #include <map_fragment>
  #ifdef USE_MAP
    vec3 stone=texture2D(pavingDiffuse,metres/3.15).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,pavingTint*clamp(stone*6.2,.43,1.6),sealed);
  #endif
`

export function baked(m: T.Material, road?: T.MeshStandardMaterial) {
  const land = !!road
  m.customProgramCacheKey = () => (land ? 'terrain-cover' : 'paved-road')
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mapA: textures[0], mapB: textures[1], solarHour: time, gridPower, lamps: lampAtlas })
    if (road)
      Object.assign(s.uniforms, {
        coverMap: { value: cover },
        surveyMap: { value: pavement },
        pavingDiffuse: { value: road.map },
        pavingNormal: { value: road.normalMap },
      })
    s.vertexShader =
      'varying vec2 vLightUV;varying float alt;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   alt=position.y; vLightUV=(position.xz+vec2(2100.,1500.))/vec2(3600.,4650.);
  `
      )
    s.fragmentShader =
      'varying vec2 vLightUV;varying float alt;uniform sampler2D mapA,mapB,lamps,coverMap;uniform float solarHour,gridPower;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   ${
     land
       ? `
   vec2 site=vLightUV*vec2(3600.,4650.)-vec2(2100.,1500.);
   vec3 cover=texture2D(coverMap,(site+vec2(2500.,2400.))/vec2(5000.,5750.)).rgb;
   float dist=distance(cameraPosition.xz,site);
   float wide=smoothstep(40.,250.,dist);
   float low=1.-smoothstep(3.,11.,alt);
   float green=clamp(cover.g*.83+low*.36,0.,1.);
   float mottling=.51+.24*sin(site.x*.12+site.y*.09)+.25*cos(site.x*.081-site.y*.067);
   vec3 turf=mix(vec3(.112,.118,.05),vec3(.212,.196,.098),mottling);
   vec3 mineral=vec3(.226,.204,.17);
   vec3 lot=mix(mineral,turf,green)*(1.-cover.b*.52);
   lot=mix(lot,vec3(.075,.081,.085),smoothstep(.26,.97,cover.r));
   lot=mix(lot,pavingTint*.86,sealed);
   green*=1.-sealed;
   vec3 soil=outgoingLight*mix(vec3(1.),vec3(.8,.98,.62),green);
   // The central lawn at Wooldridge Square is mown. Suppress the
   // rocky dirt albedo here but retain local irradiance and shadow detail.
   vec2 parkDelta=site-vec2(-569.91,120.065);
   vec2 localPark=vec2(dot(parkDelta,vec2(.953545,.301193)),dot(parkDelta,vec2(-.301193,.953545)));
   vec2 parkEdge=abs(localPark-vec2(66.45,114.48))-vec2(41.6,42.7);
   float lawn=(1.-smoothstep(-1.,2.45,max(parkEdge.x,parkEdge.y)))*(1.-sealed);
   // Historic lawns on both sides of the library service court, and the
   // narrow limestone cut between the split eastbound lanes on West Seventh.
   vec2 blocks=vec2(dot(site,vec2(.953545,.301193)),dot(site,vec2(-.301193,.953545)));
   if(blocks.x > -541. && blocks.x < -389. && blocks.y>455. && blocks.y<684.){
     vec2 grounds=abs(blocks-vec2(-442.,616.))-vec2(44.,43.);
     vec2 archive=abs(blocks-vec2(-440.,484.))-vec2(42.,20.);
     float grassEdge=min(max(grounds.x,grounds.y),max(archive.x,archive.y));
     lawn=max(lawn,(1.-smoothstep(-1.5,1.5,grassEdge))*(1.-sealed));
     float crest=mix(662.,671.7,smoothstep(-504.,-475.,blocks.x));
     float cliffEdge=max(abs(blocks.x+466.)-35.,abs(blocks.y-crest)-2.45);
     float ledge=1.-smoothstep(-.25,1.7,cliffEdge);
     float bed=alt+.047*sin(blocks.x*2.3)+.1*sin(blocks.x*.39);
     float strata=1.-.38*pow(abs(cos(bed*6.)),18.);
     soil=mix(soil,vec3(1.3,1.16,.91)*dot(soil,vec3(.24,.63,.13))*strata,ledge);
     lot=mix(lot,vec3(.27,.232,.178)*strata,ledge);
   }
   float luma=dot(soil,vec3(.24,.63,.13));
   soil=mix(soil,vec3(.39,.982,.244)*pow(max(luma,.00001),.86)*.69,lawn);
   lot=mix(lot,vec3(.073,.167,.043)*(.79+.28*mottling),lawn);
   // Replace the tiling close texture with mapped land cover at distance.
   outgoingLight=mix(soil,lot*mix(.085,.91,smoothstep(6.,7.8,solarHour)*(1.-smoothstep(17.,18.35,solarHour))),wide*.94);
   `
       : ''
   }
   vec3 A=texture2D(mapA,vLightUV).rgb;
   vec3 B=texture2D(mapB,vLightUV).rgb;
   float occlusion=mix(B.z,A.x,smoothstep(6.5,7.8,solarHour));
   occlusion=mix(occlusion,A.y,smoothstep(7.8,12.42,solarHour));
   occlusion=mix(occlusion,A.z,smoothstep(12.42,16.,solarHour));
   occlusion=mix(occlusion,B.x,smoothstep(16.,17.1,solarHour));
   occlusion=mix(occlusion,B.y,smoothstep(17.1,18.2,solarHour));
   occlusion=mix(occlusion,B.z,smoothstep(18.2,19.,solarHour));
   float bakeBorder=min(min(vLightUV.x,1.-vLightUV.x),min(vLightUV.y,1.-vLightUV.y));
   occlusion=mix(.84,occlusion,smoothstep(0.,.025,bakeBorder));
   float darkness=1.-smoothstep(6.35,7.9,solarHour)+smoothstep(16.95,18.45,solarHour);
   // In daylight the shadow map already removes the direct beam. Keep
   // diffuse sky and reflected wall light in the baked street canyons.
   vec3 shade=mix(vec3(.68,.74,.82),vec3(.27,.32,.4),darkness);
   outgoingLight*=mix(shade,vec3(1.15,1.05,.95),occlusion);
   outgoingLight+=diffuseColor.rgb*vec3(1.2,.7,.28)*gridPower*texture2D(lamps,vLightUV).r*darkness*smoothstep(0.,.015,bakeBorder);
   #include <opaque_fragment>
  `
      )
    if (land) {
      const normal = T.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv ).xyz',
        'mix(texture2D(normalMap,vNormalMapUv).xyz,texture2D(pavingNormal,metres/3.15).xyz,sealed)'
      )
      s.fragmentShader =
        'uniform sampler2D surveyMap,pavingDiffuse,pavingNormal;\n' +
        s.fragmentShader
          .replace('#include <map_fragment>', paved)
          .replace('#include <normal_fragment_maps>', normal)
      canopyLight(s)
    }
  }
}
