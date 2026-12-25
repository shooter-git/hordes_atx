import { readFileSync } from 'node:fs'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { openArsenal } from '../src/arsenal'

const packed = (name: string) => new Uint8Array(readFileSync(new URL('../public/models/arsenal/' + name + '.bin', import.meta.url))).buffer
/** Load the packed weapons from disk, as the game does over the network. */
export async function openModels() {
  await MeshoptDecoder.ready
  return openArsenal(packed('arsenal'), MeshoptDecoder)
}
/** The upgrade kits, aircraft and street items; with the weapons, all there is. */
export async function openGear() {
  await MeshoptDecoder.ready
  return openArsenal(packed('gear'), MeshoptDecoder, 'gear')
}
