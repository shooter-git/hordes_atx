import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import bank from '../src/data/sfx.json' with { type: 'json' }
import type { Player, Sfx, Simulation } from '../src/sim'

test('overlapping close blasts stay below full scale at maximum volume', async ({ page }) => {
  const code = buildSync({
    entryPoints: ['src/audio.ts'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'client',
    define: { 'import.meta.env': '{}' },
  })
  await page.addScriptTag({ content: code.outputFiles[0].text })
  const files: Record<string, string> = {}
  const groups = [
    'fireworks',
    'explosion',
    'shot-shotgun',
    'boom',
    'debris',
    'glass',
    'shot-rifle',
    'casing',
    'hit-flesh',
  ] as const
  // Menu files load before combat. A missing menu clip switches the
  // runtime to MP3, so serve the complete short Opus bank here too.
  for (const [key, count] of Object.entries(bank)) {
    if (key.startsWith('ambience-')) continue
    for (let i = 1; i <= count; i++) {
      const file = key + '-' + i + '.webm'
      files[file] = readFileSync('public/sfx/' + file).toString('base64')
    }
  }
  const peak = await page.evaluate(
    async ({ files, groups }) => {
      let now = 0,
        seed = 246
      const { Sound } = (window as unknown as { client: typeof import('../src/audio') }).client
      HTMLMediaElement.prototype.canPlayType = () => 'probably'
      window.fetch = async (url) => {
        const data = files[String(url).split('/').pop()!]
        if (!data) return new Response(null, { status: 404 })
        return new Response(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)))
      }
      Object.defineProperty(window, 'AudioContext', {
        value: class extends OfflineAudioContext {
          constructor() {
            super(2, 96000, 48000)
          }
          get state(): AudioContextState {
            return 'running'
          }
          get currentTime() {
            return now
          }
        },
      })
      const sound = new Sound()
      sound.volumes(1, 0.6)
      sound.start()
      await sound.loaded
      // This exact frame overloaded the compressor during its 1 ms attack.
      Math.random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
      const mixer = sound as unknown as { last: Map<string, number>; clips: Map<string, AudioBuffer[]> }
      for (const key of groups) if (!mixer.clips.get(key)?.length) throw Error('missing ' + key)
      for (const key of ['fireworks', 'shot-rifle']) {
        const n = mixer.clips.get(key)!.length
        mixer.last.set(key, (n + 2) % n)
      }
      const p = { id: 'p1', x: 0, y: 4, z: 0, yaw: 0, inside: '', speed: 5 } as Player
      const crowd = Array.from({ length: 12 }, (_, i) => ({
        ...p,
        id: 'z' + i,
        hp: 90,
        z: -i - 1,
        x: i * 0.32,
      }))
      const sim = {
        visible: () => true,
        state: { hours: 9, sectors: [{ x: 1, z: 1, name: 'Congress' }], zombies: crowd, vehicles: [] },
      } as unknown as Simulation
      for (let i = 0; i < 120; i++) {
        now = i / 60
        const events: Sfx[] = []
        if (i === 12) {
          events.push({ ...p, id: 'fw', x: 1.1, type: 'blast', name: 'Fireworks' })
          events.push({ ...p, id: 'v1', x: 1.9, type: 'blast', name: 'Sedan' })
        }
        if (i >= 12 && i < 75 && (i - 12) % 8 === 0) {
          events.push({ ...p, type: 'shot', name: 'Rifle' }, { ...crowd[0], type: 'hit', name: 'torso' })
        }
        // The loudest of all, its rocket into something close by.
        if (i === 84) {
          events.push({ ...p, type: 'shot', name: 'Bazooka' }, { ...p, id: 'v2', x: 3, type: 'blast', name: 'Sedan' })
          events.push({ ...p, x: 3, type: 'blast', name: 'Bazooka' })
        }
        sound.update(sim, p, events)
      }
      const buffer = await (sound.context as unknown as OfflineAudioContext).startRendering()
      let peak = 0
      for (let i = 0; i < 2; i++)
        for (const value of buffer.getChannelData(i)) peak = Math.max(peak, Math.abs(value))
      return peak
    },
    { files, groups }
  )
  console.log({ peak })
  expect(peak).toBeGreaterThan(0.6)
  expect(peak).toBeLessThan(1)
})
