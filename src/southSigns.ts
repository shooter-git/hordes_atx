import { dropAfterUpload } from './device'
import { bullet } from './glyphs'
import * as T from 'three'
import { gridPower } from './gridPower'
import { random, type Batch } from './mesh'

// Painted signs, murals and letters for the blocks south of the lake, drawn at
// run time. Every design, word and letterform here is ours: no trading names,
// logos or copies of the murals that stand on these walls.
// [x, y, w, h] in a 2048 x 1024 sheet.
const sheet = {
  motel: [8, 8, 210, 540],
  board: [8, 556, 300, 200],
  script: [8, 764, 420, 180],
  guitar: [440, 760, 1200, 250],
  masks: [226, 8, 760, 220],
  taco: [226, 236, 330, 210],
  boots: [564, 236, 260, 180],
  club: [832, 236, 330, 160],
  hotel: [226, 447, 220, 108],
  billboard: [454, 454, 480, 190],
  feed: [454, 652, 620, 96],
  church: [942, 404, 250, 160],
  moons: [1650, 760, 390, 250],
  menu: [1200, 236, 170, 240],
  bus: [1378, 236, 90, 240],
} as const
const words = {
  burgers: ['BURGERS & SHAKES', '#e9c04a', ''],
  folkart: ['FOLK ART', '#f4efe0', '#1d1c1f'],
  tacos: ['TACO BAR', '#f0e7d2', ''],
  icecream: ['ICE CREAM', '#fff7ee', '#d23a78'],
  noodles: ['NOODLES', '#ffffff', ''],
  tattoo: ['TATTOO', '#ffe9b0', '#a8261d'],
  denim: ['DENIM', '#f6f1e4', ''],
  hats: ['HATS', '#f6f1e4', ''],
  vintage: ['VINTAGE', '#2a2522', ''],
  books: ['BOOKS', '#2a2522', ''],
  records: ['RECORDS', '#f6f1e4', ''],
  coffee: ['COFFEE', '#dfe3e2', ''],
  juice: ['JUICE', '#2a2522', ''],
  gym: ['GYM', '#f6f1e4', '#17191b'],
  shoes: ['SHOES', '#f6f1e4', ''],
  linen: ['LINEN & LEATHER', '#2a2522', ''],
  kitchen: ['KITCHEN', '#e6b980', ''],
  gallery: ['GALLERY', '#2a2522', ''],
  coolers: ['COOLERS', '#ffffff', ''],
  suites: ['SUITES HOTEL', '#f4f4ee', ''],
  news: ['DAILY NEWS', '#f2f0e6', ''],
  tires: ['TIRES', '#f7f7f0', '#b3231c'],
  liquor: ['LIQUOR', '#c4231d', '#f4f1e8'],
  gas: ['GAS', '#ffffff', '#2c5fa3'],
  bank: ['BANK', '#f0d25a', '#a02622'],
  donuts: ['DONUTS', '#ffffff', '#8a3b6d'],
  subs: ['SUBS', '#ffffff', '#2a5f97'],
  burger: ['HAMBURGERS', '#c22a1f', '#f5efe0'],
  custard: ['FROZEN CUSTARD', '#1d4d8c', '#f5efe0'],
  arcade: ['ARCADE', '#ffd24a', '#5a2a86'],
  school: ['SCHOOL', '#e9e4d4', ''],
  lease: ['FOR LEASE', '#c4231d', '#f4f1e8'],
  market: ['MARKET', '#f4efe0', '#2f5d3f'],
  bikes: ['BIKES', '#f6f1e4', '#2f6b63'],
  grocery: ['CORNER STORE', '#f6f1e4', '#8c2f24'],
  barbecue: ['BARBECUE', '#f4e6c4', '#3a1f17'],
  cafe: ['CAFE', '#f6f1e4', ''],
} as const
export type Sign = keyof typeof sheet | keyof typeof words
const width = 2048,
  height = 1024,
  cell = [216, 46],
  origin = [1476, 8]
const rects = { ...sheet } as unknown as Record<Sign, number[]>
Object.keys(words).forEach((id, i) => {
  // Words fill two and a half columns at the right and wrap under the masks.
  const col = i % 2,
    row = Math.floor(i / 2)
  rects[id as Sign] =
    row < 15
      ? [origin[0] + col * 226, origin[1] + row * 49, ...cell]
      : [996 + ((i - 30) % 2) * 226, 8 + Math.floor((i - 30) / 2) * 49, ...cell]
})
export const signs = Object.keys(rects) as Sign[]
export const signRect = (s: Sign) => rects[s]

export function signUV(g: Batch, s: Sign, glow: boolean) {
  const [x, y, w, h] = rects[s],
    shift = glow ? 2 : 0
  const l = (x + 1) / width + shift,
    r = (x + w - 1) / width + shift,
    t = 1 - (y + 1) / height,
    b = 1 - (y + h - 1) / height
  g.uv.splice(-8, 8, l, b, r, b, r, t, l, t)
}

// Handwriting as pen strokes in a unit em: x advances, y rises.
type Stroke = number[]
const hand: Record<string, [number, Stroke[]]> = {
  i: [0.34, [[0.02, 0.1, 0.14, 0.46, 0.1, 0.08, 0.34, 0.12], [0.16, 0.62, 0.17, 0.66, 0.18, 0.62, 0.16, 0.61]]],
  m: [
    0.86,
    [
      [0, 0.12, 0.14, 0.5, 0.12, 0.3, 0.1, 0.02],
      [0.1, 0.2, 0.26, 0.6, 0.38, 0.5, 0.36, 0.02],
      [0.36, 0.2, 0.52, 0.6, 0.66, 0.5, 0.62, 0.1],
      [0.62, 0.1, 0.64, 0, 0.76, 0.02, 0.86, 0.14],
    ],
  ],
  s: [0.44, [[0.02, 0.1, 0.2, 0.3, 0.28, 0.6, 0.3, 0.44], [0.3, 0.44, 0.46, 0.1, 0.3, -0.06, 0.08, 0.06], [0.24, 0, 0.3, -0.02, 0.38, 0.04, 0.44, 0.12]]],
  y: [
    0.62,
    [
      [0.02, 0.44, 0.08, 0.02, 0.32, -0.02, 0.42, 0.44],
      [0.42, 0.44, 0.44, -0.2, 0.26, -0.6, 0.12, -0.34],
      [0.12, -0.34, 0.16, -0.16, 0.44, -0.06, 0.62, 0.14],
    ],
  ],
  o: [0.58, [[0.3, 0.46, 0.02, 0.5, 0, 0, 0.26, 0], [0.26, 0, 0.52, 0.02, 0.5, 0.5, 0.26, 0.44], [0.4, 0.38, 0.44, 0.3, 0.52, 0.34, 0.58, 0.4]]],
  u: [0.62, [[0.02, 0.44, 0, 0, 0.26, -0.08, 0.42, 0.4], [0.42, 0.44, 0.38, 0, 0.5, -0.04, 0.62, 0.14]]],
  c: [0.46, [[0.36, 0.4, 0.16, 0.6, -0.04, 0.02, 0.2, 0], [0.2, 0, 0.32, 0, 0.4, 0.06, 0.46, 0.16]]],
  h: [
    0.62,
    [
      [0.02, 0.14, 0.32, 0.8, 0.22, 1.1, 0.12, 0.7],
      [0.12, 0.7, 0.1, 0.4, 0.1, 0.2, 0.09, 0],
      [0.09, 0.14, 0.24, 0.56, 0.42, 0.46, 0.4, 0.1],
      [0.4, 0.1, 0.42, -0.02, 0.52, 0, 0.62, 0.14],
    ],
  ],
}
function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, em: number, color: string, w: number) {
  c.strokeStyle = color
  c.lineCap = c.lineJoin = 'round'
  c.lineWidth = w
  for (const letter of text) {
    if (letter === ' ') {
      x += em * 0.4
      continue
    }
    const [advance, strokes] = hand[letter]
    for (const [a, b, p, q, r, s, t, u] of strokes) {
      c.beginPath()
      c.moveTo(x + a * em, y - b * em)
      c.bezierCurveTo(x + p * em, y - q * em, x + r * em, y - s * em, x + t * em, y - u * em)
      c.stroke()
    }
    x += advance * em
  }
}

function draw(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  c.clearRect(0, 0, width, height)
  let w = 0,
    h = 0
  const bar = (color: string, a: number, b: number, dx: number, dy: number) => {
    c.fillStyle = color
    c.fillRect(a, b, dx, dy)
  }
  const dot = (color: string, a: number, b: number, r: number, R = r) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(a, b, r, R, 0, 0, Math.PI * 2)
    c.fill()
  }
  const shape = (color: string, p: number[]) => {
    c.fillStyle = color
    c.beginPath()
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
    c.fill()
  }
  const type = (s: string, color: string, x: number, y: number, W: number, H: number, face = 'Anton', stroke = 0) => {
    c.save()
    c.font = face === 'Anton' ? '96px Anton, sans-serif' : '700 96px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    const m = c.measureText(s),
      k = H / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 80)
    c.translate(x, y + m.actualBoundingBoxAscent * k)
    c.scale(W / (m.width || 1), k)
    c.fillStyle = c.strokeStyle = color
    c.lineJoin = 'round'
    c.lineWidth = stroke
    if (stroke) c.strokeText(s, 0, 0)
    else c.fillText(s, 0, 0)
    c.restore()
  }
  const tube = (s: string, color: string, core: string, x: number, y: number, W: number, H: number) => {
    c.save()
    c.shadowColor = color
    c.shadowBlur = 14
    type(s, color, x, y, W, H, 'Anton', 7)
    c.restore()
    type(s, core, x, y, W, H, 'Anton', 2.4)
  }
  const place = (id: Sign, paint: () => void) => {
    const r = rects[id]
    ;[w, h] = [r[2], r[3]]
    c.save()
    c.beginPath()
    c.rect(...(r as [number, number, number, number]))
    c.clip()
    c.translate(r[0], r[1])
    paint()
    c.restore()
  }
  // Weather: fine rain streaks and lifted flakes over a painted wall.
  const wear = (n: number, seed: number, tone = 'rgba(232,224,205,') => {
    const r = random(seed)
    for (let i = 0; i < n; i++) {
      const s = r()
      bar(tone + (0.05 + 0.22 * r()).toFixed(2) + ')', r() * w, r() * h, s < 0.6 ? 1 + r() * 2 : 2 + r() * 7, s < 0.6 ? 6 + r() * 34 : 1 + r() * 4)
    }
  }

  place('motel', () => {
    // A tall round-headed blade rising out of a cloud.
    const outline = (d: number) => {
      c.beginPath()
      c.moveTo(68 - d, 440)
      c.lineTo(68 - d, 40)
      c.arc(105, 40 + 2, 37 + d, Math.PI, 0)
      c.lineTo(142 + d, 440)
      c.closePath()
      c.fill()
      for (const [a, b, r] of [
        [46, 476, 40],
        [105, 452, 46],
        [164, 476, 40],
        [80, 494, 38],
        [130, 494, 38],
      ])
        dot(c.fillStyle as string, a, b, r + d)
    }
    c.fillStyle = '#f2d9b0'
    outline(4)
    c.fillStyle = '#b81f2c'
    outline(-1)
    for (const [i, s] of [...'SOUTH'].entries()) type(s, '#fff4dd', 105, 26 + i * 82, 40, 58)
    tube('MOTEL', '#ff6a4a', '#fff2dc', 105, 456, 158, 46)
  })
  place('board', () => {
    bar('#8f1c22', 0, 0, w, h)
    for (let i = 0; i < 26; i++) for (const y of [6, h - 6]) dot('#ffd98a', 6 + i * 11.5, y, 3)
    bar('#f3f1e6', 14, 14, w - 28, h - 28)
    for (const y of [70, 128]) bar('#c9c7bc', 14, y, w - 28, 2)
    for (const [i, s] of ['NO VACANCY', 'POOL IS CLOSED', 'STAY WITH US Y ALL'].entries())
      type(s, '#1b1b1e', w / 2 + (i - 1) * 4, 24 + i * 57, s.length * 13.4, 34, 'Barlow')
  })
  place('script', () => {
    write(c, 'i miss you', 14, 74, 74, '#a3231c', 8)
    write(c, 'so much', 78, 156, 74, '#a3231c', 8)
  })
  place('guitar', () => {
    // A dusk sky, a lone star, a sunburst guitar and bluebonnets.
    const sky = c.createLinearGradient(0, 0, w, 0)
    sky.addColorStop(0, '#17245c')
    sky.addColorStop(0.42, '#3f3b82')
    sky.addColorStop(0.72, '#c9543c')
    sky.addColorStop(1, '#f0a044')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    const r = random(4471)
    for (let i = 0; i < 90; i++) dot('#fff3cf', r() * w * 0.55, r() * h * 0.7, 0.7 + r() * 1.6)
    const star: number[] = []
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        q = i % 2 ? 26 : 64
      star.push(150 + q * Math.cos(a), 104 + q * Math.sin(a))
    }
    shape('#f6f0e0', star)
    for (const [tone, y, a] of [
      ['#5b3a6e', 186, 26],
      ['#3b2a52', 208, 18],
    ] as [string, number, number][]) {
      const p = [0, h]
      for (let x = 0; x <= w; x += 20) p.push(x, y - a * Math.sin(x * 0.006 + y) - a * 0.4 * Math.sin(x * 0.017))
      shape(tone, [...p, w, h])
    }
    c.save()
    c.translate(470, 128)
    c.rotate(0.05)
    for (const [t, k] of [
      ['#2b120c', 1],
      ['#7b2c14', 0.93],
      ['#c1682a', 0.8],
      ['#e2a24b', 0.58],
    ] as [string, number][]) {
      dot(t, -70, 0, 104 * k, 98 * k)
      dot(t, 64, 0, 82 * k, 76 * k)
      dot(t, 0, 0, 80 * k, 62 * k)
    }
    dot('#1d0d0a', 34, 0, 34)
    for (let i = 0; i < 24; i++) dot('#f1dfb4', 34 + 38 * Math.cos(i * 0.262), 38 * Math.sin(i * 0.262), 2)
    bar('#1d0d0a', -112, -26, 22, 52)
    bar('#3a1d12', 70, -15, 520, 30)
    for (let i = 0; i < 15; i++) bar('#d9d2bd', 120 + i * (36 - i * 0.7), -15, 3, 30)
    shape('#3a1d12', [588, -17, 690, -30, 706, 0, 690, 30, 588, 17])
    for (let i = 0; i < 6; i++) {
      bar('#e9e4d2', -100, -11 + i * 4.4, 690, 1.3)
      dot('#d9d2bd', 610 + (i % 3) * 30, i < 3 ? -30 : 30, 6)
    }
    c.restore()
    for (let i = 0; i < 150; i++) {
      const x = r() * w,
        y = 206 + r() * 40
      bar('#33502b', x, y, 2, 40)
      for (let j = 0; j < 5; j++) dot(j ? '#4d62c4' : '#f3efe2', x + 1 + (r() - 0.5) * 7, y + j * 5, 3.4)
    }
    wear(260, 90)
  })
  place('masks', () => {
    // Harlequin panel for the costume shop: diamonds and invented faces.
    const tones = ['#d8353a', '#f0b32e', '#2b7f8a', '#f2eadb', '#6b3f8f', '#e8722c']
    bar('#241a24', 0, 0, w, h)
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 7; j++) {
        const x = i * 40,
          y = j * 37 - 4
        shape(tones[(i * 5 + j * 3) % 6], [x + 20, y, x + 40, y + 18, x + 20, y + 36, x, y + 18])
      }
    const r = random(733)
    for (let i = 0; i < 9; i++) {
      const x = 50 + i * 82,
        y = 128 + 18 * Math.sin(i * 2.1)
      dot('#1b141c', x, y + 3, 39, 49)
      dot(['#f4e3c5', '#c98f63', '#8f5a3c', '#a9c7a0', '#e7b9a2'][i % 5], x, y, 35, 45)
      const hair = tones[(i * 2 + 1) % 6]
      for (let j = 0; j < 13; j++) dot(hair, x + 38 * Math.cos(Math.PI + (j * Math.PI) / 12), y - 12 + 42 * Math.sin(Math.PI + (j * Math.PI) / 12), 9 + 5 * r())
      if (i % 3 === 0) shape('#1b141c', [x - 32, y - 12, x + 32, y - 12, x + 22, y + 8, x, y - 1, x - 22, y + 8])
      for (const s of [-1, 1]) {
        dot('#fffbe9', x + s * 13, y - 4, 8, 6)
        dot('#17131a', x + s * 13, y - 4, 3.4)
      }
      dot('#b3262c', x, y + 24, 12, i % 2 ? 4 : 7)
    }
    bar('#241a24', 0, 0, w, 44)
    type('C O S T U M E S', '#ffd34f', w / 2, 8, 470, 28)
    wear(120, 12)
  })
  place('taco', () => {
    // A two-tier drive-in sign, chalky pink with green letters.
    shape('#cfd6cf', [60, 6, 270, 0, 286, 96, 326, 100, 322, 160, 250, 164, 232, 206, 96, 208, 84, 168, 4, 172, 8, 112, 64, 106])
    shape('#e7c9bd', [68, 14, 263, 8, 278, 103, 319, 107, 316, 153, 245, 157, 227, 199, 101, 201, 90, 161, 12, 164, 15, 119, 72, 113])
    type('TACO', '#27604c', 170, 26, 150, 66)
    type('BAR', '#27604c', 166, 112, 120, 40)
    type('SINCE  FOREVER', '#a5483a', 166, 170, 92, 13, 'Barlow')
    wear(70, 5, 'rgba(120,96,80,')
  })
  place('boots', () => {
    bar('#1d1410', 0, 0, w, h)
    bar('#4a2516', 5, 5, w - 10, h - 10)
    c.strokeStyle = '#eda33a'
    c.lineWidth = 3
    c.strokeRect(12, 12, w - 24, h - 24)
    tube('BOOTS', '#f0941f', '#ffe7ad', w / 2, 26, 196, 78)
    type(`HATS  ${bullet}  BELTS  ${bullet}  SHIRTS`, '#f6dba2', w / 2, 126, 200, 26, 'Barlow')
  })
  place('club', () => {
    bar('#e6e8e4', 0, 34, w, 78)
    shape('#6fc4c1', [104, 0, 226, 0, 246, 150, 84, 158])
    shape('#20232a', [112, 6, 220, 6, 238, 143, 93, 150])
    shape('#6fc4c1', [118, 12, 214, 12, 230, 137, 101, 143])
    type('THE', '#20232a', 166, 18, 44, 20)
    type('CLUB', '#20232a', 166, 92, 104, 36)
    tube('STARLIGHT', '#2aa7a2', '#f5fffd', w / 2, 48, 300, 38)
  })
  place('hotel', () => {
    dot('#2c5b58', w / 2, h / 2, w / 2 - 1, h / 2 - 1)
    dot('#eef0e4', w / 2, h / 2, w / 2 - 6, h / 2 - 6)
    type('HOTEL', '#2c5b58', w / 2, 32, 134, 46)
  })
  place('billboard', () => {
    bar('#e6b03c', 0, 0, w, h)
    bar('#5b2a1c', 0, h - 46, w, 46)
    type('CHECK ON YOUR', '#3a1c14', w / 2, 20, 400, 44)
    type('NEIGHBORS', '#3a1c14', w / 2, 76, 400, 56)
    type('SOUTH AUSTIN MUTUAL AID', '#f6e3b4', w / 2, h - 34, 330, 22, 'Barlow')
    const r = random(18)
    // A corner has peeled back to the last poster.
    shape('#d9d5c8', [w, 0, w, 70, w - 40, 52, w - 74, 18, w - 92, 0])
    shape('#8fa3a8', [w, 0, w, 48, w - 32, 34, w - 60, 0])
    for (let i = 0; i < 40; i++) bar('rgba(60,40,20,.18)', r() * w, r() * h, 1, 20 + r() * 40)
  })
  place('feed', () => {
    type('FEED · SEED · HAY', 'rgba(94,72,52,.92)', w / 2, 8, 560, 56)
    type('S O U T H   A U S T I N', 'rgba(94,72,52,.92)', w / 2, 72, 300, 18, 'Barlow')
    wear(300, 3, 'rgba(222,208,180,')
  })
  place('church', () => {
    bar('#f3f1ea', 0, 0, w, h)
    c.strokeStyle = '#6b5a48'
    c.lineWidth = 6
    c.strokeRect(3, 3, w - 6, h - 6)
    type('DOORS OPEN', '#22201f', w / 2, 24, 190, 44, 'Barlow')
    type('BRING WATER', '#22201f', w / 2, 88, 190, 44, 'Barlow')
  })
  place('moons', () => {
    bar('#e8c53e', 0, 0, w, h)
    const r = random(551)
    for (let i = 0; i < 6; i++) {
      const x = 40 + (i % 3) * 130 + r() * 20,
        y = 60 + Math.floor(i / 2) * 60,
        q = 44 + r() * 26
      dot('#2f6f9f', x, y, q)
      dot('#e8c53e', x + q * 0.42, y - q * 0.2, q * 0.86)
    }
    for (let i = 0; i < 60; i++) dot(i % 2 ? '#2f6f9f' : '#f4ead0', r() * w, r() * h, 1.5 + r() * 3)
  })
  place('menu', () => {
    for (const [i, s] of ['brewed coffee', 'espresso', 'cold brew', 'iced tea', 'hot chocolate', 'tacos', 'kolaches', 'water: free'].entries())
      type(s, '#2f6b52', w / 2, 8 + i * 29, s.length * 9.2, 18, 'Barlow')
  })
  place('bus', () => {
    bar('#2b57a5', 0, 0, w, h)
    type('BUS', '#ffffff', w / 2, 20, 60, 44)
    bar('#ffffff', 14, 84, w - 28, 3)
    for (let i = 0; i < 3; i++) type(['1', '801', '30'][i], '#ffd24a', w / 2, 100 + i * 42, [14, 44, 32][i], 30)
  })
  for (const [id, [text, ink, ground]] of Object.entries(words))
    place(id as Sign, () => {
      if (ground) bar(ground, 0, 0, w, h)
      const W = Math.min(w - (ground ? 24 : 4), text.length * 23)
      type(text, ink, w / 2, ground ? 9 : 3, W, h - (ground ? 18 : 6))
    })
}

let material: T.MeshStandardMaterial | undefined
export function signMaterial(night: { value: number }) {
  if (material) return material
  const canvas = document.createElement('canvas')
  const small = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  canvas.width = small ? width / 2 : width
  canvas.height = small ? height / 2 : height
  draw(canvas)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = small ? 1 : 4
  void Promise.all([document.fonts.load('96px Anton'), document.fonts.load('700 96px "Barlow Condensed"')]).then(() => {
    draw(canvas)
    dropAfterUpload(map).needsUpdate = true
  })
  const m = (material = new T.MeshStandardMaterial({ map, alphaTest: 0.42, roughness: 0.7, metalness: 0.02 }))
  m.customProgramCacheKey = () => 'south-signs-1'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { signNight: night, gridPower })
    s.vertexShader =
      'varying float vGlow;\n' +
      s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvGlow=step(1.5,uv.x);vMapUv.x-=2.*vGlow;')
    s.fragmentShader =
      'varying float vGlow;uniform float signNight,gridPower;\n' +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGlow*gridPower*(.12+.95*signNight);'
      )
  }
  return m
}
