// The horns of everything with one. Holding it draws the infected within
// `reach` metres to the vehicle, wherever it goes, for as long as it sounds: a
// car's as far as its alarm, a bus's or a fire engine's half as far again. The
// kits that call them from further, or by themselves, stay worth fitting.
// `notes`: which recorded note (public/sfx/horn-1 to 3) at what pitch. Heavy
// vehicles have two at once, low, as air horns do.
export type Horn = { reach: number; notes: [take: number, rate: number][]; volume?: number }

const car = 140,
  heavy = 220
export const horns: Record<string, Horn | undefined> = {
  Sedan: { reach: car, notes: [[1, 1]] },
  Pickup: { reach: car, notes: [[3, 0.9]] },
  'Police cruiser': { reach: car, notes: [[1, 0.94]] },
  'State trooper SUV': { reach: car, notes: [[3, 0.96]] },
  'Tesla Model 3': { reach: car, notes: [[2, 0.92]] },
  'Tesla Model Y': { reach: car, notes: [[2, 0.87]] },
  Cybertruck: { reach: car, notes: [[2, 0.76]] },
  Cybercab: { reach: car, notes: [[2, 1]] },
  Waymo: { reach: car, notes: [[2, 0.96]] },
  Zoox: { reach: car, notes: [[2, 1.06]] },
  'City bus': { reach: heavy, notes: [[3, 0.66], [1, 0.83]] },
  'Fire truck': { reach: heavy, notes: [[3, 0.56], [1, 0.7]] },
  'Golf cart': { reach: 70, notes: [[2, 1.24]], volume: 0.55 },
  'Pontoon boat': { reach: car, notes: [[3, 0.78]] },
}

// How long each note takes to come round to where it was, in seconds. The
// recordings hold it several times over.
export const cycles = [7031, 6742, 6751].map((samples) => samples / 48000)
// The stretch of a recording to go round: whole turns from well inside it. An
// encoder blurs both ends, and Chrome drops two samples of a WebM on the way,
// a third of a second in, which is enough to hear as a tick.
export function stretch(duration: number, cycle: number): [from: number, to: number] {
  const from = 0.5
  return [from, from + cycle * Math.max(1, Math.floor((duration - 0.1 - from) / cycle))]
}

// Steps between one call to the infected and the next, and between the pulses
// that keep it sounding.
export const horn = { call: 30, pulse: 6 }
