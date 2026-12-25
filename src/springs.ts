import * as T from 'three'
import { Batch } from './mesh'
import { houseBeds, rooms, shell } from './springsHouse'
import { kerb, line, rails, ribbon } from './springsPlan'
import { springsSheet } from './springsSheet'
import { track, yardBeds, yardFar, yardNear } from './springsYard'
import { Planting } from './trees'
import type { Point } from './world'
import type { Zilker } from './zilker'
import type { ParkMaterials } from './zilkerArt'

// Draws Barton Springs Pool.

type Cover = 'lawn' | 'walk' | 'bare'
/** Mown grass, paving and trodden earth, for the park's picture of its ground. */
const cover: Record<Cover, Point[][]> = {
  lawn: [
    [[-3108, 1202], [-3060, 1198], [-3056, 1196], [-3030, 1192], [-3012, 1187], [-2968, 1184], [-2944, 1183], [-2924, 1172], [-2912, 1170], [-2904, 1163], [-2888, 1166], [-2880, 1174], [-2900, 1181], [-2950, 1196], [-2968, 1200], [-3000, 1212], [-3040, 1219], [-3094, 1222]],
    [[-2869, 1171], [-2864, 1160], [-2830, 1160], [-2832, 1162]],
    [[-2822, 1213], [-2850, 1214.6], [-2900, 1221.6], [-2950, 1229], [-2962, 1236], [-2960, 1246], [-2946, 1246], [-2941, 1262], [-2939, 1284], [-2926, 1298], [-2858, 1295], [-2816, 1290], [-2813, 1240]],
  ],
  // The plaza before the bathhouse and its gate, and round the train and its platform.
  walk: [
    [...kerb, [-2926.4, 1171], [-2931, 1177.6], [-2944, 1180.4], [-2958, 1181.8], [-2974, 1186], [-2978, 1168.4], [-3000, 1174.4], [-3001, 1168], [-3012, 1165], [-3022, 1172]],
    [[-2928, 1141.6], [-2904, 1140.2], [-2850, 1137.6], [-2830, 1136.4], [-2829, 1139], [-2846, 1140.6], [-2846.4, 1152.6], [-2866, 1153.4], [-2867, 1142.4], [-2904, 1144], [-2927, 1144.8]],
    [[-2918, 1137.6], [-2902, 1139.6], [-2894, 1139], [-2890, 1136.6], [-2891, 1132.2], [-2896, 1132.4], [-2907, 1137.8]],
  ],
  // The round bed, the gravel below the dam, the playground, and the footpath along the creek's south bank.
  bare: [
    Array.from({ length: 16 }, (_, i): Point => [-2952.7 + 8.4 * Math.cos(i * 0.3927), 1169.3 + 8.4 * Math.sin(i * 0.3927)]),
    [[-2822, 1156], [-2808, 1152.6], [-2792, 1153], [-2788, 1160], [-2794, 1165.6], [-2811, 1163.6], [-2822, 1164.6]],
    [[-2856.6, 1091.4], [-2864, 1113], [-2857, 1134], [-2840, 1134], [-2828, 1131.6], [-2834, 1122], [-2826, 1116], [-2822, 1105], [-2837, 1089]],
    [[-2925, 1141], [-2931, 1131], [-2925, 1115], [-2908, 1108], [-2890, 1106], [-2898, 1128], [-2908, 1129.6], [-2918, 1132]],
    ribbon([[-2676, 1202.6], [-2712, 1207.8], [-2752, 1207.6], [-2788, 1208], [-2804, 1210.6], [-2819, 1212]], 1.3),
  ],
}
const tone: Record<Cover, string> = { lawn: 'rgb(0,0,255)', walk: 'rgb(0,255,0)', bare: 'rgb(0,0,0)' }
export function paintSprings(ctx: CanvasRenderingContext2D, kind: Cover) {
  ctx.fillStyle = tone[kind]
  for (const p of cover[kind]) {
    ctx.beginPath()
    p.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)))
    ctx.fill()
  }
}

/** Further off than this nothing smaller than a wall is drawn, by quality. */
const reach = [130, 190, 250, 320]
export class SpringsArt extends T.Group {
  private near = new T.Group()
  private track!: T.Object3D
  static *build(park: Zilker, m: ParkMaterials): Generator<void, SpringsArt> {
    const g = new SpringsArt(),
      { earth, made, water } = yield* springsSheet(park),
      ground = (x: number, z: number) => park.bare(x, z)
    g.name = 'Barton Springs'
    const land = new T.Mesh(earth, m.earth)
    land.receiveShadow = true
    const lamps = new Batch()
    shell(made)
    yield
    yardFar(made, lamps)
    g.add(land, made.mesh(m.paint), lamps.mesh(m.lamps))
    if (m.water) g.add(new T.Mesh(water, m.water))
    yield
    const near = new Batch(),
      film = new Batch(),
      light = new Batch()
    rooms(near, film, light)
    yield
    yardNear(near, ground)
    yield
    track(near, ground, rails, true)
    g.near.add(near.mesh(m.paint), light.mesh(m.lamps))
    if (m.film) {
      const panes = film.mesh(m.film)
      panes.castShadow = false
      g.near.add(panes)
    }
    const planting = new Planting()
    houseBeds(planting)
    yardBeds(planting)
    planting.attach(g.near)
    yield
    const long = new Batch()
    track(long, ground, line, false)
    g.track = long.mesh(m.paint)
    g.track.castShadow = false
    g.near.visible = g.track.visible = false
    g.add(g.near, g.track)
    return g
  }
  /** Shows what is near enough to be seen, and tells whether that changed. */
  stream(x: number, z: number, quality: number) {
    const off = Math.hypot(Math.max(-3125 - x, 0, x + 2640), Math.max(1100 - z, 0, z - 1255)),
      near = off < reach[quality],
      track = line.some(([a, b]) => Math.hypot(a - x, b - z) < 0.8 * reach[quality])
    if (near === this.near.visible && track === this.track.visible) return false
    this.near.visible = near
    this.track.visible = track
    return true
  }
}
