// The creatures that have a body of their own. Add yours here.
import type { Kind } from '../sim'
import { gorgerSpecies } from './gorger'
import type { Species } from './menagerie'

export const bestiary: Partial<Record<Kind, Species>> = { gorger: gorgerSpecies }
