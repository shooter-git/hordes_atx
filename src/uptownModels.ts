import type { Stage } from './uptownKit'
import { mall } from './uptownMall'
import { grounds } from './uptownArena'
import { avenueModels } from './eastAvenueModels'

// Buildings with a model of their own; everything else is drawn from the
// roof survey and the table in uptownLooks.ts.
export type Model = { exterior: (s: Stage) => void; displays?: (s: Stage) => void }
export const models: Record<string, Model> = { ...mall, ...grounds, ...avenueModels }
