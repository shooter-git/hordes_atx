import data from './data/stadiumRoutes.json'
import { stadiumDeck } from './stadiumPlan'
import { stepNet, type Net } from './stepNet'

// The way for the infected through Memorial Stadium, whose floors lie five
// deep: pipeline/stadium-routes.mjs lays the net.
export const { nodes, links, way: stadiumWay } = stepNet(data as unknown as Net, stadiumDeck)
