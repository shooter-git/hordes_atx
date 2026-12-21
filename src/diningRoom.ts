import { random } from './mesh'

// The last two rows of the storefront atlas span three uninterrupted walls.
// The dining room has a bank of booths. A separate kitchen and the side
// counter are visible through the smaller building's two window runs.
export function diningRoom(data: Uint8Array) {
  const stride = 1024
  for (let scene = 0; scene < 3; scene++) {
    const randomValue = random(539 + scene * 411)
    const width = 340
    let layer = 0
    const index = (x: number, y: number) => 4 * (2 + scene * width + x + (384 + layer * 96 + y) * stride)
    function rect(x: number, y: number, w: number, h: number, c: number, v = 1) {
      for (let j = Math.max(0, Math.floor(y)); j < Math.min(96, y + h); j++)
        for (let i = Math.max(0, Math.floor(x)); i < Math.min(width, x + w); i++) {
          const k = index(i, j)
          data[k] = Math.min(255, (c >> 16) * v)
          data[k + 1] = Math.min(255, ((c >> 8) & 255) * v)
          data[k + 2] = Math.min(255, (c & 255) * v)
          data[k + 3] = 255
        }
    }
    const wood = 0x7c371d,
      iron = 0x201d1c,
      brass = 0xd99c50,
      ivory = 0xffedcc
    rect(0, 0, width, 96, 0x41342e)
    for (let i = 0; i < width; i += 17) rect(i, 75, 3, 21, iron)
    // Brick headers, tiled kitchen walls and an uneven pool of indirect light.
    for (let j = 0; j < 10; j++) {
      for (let x = -7 * (j % 2); x < width; x += 14) {
        const c = scene === 1 ? 0xdbd3bc : randomValue() < 0.34 ? 0xa14b32 : 0x853b26
        rect(x, 19 + j * 6, 13, 5, c, 0.57 + 0.4 * randomValue())
      }
    }
    rect(0, 19, width, 3, wood)
    rect(0, 78, width, 4, iron)
    if (scene === 0) {
      for (const [x, w, h, y] of [
        [17, 27, 30, 38],
        [51, 16, 18, 48],
        [74, 39, 24, 39],
        [119, 20, 30, 41],
        [254, 37, 31, 38],
        [299, 20, 19, 42],
      ]) {
        rect(x, y, w, h, iron)
        rect(x + 2, y + 2, w - 4, h - 4, ivory)
        rect(x + 4, y + 4, w - 8, h - 8, 0x27616b)
        for (let i = 4; i < w - 5; i += 2)
          rect(x + i, y + 4, 2, randomValue() * (h - 10), randomValue() < 0.4 ? 0xd46936 : 0xe7ba73)
      }
    }
    if (scene !== 1) {
      const x = scene === 0 ? 148 : 17
      rect(x, 22, 97, 54, 0x281c18)
      for (let y = 23; y < 70; y += 16) {
        rect(x, y, 97, 2, brass)
        for (let t = x + 3; t < x + 92; t += 5) {
          const color = [0x254238, 0xb35d28, 0x615447, 0x5a2214][Math.floor(randomValue() * 4)]
          const h = Math.floor(6 + 5 * randomValue())
          rect(t, y + 2, 4, h, color)
          rect(t + 1, y + h, 2, 5, color)
          rect(t, y + 4, 4, 3, 0xeed0a0, 0.45 + 0.55 * randomValue())
        }
      }
    }
    if (scene !== 0) {
      const x = scene === 1 ? 39 : 145
      const span = scene === 1 ? 76 : 132
      rect(x, 19, span + 8, 53, 0x988d77)
      for (let k = 0; k < 2; k++) {
        rect(x + 4, 23 + k * 24, span, 19, iron)
        rect(x + 7, 26 + k * 24, span - 6, 5, 0xff8326)
        for (let i = 0; i < span / 22; i++) rect(x + 8 + i * 21, 31 + k * 24, 10, 5, 0xf9bc44)
      }
      for (let i = 0; i < 25; i++)
        rect(x - 6 + i * 0.62, 70 + i, span + 20 - i * 1.24, 1, 0xd3cbc1, 0.54 + i * 0.014)
      if (scene === 1)
        for (let j = 0; j < 3; j++) {
          const t = 158 + 52 * j
          rect(t, 32, 45, 42, wood)
          rect(t + 2, 34, 41, 38, 0x1e2725)
          rect(t + 10, 64, 24, 4, 0xffcc77)
          for (let i = 0; i < 6; i++) {
            rect(t + 5, 37 + 4 * i, 13 + randomValue() * 12, 1, ivory, 0.72)
            rect(t + 34, 37 + 4 * i, 5, 1, ivory)
          }
        }
    }
    const lamps =
      scene === 0
        ? [39, 97, 168, 220, 283, 315]
        : scene === 1
          ? [60, 130, 202, 290]
          : [32, 86, 142, 238, 285]
    for (let j = 0; j < 96; j++)
      for (let i = 0; i < width; i++) {
        const k = index(i, j)
        let light = 0.29 + 0.08 * randomValue()
        for (const x of lamps)
          light += 0.98 * Math.max(0, 1 - ((x - i) / 46) ** 2 - ((52 - j) / 54) ** 2) ** 2
        for (let channel = 0; channel < 3; channel++)
          data[k + channel] = Math.min(255, data[k + channel] * light)
      }
    layer = 1
    for (const x of lamps) {
      const y = 63 + Math.floor(randomValue() * 11)
      rect(x, y, 1, 96, iron)
      for (let j = 0; j < 8; j++) rect(x - 9 + j, y + j, 19 - 2 * j, 1, 0xae271b, 0.48 + j * 0.09)
      rect(x - 8, y - 1, 17, 2, brass)
      rect(x - 6, y - 2, 13, 2, ivory)
    }
    if (!scene) {
      for (const x of [5, 78, 159, 245, 314]) {
        rect(x, 0, 17, 35, 0x521815)
        rect(x + 3, 0, 3, 31, 0x73251e)
        rect(x + 29, 0, 4, 18, iron)
        rect(x + 15, 17, 43, 3, wood)
        rect(x + 15, 20, 43, 1, brass)
        rect(x + 25, 21, 4, 10, 0xac2615)
        rect(x + 26, 31, 2, 3, ivory)
        rect(x + 31, 21, 7, 7, 0xbdb5a2)
      }
    } else {
      rect(0, 0, width, 18, wood)
      for (let i = 0; i < width; i += 6) rect(i, 0, 2, 18, iron)
      rect(0, 18, width, 3, brass)
      for (let i = 0; i < 6; i++) {
        const x = 24 + 53 * i
        const w = 18 + Math.floor(randomValue() * 11)
        if (scene === 1 && (i === 0 || i === 1)) continue
        for (let k = 0; k < Math.floor(1 + randomValue() * 6); k++) {
          rect(x - (k % 3) - 1, 21 + 5 * k, w + 2, 5, iron)
          rect(x - (k % 3), 22 + 5 * k, w, 3, 0xd5b487)
          rect(x + 5, 23 + 5 * k, 9, 1, 0xb02617)
        }
      }
    }
  }
}
