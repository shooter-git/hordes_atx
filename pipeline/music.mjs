// Encodes the soundtrack for the browser. HO[LO] builds each song into
// assets/music as a WAV with a .cues.json beside it (its sources live in the
// private .holo/ repository). This writes public/music/<piece>.webm (Opus) and
// .mp3 (the fallback), and public/music/music.json with each song's length,
// bar and loop, which src/soundtrack.ts reads. See docs/sound.md, "Soundtrack".
//   npm run music                    from assets/music
//   node pipeline/music.mjs <dir>    from another folder of built songs
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const from = process.argv[2] ?? 'assets/music'
const out = 'public/music'
// Opus at 96 kb/s stays clean on these orchestral mixes and leaves room under the download limit; the MP3 is VBR at about 130 kb/s.
const codecs = [
  ['.webm', ['-c:a', 'libopus', '-b:a', '96k', '-vbr', 'on', '-application', 'audio', '-f', 'webm']],
  ['.mp3', ['-c:a', 'libmp3lame', '-q:a', '5']],
]

mkdirSync(out, { recursive: true })
const songs = {}
for (const name of readdirSync(from)
  .filter((f) => f.endsWith('.cues.json'))
  .sort()) {
  const cues = JSON.parse(readFileSync(join(from, name), 'utf8'))
  const wav = join(from, cues.piece + '.wav')
  if (!existsSync(wav)) throw Error(wav + ' is missing: run holo build')
  for (const [ext, codec] of codecs) {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, ...codec, join(out, cues.piece + ext)])
    if (r.status !== 0) throw Error(cues.piece + ext + ': ' + r.stderr.toString())
  }
  // The first tempo and meter give the bar the soundtrack changes songs on.
  const { num = 4, den = 4 } = cues.meter?.[0] ?? {}
  const bpm = cues.tempo?.[0]?.bpm ?? 120
  const song = {
    title: cues.title,
    seconds: cues.seconds,
    bar: +(((num * 60) / bpm) * (4 / den)).toFixed(6),
  }
  if (cues.loop)
    song.loop = {
      start: cues.loop.start / cues.rate,
      end: cues.loop.end / cues.rate,
      tail: cues.loop.tail,
    }
  songs[cues.piece] = song
  console.log(cues.piece, song.seconds + ' s', song.loop ? 'loops' : 'once')
}
writeFileSync(join(out, 'music.json'), JSON.stringify({ songs }, null, 1) + '\n')
