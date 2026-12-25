import data from './data/confluenceRoutes.json'
import { confluenceDeck } from './confluencePlan'
import { stepNet, type Net } from './stepNet'

// The way for the infected about the Confluence, where walks with rails run
// over and beside the creek and under two streets. The net covers both banks,
// the bed, the walks and the bridges: pipeline/confluence-routes.mjs lays it.
export { reaches } from './stepNet'
export const { nodes, links, way: confluenceWay } = stepNet(data as unknown as Net, confluenceDeck)
