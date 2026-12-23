import type { Texture } from 'three'
import { free } from './free'

// A phone's browser closes a page that holds more memory than it likes, with
// no error the page can see. docs/development.md, "Memory on phones", has the
// budget; what follows is how a phone keeps to it. Phones and tablets only: a
// laptop with a touch screen is steered by a mouse and keeps everything.
export const handheld = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches

// Set for a session that follows one the browser cut short (src/main.ts).
export const lean = { on: false }

// Songs and effects as a phone holds them. A phone's own speaker reaches
// neither the stereo nor much of the top octave these leave out.
export const songRate = 32000
export const clipRate = 24000

/**
 * Decode a recording, on a phone at a lower rate and in mono: the decoded copy
 * is raw 32-bit samples, 23 MB for each stereo minute at 48 kHz.
 */
export async function decodeAudio(c: BaseAudioContext, bytes: ArrayBuffer, rate: number, small = handheld) {
  if (!small || rate >= c.sampleRate || typeof OfflineAudioContext === 'undefined') return c.decodeAudioData(bytes)
  const buffer = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes)
  if (buffer.numberOfChannels < 2) return buffer
  const mono = new AudioBuffer({ length: buffer.length, sampleRate: buffer.sampleRate, numberOfChannels: 1 })
  const out = mono.getChannelData(0),
    share = 1 / buffer.numberOfChannels
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const from = buffer.getChannelData(c)
    for (let i = 0; i < out.length; i++) out[i] += from[i] * share
    // A song in stereo is 34 MB, and the browser may keep it for a long while.
    free(from)
  }
  return mono
}

/**
 * Fetch a picture at a share of its size. Unlike an <img>, whose decoded copy
 * the browser keeps for as long as the texture lives, a bitmap can be closed.
 */
export async function smallPicture(url: string, share: number) {
  const response = await fetch(url)
  if (!response.ok) throw Error(url + ': ' + response.status)
  const blob = await response.blob()
  const plain = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const
  const whole = await createImageBitmap(blob, plain)
  if (share >= 1) return whole
  try {
    return await createImageBitmap(whole, {
      ...plain,
      resizeWidth: Math.round(whole.width * share),
      resizeHeight: Math.round(whole.height * share),
      resizeQuality: 'medium',
    })
  } finally {
    whole.close()
  }
}

/**
 * Let go of a texture's own copy of its pixels once the graphics card has one. A
 * canvas must have been drawn for the last time: the browser keeps all of it
 * for as long as it has a size.
 */
export function dropAfterUpload<X extends Texture>(texture: X, small = handheld) {
  if (small)
    texture.onUpdate = () => {
      texture.onUpdate = null
      const image = texture.image as Partial<HTMLCanvasElement> & { close?(): void; data?: ArrayBufferView | null } | undefined
      image?.close?.()
      if (image?.getContext) image.width = image.height = 1
      if (image?.data) {
        free(image.data)
        image.data = null
      }
      for (const level of texture.mipmaps ?? []) free((level as { data?: ArrayBufferView }).data)
      texture.mipmaps = []
    }
  return texture
}

/**
 * A KTX2 (BasisLZ) picture without its largest level, a quarter of the memory
 * to unpack. Only the header changes, in the file itself: the level's own bytes
 * stay, unread. Anything else is left as it was.
 */
export function dropTopLevel(file: ArrayBuffer) {
  const v = new DataView(file)
  const word = (at: number) => v.getUint32(at, true)
  const levels = word(40),
    sgd = word(64),
    sgdSize = word(72)
  // One flat colour picture, several levels, BasisLZ.
  if (levels < 2 || word(28) || word(32) > 1 || word(36) !== 1 || word(44) !== 1 || !sgdSize) return file
  const bytes = new Uint8Array(file)
  v.setUint32(20, word(20) >> 1, true)
  v.setUint32(24, word(24) >> 1, true)
  v.setUint32(40, levels - 1, true)
  // 24 bytes a level from byte 80, largest first.
  bytes.copyWithin(80, 104, 80 + levels * 24)
  // The shared tables' own 20-byte header, then 20 bytes a level: slide the
  // header over the largest level's entry.
  bytes.copyWithin(sgd + 20, sgd, sgd + 20)
  v.setUint32(64, sgd + 20, true)
  v.setUint32(72, sgdSize - 20, true)
  return file
}
