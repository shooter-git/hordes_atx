import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import type { Sound } from '../src/audio'
const bank: Record<string, number> = JSON.parse(readFileSync('src/data/sfx.json', 'utf8'))

test('recorded effects decode in both formats and the streamed wind recovers offline', async ({
  page,
}) => {
  const client = buildSync({
    entryPoints: ['src/audio.ts'],
    define: { 'import.meta.env': '{}' },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'client',
  })
  await page.addScriptTag({ content: client.outputFiles[0].text })
  for (const ext of ['webm', 'mp3']) {
    const files: Record<string, string> = {}
    for (const [key, n] of Object.entries(bank)) {
      for (let i = 1; i <= n; i++) {
        const file = key + (n > 1 ? '-' + i : '') + '.' + ext
        files[file] = readFileSync('public/sfx/' + file).toString('base64')
      }
    }
    // Force a real media decode failure, independent of AudioBuffer support.
    const fallback = 'ambience-wind.mp3'
    files[fallback] = readFileSync('public/sfx/' + fallback).toString('base64')
    const result = await page.evaluate(
      async ({ ext, files }) => {
        type Mixer = {
          clips: Map<string, AudioBuffer[]>
          stream(key: string, out: AudioNode): { element: HTMLAudioElement }
        }
        const { Sound } = (
          window as unknown as { client: { Sound: typeof import('../src/audio').Sound } }
        ).client
        const requests: string[] = []
        HTMLMediaElement.prototype.canPlayType = () => (ext === 'webm' ? 'probably' : '')
        window.fetch = async (url) => {
          const file = String(url).split('/').pop()!
          requests.push(file)
          if (file === 'ambience-wind.webm') return new Response('invalid audio')
          const bytes = files[file]
          if (!bytes) return new Response(null, { status: 404 })
          return new Response(
            Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)),
            { headers: { 'Content-Type': file.endsWith('mp3') ? 'audio/mpeg' : 'audio/webm' } }
          )
        }
        const sound: Sound = new Sound()
        sound.mute(true)
        sound.prefetch()
        sound.start()
        await sound.loaded
        const mixer = sound as unknown as Mixer
        const c = sound.context!
        const { element } = mixer.stream('ambience-wind', c.destination)
        await new Promise<void>((resolve, reject) => {
          const fail = setTimeout(() => reject(Error('No playable ambient stream')), 10000)
          element.onloadedmetadata = () => {
            clearTimeout(fail)
            resolve()
          }
        })
        // A successful decode can still yield an empty take or a bad edit.
        const decoded: Record<string, number> = {}
        let bytes = 0
        for (const [name, buffers] of mixer.clips) {
          decoded[name] = buffers.length
          for (const [take, buffer] of buffers.entries()) {
            const samples = buffer.getChannelData(0)
            bytes += samples.byteLength
            let energy = 0
            for (const value of samples) energy += value * value
            if (
              buffer.numberOfChannels !== 1 ||
              !Number.isFinite(energy) ||
              energy <= samples.length * 1e-8
            ) {
              throw Error('Invalid or silent ' + name + ' take ' + (take + 1) + ' in ' + ext)
            }
          }
        }
        const duration = element.duration,
          paused = element.paused
        URL.revokeObjectURL(element.src)
        await c.close()
        return { decoded, duration, paused, requests, bytes, sampleRate: c.sampleRate }
      },
      { ext, files }
    )
    const { 'ambience-wind': beds, ...clips } = bank
    console.log({ codec: ext, decodedBytes: result.bytes, sampleRate: result.sampleRate })
    expect(beds).toBe(1)
    expect(result.decoded).toEqual(clips)
    expect(result.paused).toBe(true)
    expect(result.duration).toBeGreaterThan(35)
    expect(result.requests.sort()).toEqual(Object.keys(files).sort())
  }
})
