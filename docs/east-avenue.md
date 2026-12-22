# The blocks along Interstate 35

The freeway follows the line of the old East Avenue. This sheet covers the first row on both sides, from the medical tower north of Dean Keeton to the lake, about 150 m either way of the frontage roads. The roadway, ramps and bridges are in [their own study](interstate-35.md), which also says which I-35 this is. Police headquarters, the arena site, Rainey Street, the university blocks and the hill south of the lake have their own sheets.

The world is dated before the Capital Express Central project. Buildings that [TxDOT's project](https://www.txdot.gov/mobility35/projects/capex-central.html) has cleared or will clear are drawn as they stood. No list of cleared addresses was found that could be matched to outlines, so none is marked individually.

## Measured

- **Outlines and heights**: City of Austin 2023 building footprints, unchanged in id and order. 92 first-row buildings past the play boundary came out of the distant skyline meshes and are drawn with the same kit. They have no collision because nobody can reach them.
- **Roofs**: `pipeline/east_avenue.py roofs` fits nested flat levels or pitched wings to the 2017 USGS flight ([Central Texas B1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7)), as for the university blocks. A building newer than the flight takes the City height. Small ones get a gabled roof of the usual pitch, marked `n` in the data.
- **Ground**: `ground` compares the 10 m terrain with class 2 returns. Cells that miss by 0.3 m or more get a 2.5 m correction, up to 5 m, on the banks, terraces and lots. Walkers, zombies and the drawn ground read the same values. It stops at the freeway's own ground sheet, police headquarters and Rainey Street, and fades to nothing where the refined cells end.
- **Retaining walls**: `site` finds narrow steps of 1.15 m or more in the class 2 returns, clear of buildings, roads, the freeway's own ground and Waller Creek. The game draws them as limestone walls with a gravel bed behind, at the surveyed foot and crown, and they block the way. Their stone is inferred.
- **Lots, drives, patios and pools**: City 2023 [impervious cover](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1), cut along the terrain's own triangles.
- **Trees**: crowns in the flight that the City inventory has no row for, clear of walls, roads and walks.
- **Fences, walls, tennis courts, practice fields, billboards, the cemetery and the garden plots**: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The five billboards stand where it maps them.

## Drawn from photographs

- [Freeway from the north, 2019](https://commons.wikimedia.org/wiki/File:Typical_Weekend_Traffic_on_IH_35_Downtown_Austin_2019.jpg): grass banks, billboards beside the stations, the brown hotel tower.
- [Lakeside hotel, 2008](https://commons.wikimedia.org/wiki/File:HolidayInnTownLake-Oct2008.JPG): cream decks and piers, tall glass bays, red-brown crown and terrace.
- [Palm School](https://commons.wikimedia.org/w/index.php?search=Palm+School+Austin+Texas&title=Special:MediaSearch&type=image): cream brick, grouped sashes, flat parapet and a small red hip. Dates from the [school's history](https://waterloogreenway.org/history-of-palm-school/).
- [Ballpark](https://commons.wikimedia.org/w/index.php?search=UFCU+Disch-Falk&title=Special:MediaSearch&type=image): tan arcade, dark roof, turf field, orange scoreboard frame.
- [Tower at Eleventh Street](https://ktgy.com/Work/the-avenir/), by its architects: red brick with cream frames and glass bays over a planted podium. The motel beside it shows in the same picture.
- [Hospital district](https://commons.wikimedia.org/w/index.php?search=Dell+Seton+Medical+Center+Austin&title=Special:MediaSearch&type=image) for pale stone and blue glass.

No photograph, texture or logo ships with the game. No Google imagery was used at any stage.

## Inferred

- Facades of houses, walk-ups, shops and the university yards follow their kind, size and roof.
- The wings and courts of the three large apartment blocks finished after the flight (597125, 656209, 505597).
- Pump islands, canopy colours, stall lines, kerbs, wheel stops, lot lamps, pole signs, shrubs, garden beds, substation equipment and the headstones. Stall rows fit the shape of each lot. Headstones carry no names.
- Business names, prices and all adverts are invented.
- East of about x 450 and south of z 2,700 the saved tiles have no returns. The ground there is the City terrain. The missing tile is named in [the freeway study](interstate-35.md).

## Checks

`tests/east-avenue.test.ts` draws every building near and far, checks that footings reach the ground, that cars fit under the canopies, that the refined ground meets the coarse terrain without gaps, and that posts and trees stand clear of walls.

## Open

- Ordinary houses and shops have the right place, size and roof but typical fronts.
- Chain-link fences are drawn but do not stop anyone, so nobody is penned in.
- The play boundary still runs along the freeway, so most of the east side is seen and not entered.

## Storage

The five data files take 314 KB. Lots are outlines in decimetre steps, triangulated when their cell is built. The 2.5 m ground correction is stored as misses from a median guess, two to a character, and reads back exactly. `python pipeline/east_avenue.py paint` repaints the freeway's banks in the two ground pictures: the City's mapped concrete slopes stay, with clean edges, and the old lanes, lots and medians that showed through the grass are gone. Both pictures came out smaller.
