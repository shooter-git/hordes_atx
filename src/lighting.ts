import { gridPower } from './gridPower'
import { loadLightImage } from './lightImage'
import { canopyLight } from './canopy'
import * as T from 'three'
import { parkMark } from './parkSheet'
import { lampAtlas, solarHour } from './poolLight'
import { dropAfterUpload, handheld, smallPicture } from './device'
export { lampAtlas }
/** How far cloud has taken the sun's own shade off the ground, 0 to 1. */
export const clouded = { value: 0 }
/** How wet the ground is, 0 to 1. */
export const soaked = { value: 0 }
// Zilker Park's own picture of what covers the ground (src/zilkerArt.ts): red
// where there is asphalt, green for walks, trails and gravel, blue from the
// litter under trees through rough grass to mown fields. A single middling
// texel stands in until someone comes near.
const plain = new T.DataTexture(new Uint8Array([0, 0, 110, 255]), 1, 1)
plain.needsUpdate = true
export const parkCover = { value: plain as T.Texture }
/** West and north edges, and one over its width and height. */
export const parkFrame = { value: new T.Vector4(-3560, 130, 1, 1) }
// These are maps of shade, land cover and paving with a texel every metre or
// two. A phone holds them at half that: a quarter of 85 MB on its graphics card.
const loader = handheld
  ? { loadAsync: async (url: string) => new T.Texture(await smallPicture(url, 0.5)) }
  : new T.TextureLoader()
const pending: Promise<void>[] = []
function surface(name: string, kind = 'png') {
  const texture = dropAfterUpload(new T.Texture())
  texture.flipY = false
  pending.push(loadLightImage(texture, loader, import.meta.env.BASE_URL + 'surfaces/' + name + '.' + kind))
  return texture
}
const textures = [0, 1].map((n) => ({ value: surface('lighting' + n) }))
const cover = surface('cover')
const pavement = surface('pavement', 'webp')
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
  solarHour.value = hour % 24
}

// Three adjoining strips in RGB keep both dimensions within 4K. Differentiate
// the continuous coordinates before choosing the band to avoid mip seams.
const survey = `
float paved(vec2 at,vec2 alongX,vec2 alongY){
  vec2 px=(at+vec2(2080.,1680.))/1.05;
  if(any(lessThan(px,vec2(0.)))||any(greaterThan(px,vec2(3456.,4096.))))return 0.;
  float band=clamp(floor(px.x/1152.),0.,2.);
  vec2 size=1.05*vec2(1184.,4096.);
  vec3 raw=textureGrad(surveyMap,(px+vec2(16.-1152.*band,0.))*1.05/size,alongX/size,alongY/size).rgb;
  return band<.5?raw.r:(band<1.5?raw.g:raw.b);
}
`
const paved = `
  vec2 metres=vLightUV*vec2(3600.,4650.)-vec2(2100.,1500.);
  vec2 alongX=dFdx(metres),alongY=dFdy(metres);
  vec2 parkAt=(metres-parkFrame.xy)*parkFrame.zw;
  vec3 land=textureGrad(parkMap,parkAt,alongX*parkFrame.zw,alongY*parkFrame.zw).rgb;
  bool inPark=vPark.x>.5;
  float sealed,parking;
  if(any(lessThan(parkAt,vec2(0.)))||any(greaterThan(parkAt,vec2(1.))))land=vec3(0.,0.,.4);
  // The park's grass goes on some way over the first map's ground, or the two
  // would meet in a line. Its picture has to be painted first.
  float join=inPark?1.:0.;
  if(!inPark&&parkFrame.z<.5&&metres.x<-1540.&&metres.y>900.)
    join=1.-smoothstep(8.,52.,max(min(dot(metres-vec2(-1682.,1129.),vec2(.9445,.3286)),metres.x+1833.),3.*(metres.y-1780.)));
  // As far as the kerb of Lamar the park's picture also covers the first map's
  // ground: the seam runs in ten metre steps, and the first map leaves streets
  // out of its own picture, so they would end in teeth.
  bool lamar=!inPark&&join>0.&&metres.x<-1656.&&metres.y>1129.&&metres.y<1560.&&dot(metres-vec2(-1682.,1129.),vec2(.9445,.3286))<24.;
  if(inPark||lamar){
    // The picture holds how much of each texel is asphalt or walk, and the
    // edge is where half of it is. Four readings round the point make the slope
    // between texels an even one, or a slanted edge would ripple. A phone's
    // texels are wider than a walk: one reading, less than half, and softer.
    float texel=1905./float(textureSize(parkMap,0).x);
    vec2 rough=texel>2.?vec2(.34,.2):vec2(.43,.03);
    vec2 most=max(land.rg,1.-land.rg);
    if(texel<2.&&min(most.x,most.y)<.996){
      vec4 at=vec2(max(.58*texel,.6*max(length(alongX),length(alongY)))).xxxx*vec4(1.,1.,-1.,-1.);
      vec2 gx=alongX*parkFrame.zw,gy=alongY*parkFrame.zw;
      land.rg=.25*(textureGrad(parkMap,parkAt+at.xy*parkFrame.zw,gx,gy).rg+textureGrad(parkMap,parkAt+at.xw*parkFrame.zw,gx,gy).rg
        +textureGrad(parkMap,parkAt+at.zy*parkFrame.zw,gx,gy).rg+textureGrad(parkMap,parkAt+at.zw*parkFrame.zw,gx,gy).rg);
    }
    vec2 soft=clamp(vec2(fwidth(land.r),fwidth(land.g))*.7,rough.y,.4);
    vec2 on=smoothstep(rough.x-soft,rough.x+soft,land.rg);
    parking=on.x;
    sealed=max(on.x,on.y);
  }else{
    float paving=paved(metres,alongX,alongY);
    vec2 ends=vec2(paving);
    float share=1.;
    if(paving>.002&&paving<.998){
      // On an edge the weight tells how much of a texel is covered, not with
      // what. Its neighbours tell the two surfaces that meet, and their mean
      // makes an even slope from one to the other.
      float texel=4300.8/float(textureSize(surveyMap,0).y),across=.6*max(length(alongX),length(alongY)),reach=max(.58*texel,across);
      bool coarse=texel>2.;
      if(coarse)reach=max(texel,across);
      vec4 near=vec4(paved(metres+vec2(reach),alongX,alongY),paved(metres-vec2(reach),alongX,alongY),
        paved(metres+vec2(reach,-reach),alongX,alongY),paved(metres+vec2(-reach,reach),alongX,alongY));
      ends=vec2(min(min(near.x,near.y),min(near.z,near.w)),max(max(near.x,near.y),max(near.z,near.w)));
      float mean=dot(near,vec4(.25));
      // Close to the edge a neighbour may hold only part of its surface. Those
      // further off have all of it, unless they are on a third one.
      vec2 far=vec2(coarse?2.*reach:max(1.3*texel,2.*across),0.);
      vec4 next=vec4(paved(metres+far,alongX,alongY),paved(metres-far,alongX,alongY),
        paved(metres+far.yx,alongX,alongY),paved(metres-far.yx,alongX,alongY));
      float most=max(max(next.x,next.y),max(next.z,next.w)),least=min(min(next.x,next.y),min(next.z,next.w));
      if(coarse){
        // A strip of grass between lots is narrower than a phone's texel and
        // comes out as light as concrete.
        mean=mix(mean,paving,.6);
        ends.y=max(max(ends.y,paving),most);
        if(ends.y>.86&&min(ends.x,paving)<.66)ends.x=0.;
      }else{
        if(ends.y<.62||most-ends.y<.2)ends.y=max(ends.y,most);
        if(ends.x<.62||ends.x-least<.2)ends.x=min(ends.x,least);
        // Beside asphalt a texel this light is part grass, not concrete.
        if(ends.y>.86&&ends.x<.66)ends.x=0.;
      }
      float gap=ends.y-ends.x,middle=.5*(ends.x+ends.y),soft=max(length(vec2(length(alongX),length(alongY)))*.3*gap/reach,.03*gap)+.002;
      share=smoothstep(middle-soft,middle+soft,mean);
    }
    vec2 solid=smoothstep(.22,.64,ends),dark=smoothstep(.75,.96,ends);
    sealed=mix(solid.x,solid.y,share);
    // Grass has no tint to share, so a lot is dark right up to its edge.
    parking=mix(dark.x,dark.y,max(share,1.-solid.x));
  }
  vec3 pavingTint=mix(vec3(.36,.335,.295),vec3(.155,.152,.147),parking);
  #include <map_fragment>
  #ifdef USE_MAP
    vec3 stone=texture2D(pavingDiffuse,metres/3.15).rgb;
    diffuseColor.rgb=mix(diffuseColor.rgb,pavingTint*clamp(stone*6.2,.43,1.6),sealed);
  #endif
`

export function baked(m: T.Material, road?: T.MeshStandardMaterial) {
  const land = !!road
  m.customProgramCacheKey = () => (land ? 'terrain-cover-2' : 'paved-road-2')
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { mapA: textures[0], mapB: textures[1], solarHour, clouded, soaked, gridPower, lamps: lampAtlas })
    if (road)
      Object.assign(s.uniforms, {
        coverMap: { value: cover },
        surveyMap: { value: pavement },
        pavingDiffuse: { value: road.map },
        pavingNormal: { value: road.normalMap },
        parkMap: parkCover,
        parkFrame,
      })
    s.vertexShader =
      (land ? 'varying vec2 vPark;\n' : '') +
      'varying vec2 vLightUV;varying float alt;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   alt=position.y; vLightUV=(position.xz+vec2(2100.,1500.))/vec2(3600.,4650.);
   ${land ? 'vPark=vec2(step(' + (parkMark * 0.7).toFixed(1) + ',uv.y),uv.y>' + (parkMark * 1.5).toFixed(1) + '?-.01-normal.y:normal.y);' : ''}
  `
      )
    s.fragmentShader =
      'varying vec2 vLightUV;varying float alt;uniform sampler2D mapA,mapB,lamps,coverMap;uniform float solarHour,gridPower,clouded,soaked;\n' +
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
   float litter=0.;
   if(join>0.){
     litter=join*(1.-smoothstep(.06,.38,land.b));
     cover=mix(cover,vec3(0.,1.-.5*litter,litter*.7),join);
   }
   float low=1.-smoothstep(3.,11.,alt);
   low*=1.-join;
   float green=clamp(cover.g*.83+low*.36,0.,1.);
   float mottling=.51+.24*sin(site.x*.12+site.y*.09)+.25*cos(site.x*.081-site.y*.067);
   float mean=max(.02,dot(textureLod(map,vec2(.5),16.).rgb,vec3(1.)));
   if(join>0.||site.x<-1700.){
     // Uneven growth, read from a texture so that it neither repeats in rows
     // nor crawls from the air.
     // Each is set against the texture's own mean, its last and smallest copy.
     float broad=.62*dot(texture2D(map,mat2(.8,.6,-.6,.8)*site/311.).rgb,vec3(1.))/mean+.38*dot(texture2D(map,site.yx/97.).rgb,vec3(1.))/mean;
     mottling=mix(mottling,clamp(.5+1.1*(broad-1.),0.,1.),max(join,1.-smoothstep(-1950.,-1700.,site.x)));
   }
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
   vec3 oldSoil=soil,oldLot=lot;
   if(join>0.){
     // Winter fields between green and straw, and bare limestone wherever the
     // survey is too steep to hold soil.
     float field=smoothstep(.6,.92,land.b)*(1.-sealed);
     float tuft=mix(clamp(.5*dot(texture2D(map,site/23.).rgb,vec3(1.))/mean,0.,1.),.5,wide);
     // Blades in place of the stones of the first map's bare ground: its light
     // is kept, and little of its own pattern.
     float pattern=max(dot(diffuseColor.rgb,vec3(.24,.63,.13)),.004);
     float grain=clamp(dot(texture2D(map,mat2(.6,.8,-.8,.6)*site/1.9).rgb,vec3(1.))/mean,0.,2.);
     vec3 blade=mix(vec3(.128,.158,.052),vec3(.185,.176,.082),.35*tuft+.45*mottling);
     float bright=dot(soil,vec3(.24,.63,.13));
     float light=bright/pattern;
     float speckle=(.62+.38*grain)*(.7+.3*clamp(pattern/.07,.3,2.2));
     vec3 rough=mix(vec3(.118,.135,.05),vec3(.176,.158,.082),.3*tuft+.6*mottling);
     rough=mix(rough,vec3(.125,.092,.055),litter*(.55+.3*grain));
     vec3 grass=mix(rough,blade,field);
     soil=mix(soil,grass*light*speckle*1.12,(1.-sealed)*.9);
     lot=mix(lot,blade*.92,field);
     soil*=1.-.22*litter;
     float bare=(1.-smoothstep(.74,.9,vPark.y+.05*sin(alt*5.1+site.x*.7)))*(1.-sealed);
     float strata=1.,rock=.12;
     if(bare>.004){
       // Beds of uneven thickness with dark seams, and streaks along them that
       // follow no rule. Read at a chosen size, as the branch has no slopes.
       float size=clamp(log2(dist/9.),0.,7.);
       // Seen from the side on a wall, where the ground's own pattern is drawn out.
       float steep=1.-smoothstep(.55,.92,abs(vPark.y));
       vec2 wall=vec2(site.x+.8*site.y,alt*1.2);
       // Weathered limestone: the crushed stone of the roads, large and soft as
       // pits and lumps, larger still as stains. The ground's own map has fibres.
       // Laid on from above and from two sides, so that no slope draws it out.
       vec3 lie=pow(abs(inverseTransformDirection(normalize(vNormal),viewMatrix)),vec3(4.));
       lie/=lie.x+lie.y+lie.z;
       float stony=max(.02,dot(textureLod(pavingDiffuse,vec2(.5),16.).rgb,vec3(1.)));
       vec3 lumpy=textureLod(pavingDiffuse,site/11.,size+1.).rgb*lie.y+textureLod(pavingDiffuse,vec2(site.x,alt)/11.,size+1.).rgb*lie.z+textureLod(pavingDiffuse,vec2(site.y,alt)/11.,size+1.).rgb*lie.x;
       float lumps=dot(lumpy,vec3(1.))/stony;
       float grit=dot(textureLod(pavingDiffuse,(lie.y>.5?site:lie.z>lie.x?vec2(site.x,alt):vec2(site.y,alt))/3.7,size).rgb,vec3(1.))/stony;
       float stains=dot(textureLod(pavingDiffuse,(site.yx+vec2(alt,-alt))/67.,size+2.5).rgb,vec3(1.))/stony;
       rock*=clamp(.05+.42*lumps+.31*stains+.22*grit,.45,1.5)*(1.-.3*(1.-smoothstep(.5,.78,lumps)));
       float drift=dot(textureLod(map,vec2(site.x+.6*site.y,site.y-.6*site.x)/190.,max(size,4.)).rgb,vec3(1.))/mean;
       float bed=alt+.42*drift+.03*sin(site.x*.9);
       float streak=dot(textureLod(map,vec2(wall.x*.045,bed*.31),size).rgb,vec3(1.))/mean;
       strata=mix(1.,(1.-.3*pow(abs(cos(bed*2.9+1.3*sin(bed*1.7))),12.))*mix(mix(.74,1.2,clamp(.62*streak,0.,1.)),1.,.9*(1.-smoothstep(8.,24.,dist))),steep);
     }
     // Laid bare on purpose it is paler than where the slope alone tells it.
     float pale=vPark.y<0.?1.8:1.35;
     soil=mix(soil,vec3(1.36,1.24,1.02)*rock*light*pale*strata,bare);
     lot=mix(lot,vec3(.31,.285,.235)*strata,bare);
     // Earth trodden bare: the one ground that the picture shows quite black.
     float trodden=inPark?(1.-smoothstep(.04,.2,land.b+.07*(grain-1.)))*(1.-sealed)*(1.-bare):0.;
     soil=mix(soil,mix(vec3(.3,.236,.162),vec3(.235,.18,.12),mottling)*light*(.72+.28*grain),trodden);
     lot=mix(lot,mix(vec3(.3,.24,.17),vec3(.24,.19,.13),mottling),trodden);
     // Heights are above the lake: its edge is wet. The first map's coarse
     // ground dips as low some way inland, so there it stays dry.
     if(inPark)soil*=mix(vec3(.5,.54,.53),vec3(1.),smoothstep(.1,.42,alt+.05*mottling));
     soil=mix(oldSoil,soil,join);
     lot=mix(oldLot,lot,join);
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
   // Without a sun the shade is what the sky leaves: the day's hours together.
   occlusion=mix(occlusion,(dot(A,vec3(1.))+B.x+B.y)*.2,clouded);
   float bakeBorder=min(min(vLightUV.x,1.-vLightUV.x),min(vLightUV.y,1.-vLightUV.y));
   occlusion=mix(.84,occlusion,smoothstep(0.,.025,bakeBorder));
   float darkness=1.-smoothstep(6.35,7.9,solarHour)+smoothstep(16.7,18.1,solarHour);
   // In daylight the shadow map already removes the direct beam. Keep
   // diffuse sky and reflected wall light in the baked street canyons.
   vec3 shade=mix(vec3(.68,.74,.82),vec3(.27,.32,.4),darkness);
   // The shade is the sky's: a headlamp's beam (src/darkness.ts) lies on top of it.
   float byLamp=clamp(dot(torchlight,vec3(1.))/max(1e-4,dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(1.))),0.,1.);
   outgoingLight*=mix(mix(shade,vec3(1.15,1.05,.95),occlusion),vec3(1.),byLamp)*(1.-.36*soaked);
   outgoingLight+=diffuseColor.rgb*vec3(1.2,.7,.28)*gridPower*texture2D(lamps,vLightUV).r*darkness*smoothstep(0.,.015,bakeBorder);
   // To a thermal camera (src/heatShade.ts): asphalt is warmest, grass coldest,
   // and the afternoon's shadows still lie on both.
   if(heatOn.x>0.){
     heat=heatGround(diffuseColor.rgb,vViewPosition,${land ? 'green-1.1*max(parking*sealed,wide*smoothstep(.26,.97,cover.r))' : '-.8'})+heatSun.w*(A.z+B.x-1.);
   }
   #include <opaque_fragment>
  `
      )
    if (land) {
      const normal = T.ShaderChunk.normal_fragment_maps.replace(
        'texture2D( normalMap, vNormalMapUv ).xyz',
        // Grass is softer than the stones of the pattern beneath it.
        'mix(mix(texture2D(normalMap,vNormalMapUv).xyz,vec3(.5,.5,1.),join*max(.6*smoothstep(.8,.9,vPark.y),1.-smoothstep(.74,.9,vPark.y))),texture2D(pavingNormal,metres/3.15).xyz,sealed)'
      )
      s.fragmentShader =
        'varying vec2 vPark;uniform vec4 parkFrame;uniform sampler2D surveyMap,pavingDiffuse,pavingNormal,parkMap;\n' +
        survey +
        s.fragmentShader
          .replace('#include <map_fragment>', paved)
          .replace('#include <normal_fragment_maps>', normal)
      canopyLight(s)
    }
  }
}
