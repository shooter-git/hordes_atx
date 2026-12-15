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
