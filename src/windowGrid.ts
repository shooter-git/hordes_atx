import { gridPower,windTime } from './gridPower'
import { poolGlsl, poolPars, poolUniforms, poolVertex } from './poolLight'
import type { Texture } from 'three'
import { raw } from './column'
import { paint, shade, type Batch } from './mesh'
import { ageColor, ageGlsl, ageMetal, agePars, ageRough, ageVertex, finish, weatherUniforms } from './weathering'
import { skyGlsl, skyUniforms } from './skyLight'
import { townGlass } from './facadeSkin'

// These custom windows share the original opaque draw and depth buffer.
// Only the painted city material interprets these reserved UV coordinates.
// U stores bay position relative to -10000. V stores height in stories.
export function windowBand(g: Batch, cols: number, floor: number, phase: number) {
  const u = -10000 + phase
  g.uv.splice(-8, 8, u, floor, u + cols, floor, u + cols, floor + 1, u, floor + 1)
}
export function windowBox(g: Batch, stories: number, phase: number) {
  // BoxGeometry emits four distinct vertices for each face. Derive bay
  // count from the real edge length, including on rotated podiums.
  const start = g.pos.length / 3 - 24,
    pos = raw(g.pos)
  for (let face = 0; face < 6; face++) {
    const j = start + face * 4,
      p = 3 * j
    if (Math.abs(pos[p + 1] - pos[p + 7]) < 0.1) continue
    const length = Math.hypot(pos[p] - pos[p + 3], pos[p + 2] - pos[p + 5])
    const u = -10000 + phase + face * 43,
      v = u + Math.max(1, Math.round(length / 2.85))
    g.uv.splice(j * 2, 8, u, stories, v, stories, u, 0, v, 0)
  }
}
export function roundWindows(g: Batch, first: number, sides: number, stories: number, phase: number) {
  // CylinderGeometry has two rings and duplicates the seam. Exclude both caps.
  for (let ring = 0; ring <= 1; ring++)
    for (let i = 0; i <= sides; i++) {
      const k = 2 * (first + ring * (sides + 1) + i)
      g.uv[k] = -10000 + phase + i
      g.uv[k + 1] = ring ? 0 : stories
    }
}

// Three more reserved ranges light a surface after dark without a real lamp.
// Brick and plain walls store their distance from a row of fittings in V, so
// the wash fades above and below it. A floor stores its offset from one pool.
export const floodBrick = 14500,
  floodWall = 16500,
  floodPool = 17500
// Offices that keep more of their lights on, and a lobby that is never dark.
export const lateOffice = -2000,
  openLobby = -4000
// Formed concrete below garage fittings, beside the unlit range at 11000.
export const litDeck = 11200

// A wall painted with lines, from 8600: the plain wall in eight kinds, by the
// usual width of its lines, then the lines themselves by their own width. Red
// holds the shade at a corner and blue how much of the panel is black. A line that is hardly wider than a pixel turns into that grey, and so
// does the wall round it, so that nothing is left to flicker.
const lined = 8600,
  linedStep = 55,
  linedWide = (kind: number) => 0.02 * kind + 0.01
export const linedWall = (along: number, wide: number, line: boolean) =>
  lined + linedStep * (Math.max(0, Math.min(7, Math.round(wide * 50 - 0.5))) + (line ? 8 : 0)) + (along % (linedStep - 10))
const linedPaints = [0xdcdad1, 0x1b1b1d].map((c) => Array.from(shade(c)))
/** The grey of a wall with so much black on it. It is mixed as the eye weighs it: in the light alone a fifth of black would hardly show. */
export const linedGrey = (black: number) => linedPaints[0].map((v, i) => (Math.sqrt(v) + (Math.sqrt(linedPaints[1][i]) - Math.sqrt(v)) * black) ** 2)
const [linedPale, linedInk] = linedPaints.map((p) => `vec3(${p.map((v) => Math.sqrt(v).toFixed(5)).join()})`)
const linedGlsl = `
    float formed=-1.;
    if(vSuite.x>=${10000 + lined}. && vSuite.x<${10000 + lined + 16 * linedStep}.){
      float kind=floor((vSuite.x-${10000 + lined}.)/${linedStep}.);
      formed=mod(vSuite.x-${10000 + lined}.,${linedStep}.);
      float pixel=max(length(dFdx(vSuite)),length(dFdy(vSuite)));
      float melt=smoothstep(.5,1.2,pixel/(${linedWide(0)}+.02*mod(kind,8.)));
      // Far off the depth buffer no longer tells the lines from the wall.
      melt=max(melt,smoothstep(45.,75.,1./gl_FragCoord.w));
      vec3 paint=mix(kind<8.?${linedPale}:${linedInk},mix(${linedPale},${linedInk},vColor.b),melt);
      diffuseColor.rgb=vColor.r*paint*paint;
    }
`

// The UV channel already identifies the marked panes. Store a quantized
// probe row above the floor bits. Even the largest value is an exact
// Float32 integer and is unpacked before rasterization.
export function probeWindows(g: Batch, start: number, row: number) {
  const shift = 128 * (1 + Math.floor(row * 65536))
  const uv = raw(g.uv)
  for (let i = start; i < g.uv.length; i += 2) if (uv[i] < -5000) uv[i + 1] += shift
}

export function windowPaint(night: { value: number }, horizon: { value: Texture | null }, trailGrain: { value: Texture | null } = {value:null}) {
  const material = finish(paint.clone())
  material.customProgramCacheKey = () => 'custom-lit-bays-v16'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDarkness = night
    shader.uniforms.gridPower = gridPower
    shader.uniforms.uWindTime=windTime
    shader.uniforms.uHorizon = horizon
    shader.uniforms.uTrailGrain = trailGrain
    Object.assign(shader.uniforms, skyUniforms, poolUniforms, { ...weatherUniforms })
    shader.vertexShader =
      'uniform float uWindTime;\n#ifdef FINE_DETAIL\nvarying vec3 vAge;\n#endif\nvarying vec2 vSuite; varying vec3 vPooled; flat varying float vHorizon;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vSuite=vec2(uv.x+10000.,uv.y);
    if(uv.x>=13000. && uv.x<13002.){
      float t=uv.x-13000.;
      float wave=9.*t+uv.y*1.71-3.7*uWindTime;
      transformed.z+=t*(.118*sin(wave)+.055*sin(wave*1.67));
      transformed.y+=t*.071*sin(wave*.67);
    }
    float row=uv.x < -5000. ? floor(uv.y/128.) : 0.;
    vHorizon=(row-.5)/65536.;
    vSuite.y-=row*128.;
    ${ageVertex}${poolVertex()}
    `
      )
    shader.fragmentShader =
      'uniform float uDarkness,gridPower; uniform sampler2D uHorizon,uTrailGrain; varying vec2 vSuite; flat varying float vHorizon;\n' +
      poolPars +
      agePars +
      skyGlsl +
      townGlass +
      'float grit(vec2 p){return .68*texture2D(uTrailGrain,p*.5).g;}\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    ${linedGlsl}
    ${ageGlsl}
    // Sheet metal and printed cloth, from 18400, keep clear of the rain's streaks.
    if(vSuite.x>=18400. && vSuite.x<18600.){
      diffuseColor.rgb*=1.+.16*aged;
      masonry=min(masonry,.6);
    }else if(vHorizon<=0.){${ageColor}}else masonry=0.;
    // Concrete deck under the open steel trusses. In presets without
    // shadow maps, project the truss grid along the changing sun vector.
    if(vSuite.x>=22000. && vSuite.x<22100.){
      vec2 p=vSuite-vec2(22000.,0.);
      vec2 extent=vec2(25.7,15.43);
      vec2 d=min(p,extent-p);
      float rim=smoothstep(.0,.8,min(d.x,d.y));
      float sand=grit(p*.31);
      float fine=grit(p*1.71);
      diffuseColor.rgb*=(.59+.41*rim)*clamp(.646+2.1*sand+1.37*fine,.57,1.25);
      #if NUM_DIR_LIGHTS > 0 && !defined(USE_SHADOWMAP)
        vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
        vec2 ray=vec2(dot(sun.xz,vec2(.95354,.30124)),dot(sun.xz,vec2(.30124,-.95354)));
        vec2 point=p+ray*(6.39/max(.04,sun.y));
        vec2 pitch=extent/vec2(16.,5.);
        vec2 delta=abs(fract(point/pitch+.5)-.5)*pitch;
        vec2 inside=min(point,extent-point);
        float roof=smoothstep(-.06,.05,min(inside.x,inside.y));
        float grid=1.-smoothstep(.018,.116,min(delta.x,delta.y));
        diffuseColor.rgb*=1.-.37*roof*grid*(1.-uDarkness);
      #endif
    }
    // Formwork, pores and fine streaks on the exposed county concrete.
    if(vSuite.x>=21000. && vSuite.x<21400.)formed=vSuite.x-(vSuite.x<21200.?21000.:21200.);
    if(formed>=0.){
      vec2 p=vec2(formed,vSuite.y);
      float stain=grit(p*vec2(.52,.055));
      float sand=grit(p*.47);
      float pore=grit(p*1.65);
      diffuseColor.rgb*=clamp(.738+1.53*sand+1.15*stain+.62*pore,.64,1.27);
    }
    // Retain the pale aggregate on Butler and reuse high-frequency
    // luminance from the existing asphalt scan in metre space.
    if(vSuite.x>28000.){
      vec2 p=vec2(vSuite.x-32000.,vSuite.y)/4.1;
      float sandy=grit(p);
      float fine=grit(mat2(.61,-.79,.79,.61)*p*2.35);
      float coarse=grit(p*.36);
      diffuseColor.rgb*=clamp(.64+2.5*sandy+1.2*fine+.93*coarse,.55,1.42);
    }
    // Interlocking clay tiles, with the seams filtered out in the distance.
    if(vSuite.x>=16000. && vSuite.x<18000.){
      vec2 t=fract(vSuite);
      vec2 stepSize=fwidth(vSuite);
      float visibleTile=1.-smoothstep(.23,1.25,max(stepSize.x,stepSize.y));
      float ridge=sin(t.x*6.2831853);
      float tint=fract(sin(dot(floor(vSuite),vec2(.723,41.93)))*876.45)-.5;
      float shade=.16*ridge+.21*tint-.28*(1.-smoothstep(.0,.12,t.y));
      diffuseColor.rgb*=1.+visibleTile*shade;
    }
    bool washed=vSuite.x>=24000. && vSuite.x<26000.;
    if(washed || (vSuite.x>=11000. && vSuite.x<14000.)){
      bool brick=washed || vSuite.x<13000.;
      vec2 uv=vSuite-vec2(washed?24000.:brick?11000.:13000.,0.);
      vec2 stepSize=max(fwidth(uv),vec2(.001));
      uv.x+=mod(floor(uv.y),2.)*.5;
      vec2 block=floor(uv);
      // A sine of these coordinates repeats every few courses and smears
      // the wall into diagonal streaks. Fold the two axes together instead.
      vec3 fold=fract(vec3(block.xyx)*vec3(.1031,.1030,.0973));
      fold+=dot(fold,fold.yzx+33.33);
      float seed=fract((fold.x+fold.y)*fold.z);
      vec2 edge=.5-abs(fract(uv)-.5);
      vec2 seam=smoothstep(vec2(0.),(brick?vec2(.029,.058):vec2(.007,.013))+stepSize*.34,edge);
      float mask=1.-smoothstep(.38,1.22,max(stepSize.x,stepSize.y));
      diffuseColor.rgb*=1.+mask*((seed-.5)*(brick?.31:.112)+(1.-seam.x*seam.y)*(brick?.31:-.22));
    }
    `
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + ageRough)
        // Rough stone has no gloss: seen flat against the sun it would turn white, where no shadow lies on it.
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n    if(vSuite.x>28000.)reflectedLight.directSpecular*=.1;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + ageMetal)
        .replace(
          '#include <emissivemap_fragment>',
          `
    #include <emissivemap_fragment>${poolGlsl}
    // View-dependent reflected sky and nearby buildings on the historic
    // glazing. Use the same 256 bearings as the generic street material.
    // Derivatives must run outside the material and lighting branches.
    vec2 dxPane=max(fwidth(vSuite),vec2(.0001));
    // Butler Trail concrete, galvanized uprights and under-rail lamps.
    // Keep the glazing atlas and the rest of the shared batch untouched.
    if(vSuite.x>19500. && vSuite.x<19600.){
      vec2 p=vSuite-vec2(19600.,0.);
      float x=p.x+39.5;
      float bend=max(0.,-x-2.);
      float v=29.7-.011*bend*bend-.0033*max(x,0.)*max(x,0.);
      float edge=abs(p.y-v);
      float bay=length(p-vec2(-18.,33.56));
      float side=smoothstep(.24,2.62,edge);
      float spill=mix(.24+.76*side,.14+.7*smoothstep(.5,4.2,bay),1.-smoothstep(3.9,5.2,bay));
      float west=smoothstep(-70.35,-66.1,p.x+.78*(p.y-16.5));
      float east=1.-smoothstep(-18.2,-13.63,p.x+.21*(p.y-28.8));
      float lampReach=west*max(east,smoothstep(30.5,32.8,p.y));
      float under=1.-smoothstep(9.2,15.,abs(x));
      float station=p.x+.014*min(x,0.)*(p.y-30.);
      float joint=abs(fract(station/2.72)-.5)*2.72;
      float grain=fract(sin(dot(floor(p*182.),vec2(6.29,52.1)))*441.13)-.5;
      float close=1.-smoothstep(.005,.037,max(dxPane.x,dxPane.y));
      float panel=1.+.29*grain*close-.43*(1.-smoothstep(.002,.013+dxPane.x*.6,joint))*close;
      diffuseColor.rgb*=panel*(1.-.63*under)*(1.-.17*side);
      totalEmissiveRadiance+=vec3(.54,.235,.034)*panel*spill*lampReach*uDarkness*gridPower;
    }
    if(vSuite.x>19750. && vSuite.x<19850.){
      float h=vSuite.y;
      float light=smoothstep(.0,1.25,h)*(1.-smoothstep(1.2,1.31,h));
      totalEmissiveRadiance+=vec3(.92,.5,.092)*light*uDarkness*gridPower;
    }
    // Dark architectural glazing around the county public walks.
    // Keep the probe reflection but omit residential blinds and lit rooms.
    bool publicGlass=vSuite.x>=4600. && vSuite.x<4720.;
    if(vHorizon>0.){
      #ifdef FINE_DETAIL
      vec3 paneOut=inverseTransformDirection(normal,viewMatrix);
      vec3 toEye=normalize(cameraPosition-vAge);
      vec2 tilt=vec2(hashAt(floor(vSuite)+vHorizon*91.),hashAt(floor(vSuite)+7.3))-.5;
      vec3 paneRight=normalize(vec3(paneOut.z,0.,-paneOut.x)+1e-6);
      // Each light sits a hair out of true.
      vec3 ray=reflect(-toEye,normalize(paneOut+paneRight*(tilt.x*.02)+vec3(0.,tilt.y*.024,0.)));
      vec4 seen=townMirror(uHorizon,vHorizon,ray,vAge.y,.012);
      float sky=seen.a;
      #else
      vec3 eyeRay=inverseTransformDirection(-vViewPosition,viewMatrix);
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float bearing=atan(ray.x,ray.z)*.15915494+.5;
      vec3 cell=texture2D(uHorizon,vec2(bearing,vHorizon)).rgb;
      float dist=2400.*cell.g*cell.g;
      float level=cameraPosition.y+eyeRay.y*length(vViewPosition)+dist*ray.y/max(.015,length(ray.xz));
      float roof=400.*cell.r*cell.r-32.;
      float fade=1.2+dist*.017;
      float sky=dist<1.?1.:smoothstep(roof-fade,roof+fade,level);
      vec3 surface=mix(vec3(.071,.104,.138),vec3(.37,.30,.208),cell.b);
      float stripe=abs(fract(.277*level)-.5);
      surface*=.73+.27*smoothstep(.22,.45,stripe);
      surface=mix(surface,vec3(.072,.066,.061),smoothstep(.02,.61,-ray.y));
      vec3 air=mix(hazeEdge,hazeZenith,smoothstep(.05,.76,ray.y))/max(.08,1.-.85*uDarkness);
      #endif
      float glancing=1.-abs(dot(normalize(vViewPosition),normal));
      // A pane retains the same shade setting as the camera moves.
      // Fade narrow mullions before their pitch becomes subpixel.
      vec2 bay=fract(vSuite);
      vec2 cellId=floor(vSuite);
      vec2 edge=min(bay,1.-bay);
      float hashRoom=fract(sin(dot(cellId,vec2(13.361,81.12))+vHorizon*37.)*437.73);
      float shadeHeight=.12+.85*fract(hashRoom*17.3);
      float visible=1.-smoothstep(.13,.8,max(dxPane.x,dxPane.y));
      float fabric=publicGlass?0.:visible*smoothstep(.46,.6,hashRoom)*smoothstep(shadeHeight-dxPane.y,shadeHeight+dxPane.y,bay.y);
      float slat=1.-smoothstep(.21,.45,abs(fract(bay.y*24.)-.5));
      fabric*=1.-.28*slat*(1.-smoothstep(.015,.05,dxPane.y));
      vec2 jamb=smoothstep(vec2(.012,.024)-dxPane*.5,vec2(.033,.062)+dxPane*.5,edge);
      float frame=mix(1.,.43+.57*jamb.x*jamb.y,visible);
      #ifdef FINE_DETAIL
      float fresnel=pow(glancing,5.);
      float glaze=publicGlass?mix(.12,1.,fresnel):mix(.2,1.,fresnel);
      float day=clamp(hazeEdge.g*1.5,0.,1.);
      vec3 reflected=seen.rgb;
      // The room behind, by the size of the bay on the wall.
      vec2 bayStep=max(fwidth(vSuite),vec2(1e-6));
      vec2 baySize=clamp(vec2(length(fwidth(vAge.xz)),fwidth(vAge.y))/bayStep,vec2(.7),vec2(9.));
      vec3 into=-vec3(dot(toEye,paneRight),toEye.y,max(.06,dot(toEye,paneOut)));
      vec4 inside=roomBehind(bay*baySize,baySize,4.5,into,hashRoom);
      vec3 blind=mix(inside.rgb*.2*(1.-.7*max(0.,inside.a)),vec3(.36,.335,.285)*(1.-.28*slat*(1.-smoothstep(.015,.05,dxPane.y))),fabric)*.62*day/max(.08,1.-.85*uDarkness);
      #else
      float glaze=publicGlass?.155:.19+.35*glancing*glancing+.042*bay.y;
      vec3 reflected=mix(surface,air,sky)*(.78+.37*hashRoom);
      vec3 blind=vec3(.089,.078,.059)*fabric*(1.-.82*sky);
      #endif
      totalEmissiveRadiance+=frame*(glaze*reflected+blind)*(1.-.85*uDarkness);
      reflectedLight.directDiffuse*=frame;
      reflectedLight.indirectDiffuse*=frame;
      if(heatOn.x>0.)heat=heatPane(hashRoom,normal,vViewPosition)+.02*(1.-frame);
    }
    if(vSuite.x>=15200. && vSuite.x<15216. && uDarkness>.0001){
      float h=vSuite.y;
      float side=vSuite.x-15200.;
      float uplight=.38+.62*pow(abs(cos(side*.47)),2.);
      float shaft=.18+.24*(1.-smoothstep(23.,66.,h));
      float crown=.52+.2*(1.-smoothstep(80.,94.,h));
      float falloff=mix(shaft,crown,smoothstep(66.,72.,h));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.93,.82,.66)*falloff*uplight*uDarkness*gridPower;
    }
    if(vSuite.x>=24000. && vSuite.x<28000. && uDarkness>.0001){
      float glow;
      if(vSuite.x<27000.){
        vec2 p=vSuite.x<26000.?(vSuite-vec2(24500.,0.))*vec2(.305,.1016):vSuite-vec2(26500.,0.);
        float away=abs(p.y);
        float reach=.5+.46*away;
        float side=(fract(p.x/2.6)-.5)*2.6;
        glow=exp(-away/2.5)*mix(1.,exp(-side*side/(reach*reach)),.62)*(vSuite.x<26000.?1.25:2.2);
      }else{
        vec2 p=vSuite-vec2(27500.,0.);
        glow=.95*exp(-dot(p,p)/46.);
      }
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.16,.87,.56)*glow*uDarkness*gridPower;
    }
    if(vSuite.x>=21200. && vSuite.x<21400.){
      // One fitting to each parking bay, dim halfway between them.
      float bay=(fract((vSuite.x-21200.)/7.2)-.5)*7.2;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.84,.72,.52)*(.24+.86*exp(-bay*bay/4.4))*uDarkness*gridPower;
    }
    if(!publicGlass && vSuite.x<5000. && uDarkness>.0001){
      vec2 room=floor(vSuite);
      // Neighboring panes in the same suite share a light. A slow sunset
      // transition avoids flicker and a simultaneous switch at dusk.
      vec2 suite=vec2(floor((room.x+mod(room.y,2.))*.5),room.y);
      vec2 dice=fract(sin(vec2(dot(suite,vec2(12.66,47.49)),dot(room,vec2(4.87,71.3))))*4217.43);
      vec2 blur=clamp(dxPane*.48,.012,.45);
      vec2 local=fract(vSuite);
      vec2 pane=smoothstep(vec2(.085,.16)-blur,vec2(.085,.16)+blur,min(local,1.-local));
      float glass=pane.x*pane.y;
      float activeWindow=smoothstep(.65,.69,dice.x);
      // Late offices switch by the suite and now and then by the single pane.
      bool lobby=vSuite.x<-3000.;
      bool late=vSuite.x<-1000.;
      if(late)activeWindow=lobby?1.:max(smoothstep(.45,.49,dice.x)*step(.13,dice.y),step(.87,dice.y));
      vec3 tone=mix(vec3(1.,.59,.265),vec3(.53,.72,.89),smoothstep(.9,.98,dice.x));
      float coarse=smoothstep(.48,1.8,max(dxPane.x,dxPane.y));
      float inside=activeWindow*glass*(lobby?.7:.24+.5*dice.y)*(.72+.35*local.y);
      if(lobby)tone=vec3(1.,.72,.41);
      vec3 illumination=mix(tone*inside,vec3(.066,.047,.031)*(late?3.2:1.),coarse);
      totalEmissiveRadiance+=illumination*gridPower*smoothstep(.04,.89,uDarkness+.25*(dice.x-.5));
    }
    `
        )
  }
  return material
}
