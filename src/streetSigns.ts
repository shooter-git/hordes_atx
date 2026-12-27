import { dropAfterUpload } from './device'
import { rioPanel } from './rioEleventhStreet'
import { left, right } from './glyphs'
import {fourthMarker,markerLettering} from './fourthMarker'
import { garagePoint } from './garagePlan'
import sidePosts from './data/sidePosts.json'
import { avenue, inAvenue } from './avenuePlan'
import { onBrick } from './avenueBays'
import * as T from 'three'
import register from './data/blades.json'
import type { Batch, V } from './mesh'
import type { World, Point } from './world'
import type { City } from './city'
import { inLane } from './clearance'

// Use the remaining cells for the two historic street blades and a
// pedestrian directory. Its destinations are player guidance.
const guide = register.names.length + 2
const blades = [
  ...register.names,
  'BRAZOS',
  'E. 6TH STREET',
  'CAPITOL  ' + right,
  'SIXTH ST  ' + right,
  left + '  LAKE TRAIL',
  'DOWNTOWN',
]
const columns = 8,
  rows = Math.ceil(blades.length / columns)
const W = 192,
  H = 52
const atlasWidth=W*columns+256
export function celebrate(g:Batch,faces:Batch,ground:(x:number,z:number)=>number){
 fourthMarker(g,faces,ground,atlasWidth,H*rows,W*columns)
}
const paper = '#faf9ed',
  ink = '#172224'
function paint(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, canvas.width, canvas.height)
  markerLettering(c,W*columns)
  blades.forEach((name, i) => {
    c.save()
    c.translate((i % columns) * W + W / 2, Math.floor(i / columns) * H + H / 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const rectangle = (w: number, h: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.roundRect(-w / 2, -h / 2, w, h, 4)
      c.fill()
    }
    const text = (word: string, size: number, width: number, y: number, color: string) => {
      c.font = '700 ' + size + 'px "Barlow Condensed", sans-serif'
      c.fillStyle = color
      c.fillText(word, 0, y, width)
    }
    if (i >= guide) {
      if (i < guide + 3) {
        rectangle(188, 46, '#153d43')
        c.fillStyle = '#bfad7d'
        c.fillRect(-90, 18, 180, 2)
        text(name, 27, 163, -1, paper)
      } else {
        rectangle(48, 48, '#14363b')
        c.fillStyle = '#d5c8ac'
        c.fillRect(-22, -12, 44, 34)
        c.fillStyle = '#eee9db'
        for (let d = -20; d < 23; d += 6) c.fillRect(d, -12, 1, 34)
        for (let d = -10; d < 21; d += 5) c.fillRect(-22, d, 44, 1)
        c.fillStyle = '#45929c'
        c.fillRect(-22, 14, 44, 4)
        c.fillStyle = '#b34b26'
        c.fillRect(-2, -12, 2, 34)
        c.beginPath()
        c.arc(-3, 3, 2.6, 0, 2 * Math.PI)
        c.fill()
        text(name, 8, 40, -17, paper)
      }
    } else if (i >= register.names.length) {
      c.fillStyle = '#322f2c'
      c.strokeStyle = paper
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(-93, -10)
      c.lineTo(-53, -10)
      c.bezierCurveTo(-35, -28, 35, -28, 53, -10)
      c.lineTo(93, -10)
      c.lineTo(93, 23)
      c.lineTo(-93, 23)
      c.closePath()
      c.fill()
      c.stroke()
      text('HISTORIC DISTRICT', 10, 85, -11, paper)
      const sixth = name === 'E. 6TH STREET'
      text(name, sixth ? 21 : 26, 173, sixth ? 1 : 7, paper)
      if (sixth) text('(PECAN ST.)    100', 11, 94, 16, paper)
    } else if (i >= 5) {
      rectangle(188, 48, '#125949')
      c.strokeStyle = paper
      c.lineWidth = 1.5
      c.strokeRect(-91, -21, 182, 42)
      const label = name.toLowerCase().replace(/\b[a-z]/g, (l) => l.toUpperCase())
      text(label, 34, 171, 1, paper)
    } else if (i === 0) {
      for (const [r, color] of [
        [25, '#9c2722'],
        [23, paper],
        [21, '#ad2922'],
      ] as const) {
        c.beginPath()
        for (let k = 0; k < 8; k++) {
          const angle = ((k + 0.5) * Math.PI) / 4
          c.lineTo(r * Math.cos(angle), r * Math.sin(angle))
        }
        c.fillStyle = color
        c.closePath()
        c.fill()
      }
      text('STOP', 17, 34, 1, paper)
    } else if (i === 1 || i === 2) {
      rectangle(144, 48, paper)
      rectangle(140, 44, ink)
      c.save()
      if (i === 1) c.scale(-1, 1)
      c.beginPath()
      c.moveTo(-65, -13)
      for (const [x, y] of [
        [40, -13],
        [40, -20],
        [65, 0],
        [40, 20],
        [40, 13],
        [-65, 13],
      ])
        c.lineTo(x, y)
      c.fillStyle = paper
      c.fill()
      c.restore()
      c.translate(i === 1 ? 11 : -11, 0)
      text('ONE WAY', 24, 96, 1, ink)
    } else {
      rectangle(34, 48, paper)
      if (i === 3) {
        text('P', 25, 19, -6, ink)
        c.strokeStyle = '#be352b'
        c.lineWidth = 3
        c.beginPath()
        c.arc(0, -5, 12, 0, Math.PI * 2)
        c.moveTo(-8, -14)
        c.lineTo(8, 4)
        c.stroke()
        text('NO PARKING', 8, 30, 15, '#a52620')
      } else {
        c.fillStyle = '#265796'
        c.fillRect(-15, -9, 30, 30)
        text('RESERVED', 9, 31, -15, '#18614e')
        c.strokeStyle = paper
        c.lineWidth = 2.5
        c.beginPath()
        c.arc(-3, 10, 7, -0.2, 4.45)
        c.moveTo(-5, -2)
        c.lineTo(-3, 7)
        c.lineTo(5, 7)
        c.lineTo(9, 14)
        c.lineTo(12, 13)
        c.stroke()
        c.beginPath()
        c.arc(-5, -4, 2.8, 0, Math.PI * 2)
        c.fillStyle = paper
        c.fill()
      }
    }
    c.restore()
  })
}
let material: T.MeshLambertMaterial | undefined
export function signFinish() {
  if (!material) {
    const canvas = document.createElement('canvas')
    canvas.width = atlasWidth
    canvas.height = H * rows
    paint(canvas)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    material = new T.MeshLambertMaterial({ map, alphaTest: 0.47 })
    void document.fonts.load('700 34px "Barlow Condensed"').then(() => {
      paint(canvas)
      dropAfterUpload(map).needsUpdate = true
    })
  }
  return material
}

// Keep only field observations that still clear the playable road surfaces,
// walls, entries and previously placed trunks. Do not shift rejected points
// to another corner or copy inventory metadata into the game.
// Some sign coordinates predate the curb survey. Move them onto the
// adjacent lip on the same side, keeping the recorded panels and bearings.
const postMoves=new Map(sidePosts.map(([x,z,u,v])=>[x+','+z,avenue(u,v)]))
function fittedPost(x: number, z: number) {
  // West and Seventh share a pole beside the meandering corner walk.
  if (x === -970.6 && z === 387.8) return avenue(-808.69,661.36)
  // Keep both street blades and the Eighth stop together behind the surveyed curb.
  if (x === -941.5 && z === 284.5) return avenue(-812.06,553.72)
  // Leave room for the front overhang of a bus entering from south Rio.
  // Stand the parking plate past the planted bed on San Antonio.
  if (x === -586.6 && z === 194.5) return garagePoint(37.15,-16.5)
  if (x === -782 && z === 129) return avenue(-706.21,358.58)
  // Seat the recorded stop and parking poles on the fitted W 11th curb.
  if(x===-734.3 && z===7.5)return avenue(-697.96,227.5)
  if(x===-658.1 && z===32.6)return avenue(-617.65,228.15)
  if(x>=-815&&x<=290&&z>30&&z<1410){
    const moved=postMoves.get(x+','+z)
    if(moved)return moved
  }
  if (x === -521.6 && z === 1103.1) return avenue(-163.89, 1208.99)
  if (x === -514.1 && z === 1111.3) return avenue(-155.43, 1213.84)
  if (x === -498.0 && z === 1025.9) return avenue(-163.63, 1128.03)
  if (x === -487.3 && z === 1017.6) return avenue(-158.11, 1117.13)
  if (x === -482.6 && z === 1018.2) return avenue(-153.44, 1116.94)
  if (x === -481.3 && z === 1121.9) return avenue(-122.91, 1214.15)
  if (x === -462.3 && z === 1128.3) return avenue(-100.15, 1214.4)
  if (x === -426.6 && z === 1139.9) return avenue(-63.4, 1214.33)
  if (x === -421.6 && z === 1140.2) return avenue(-58.52, 1214.3)
  if (x === -394.2 && z === 1083.2) return avenue(-49.62, 1151.61)
  if (x === -390.9 && z === 1144.5) return avenue(-27.35, 1209.67)
  if (x === -388.9 && z === 1054.1) return avenue(-53.33, 1123.25)
  if (x === -385.6 && z === 1057.2) return avenue(-49.23, 1124.57)
  if (x === -381.0 && z === 1154.6) return avenue(-15.48, 1214.94)
  if (x === -368.3 && z === 1158.4) return avenue(-2.49, 1215.03)
  if (x === -359.1 && z === 1063.1) return avenue(-21.81, 1121.92)
  if (x === -313.8 && z === 1073.6) return avenue(24.23, 1118.46)
  if (x === -297.4 && z === 1079.4) return avenue(41.59, 1118.76)
  if (x === -292.4 && z === 1183.1) return avenue(77.61, 1215.78)
  if (x === -288.0 && z === 1183.0) return avenue(81.75, 1214.8)
  if (x === -277.9 && z === 1173.3) return avenue(87.91, 1202.54)
  if (x === -273.3 && z === 1086.7) return avenue(66.81, 1118.53)
  if (x === -267.4 && z === 1138.9) return avenue(87.76, 1166.67)
  if (x === -263.1 && z === 1089.8) return avenue(77.41, 1118.4)
  if (x === -260.5 && z === 1116.8) return avenue(87.99, 1143.4)
  if (x === -255.1 && z === 1099.9) return avenue(88, 1125.67)

  if (x === -216.8 && z === 1036.2) return avenue(105.42, 1051.2)
  if (x === -404.4 && z === 932.3) return avenue(-103.1, 1010.82)
  if (x === -487.2 && z === 995.6) return avenue(-163.83, 1096.12)
  if (x === -475.6 && z === 957.7) return avenue(-164, 1056.48)
  if (x === -469.8 && z === 939.7) return avenue(-164.16, 1036.06)
  if (x === -466.4 && z === 929.2) return avenue(-164.13, 1026.54)
  if (x === -454 && z === 913.5) return avenue(-157.72, 1008.3)
  if (x === -412.2 && z === 927.5) return avenue(-113.65, 1009.82)
  if (x === -387.2 && z === 1032.9) return avenue(-58.06, 1100.82)
  if (x === -359.8 && z === 966.9) return avenue(-51.4, 1030.57)
  if (x === -331.5 && z === 972.2) return avenue(-21.94, 1026.65)
  if (x === -254.8 && z === 1076.6) return avenue(81.36, 1102.04)
  if (x === -227.4 && z === 1015.9) return avenue(88.67, 1036.81)

  if (x === -419.2 && z === 1246.2) return avenue(-22.92,1315.12)
  if (x === -536.9 && z === 1150.2) return avenue(-165.29,1256.41)
  if (x === -188.5 && z === 894.6) return avenue(89.72, 908.97)
  if (x === -239.2 && z === 875.7) return avenue(36.96, 907.08)
  if (x === -432.9 && z === 826) return avenue(-163.16, 918.04)
  if (x === -430.5 && z === 817.7) return avenue(-163.19, 909.4)
  if (x === -448.2 && z === 873.3) return avenue(-163.61, 967.75)
  if (x === -452.8 && z === 887.3) return avenue(-163.64, 981.92)
  if (x === -447.4 && z === 902.8) return avenue(-154.65, 994.51)
  if (x === -408.2 && z === 915.2) return avenue(-112.83, 994.82)
  if (x === -396.6 && z === 914.3) return avenue(-102.75, 990.71)
  if (x === -385.5 && z === 918.2) return avenue(-90.99, 990.85)
  if (x === -377.3 && z === 920.9) return avenue(-82.35, 990.96)
  if (x === -364.7 && z === 925.2) return avenue(-69.04, 991.07)
  if (x === -310.1 && z === 943) return avenue(-11.62, 991.76)
  if (x === -287.2 && z === 950.4) return avenue(12.45, 991.43)
}
export function signsFor(w: World, city: City, occupied: Point[] = []) {
  if (w.terrain.step !== 10 || !w.buildings.some((b) => b.id === '505265')) return []
  const nearby = new Map<number, Point[]>()
  const cell = (x: number, z: number) => Math.floor(x / 5) * 4096 + Math.floor(z / 5)
  const add = (point: Point) => {
    const key = cell(...point)
    if (!nearby.has(key)) nearby.set(key, [])
    nearby.get(key)!.push(point)
  }
  for (const p of w.trees ?? []) add(p)
  for (const p of occupied) add(p)
  const result: number[][] = []
  for (const site of register.points) {
    // The inventory point falls in driveway 556042. Seat the post on
    // the east return of the same curb, preserving its type and bearing.
    const moved = fittedPost(site[0], site[1])
    let row = moved
      ? [...moved, ...site.slice(2)]
      : site[0] === -226.5 && site[1] === 761.6
        ? [...avenue(16.3, 794.45), ...site.slice(2)]
        : site
    // The avenue's parking bays are newer than the list.
    const spot = inAvenue(row[0], row[1])
    if (spot[0] > -52 && spot[0] < -15 && spot[1] > 250 && spot[1] < 775) {
      const [u, v] = onBrick(...spot, w)
      if (u !== spot[0] || v !== spot[1]) row = [...avenue(u, v), ...site.slice(2)]
    }
    const [x, z] = row
    if (inLane(w, x, z) || city.blocked(x, z, 0.41) || city.wet(x, z)) continue
    let clear = true
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (
          nearby.get(cell(x, z) + 4096 * i + j)?.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.78 ** 2)
        )
          clear = false
      }
    if (!clear) continue
    add([x, z])
    result.push(row)
  }
  return result
}

export function roadside(
  row: number[],
  solid: Batch,
  signs: Batch,
  ground: (x: number, z: number) => number
) {
  const [x, z] = row
  let y = ground(x, z) + 0.12
  const reserved = x === -339.4 && z === 900.6
  const historic = x === -159.1 && z === 782.4
  const tall = row[2] >= 5
  const height = tall ? 3.72 : 2.73
  solid.cyl(
    reserved ? 0x29362f : tall ? 0x445153 : 0x999c94,
    x,
    y + height / 2 - 0.19,
    z,
    historic ? 0.102 : reserved ? 0.063 : tall ? 0.048 : 0.034,
    height + 0.45,
    0,
    0,
    6
  )
  if (tall) solid.cyl(0x535954, x, y - 0.013, z, 0.086, 0.607, 0, 0, 7)
  if (reserved) {
    for (const h of [0.16, 0.31, 1.83, 2.85])
      solid.cyl(0x303832, x, y + h, z, h < 1 ? 0.131 : 0.088, 0.068, 0, 0, 10)
    solid.cyl(0x26332f, x, y + 0.45, z, 0.102, 1.026, 0, 0, 10)
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      solid.cyl(
        0x39433e,
        x + 0.064 * Math.cos(a),
        y + 1.49,
        z + 0.064 * Math.sin(a),
        0.009,
        1.022,
        0,
        0,
        5
      )
    }
  }
  if (historic) {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      solid.cyl(
        0x39423c,
        x + 0.092 * Math.cos(a),
        y + 1.79,
        z + 0.092 * Math.sin(a),
        0.014,
        3.63,
        0,
        0,
        5
      )
    }
    for (const t of [0.18, 0.36, 3.25, 3.54, 3.72])
      solid.cyl(t > 3 ? 0xc5c3b7 : 0x40473d, x, y + t, z, 0.129, 0.052, 0, 0, 10)
    solid.cyl(0x374342, x, y + 3.79, z, 0.082, 0.146)
  }
  rioPanel(solid,x,z,y)
  y += height
  for (let k = 2; k < row.length; k += 2) {
    const i = row[k],
      angle = row[k + 1]
    const blade = i >= 5,
      arrow = i === 1 || i === 2
    const w = blade
      ? Math.min(2.22, 1.04 + 0.073 * register.names[i].length)
      : arrow
        ? 0.915
        : i === 0
          ? 0.762
          : 0.381
    const h = blade ? 0.42 : arrow ? 0.305 : i === 0 ? 0.762 : 0.534
    y -= h / 2
    const u = Math.cos(angle),
      v = Math.sin(angle)
    // Normal to the front is (sin a,0,-cos a), measured clockwise from north.
    const shift = historic ? w / 2 + 0.107 : 0
    const at = (s: number, t: number, d: number): V => [
      x - u * (s + shift) + v * d,
      y + t,
      z - v * (s + shift) - u * d,
    ]
    const face = historic ? register.names.length + (k - 2) / 2 : i
    const width = blade ? 188 : arrow ? 144 : i === 0 ? 48 : 34
    const dx = (face % columns) * W + W / 2,
      dy = Math.floor(face / columns) * H + H / 2
    const l = (dx - width / 2) / atlasWidth,
      r = (dx + width / 2) / atlasWidth
    const b = 1 - (dy + 24) / (H * rows),
      t = 1 - (dy - 24) / (H * rows)
    const a = w / 2,
      c = h / 2
    if (blade) {
      if (!historic) solid.box(0x596a60, x, y, z, w - 0.012, h - 0.012, 0.105, -angle)
    } else if (i === 0) {
      const start = solid.pos.length / 3
      for (let j = 0; j < 8; j++) {
        const rad = ((j + 0.5) * Math.PI) / 4
        solid.vertex(...at(a * Math.cos(rad), c * Math.sin(rad), 0.044), 0x969c97)
      }
      for (let j = 1; j < 7; j++) solid.idx.push(start, start + j + 1, start + j)
    } else solid.box(0x8f9796, ...at(0, 0, 0.05), w - 0.008, h - 0.008, 0.017, -angle)
    for (const side of blade ? [1, -1] : [1]) {
      const d = (historic ? 0.009 : reserved ? 0.086 : 0.064) * side
      signs.quad(
        at(-a * side, -c, d),
        at(a * side, -c, d),
        at(a * side, c, d),
        at(-a * side, c, d),
        0xffffff
      )
      signs.uv.splice(-8, 8, l, b, r, b, r, t, l, t)
    }
    y += historic ? h / 2 : -(h / 2 + 0.055)
  }
}

// South of the 400 Congress drive. Keep all lettering original, and
// distinguish this inferred wayfinding post from the City road inventory.
export const fourthGuide = avenue(-48.37, 975.61)
export function wayfinding(solid: Batch, faces: Batch, ground: (x: number, z: number) => number) {
  const [x, z] = fourthGuide
  const y = ground(x, z)
  const pole = 0x293a35
  solid.cyl(pole, x, y + 1.79, z, 0.09, 3.82, 0, 0, 12)
  solid.cyl(pole, x, y + 0.42, z, 0.156, 0.87, 0, 0, 12)
  for (const h of [0.21, 0.82, 2.22, 3.52, 3.62]) solid.cyl(0x555846, x, y + h, z, 0.132, 0.059, 0, 0, 12)
  for (const [i, height] of [3.33, 2.99, 2.65, 1.59].entries()) {
    const width = i === 3 ? 0.72 : 1.32,
      h = i === 3 ? 0.89 : 0.303
    const d = i === 3 ? 0.137 : 0.119
    const point = (u: number, v: number, t: number): V => {
      const [a, b] = avenue(-48.37 + u, 975.61 + v)
      return [a, y + height + t, b]
    }
    solid.box(pole, ...point(d, 0, 0), 0.074, h + 0.031, width + 0.024, -0.306)
    faces.quad(
      point(d + 0.04, width / 2, -h / 2),
      point(d + 0.04, -width / 2, -h / 2),
      point(d + 0.04, -width / 2, h / 2),
      point(d + 0.04, width / 2, h / 2),
      0xffffff
    )
    const face = guide + i,
      dx = ((face % columns) + 0.5) * W,
      dy = (Math.floor(face / columns) + 0.5) * H
    const half = i === 3 ? 24 : 94,
      left = (dx - half) / atlasWidth,
      right = (dx + half) / atlasWidth,
      bottom = 1 - (dy + 24) / (rows * H),
      top = 1 - (dy - 24) / (rows * H)
    faces.uv.splice(-8, 8, left, bottom, right, bottom, right, top, left, top)
  }
}
