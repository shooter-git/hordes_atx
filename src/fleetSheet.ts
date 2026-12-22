import * as T from 'three'

// Number plates, lettering, dials and screens, drawn once with the page's own
// fonts into a single sheet. pipeline/fleet/finish.py holds the same cells.
export const lettering = { value: null as T.Texture | null }
const wide = 2048
const tall = 1024
/** Where the ten digits stand, for speeds shown on a screen. */
export const digitCell = (n: number) => [(1024 + n * 48) / wide, 1 - 576 / tall, (1024 + n * 48 + 48) / wide, 1 - 512 / tall]
/** A needle's turn from the right-hand horizontal, for a reading of 0 to 1. */
export const sweep = (part: number) => -(Math.PI * 1.22) + Math.PI * 1.44 * part

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5, q = i % 2 ? r * 0.4 : r
    c.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q)
  }
  c.fill()
}

export async function drawLettering() {
  if (lettering.value) return
  await Promise.all(
    ['700 60px "Barlow Condensed"', '400 60px Anton', '500 40px "IBM Plex Mono"'].map((f) => document.fonts?.load(f).catch(() => []))
  )
  const canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = tall
  // Drawn on the processor: read once by the upload and never again.
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const plates = ['HWX 4T7', 'BRD 81K', 'KTN 209', 'LMR 6F3', 'PZW 550', 'CDN 7J2', 'GVA 318', 'RSK 94M']
  plates.forEach((text, i) => {
    const x = (i % 2) * 256, y = (i >> 1) * 116
    c.fillStyle = '#e9e8e0'
    c.fillRect(x, y, 256, 116)
    c.strokeStyle = '#26324a'
    c.lineWidth = 4
    c.strokeRect(x + 6, y + 6, 244, 104)
    c.fillStyle = '#26324a'
    c.font = '700 20px "Barlow Condensed", sans-serif'
    c.fillText('RIVER CITY', x + 128, y + 21)
    c.font = '700 74px "Barlow Condensed", sans-serif'
    c.fillText(text, x + 128, y + 66, 224)
  })
  const words = (text: string, x: number, y: number, w: number, h: number, ink: string, font: string, spread = 0.94) => {
    c.fillStyle = ink
    c.font = font
    c.fillText(text, x + w / 2, y + h * 0.54, w * spread)
  }
  // A gauge swept from lower left to lower right, as src/fleetModel.ts turns it.
  const dial = (x: number, name: string, top: number, each: number, label: (v: number) => string, danger = -1) => {
    const u = x + 128, v = 528 + 128
    c.fillStyle = '#060708'
    c.fillRect(x, 528, 256, 256)
    const n = top / each
    for (let i = 0; i <= n * 5; i++) {
      const a = sweep(i / (n * 5)) + Math.PI / 2, long = i % 5 === 0
      const low = (i / (n * 5)) * top < danger
      c.strokeStyle = low ? '#d8482c' : long ? '#f2efe6' : '#8d9292'
      c.lineWidth = long ? 5 : 2
      c.beginPath()
      c.moveTo(u + Math.sin(a) * 118, v - Math.cos(a) * 118)
      c.lineTo(u + Math.sin(a) * (long ? 98 : 108), v - Math.cos(a) * (long ? 98 : 108))
      c.stroke()
      if (long) {
        c.fillStyle = low ? '#d8482c' : '#f2efe6'
        c.font = narrow(27)
        c.fillText(i % 10 ? '' : label((i / 5) * each), u + Math.sin(a) * 78, v - Math.cos(a) * 78)
      }
    }
    c.fillStyle = '#a9b0b0'
    c.font = narrow(24)
    c.fillText(name, u, v + 62)
  }
  const narrow = (px: number) => `700 ${px}px "Barlow Condensed", sans-serif`
  const poster = (px: number) => `400 ${px}px Anton, sans-serif`
  // Austin Police: spaced capitals with the department's name beneath.
  const spaced = (text: string, x: number, y: number, w: number, h: number, ink: string, font: string) => {
    c.fillStyle = ink
    c.font = font
    const each = [...text].map((l) => c.measureText(l).width)
    const gap = (w * 0.96 - each.reduce((a, b) => a + b, 0)) / text.length
    let at = x + w * 0.02 + gap / 2
    each.forEach((l, i) => {
      c.fillText(text[i], at + l / 2, y + h * 0.54)
      at += l + gap
    })
  }
  const plain = (px: number) => `700 ${px}px "Helvetica Neue", Arial, "Liberation Sans", sans-serif`
  const serif = (px: number) => `700 ${px}px Georgia, "Times New Roman", "Liberation Serif", serif`
  c.save()
  c.translate(512, 0)
  c.scale(1.16, 1)
  spaced('POLICE', 0, 0, 441, 92, '#14171c', plain(86))
  c.restore()
  words('AUSTIN POLICE DEPARTMENT', 512, 92, 512, 32, '#14171c', narrow(31), 0.98)
  // A plain shield of our own.
  c.save()
  c.translate(1028, 4)
  c.scale(0.93, 0.95)
  c.beginPath()
  c.moveTo(64, 4)
  c.bezierCurveTo(84, 18, 104, 20, 122, 16)
  c.bezierCurveTo(128, 80, 112, 130, 64, 156)
  c.bezierCurveTo(16, 130, 0, 80, 6, 16)
  c.bezierCurveTo(24, 20, 44, 18, 64, 4)
  c.fillStyle = '#20252c'
  c.fill()
  c.lineWidth = 5
  c.strokeStyle = '#c3c8cd'
  c.stroke()
  words('APD', 0, 34, 128, 58, '#eceef0', poster(50), 0.7)
  words('AUSTIN', 0, 90, 128, 22, '#c3c8cd', narrow(22), 0.6)
  star(c, 64, 128, 12, '#c3c8cd')
  c.restore()
  // Unit numbers: the shader picks one of eight.
  const units = ['9241', '9283', '9307', '9318', '9352', '9366', '9374', '9419']
  units.forEach((n, i) => words(n, 1152 + (i % 4) * 128, (i >> 2) * 64, 128, 64, '#eceae2', plain(52)))
  words('AUSTIN POLICE', 1152, 128, 256, 64, '#eceae2', narrow(48))
  words('APD', 1408, 128, 128, 64, '#eceae2', plain(56))
  // Austin Fire: gold leaf capitals, the cross, the chevrons.
  const gold = '#e2b14a'
  words('ENGINE', 512, 256, 256, 64, gold, serif(52))
  words('1', 768, 256, 128, 128, gold, serif(132))
  spaced('AUSTIN FIRE DEPARTMENT', 1040, 192, 860, 64, gold, serif(47))
  words('1', 1940, 192, 90, 64, gold, serif(56))
  c.save()
  c.translate(1728, 64)
  c.fillStyle = '#23272c'
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    c.beginPath()
    c.moveTo(-10, -12)
    c.quadraticCurveTo(-14, -34, -34, -50)
    c.quadraticCurveTo(0, -66, 34, -50)
    c.quadraticCurveTo(14, -34, 10, -12)
    c.fill()
  }
  c.beginPath()
  c.arc(0, 0, 21, 0, 7)
  c.fill()
  c.fillStyle = '#e9e8e2'
  c.beginPath()
  c.arc(0, 0, 16, 0, 7)
  c.fill()
  c.restore()
  words('AFD', 1696, 40, 64, 48, '#23272c', narrow(20), 0.42)
  for (const [x, a, b] of [[1792, '#d8b51c', '#a01712'], [1920, '#e8e6de', '#a01712']] as const) {
    c.save()
    c.beginPath()
    c.rect(x, 0, 128, 128)
    c.clip()
    c.fillStyle = a
    c.fillRect(x, 0, 128, 128)
    c.fillStyle = b
    for (let i = -4; i < 6; i += 2) {
      c.beginPath()
      c.moveTo(x, i * 32)
      c.lineTo(x + 128, i * 32 + 128)
      c.lineTo(x + 128, i * 32 + 160)
      c.lineTo(x, i * 32 + 32)
      c.fill()
    }
    c.restore()
  }
  // Texas Highway Patrol: block capitals and the state's own outline, drawn
  // from its corners.
  c.lineJoin = 'round'
  c.strokeStyle = '#0c0d0f'
  c.lineWidth = 9
  c.font = serif(56)
  c.strokeText('STATE TROOPER', 1024 + 256, 290, 480)
  words('STATE TROOPER', 1024, 256, 512, 64, '#f1f0ea', serif(56), 0.94)
  c.beginPath()
  const texas = [
    [36, 0], [56, 0], [56, 21], [68, 26], [80, 25], [93, 30], [98, 31], [99, 45], [103, 55], [101, 64], [92, 69], [80, 79],
    [75, 88], [78, 100], [66, 95], [60, 84], [50, 69], [41, 68], [36, 76], [28, 71], [22, 60], [8, 46], [7, 43], [36, 43],
  ]
  texas.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](1024 + 28 + u * 1.92, 320 + v * 1.88))
  c.closePath()
  c.fillStyle = '#c98a3a'
  c.fill()
  c.lineWidth = 6
  c.font = narrow(40)
  ;['TEXAS', 'DEPARTMENT OF', 'PUBLIC SAFETY'].forEach((line, i) => {
    c.strokeText(line, 1152, 372 + i * 34, 236)
    words(line, 1024, 353 + i * 34, 256, 34, '#f1f0ea', narrow(40), 0.92)
  })
  words('TEXAS HIGHWAY PATROL', 1280, 320, 384, 64, '#f1f0ea', narrow(48))
  // The electric cars' own names, set plainly.
  spaced('TESLA', 1536, 256, 256, 64, '#c9ced2', `700 44px "Barlow Condensed", sans-serif`)
  c.strokeStyle = '#c9ced2'
  c.lineWidth = 9
  c.beginPath()
  c.moveTo(1802, 274)
  c.quadraticCurveTo(1824, 264, 1846, 274)
  c.moveTo(1824, 274)
  c.lineTo(1824, 312)
  c.stroke()
  c.strokeStyle = '#4d7fd0'
  c.lineWidth = 7
  c.beginPath()
  c.moveTo(1868, 274)
  c.lineTo(1879, 302)
  c.lineTo(1888, 280)
  c.lineTo(1897, 302)
  c.lineTo(1908, 274)
  c.stroke()
  spaced('WAYMO', 1664, 328, 256, 48, '#6c7175', plain(40))
  spaced('ZO', 1926, 258, 52, 30, '#e4e8e8', plain(30))
  spaced('OX', 1926, 288, 52, 30, '#e4e8e8', plain(30))
  // Cybercab, as if cut from tape: a few hard strokes a letter.
  const strokes: Record<string, number[][]> = {
    C: [[8, 0, 2, 0, 0, 3, 0, 9, 2, 12, 8, 12]], Y: [[0, 0, 4, 6, 8, 0], [4, 6, 4, 12]], B: [[0, 6, 6, 6, 8, 8, 8, 10, 6, 12, 0, 12, 0, 0, 6, 0, 7, 2, 7, 4, 5, 6]],
    E: [[8, 0, 0, 0, 0, 12, 8, 12], [0, 6, 6, 6]], R: [[0, 12, 0, 0, 6, 0, 8, 2, 8, 4, 6, 6, 0, 6], [4, 6, 8, 12]], A: [[0, 12, 4, 0, 8, 12], [1.5, 8, 6.5, 8]],
  }
  c.strokeStyle = '#1b1a18'
  c.lineWidth = 11
  c.lineCap = 'square'
  ;[...'CYBERCAB'].forEach((ch, i) => {
    for (const run of strokes[ch]) {
      c.beginPath()
      for (let k = 0; k < run.length; k += 2) c[k ? 'lineTo' : 'moveTo'](1296 + i * 46 + run[k] * 3.9, 408 + run[k + 1] * 6.8 - run[k] * 0.7)
      c.stroke()
    }
  })
  c.lineCap = 'butt'
  words('RIVERLINE', 512, 448, 384, 64, '#17525f', narrow(66))
  words('1204', 896, 448, 128, 64, '#20262c', narrow(60))
  // The bus's last destination, in amber dots.
  c.fillStyle = '#050403'
  c.fillRect(0, 464, 512, 64)
  words('NO SERVICE', 0, 464, 512, 64, '#ffa21f', narrow(58), 0.8)
  c.fillStyle = 'rgba(5,4,3,.55)'
  for (let i = 0; i < 512; i += 4) c.fillRect(i, 464, 1, 64)
  for (let i = 0; i < 64; i += 4) c.fillRect(0, 464 + i, 512, 1)
  dial(0, 'mph', 100, 10, (v) => String(v))
  dial(256, 'HULL %', 100, 10, (v) => (v % 50 ? '' : String(v)), 25)
  // The dash screen: a street map with the route home still on it.
  c.save()
  c.beginPath()
  c.rect(512, 528, 256, 144)
  c.clip()
  c.fillStyle = '#0b1418'
  c.fillRect(512, 528, 256, 144)
  c.translate(512 + 128, 528 + 72)
  c.rotate(-0.28)
  c.strokeStyle = '#2b4149'
  for (let i = -6; i <= 6; i++) {
    c.lineWidth = i % 3 ? 3 : 6
    c.beginPath()
    c.moveTo(i * 26, -150)
    c.lineTo(i * 26, 150)
    c.moveTo(-190, i * 22)
    c.lineTo(190, i * 22)
    c.stroke()
  }
  c.strokeStyle = '#3f9fc4'
  c.lineWidth = 7
  c.beginPath()
  c.moveTo(-26, 110)
  c.lineTo(-26, 22)
  c.lineTo(52, 22)
  c.lineTo(52, -120)
  c.stroke()
  c.restore()
  c.fillStyle = '#e9f3f5'
  c.beginPath()
  c.moveTo(634, 612)
  c.lineTo(648, 640)
  c.lineTo(634, 633)
  c.lineTo(620, 640)
  c.fill()
  c.fillStyle = 'rgba(8,14,17,.85)'
  c.fillRect(512, 528, 256, 26)
  words('NO SIGNAL', 512, 528, 256, 26, '#d6955a', narrow(20))
  // The radio and terminal.
  c.fillStyle = '#07120f'
  c.fillRect(512, 672, 256, 112)
  words('APD DISPATCH', 512, 676, 256, 34, '#7fd0a4', narrow(28))
  words('RETURN TO STATION', 512, 710, 256, 30, '#7fd0a4', narrow(24))
  words('NO REPLY  02:14', 512, 746, 256, 26, '#c9694a', narrow(22))
  c.fillStyle = '#081013'
  c.fillRect(768, 528, 128, 64)
  words('D', 768, 528, 50, 64, '#dfe9ea', narrow(52))
  words('RANGE', 816, 530, 78, 28, '#7d9094', narrow(20))
  words('LOW', 816, 556, 78, 32, '#e29a4c', narrow(30))
  const terminal = (x: number, y: number, lines: [string, string][], ground = '#07120f') => {
    c.fillStyle = ground
    c.fillRect(x, y, 256, 112)
    lines.forEach(([line, ink], i) => words(line, x, y + 4 + i * 35, 256, 34, ink, narrow(i ? 25 : 29)))
  }
  terminal(1024, 896, [['DPS AUSTIN', '#e2c07a'], ['HOLD THE CAPITOL', '#e2c07a'], ['NO REPLY  03:40', '#c9694a']])
  terminal(1664, 384, [['AFD ENGINE 1', '#e6a25a'], ['ALL COMPANIES RECALL', '#e6a25a'], ['NO REPLY  02:51', '#c9694a']])
  terminal(1280, 896, [['ROUTE 1  LINE ENDS', '#9fc7e0'], ['RETURN TO GARAGE', '#9fc7e0'], ['NOT DELIVERED', '#c9694a']])
  // An air-pressure gauge for the heavy vehicles.
  c.save()
  c.translate(768 + 56, 672 + 56)
  c.fillStyle = '#060708'
  c.fillRect(-56, -56, 112, 112)
  for (let i = 0; i <= 12; i++) {
    const a = sweep(i / 12) + Math.PI / 2
    c.strokeStyle = i < 5 ? '#d8482c' : '#e8e4da'
    c.lineWidth = i % 3 ? 2 : 5
    c.beginPath()
    c.moveTo(Math.sin(a) * 50, -Math.cos(a) * 50)
    c.lineTo(Math.sin(a) * 38, -Math.cos(a) * 38)
    c.stroke()
  }
  c.strokeStyle = '#e8672c'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(28, -20)
  c.stroke()
  c.restore()
  words('AIR', 768, 752, 112, 24, '#a9b0b0', narrow(20))
  // Digits for speeds read off a screen.
  for (let i = 0; i < 10; i++) words(String(i), 1024 + i * 48, 512, 48, 64, '#eef3f5', `500 60px "IBM Plex Mono", monospace`)
  // The wide centre screen: speed on the left (the game fills it in), a map
  // with nowhere to go on the right.
  c.fillStyle = '#e6e8e9'
  c.fillRect(1024, 576, 512, 320)
  c.fillStyle = '#10151a'
  c.fillRect(1024, 576, 184, 320)
  c.save()
  c.beginPath()
  c.rect(1208, 576, 328, 284)
  c.clip()
  c.translate(1372, 718)
  c.rotate(-0.28)
  c.fillStyle = '#c9dfc6'
  c.fillRect(40, -90, 90, 60)
  c.fillStyle = '#a9cfe6'
  c.fillRect(-260, 96, 520, 46)
  c.strokeStyle = '#ffffff'
  for (let i = -8; i <= 8; i++) {
    c.lineWidth = i % 3 ? 5 : 10
    c.beginPath()
    c.moveTo(i * 34, -240)
    c.lineTo(i * 34, 240)
    c.moveTo(-260, i * 30)
    c.lineTo(260, i * 30)
    c.stroke()
  }
  c.strokeStyle = '#3d6fe0'
  c.lineWidth = 8
  c.beginPath()
  c.moveTo(0, 60)
  c.lineTo(0, -30)
  c.lineTo(102, -30)
  c.lineTo(102, -200)
  c.stroke()
  c.restore()
  c.fillStyle = '#d23b2e'
  c.beginPath()
  c.moveTo(1376, 742)
  c.lineTo(1392, 780)
  c.lineTo(1376, 770)
  c.lineTo(1360, 780)
  c.fill()
  c.fillStyle = '#20262b'
  c.fillRect(1024, 860, 512, 36)
  words('NO CONNECTION', 1208, 580, 328, 30, '#3a4147', narrow(24), 0.5)
  words('mph', 1024, 700, 184, 30, '#8f9aa1', narrow(26), 0.4)
  words('P   R   N   D', 1024, 588, 184, 30, '#8f9aa1', narrow(26), 0.7)
  words('HANDS ON', 1024, 760, 184, 36, '#7fb8f0', narrow(30), 0.7)
  // The tablet clamped in a cab that was never meant to be driven.
  c.fillStyle = '#0d1216'
  c.fillRect(1536, 576, 256, 192)
  c.fillStyle = '#e2a21f'
  c.fillRect(1536, 576, 256, 34)
  words('MANUAL OVERRIDE', 1536, 576, 256, 34, '#14100a', narrow(29))
  words('mph', 1536, 680, 256, 26, '#8f9aa1', narrow(24), 0.3)
  words('NO REMOTE OPERATOR', 1536, 712, 256, 26, '#b9c3c8', narrow(24), 0.8)
  words('CARRY ON', 1536, 738, 256, 26, '#b9c3c8', narrow(24), 0.8)
  c.fillStyle = '#0d1a2c'
  c.fillRect(1792, 576, 256, 192)
  words('Service is paused', 1792, 600, 256, 44, '#e8eef4', narrow(36), 0.86)
  words('in your area', 1792, 640, 256, 40, '#e8eef4', narrow(36), 0.7)
  words('We will let you know', 1792, 706, 256, 30, '#8fb0d8', narrow(25), 0.7)
  c.fillStyle = '#080c10'
  c.fillRect(1536, 768, 256, 80)
  words('mph', 1548, 822, 90, 22, '#8f9aa1', narrow(20))
  words('NOT IN SERVICE', 1664, 776, 124, 28, '#7fb8f0', narrow(23))
  words('DRIVER REQUIRED', 1664, 806, 124, 28, '#e2a24a', narrow(23))
  c.fillStyle = '#0b0e11'
  c.fillRect(1536, 864, 184, 36)
  words('NO DRIVER', 1536, 864, 184, 36, '#e2a24a', narrow(30), 0.8)
  c.fillStyle = '#04070a'
  c.fillRect(1536, 512, 512, 64)
  words('SERVICE PAUSED', 1536, 512, 512, 64, '#bfe3ef', narrow(56), 0.8)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  lettering.value = map
}
