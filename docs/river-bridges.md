# Lady Bird Lake crossings

## Where the dimensions come from

The [TxDOT bridge inventory](https://services.arcgis.com/KTcxiTD9dsQw4r7Z/ArcGIS/rest/services/TxDOT_Bridges_SNBI/FeatureServer/0) supplies total length, outside width, curb-to-curb width and sidewalk widths in feet. The [National Bridge Inventory](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Bridge_Inventory/FeatureServer/0) gives independent units and the number of main and approach spans. Both describe the same structures. Run `python3 pipeline/bridge_inventory.py` to compare the public fields with the [recorded values](../pipeline/sources.json).

| Crossing | Structure ID | Length (ft) | Outside width (ft) | Between curbs (ft) | Walk per side (ft) | Spans |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Lamar | 142270011312065 | 659 | 51 | 41.2 | 3.5 | 6 |
| South First / Drake | 142270B00003017 | 812 | 101 | 77 | 10 | 6 + 1 approach |
| Congress | 142270B00425007 | 954 | 81.2 | 60 | 9.4 | 8 |

Approaches extend past the ends of each structure. Rail footprints, curb faces and edge beams share the space outside the roadway. The numbers above describe the inventory sections. Clear space in the game varies with modeled rail thickness, overlooks and tapers.

## Shape and grades

* **Lamar** uses paired open arches. See the [National Register documentation](https://atlas.thc.texas.gov/NR/pdfs/94000678/94000678.pdf#page=9) and [street-level view of the north arch](https://commons.wikimedia.org/wiki/File:West_Cesar_Chavez_Street_under_Lamar_Boulevard_Bridge,_Austin,_Texas.jpg). The road below the north arch and the trails use a separate surface.
* **South First** uses the [split-level survey](drake.md). The pier spacing is estimated within the inventory limits. The [2016 photograph](https://commons.wikimedia.org/wiki/File:1st_Street_Bridge_Austin.JPG) records historical conditions. The Drake Bridge Commons concept is excluded.
* **Congress** uses an [arch and pier reference](https://commons.wikimedia.org/wiki/File:CongressAveBridge-Jul2010.JPG) and a [structural history](https://historicbridges.org/bridges/browser/?bridgebrowser=texas/congressbridge/). The lane layout follows the [City cycling changes](https://services.austintexas.gov/edims/document.cfm?id=342802) and [mapped road](https://www.openstreetmap.org/way/15377301). Four through motor lanes and two cycle lanes are modeled. The older six-lane count alone cannot establish current striping.

The [road sections](../src/riverPlan.ts) use City street geometry and USGS 3DEP 2017 tiles 3097424d2, 3097424d4 and 3097433c3. Elevations are metres above the game's 130.4204 m NAVD88 datum. Points on the crown, gutters, sidewalks and exposed banks constrain the vertical profiles. Ground hidden under decks, rail dimensions, lights, finishes and individual joints remain estimates. A current survey is still needed for a claim of present-day accuracy.

## Pedestrian routes

The [Pfluger study](pfluger.md) covers the main deck and branches. [Five other trail crossings](../src/creekSpans.ts) use separate deck and bank profiles. [Waller Creek](../src/lattice.ts) uses the North, Corgan and Hartman routes from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. See the [June 2026 opening photographs](https://waterloogreenway.org/phase-ii-grand-opening/). These bridges postdate the lidar. Heights come from the approach terrain, with estimates for the internal grades and steelwork.

The [City boardwalk plan](https://services.austintexas.gov/edims/document.cfm?id=171313#page=3) indicates 14-foot main sections and 8-foot connectors. The [completed trail](https://www.austintexas.gov/parks/locations/ann-and-roy-butler-hike-and-bike-trail-and-boardwalk-lady-bird-lake) extends outside the playable area. The game applies the planned widths to corresponding City trail segments. Width exceptions, the boardwalk's vertical profile, overlooks and temporary changes need as-built verification.

## Waller Creek approaches

At North, Corgan and Hartman, both ends now use short terrain transitions across the full walkway width. Bank elevations are fitted to the terrain. They are estimates, as are the abutment details. Tests sample the centre and both sides in both travel directions, every 12.5 cm from the deck to four metres inland.

On East Fourth, the City bikeway line LAB 2305 cuts through footprint 528656. [OpenStreetMap way 1030793338](https://www.openstreetmap.org/way/1030793338/history) version 3 bends north of it. The [game alignment](../src/bikeway.ts) follows that bend with roughly one metre of additional clearance for the path width. The older lidar returns predate the structure. The City footprint remains solid at its registered height. Use, cladding and doors are unconfirmed. © OpenStreetMap contributors, ODbL.

## Checks

Run `node --import tsx --test tests/river-bridges.test.ts tests/bridge-motion.test.ts tests/first-bridge.test.ts tests/landings.test.ts tests/bikeway.test.ts tests/lattice-approaches.test.ts`. The tests check travel, clearance, surface heights, save migration and supports. A successful traversal verifies the game geometry only.

## North bank trail bridge and overlook

The [Trail Conservancy](https://thetrailconservancy.org/projects/trail-bridge-at-congress-avenue/) describes the 14 ft path and east overlook completed in May 2018. The old wooden crossing predates this work. [Freese and Nichols](https://www.freese.com/innovations/a-better-view-of-austins-bats/) reports a 175 ft crossing (53.34 m). [Jay-Reese](https://www.jayreese.net/projects/north-congress-bridge/) documents the four piers, precast panels, galvanized framing, railing and lighting. The [engineer's evening photo](https://www.freese.com/sites/default/files/TFF%20Best%204.jpg) shows warm light below the cap and alternating inclined pickets. No photograph is included in the game.

The [City 2023 planimetrics](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) show the west and east ends as 565668 and 577746, the rounded turnout as 643885 and the connections as 736094 and 533160. The road above hides about 25 m. The fitted middle interpolates the two visible tangents. The two outer edge lengths average 53.64 m, 0.30 m longer than the published length. The exterior edge includes room for railing, and available width varies on the curves. The overlook covers about 46 m². The player can walk out onto it. The road remains on a separate upper level.

Deck elevation is estimated at 3.38 m above the game lake datum. The [City March 2021 contours](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_2/MapServer/0) bracket the approaches near 438–440 ft. The 2017 USGS flight predates the replacement. Its ground returns at the water's edge do not measure the deck. Four pier positions, actual panel joints, lighting falloff, rail dimensions and the covered curve still need as-built checks.

The north paths use USGS 3097433c3 class 2 medians within 0.75 m of City line vertices. The independent check resampled every half metre and at all vertices. Absolute height differences in metres follow below. This checks agreement with historical terrain, including where the approaches have since changed.

| City route index | Samples | Median | 90th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: |
| 1398 upper spur | 231 | 0.006 | 0.023 | 0.035 |
| 1426 switchback | 319 | 0.011 | 0.042 | 0.081 |
| 1455 west approach | 184 | 0.014 | 0.049 | 0.287 |

Separate clearance checks include the fork, the edges at both entrances, the pedestrian deck, the turnout and the onward trail. Run `node --import tsx tests/butler.test.ts` and `node --import tsx tests/river-bridges.test.ts`. After building, `ATX_BUILD_DIR=dist node bench/butler.mjs test-results/butler Medium Low` captures eight day and night pairs per preset.
