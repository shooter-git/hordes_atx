# West Downtown from Rio Grande to Guadalupe

The [street notes](rio-roads.md) cover the climb from Rio Grande, the split on Seventh, the two ends of each cross street and the survey method. [Rio Grande between Sixth and Eighth](rio.md) documents blocks 0271 and 0287. The [building sheet](buildings.csv) lists all volumes, including accessory buildings. Addresses here identify references. No building graphics were copied.

## 0255 • West Eighth to West Ninth

The Texas Historical Commission's West Downtown Austin Historic District registration contains photographs of the individual properties. These are historical observations. The plan uses the City's aerial outlines and the [2017 flight](setbacks.md). Only the rendered roofs have continuous slopes. Shadows and collision use a stepped approximation.

| City record | Reference and interpretation |
| --- | --- |
| 614244, 486659, 698070 | [West Ninth photographs](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=15). A brown duplex, low gray paired bungalows and a pale Foursquare face north. The registration uses 605 for the middle site and [OSM](https://www.openstreetmap.org/way/379166326) uses 607. The match uses its position in the row. |
| 549754, 718307, 700086, 625253 | [Rio Grande photographs](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=32). From the south, the cream Queen Anne with its high porch, the gray Crow-Tenant House, the school and the hipped corner house. The flight cannot establish the precise porch depths or the rear elevations. |
| 550512 | [808 Nueces](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=28) has a long white frame and dark window bands. The modeled east door meets the broad approach on the City paving layer. The photo alone does not establish the doorway. |
| 652313 | [600 West Eighth](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=14). Separate office bays, gridded glazing and two higher areas on the roof. |
| 720074, 550627, 505747, 594575 | The adjoining annex and small shed have roof returns. The other outbuilding and open canopy lack sufficient coverage. Uses, posts and finishes are inferred. |

### Crow-Tenant House at 805 Rio Grande

The [district inventory on page 32](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=32) identifies this 1910 Foursquare. The view from the northwest shows square columns, pale trim against gray siding, an inset doorway and paired upper sash on a projecting bay. The City [landmark list](https://services.austintexas.gov/edims/document.cfm?id=242859#page=31) also matches the house to this address. The model retains City footprint 718307 and uses the western part as a covered porch. Step placement, baluster spacing and the unseen rear openings remain estimates.

Building returns in USGS tile 3097433c1, flight strip 1151, distinguish the porch at 23.50 m, a broad clipped hip at 29.17 m, a shorter rear ridge at 28.55 m and a sloping north shed from about 22.6 to 23.9 m. Heights are in the game’s lake datum. For the same 436 paired half-metre cells, median absolute error fell from 0.735 to 0.070 m and the 90th percentile from 3.93 to 0.23 m. Eight differences exceed one metre. The largest is 6.57 m near the north eave, where a 20.41 m observation has neighbors above 26.6 m. That observation remains in the comparison. No roof opening is established there.

## 0294 • Nueces to San Antonio between Sixth and Seventh

| City record | Reference and interpretation |
| --- | --- |
| 529111, 654552 | [Seventh Street photographs](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=14) distinguish the gray Craftsman bungalow and the tan brick Emma West Flats with stacked galleries. |
| 699602 | [607 Nueces](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=27). Short limestone street front, long ridge and narrow west steps. |
| 503676 | [Posada del Rey](https://austintexascondos.com/buildings/posada-del-rey) and [residential listing](https://www.austinrealestate.com/posada-del-rey.php). Warm stucco, three levels, arched openings and tiled edge. The court, tiled passage and pool are described below. |
| 570832 | [Stratford Arms location photographs](https://www.theraedagroup.com/austin-mentalhealth-location). Paired sash, brick piers, overhanging cornice and chimneys. The number of bays along the returns is estimated. |
| 587877, 655571 | The City combines [512](https://www.openstreetmap.org/way/99868651) and [520 West Sixth](https://www.openstreetmap.org/way/1243589069) beside a [covered patio](https://www.openstreetmap.org/way/1243589074). The roof steps follow older observations. The tenant divisions, glazing and post spacing are estimates. |
| 528471, 652499, 663109, 736574 | Small accessory footprints. No reliable roof sample or confirmed use. |

## 0303 • San Antonio to Guadalupe between Sixth and Seventh

715410 is the [James T Brown House](https://travelphotobase.com/v/USTX/TXT351.HTM). The yellow brick, red door, white columns and dark shutters face Guadalupe. Its pitched roof stands clear of the office stack.

548904 is Sixth and Guadalupe. The old flight predates this tower. [Gensler's photographs](https://www.gensler.com/projects/600-guadalupe-street) and the [contractor's completed project](https://jedunn.com/projects/sixth-and-guadalupe/) show the folded office plan, setback and residential slab above parking. JE Dunn describes 14 parking levels, 19 office floors and 33 residential floors. The game keeps the registered 266.7 m target (875 ft). The contractor gives 865 ft and the [floor and roof listing](https://skyscraperpage.com/b114076/austin/sixth-and-guadalupe) gives 874 ft. The vertical offsets use the latter's floor bands, anchored at the game roof. This difference in published heights remains unresolved.

[TerraFrost's 2024 photograph](https://commons.wikimedia.org/wiki/File:Sixth_and_Guadalupe,_Austin,_TX.jpg) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) shows the residential balcony recess, bright crown, diagonal office face and lower terrace from the north. The review camera uses the published location and an estimated lens. The crown screen, pool dimensions, upper setbacks, planting and interior light pattern are interpretations. Foreground buildings and the construction skyline differ. No reference photograph ships with the game.

## Checks and exclusions

Use `node bench/rio.mjs` after a production build. It records the seventeen street sections in both directions, eleven grade stations per direction and thirty eye-level facade views. The tests in `rio-porches.test.ts` and `nueces.test.ts` compare the two mesh levels with player support. Walkable exterior steps do not imply an accessible interior.

Twenty-six roof records have 29,616 paired cells. The three new buildings, eight small or sparse structures, and Sayers House (48.695% coverage) are excluded. [Per-building results](flight.csv) retain outliers. Seven Apartments has a median absolute difference of 0.13 m and a maximum of 77.05 m, so a small median does not confirm its full outline. The review stays open on all five blocks.

## Inside 505 West Seventh

[Come and Shoot It Photography](https://media.comeandshootitphotography.com/sites/505-w-7th-st-304-austin-tx-78701-14230321) shows the entry, tiled passage, planted court, fencing, fountain and stacked galleries. The 2017 lidar supports the raised court within the City footprint. The [City planimetric survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer) records the pool as 578704, paving as 666774 and 678540, and the drive on the east as 619092. The court sits at 17.14 m above game zero and the parking floor below at 14.02 m. The fountain tiers, railing divisions, furniture, trees and exact garage dimensions are inferred. The West Seventh gate stays open for gameplay.

Run `node bench/inner-courts.mjs` against the built game for the courtyard and Seven views. The [route tests](../tests/inner-courts.test.ts) check both detail levels and sight lines. The basement slab height follows the entrance slope to avoid obstructing the court above.
