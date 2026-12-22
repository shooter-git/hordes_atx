import * as T from 'three'
import { baked } from './lighting'

// Structural concrete on I-35: board marks and tie holes, rain streaks below
// every ledge, exhaust film near the road and hairline map cracks. All drawn
// in the shader from the place in the world, so it needs no texture.
export const stone = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
baked(stone)
const light = stone.onBeforeCompile
stone.customProgramCacheKey = () => 'freeway-stone-2'
stone.onBeforeCompile = function (s, r) {
  light.call(this, s, r)
  s.vertexShader =
    'varying vec3 stonePos,stoneFace;varying vec2 stoneCast;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nstonePos=position;stoneFace=normal;stoneCast=uv;'
    )
  s.fragmentShader =
    `varying vec3 stonePos,stoneFace;varying vec2 stoneCast;
  float stoneHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.54);}
  float stoneNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(stoneHash(i),stoneHash(i+vec2(1.,0.)),f.x),mix(stoneHash(i+vec2(0.,1.)),stoneHash(i+1.),f.x),f.y);}
  ` +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
    vec3 n=normalize(stoneFace);
    float upright=1.-smoothstep(.45,.8,abs(n.y));
    vec2 along=normalize(vec2(-n.z,n.x)+vec2(1e-5,0.));
    along*=along.x+along.y*.01<0.?-1.:1.;
    vec2 q=mix(stonePos.xz,vec2(dot(stonePos.xz,along),stonePos.y),step(.5,upright));
    if(stoneCast.x>500.&&upright>.5)q=stoneCast;
    float far=max(fwidth(q.x),fwidth(q.y));
    float close=1.-smoothstep(.02,.14,far);
    float cloud=stoneNoise(q*.31)*.55+stoneNoise(q*1.27)*.3+stoneNoise(q*4.9)*.15*close+.075*(1.-close);
    diffuseColor.rgb*=.8+.38*cloud;
    // Water runs down from ledges and joints and leaves its mark.
    float run=stoneNoise(vec2(q.x*1.9,q.y*.13));
    float thin=stoneNoise(vec2(q.x*7.3,q.y*.21));
    float streak=upright*smoothstep(.52,.86,run*.72+thin*.28);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.67,.655,.63),streak*(.35+.65*(1.-smoothstep(.1,.6,far))));
    float grit=stoneHash(floor(q*46.));
    diffuseColor.rgb*=1.+(grit-.5)*.13*(1.-smoothstep(.006,.022,far));
    if(stoneCast.x>4000.){
      // Panels cast three metres by one and a half, with an open joint.
      vec2 tile=vec2(stoneCast.x/3.,stoneCast.y/1.5);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 edge=(.5-abs(fract(tile)-.5))*vec2(3.,1.5);
      float gap=1.-smoothstep(.012,.024+far,min(edge.x,edge.y));
      diffuseColor.rgb*=1.-.5*gap*(1.-smoothstep(.05,.3,far));
      diffuseColor.rgb*=.93+.14*stoneHash(floor(tile));
    }else if(upright>.5){
      // Form boards.
      float board=abs(fract(q.y/.61)-.5);
      diffuseColor.rgb*=1.-.16*smoothstep(.488,.497,board)*close;
    }else{
      // A dragged broom, and the oil and rubber of forty years.
      float broom=stoneNoise(vec2(q.x*31.,q.y*31.));
      diffuseColor.rgb*=1.+(broom-.5)*.1*close;
      diffuseColor.rgb*=.9+.16*stoneNoise(q*.083);
      if(n.y<-.5)diffuseColor.rgb*=vec3(.9,1.04,1.24);
    }
  `
    )
}
