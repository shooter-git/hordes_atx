import {outfit} from './garments'
import {torsoBand} from './sleeves'
import {complexion} from './complexion'
import {Batch, random} from './mesh'
import {atlasU,atlasV} from './surface'
import { BufferAttribute, BufferGeometry } from 'three'

// Cross sections in mm. The first three entries are height, half-width and
// back depth. Remaining samples follow the face from the midline to the ear.
// Eye folds, nostrils and lips share the skin, even in profile.
const sections = [
 [1484, 35,-83, 153,152,151,149,147,144,140,131,122,111],
 [1496, 61,-28, 177,176,174,171,168,162,158,143,122, 94],
 [1514, 77,  3, 184,183,180,175,169,164,156,141,113, 78],
 [1520, 81, 17, 180,179,176,173,169,164,157,141,112, 72],
 [1525, 83, 23, 185,184,181,177,172,165,156,142,112, 69],
 [1530, 85, 28, 183,182,180,176,171,165,156,143,111, 66],
 [1537, 86, 35, 179,178,176,173,170,165,157,144,108, 63],
 [1545, 87, 40, 184,183,179,176,172,165,159,146,108, 61],
 [1550, 87, 43, 187,186,183,179,172,166,160,146,107, 59],
 [1561, 88, 51, 183,181,179,175,170,166,161,146,109, 57],
 [1568, 89, 56, 194,187,189,174,168,165,161,148,114, 53],
 [1576, 91, 61, 207,200,189,172,168,166,162,150,120, 49],
 [1590, 93, 66, 199,187,173,169,166,165,161,150,123, 45],
 [1604, 94, 70, 190,178,166,163,159,158,155,144,118, 42],
 [1612, 93, 72, 185,172,159,154,153,153,151,140,114, 40],
 [1617, 92, 74, 182,170,157,158,159,156,151,139,113, 39],
 [1623, 92, 75, 180,168,157,160,163,159,151,139,112, 37],
 [1629, 92, 76, 179,169,158,158,160,157,152,140,112, 36],
 [1634, 93, 77, 179,172,167,165,163,161,157,143,113, 35],
 [1643, 94, 78, 181,180,178,176,174,170,166,150,118, 34],
 [1651, 95, 79, 178,177,175,174,172,170,165,150,119, 33],
 [1665, 95, 79, 173,172,171,170,169,166,160,148,118, 32],
 [1693, 94, 74, 163,163,162,161,159,156,150,138,110, 30],
 [1722, 86, 62, 143,143,142,141,139,135,130,120, 94, 27],
 [1749, 61, 38, 110,110,109,108,107,104,100, 91, 67, 26],
 [1762, 24,  2,  61, 61, 61, 60, 59, 58, 56, 52, 41, 26]
]
const xProfile=[0,.106,.20,.29,.39,.49,.60,.74,.90,1]
const cols=28
const tau=Math.PI*2

function bridge(m:Batch, start:number, count:number){
 for(let j=0;j<count;j++){
  const a=start+j,b=start+(j+1)%count
  m.idx.push(a-count,a,b-count,b-count,a,b)
 }
}
function seal(m:Batch, start:number, up:boolean){
 for(let i=1;i<cols-1;i++){
  if(up)m.idx.push(start,start+i+1,start+i)
  else m.idx.push(start,start+i,start+i+1)
 }
}

export function portrait(m:Batch,type:number,skin:number,hair:number,shirt:number){
 const rng=random(type*737+97),side=type%2?1:-1
 const width=[.96,1.018,.93,1.04,.98,.948,1.02,.925,1,.95,1.015,.94][type]
 const cheek=[-4,4,1,-2,5,-5,2,-3,3,4,-2,0][type]
 const scalp=type%4
 const face=m.pos.length/3
 const brow=(type%3)*2+2
 const jaw=[.90,.955,.81,1.04,.92,1.01,.87,.96,1.03,.84,.955,.95][type]
 const bite=[.4,2.5,4,.6,-1.3,3.3,2,-1,1.8,3.6,.5,2.7][type]
 const tones=[.54,.77,.89,.51,.78,.29,.07,.21,.65,.81,.49,1.03,1,.69,.42,.28,.25,.19,.36,.93,.82,.97,1.03,1,.95,.92]
 const cap=type%6===3
 const bald=type%5===0
 const profile=(j:number)=>{
  const a=Math.abs(j),t=(j-9)*Math.PI/10
  return a<=9?Math.sign(j)*xProfile[a]:Math.cos(t)
 }
 for(let i=0;i<sections.length;i++){
  const [h,w,rear,...depths]=sections[i]
  const off=m.pos.length/3
  for(let j=-9;j<cols-9;j++){
   const a=Math.abs(j),f=profile(j)
   const x=f*w*width*(h<1600?1+(jaw-1)*(1600-h)/116:1)
   const temple=depths[9]
   let z=a<=9?-depths[a]:Math.sin((j-9)*Math.PI/10)*(rear+temple)-temple
   let y=h,k=.95+rng()*.19,col=skin
   if(a<=9){
    const lips=Math.max(0,1-a/5)
    if(h<1568){
     y+=side*j*1.2*lips
     if(i<=6)y-=bite*2.7*lips*Math.min(1,i/3)
     // The corners pinch closed sooner than the centre. Keep the upper
     // gum line continuous so the teeth can share its exact anchors.
     if(a<=5&&i>=3){
      const lip=Math.max(0,1-Math.abs(i-6)/4)
      y-=lip*(a*a*.30+side*j*(type%3)*.62)
      if(i<=5)y+=lip*a*.72
     }
     if(a<=4&&i>=4&&i<=8)col=i===5||i===6||i===7?0x251519:0x855044
    }
    if(i>=14&&i<=20){
     const eye=Math.max(0,1-Math.abs(a-4)/2.4)
     y+=Math.max(-1,Math.min(a-2,3))*brow*.31
     if(i>=15&&i<=17){
      y+=(16-i)*(1-eye)*2.5
      if(j*side<0)y+=(16-i)*eye*(type%3)*1.25
      if(a>=3&&a<=5){
       // A cloudy iris with the darker pupil shifted slightly off centre.
       col=i===16&&a===4?0xa99f87:0xddd5b9
       k*=(i===16?1.16:.58)*(a===4?1:.66)/tones[i]
      }
     }
     if(a>=1&&a<=6&&i===19)col=hair
     if(i===18&&a>=2&&a<=6)k*=.48
    }
    if(i===10&&a===1)col=0x331c19
    if(a<7)k*=tones[i]+(1-tones[i])*Math.max(0,a-4)/3
    if(i>=2&&i<=12&&a>4&&a<8)k*=.75
    // The smaller jaw profiles hollow out below the cheekbones. Shift each
    // side independently to break the symmetry of the underlying sections.
    if(a>=5&&a<=8){
     const hollow=Math.max(0,1-Math.abs(8-i)*.12)
     z+=hollow*(cheek+j*side*.34+2.8)
     y+=Math.min(1,hollow)*j*side*.4
    }
    if(i>=12&&i<=18&&a<=2)z+=(type%3-1)*(2-a)*1.4
    if(i>19&&a<7)z+=Math.min(1,(i-19)*.35)*cheek
    if(j*side>3&&j*side<8&&i>=6&&i<=14&&rng()>.45)col=0x67443b
    if(j*side>1&&j*side<7&&i>=14&&i<=19&&type%3===1)k*=.46
    if(type%4===1&&i<=2+a*.67){
     k*=1-(.4+.25*rng())*Math.min(1,(3+a*.67-i)/4)
    }
    if(i<=3&&type%4===2)k*=.54
    if(i>=10&&i<=12&&a<3)z+=(type%4-2)*2
   }else{
    k*=i<8?.74:.92
    if(!bald&&i>=19)col=hair
   }
   if(a===9&&i>=11&&i<=19)k*=.66
   const u=atlasU(scalp,.5+.495*f*(type%3===0?-1:1))
   const height=Math.max(0,(y-1480)/284)
   const v=atlasV(scalp,a>9?.82+.175*height:height)
   m.vertex(x*.001,y*.001,z*.001,col,u,v,k)
  }
  if(i)bridge(m,off,cols)
  if(i===0||i===sections.length-1)seal(m,off,i!==0)
 }
 // Tapered tooth tips follow the depth of the recessed mouth.
 for(let j=-4;j<4;j++){
  if((j+4+type)%7===0)continue
  const start=(face+7*cols+j+9)*3
  const [x,y,z,x2,y2,z2]=m.pos.slice(start,start+6)
  const h=(.003+rng()*.005)*(1-.08*Math.abs(j))*Math.min(1,.81+bite*.13)
  m.quad([x,y,z+.0006],[x2,y2,z2+.0006],
   [x2-.0008,y2-h,z2-.001],[x+.0008,y-h,z-.001],j%3?0x917f68:0x716655,0,0,.37)
 }
 for(const s of [-1,1]){
  // Roll the outer rim inwards, over a recessed shell and lower lobe.
  const start=m.pos.length/3,n=12
  for(const [radius,offset,shade] of [[1,86,.47],[.94,105,.99],[.77,107,.92],[.59,100,.41],[.35,101,.65]]){
   for(let i=0;i<n;i++){
    const t=i*tau/n,up=Math.cos(t)*radius,out=Math.sin(t)*radius*s
    const y=1.595+.034*up
    const z=-.035+.019*out*(1+.34*up)+.012*up
    const notch=Math.max(0,-out-.33)*Math.max(0,1-Math.abs(up)*2.6)
    const x=(offset+up+8*out-6*up**2-10*notch)*s*width
    const j=m.pos.length/3,k=j+(i===n-1?1-n:1)
    m.vertex(x*.001,y,z,skin,atlasU(scalp,.14+.075*out),atlasV(scalp,.23+.099*up),shade)
    if(j>=start+n)m.idx.push(j-n,k-n,j,k-n,k,j)
   }
  }
  const canal=m.pos.length/3
  m.vertex(.092*width*s,1.594,-.038,skin,0,0,.13)
  for(let i=0;i<n;i++)m.idx.push(canal-n+i,canal-n+(i+1)%n,canal)
 }
 if(bald)return
 hairline(m,face,type,hair,side,cap,rng)
 if(cap){
  m.oval(shirt,0,1.716,-.039,.119,.079,.149)
  m.oval(shirt,0,1.695,-.16,.109,.013,.087,.045)
 }
}

// Fit each ring to the actor's scalp. Extra temple samples carry the
// sideburn down in front of the ear and lift the hairline over the helix.
function hairline(m:Batch,face:number,type:number,hair:number,side:number,cap:boolean,rng:()=>number){
 const length=[0,9,25,3,28,0,12,31,4,3,0,17][type]
 const recession=[0,12,0,0,2,0,8,0,15,0,0,6][type]
 const long=type===2||type===7||type===11
 const hairStart=m.pos.length/3
 const columns=[-9,-8.67,-8.33,...Array.from({length:17},(_,i)=>i-8),8.33,8.67,...Array.from({length:10},(_,i)=>i+9)]
 const count=columns.length
 const part=[0,-3,5,0,-5,0,2,-4,0,0,0,3][type]
 const roots=columns.map(j=>{
  const a=j>14?28-j:Math.abs(j)
  if(a===10)return 1625+rng()*5
  if(a>10)return 1598-13*(a-11)-(long?29:1)+rng()*8
  if(a===9)return 1637+rng()*5
  if(a>8)return (a>8.5?1624:1652)-length*.25+rng()*8
  const peak=(a<6?a/6:1)*recession
  const temple=Math.max(0,a-6)
  const sweep=Math.min(1,Math.abs(j-part)*.23)
  return Math.min(1715,1694+recession+peak-6*temple**2 - sweep*length*.44 + (rng()-.5)*13)
 })
 const top=cap?3:type===6?4:5
 for(let i=0;i<=top;i++){
  const off=m.pos.length/3
  for(let j=0;j<count;j++){
   const col=columns[j],edge=roots[j]
   const h=[edge,edge+(1720-edge)*.42,1723,1741,1756,1761][i]
   let row=1
   while(sections[row][0]<h)row++
   const t=(h-sections[row-1][0])/(sections[row][0]-sections[row-1][0])
   const left=Math.floor(col),frac=col-left
   // Reuse the actual head contour between rows, retaining millimetres
   // for the radial offsets and the changing length at the nape.
   const sample=(axis:number)=>{
    const a=(face+(row-1)*cols+left+9)*3+axis
    const b=a+cols*3
    if(!frac)return 1000*((1-t)*m.pos[a]+t*m.pos[b])
    return 1000*((1-t)*(m.pos[a]*(1-frac)+m.pos[a+3]*frac)+t*(m.pos[b]*(1-frac)+m.pos[b+3]*frac))
   }
   const x=sample(0),z=sample(2)
   const distance=Math.hypot(x,z+33)
   const volume=length*(.32+.12*Math.sin(j*.58+part)+.1*rng())
   const lift=(i/top)**2*(5+volume*1.18)
   const radial=i===0?2.5:[0,5,6,5,4,1][i]+volume
   const nape=col>9?Math.sin((col-9)*Math.PI/10)*Math.max(0,(1626-h)/96):0
   const sweep=side*length*i*.094
   const u=col>9?1-(col-9)*.2:Math.abs(col)<=8?col*.073:Math.sign(col)*(.584+(Math.abs(col)-8)*.416)
   const streak=rng()+Math.sin(j*1.8)*.42
   m.vertex((x+x/distance*radial+sweep)*.001,(h+lift)*.001,(z+(z+33)/distance*radial+nape*(long?26:8))*.001,hair,
    atlasU(7,.5+.39*u+side*i*.019),atlasV(7,(h+lift-1490)/320),(.9+.26*i)+streak*.73)
  }
  if(i)bridge(m,off,count)
 }
 const peak=m.pos.length/3
 m.vertex(side*length*.00044,cap?1.751:1.771+length*.00058,-.026,hair,atlasU(7,.51),atlasV(7,.95),2.35)
 for(let j=0;j<count;j++)m.idx.push(peak,peak-count+(j+1)%count,peak-count+j)

 // Each lock follows its own tilted strip of the strand tile. Fork a few
 // away from the part, with the length biased towards the swept side.
 for(let j=0;j<count;j++){
  const col=columns[j]
  const front=Math.abs(col)<=8, temple=Math.abs(col)>8&&Math.abs(col)<=9
  // The side and back edges cover more arc per column. Keep the tufts
  // narrow there without adding geometry under the caps or heavy collars.
  const locks=cap?1:type===6?2:front?3:5
  const delta=col-part
  const fall=front?(.18+Math.max(0,1-Math.abs(col-part*.55)*.2)):(long&&!temple?.91:.35)
  for(let k=0;k<=locks;k++){
   const tuft=k===locks
   if(tuft&&cap)continue
   const row=tuft?2+j%(top-2):0, start=m.pos.length/3
   const a=hairStart+row*count+j,b=hairStart+row*count+(j+1)%count
   const t=tuft?rng()*.44:(k+.43*rng())/locks
   const span=Math.min(1.02-t,(.82+.72*rng())/locks)
   const sweep=(front?Math.sign(delta||side):side*.13)*(3+length*.68)*(.32+rng())
   const drop=(5+length*fall)*(.21+rng()**1.24*.98)
   const u=.13+.74*rng()
   function strand(f:number,high:number,reach:number,dy:number,shade:number){
    const blend=(axis:number)=>{
     const lo=3*a+axis,hi=3*b+axis
     return (1-f)*((1-high)*m.pos[lo]+high*m.pos[lo+3*count])+f*((1-high)*m.pos[hi]+high*m.pos[hi+3*count])
    }
    const x=blend(0),y=blend(1),z=blend(2)
    const d=Math.hypot(x,z+.033)
    const out=tuft?.0015+reach*.004:.0007+reach*(.002+drop*(front?.00034:.00009))
    m.vertex(x+out*x/d+sweep*reach*.001,y+dy*.001,z+out*(z+.033)/d,hair,
     atlasU(7,u+(f-t)*.078),atlasV(7,.72-reach*.54),shade)
   }
   if(tuft){
    strand(t,.95,0,0,1.55)
    strand(t+.45,.95,0,0,2.7)
    strand(t+.22,.06,.74,-6*rng(),1.52)
    m.idx.push(start,start+1,start+2)
   }else if(cap){
    strand(t,0,0,0,1)
    strand(t+span,0,0,0,1.33)
    strand(t+span*.5,0,1,-drop,1.4)
    m.idx.push(start,start+1,start+2)
   }else{
    const light=1.15+rng()*1.85
    strand(t,.48,0,0,light*.68)
    strand(t+span,.48,0,0,light*.98)
    strand(t+.1*span,0,.39,-drop*.28,light*.82)
    strand(t+.87*span,0,.39,-drop*.32,light*1.14)
    strand(t+.54*span,0,1,-drop,light*.64)
    m.idx.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4)
   }
  }
 }
}

// Irregular folds and color are baked into the cloth once per actor style.
// The centre seam and stains stay flush with the shirt during animation.
export function garment(m:Batch,type:number,shirt:number,skin:number){
 const rng=random(194+type*69),n=32
 const {cut,tile,across}=outfit(type)
 const jacket=cut<2
 // Larger stains vary independently of the flecks in the fabric tile.
 const [cx,cy,radius]=[
  [-100,1060,61],[78,1231,87],[59,1370,66],[92,1286,75],[-72,1170,70],[55,998,44],
  [10,1365,56],[-73,1299,52],[-96,1018,66],[-115,1074,58],[48,1153,78],[120,1222,53]
 ][type]
 const fit=[1.09,.90,.82,1.05,.94,1.06,.88,.90,1.08,1.02,.93,.88][type]
 const pattern=[
  [926,183,139,0,.52],[966,202,151,-8,.94],[987,182,147,0,.69],
  [1034,194,147,-5,1.03],[1093,180,140,0,.86],[1147,187,142,0,.98],
  [1184,201,146,0,.85],[1217,211,149,-2,.96],[1258,225,152,-5,.99],
  [1302,232,153,-9,1],[1342,242,142,-6,.98],[1370,242,127,0,.93],
  [1407,205,105,4,.98],[1438,133,98,1,.82],[1452,90,81,0,.59]
 ]
 if(jacket)pattern.push([1461,124,103,7,.83],[1490,112,94,8,.88],[1483,76,74,3,.41],[1456,47,46,-7,.26])
 else pattern.push([1461,86,79,-6,.92],[1459,52,51,-8,.28])
 for(let i=0;i<pattern.length;i++){
  const [h,w,d,z,shade]=pattern[i],off=m.pos.length/3
  for(let j=0;j<n;j++){
   const t=j*tau/n,a=Math.min(j,n-j)
   const x=Math.sin(t)*w*(1+(fit-1)*Math.min(1,i/4,(15-i)/7))
   const fold=Math.sin(t*6+i*.64)*3+Math.cos(t*9+i*.32)*2
   let col=shirt,k=shade*(.85+rng()*.19+fold*.035)
   let depth=z-Math.cos(t)*(d+fold),y=h+Math.sin(t*4+i*.7)*5
   if(jacket&&a<3){
    depth+=a===1?-8:2
    y-=Math.max(0,i-10)*(3-a)*3.5
    if(j===0){k*=.87;col=0x776f63}
    else if(a===1)k*=1.28
   }
   // Contrast yokes, bound necks and the two reflective vest panels.
   if(!jacket&&i>=13)k*=.66
   if(i===0||i===2||i===13)k*=.85
   if(i===11)k*=1.07
   if(i>=11&&i<=14&&(type===3||type===8||type===9))col=type===9?0x6c5342:0x282e34
   if(cut===2&&i>1&&i<13&&(a===3||a===13||i===5)){
    col=type===1?0xcab773:0xbabd9f
    k*=1.14
   }
   if(type===8&&i===9)col=0xaeafa1
   if(type===11&&i>6&&a>=4&&a<=12)col=0x463d33
   if(type===6&&a>=4&&a<=12)k*=.73
   if((type===7||type===10)&&i>11&&a<4)k*=.72
   if(i<=3&&rng()>.76)k*=.66
   // Fold front and back over the shoulder instead of mirroring a
   // second zipper and the chest stain onto the back. Collapse UVs at
   // the two hidden side seams to keep the original watertight rings.
   const rise=(h-926)/564
   const face=Math.min(1,Math.max(0,.5+Math.cos(t)*2.6))
   const pixel=(9+139*rise)*face+(203-47*rise)*(1-face)
   const u=atlasU(tile,across(.97*Math.sin(t))),v=atlasV(tile,(pixel-6)/244)
   m.vertex(x*.001,y*.001,depth*.001,col,u,v,k*1.09)
   // Blend into the underlying dye. A binary vertex tint leaves hard
   // quadrilateral patches, especially across the light work jacket.
   if(i<13&&a<8){
    const distance=Math.hypot(x-cx,(h-cy)*.72)/radius
    const bleed=Math.min(.98,Math.max(0,1.24-distance)*(.86+rng()*.58))
    const q=m.rgb.length-3
    m.rgb[q]=m.rgb[q]*(1-bleed)+.087*bleed*k
    m.rgb[q+1]=m.rgb[q+1]*(1-bleed)+.021*bleed*k
    m.rgb[q+2]=m.rgb[q+2]*(1-bleed)+.014*bleed*k
   }
  }
  if(i)torsoBand(m,off,i)
 }
 // Taper the neck from the upper back into the jaw.
 const neckStart=m.pos.length/3
 const neck=[[1390,91,78,3,.76],[1437,71,66,-4,.72],[1487,63,64,-13,.69],[1522,67,76,-29,.63],[1563,71,81,-34,.57]]
 for(let i=0;i<neck.length;i++){
  const [h,w,d,z,k]=neck[i],off=m.pos.length/3
  for(let j=0;j<12;j++){
   const t=tau*j/12
   const tendon=Math.cos(t*4+i*.45)
   const x=Math.sin(t)*(w+2*tendon)
   m.vertex(x*.001,h*.001,(z-(d+tendon*4)*Math.cos(t))*.001,skin,
    atlasU(type%4,.5+.4*Math.sin(t)),atlasV(type%4,.49+.49*i/4),
    k*(.83+.14*tendon)*(1-.36*Math.max(0,Math.cos(t))))
  }
  if(i)bridge(m,off,12)
 }
 return neckStart
}

// Two relative targets share the same skin. The upper teeth remain anchored
// while the mandible rotates about a hinge just in front of the ear.
export function expressions(geo:BufferGeometry, first:number, type:number){
 complexion(geo,first,cols,type)
 const jaw=new Float32Array(geo.attributes.position.count*3)
 const p=geo.attributes.position
 const delta=new Float32Array(p.count*3)
 const faceEnd=first+sections.length*cols
 for(let i=first;i<faceEnd;i++){
   const row=Math.floor((i-first)/cols),col=(i-first)%cols
   if(row<=6){
    const strength=Math.max(0,Math.min(1,(7-row)/2,(9-Math.abs(col-9))/5))
    const y=p.getY(i)-1.589,z=p.getZ(i)+.04
    const a=.213*strength
    jaw[i*3+1]=y*(Math.cos(a)-1)+z*Math.sin(a)
    jaw[i*3+2]=z*(Math.cos(a)-1)-y*Math.sin(a)
   }
   if(row<14||row>18||Math.abs(Math.abs(col-9)-4)>2)continue
   const center=first+16*cols+col
   delta[i*3+1]=p.getY(center)-p.getY(i)+(row-16)*.00006
   delta[i*3+2]=p.getZ(center)-p.getZ(i)
 }
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[new BufferAttribute(delta,3),new BufferAttribute(jaw,3)]
 geo.morphAttributes.position[1].name='jaw'
 geo.morphAttributes.position[0].name='blink'
 // Recompute shading only on the face rings. Three expands the targets
 // once per shared geometry, before the per-instance skeleton transform.
 const base=geo.attributes.normal
 const local=new BufferGeometry()
 const triangles=Array.from(geo.index!.array).filter(index=>index>=first&&index<faceEnd)
 local.setIndex(triangles.map(index=>index-first))
 geo.morphAttributes.normal=geo.morphAttributes.position.map(target=>{
  const position=new Float32Array((faceEnd-first)*3)
  for(let i=0;i<position.length;i++)position[i]=p.array[first*3+i]+target.array[first*3+i]
  local.setAttribute('position',new BufferAttribute(position,3))
  local.computeVertexNormals()
  const delta=new Float32Array(p.count*3)
  for(let i=0;i<position.length;i++)delta[first*3+i]=local.attributes.normal.array[i]-base.array[first*3+i]
  return new BufferAttribute(delta,3)
 })
 local.dispose()
}

export function eyelidWeight(seconds:number,phase:number) {
 const interval=3.4+phase*4.7
 const t=(seconds+phase*interval)%interval
 if(t>.23)return 0
 const u=t<.073?t/.073:Math.max(0,(.23-t)/.157)
 return u*u*(3-2*u)
}
