import {plant} from './roofPlan'
import {pane, roomFinish, bakeDetails} from './roomFinish'
import {bulbs, letters as signs} from './roomLight'
import {roofBay, portal, centerpiece, glassBand} from './roomTrim'
import * as T from 'three'
import { Batch, hash, random } from './mesh'
import type { Access } from './sim'

// The city and its interior instances occupy the same coordinates, but only
// one is rendered at a time. Door jambs and props stay behind collision lines.
const profiles = {
  rotunda: [0xf0d1ad, 0xba856b, 0x714740, 0xd9b979, 0xffefca],
  museum: [0xceb390, 0xc7c3ae, 0x29434a, 0xaf6035, 0xffecac],
  stacks: [0xe8cdad, 0x91634a, 0x392d27, 0xd2a453, 0xffdb8e],
  garage: [0x9a9c92, 0x696e6a, 0x343836, 0xd99636, 0xd1efff],
  detention: [0xa5ae9d, 0x929891, 0x333e3d, 0x4c6e61, 0xcbe9ec],
  gallery: [0xf5eee0, 0xd4c6ae, 0x352e2a, 0xa05a3f, 0xfff2d9],
  tower: [0xb7babc, 0x616872, 0x1b2d3a, 0xb8a581, 0xd6f4ff],
  residence: [0xd3b595, 0x826d5f, 0x342d2c, 0x46746b, 0xffce85],
  workshop: [0xae8877, 0x918477, 0x373632, 0x92543a, 0xffdc96],
} as const
export function roomStyle(a: Access): keyof typeof profiles {
  if (a.id === plant) return 'workshop'
  switch (a.name) {
    case 'capitol': return 'rotunda'
    case 'bullock': return 'museum'
    case 'ut': return 'stacks'
    case 'garage': return 'garage'
    case 'jail': return 'detention'
    case 'austonian': case 'independent': return 'residence'
    case 'waterline': case 'block185': case 'frost': case 'sixth': return 'tower'
    default:
      if (a.roofY - a.y > 50) return 'tower'
      if (a.z < -750) return hash(a.id)%2 ? 'stacks' : 'gallery'
      if (a.z > 1650) return 'residence'
      return (['workshop','gallery','residence','tower'] as const)[hash(a.id)%4]
  }
}
const letters: Record<string,string[]> = {
  R:['1110','1001','1110','1010','1001'],
  O:['0110','1001','1001','1001','0110'],
  F:['1111','1000','1110','1000','1000'],
  E:['1111','1000','1110','1000','1111'],
  X:['1001','1001','0110','1001','1001'],
  I:['1111','0110','0110','0110','1111'],
  T:['1111','0110','0110','0110','0110'],
}
function sign(g:Batch, text:string, y:number, z:number, side:number) {
  const unit=.065
  for(let i=0;i<text.length;i++){
    const glyph=letters[text[i]]
    for(let row=0;row<5;row++)for(let j=0;j<4;j++){
      if(glyph[row][j]==='1')g.box(0xfff9d7,-side*(5*i+j-9)*unit,y+(2-row)*unit,z,unit*1.01,unit*1.01,.01)
    }
  }
}
const color=(c:number,k:number)=>new T.Color(c).multiplyScalar(k).getHex()
const tau=2*Math.PI

function rotunda(g:Batch,l:Batch,w:number,h:number) {
  const radius=w*.91, cz=1.85
  // The round gallery is elevated above the full-width stair clearance.
  for(const level of [5.9,9.7]){
    for(const [offset,height,tint] of [[0,.26,0xae775f],[.17,.09,0xe3b880],[.32,.23,0xe6cba3],[1.18,.07,0x78533f]]){
      const torus=new T.TorusGeometry(radius,height*.5,5,48)
      g.add(torus,tint,0,level+offset,0,1,1,1,Math.PI/2)
      torus.dispose()
    }
    for(let i=0;i<48;i++){
      const a=i*tau/48,x=radius*Math.sin(a),z=radius*Math.cos(a)
      g.cyl(0x845137,x,level+.77,z,.026,.83)
      if(i%3===0){
        g.cyl(0xe0b18b,x,level+2.15,z,.23,3.8)
        for (const y of [.48,3.65])g.cyl(0xf4d5a9,x,level+y,z,.31,.21)
      }
    }
  }
  for(let i=0;i<32;i++){
    const a=i*tau/32
    g.box(0xb7916d,Math.sin(a)*radius*.57,h-.15,Math.cos(a)*radius*.57,.13,.16,radius*.94,a)
  }
  for(const [r,tint,y] of [[.91,0x9f6649,.3],[.82,0xf7c985,.34],[.68,0x563932,.37]]){
    g.cyl(tint,0,h-y,0,radius*r,.09,0,0,64)
  }
  l.cyl(0xffedc7,0,h-.45,0,radius*.57,.08,0,0,64)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    g.box(0xc1925c,Math.sin(a)*radius*.29,h-.54,Math.cos(a)*radius*.29,.095,.13,radius*.59,a)
  }
  for(const [r,tint,y] of [[3.16,0x513a32,.007],[3.04,0xecc279,.01],[2.92,0x62392a,.013],[2.62,0xd9b885,.016],[2.46,0x343a40,.019]]){
    g.cyl(tint,0,y,cz,r,.003,0,0,64)
  }
  for(let i=0;i<10;i++){
    const a=i*tau/10,b=(i+1)*tau/10
    const r=i%2===0?2.18:.93,t=i%2===0?.93:2.18
    const n=g.pos.length/3,tint=i%2===0?0xffde99:0xc38451
    g.vertex(0,.024,cz,tint)
    g.vertex(Math.sin(a)*r,.024,cz-Math.cos(a)*r,tint)
    g.vertex(Math.sin(b)*t,.024,cz-Math.cos(b)*t,tint)
    g.idx.push(n,n+1,n+2)
  }
}

export function interior(a:Access) {
  const style=roomStyle(a),rnd=random(hash(a.id))
  const [wall,tile,trim,accent,light]=profiles[style]
  const g=new Batch(),l=new Batch(),e=new Batch(), w=a.w*.5,d=a.d*.5
  const garage=style==='garage',jail=style==='detention',classical=style==='rotunda',industrial=garage||jail||style==='workshop'
  const h=classical?14:style==='tower'||style==='museum'?7.7:garage?5.6:6.35
  const start=-d*.2, run=d*.8-1, rise=1.8
  g.box(color(tile,.48),0,-.16,0,2*w,.3,2*d)
  const cols=garage?4:Math.ceil(w*1.3),rows=garage?6:Math.ceil(d*1.3)
  const sx=2*w/cols,sz=2*d/rows
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const shade=(.9+rnd()*.13)*(i===0||i===cols-1||j===rows-1?.75:1)
    g.box(color(tile,shade),-w+(i+.5)*sx,-.017,-d+(j+.5)*sz,sx-.009,.034,sz-.009)
  }
  // Match lobbyY exactly: the first tenth is flat and the tenth riser meets the landing.
  if(garage){
    const angle=Math.atan2(rise,run)
    const slope=(x:number,width:number,offset:number,c:number)=>{
      g.box(c,x,rise/2+offset-.05/Math.cos(angle),start-run/2,width,.1,Math.hypot(run,rise),0,angle)
    }
    slope(0,2*w,0,tile)
    for(const s of [-1,1]){
      slope(s*.11,.08,.012,accent)
      slope(s*(w-1.4),.13,.012,0xd5d1c5)
      g.box(accent,s*.11,.005,(start+d)/2,.08,.008,d-start)
      for(let i=0;i<4;i++)g.box(0xd8d3c4,s*(w-2.6),.006,start+3.9+i*3.6,5,.01,.096,.21*s)
    }
  }else{
    for(let i=1;i<10;i++){
      const z=start-run*(i+.5)/10,y=i*.18
      g.box(color(tile,.86),0,y*.5,z,2*w,y,run/10+.001)
      g.box(color(trim,1.28),0,y+.002,z+run/20-.026,2*w,.004,.052)
      for(const s of [-1,1])l.box(light,s*(w-.66),y+.006,z+run/20-.033,.45,.005,.063)
    }
    for(const s of [-1,1]){
      const x=s*(w-.268),angle=Math.atan2(rise,run)
      g.box(trim,x,1.89,start-run/2,.07,.086,Math.hypot(run,rise),0,angle)
      for(let k=0;k<11;k+=2)g.cyl(trim,x,k*.18+.5,start-run*k/10,.031,1)
    }
  }
  g.box(tile,0,.9,-d+.5,2*w,1.8,1)
  g.box(color(wall,.72),0,h+.09,0,2*w,.18,2*d)
  const bays=Math.ceil(2*d/3.8), bay=2*d/bays
  const hall={g,l,w,d,h,style,light,accent,trim,bay}
  for(let i=0;i<bays;i++){
    const z=-d+bay*(i+.5)
    roofBay(hall,z,i)
    for(const s of [-1,1]){
      const x=(inset:number)=>s*(w-inset)
      const base=Math.max(0,Math.min(1,(start-z)/run))*rise
      const cy=base+1.82
      g.box(color(wall,.94+rnd()*.1),x(-.075),h*.5,z,.15,h,bay+.004)
      g.box(trim,x(.062),h*.5,z-bay/2,.124,h,.115)
      g.box(color(trim,1.24),x(.031),base+.27,z,.065,.54,bay)
      if(style==='tower'||style==='workshop')glassBand(g,s,w,h,z,bay)
      if(garage){
        g.box(trim,x(.064),base+1.12,z,.132,.64,bay)
        g.box(accent,x(.135),base+1.17,z,.024,.43,bay)
        for(let k=0;k<3;k++)g.box(trim,x(.15),base+1.17,z-.54+k*.33,.022,.6,.166,0,-.55)
        g.box(0x2f3a41,x(.035),base+2.39,z,.071,1.9,bay-.35)
        for(let k=0;k<3;k++)g.box(0x6d726d,x(.09),base+1.97+k*.46,z,.1,.086,bay)
      }else if(style==='stacks'){
        g.box(0x211c17,x(.05),cy,z,.106,2.98,bay-.28)
        for(let row=0;row<7;row++){
          const shelf=cy-1.39+row*.403
          g.box(0x865231,x(.158),shelf,z,.298,.061,bay-.28)
          const books=13+Math.floor(rnd()*5),space=(bay-.38)/books
          for(let k=0;k<books;k++){
            if(rnd()<.092)continue
            const bh=.23+rnd()*.139,book=[0x6f2a1d,0x334744,0x826339,0x37352d,0x526273][Math.floor(rnd()*5)]
            g.box(color(book,.72+rnd()*.47),x(.182),shelf+.03+bh/2,z+(k-(books-1)/2)*space,.205,bh,space-.014)
          }
        }
      }else if(style==='gallery'||style==='museum'){
        const tint=style==='museum'?0x354448:0xe7e0d7
        g.box(trim,x(.062),cy,z,.129,2.21,bay*.72)
        g.box(tint,x(.133),cy,z,.027,2.05,bay*.66)
        if(style==='museum'&&(i+(s>0?1:0))%3===0){
          const radius=.71
          g.cyl(accent,x(.17),cy,z,radius,.059,0,Math.PI/2,32)
          g.cyl(tint,x(.191),cy,z,.62,.072,0,Math.PI/2,32)
          for(let j=0;j<6;j++)g.box(0xd5b98a,x(.236),cy,z,.032,.036,1.4,0,j*Math.PI/6)
          g.cyl(accent,x(.246),cy,z,.14,.06,0,Math.PI/2)
        }else if(style==='museum'){
          for(let k=-4;k<=4;k++){
            const size=1.58-.19*Math.abs(k)
            g.box(k%2?0xcb9157:0xdbc198,x(.176),cy,z+k*.15,.066,size,.127,0,.10*k)
          }
          g.box(accent,x(.222),cy-.71,z,.05,.044,1.48)
        }else{
          const shades=[0x244c5c,0xbe562f,0xd2a055,0x3c2522,0x946878]
          for(let k=0;k<6;k++)g.box(shades[Math.floor(rnd()*5)],x(.155+k*.006),cy+rnd()-.5,z+rnd()-.5,.01,.23+rnd()*.56,.15+rnd()*.81,0,rnd()*.79)
        }
        l.box(light,x(.17),cy+1.18,z,.127,.055,bay*.54)
      }else{
        // Recessed window bays with stone mullions, blinds and jail grilles.
        const framed=style==='residence'&&i%2===0
        g.box(trim,x(.026),cy,z,.09,2.92,bay-.23)
        g.box(framed?0x72452f:jail?0x344644:0x64808b,x(.081),cy,z,.04,2.69,bay-.42)
        if(!framed&&!jail)pane(g)
        if(framed||style==='tower'){
          for(let k=-3;k<=3;k++)g.box(color(trim,1.35),x(.119),cy,z+k*bay*.104,.079,2.71,.059)
          g.box(accent,x(.154),cy+.24,z,.037,.051,bay-.32)
        }else if(jail){
          for(let j=-5;j<=5;j++)g.cyl(trim,x(.155),cy,z+bay*.074*j,.037,2.79,0,0,7)
          for(const y of [-1,.94])g.box(trim,x(.159),cy+y,z,.079,.083,bay-.26)
        }else{
          g.box(trim,x(.118),cy,z,.079,2.76,.089)
          for(let j=0;j<4;j++)g.box(wall,x(.128),cy+1.19-j*.175,z,.09,.045,bay-.38,0,.185)
        }
        if(jail){
          g.box(0x758379,x(.197),cy+.55,z,.084,.32,.51)
          l.box(i%3===1?0xd37c43:0x91ecbd,x(.245),cy+.55,z,.027,.105,.211)
        }
        if(classical){
          g.cyl(0xe9cda7,x(.13),2.94,z-bay/2,.193,5.88)
          for(const y of [.27,5.72])g.cyl(accent,x(.13),y,z-bay/2,.224,.16)
        }
      }
    }
  }
  if(classical)rotunda(g,l,w,h)
  centerpiece(hall)
  for(const side of [-1,1]){
    const z=(inset:number)=>side*(d-inset),floor=side===1?0:1.8
    g.box(wall,0,h/2,z(-.08),2*w,h,.16)
    g.box(trim,0,floor+1.46,z(.04),3.52,2.92,.086)
    g.box(trim,0,floor+3.24,z(.056),2.31,.64,.129)
    g.box(side<0?0x315765:0x36604d,0,floor+3.24,z(.129),2.18,.54,.034)
    sign(e,side<0?'ROOF':'EXIT',floor+3.24,z(.153),side)
    for(const s of [-1,1]){
      g.box(industrial?0x647173:style==='tower'?0x434f57:0x705749,s*.739,floor+1.343,z(.097),1.45,2.69,.104)
      g.box(trim,s*.75,floor+1.79,z(.163),.88,.88,.038)
      g.box(0x475c62,s*.75,floor+1.79,z(.194),.75,.73,.033)
      if(!industrial)pane(g)
      g.box(accent,s*.65,floor+1.04,z(.216),1.18,.064,.085)
      l.box(side<0?0xffca76:0x80ebce,s*1.655,floor+1.43,z(.131),.057,2.79,.047)
    }
    portal(hall,side)
  }
  bakeDetails(g,w,d,h,bay)
  const room=g.mesh(roomFinish(w,d,h,bay,light,style))
  // Emissive panels share one draw. Retain highlight energy for bloom.
  for(const b of [l,e])for(let i=0;i<b.rgb.length;i++)b.rgb[i]*=2.6
  room.position.set(a.x,a.y,a.z)
  // The letters over the doors go on when the lamps are out.
  room.add(e.mesh(signs))
  const lamps=l.mesh(bulbs)
  lamps.name='lamps'
  room.add(lamps)
  room.userData.style=style
  return room
}

