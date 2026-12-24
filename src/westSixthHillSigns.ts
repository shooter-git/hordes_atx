import type { Planting } from './trees'
import { avenue } from './avenuePlan'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { panel } from './rioEleventhStreet'
import { lettering } from './rioLetters'
import { drawTenthSigns } from './westTenthSigns'

// Asset numbers identify the principal face at each City location.
// Opposing green flags share a pole. Keep both alley entrances clear.
const parking = [
  [22909, -760.35, 787.44, 6, 'flag'],
  [756889, -707.77, 793.67, 1, 'right'],
  [757255, -720.21, 702.02, 5, 'left'],
  [757259, -719.9, 719.86, 5, 'right'],
  [757266, -705.92, 715.46, 1, 'flag'],
  [757268, -706.6, 686.28, 1, 'right'],
  [761842, -831.36, 734.1, 1, 'flag'],
  [761849, -816.75, 709.73, 1, 'flag'],
  [761851, -813.59, 739.32, 1, 'left'],
  [761857, -811.95, 748.98, 1, 'left'],
  [761913, -731.56, 768.5, 7, 'left'],
  [761919, -773.98, 767.75, 6, 'flag'],
  [810314, -799.57, 786.69, 0, 'right'],
  [829761, -811, 766.92, 4, 'right'],
  [845183, -753.24, 787.48, 0, 'left'],
  [845184, -817.42, 790.8, 6, 'right'],
  [845185, -831, 758.52, 2, 'right'],
] as const

const restrictions = [
  [756557, -837.1, 786.8, 0, '15 MIN', 'SERVICE'],
  [761862, -816.2, 764.5, 1, 'W 6TH ST', 'ONE WAY'],
  [761911, -726.56, 768.52, 4, 'MOTORCYCLE', 'ONLY'],
  [761921, -783.42, 767.55, 4, 'PAY', ''],
  [772096, -706.21, 704.23, 4, 'SPEED', '25'],
  [835124, -701.24, 769.07, 4, '5 MIN', 'PASSENGER'],
  [845191, -766.64, 767.82, 4, 'PAY', ''],
  [848004, -701.35, 727.42, 6, '30 MIN', 'LOADING'],
] as const

export function westSixthHillSignPosts() {
  return [...parking, ...restrictions].map(([, u, v]) => {
    const [x, z] = avenue(u, v)
    return { x, z, r: 0.08 }
  })
}

export function westSixthHillSigns(g: Batch, ground: Ground) {
  drawTenthSigns(g, ground, parking, 0.34)
  const white = 0xf3f2e8,
    ink = 0x181e20
  for (const [, u, v, bearing, message, sub] of restrictions) {
    const p = avenue(u, v),
      [x, z] = p
    const y = ground(x, z),
      a = (bearing * Math.PI) / 4
    const f = wall(g, p, [x - Math.cos(a), z - Math.sin(a)], y + 2.56)
    g.cyl(0x888d8f, x, y + 1.254, z, 0.033, 3.32, 0, 0, 7)
    g.cyl(0x686864, x, y + 0.11, z, 0.062, 0.167, 0, 0, 7)
    if (message === 'PAY') {
      panel(g, p, y + 2.56, bearing, 'pay')
    } else if (message === 'W 6TH ST') {
      f.box(0x888b87, 0, 0.16, 0.046, 1.27, 0.31, 0.032)
      f.plate(0x175d49, 0, 0.16, 0.065, 1.25, 0.292)
      lettering(f, message, 0, 0.16, 0.07, 0.128, white)
      f.plate(white, 0, -0.239, 0.05, 1.086, 0.327)
      f.plate(ink, 0, -0.239, 0.055, 1.065, 0.303)
      f.plate(white, 0.066, -0.239, 0.059, 0.808, 0.16)
      const k = g.pos.length / 3
      for (const [t, h] of [
        [-0.5, -0.239],
        [-0.331, -0.37],
        [-0.331, -0.108],
      ])
        g.vertex(...f.at(t, h, 0.062), white)
      g.idx.push(k, k + 1, k + 2)
      lettering(f, sub, 0.067, -0.239, 0.066, 0.086, ink)
    } else if (message === 'SPEED') {
      f.box(0xa2a4a2, 0, 0, 0.042, 0.562, 0.704, 0.03)
      f.plate(ink, 0, 0, 0.06, 0.541, 0.686)
      f.plate(white, 0, 0, 0.063, 0.512, 0.657)
      lettering(f, message, 0, 0.235, 0.07, 0.078, ink)
      lettering(f, 'LIMIT', 0, 0.11, 0.07, 0.078, ink)
      lettering(f, sub, 0, -0.132, 0.07, 0.244, ink)
    } else {
      f.box(0x929494, 0, 0, 0.04, 0.497, 0.614, 0.034)
      f.plate(white, 0, 0, 0.059, 0.48, 0.6)
      f.plate(0xb53f32, 0, 0.193, 0.063, 0.445, 0.165)
      lettering(f, message, 0, 0.193, 0.069, Math.min(0.093, 0.415 / message.length), white)
      lettering(f, sub, 0, -0.018, 0.066, 0.421 / sub.length, ink)
      f.plate(ink, 0, -0.161, 0.065, 0.288, 0.016)
    }
  }
}

// Low planting between the two public walks and the raised entry at
// 711 W Seventh. The eastern bed is shallower where 635232 turns south.
export function westSixthHillBeds(plants: Pick<Planting, 'shrub'>, ground: Ground) {
  const add = (u: number, v: number, r: number, h: number) => {
    const [x, z] = avenue(u, v)
    plants.shrub([x, ground(x, z) + 0.066, z], r, h)
  }
  for (let i = 0; i < 13; i++)
    add(-809.86 + i * 0.503, 681.29 + 0.058 * Math.sin(i * 1.89), 0.31, 0.43 + 0.116 * Math.cos(i * 2.41))
  for (let i = 0; i < 8; i++)
    add(-799.77 + i * 0.423, 681.49 + 0.033 * Math.cos(i * 1.2), 0.217, 0.382 + 0.11 * Math.sin(i * 1.79))
  // The long green island in the front row of 480186 and the two end
  // bulbs in 574688 remain outside the marked stalls and the alley.
  for (let i = 0; i < 8; i++)
    add(-755.49 + i * 0.755, 682.52 + 0.164 * Math.sin(i * 3.6), 0.424, 0.308 + 0.053 * (i % 4))
  for (let i = 0; i < 6; i++) {
    add(-741.83 + 0.08 * Math.cos(i * 2), 702.91 + 0.752 * i, 0.315, 0.35 + 0.078 * Math.sin(i * 1.2))
    add(-742.64 + 0.12 * Math.sin(i), 716.18 + 0.795 * i, 0.386, 0.32 + 0.081 * Math.cos(i * 1.2))
  }
}
