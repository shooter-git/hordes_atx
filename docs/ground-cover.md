# Walks, drives and lots

Between the streets and the buildings most of the ground was one flat tint, with sidewalks only where the map had a line for one. `pipeline/ground_cover.py` lays the rest from the City of Austin's impervious cover survey, drawn from its aerials of early 2025, and writes `src/data/groundCover.json`.

## Laid

| Ground                                             | Pieces | Area    |
| -------------------------------------------------- | ------ | ------- |
| Parking lots, with 13,398 stall lines              | 923    | 77.7 ha |
| Sidewalks, plazas, patios, courts and paved drives | 8,741  | 55.5 ha |
| Gravel and bare drives and lots                    | 244    | 5.4 ha  |
| Pools                                              | 89     | 0.7 ha  |

## Nothing twice

Many blocks already have paving fitted by hand. `bench/paving-map.mjs` builds every cell of the city without a browser and draws what it paves from above, half a metre to a dot. The pipeline lays the survey only where that map has nothing but streets and mapped walks, clear of buildings, water and the strip along Interstate 35, which has sheets of its own (`pipeline/east_avenue.py`). The map leaves these sheets out of itself, so both steps can be run again.

    python pipeline/street_sources.py
    node bench/paving-map.mjs
    python pipeline/ground_cover.py [--check]

## Worked out

The survey has outlines and a class for each, not surfaces or markings. Stall lines are set 2.7 m apart along the long side of a lot, not surveyed. The sheets lie on the ground and stop nobody, so routes, saves and shared runs are as they were.
