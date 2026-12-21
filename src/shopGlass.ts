import { gridPower } from './gridPower'
import { paint, type Batch } from './mesh'
import { shopAtlas } from './shopAtlas'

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

const varying = 'varying vec2 vShop; varying vec3 vShopEye;\n'
export function shopPaint(night: { value: number }) {
  const m = paint.clone()
  m.customProgramCacheKey = () => 'street-interiors-v3'
  m.onBeforeCompile = (s) => {
    s.uniforms.shopAtlas = { value: shopAtlas() }
    s.uniforms.shopNight = night
    s.uniforms.gridPower = gridPower
    s.vertexShader =
      varying +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vShop=uv;
    vShopEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
   `
      )
    s.fragmentShader =
      varying +
      'uniform sampler2D shopAtlas; uniform float shopNight,gridPower;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    if(vShop.x< -100.){
      vec2 code=vec2(vShop.x+512.,vShop.y);
      vec2 windowUV=clamp((fract(code)-.01)/.98,0.,1.);
      float id=floor(code.x*.25);
      float dimmer=floor(code.y*.005)/28.;
      if(id>9.5){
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
        vec3 reflection=vec3(.43,.61,.76)*cloud*(.11+.43*fresnel)*(1.-shopNight*.93)*(.14+.86*retail);
        outgoingLight=outgoingLight*.17+shade*strength*room*grade*mix(.58-.55*shopNight,1.,gridPower)+reflection+vec3(.006,.009,.012);
      }
    }
    #include <opaque_fragment>
   `
      )
  }
  return m
}
