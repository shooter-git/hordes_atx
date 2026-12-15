import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'
import { random } from './mesh'

// A single linear multiplier map for all nearby actors. Four complexions,
// three fabric patterns and hair share one sampler. Unmapped vertices sample
// the white corner. Mipmaps let flecks and stitching soften with distance.
const edge = 256, width = edge * 2, height = edge * 4
export const atlasU = (tile: number, x: number) => ((tile % 2) * edge + 6 + x * (edge - 12)) / width
export const atlasV = (tile: number, y: number) => (Math.floor(tile / 2) * edge + 6 + y * (edge - 12)) / height

type Dye = [number, number, number]
const crease: Dye = [57, 49, 51], bruise: Dye = [107, 76, 84], faded: Dye = [187, 154, 132]
const rust: Dye = [117, 42, 34], light: Dye = [255, 250, 235]

export function surfaceAtlas() {
  const pixels = new Uint8Array(width * height * 4).fill(255)
  for (let tile = 0; tile < 8; tile++) {
    const next = random(8271 + tile * 109)
    const origin = (tile % 2) * edge + Math.floor(tile / 2) * edge * width
    const index = (x: number, y: number) => (origin + x + y * width) * 4
    for (let y = 5; y < edge - 5; y++) {
      for (let x = 5; x < edge - 5; x++) {
        const i = index(x, y)
        const grain = tile < 4 ? next() * 54 : next() * 38 + ((x + y) % 3) * 12
        pixels[i] = pixels[i + 1] = pixels[i + 2] = 255 - grain
      }
    }

    // Lightweight soft brush in tile coordinates. Coordinates increase upward.
    const dab = (x: number, y: number, a: number, b: number, dye: Dye, strength: number) => {
      const endX = Math.min(250, x + a), endY = Math.min(250, y + b)
      for (let j = Math.max(5, Math.ceil(y - b)); j <= endY; j++) {
        const row = 1 - ((j - y) / b) ** 2
        for (let k = Math.max(5, Math.ceil(x - a)); k <= endX; k++) {
          const w = (row - ((k - x) / a) ** 2) * strength
          if (w <= 0) continue
          const p = index(k, j)
          for (let c = 0; c < 3; c++) pixels[p + c] += w * (dye[c] - pixels[p + c])
        }
      }
    }
    const line = (x: number, y: number, mx: number, my: number,
      ex: number, ey: number, radius: number, dye: Dye, strength: number) => {
      const n = Math.ceil(Math.hypot(ex - x, ey - y))
      for (let i = 1; i < n; i++) {
        const t = i / n, u = 1 - t
        const r = radius * (.52 + 2.2 * t * u) + next() * .33
        dab(x*u*u + 2*mx*t*u + ex*t*t, y*u*u + 2*my*t*u + ey*t*t, r, r, dye, strength)
      }
    }

    if (tile < 4) {
      // Under-eye folds, hollow cheeks, nasolabial folds, crows' feet, lips.
      for (const side of [-1, 1]) {
        const x = (u: number) => 128 + u * side
        dab(x(48), 129, 42, 22, bruise, .58)
        dab(x(74), 80, 24, 39, crease, .53)
        dab(x(25), 86, 9, 10, bruise, .58)
        dab(x(39), 128, 23, 8, light, .87)
        line(x(22), 125, x(45), 109, x(76), 124, 2.1, crease, .24)
        line(x(29), 113, x(45), 107, x(64), 114, 1.1, crease, .34)
        line(x(23), 84, x(48), 71, x(54), 43, 2, crease, .26)
        line(x(17), 86, x(45), 68, x(46), 49, 1.25, light, .35)
        line(x(6), 165, x(12), 151, x(9), 145, 1.6, crease, .26)
        for (let i = 0; i < 3; i++)
          line(x(69), 127, x(80), 129-i*3, x(90+next()*9), 134-i*7, 1, crease, .43)
        for (let i = 0; i < 24; i++) {
          const u = 18 + next() * 58
          const y = 142 + next() * 6 + u * .1
          line(x(u), y, x(u+5), y+3, x(u+9), y+3, .95, crease, .54)
        }
      }
      for (let i = 0; i < 4; i++) {
        const h = 166 + i*7
        line(66+next()*20, h, 121, h-7-next()*7, 179+next()*15, h-1, 1.24, crease, .28)
        line(84, h+2, 121, h-6, 178, h+1, 1.36, light, .34)
      }
      // Irregular discoloration and stubble, with a different distribution
      // for each complexion. Leave the sclera clear.
      for (let i = 0; i < 760; i++) {
        const x = 16 + next()*224, y = 19 + next()*184
        if (Math.abs(y-130)<11 && Math.abs(Math.abs(x-128)-46)<28) continue
        const r = next()**3*8 + .86
        dab(x, y, r, r*.86, i%4 ? faded : bruise, .08 + next()*.33)
      }
      const badge = tile % 2 === 0 ? 58 : 194
      for(let i=0; i<140; i++){
        const x = badge+(next()-.5)*39, y = 97-tile*5+(next()-.5)*36
        const r = .82+next()**3*3.8
        dab(x,y,r,r*1.25,i%2 ? rust : bruise,.29+next()*.64)
      }
      if (tile===1 || tile===2) for(let i=0; i<890; i++){
        const x = 17 + next()*222, y = 8 + next()*93
        if (y < 27+((x-128)/15)**2) dab(x,y,.87,1.6,crease,.3+next()*.68)
      }
    } else if(tile===7) {
      for(let i=0;i<580;i++){
        const x = next()*256, y = next()*200
        line(x,y,x-9,y+44,x+next()*18,y+105,.7+next(),i%3 ? crease : light,.42)
      }
    } else {
      // Fabric abrasion, drips, creases and raised seams follow the garment.
      for(let i=0;i<85;i++){
        const x=next()*256, y=next()*242
        line(x,y,x+12,y+next()*12,x+35,y+7,.74+next(),i%2 ? light : crease,.2)
      }
      for(let i=0;i<230;i++){
        const x=next()*248, y=next()**3*157
        const r=1+next()**2*9
        dab(x,y,r,r*.79,crease,.06+next()*.34)
      }
      const stainX=[86,159,107][tile-4]
      for(let i=0;i<300;i++){
        const x=stainX+(next()+next()-1)*64, y=148+(next()+next()-1)*66
        const r=next()**3*8+.82
        dab(x,y,r,r*(next()*1.8+1),i%4 ? rust : crease,.3+next()*.62)
        if(i%17===0)line(x,y,x+1,y-4,x+3,y-next()*39,1.47,rust,.54)
      }
      if(tile===4){
        line(128,0,128,120,128,245,3,crease,.43)
        for(let j=0;j<29;j++){
          dab(126,j*8+8,2.1,2.5,light,.82)
          dab(130,j*8+8,2.1,2.5,light,.82)
        }
      }
    }
  }
  const map = new DataTexture(pixels, width, height)
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}
