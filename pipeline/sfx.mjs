// Builds the game's sound effects from the CC0 recordings listed in
// pipeline/sfx-sources.json. The packs are downloaded by hand into raw/sfx/
// (ignored by Git); see docs/sound.md. Each variant is cut, trimmed of
// leading and trailing silence, faded, made mono at 48 kHz, peak or loudness
// normalized and encoded twice: Opus in WebM (most browsers) and MP3 (fallback).
// Loops are made seamless with an equal-power crossfade of their tail into their head.
//   node pipeline/sfx.mjs            build every key
//   node pipeline/sfx.mjs step pump  build only these keys
// A key's optional `filter` is an FFmpeg audio filter chain applied on decode.
// A variant's own `filter` replaces it. `drive` and `bits` work the same way; see
// limit() and encode().
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const rate = 48000
const out = 'public/sfx'
const sources = JSON.parse(readFileSync('pipeline/sfx-sources.json', 'utf8'))
const only = process.argv.slice(2)
const db = (v) => 10 ** (v / 20)

function decode(file, start = 0, duration, filter) {
  const args = ['-v', 'error', '-ss', String(start)]
  if (duration) args.push('-t', String(duration))
  args.push('-i', file)
  if (filter) args.push('-af', filter)
  args.push('-ac', '1', '-ar', String(rate), '-f', 'f32le', 'pipe:1')
  const r = spawnSync('ffmpeg', args, { maxBuffer: 1 << 30 })
  if (r.status !== 0) throw Error(file + ': ' + r.stderr.toString())
  const b = r.stdout
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
}

// `bits` sets lower rates for sounds with little treble, in kbit/s: [Opus, MP3,
// and the MP3's sample rate].
function encode(pcm, name, bits) {
  const input = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)
  const base = ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0']
  for (const [ext, codec] of [
    ['.webm', ['-c:a', 'libopus', '-b:a', (bits?.[0] ?? 48) + 'k', '-vbr', 'on', '-application', 'audio', '-f', 'webm']],
    ['.mp3', ['-c:a', 'libmp3lame', ...(bits ? ['-ar', String(bits[2]), '-b:a', bits[1] + 'k'] : ['-q:a', '6'])]],
  ]) {
    const r = spawnSync('ffmpeg', [...base, ...codec, join(out, name + ext)], { input })
    if (r.status !== 0) throw Error(name + ext + ': ' + r.stderr.toString())
  }
}

// Drop what is quieter than the threshold (relative to the clip's peak) at
// either end, keeping a short pre-roll.
function trim(a, relative = db(-48)) {
  let peak = 0
  for (const v of a) peak = Math.max(peak, Math.abs(v))
  const threshold = peak * relative
  let s = 0,
    e = a.length - 1
  while (s < a.length && Math.abs(a[s]) < threshold) s++
  while (e > s && Math.abs(a[e]) < threshold) e--
  return a.slice(Math.max(0, s - rate * 0.002), Math.min(a.length, e + rate * 0.01))
}

function fade(a, seconds = 0.03, attack = 64 / rate) {
  const n = Math.min(a.length >> 1, Math.round(seconds * rate))
  for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n
  const m = Math.min(Math.round(attack * rate), a.length >> 2)
  for (let i = 0; i < m; i++) a[i] *= i / m
  return a
}

// `note`: the tail is the head over again, in step with it, so the two add up
// as they are; anything else needs equal power.
function seamless(a, seconds = 0.5, note = false) {
  const x = Math.min(Math.round(seconds * rate), a.length >> 2),
    n = a.length - x,
    o = new Float32Array(n)
  o.set(a.subarray(0, n))
  for (let i = 0; i < x; i++) {
    const k = (i + 0.5) / x
    o[i] = note ? a[i] * k + a[n + i] * (1 - k) : a[i] * Math.sin((k * Math.PI) / 2) + a[n + i] * Math.cos((k * Math.PI) / 2)
  }
  return o
}

// A held note, over and over to at least this many seconds. The game loops a
// stretch from inside it (src/horns.ts), so its ends are left as they are.
function repeated(a, seconds) {
  const times = Math.ceil((seconds * rate) / a.length),
    o = new Float32Array(a.length * times)
  for (let i = 0; i < times; i++) o.set(a, i * a.length)
  return o
}

// Push transient-heavy recordings (gunshots, blasts) into a look-ahead peak
// limiter so their body is as loud as the crack. Gain recovers over `recover` seconds.
function limit(a, drive, recover = 0.06) {
  if (!drive) return a
  let p = 0
  for (const v of a) p = Math.max(p, Math.abs(v))
  const ceiling = p,
    pre = db(drive),
    look = Math.round(0.002 * rate),
    release = Math.exp(-1 / (recover * rate)),
    o = new Float32Array(a.length)
  let g = 1
  for (let i = 0; i < a.length; i++) {
    let m = 0
    for (let j = i; j < Math.min(a.length, i + look); j++) m = Math.max(m, Math.abs(a[j]) * pre)
    const want = m > ceiling ? ceiling / m : 1
    g = want < g ? want : want - (want - g) * release
    o[i] = a[i] * pre * g
  }
  return o
}

// Lossy encoders smear the first and last milliseconds of a file, and a
// streamed loop replays those edges each time round. Rotate the loop so the
// join lands at its quietest 50 ms, then fade 4 ms either side of it.
function quietSeam(a) {
  const w = Math.round(0.05 * rate)
  let best = 0,
    least = Infinity,
    sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * a[i] - (i >= w ? a[i - w] * a[i - w] : 0)
    if (i >= w && sum < least) ((least = sum), (best = i - (w >> 1)))
  }
  const o = new Float32Array(a.length)
  o.set(a.subarray(best))
  o.set(a.subarray(0, best), a.length - best)
  const f = Math.round(0.004 * rate)
  for (let i = 0; i < f; i++) {
    o[i] *= i / f
    o[o.length - 1 - i] *= i / f
  }
  return o
}

function normalize(a, { loop, peak = -1, rms = -20 }) {
  let p = 0,
    sum = 0
  for (const v of a) {
    p = Math.max(p, Math.abs(v))
    sum += v * v
  }
  const r = Math.sqrt(sum / a.length) || 1e-9
  // Loops and beds sit at a steady loudness; one-shots go to a common peak.
  const g = Math.min(loop ? db(rms) / r : Infinity, db(peak) / (p || 1e-9))
  for (let i = 0; i < a.length; i++) a[i] *= g
  return a
}

mkdirSync(out, { recursive: true })
const manifest = {}
for (const [key, spec] of Object.entries(sources)) {
  if (key.startsWith('_')) continue
  const variants = spec.variants
  manifest[key] = variants.length
  if (only.length && !only.includes(key)) continue
  // Verify pinned originals before touching either playback format.
  for (const v of variants) {
    if (!v.sha256) continue
    const hash = createHash('sha256').update(readFileSync(join('raw/sfx', v.file))).digest('hex')
    if (hash !== v.sha256) throw Error('Recording checksum mismatch for ' + v.file)
  }
  // Only obsolete variants of this exact key can be removed. In
  // particular, rebuilding fire must leave fire-loop intact.
  const prior = readdirSync(out).filter(f => f.replace(/(?:-\d+)?\.(?:mp3|webm)$/, '') === key)
  const written = new Set()
  variants.forEach((v, i) => {
    // A note has to meet itself to the sample, which it can't while the filter
    // is still settling: that happens on what comes before it.
    const lead = spec.note ? 0.05 : 0
    let a = decode(join('raw/sfx', v.file), v.start - lead, lead ? v.duration + 2 * lead : v.duration, v.filter ?? spec.filter)
    if (lead) a = a.slice(Math.round(lead * rate), Math.round(lead * rate) + Math.round(v.duration * rate))
    if (spec.loop) a = seamless(a, spec.crossfade, !!spec.note)
    // Only streamed beds need it: decoded loops repeat sample-accurately.
    if (spec.streamed) a = quietSeam(a)
    else if (spec.note) a = repeated(a, spec.note)
    else a = fade(trim(a, db(spec.threshold ?? -48)), spec.fade, spec.attack)
    a = normalize(limit(a, v.drive ?? spec.drive, spec.recover), { loop: spec.loop, peak: spec.peak, rms: spec.rms })
    if (v.gain) for (let j = 0; j < a.length; j++) a[j] *= db(v.gain)
    const name = key + (variants.length > 1 ? '-' + (i + 1) : '')
    encode(a, name, v.bits ?? spec.bits)
    for (const ext of ['.webm','.mp3']) written.add(name + ext)
    console.log(name.padEnd(20), (a.length / rate).toFixed(2) + ' s')
  })
  for (const file of prior) if (!written.has(file)) rmSync(join(out, file))
}
writeFileSync('src/data/sfx.json', JSON.stringify(manifest, null, 1) + '\n')
let bytes = { webm: 0, mp3: 0 }
for (const f of readdirSync(out)) {
  const ext = f.split('.').pop()
  if (ext in bytes) bytes[ext] += readFileSync(join(out, f)).length
}
console.log('total', JSON.stringify(bytes))
