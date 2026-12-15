import type { Point } from './world'
import data from './data/setbacks.json'

type Layer = { parent: number; top: number; floors: number; finish: string; p?: Point[] }
export const setbacks = data as unknown as Record<string, Layer[]>
export const plant = '504145'
export const plantDeck = setbacks[plant][1]
