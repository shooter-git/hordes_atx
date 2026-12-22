// The creatures that have a body of their own. Add yours here.
import type { Kind } from '../sim'
import { gorgerSpecies } from './gorger'
import { howler } from './howler'
import type { Species } from './menagerie'
import { spire } from './spire'

export const bestiary: Partial<Record<Kind, Species>> = { gorger: gorgerSpecies, howler, spire }
