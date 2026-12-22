// The creatures that have a body of their own. Add yours here.
import type { Kind, Zombie } from '../sim'
import { broodSpecies } from './brood'
import { broodlingSpecies } from './broodling'
import { drownedSpecies } from './drowned'
import { gorgerSpecies } from './gorger'
import { howler } from './howler'
import type { Species } from './menagerie'
import { spire } from './spire'

export const bestiary: Partial<Record<Kind, Species>> = { gorger: gorgerSpecies, howler, spire, brood: broodSpecies, drowned: drownedSpecies }
/** Whose body this one has. A crawler a Brood made is not the street's kind. */
export const speciesOf = (m: Pick<Zombie, 'kind' | 'mother'>): Species | undefined =>
  m.kind === 'crawler' && m.mother ? broodlingSpecies : bestiary[m.kind]
/** Every body to fetch. */
export const everybody = () => [...Object.values(bestiary), broodlingSpecies]
