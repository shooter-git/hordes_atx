// The creatures that think for themselves. Add yours here and nowhere else.
import type { Kind, Zombie } from '../sim'
import type { Mind } from './arena'
import { brood } from './broodMind'
import { broodlingMind } from './broodlingMind'
import { drowned } from './drownedMind'
import { gorgerMind } from './gorgerMind'
import { howlerMind } from './howlerMind'
import { spireMind } from './spireMind'

export const minds: Partial<Record<Kind, Mind>> = { gorger: gorgerMind, howler: howlerMind, spire: spireMind, brood, drowned }
/** A crawler a Brood bore has a mind of its own; any other is an ordinary one. */
export const mindOf = (m: Pick<Zombie, 'kind' | 'mother'>): Mind | undefined => (m.kind === 'crawler' ? (m.mother ? broodlingMind : undefined) : minds[m.kind])
