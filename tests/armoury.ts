import { readFileSync } from 'node:fs'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { openArsenal } from '../src/arsenal'

/** Load the packed weapons from disk, as the game does over the network. */
export async function openModels() {
  await MeshoptDecoder.ready
  const b = readFileSync(new URL('../public/models/arsenal/arsenal.bin', import.meta.url))
  return openArsenal(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, MeshoptDecoder)
}
