import data from './data/uptownTrees.json'
import { offBuses } from './groundsPlan'

type Row = [number, number, number, number, number]
/** Crowns the 2017 flight found on the campus, the malls and the side streets. */
export const uptownTrees = (data as [number, number, number, number][]).map(([x, z, h, w]): Row => [...offBuses(x, z), h, w, 0])
