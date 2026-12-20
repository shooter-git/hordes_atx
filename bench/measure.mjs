import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

// Keep the meter and the listening copy on the same complete stereo render.
// Large synchronous stdin writes to FFmpeg can terminate early on a busy host.
export function measure(data, seconds, flac) {
  assert.equal(data.length, seconds * 48000 * 2 * Float32Array.BYTES_PER_ELEMENT)
  const dir = mkdtempSync(join(tmpdir(), 'atx-mix-'))
  try {
    const input = join(dir, 'mix.f32')
    writeFileSync(input, data)
    const args = ['-hide_banner', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', input]
    args.push('-filter:a', 'ebur128=peak=true')
    if (flac) args.push('-map_metadata', '-1', '-codec:a', 'flac', flac)
    else args.push('-f', 'null', '-')
    const r = spawnSync('ffmpeg', args, { encoding: 'utf8' })
    if (r.error) throw r.error
    assert.equal(r.status, 0, r.stderr.slice(-500))
    const summary = r.stderr.slice(r.stderr.lastIndexOf('Summary:'))
    const lufs = Number(summary.match(/I:\s*(-?[0-9.]+) LUFS/)?.[1])
    const peak = Number(summary.match(/Peak:\s*(-?[0-9.]+) dBFS/)?.[1])
    assert.ok(Number.isFinite(lufs) && Number.isFinite(peak), summary)
    return { summary, lufs, peak }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
