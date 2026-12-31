import { gridPower } from './gridPower'
import { poolGlsl, poolPars, poolUniforms, poolVertex, shopLow } from './poolLight'
import { paint, type Batch } from './mesh'
import { ageColor, ageGlsl, ageMetal, agePars, ageRough, ageVertex, finish, weatherUniforms } from './weathering'
import { shopAtlas } from './shopAtlas'
import { streetRow, townGlass } from './facadeSkin'
import { skyGlsl, skyUniforms } from './skyLight'
import { streetUniforms } from './vehicleGlass'

// Last quad only. Encode tile index, orientation, width (half metres) and
// dimmer in reserved UVs. Standard mesh UVs pass through unchanged.
export function display(g: Batch, kind: number, width: number, seed: number) {
  const u = -512 + kind * 4 + (seed % 2) * 2
  const v = 2 * (Math.min(99, Math.round(width * 2)) + (seed % 29) * 100)
  const k = g.uv.length - 8
  for (let i = 0; i < 4; i++) {
    g.uv[k + 2 * i] = u + (i === 1 || i === 2 ? 0.99 : 0.01)
    g.uv[k + 2 * i + 1] = v + (i >= 2 ? 0.99 : 0.01)
  }
}

// Last quad only: plain glazing with a dim room behind it, for upstairs
// windows and anything that isn't a shop. Width in metres.
export function glassPane(g: Batch, width: number, seed: number) {
  display(g, 13, width, seed)
}

const varying = 'varying vec2 vShop; varying vec3 vShopEye;\n'
export function shopPaint(night: { value: number }) {
  const m = finish(paint.clone())
  m.customProgramCacheKey = () => 'street-interiors-v9'
  m.onBeforeCompile = (s) => {
    s.uniforms.shopAtlas = { value: shopAtlas() }
    s.uniforms.shopNight = night
    s.uniforms.gridPower = gridPower
    Object.assign(s.uniforms, skyUniforms, streetUniforms, poolUniforms, { ...weatherUniforms })
    s.vertexShader =
      '#ifdef FINE_DETAIL\nvarying vec3 vAge;\n#endif\nvarying vec3 vPooled;\n' +
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vShop=uv;
    ${ageVertex}${poolVertex(shopLow)}
    vShopEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   `
      )
    s.fragmentShader =
      varying +
      'uniform sampler2D shopAtlas; uniform float shopNight,gridPower;\n' +
      poolPars +
      agePars +
      skyGlsl +
      townGlass +
      streetRow +
      s.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>${ageGlsl}if(vShop.x> -100.){${ageColor}}else masonry=0.;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + ageRough)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + ageMetal)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + poolGlsl)
        .replace(
        '#include <opaque_fragment>',
        `
    if(heatOn.x>0.&&vShop.x< -100.)heat=heatPane(fract(floor(vShop.y*.005)*.371),normal,vViewPosition);
    if(vShop.x< -100.){
      #ifdef FINE_DETAIL
      vec3 shopAt=cameraPosition-vShopEye;
      #endif
      vec2 code=vec2(vShop.x+512.,vShop.y);
      vec2 windowUV=clamp((fract(code)-.01)/.98,0.,1.);
      float id=floor(code.x*.25);
      float dimmer=floor(code.y*.005)/28.;
      if(id>12.5){
        #ifdef FINE_DETAIL
        vec3 N=normalize(cross(dFdx(shopAt),dFdy(shopAt)));
        vec3 E=normalize(vShopEye);
        N*=sign(dot(N,E));
        vec3 right=normalize(vec3(N.z,0.,-N.x)+1e-6);
        float r=fract(code.y*.005*.371+id*.13);
        vec2 span=vec2(max(.6,mod(floor(code.y*.5),100.)*.5),0.);
        span.y=clamp(fwidth(shopAt.y)/max(1e-6,fwidth(windowUV.y)),.5,6.);
        vec3 into=-vec3(dot(E,right),E.y,max(.06,dot(E,N)));
        vec4 box=roomBehind(windowUV*span*vec2(.8,.9)+span*vec2(.1,.05),span,3.6,into,r);
        float day=clamp(hazeEdge.g*1.5,0.,1.);
        vec3 room=box.rgb*(.19*day*(1.-.7*max(0.,box.a))+step(.72,r)*.4*shopNight*gridPower*vec3(1.,.7,.4));
        float hem=r<.6?1.-.7*fract(r*13.):2.;
        room=mix(room,vec3(.5,.47,.4)*(.3*day+.25*step(.72,r)*shopNight*gridPower),smoothstep(hem-.01,hem+.01,windowUV.y));
        vec3 bent=reflect(-E,normalize(N+right*(r-.5)*.022+vec3(0.,(fract(r*7.)-.5)*.024,0.)));
        vec4 seen=townMirror(roadAtlas,streetRowAt(shopAt.xz),bent,shopAt.y,.012);
        float f=.085+.915*pow(1.-clamp(dot(E,N),0.,1.),5.);
        float dirt=.06+.16*ageFine.b+.1*(1.-smoothstep(0.,.15,windowUV.y));
        outgoingLight=mix(room,seen.rgb,f)*(1.-dirt)+outgoingLight*dirt*2.;
        #else
        // Low: a dim room, some blinds and lamps, and a little of the sky.
        float r=fract(code.y*.005*.371+id*.13);
        float hem=step(r<.6?1.-.7*fract(r*13.):2.,windowUV.y);
        float lamp=step(.72,r)*shopNight*gridPower;
        outgoingLight=mix(vec3(.035,.036,.034)*hazeEdge.g+lamp*vec3(.4,.28,.16),vec3(.5,.47,.4)*(.42*hazeEdge.g+.25*lamp),hem)
          +mix(hazeEdge,hazeZenith,windowUV.y)*.09;
        #endif
      }else if(id>9.5){
        // A moving eye sees adjacent slices of a shared wall through the
        // mullions. The foreground pendants travel against the distant wall.
        float scene=id-10.;
        float bay=floor(code.y*.005);
        float count=scene<.5?7.:(scene<1.5?6.:9.);
        float width=mod(floor(code.y*.5),100.)*.5*count;
        vec3 N=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        vec3 E=normalize(vShopEye);
        float view=abs(dot(E,N));
        vec2 ray=vec2(dot(E,vec3(N.z,0.,-N.x)),E.y)/max(view,.44)/vec2(width,2.24);
        vec2 pane=vec2((bay+windowUV.x)/count,windowUV.y)-.5;
        vec2 farUV=clamp(.5+pane*vec2(.78,.74)-ray*1.45,.015,.985);
        vec2 closeUV=clamp(.5+pane*vec2(.94,.87)-ray*.39,.015,.985);
        vec2 orig=vec2(2.+340.*scene,384.);
        vec2 tile=vec2(340.,96.);
        vec2 atlas=vec2(1024.,576.);
        vec3 wall=texture2D(shopAtlas,(orig+tile*farUV)/atlas).rgb;
        vec4 front=texture2D(shopAtlas,(orig+vec2(0.,96.)+tile*closeUV)/atlas);
        vec3 room=mix(wall,front.rgb,front.a);
        float glow=(.52+.51*shopNight)*(.43+.57*smoothstep(.12,.78,view));
        float haze=(.028+.14*pow(1.-clamp(view,0.,1.),3.))*(1.-.92*shopNight);
        outgoingLight=outgoingLight*.22+room*glow*mix(.32-.28*shopNight,1.,gridPower)+vec3(.49,.78,1.)*haze;
      }else if(id>8.5){
        // A shallow apron catches warm shop light. The outer edge rolls
        // off to the street's existing ambient level.
        vec2 q=(windowUV-vec2(.5,.89))*vec2(2.2,1.15);
        float pool=max(0.,1.-dot(q,q));
        vec2 local=fract(windowUV*vec2(4.,2.));
        vec2 seam=min(local,1.-local);
        float joints=smoothstep(.0,.026,min(seam.x,seam.y));
        outgoingLight=(outgoingLight+vec3(.36,.22,.11)*pool*pool*shopNight*gridPower)*(.71+.29*joints);
      }else if(id>7.5){
        // Linear fixtures recessed into a fascia or a civic wall sconce.
        float falloff=1.-.47*abs(2.*windowUV.y-1.);
        outgoingLight+=vec3(1.,.73,.40)*falloff*gridPower*(.21+1.7*shopNight);
      }else{
        #ifdef FINE_DETAIL
        vec3 N=normalize(cross(dFdx(shopAt),dFdy(shopAt)));
        vec3 E=normalize(vShopEye);
        N*=sign(dot(N,E));
        vec3 right=normalize(vec3(N.z,0.,-N.x)+1e-6);
        float incidence=abs(dot(E,N));
        float width=max(1.,mod(floor(code.y*.5),100.)*.5);
        float flip=mod(floor(code.x*.5),2.);
        float retail=1.-step(5.5,id);
        float fate=fract(dimmer*7.31+id*.377);
        float day=clamp(hazeEdge.g*1.5,0.,1.);
        vec2 stepUV=max(fwidth(windowUV),vec2(1e-6));
        float shown=max(fwidth(shopAt.x)+fwidth(shopAt.z),fwidth(shopAt.y));
        // A room 3 m high and 5 m deep behind the pane. The far wall and the
        // fittings halfway back are drawn; the shell between is a plain box.
        // A door leaf shows a slice of the same room.
        vec2 shop=vec2(max(width,3.6),3.);
        vec2 from=vec2((windowUV.x-.5)*width+shop.x*.5,.25+windowUV.y*2.5);
        vec3 into=-vec3(dot(E,right),E.y,max(.07,dot(E,N)));
        vec4 box=roomBehind(from,shop,5.,into,fate);
        vec2 back=clamp((from+into.xy*(5./-into.z))/shop,.012,.988);
        vec2 mid=(from+into.xy*(1.5/-into.z))/shop;
        back.x=mix(back.x,1.-back.x,flip);mid.x=mix(mid.x,1.-mid.x,flip);
        vec2 tile=vec2(mod(id,4.),floor(id/4.));
        // One mip chain for eight rooms: read it level with the pane, not
        // across the seams between them.
        vec3 far=texture2D(shopAtlas,(tile+back)*vec2(.25,1./6.)).rgb;
        vec2 kept=clamp(mid,.012,.988);
        vec4 fittings=texture2D(shopAtlas,(tile+vec2(0.,2.)+kept)*vec2(.25,1./6.));
        float onWall=step(.995,box.a);
        vec3 room=mix(box.rgb,far*1.15,onWall);
        float open=mix(.06,1.,smoothstep(.18,.68,dimmer));
        vec3 bulbs=vec3(1.05,.88,.66)*open*mix(.0,1.,gridPower);
        float lamp=box.a<0.?-box.a:0.;
        float away=box.a<0.?.3:box.a;
        vec3 light=vec3(.3*day*(1.-.62*away))+bulbs*mix(.09,.62,shopNight);
        room=room*light+lamp*bulbs*mix(.5,1.5,shopNight);
        float inFront=fittings.a*step(abs(mid.x-.5),.488)*step(abs(mid.y-.5),.488);
        room=mix(room,fittings.rgb*(vec3(.4*day)+bulbs*mix(.09,.6,shopNight)),inFront);
        // Woven roller shades in some, a weighted hem just inside the glass.
        float drop=retail*step(2.5,width)*smoothstep(.62,.95,fate);
        float hem=windowUV.y-1.05+.57*drop;
        vec3 linen=mix(vec3(.17,.18,.17),vec3(.48,.44,.36),dimmer);
        room=mix(room,linen*(.5*day+.3*shopNight*bulbs)*(.51+.49*smoothstep(.0,.023,hem)),.95*smoothstep(-.008,.005,hem));
        // The street in the glass, and what a year of nobody leaves on it.
        float r2=fract(fate*31.7+dimmer*3.);
        vec3 bent=reflect(-E,normalize(N+right*(r2-.5)*.016+vec3(0.,(fate-.5)*.018,0.)));
        vec4 seen=townMirror(roadAtlas,streetRowAt(shopAt.xz),bent,shopAt.y,.01);
        float mirror=.075+.925*pow(1.-clamp(incidence,0.,1.),5.);
        float grime=.05+.2*ageFine.b+.14*smoothstep(.52,.74,ageFine.g)+.2*(1.-smoothstep(0.,.13,windowUV.y));
        vec3 pane=mix(room,seen.rgb,mirror);
        pane=mix(pane,vec3(.34,.32,.28)*(day*.55+.02),grime*.75);
        pane+=vec3(1.,.88,.7)*4.*seen.a*pow(max(0.,dot(bent,hazeSun)),700.)*smoothstep(0.,.05,hazeSun.y)*skyDeck.y;
        if(retail>.5&&width>2.2){
          vec2 metres=vec2((windowUV.x-.5)*width,(windowUV.y-.5)*2.6);
          if(r2<.085){
            // Boarded: 1.2 m sheets, not quite level, screwed at the edges.
            float n=floor(metres.x/1.22+.5);
            float lean=(hashAt(vec2(n,fate))-.5)*.05;
            vec2 sheet=vec2(metres.x-n*1.22,metres.y+lean*metres.x);
            float gap=smoothstep(.002,.007+shown,.605-abs(sheet.x));
            float top=.95+.3*hashAt(vec2(n,r2));
            float cover=step(metres.y,top);
            vec2 g2=vec2(sheet.y*.31+n*.37,sheet.x*2.3);
            vec3 grain=texture2D(weatherMap,g2).rgb;
            vec3 ply=vec3(.47,.345,.2)*(.62+.5*hashAt(vec2(n,3.))+.5*(grain.g-.5)+.4*(grain.r-.5))*(1.-.5*ageFine.b);
            vec3 lit=ply*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb*(1.-metalnessFactor),vec3(.004));
            pane=mix(pane,lit*(.35+.65*gap),cover);
          }else if(r2<.15){
            // Smashed in: a ragged hole low down and cracks running from it.
            vec2 q=metres-vec2((fate-.5)*width*.4,-.35);
            float a=atan(q.y,q.x),l=length(q);
            float jag=.62+.2*sin(a*2.+fate*9.)+.13*sin(a*5.+r2*50.)+.24*abs(fract(a*1.9+.2*sin(a*4.)+fate)-.5);
            float hole=1.-smoothstep(-shown,.004+shown,l-jag);
            float ray=abs(fract(a*1.9+.2*sin(a*4.)+fate)-.5)/1.9*l;
            float web=(1.-smoothstep(.002,.005+shown,ray))*(1.-smoothstep(jag,jag+1.1,l));
            pane+=web*.16*day;
            pane=mix(pane,room*1.25,hole);
          }
        }
        outgoingLight=pane;
        #else
        // Low: a flat picture of the room, shifted with the eye.
        vec3 N=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        vec3 E=normalize(vShopEye);
        float incidence=abs(dot(E,N));
        float width=max(1.,mod(floor(code.y*.5),100.)*.5);
        vec2 tangent=vec2(dot(E,vec3(N.z,0.,-N.x)),E.y);
        vec2 shift=tangent/max(.39,incidence)/vec2(width,2.63);
        vec2 uv=windowUV-vec2(.5);
        float flip=mod(floor(code.x*.5),2.)*2.-1.;
        // A narrow door shows a slice of the room.
        flip*=min(1.,width/4.7);
        float retail=1.-step(5.5,id);
        float variant=fract(dimmer*7.31+id*.377);
        vec2 back=(uv-(1.26+.68*variant)*shift)*vec2(.79*flip,.71)+.5;
        vec2 nearLayer=(uv-.38*shift)*vec2(.91*flip,.88)+.5;
        // Stop the rear wall at a dark reveal. Clip the nearer displays
        // independently to avoid dragging furniture across the side wall.
        vec2 seam=abs(back-.5);
        vec2 edge=abs(nearLayer-.5);
        vec2 tile=vec2(mod(id,4.),floor(id/4.));
        vec3 interior=texture2D(shopAtlas,(tile+clamp(back,.026,.974))*vec2(.25,1./6.)).rgb;
        vec4 fittings=texture2D(shopAtlas,(tile+vec2(0.,2.)+clamp(nearLayer,.026,.974))*vec2(.25,1./6.));
        float depth=1.-smoothstep(.45,.51,max(seam.x,seam.y));
        vec3 room=mix(vec3(.034,.038,.04),interior,depth);
        room=mix(room,fittings.rgb,fittings.a*(1.-smoothstep(.45,.5,max(edge.x,edge.y))));
        // A few woven roller shades, with a weighted hem set just behind
        // the glass. Do not draw them over door leaves or service grilles.
        float drop=retail*step(2.5,width)*smoothstep(.52,.95,variant);
        float hem=windowUV.y-clamp(.095*shift.y,-.04,.04)-1.05+.57*drop;
        vec3 linen=mix(vec3(.17,.18,.17),vec3(.48,.44,.36),dimmer);
        room=mix(room,linen*(.51+.49*smoothstep(.0,.023,hem)),.93*smoothstep(-.008,.005,hem));
        float shade=1.-.54*smoothstep(.71,1.,windowUV.y);
        float open=mix(.055,1.,smoothstep(.18,.68,dimmer));
        float strength=mix(.105+.185*dimmer,open*.82,shopNight);
        strength*=mix(.36,1.,smoothstep(.07,.83,incidence));
        vec3 grade=mix(vec3(.76,.92,1.),vec3(1.03,.94,.84),shopNight*retail);
        // Reflect broad, broken street silhouettes and a pale sky in the
        // upper panes. Grazing angles obscure the interior in daylight.
        float bar=abs(fract((E.x+E.z)*3.1)-.5);
        float skyline=.22+.78*smoothstep(-.028,.04,-E.y+.18*bar-.065);
        float cloud=skyline*(.44+.56*smoothstep(.08,.25,bar));
        float fresnel=pow(1.-clamp(incidence,0.,1.),3.);
        vec3 reflection=mix(hazeEdge,hazeZenith,.45)*1.1*cloud*(.11+.43*fresnel)*(1.-shopNight*.93)*(.14+.86*retail);
        outgoingLight=outgoingLight*.17+shade*strength*room*grade*mix(.58-.55*shopNight,1.,gridPower)+reflection+vec3(.006,.009,.012);
        #endif
      }
    }
    #include <opaque_fragment>
   `
      )
  }
  return m
}
