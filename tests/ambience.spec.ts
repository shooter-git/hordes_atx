import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'

for (const codec of ['webm', 'mp3'] as const) {
  test('shore and district ambience rotates, pauses and releases ' + codec, async ({ page }) => {
    const bundle = buildSync({
      entryPoints: ['src/ambience.ts'],
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'mix',
    })
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const names = ['ambience-wind', 'ambience-lake', 'ambience-creek'] as const
    const files: Record<string, string> = {}
    for (const name of names)
      for (let i = 1; i <= 3; i++) {
        const base = name + '-' + i
        for (const ext of codec === 'webm' && i === 2 ? ['webm', 'mp3'] : [codec]) {
          const file = base + '.' + ext
          files[file] = readFileSync('public/sfx/' + file).toString('base64')
        }
      }
    const results = await page.evaluate(
      async ({ names, files, codec }) => {
        const ctx = new AudioContext()
        await ctx.resume()
        const requests: string[] = []
        const { Ambience } = (window as unknown as { mix: typeof import('../src/ambience') }).mix
        const urls = new Set<string>()
        const make = URL.createObjectURL.bind(URL)
        const revoke = URL.revokeObjectURL.bind(URL)
        URL.createObjectURL = (data) => {
          const url = make(data)
          urls.add(url)
          return url
        }
        URL.revokeObjectURL = (url) => {
          urls.delete(url)
          revoke(url)
        }
        Math.random = () => 0
        window.fetch = async (url) => {
          const name = String(url).split('/').pop()!
          requests.push(name)
          if (name.endsWith('-2.webm')) return new Response('invalid audio')
          if (!files[name]) throw Error(name)
          return new Response(
            Uint8Array.from(atob(files[name]), (c) => c.charCodeAt(0)),
            {
              headers: { 'Content-Type': name.endsWith('mp3') ? 'audio/mpeg' : 'audio/webm' },
            }
          )
        }
        // Mobile WebKit can allow playback on the initial tap and then
        // reject play() on the replacement element several seconds later.
        let blockPlay = false
        const nativePlay = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          if (blockPlay) return Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
          return nativePlay.call(this)
        }
        const layers = names.map((name) => {
          const meter = ctx.createAnalyser()
          meter.connect(ctx.destination)
          const mix = new Ambience(ctx, name, './sfx/', '.' + codec, meter)
          type Track = {
            element: HTMLAudioElement
            gain: GainNode
            buffer?: AudioBuffer
            position: number
            ready: boolean
          }
          const state = mix as unknown as { current?: Track; incoming?: Track }
          return { mix, state, meter }
        })
        let maxOpen = 0
        const wait = async (ok: () => boolean, volume = 0.2) => {
          const stop = performance.now() + 12000
          do {
            for (const { mix } of layers) mix.update(volume, 3000)
            maxOpen = Math.max(maxOpen, urls.size)
            if (ok()) return
            await new Promise((r) => setTimeout(r, 80))
          } while (performance.now() < stop)
          throw Error('Ambience timed out ' + JSON.stringify({ requests, open: urls.size }))
        }
        const times: number[][] = []
        for (let i = 0; i < 3; i++) {
          await wait(() =>
            layers.every(({ state, meter }) => {
              if (
                !state.current ||
                state.incoming ||
                !state.current.ready ||
                state.current.position < 0.15
              )
                return false
              const out = new Float32Array(meter.fftSize)
              meter.getFloatTimeDomainData(out)
              return out.some((v) => Math.abs(v) > 1e-5)
            })
          )
          times.push(
            layers.map(({ state }) => {
              const track = state.current!
              if (i === 2 && track.buffer?.sampleRate !== 16000) throw Error('No buffer fallback')
              return track.buffer?.duration ?? track.element.duration
            })
          )
          if (i === 2) break
          blockPlay = i === 1
          for (const { state } of layers) {
            const el = state.current!.element
            el.currentTime = el.duration - 3.9
          }
          await wait(() =>
            layers.every(({ state }) => {
              const a = state.current?.gain.gain.value ?? 0
              const b = state.incoming?.gain.gain.value ?? 0
              return a > 0.15 && b > 0.15 && Math.abs(a * a + b * b - 1) < 0.1
            })
          )
          for (const { mix } of layers) mix.silence(true)
          for (const { state } of layers) {
            if (state.current!.ready || state.incoming!.ready) throw Error('Pause leaked')
          }
          if (blockPlay) {
            await new Promise((r) => setTimeout(r, 2700))
            blockPlay = false
          }
          for (const { mix } of layers) {
            mix.silence(false)
            mix.update(0.2, 3000)
          }
          if (layers.some(({ state }) => !state.incoming)) throw Error('Fade advanced on pause')
        }
        await wait(() => !urls.size && layers.every(({ state }) => !state.current && !state.incoming), 0)
        await ctx.close()
        return { requests, times, maxOpen }
      },
      { names, files, codec }
    )
    expect(results.maxOpen).toBe(6)
    expect(results.requests.sort()).toEqual(Object.keys(files).sort())
    for (const [wind, lake, creek] of results.times) {
      expect(Math.abs(wind - 40)).toBeLessThan(0.1)
      expect(Math.abs(lake - 18.5)).toBeLessThan(0.1)
      expect(Math.abs(creek - 21.9)).toBeLessThan(0.4)
    }
  })
}
