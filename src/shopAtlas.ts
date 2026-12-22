import { dropAfterUpload } from './device'
import { diningRoom } from './diningRoom'
import * as T from 'three'
import { random } from './mesh'
import { atOnce } from './slices'

// Each 256 x 96 tile is original procedural artwork in two depth layers.
// The foreground has cutouts so that shelves, tables and planters move
// against the rear wall as the camera passes. Data starts at the bottom.
let atlas: T.DataTexture | undefined
export const shopAtlas = () => atlas ?? atOnce(paintingShops())
/** Paints them ahead, a shop at a time. */
export function* paintingShops(): Generator<void, T.DataTexture> {
  if (atlas) return atlas
  const width = 1024,
    height = 576
  const data = new Uint8Array(width * height * 4)
  for (let kind = 0; kind < 8; kind++) {
    yield
    const rnd = random(51717 + kind * 448)
    const base = (kind % 4) * 256 + Math.floor(kind / 4) * width * 96
    let front = false
    const index = (x: number, y: number) => (base + x + y * width + (front ? width * 192 : 0)) * 4
    function pixel(x: number, y: number, c: number, f = 1) {
      const i = index(x, y)
      data[i] = Math.min(255, (c >> 16) * f)
      data[i + 1] = Math.min(255, ((c >> 8) & 255) * f)
      data[i + 2] = Math.min(255, (c & 255) * f)
      data[i + 3] = 255
    }
    function rect(x: number, y: number, w: number, h: number, c: number, f = 1) {
      for (let j = Math.max(0, Math.floor(y)); j < Math.min(96, y + h); j++)
        for (let k = Math.max(0, Math.floor(x)); k < Math.min(256, x + w); k++) pixel(k, j, c, f)
    }
    function glow(x: number, y: number, rx: number, ry: number, light: number) {
      for (let j = Math.max(0, y - ry); j < Math.min(96, y + ry); j++)
        for (let i = Math.max(0, x - rx); i < Math.min(256, x + rx); i++) {
          const b = index(i, j),
            d = Math.max(0, 1 - ((x - i) / rx) ** 2 - ((y - j) / ry) ** 2) ** 2
          data[b] = Math.min(255, data[b] + d * (light >> 16))
          data[b + 1] = Math.min(255, data[b + 1] + d * ((light >> 8) & 255))
          data[b + 2] = Math.min(255, data[b + 2] + d * (light & 255))
        }
    }
    const metal = 0x232832,
      oak = 0x815233,
      brass = 0xd9ab65,
      pale = 0xffedbb
    const deck = kind >= 6
    const wall = [0x9d795f, 0x718b80, 0xa7a296, 0x758897, 0x907c71, 0x6d6b64, 0x849da8, 0x9b9989][kind]
    const colors = [0xab4331, 0xc09255, 0x566d56, 0x84715b, 0x604b49, 0xb8b59e, 0x3e657b]
    const color = () => colors[Math.floor(rnd() * colors.length)]
    for (let y = 0; y < 96; y++)
      for (let x = 0; x < 256; x++) {
        const edge = Math.min(x, 255 - x)
        const f =
          (0.59 + 0.3 * Math.sin(y * 0.035) + 0.13 * rnd()) * (0.61 + 0.39 * Math.min(1, edge / 41))
        const c = y > 71 ? 0x786758 : y < 21 ? 0x827970 : wall
        pixel(x, y, c, f * (deck ? 0.74 : 1))
      }
    rect(0, 20, 256, 4, metal)
    rect(0, 71, 256, 3, metal)
    for (let x = 9; x < 250; x += 42) {
      rect(x, 23, 2, 48, metal)
      for (let h = 0; h < 19; h++) rect(x + (x - 128) * 0.008 * h, 74 + h, 3, 1, metal)
    }
    function rack(x: number) {
      for (let row = 0; row < 4; row++) {
        const y = 24 + row * 10
        rect(x, y, 35, 10, 0x322c28)
        rect(x, y, 35, 2, oak)
        for (let i = 1; i < 31; i += 4) rect(x + i, y + 2, 2 + rnd(), 2 + rnd() * 5, color())
        rect(x, y + 8, 35, 1, brass)
      }
    }
    function art(x: number) {
      rect(x, 35, 27, 27, metal)
      rect(x + 2, 37, 23, 23, pale)
      for (let j = 0; j < 6; j++)
        rect(x + 4 + rnd() * 12, 40 + rnd() * 12, 4 + rnd() * 4, 4 + rnd() * 4, color())
    }
    if (deck) {
      rect(0, 26, 256, 36, 0x38444e)
      for (let x = 0; x < 256; x += 32) {
        rect(x + 2, 40, 30, 17, kind === 6 ? 0x8395a2 : 0x988d77)
        rect(x + 2, 37, 30, 2, 0x707d83)
      }
      for (let x = 0; x < 256; x += 82) {
        rect(x, 18, 8, 55, 0x96938b)
        rect(x, 28, 8, 11, 0xd59837)
      }
    } else {
      for (let j = 0; j < 6; j++) {
        const x = 13 + j * 42
        if (kind === 4 || (kind === 2 && j % 3 !== 0) || j === kind) rack(x)
        else if (kind !== 3 && (j + kind) % 2 === 0) art(x)
        else {
          rect(x, 24, 35, 42, 0x2e363a)
          rect(x + 2, 25, 31, 39, kind === 3 ? 0x8ba2ac : 0x49595d)
          rect(x + 17, 24, 2, 42, metal)
        }
      }
    }
    // Pendant pools, diffuse ceiling strips and isolated task lights.
    // Leave unlit gaps between them so the street never reads as one lamp.
    const fixtures = [3, 2, 4, 2, 3, 5, 4, 4][kind]
    const strip = deck || kind === 2 || kind === 3
    for (let j = 0; j < fixtures; j++) {
      const x = Math.floor(((j + 0.5) * 256) / fixtures)
      const h = strip ? 73 : 53 + Math.floor(rnd() * 13)
      if (!strip) rect(x, h, 1, 93 - h, metal)
      const r = strip ? 14 : kind === 5 ? 3 : 5
      rect(x - r - 1, h, 2 * r + 2, 4, metal)
      glow(x, h - 5, strip ? 35 : 19, strip ? 18 : 24, strip ? 0x596469 : 0x936d49)
      rect(x - r, h - 1, r * 2, 3, strip ? 0xeaf2ec : pale)
    }
    front = true
    function plant(x: number) {
      rect(x - 5, 2, 11, 12, 0x8f5134)
      rect(x - 6, 11, 13, 3, 0xcf9565)
      for (let k = 0; k < 8; k++) {
        const dx = rnd() - 0.5,
          h = 12 + Math.floor(23 * rnd())
        for (let j = 0; j < h; j++)
          rect(x + dx * j, 13 + j, 1 + Math.sin((j / h) * Math.PI) * 3, 1, k % 2 ? 0x405c35 : 0x607d45)
      }
    }
    if (deck) {
      for (let x = 13; x < 213; x += 76) {
        if (rnd() < 0.18) continue
        const c = color()
        rect(x, 11, 59, 16, c, 0.75)
        rect(x + 13, 27, 32, 8, c, 0.79)
        rect(x + 15, 26, 28, 7, 0x27313c)
        rect(x + 2, 15, 54, 4, 0x232527)
        for (const s of [x + 6, x + 45]) {
          rect(s, 5, 8, 10, 0x201e21)
          rect(s - 2, 20, 11, 3, kind === 6 ? 0xe8c47f : 0xb04432)
        }
      }
      for (const x of [77, 208]) {
        rect(x, 0, 10, 96, 0x55585b)
        rect(x + 1, 0, 3, 96, 0x8f9392)
        rect(x, 25, 10, 12, 0xd39a40)
      }
    } else if (kind === 0 || kind === 5) {
      for (let x = 14; x < 241; x += 57) {
        rect(x, 26, 39, 4, oak)
        rect(x + 17, 0, 4, 26, metal)
        for (const s of [x - 3, x + 29]) {
          rect(s, 2, 2, 18, metal)
          rect(s + 10, 2, 2, 18, metal)
          rect(s, 16, 12, 4, 0x874a33)
          rect(s, 20, 3, 13, oak)
        }
        rect(x + 12, 30, 5, 6, pale)
      }
    } else if (kind === 1) {
      // A long upholstered bench in front of the glazed garden wall.
      rect(47, 5, 152, 13, 0x333536)
      for (let j = 0; j < 4; j++) {
        rect(47 + 38 * j, 14, 37, 17, 0x546561)
        rect(47 + 38 * j, 14, 37, 4, 0x75837b)
      }
      plant(179)
    } else if (kind === 2 || kind === 4) {
      for (let j = 0; j < 5; j++) {
        const x = j * 53 + 7
        rect(x, 3, 40, 16, oak)
        for (let k = 1; k < 34; k += 7) {
          const h = 9 + 16 * rnd()
          rect(x + k, 19, 6, h, color())
          rect(x + k, 18 + h - 3, 5, 2, brass)
        }
        rect(x, 17, 40, 2, pale)
      }
    } else {
      rect(55, 7, 133, 26, 0x543f34)
      rect(56, 11, 131, 19, 0xa46d46)
      for (let x = 56; x < 187; x += 6) rect(x, 11, 2, 19, oak)
      rect(54, 31, 135, 3, brass)
      for (const x of [72, 151]) rect(x, 34, 17, 12, metal)
    }
    if (!deck) {
      plant(23)
      plant(222)
    }
  }
  yield
  diningRoom(data)
  yield
  atlas = new T.DataTexture(data, width, height)
  atlas.colorSpace = T.SRGBColorSpace
  atlas.magFilter = T.LinearFilter
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.generateMipmaps = true
  atlas.needsUpdate = true
  return dropAfterUpload(atlas)
}
