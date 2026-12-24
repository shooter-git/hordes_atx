# Street widths and medians

The map gave each street the width of its class: 16 m for an arterial, 11 m for a side street. `pipeline/street_widths.py` measures them against the City of Austin's impervious cover survey, drawn from its aerials of early 2025, and writes `src/data/streetWidths.json`.

## Measured

- Kerb to kerb width and the line through the middle of 857 streets, from cuts every 6 m clear of the junctions. 75 km change by more than 1 m, 50 km by more than 2 m and 21 km by more than 5 m.
- The outlines of 171 medians, of which 123 are drawn. The rest lie in streets with a plan of their own.

Where two records share one sheet of asphalt, each takes a share by its number of lanes.

## Kept

- The ends of every street, so junctions, signals and crossings are found where they were.
- Streets fitted by hand, bridges and Interstate 35.
- Seven streets where the measured width would run into a building the game has.
- Three divided streets with a single record in the map: Cesar Chavez west of the First Street Bridge, East 16th and a piece of Sandra Muraida Way.
- `world.json` and the simulation's streets. Only what is drawn changes, with the kerbs, lamps, street trees and paint that follow it. Trunks and lamp posts stop a runner where they are drawn, the same for both players of a shared run.

## Worked out

The survey has outlines, not surfaces. A median more than about 1.7 m wide is taken to be grass, a narrower one paved, all with a kerb 0.2 m high. Trees in medians belong to a later piece.
