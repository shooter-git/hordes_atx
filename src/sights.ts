import type { FocusKind } from './focus'

// How each weapon comes up to the eye.
// line: the height of its sights above the grip at the rear and at the
// front, and how far ahead each stands (metres; the muzzle is toward -z).
// eye: how far behind the grip the eye settles. cheek: where the stock
// passes under the cheek, out of sight, once it has. zoom: the picture's
// magnification with the eye on the sights. time: seconds to get there.
// sway: how much the sights wander on a held breath.
export type Sight = {
  line?: [rearY: number, rearZ: number, frontY: number, frontZ: number]
  x?: number
  // An eye beside the line, looking across it: how far, and how far ahead
  // of the grip the front sight stands.
  across?: [aside: number, ahead: number]
  eye: number
  zoom: number
  time: number
  sway: number
  kind?: FocusKind
  cheek?: number
}
const s = (eye: number, zoom: number, time: number, sway: number, line?: Sight['line'], more: Partial<Sight> = {}): Sight => ({ eye, zoom, time, sway, line, ...more })
export const sights: Record<string, Sight> = {
  Pistol: s(0.28, 1.3, 0.16, 1, [0.0545, 0.03, 0.0515, -0.195]),
  Revolver: s(0.28, 1.35, 0.2, 1.15, [0.043, 0, 0.0425, -0.2]),
  'Flare gun': s(0.28, 1.2, 0.19, 1.3, [0.046, 0, 0.0465, -0.19]),
  'Nail gun': s(0.36, 1.2, 0.22, 1.2, [0.0735, 0, 0.0765, -0.16]),
  Rifle: s(0.14, 2, 0.23, 0.55, [0.0815, 0.03, 0.0815, -0.45], { kind: 'wide' }),
  Shotgun: s(0.15, 1.3, 0.22, 0.75, [0.058, 0, 0.049, -0.54], { cheek: 0.027 }),
  'Scoped rifle': s(0.24, 5, 0.3, 0.5, [0.112, 0.1, 0.112, -0.3], { kind: 'round' }),
  'Lever-action': s(0.15, 1.6, 0.24, 0.65, [0.057, 0, 0.0655, -0.6], { cheek: 0.025 }),
  'Double-barrel': s(0.15, 1.25, 0.24, 0.8, [0.052, 0, 0.0555, -0.55], { cheek: 0.027 }),
  Crossbow: s(0.24, 1.8, 0.27, 0.65, [0.0725, 0, 0.076, -0.42]),
  // Its screen, from just behind the hood. The picture itself takes over there.
  'Thermal imager': s(0.127, 1, 0.35, 0.7, [0.05, 0.043, 0.05, -0.12], { kind: 'imager' }),
  'Compound bow': s(0.42, 1.5, 0.34, 1.1, [0.104, -0.09, 0.104, -0.4], { across: [-0.075, 0.122] }),
  // On the tube's left side, so that it lies past the eye's right.
  'Rocket launcher': s(0.24, 1.4, 0.34, 1, [0.124, 0.02, 0.124, -0.336], { x: -0.106 }),
  Bazooka: s(0.25, 1.4, 0.4, 1.2, [0.121, 0.026, 0.121, -0.52], { x: -0.101 }),
}
// Weapons without sights only steady the view: a brace, or a throw being judged.
export const braced: Sight = s(0, 1.15, 0.2, 1)
export const sightOf = (name: string) => sights[name] ?? braced
