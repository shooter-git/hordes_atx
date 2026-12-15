// Optional offline inspection of gameplay captures using ffmpeg. All three
// crops include changing background and are not segmentation masks.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { closeSync, openSync, readFileSync, readSync } from 'node:fs'
import { join } from 'node:path'
const { sectors } = JSON.parse(readFileSync('src/data/districts.json', 'utf8'))

const root = process.argv[2] ?? 'previews/latest'
const read = (name) => JSON.parse(readFileSync(join(root, name, 'frames.json'), 'utf8'))
const rooms = read('rooms')
const streets = read('streets')
const episodes = []
const sizes = {}
const header = Buffer.alloc(24)
function dimensions(type, file) {
  const fd = openSync(join(root, type, file), 'r')
  try {
    assert.equal(readSync(fd, header), 24)
    assert.equal(header.toString('ascii', 12, 16), 'IHDR')
    const width = header.readUInt32BE(16),
      height = header.readUInt32BE(20)
    assert.ok(Math.abs(width / height - 16 / 9) < 0.01)
    const id = type + ' ' + width + 'x' + height
    sizes[id] = (sizes[id] ?? 0) + 1
  } finally {
    closeSync(fd)
  }
}
function clip(type, title, key, frames, count) {
  assert.equal(frames.length, count, key)
  frames.forEach((frame, i) => {
    assert.equal(frame.file, key + '-' + i + '.png')
    assert.match(frame.file, /^[a-z0-9-]+\.png$/)
    dimensions(type, frame.file)
    assert.ok(frame.stats.calls > 1 && frame.stats.triangles > 1)
    if (i > 0) assert.ok(frame.tick > frames[i - 1].tick)
    if (type === 'rooms') assert.ok(frame.inside && frame.inside === frame.room)
    else assert.equal(frame.inside, '')
  })
  const first = frames[0],
    last = frames.at(-1)
  const distance = Math.hypot(first.x - last.x, first.z - last.z)
  if (type === 'streets') assert.ok(distance > 1, key)
  episodes.push({ type, title, key, distance, frames })
}
assert.equal(rooms.length, 18)
assert.equal(new Set(rooms.map((f) => f.inside)).size, 9)
for (const name of new Set(rooms.map((f) => f.name)))
  clip(
    'rooms',
    name,
    name,
    rooms.filter((f) => f.name === name),
    2
  )
assert.equal(streets.length, sectors.length * 12)
for (const [i, [title]] of sectors.entries())
  for (const hour of [12, 22]) {
    const sector = 's' + i
    const frames = streets.filter((f) => f.sector === sector && f.hour === hour)
    assert.ok(frames.every((f) => f.name === title))
    clip('streets', title, sector + '-' + hour, frames, 6)
  }

const files = episodes.flatMap(({ type, frames }) =>
  frames.map((f) => 'file file:' + type + '/' + f.file + '\nduration 0.04\n')
)
const width = 160,
  height = 90,
  pixels = width * height
const data = execFileSync(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-protocol_whitelist',
    'file,pipe',
    '-f',
    'concat',
    '-safe',
    '0',
    '-threads',
    '1',
    '-i',
    'pipe:0',
    '-filter_threads',
    '1',
    '-vf',
    'scale=160:90:flags=area',
    '-vsync',
    '0',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgb24',
    '-threads',
    '1',
    '-',
  ],
  { cwd: root, input: files.join(''), maxBuffer: files.length * pixels * 3 + 65536 }
)
assert.equal(data.length, files.length * pixels * 3)
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length
const dark = (values) => (100 * values.filter((v) => v < 15).length) / values.length
let next = 0
for (const scene of episodes) {
  const light = [],
    hand = [],
    center = [],
    road = []
  let previous
  for (const frame of scene.frames) {
    const base = next++ * pixels * 3
    const rgb = data.subarray(base, base + pixels * 3)
    assert.ok(!previous || !previous.equals(rgb), 'duplicate ' + frame.file)
    previous = rgb
    let sum = 0
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = 3 * (y * width + x),
          value = 0.21 * rgb[i] + 0.72 * rgb[i + 1] + 0.07 * rgb[i + 2]
        sum += value
        if (x >= 94 && x < 113 && y >= 75 && y < 86) hand.push(value)
        if (x >= 61 && x < 77 && y >= 47 && y < 60) center.push(value)
        if (x >= 50 && x < 75 && y >= 67 && y < 85) road.push(value)
      }
    const exposure = sum / pixels
    assert.ok(exposure > 2 && exposure < 253, frame.file)
    light.push(exposure)
  }
  scene.exposure = mean(light)
  scene.foreground = dark(hand)
  scene.approach = mean(center)
  scene.pavement = mean(road)
}
const lowContrast = []
for (const key of ['12', '22']) {
  const clips = episodes.filter((s) => s.key.endsWith('-' + key))
  for (const s of clips) {
    if (key === '12') {
      const night = episodes.find((t) => t.title === s.title && t.key.endsWith('-22'))
      // A lighting comparison requires the same position at the same tick.
      for (const [index, frame] of s.frames.entries()) {
        const other = night.frames[index]
        assert.equal(frame.tick, other.tick)
        assert.ok(Math.hypot(frame.x - other.x, frame.z - other.z) < 0.001, frame.file)
      }
      const ratio = s.exposure / night.exposure
      console.log(s.title, 'noon/night ratio', ratio.toFixed(4))
      if (!(s.exposure > night.exposure * 1.5)) lowContrast.push(s.title + ' ' + ratio.toFixed(4))
    }
    console.log(
      s.key,
      s.title,
      'luma',
      s.exposure.toFixed(1),
      'dark foreground %',
      s.foreground.toFixed(1),
      'approach',
      s.approach.toFixed(1),
      'road',
      s.pavement.toFixed(1)
    )
  }
  console.log(
    key + ' means',
    Object.fromEntries(
      ['exposure', 'foreground', 'approach', 'pavement', 'distance'].map((k) => [
        k,
        mean(clips.map((s) => s[k])).toFixed(2),
      ])
    )
  )
}
console.log(sizes)
console.log(next, 'decoded frames in', episodes.length, 'clips')
assert.deepEqual(lowContrast, [], 'Expected noon/night brightness above 1.5 in ' + lowContrast.join(', '))
