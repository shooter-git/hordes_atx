// The creatures that think for themselves. Add yours here and nowhere else.
import type { Kind } from '../sim'
import type { Mind } from './arena'

export const minds: Partial<Record<Kind, Mind>> = {}
