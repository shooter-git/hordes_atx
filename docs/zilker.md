# Zilker Park

The ground west of Lamar on the south side of Lady Bird Lake: Barton Springs Road and its shops, the mouth of Barton Creek, Lou Neff Point, the Great Lawn, the polo field and the lake as far as MoPac. It adds 1.4 km² to the edge of play, a 22nd district, and a view of downtown across the grass.

## What is measured

[zilker_fetch.py](../pipeline/zilker_fetch.py) lists every source; their addresses, sizes and digests are under `zilker` in [sources.json](../pipeline/sources.json).

| Part | Source |
| --- | --- |
| Ground, banks, the rock, tree tops, roof heights, bridge decks | [USGS TX Central B1 2017 lidar](https://www.sciencebase.gov/catalog/item/5dcbcdc2e4b06957975eccdb), tiles 3097424d1 and d3 |
| Building outlines, roads, parking, courts, walks, the lake's edge | City of Austin planimetrics and environmental layers |
| Street names and widths, trails, footbridges | City of Austin street and trail layers, © OpenStreetMap contributors |

The ground is a 2.5 m grid. [zilker_check.py](../pipeline/zilker_check.py) reads the packed file as the game does and compares it with every square metre that has four or more ground returns, inside the edge of play and off the lake:

| Ground | Square metres | Mean error (m) | Mean absolute (m) | RMS (m) | 95% within (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Everything in play on land | 681,804 | 0.000 | 0.025 | 0.057 | 0.091 |
| Great Lawn and Lou Neff Road | 101,047 | 0.000 | 0.010 | 0.016 | 0.026 |
| Creek banks, mouth to pool | 148,022 | -0.001 | 0.029 | 0.062 | 0.106 |
| Barton Springs Road shops | 92,872 | 0.002 | 0.033 | 0.089 | 0.111 |
| West of the lawn | 270,515 | 0.001 | 0.024 | 0.045 | 0.084 |

The ground that is drawn is a net of triangles over that grid. It keeps within 0.045 m of it near the camera and 0.65 m from afar. What is walked on is the grid itself. The limestone ledge on the lawn has its own half metre grid.

A sample of 480 of the survey's squares is in [zilker-survey.json](zilker-survey.json) for the tests.

## What is inferred

- **The moonlight tower** stands at its surveyed place, drawn from the same pattern as [the four downtown](moonlight-towers.md). Its height, three-sided lattice, six lamps and the holiday tree's 39 strings follow published descriptions. Brace spacing, guy anchors and the order of the colours are estimates. The game opens in December, so the tree lights at dusk for as long as the grid has power.
- **Barton Springs Road bridge.** Deck height, length and width are measured. The arch, piers and parapet are typical of its age and not surveyed.
- **MoPac and the footbridge beneath it** have measured decks and guessed girders and columns. They are only to be looked at.
- **Street lamps** are spaced as the city's are elsewhere. No survey used here has them.
- **Fronts of buildings** are typical ones on the City's outlines and lidar roof heights. No real business is named.
- **Trees** stand where the lidar has a crown, with its height. Species are not told apart, and the winter-bare ones have leaves.
- **Colours of the ground** are painted from the outlines: mown field, rough grass, shade beneath trees, light walks and asphalt. Limestone shows wherever the slope is too steep for soil.

## What is left out

The gardens, the disc golf baskets and most signs. Barton Springs Pool, the playground, its train and the boat rental came later and have [a document of their own](barton-springs.md).

## How it is built

`public/data/zilker.bin` is one gzip stream of 0.47 MB: heights as second differences, then trees, outlines, buildings and streets. `src/zilker.ts` unpacks it and joins it to the first map, whose own ground, buildings and heights stay as they were. `tests/zilker.test.ts` compares the two.

- The ground (`src/rtin.ts`, `src/parkSheet.ts`, `src/zilkerArt.ts`) comes as 160 m pieces near the camera and one coarse sheet past them. The two share 10 m corners along the old edge.
- Four streets of the first map cross into the park's sheet: Toomey, Butler and Barton Springs Roads west of Lamar, and Lamar itself south of the edge of play. The first map lays a street as a strip of one width along a drawn line, and the park shows the paving as surveyed, so these are drawn from the last junction on with the City's kerbs and OpenStreetMap's middle line (`joins` in `zilker.bin`, `src/seamStreets.ts`). They run 3 to 9 m past the seam and sink there into the picture of the same paving. Lamar runs on along the City's line to z 1802, where the painted band of road in the first map's distant ground takes over, as it does for its other streets. As far as Lamar's kerb the first map's ground is shaded from the park's picture as well, or paving would end in the ten metre steps of the seam. What the simulation knows of these streets is still the first map's. A test fails if a street or walk ends bare at the seam.
- One picture of what covers the ground is painted in the browser from the outlines the first time someone comes near. On a phone it has a quarter of the texels. The shader draws each edge where half a texel is covered. The park's grass fades into the first map's over 44 m, so that the two do not meet in a line.
- Woods in play belong to the city's 240 m cells, so near trees, trunks to bump into and distant groves are the same trees. From downtown they are a few wide blocks, without trunks past 640 m.
- The reeds, rocks and shrubs of the first map's shore are laid out from the first map's own water line (`src/banks.ts`), so they did not move. That shore has a strip of bank between the coarse terrain and the water, drawn with the ground's own material. The park's needs none: its sheet runs on below the water line, and its rocks and rushes stand on it. Rocks and rushes beyond 400 m aren't drawn.
- What the city mends in the first map's streets has to be done before the park divides them (`clearRoads` in `src/clearance.ts`), or it is lost with the park joined. `node bench/city-build.mjs --beside` builds the city with and without the park and names every corner that is no longer where it was. All of them should lie in the park.
- From the park, downtown's own towers are drawn out to 3.2 km, and the haze thins (`src/downtown.ts`, `src/render.ts`).
- The district, its boats, vehicles, supplies and infected are in `src/data/zilker.json`. They are added after everything else, so a save from before the park gains them once and nothing else moves.

## The open spot on the lawn

`balloon` in `src/data/zilker.json` is a place, x -2830 and z 810, with 24 m around it kept clear of infected, vehicles and supplies. The ground varies by 0.14 m over the inner 30 m. The nearest tree's leaves are 65 m away. A yaw of 1.588 looks at the middle of downtown.

## Rebuild

```sh
python3 pipeline/zilker_fetch.py
python pipeline/zilker_scan.py
python pipeline/zilker.py
python pipeline/zilker_check.py
node pipeline/tiles.mjs --skyline
```

`python pipeline/lake_seam.py` was run once on the finished files: it lays the lakebed under the first map's outer posts, where an 80 m bar of land stood in the lake by Austin High School. `pipeline/build.py` now does so itself.

The last step leaves the buildings listed in `pipeline/zilker_taken.json` out of the distant skyline tiles, so that none is drawn twice. Checks and pictures: `node --import tsx --test tests/zilker.test.ts` and `node bench/zilker.mjs dist OUT High`.
