# Walks, drives and lots

Between the streets and the buildings most of the ground was one flat tint, with sidewalks only where the map had a line for one. `pipeline/ground_cover.py` lays the rest from the City of Austin's impervious cover survey, drawn from its aerials of early 2025, and writes `src/data/groundCover.json`.

## Laid

| Ground                                             | Pieces | Area    |
| -------------------------------------------------- | ------ | ------- |
| Parking lots, with 11,728 stall lines              | 936    | 67.5 ha |
| Sidewalks, plazas, patios, courts and paved drives | 8,603  | 54.4 ha |
| Gravel and bare drives and lots                    | 235    | 5.2 ha  |
| Pools                                              | 86     | 0.7 ha  |

## Nothing where the city has changed

The survey is nearly two years old. Where the City's permits show a site torn down, or a building begun or finished, since the aerials were flown, nothing is laid: 21 sheets, 2.6 hectares. The largest is the lot at 127 South 1st, where a large building was permitted in July 2025 and no current picture has been found.

## Nothing twice

Many blocks already have paving fitted by hand. `bench/paving-map.mjs` builds every cell of the city without a browser and draws what it paves from above, half a metre to a dot. The pipeline lays the survey only where that map has nothing but streets and mapped walks, clear of buildings, water and the strip along Interstate 35, which has sheets of its own (`pipeline/east_avenue.py`). The map leaves these sheets out of itself, so both steps can be run again.

The sidewalks' material draws joints between slabs up to a mark in its texture coordinate and grass past it (`src/slabRow.ts`). Paving that is told by its place on the map has to stay under that mark. Until December 2026 it did not: south of the middle of the Capitol 24 hectares of surveyed paving had the grain of a lawn.

    python pipeline/street_sources.py
    node bench/paving-map.mjs
    python pipeline/ground_cover.py [--check]

## Worked out

The survey has outlines and a class for each, not surfaces or markings. Stall lines are set 2.7 m apart along the long side of a lot, not surveyed. The sheets lie on the ground and stop nobody, so routes, saves and shared runs are as they were.
