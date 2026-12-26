import data from './data/siteRoutes.json'
import { siteDeck } from './siteYard'
import { stepNet, type Net } from './stepNet'

// The way for the infected round the fence of the convention center's dig,
// down its ramps and stairs, and over the platforms and through the train of
// Downtown Station: pipeline/site-routes.mjs lays the net.
export const { nodes, links, way: siteWay } = stepNet(data as unknown as Net, siteDeck)
