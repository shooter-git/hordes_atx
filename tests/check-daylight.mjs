// Optional offline inspection of the 24 High PNGs. Decode existing frames
// on the CPU with ffmpeg. No server, browser or recapture is required.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PerspectiveCamera, Vector3 } from 'three'
import { City } from '../src/city.ts'

const folder = process.argv[2] ?? 'previews/daylight'
const gallery = readFileSync(join(folder, 'index.html'), 'utf8')
const labels = gallery.match(/const hours\s*=\s*\[([^\]]+)\]/)?.[1] ?? ''
const hours = [...labels.matchAll(/(\d+):(\d+) (AM|PM)/g)].map(
  ([, h, m, p]) => (Number(h) % 12) + Number(m) / 60 + (p === 'PM' ? 12 : 0)
)
assert.equal(hours.length, 12)
assert.ok(hours.includes(23.75))
const city = new City(JSON.parse(readFileSync('public/data/world.json', 'utf8')))
city.addAccess()
const room = city.access.find((r) => r.name === 'ut')
// This gallery predates the Main Building setback correction. Its original
// camera and clock dimensions must stay paired with the archived frames.
const view = { lat: 30.285, lon: -97.739333, yaw: 355, pitch: 18, fov: 53, elevation: 0 }
const W = 960,
  H = 540
const camera = new PerspectiveCamera(view.fov, W / H, 0.045, 5900)
const x = (view.lon + 97.74) * 96200,
  z = (30.2747 - view.lat) * 110980
camera.position.set(x, view.elevation || city.ground(x, z) + 1.7, z)
camera.rotation.set((view.pitch * Math.PI) / 180, (-view.yaw * Math.PI) / 180, 0, 'YXZ')
camera.updateMatrixWorld()

// Predict hand locations from each timestamp, independently of the animated
// instance matrices. Each sample accepts one pixel of rasterization error.
const up = new Vector3(0, 1, 0),
  origin = new Vector3(room.x, room.y + 69.9, room.z)
function contrast(luma, angle, minutes) {
  let dark = 0,
    total = 0
  for (let r = 4; r <= (minutes ? 10 : 7); r++) {
    const p = new Vector3(r * 0.235 * Math.sin(angle), r * 0.235 * Math.cos(angle), minutes ? 8.73 : 8.49)
    p.applyAxisAngle(up, -0.086).add(origin).project(camera)
    const x = Math.floor(((1 + p.x) * W) / 2),
      y = Math.floor(((1 - p.y) * H) / 2)
    let min = 255
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++) min = Math.min(min, luma(i, j))
    dark += Number(min < 105)
    total++
  }
  return dark / total
}

for (const site of ['tower', 'lake']) {
  const frameBytes = W * H * 3
  const data = execFileSync(
    'ffmpeg',
    [
      '-nostdin',
      '-loglevel',
      'error',
      '-hwaccel',
      'none',
      '-threads',
      '1',
      '-i',
      join(folder, site + '%d.png'),
      '-frames:v',
      '12',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      '-threads',
      '1',
      '-',
    ],
    { maxBuffer: frameBytes * 13 }
  )
  assert.equal(data.length, frameBytes * hours.length)
  const exposure = []
  let weakest = 1,
    strongestControl = 0
  for (const [index, hour] of hours.entries()) {
    const luma = (x, y) => {
      const i = frameBytes * index + 3 * (y * W + x)
      return 0.21 * data[i] + 0.72 * data[i + 1] + 0.07 * data[i + 2]
    }
    let sum = 0
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) sum += luma(x, y)
    exposure.push(Math.round((4 * sum) / (W * H)))
    // These facade crops apply only to the 960 x 540 Pfluger composition.
    // Compare with another lit block in the same frame so a blanket exposure
    // change cannot substitute for windows on the three foreground towers.
    if (site === 'lake' && hour === 23.75) {
      const patches = [
        ['adjacent block', 242, 182, 62, 128],
        ['Independent', 90, 54, 77, 91],
        ['Seaholm', 72, 186, 54, 128],
        ['Block 185', 526, 181, 64, 139],
      ]
      const fractions = patches.map(([, left, top, w, h]) => {
        let lit = 0
        for (let x = left; x < left + w; x++)
          for (let y = top; y < top + h; y++) if (luma(x, y) > 90) lit++
        return lit / (w * h)
      })
      const control = fractions[0]
      console.log(
        '23:45 bright facade pixels',
        fractions.map((f) => (100 * f).toFixed(1) + '%')
      )
      assert.ok(control > 0.04 && control < 0.3, 'adjacent block')
      for (const [i, fraction] of fractions.entries())
        assert.ok(fraction > control / 3 && fraction < control * 2.5, patches[i][0])
    }
    if (site === 'tower')
      for (const minutes of [true, false]) {
        const angle = (hour * 2 * Math.PI) / (minutes ? 1 : 12)
        const other = (hour * 2 * Math.PI) / (minutes ? 12 : 1)
        // The control sector lies a quarter-turn away, opposite the other hand.
        const blank = angle + ((Math.sin(other - angle) > 0 ? -1 : 1) * Math.PI) / 2
        const expected = contrast(luma, angle, minutes),
          control = contrast(luma, blank, minutes)
        weakest = Math.min(weakest, expected)
        strongestControl = Math.max(strongestControl, control)
        assert.ok(
          expected >= 0.75 && control <= 0.25,
          JSON.stringify({ hour, minutes, expected, control })
        )
      }
  }
  const [dawn, morning, , , day, noon, , , dusk, sunset, evening, night] = exposure
  assert.ok(dawn < morning && morning < day && noon > dusk && dusk > sunset && sunset > evening, site)
  assert.ok(night > 0 && noon > night * 2, site)
  console.log(site, 'mean luma', exposure.join(', '))
  if (site === 'tower')
    console.log('minimum hand and maximum control detection', weakest, strongestControl)
}
