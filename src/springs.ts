import * as T from 'three'
import { springsSheet } from './springsSheet'
import type { Point } from './world'
import type { Zilker } from './zilker'
import type { ParkMaterials } from './zilkerArt'

// Draws Barton Springs Pool.

/** Mown grass and gravel paths, for the park's picture of its ground. */
const cover: Record<'lawn' | 'walk', Point[][]> = {
  lawn: [
    [[-3108, 1202], [-3060, 1198], [-3056, 1196], [-3030, 1192], [-3012, 1187], [-2968, 1184], [-2944, 1183], [-2924, 1172], [-2912, 1170], [-2904, 1163], [-2888, 1166], [-2880, 1174], [-2900, 1181], [-2950, 1196], [-2968, 1200], [-3000, 1212], [-3040, 1219], [-3094, 1222]],
    [[-2869, 1171], [-2864, 1160], [-2830, 1160], [-2832, 1162]],
    [[-2822, 1213], [-2850, 1214.6], [-2900, 1221.6], [-2950, 1229], [-2962, 1236], [-2960, 1246], [-2946, 1246], [-2941, 1262], [-2939, 1284], [-2926, 1298], [-2858, 1295], [-2816, 1290], [-2813, 1240]],
  ],
  walk: [],
}
export function paintSprings(ctx: CanvasRenderingContext2D, kind: 'lawn' | 'walk') {
  ctx.fillStyle = kind === 'lawn' ? 'rgb(0,0,255)' : 'rgb(0,255,0)'
  for (const p of cover[kind]) {
    ctx.beginPath()
    p.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)))
    ctx.fill()
  }
}

export class SpringsArt extends T.Group {
  static *build(park: Zilker, m: ParkMaterials): Generator<void, SpringsArt> {
    const g = new SpringsArt(),
      { earth, made, water } = yield* springsSheet(park)
    g.name = 'Barton Springs'
    const land = new T.Mesh(earth, m.earth)
    land.receiveShadow = true
    const floors = made.mesh(m.paint)
    g.add(land, floors)
    if (m.water) g.add(new T.Mesh(water, m.water))
    return g
  }
  stream(x: number, z: number, quality: number) {
    void x
    void z
    void quality
    return false
  }
}
