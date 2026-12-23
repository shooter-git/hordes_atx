import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import type { Sound } from '../src/audio'
import type { Player, Simulation } from '../src/sim'

// Exercise the real mixer through an OfflineAudioContext, without requiring
// an audio device, permissions, a WebGL context or a live service worker.
for (const mode of ['opus', 'mp3', 'retry'] as const) {
  test('paramotor motor, prop and glide wind in ' + mode, async ({ browser }) => {
    const mobile = mode !== 'opus'
    const page = await browser.newPage({
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 },
    })
    try {
      const bundle = buildSync({
        entryPoints: ['src/audio.ts'],
        define: { 'import.meta.env': '{}' },
        bundle: true,
        write: false,
        format: 'iife',
        globalName: 'flight',
      })
      await page.addScriptTag({ content: bundle.outputFiles[0].text })
      const clips: Record<string, string> = {}
      const keys = ['wing-motor', 'wing-prop', 'wing-wind']
      const names = keys.flatMap((key) => [1, 2, 3].map((i) => key + '-' + i))
      for (const ext of ['webm', 'mp3'])
        for (const key of [...names, 'ui-click-1']) {
          const file = key + '.' + ext
          clips[file] = readFileSync('public/sfx/' + file).toString('base64')
        }
      const result = await page.evaluate(
        async ({ mode, clips }) => {
          const requests: string[] = []
          HTMLMediaElement.prototype.canPlayType = () => (mode === 'mp3' ? '' : 'probably')
          window.fetch = async (url) => {
            const file = String(url).split('/').pop()!
            const wing = file.startsWith('wing-') || file.startsWith('fire-loop')
            if (wing) requests.push(file)
            // Drop two concurrent Opus requests, wind and fire, but let the menu play.
            if (wing && mode === 'retry' && file.endsWith('.webm')) return new Response('bad codec')
            const clip = clips[file] ?? clips['ui-click-1.' + file.split('.').pop()]
            return new Response(Uint8Array.from(atob(clip), (c) => c.charCodeAt(0)))
          }
          let now = 0
          // All three passes start at the same phase to make the test reproducible.
          Math.random = () => 0.36
          Object.defineProperty(window, 'AudioContext', {
            value: class extends OfflineAudioContext {
              constructor() {
                super(2, 48000 * 36, 48000)
              }
              get state(): AudioContextState {
                return 'running'
              }
              get currentTime() {
                return now
              }
            },
          })
          const C = (window as unknown as { flight: { Sound: typeof Sound } }).flight.Sound
          const sound = new C()
          sound.volumes(0.8, 0)
          sound.prefetch()
          sound.start()
          await sound.loaded
          const v = {
            id: 'paramotor',
            name: 'Paramotor',
            x: 0,
            y: 10,
            z: 0,
            speed: 0,
            wing: { throttle: 0 },
          }
          const p = {
            id: 'test',
            x: 0,
            y: 10,
            z: 0,
            speed: 0,
            vehicle: v.id,
            yaw: 0,
            inside: '',
          } as Player
          const sim = { state: { zombies: [], vehicles: [v] } } as unknown as Simulation
          const active: string[][] = []
          const used: Record<string, number[]> = {}
          const mixer = sound as unknown as {
            loops: Map<string, { key: string; src: AudioBufferSourceNode }>
            clips: Map<string, AudioBuffer[]>
          }
          // A phone decodes the motor as its pilot walks up, ahead of the start.
          p.vehicle = ''
          sound.update(sim, p, [])
          for (let i = 0; i < 400 && !(mixer.clips.has('wing-motor') && mixer.clips.has('wing-prop')); i++)
            await new Promise((done) => setTimeout(done, 25))
          p.vehicle = v.id
          for (let i = 0; i < 36 * 30; i++) {
            now = i / 30
            const elapsed = now % 12
            v.wing.throttle = elapsed < 1 || elapsed >= 8 ? 0 : elapsed < 3 ? 0.25 : 1
            v.speed = elapsed < 1 || elapsed >= 10 ? 0 : elapsed < 3 ? 4 : 11
            sound.update(sim, p, i % 6 === 0 && v.wing.throttle > 0 ? [{ ...v, type: 'drive' }] : [])
            if (i % 360 === 150) {
              for (const { key, src } of mixer.loops.values()) {
                const selected = mixer.clips.get(key)!.indexOf(src.buffer!)
                ;(used[key] ??= []).push(selected)
              }
            }
            if ([0, 60, 150, 270, 330].includes(i)) {
              active.push(Array.from(mixer.loops.values(), (l) => l.key).sort())
            }
          }
          const ctx = sound.context as unknown as OfflineAudioContext
          const out = (await ctx.startRendering()).getChannelData(0)
          const rms = (start: number, end: number) => {
            const block = out.subarray(start * 48000, end * 48000)
            return Math.sqrt(block.reduce((sum, x) => sum + x * x, 0) / block.length)
          }
          return {
            requests,
            active,
            used,
            quiet: rms(0, 0.8),
            levels: [0, 12, 24].map((t) => ({
              low: rms(t + 2, t + 3),
              full: rms(t + 4, t + 8),
              glide: rms(t + 9, t + 10),
              stop: rms(t + 11, t + 12),
            })),
          }
        },
        { mode, clips }
      )
      expect(result.active).toEqual([[], keys, keys, ['wing-wind'], []])
      for (const k of names) {
        expect(result.requests).toContain(k + (mode === 'opus' ? '.webm' : '.mp3'))
      }
      // Both were asked for as Opus and each fell back by itself. The motor comes
      // later, when MP3 is already the default.
      if (mode === 'retry')
        for (const k of ['wing-wind-1', 'fire-loop-1'])
          for (const ext of ['.webm', '.mp3']) expect(result.requests).toContain(k + ext)
      expect(result.quiet).toBeLessThan(0.0001)
      for (const key of keys) expect(result.used[key].sort()).toEqual([0, 1, 2])
      const levels = result.levels
      for (const result of levels) {
        expect(result.full).toBeGreaterThan(result.low * 1.4)
        expect(result.low).toBeGreaterThan(0.01)
        expect(result.glide).toBeGreaterThan(0.005)
        expect(result.glide).toBeLessThan(result.full * 0.66)
        expect(result.stop).toBeLessThan(0.0001)
      }
    } finally {
      await page.close()
    }
  })
}
