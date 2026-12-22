// The creatures that think for themselves. Add yours here and nowhere else.
import type { Kind } from '../sim'
import type { Mind } from './arena'
import { gorgerMind } from './gorgerMind'
import { howlerMind } from './howlerMind'
import { spireMind } from './spireMind'

export const minds: Partial<Record<Kind, Mind>> = { gorger: gorgerMind, howler: howlerMind, spire: spireMind }
