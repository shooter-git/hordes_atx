// The painted sheets of the infected and the creatures: KTX2 files, unpacked in a worker.
import * as T from 'three'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { dropAfterUpload, dropTopLevel } from './device'

export async function unpacker(renderer: T.WebGLRenderer) {
  const { KTX2Loader } = await import('three/addons/loaders/KTX2Loader.js')
  return new KTX2Loader()
    .setTranscoderPath(import.meta.env.BASE_URL + 'basis/')
    .setWorkerLimit(1)
    .detectSupport(renderer)
}

export async function download(url: string) {
  const r = await fetch(url)
  if (!r.ok) throw Error(url + ': ' + r.status)
  return r.arrayBuffer()
}

/** One sheet. A phone never sees the largest level at its size, so there it is not unpacked where wider than `most`. */
export async function sheet(loader: KTX2Loader, url: string, colour: boolean, small: boolean, most = 0) {
  const file = await download(url)
  const large = small && new DataView(file).getUint32(20, true) > most
  const t = await new Promise<T.CompressedTexture>((done, fail) => loader.parse(large ? dropTopLevel(file) : file, done, fail))
  t.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace
  t.anisotropy = small ? 2 : 8
  return dropAfterUpload(t)
}
