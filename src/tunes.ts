// Two original loops written for the game and synthesized on load, so they
// need no recording: a music-box ice cream truck jingle and a mariachi son
// in 3/4 for the thrown speaker. Each loop wraps around its own end, so
// notes that ring past the last bar sound again at the start.

type Voice = (t: number, f: number) => number
// Partials with amplitude; the voice decays on its own envelope.
const partials = (list: [number, number][], decay: number, attack = 0.004): Voice => (t, f) => {
  const env = Math.min(1, t / attack) * Math.exp(-t / decay)
  let v = 0
  for (const [n, a] of list) v += a * Math.sin(2 * Math.PI * f * n * t)
  return v * env
}
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

function render(rate: number, seconds: number, notes: [start: number, length: number, midi: number, voice: Voice, gain: number][]) {
  const n = Math.round(rate * seconds),
    out = new Float32Array(n)
  for (const [start, length, midi, voice, gain] of notes) {
    const f = hz(midi),
      s0 = Math.round(start * rate),
      len = Math.round(length * rate)
    for (let i = 0; i < len; i++) {
      const t = i / rate
      // A short fade at the note's end keeps it click-free.
      const tail = Math.min(1, (len - i) / (rate * 0.02))
      out[(s0 + i) % n] += voice(t, f) * gain * tail
    }
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  if (peak > 0) for (let i = 0; i < n; i++) out[i] *= 0.8 / peak
  return out
}

// Thirty-two eighth notes at 150 bpm in C: a bright music box over a
// soft plucked bass on each beat.
export function jingle(rate: number) {
  const step = 0.2,
    box = partials([[1, 1], [2, 0.32], [3, 0.12], [4.2, 0.06]], 0.55),
    bass = partials([[1, 1], [2, 0.25]], 0.35, 0.01)
  const tune = [72, 76, 79, 84, 79, 76, 72, 76, 77, 81, 84, 81, 77, 81, 77, 74, 72, 76, 79, 84, 86, 84, 79, 76, 77, 76, 74, 71, 72, 0, 79, 0]
  const roots = [48, 48, 53, 53, 48, 48, 53, 55]
  const notes: [number, number, number, Voice, number][] = []
  tune.forEach((m, i) => m && notes.push([i * step, 0.9, m, box, 0.5]))
  roots.forEach((m, i) => {
    notes.push([i * 0.8, 0.6, m, bass, 0.35])
    notes.push([i * 0.8 + 0.4, 0.4, m + 7, bass, 0.25])
  })
  return render(rate, tune.length * step, notes)
}

// Eight bars of 3/4 at 132 bpm in G: guitarrón on the downbeat, vihuela
// strums on two and three, and two trumpets in thirds with vibrato.
export function son(rate: number) {
  const beat = 60 / 132
  const trumpet: Voice = (t, f) => {
    const vib = 1 + 0.004 * Math.sin(2 * Math.PI * 5.6 * t) * Math.min(1, t / 0.25)
    const env = Math.min(1, t / 0.03) * (0.85 + 0.15 * Math.exp(-t / 0.12))
    let v = 0
    for (let n = 1; n <= 8; n++) v += Math.sin(2 * Math.PI * f * vib * n * t) / n ** 1.15
    return v * env
  }
  const pluck = partials([[1, 1], [2, 0.5], [3, 0.22], [4, 0.1], [5, 0.05]], 0.22, 0.002)
  const bass = partials([[1, 1], [2, 0.4], [3, 0.12]], 0.5, 0.008)
  // I, I, V7, V7, V7, V7, I, I
  const chords = [[55, 59, 62], [55, 59, 62], [50, 54, 57, 60], [50, 54, 57, 60], [50, 54, 57, 60], [50, 54, 57, 60], [55, 59, 62], [55, 59, 62]]
  const roots = [43, 43, 38, 38, 38, 38, 43, 43]
  // Lead melody, a note per beat (0 rests); the second trumpet a third below.
  const lead = [74, 74, 76, 78, 76, 74, 72, 72, 74, 76, 72, 69, 72, 74, 76, 78, 76, 72, 71, 74, 79, 79, 0, 0]
  const third: Record<number, number> = { 74: 71, 76: 72, 78: 74, 72: 69, 69: 66, 79: 76, 71: 67 }
  const notes: [number, number, number, Voice, number][] = []
  chords.forEach((chord, bar) => {
    const t = bar * 3 * beat
    notes.push([t, beat * 1.2, roots[bar], bass, 0.55])
    for (const b of [1, 2]) chord.forEach((m, i) => notes.push([t + b * beat + i * 0.012, beat * 0.9, m, pluck, 0.18]))
  })
  lead.forEach((m, i) => {
    if (!m) return
    notes.push([i * beat, beat * 0.92, m, trumpet, 0.22])
    notes.push([i * beat + 0.006, beat * 0.92, third[m] ?? m - 4, trumpet, 0.16])
  })
  return render(rate, 24 * beat, notes)
}
