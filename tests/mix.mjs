// Optional local loudness diagnostic. Requires Chromium and FFmpeg with ebur128.
import { chromium } from '@playwright/test'
import { buildSync } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
const compiled=buildSync({
  define:{'import.meta.env':'{}'},
  entryPoints:['src/audio.ts'],
  bundle:true,write:false,format:'iife',globalName:'client',
})
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:compiled.outputFiles[0].text})
 const clips=Object.fromEntries(readdirSync('public/sfx').filter(f=>f.endsWith('.webm')).map(f=>[f,readFileSync('public/sfx/'+f).toString('base64')]))
 const blocks=await page.evaluate(async clips=>{
  window.fetch=async url=>{
   const clip=clips[String(url).split('/').pop()]
   return clip?new Response(Uint8Array.from(atob(clip),c=>c.charCodeAt(0))):new Response(null,{status:404})
  }
  let now=0,seed=246
  Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  window.AudioContext=class extends OfflineAudioContext{
   constructor(){super(2,24*48000,48000)}
   get state(){return 'running'}
   get currentTime(){return now}
  }
  const sound=new window.client.Sound()
  sound.start()
  await sound.loaded
  const player={id:'p1',x:0,y:4,z:0,yaw:0,inside:'',speed:5}
  const crowd=Array.from({length:12},(_,i)=>({...player,id:'z'+i,hp:90,z:-i-4,x:i*.32}))
  const sim={visible:()=>true,state:{hours:9,sectors:[{x:1,z:1,name:'Congress'}],zombies:crowd,vehicles:[]}}
  for(let i=0;i<1440;i++){
   now=i/60
   const events=[]
   const emit=(type,name,source=player)=>events.push({...source,type,name})
   if(i%24===0)emit('step','street')
   if(i%227===0)emit('growl','shambler',crowd[10])
   if(i>=120&&i<1230){
    const k=i-120,phase=k%306
    const name=['Pistol','Rifle','Shotgun','Rifle'][Math.floor(k/306)]
    if(phase<172&&phase%(name==='Pistol'?14:name==='Rifle'?8:49)===0){
     emit('shot',name)
     if(i%4===0)emit('hit','torso',crowd[i%9])
     if(i%32===0)emit('death','runner',crowd[i%9])
    }
    if(phase===179)emit('reload',name)
    if(k===321||k===1031)emit('blast','Sedan',crowd[4])
   }
   sound.update(sim,player,events)
  }
  const buf=await sound.context.startRendering()
  const out=new Float32Array(buf.length*2)
  for(let c=0;c<2;c++){
   const src=buf.getChannelData(c)
   for(let i=0;i<buf.length;i++)out[i*2+c]=src[i]
  }
  const bytes=new Uint8Array(out.buffer),blocks=[]
  for(let i=0;i<bytes.length;i+=32768)blocks.push(btoa(String.fromCharCode(...bytes.subarray(i,i+32768))))
  return blocks
 },clips)
 const result=spawnSync('ffmpeg',['-hide_banner','-f','f32le','-ar','48000','-ac','2','-i','pipe:0','-filter:a','ebur128=peak=true','-f','null','-'],{input:Buffer.concat(blocks.map(b=>Buffer.from(b,'base64')))})
 if(result.error)throw result.error
 const logs=result.stderr.toString()
 console.log(logs.slice(logs.lastIndexOf('Summary:')))
 if(result.status!==0)throw Error(logs.slice(-1000))
}finally{await browser.close()}

