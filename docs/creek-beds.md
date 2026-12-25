# The beds of the creeks

The game's ground has a point every 10 m, too coarse for a creek. Waller Creek and Shoal Creek lay on the grass as flat teal ribbons, and West Bouldin Creek was not there at all. All three now run in beds with real banks, 8.7 km in all, and can be waded from bank to bank.

- `src/creekBeds.ts` holds how far the ground lies above or below the 10 m terrain, on a 2.5 m grid, and the course, level and width of the water. The data is `src/data/creekBeds.json`, 71 KB of the download.
- `src/creekWater.ts` draws the water. It uses the lake's waves, in the olive green of the creeks.
- `pipeline/creek_beds.py` makes the data, from what `bench/creek-ground.mjs` writes down of the game's own ground.
- `bench/creek-clear.ts` then measures how high each bridge stands above the new bed.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| USGS lidar, public domain | January 2017 | The shape of the bed and banks, a return every half metre |
| [City of Austin two-foot contours](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/ELEVATION_contours_2021/FeatureServer/0), published by the City | March 2021 | Wherever the ground had changed by more than 0.8 m since 2017 |
| © OpenStreetMap contributors, ODbL | December 2026 | The line of West Bouldin Creek |

Under bridges neither survey sees the ground. There the bed runs straight on between the two open ends.

Away from streets, walls and the lake, the ground within 14 m of the creeks used to be a median of 1.0 m off these surveys. Now nine tenths of it is within 0.2 m. That shows the cut follows its sources, not that the sources are right today.

## How it fits the rest

- **One ground for all.** Walkers, cars, the infected, the drawn land, paths and trunks all read the same values, so nothing floats or sinks.
- **Streets stay as they were.** The land eases off to a street, a wall or the finer sheet beside Interstate 35. Fill is never added under a bridge.
- **Every bridge is open.** All [30 creek bridges](creek-streets.md) have between 2.5 and 7.4 m below them.
- **No trunk stands in the water.** Trees that did are left out, both drawn and as obstacles.
- **Older saves** have everything beside a creek set down on the new ground once, when they are loaded.

`tests/creek-beds.test.ts` checks all of this, and wades down the stream under every bridge that lies inside the edge of play.

## Not exact

- The width and the level of the water are estimates: 0.16 m above the lowest ground, as wide as the bed is there. The creeks are drawn as on a dry day. The water is only drawn and does not slow anyone.
- **Waller Creek south of Fourth Street is out of date.** Its banks were rebuilt for [The Confluence](https://www.austintexas.gov/watershed-protection/news/waterloo-greenway-phase-ii-grand-opening-celebration), which opened on 6 June 2026, after both surveys. The bed there is the one of 2021 until that park gets a piece of its own.
- A web search found no other bank rebuilt on these stretches since 2021, which is no proof that there is none.
- Banks are grass. The limestone ledges and concrete walls of the real ones are not there yet.
- In Waterloo Park the ground follows the park's own plan, which is newer than both surveys.

## Still open

- East Second Street is mapped across Waller Creek, where today there is only a hotel's drive, and dams the stream.
- West Fifteenth crosses Shoal Creek and North Lamar on a viaduct that is still missing.
- The ponds of Butler Park and at the Lamar loop.
- The lake's north bank turns in steps of 5 to 10 m in places.
