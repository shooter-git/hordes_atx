// The creatures that think for themselves. Add yours here and nowhere else.
import type { Kind } from '../sim'
import type { Mind } from './arena'
import { gorgerMind } from './gorgerMind'

export const minds: Partial<Record<Kind, Mind>> = { gorger: gorgerMind }
