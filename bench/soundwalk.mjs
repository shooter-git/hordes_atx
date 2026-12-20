import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
// Offline mix diagnostic using real single-player events. Schedule audio at
// fixed game ticks so slow software rendering cannot skew event spacing.
// The two runs start with independent noise and listener state.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {Sound} from './src/audio.ts'
import {createSim} from './src/sim.ts'
import {sweep} from './tests/sweep-bot.mjs'
window.capture=async (world, hour, seconds, clips)=>{
  // The page is offline: serve the recorded clips from memory.
  window.fetch=async url=>{
    const clip=clips[String(url).split('/').pop()]
    return clip?new Response(Uint8Array.from(atob(clip),c=>c.charCodeAt(0))):new Response(null,{status:404})
  }
  let time=0, seed=87931
  Math.random=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
  window.AudioContext=class extends OfflineAudioContext{
    constructor(){super(2,seconds*48000,48000)}
    get currentTime(){return time}
    get state(){return 'running'}
  }
  const sim=await createSim(world,['scout'],'marksman'), s=sim.state, p=s.players.scout
  s.hours=hour
  const sound=new Sound()
  sound.start()
  await sound.loaded
  const context=sound.context
  // Translate updates to the moving listener into sample-time automation.
  const prop=Object.getOwnPropertyDescriptor(AudioParam.prototype,'value')
  for(const field of ['positionX','positionY','positionZ','forwardX','forwardY','forwardZ']){
    const param=context.listener[field]
    Object.defineProperty(param,'value',{get:()=>prop.get.call(param),set:v=>param.setValueAtTime(v,time)})
  }
  const counts={}
  const end=Symbol()
  let distance=0
  try {
    const step=cmd=>{
      const x=p.x,z=p.z
      time=s.tick/60
      const events=sim.step({scout:cmd})
      distance+=Math.hypot(p.x-x,p.z-z)
      for(const e of events)counts[e.type]=(counts[e.type]??0)+1
      sound.update(sim,p,events)
      if(s.tick===seconds*60)throw end
    }
    // A crowded street can keep the marksman firing in place for all
    // 36 seconds. Exercise actual footfalls and a moving listener before
    // handing the controls to the unmodified horde-clearing bot.
    for(let i=0;i<120;i++)step({forward:i<60?1:-1})
    sweep(sim,true,step,()=>{})
  }catch(e){if(e!==end)throw e}
  const wave=await context.startRendering(),samples=new Float32Array(wave.length*2)
  for(let c=0;c<2;c++){
    const data=wave.getChannelData(c)
    for(let i=0;i<data.length;i++)samples[2*i+c]=data[i]
  }
  const bytes=new Uint8Array(samples.buffer),parts=[]
  for(let i=0;i<bytes.length;i+=24576)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
  return {parts,counts,ticks:s.tick,distance,kills:p.kills,hp:p.hp,secondsPerHour:s.secondsPerHour}
}`,
  },
  define: { 'import.meta.env': '{}' },
  platform: 'browser',
  bundle: true,
  write: false,
  format: 'iife',
})
const root = 'test-results/soundwalk'
mkdirSync(root, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args: ['--disable-gpu'],
})
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const clips = Object.fromEntries(
  readdirSync('public/sfx')
    .filter((f) => f.endsWith('.webm'))
    .map((f) => [f, readFileSync('public/sfx/' + f).toString('base64')])
)
try {
  for (const hour of [10, 22]) {
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addScriptTag({ content: outputFiles[0].text })
    const { parts, ...log } = await page.evaluate(
      async ([w, h, c]) => window.capture(w, h, 36, c),
      [world, hour, clips]
    )
    assert.deepEqual(errors, [])
    assert.equal(log.ticks, 36 * 60)
    assert.ok(log.counts.shot > 0 && log.counts.step > 0 && log.distance > 2, JSON.stringify(log))
    const data = Buffer.concat(parts.map((p) => Buffer.from(p, 'base64')))
    const args = ['-hide_banner', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', 'pipe:0']
    const r = spawnSync('ffmpeg', [...args, '-filter:a', 'ebur128=peak=true', '-f', 'null', '-'], {
      input: data,
    })
    if (r.error) throw r.error
    assert.equal(r.status, 0, r.stderr.toString().slice(-500))
    const str = r.stderr.toString()
    const summary = str.slice(str.lastIndexOf('Summary:'))
    console.log({ hour, ...log }, summary)
    const path = root + '/audio-' + hour
    const lufs = Number(summary.match(/I:\s*(-?[0-9.]+) LUFS/)?.[1])
    const peak = Number(summary.match(/Peak:\s*(-?[0-9.]+) dBFS/)?.[1])
    const out = spawnSync(
      'ffmpeg',
      [...args, '-map_metadata', '-1', '-codec:a', 'flac', path + '.flac'],
      { input: data }
    )
    if (out.error) throw out.error
    assert.equal(out.status, 0, out.stderr.toString().slice(-500))
    writeFileSync(path + '.json', JSON.stringify({ hour, ...log, lufs, peak, summary }, null, 2))
    await page.close()
    assert.ok(lufs >= -16 && lufs <= -14, 'Integrated loudness outside target at ' + hour)
    assert.ok(peak < 0, 'Invalid or clipped true peak at ' + hour)
  }
} finally {
  await browser.close()
}
