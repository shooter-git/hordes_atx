// Renders every vehicle through the game's own mixer: someone gets in, it
// idles, pulls away, cruises and brakes to a stand.
//   node bench/vehicles.mjs [out] [src] [name...]
// `src` is a checkout whose sounds to render, so an older one can be compared.
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { measure } from './measure.mjs'

const [out = 'test-results/vehicles', src = '.', ...only] = process.argv.slice(2)
const root = resolve(src)
const motors = existsSync(join(root, 'src/motors.ts'))
const script = { board: 0.5, pull: 3.2, lift: 9.6, brake: 11, end: 14 }
const { outputFiles } = await build({
  stdin: {
    resolveDir: root,
    contents: `
import {Sound} from './src/audio.ts'
import {vehicles} from './src/sim.ts'
${motors ? "import {takes,voices} from './src/motors.ts'" : 'const takes=()=>[],voices={}'}
// The kayak, paramotor and balloon have sounds of their own and are not driven here.
window.names=Object.keys(vehicles).filter(n=>!['Kayak','Paramotor','Hot air balloon'].includes(n))
window.capture=async(name,clips,script)=>{
  window.fetch=async url=>{
    const clip=clips[String(url).split('/').pop()]
    return clip?new Response(Uint8Array.from(atob(clip),c=>c.charCodeAt(0))):new Response(null,{status:404})
  }
  let time=0,seed=5417
  Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  window.AudioContext=class extends OfflineAudioContext{
    constructor(){super(2,script.end*48000,48000)}
    get currentTime(){return time}
    get state(){return 'running'}
  }
  const sound=new Sound()
  sound.volumes(1,0)
  sound.start()
  await sound.loaded
  if(voices[name])for(const key of takes(voices[name]))await sound.late(key)
  const spec=vehicles[name],v={id:'v',name,x:0,y:0,z:-2,yaw:0,speed:0,hp:100,driver:'',riders:[]}
  if(name==='Grackle')v.air={landed:true}
  const p={id:'p',x:0,y:0,z:0,yaw:0,inside:'',speed:0,hp:100,gear:[],slot:0,vehicle:''}
  const sim={visible:()=>true,water:()=>false,shoreDistance:()=>999,state:{tick:0,hours:10,sectors:[],zombies:[],vehicles:[v],players:{p}}}
  const speeds=[]
  for(let i=0;i<script.end*60;i++){
    time=i/60;sim.state.tick=i
    const events=[],dt=1/60
    if(i===Math.round(script.board*60)){v.driver='p';p.vehicle='v';if(v.air)v.air.landed=false;events.push({type:'enter',id:'p',name,x:0,y:0,z:-1})}
    // As the simulation drives: throttle, then coasting, then the brake.
    const gas=time>script.pull&&time<script.lift?1:0
    if(v.driver){
      v.speed+=dt*(gas*spec.accel-v.speed*(Math.abs(v.speed)*spec.accel/(spec.speed*spec.speed)+(gas?0:.42)))
      if(time>script.brake)v.speed*=v.air?.985:.9
      if(v.speed<.02)v.speed=0
      if(i%12===0&&(v.speed>.1||v.air))events.push({type:'drive',id:'v',name,x:v.x,y:v.y,z:v.z})
    }
    speeds.push(v.speed)
    sound.update(sim,p,events)
  }
  const wave=await sound.context.startRendering(),samples=new Float32Array(wave.length*2)
  for(let c=0;c<2;c++){const d=wave.getChannelData(c);for(let i=0;i<d.length;i++)samples[2*i+c]=d[i]}
  const bytes=new Uint8Array(samples.buffer),parts=[]
  for(let i=0;i<bytes.length;i+=24576)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
  return {parts,top:Math.max(...speeds)}
}`,
  },
  define: { 'import.meta.env': '{}' },
  platform: 'browser',
  bundle: true,
  write: false,
  format: 'iife',
})
mkdirSync(out, { recursive: true })
// A machine without FFmpeg still renders the raw 48 kHz stereo floats.
const metered = !spawnSync('ffmpeg', ['-version']).error
const meter = (data, file) => {
  const { lufs, peak } = measure(data, script.end, file + '.flac')
  return { lufs, peak }
}
const dir = join(root, 'public/sfx')
const clips = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith('.webm'))
    .map((f) => [f, readFileSync(join(dir, f)).toString('base64')])
)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--disable-gpu'],
})
const report = {}
try {
  const first = await browser.newPage({ offline: true })
  await first.addScriptTag({ content: outputFiles[0].text })
  const names = (await first.evaluate(() => window.names)).filter((n) => !only.length || only.includes(n))
  await first.close()
  const queue = names.slice()
  const work = async () => {
    for (let name; (name = queue.shift()); ) {
      const page = await browser.newPage({ offline: true })
      page.on('pageerror', (e) => console.error(name, e.message))
      await page.addScriptTag({ content: outputFiles[0].text })
      const { parts, top } = await page.evaluate(([n, c, s]) => window.capture(n, c, s), [name, clips, script])
      const data = Buffer.concat(parts.map((p) => Buffer.from(p, 'base64')))
      const file = join(out, name.toLowerCase().replaceAll(' ', '-'))
      writeFileSync(file + '.f32', data)
      report[name] = { top: +top.toFixed(1), ...(metered && meter(data, file)) }
      await page.close()
    }
  }
  await Promise.all([work(), work(), work()])
} finally {
  await browser.close()
}
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1))
console.table(report)
