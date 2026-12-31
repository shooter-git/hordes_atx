import { lean } from './device'

// Cap the *area* on high-density phones. The short axis of a portrait
// screen carries the whole street, including the distant crowd.
export function pixelRatio(
  width: number,
  height: number,
  density: number,
  quality: number,
  touch: boolean,
  scale: number
) {
  const longest = Math.max(width, height)
  if (touch) {
    // After a crash a phone draws fewer points (src/main.ts).
    const pixels = lean.on && !quality ? 700_000 : [1_200_000, 1_700_000, 2_100_000, 3_200_000][quality]
    const full = Math.min(density, Math.sqrt(pixels / (width * height)), 2880 / longest)
    // Keep one sample per CSS pixel when the tablet/phone budget allows.
    return Math.max(Math.min(1, full), full * scale)
  }
  return (
    Math.min(density, [0.76, 1, 1.35, 2][quality], [960, 1440, 1920, 2880][quality] / longest) * scale
  )
}

// Target 30 Hz on mobile. Leave a band around the target so that a
// device locked to 30 Hz can keep a stable drawing buffer.
export function phoneScale(scale: number, seconds: number, quality: number) {
  const delta = seconds > 0.045 ? -0.14 : seconds > 0.036 ? -0.07 : seconds < 0.028 ? 0.06 : 0
  // Only dip below the normal Low floor after repeated slow samples.
  // Hold the reduced scale at 30 Hz instead of oscillating on the next check.
  const floor =
    quality === 0 ? (seconds > 0.055 ? 0.56 : Math.min(0.72, scale)) : [0, 0.76, 0.84, 0.92][quality]
  return Math.min(1, Math.max(floor, scale + delta))
}
/**
 * What the next frames are drawn at, by the seconds one takes now. The goggles'
 * are often quicker than the plain picture's, so theirs may only make it
 * coarser, and a thermal camera's say nothing about it at all.
 */
export function nextScale(scale: number, seconds: number, quality: number, phone: boolean, view: 'plain' | 'goggles' | 'thermal') {
  if (view === 'thermal' || (view === 'goggles' && !seconds)) return scale
  const step = seconds > 0.045 ? -0.36 : seconds > 0.023 ? -0.12 : seconds < 0.018 ? 0.04 : 0,
    best = phone ? phoneScale(scale, seconds, quality) : Math.min(1, Math.max([0.64, 0.64, 0.84, 0.92][quality], scale + step))
  return view === 'plain' ? best : Math.min(best, scale)
}
