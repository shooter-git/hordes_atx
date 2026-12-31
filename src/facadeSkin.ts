import * as T from 'three'
import { gridPower } from './gridPower'
import { skyGlsl, skyUniforms } from './skyLight'
import { finish, weatherGlsl, weatherUniforms } from './weathering'

// Which skyline probe a point in the street looks through, read from the
// same grid the vehicles use (streetRows in vehicleGlass.ts: 192 cells of 32 m,
// centred on the origin). tests/surfaces.test.ts holds the two together.
export const streetGrid = { cells: 192, metres: 32 }
const reach = streetGrid.cells * streetGrid.metres
export const streetRow = `
uniform sampler2D roadRows,roadAtlas;
float streetRowAt(vec2 site){return texture2D(roadRows,(site+${(reach / 2).toFixed(1)})/${reach.toFixed(1)}).r;}
`
// What a pane sees along a ray: the clear sky, or the most prominent
// surveyed neighbour on that bearing (pipeline/probes.py). The probe holds
// 256 bearings; blending two of them keeps the skyline from stepping.
// Notes on what follows, kept out of the text the page has to load, in order:
// - Across the street stands another wall of windows, lit by the same sky.
// - Below the horizon a pane mirrors the paving.
// - A box behind the pane: ceiling, floor, two side walls and a back.
//   'from' is where the eye meets the glass and 'into' its direction, in
//   metres. Returns the surface and how deep it lies; a ceiling fixture
//   comes back negative.
// - Without the finest work, only the far wall.
// - Furniture and doors, as dark blocks against the wall, set out along it.
export const townGlass = `
vec3 townSide(sampler2D probes,float row,float at,float level,float rise,float spread){
  vec3 q=texture2D(probes,vec2((at+.5)/256.,row)).rgb;
  float range=2400.*q.g*q.g;
  float top=400.*q.r*q.r-32.;
  float soft=.5+range*(.012+spread);
  float seen=level+range*rise;
  return vec3(range<1.?1.:smoothstep(top-soft,top+soft,seen),q.b,range);
}
vec4 townMirror(sampler2D probes,float row,vec3 ray,float level,float spread){
  float rise=ray.y/max(.02,length(ray.xz));
  float at=(atan(ray.x,ray.z)*.15915494+.5)*256.-.5;
  float i=floor(at),t=smoothstep(.1,.9,at-i);
  vec3 here=townSide(probes,row,i,level,rise,spread);
  float range=here.z;
#ifdef FINE_DETAIL
  vec2 q=mix(here.xy,townSide(probes,row,i+1.,level,rise,spread).xy,t);
#else
  vec2 q=here.xy;
#endif
  float seen=level+range*rise;
  vec2 bays=vec2(at*.0245*max(12.,range)/3.4,seen/3.6);
  vec2 cut=smoothstep(vec2(.18),vec2(.3),abs(fract(bays)-.5));
  float close=1.-smoothstep(60.,240.,range);
  vec3 wall=mix(vec3(.16,.155,.15),vec3(.42,.37,.30),fract(q.y*7.3));
  wall*=1.-.36*(1.-max(cut.x,cut.y))*close;
  wall=mix(wall,hazeEdge*.8,clamp(range/1500.,0.,.6));
  wall*=.25+.75*clamp(hazeEdge.g*1.7,0.,1.);
  wall=mix(wall,vec3(.15,.145,.135)*hazeEdge.g,smoothstep(.0,.35,-ray.y));
  float open=q.x*smoothstep(-.02,.03,ray.y);
  return vec4(mix(wall,clearSky(vec3(ray.x,abs(ray.y),ray.z)),open),open);
}
#ifndef FINE_DETAIL
vec4 roomBehind(vec2 from,vec2 size,float depth,vec3 into,float r){
  return vec4(mix(vec3(.5,.47,.41),vec3(.4,.43,.43),r),.999);
}
#else
vec4 roomBehind(vec2 from,vec2 size,float depth,vec3 into,float r){
  vec2 to=mix(from/max(vec2(1e-3),-into.xy),(size-from)/max(vec2(1e-3),into.xy),step(0.,into.xy));
  float end=depth/max(1e-3,-into.z);
  float hit=min(end,min(to.x,to.y));
  vec2 there=from+into.xy*hit;
  float back=clamp(-hit*into.z/depth,0.,1.);
  if(to.y<=min(end,to.x)){
    vec2 fixture=abs(fract(vec2(there.x/1.8,-hit*into.z/1.5))-.5);
    float lamp=smoothstep(.3,.24,fixture.x)*smoothstep(.16,.1,fixture.y);
    return into.y>0.?vec4(.62,.61,.57,lamp>.1?-lamp:back):vec4(.2,.165,.125,back);
  }
  float n=floor((to.x<end?-hit*into.z:there.x)*1.1);
  float low=step(there.y,(.8+1.1*fract(sin(n*7.1+r*40.)*91.))*step(.35,fract(sin(n*3.3+r*17.)*57.)));
  return vec4(mix(vec3(.52,.49,.43),vec3(.42,.45,.45),fract(r*91.7))*(1.-.62*low),back);
}
#endif
`

// Every wall the survey gives us only as an outline. UV counts bays across
// and storeys up; the family rides in steps of 256 storeys.
//   0 brick  1 limestone  2 3 10 curtain wall  4 civic stone  5 parking deck
//   6 stucco homes  7 worship  8 shop brick  9 arched brick  11 brick
//   12 folded precast  13+ campus brick
export function facadeSkin(night: { value: number }, horizon: { value: T.Texture | null }) {
  const m = finish(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }))
  m.customProgramCacheKey = () => 'facade-v6'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, skyUniforms, { uNight: night, gridPower, skyline: horizon, ...weatherUniforms })
    s.vertexShader =
      'attribute vec2 parcel; varying vec2 wall; varying vec3 wp, wallNormal; flat varying float seed, probeV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nwall=uv; wp=position; wallNormal=normal; seed=parcel.x;probeV=parcel.y;'
      )
    s.fragmentShader =
      'uniform float uNight,gridPower;uniform sampler2D skyline;varying vec2 wall;varying vec3 wp, wallNormal; flat varying float seed, probeV;\n' +
      weatherGlsl +
      skyGlsl +
      townGlass +
      s.fragmentShader
        .replace('#include <color_fragment>', `#ifdef FINE_DETAIL\n${skin}\n#else\n${plainSkin}\n#endif\n`)
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          #ifdef FINE_DETAIL
          normal=normalize(normal+mat3(viewMatrix)*relief);
          #endif
          `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          #ifndef FINE_DETAIL
          float pane=mask;
          vec3 glow=mask*(uNight*gridPower*step(.79,r)*vec3(1.,.61,.23)*.8+reflected*.085);
          #endif
          if(style==14.)totalEmissiveRadiance+=uNight*gridPower*(1.-pane)*vec3(.69,.34,.095)*(.47+.53*cell.y);
          totalEmissiveRadiance+=glow;`
        )
        // To a thermal camera (src/heatShade.ts): cold panes in the masonry, and open decks that keep the day.
        .replace(
          '#include <opaque_fragment>',
          `if(heatOn.x>0.)heat=mix(heatOf(diffuseColor.rgb,normal,vViewPosition,0.),style==5.?heatOn.z+.05:heatPane(r,normal,vViewPosition),pane);
          #include <opaque_fragment>`
        )
  }
  return m
}

// The same walls for Low, and Medium on phones: one read of the skyline and
// flat panes, with no recess, room, relief or stains.
// Notes on what follows, kept out of the text the page has to load, in order:
// - The most prominent surveyed neighbor in this bearing, baked per
//   footprint.
// - Vary the depth visible through individual panes. A high sky reflection
//   obscures blinds while shaded rooms pick up the street.
const plainSkin = `
#include <color_fragment>
 vec2 p=vec2(wall.x,mod(wall.y,256.0));
 float style=floor(wall.y/256.0);
 vec2 cell=fract(p);
 float r=fract(sin(dot(floor(p),vec2(16.213,35.97))+seed)*4375.891);
 float glass=float(style==2.||style==3.||style==10.);
 vec2 inset=mix(vec2(.18,.17),vec2(.022,.055),glass);
 if(style==1.)inset=vec2(.105,.23);
 if(style==4.)inset=vec2(.25,.14);
 if(style==5.)inset=vec2(.03,.16);
 if(style==6.)inset=vec2(.09,.11);
 if(style==7.)inset=vec2(.2,.09);
 if(style==9.)inset=vec2(.165,.135);
 if(style==10.)inset=vec2(.037,.18);
 if(style==11.)inset=vec2(.16,.075);
 if(style==12.)inset=vec2(.125,.138);
 if(style>=13.)inset=vec2(.178,.165);
 vec2 edge=min(cell,1.0-cell);
 float aa=max(.001,min(.14,fwidth(p.x)+fwidth(p.y)));
 float opening=min(edge.x-inset.x,edge.y-inset.y);
 if(style==7.||style==9.)opening=min(opening,.31-length(vec2(cell.x-.5,max(0.,cell.y-.58))));
 float mask=smoothstep(0.,aa,opening);
 vec3 viewDir=normalize(wp-cameraPosition);
 vec3 refl=reflect(viewDir,normalize(wallNormal));
 float bearing=atan(refl.x,refl.z);
 vec3 probe=texture2D(skyline, vec2(bearing*.15915494+.5,probeV)).rgb;
 float range=2400.*probe.g*probe.g;
 float surfaceY=wp.y+range*refl.y/max(.015,length(refl.xz));
 float top=400.*probe.r*probe.r-32.;
 float blur=.75+range*.025;
 float sky=mix(1.,smoothstep(top-blur,top+blur,surfaceY),step(1.,range));
 vec3 skyTint=mix(hazeEdge,hazeZenith,smoothstep(.04,.69,refl.y));
 vec3 neighbor=mix(vec3(.043,.066,.078),vec3(.235,.218,.186),probe.b);
 float band=abs(fract(surfaceY*.264)-.5);
 float glassStrip=1.-smoothstep(.26,.44,band);
 neighbor*=1.-.38*glassStrip*(1.-smoothstep(50.,225.,range));
 neighbor=mix(neighbor,vec3(.034,.038,.036),smoothstep(.14,.76,-refl.y));
 vec3 reflected=mix(neighbor*(1.1-.86*uNight),skyTint,sky);
 vec3 glazing=reflected*(.24+r*.32+glass*.3);
 float facing=abs(dot(viewDir,normalize(wallNormal)));
 glazing*=mix(1.38,.72,facing);
 float room=1.-smoothstep(.04,.74,sky);
 float blind=1.-smoothstep(.22,.27,abs(r-.46));
 float lower=.34+.52*fract(r*36.7);
 float drape=blind*smoothstep(lower-aa,lower+aa,cell.y);
 float slat=1.-smoothstep(.21,.46,abs(fract(p.y*19.)-.5));
 vec3 interior=mix(vec3(.021,.035,.047),vec3(.117,.102,.078),r);
 interior*=1.-.21*slat*(1.-smoothstep(.012,.047,aa));
 glazing+=room*(1.-uNight)*interior*(.22+.68*drape);
 glazing*=1.-(1.-glass)*.47*(1.-smoothstep(.0,.088+aa,1.-cell.y-inset.y));
 if(style==5.) glazing=vec3(.025,.027,.028)+vec3(.02,.017,.014)*step(.48,cell.y);
 if(style==7.) glazing=mix(vec3(.121,.034,.027),vec3(.025,.061,.11),step(.32,r));
 if(style==6.) glazing*=mix(.39,1.,smoothstep(.27,.32,cell.y));
 glazing*=1.-.5*step(.92,cell.y);
 vec2 row=vec2(p.x*8.+.5*mod(floor(p.y*22.),2.),p.y*22.);
 float brick=max(step(.94,fract(row.y)),step(.96,fract(row.x)))*float(style==0.||style==8.||style==9.||style==11.)*.22*(1.-smoothstep(12.,56.,distance(wp,cameraPosition)));
 float border=step(.1,mask)*(1.-smoothstep(0.,.027,min(edge.x-inset.x,edge.y-inset.y)));
 glazing*=1.-.52*border;
 glazing*=1.-.52*(1.-smoothstep(0.,.012,abs(cell.x-.5)))*(1.-glass);
 glazing+=vec3(.065,.058,.051)*smoothstep(.57,.61,cell.y)*step(r,.32);
 float sill=1.-smoothstep(.0,.052+aa,abs(opening));
 float shadow=1.-.4*smoothstep(.76,.96,cell.y);
 if(style==1.||style==4.||style==8.)shadow*=1.-.35*(1.-smoothstep(0.,.033,edge.y));
 vec3 cladding=diffuseColor.rgb*(1.-brick)*shadow;
 if(style>=13.){
   cladding/=mix(1.,shadow,.73);
   glazing*=vec3(.54,.47,.44);
   glazing=mix(glazing,cladding*.74,(1.-smoothstep(.013,.022+aa*.22,abs(cell.x-.5)))*(1.-smoothstep(.2,.6,aa)));
   cladding*=1.-.43*(1.-smoothstep(.012,.04+aa,abs(cell.y-.15)))*step(.16,edge.x);
 }
 if(style==12.){
   float direction=mod(floor(p.y)+floor(p.x),2.)*2.-1.;
   float fold=smoothstep(-.05,.05,cell.y-.5+direction*(cell.x-.5));
   cladding*=mix(.68,1.31,fold)*(.76+.57*smoothstep(0.,24.,p.y));
   glazing*=.8+.2*step(.38,cell.y);
 }
 cladding*=1.+sill*.45;
 cladding*=1.-(style>=13. ? .066 : .26)*(1.-smoothstep(.014,.055,edge.x));
 glazing*=.60+.40*smoothstep(0.,.1,opening);
 diffuseColor.rgb=mix(cladding,glazing,mask);
 diffuseColor.rgb*=.76+.24*smoothstep(0.,1.,p.y);
 if(style==3.)diffuseColor.rgb*=mix(vec3(1.),vec3(.51,.66,.73),mask);
`

// Notes on what follows, kept out of the text the page has to load, in order:
// - Metres in a bay and a storey, from the wall itself.
// - The sill sits higher than the head is low.
// - Look into the recess: shift by the eye's slant to where the pane is.
// - Frames: a meeting rail or a centre mullion, and the sash round it.
// - The film and the wall maps are read outside the branch: a texture needs
//   its neighbours' coordinates. Everything behind the glass is skipped on
//   masonry.
// - Each pane is a hair out of true, so a tower never mirrors in one piece.
// - The room behind: ceiling, floor, two side walls and a back, with the
//   light dying away from the window.
// - Blinds let down to a different height in half the windows.
// - Dust on the outside of glass nobody has washed since the outbreak.
// - A few are smashed, a few low ones boarded over.
// - Modular brick: 203 mm by 68 mm with its joint, half bond.
// - Ashlar, precast or stucco: joints at the module each really comes in.
// - Lintel, stone sill and the shadow under it.
// - Rain washes dirt off each end of a sill and down the wall.
// - Splash and dust at the foot of the wall.
// - Aluminium caps catch a line of light; back-painted glass at each floor.
// - The head of a recess is dark, its sill bright.
// - An open deck: the slab edge above, a guard rail, darkness and cars.
// - Shade under the head where the wall overhangs the glass.
const skin = `
#include <color_fragment>
vec2 p=vec2(wall.x,mod(wall.y,256.));
float style=floor(wall.y/256.);
vec2 cell=fract(p),id=floor(p);
float r=fract(sin(dot(id,vec2(16.213,35.97))+seed)*4375.891);
float r2=fract(r*91.7),r3=fract(r*713.3);
bool curtain=style==2.||style==3.||style==10.;
bool brickwork=style==0.||style==8.||style==9.||style==11.||style>=13.;
vec2 pw=max(fwidth(p),vec2(1e-6));
vec2 size=clamp(vec2(length(fwidth(wp.xz)),fwidth(wp.y))/pw,vec2(.6),vec2(12.));
float px=max(pw.x*size.x,pw.y*size.y);
vec2 at=p*size;
vec3 toEye=cameraPosition-wp;
float eyeRange=length(toEye);toEye/=eyeRange;
vec3 out3=normalize(wallNormal);out3*=sign(dot(out3,toEye)+1e-5);
vec3 along=normalize(cross(vec3(0.,1.,0.),out3));
along*=dot(dFdx(wp),along)*dFdx(p.x)+dot(dFdy(wp),along)*dFdy(p.x)<0.?-1.:1.;
vec3 ray=vec3(dot(toEye,along),toEye.y,max(.06,dot(toEye,out3)));

vec2 inset=vec2(.22,.2);
float reveal=.17;
if(style==1.)inset=vec2(.15,.24);
if(curtain){inset=vec2(.022,.03);reveal=.05;}
if(style==4.){inset=vec2(.27,.17);reveal=.28;}
if(style==5.){inset=vec2(.0,.16);reveal=.5;}
if(style==6.)inset=vec2(.16,.17);
if(style==7.){inset=vec2(.24,.12);reveal=.3;}
if(style==9.)inset=vec2(.19,.15);
if(style==10.)inset=vec2(.03,.04);
if(style==11.)inset=vec2(.18,.12);
if(style==12.){inset=vec2(.14,.15);reveal=.3;}
if(style>=13.)inset=vec2(.2,.18);
vec2 lo=vec2(inset.x,inset.y*1.25),hi=vec2(1.-inset.x,1.-inset.y*.62);
if(curtain||style==5.){lo=vec2(inset.x,inset.y);hi=1.-lo;}
vec2 aa=min(pw,vec2(.5));
vec2 edgeLo=(cell-lo),edgeHi=(hi-cell);
vec2 inside=min(edgeLo,edgeHi)*size;
float opening=min(inside.x,inside.y);
bool arched=style==7.||style==9.;
float bow=hi.y-.5*(hi.x-lo.x)*size.x/size.y;
if(arched&&cell.y>bow)opening=min(opening,.5*(hi.x-lo.x)*size.x-length(vec2(cell.x-.5,cell.y-bow)*size));
float near=1.-smoothstep(.03,.16,px);
float hole=smoothstep(-.5*px,.5*px+.004,opening);

vec2 slide=-ray.xy/ray.z*reveal/size*near;
vec2 deep=cell+slide;
vec2 deepIn=min(deep-lo,hi-deep)*size;
float paneEdge=min(deepIn.x,deepIn.y);
if(arched&&deep.y>bow)paneEdge=min(paneEdge,.5*(hi.x-lo.x)*size.x-length(vec2(deep.x-.5,deep.y-bow)*size));
float inPane=smoothstep(-.004-px*.5,.004+px*.5,paneEdge);
vec2 uvPane=clamp((deep-lo)/(hi-lo),0.,1.);
vec2 paneSize=(hi-lo)*size;

float bar=.034;
float sash=paneEdge;
float split=curtain?1e3:abs(deep.x-.5)*size.x;
if(style==0.||style==8.||style==11.||style>=13.)split=abs(uvPane.y-.52)*paneSize.y;
if(style==6.)split=min(split,abs(uvPane.y-.24)*paneSize.y);
float frame=1.-smoothstep(bar,bar+.008+px,min(sash-.012,split));
if(curtain)frame=max(1.-smoothstep(.028,.036+px,paneEdge),.8*(1.-smoothstep(.02,.03+px,abs(cell.y-.27)*size.y)));
frame*=1.-smoothstep(.1,.5,px);
vec3 frameTone=mix(vec3(.05,.048,.045),vec3(.5,.48,.43),step(.5,fract(seed*3.71)));
if(curtain)frameTone=mix(vec3(.07,.075,.08),vec3(.33,.35,.36),step(.5,fract(seed*3.71)));

vec3 film=texture2D(weatherMap,vec2(at.x+wp.y*.13,at.y)/3.1).rgb;
float day=clamp(hazeEdge.g*1.5,0.,1.);
vec4 seen=vec4(0.);
vec3 glow=vec3(0.),coat=vec3(1.);
float mirror=0.,lamp=0.;
bool homely=!curtain&&style!=5.;
float fate=fract(r*57.13+seed);
if(hole>0.){
vec3 tip=along*((r-.5)*.021+.006*sin(uvPane.y*3.1+r*6.))+vec3(0.,(r2-.5)*.024+.007*sin(uvPane.x*3.1+r2*6.),0.);
vec3 mirrored=reflect(-toEye,normalize(out3+tip));
seen=townMirror(skyline,probeV,mirrored,wp.y,.012);
float facing=clamp(dot(toEye,out3),0.,1.);
float fresnel=pow(1.-facing,5.);
mirror=curtain?mix(.27,1.,fresnel):mix(.075,1.,fresnel);
if(style==2.)coat=vec3(.78,.92,1.02);
if(style==3.)coat=vec3(.68,.88,.95);
if(style==10.)coat=vec3(.86,.93,.95);

float depth=curtain?6.:3.6;
vec3 into=vec3(-ray.xy,-ray.z);
vec2 spot=(curtain?cell:uvPane)*paneSize;
vec2 roomSize=curtain?vec2(size.x,size.y):paneSize*vec2(1.35,1.12);
vec2 from=curtain?at-floor(vec2(p.x/3.,p.y))*vec2(3.*size.x,size.y):spot+vec2(.17,.02)*paneSize;
if(curtain)roomSize.x*=3.;
vec4 inRoom=roomBehind(from,roomSize,depth,into,r);
vec3 room=inRoom.rgb;
lamp=inRoom.a<0.?-inRoom.a:0.;
float back=clamp(inRoom.a,0.,1.);
vec3 daylit=room*(.21*day)*(1.-.72*back);
bool on=r3>.79;
vec3 bulb=mix(vec3(1.,.66,.32),vec3(.82,.9,1.),step(.62,r2));
vec3 lit=(room*(.52-.2*back)+lamp*2.2)*bulb*uNight*gridPower*float(on);
vec3 interior=daylit+lit;
float shadeLine=r2<.55?1.-.78*fract(r2*17.):2.;
float slats=.8+.2*smoothstep(.2,.45,abs(fract(uvPane.y*paneSize.y*18.)-.5))*(1.-smoothstep(.006,.03,px))+.0;
float blind=curtain?0.:smoothstep(shadeLine-aa.y,shadeLine+aa.y,uvPane.y);
vec3 cloth=mix(vec3(.52,.49,.42),vec3(.62,.62,.6),r)*slats;
interior=mix(interior,cloth*(.34*day+uNight*gridPower*float(on)*.34*bulb),blind);
vec3 view=interior*(curtain?.45:.86)*coat;
glow=mix(view,seen.rgb*coat,mirror);
float sunGlint=pow(max(0.,dot(mirrored,hazeSun)),900.)*seen.a*smoothstep(0.,.05,hazeSun.y)*skyDeck.y;
glow+=vec3(1.,.88,.7)*sunGlint*(curtain?9.:5.);
float dust=.05+.16*film.b+.1*smoothstep(.5,.75,film.g)+.12*(1.-smoothstep(0.,.18,uvPane.y));
glow*=1.-dust;

if(homely&&fate<.011&&px<.25){
  vec2 q=(uvPane-vec2(.5,.48))*paneSize;
  float a=atan(q.y,q.x);
  float jag=min(paneSize.x,paneSize.y)*(.26+.09*sin(a*2.+r*9.)+.07*sin(a*5.+r2*20.)+.14*abs(fract(a*1.75+r+.3*sin(a*3.))-.5));
  float gone=1.-smoothstep(-.004-px,.004+px,length(q)-jag);
  float web=1.-smoothstep(.0,.006+px,abs(fract(a*1.75+r+.3*sin(a*3.))-.5)*length(q)*.6);
  glow=mix(glow+.05*web*day,interior*.5+vec3(.006),gone);
}
}
float board=homely&&id.y<1.5&&fate>.955?1.:0.;

vec3 wallTone=diffuseColor.rgb;
vec3 relief=vec3(0.);
vec3 grit=texture2D(weatherMap,vec2(at.x+wp.y*.07,at.y)/2.3).rgb;
vec3 aged=texture2D(weatherMap,vec2(at.x+seed*7.,wp.y)/11.7).rgb;
if(brickwork){
  vec2 b=at/vec2(.203,.0677);
  b.x+=.5*mod(floor(b.y),2.);
  vec2 bid=floor(b),bf=(fract(b)-.5)*vec2(.203,.0677);
  float fine=1.-smoothstep(.012,.05,px);
  float tint=hashAt(bid+seed);
  vec2 joint=vec2(.0965,.0289)-abs(bf);
  float mortar=(1.-smoothstep(-.0015,.0025+px*.5,min(joint.x,joint.y)))*fine;
  wallTone*=1.+fine*((tint-.5)*.34-.22*step(.93,tint));
  wallTone=mix(wallTone*(.97-.05*(1.-fine)),mix(wallTone,vec3(.46,.43,.37),.62)*.88,mortar);
  relief+=fine*(along*sign(bf.x)*(1.-smoothstep(.0,.006,joint.x))+vec3(0.,1.,0.)*sign(bf.y)*(1.-smoothstep(.0,.006,joint.y)))*.55*(1.-smoothstep(.004,.014,px));
}else if(!curtain){
  vec2 module=style==6.?vec2(size.x,size.y):style==5.?vec2(size.x*2.,1.2):style==12.?size:vec2(1.22,.61);
  vec2 b=at/module;
  if(style==1.||style==4.||style==7.)b.x+=.5*mod(floor(b.y),2.);
  vec2 bf=(.5-abs(fract(b)-.5))*module;
  float tint=hashAt(floor(b)+seed);
  float line=(1.-smoothstep(.003,.006+px,min(bf.x,bf.y)))*(1.-smoothstep(.05,.25,px));
  wallTone*=1.+(style==6.||style==5.?.04:.13)*(tint-.5);
  wallTone*=1.-.4*line;
}
if(homely&&px<.4){
  float x=min(cell.x-lo.x,hi.x-cell.x)*size.x;
  float under=(lo.y-cell.y)*size.y;
  float over=(cell.y-hi.y)*size.y;
  float sill=smoothstep(-.09-px,-.09,x)*smoothstep(-px,0.,under)*(1.-smoothstep(.11,.11+px,under));
  float head=smoothstep(-.12-px,-.12,x)*smoothstep(-px,0.,over)*(1.-smoothstep(.2,.2+px,over))*(arched?0.:1.);
  vec3 stone=mix(vec3(.52,.47,.38),wallTone*1.12,.35);
  wallTone=mix(wallTone,stone,max(sill,brickwork?head:head*.5));
  relief+=vec3(0.,1.,0.)*(sill*(1.-smoothstep(0.,.05,under))-sill*smoothstep(.07,.11,under))*.8;
  float drop=smoothstep(-.12,-.05,x)*smoothstep(.1,.125,under)*(1.-smoothstep(.13,.34,under));
  wallTone*=1.-.36*drop;
  float ends=1.-smoothstep(.0,.16,abs(x+.05));
  wallTone*=1.-.34*ends*smoothstep(.1,.2,under)*(1.-smoothstep(.3,1.6,under))*(.35+aged.b);
}
if(style==12.){
  float direction=mod(id.y+id.x,2.)*2.-1.;
  float fold=smoothstep(-.05,.05,cell.y-.5+direction*(cell.x-.5));
  wallTone*=mix(.72,1.22,fold);
}
float stone=curtain?.25:1.;
wallTone*=1.+stone*((grit.r-.5)*.26*(1.-smoothstep(.02,.1,px))+(aged.g-.5)*.4-.26*aged.b);
wallTone*=mix(vec3(.7,.66,.6),vec3(1.),smoothstep(0.,.9+.5*aged.g,at.y));
if(curtain){
  wallTone=frameTone*(1.+.3*(aged.g-.5));
}

float side=1.-inPane;
vec3 cheek=wallTone*(brickwork?.82:.9);
cheek*=deep.y>hi.y?.42:deep.y<lo.y?1.05:.74;
vec3 filled=frameTone;
float solid=max(side,frame);
vec3 opaque=mix(filled,cheek,side);
if(curtain){
  float spandrel=smoothstep(.27+aa.y,.27-aa.y,cell.y);
  glow=mix(glow,seen.rgb*coat*(mirror*.8)+vec3(.012,.016,.02)*day,spandrel);
}
if(style==5.){
  float rail=smoothstep(.42+aa.y,.42-aa.y,uvPane.y);
  opaque=mix(wallTone*.92,vec3(.02),1.-rail);
  solid=max(side,rail);
  glow=vec3(.012,.013,.014)*day+vec3(.32,.27,.2)*uNight*gridPower*lamp*.5;
}
if(style==7.)glow*=mix(vec3(1.),mix(vec3(.9,.3,.25),vec3(.3,.45,.85),step(.5,r2)),.55);
if(board>0.){
  float sheet=hashAt(vec2(id.x,floor(uvPane.y*1.99))+seed);
  float gap=smoothstep(.004,.012+px,abs(fract(uvPane.y*1.99+.02)-.02)*paneSize.y*.5);
  opaque=mix(opaque,vec3(.44,.31,.17)*(.7+.35*sheet+.5*(film.b)+.4*(film.r-.5))*(.4+.6*gap),inPane);
  solid=1.;
}
float hood=1.-smoothstep(0.,reveal*1.6,(hi.y-deep.y)*size.y);
glow*=1.-.45*hood*(1.-float(curtain));
float pane=hole*(1.-solid);
diffuseColor.rgb=mix(wallTone,mix(vec3(.02),opaque,solid),hole);
diffuseColor.rgb*=1.-hole*(.3*hood)*(1.-float(curtain));
relief*=1.-hole;
glow*=pane;
`
