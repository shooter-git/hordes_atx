import type { Building } from './world'
import type { Plates } from './lavacaDetails'

// Collision and sight volumes of the buildings that have their own model.
export const sites: Record<string, (b: Building, y: number) => Plates> = {}
export const special = (b: Building, y: number) => sites[b.id]?.(b, y)
