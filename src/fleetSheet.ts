import * as T from 'three'

// Number plates, lettering, dials and screens, drawn once with the page's own
// fonts into a single sheet. pipeline/fleet/finish.py holds the same cells.
export const lettering = { value: null as T.Texture | null }
const side = 1024
/** A needle's turn from the right-hand horizontal, for a reading of 0 to 1. */
export const sweep = (part: number) => -(Math.PI * 1.22) + Math.PI * 1.44 * part

export async function drawLettering() {
  if (lettering.value) return
  await Promise.all(
    ['700 60px "Barlow Condensed"', '400 60px Anton', '500 40px "IBM Plex Mono"'].map((f) => document.fonts?.load(f).catch(() => []))
  )
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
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
  words('POLICE', 512, 0, 512, 128, '#18202b', poster(112))
  words('UNIT 27', 512, 128, 256, 128, '#e9e8e0', narrow(92))
  words('ENGINE 7', 512, 256, 512, 128, '#f0ead2', poster(104))
  words('FIRE RESCUE', 512, 384, 512, 64, '#f0ead2', narrow(66))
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
  words('ALL UNITS', 512, 676, 256, 34, '#7fd0a4', narrow(28))
  words('RETURN TO STATION', 512, 710, 256, 30, '#7fd0a4', narrow(24))
  words('NO REPLY  02:14', 512, 746, 256, 26, '#c9694a', narrow(22))
  c.fillStyle = '#081013'
  c.fillRect(768, 528, 128, 64)
  words('D', 768, 528, 50, 64, '#dfe9ea', narrow(52))
  words('RANGE', 816, 530, 78, 28, '#7d9094', narrow(20))
  words('LOW', 816, 556, 78, 32, '#e29a4c', narrow(30))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  lettering.value = map
}
