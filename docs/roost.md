# The Roost

The Grackle's pad is on the roof of Sixth and Guadalupe, the tallest tower in the middle of downtown. Its place is one entry, `grackle` in `src/data/districts.json`: position, yaw and the building's ID. The plan is in `src/roost.ts` and the drawing in `src/roostModel.ts`.

## Why this roof

A survey of every roof with a stair compared height, level area, clear space and the way up.

| Roof | Height above the street | Level area | Verdict |
| --- | ---: | ---: | --- |
| Sixth and Guadalupe (`548904`) | 267 m | 2,460 m² | Chosen. Level throughout, 20 m clear round its middle, a lobby and roof door that already worked, and a view over every other roof downtown |
| West Third Street tower (`osm-1120921408`) | 216 m | 4,630 m² | Second. A wide deck, farther from Congress Avenue |
| The Independent (`124279`) | 210 m | 3,660 m² | Third. A fine view west, but at the edge of downtown and below its own crown |

The price is height: it takes the Grackle over a minute to sink to the street, and about a minute to climb home.

## On the roof

- The painted circle is 13.5 m across. The aircraft faces 117°, off the roof between the towers of Congress Avenue. Nothing stands ahead of it.
- The charger, its cells and a generator stand to the left, a bench, a wind sock and a supply crate to the right. The generator is the pad's own, so it works after the grid fails.
- The stairhouse stands behind the point where the lobby's roof door lets a visitor out. A lit walk leads from there to the circle.
- Everything is solid to walkers, rounds and rotors (`roostVolumes`). The kerb round the edge is only drawn: a BASE jumper steps over it.
- Lamps are painted, not lights. An additive wash on the deck comes up after dark. The number of lights in the scene never changes.

Walkers keep the building's roof state instead of the general one for a roof reached by air. A pilot who lands here can therefore take the stair down.

## Older saves

`roostRevision` marks saves made since the move. In an older save, a Grackle standing intact within 4 m of its former place beside the Long Center moves here with its battery, belts, kits and damage as they were, and a crate appears beside the pad. One that has been flown elsewhere stays where it is. Recovery crews always deliver to the Roost.
