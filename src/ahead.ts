import { bakingCrowd } from './horde'
import { pooling } from './pools'
import type { World } from './world'

/**
 * What a view makes for itself as it's constructed and keeps: the lamps' light
 * on the streets, the distant infected's walk. Made ahead, a turn at a time,
 * the view finds it ready.
 */
export function* ahead(world: World): Generator<void, void> {
  yield* pooling(world)
  yield
  yield* bakingCrowd()
}
