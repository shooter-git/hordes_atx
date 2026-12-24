import { strFromU8, unzlibSync } from 'three/addons/libs/fflate.module.js'

/** City data as a build carries it (pipeline/pack-data.mjs): JSON, deflated, in base64. */
export function unpack(text: string): unknown {
  return JSON.parse(strFromU8(unzlibSync(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)))))
}
