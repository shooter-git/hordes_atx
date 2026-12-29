# Congress, the county block and the university

The map extends through Monroe Street on South Congress. This adds 0.310 km² of playable land and 563 exterior rings to the detailed export. The outer database correspondingly loses 563 rings. The ODbL attribution and map inputs are in [credits](../CREDITS.md) and the [source register](../pipeline/sources.json).

## Road elevation

The City street centerline from 11th to Monroe is 2,890.52 m long. The game samples USGS 3DEP on a 10 m grid, rounded to decimetres. The following are interpolated model heights in metres above the lake datum. Approximate names identify successive street nodes.

| Station | Elevation |
|---|---:|
| 11th | 26.96 |
| 8th | 22.51 |
| 6th | 19.64 |
| 1st | 13.19 |
| Congress bridge deck | 13.10 |
| Barton Springs | 9.08 |
| Riverside | 6.70 |
| Nellie | 20.76 |
| James | 21.45 |
| Gibson | 27.49 |
| Elizabeth | 32.87 |
| Monroe | 35.84 |

The previous bridge ran at a constant elevation to Barton Springs with a 19.8% grade immediately beyond. The revised deck ends 95 m earlier on dry land near the 13 m contour. The road descends to meet the raster. An independent sample against the raw raster at roughly one metre intervals found mean absolute differences of 0.093 m north of the bridge, 0.409 m in the approach blend, 0.050 m from Barton Springs to Riverside and 0.092 m on the climb to Monroe. The raw raster is an input to the model. These differences measure processing effects only.

The south-shore trail follows City paths. An artificial shelf beneath the two-metre-high deck prevents steep terrain triangles from covering the trail. The render keeps 10 m terrain triangles under those sections at distance. Where paths and elevated traffic overlap, movement chooses the nearest deck to the actor's previous height. Positions initialized without a height still prefer the road. The shelf, deck thickness, pier spacing and grading are game approximations.

## Site records

The exterior register retains each City outline and its original height field. Roof subdivisions do not create new indoor levels. At Seventh, ground collisions use the [recessed walls, awning posts and stone piers](seventh.md). Building numbers identify source records. Commercial names below identify places for review only. Sign lettering is fictional. The game excludes reference photography.

* **651841, 700 block of Congress Avenue.** From north to south, OSM ways 328526440 v7, 328526455 v4, 328526454 v7, 328526439 v3 and 328526453 v11. The northern tower uses the tagged height 105.461 m and [31 floors](https://assets.hyatt.com/content/dam/hyatt/hyattdam/documents/2022/07/14/1455/Hyatt-Centric-Congress-Avenue-Austin-Fact-Sheet-English.pdf). The Paramount uses the tagged 19.2024 m. The southern hotel uses the 57.88 m City block maximum. The State and 709 use provisional 12.2 and 9.2 m masses. References include the [State Theatre report](https://services.austintexas.gov/edims/document.cfm?id=420373), [Library of Congress photograph](https://www.loc.gov/item/2014632497/), [Paramount restoration](https://www.austintheatre.org/about/the-paramount-blade/) and [Texas Historical Commission survey](https://www.thc.texas.gov/public/upload/preserve/survey/highway/App%20B%20Survey%20forms%20pp201-300.pdf#page=28).
* **677681, county offices, jail and courthouse.** The western, central and eastern masses use the City perimeter with internal seams informed by OSM ways 516187623 v3, 516187642 v2 and 516187643 v5. The [county survey](#county-block) places the tallest section on the west side and lowers the playable landing to the central roof. The [Texas Historical Commission](https://thc.texas.gov/sites/default/files/2024-07/THC_Quarterly_Architecture_July2024.pdf#page=41) and [county archives](https://traviscountyhistory.org/the-courthouse/) inform the stepped limestone facade. See the [building register](../ACCURACY.md) for the separate garage.
* **484073 and 507047, South Congress at Elizabeth.** OSM ways 312337837 v3 and 312337838 v3, with nodes 2676032286 v3 and 2676032290 v3. The [operator's site](https://homeslicepizza.com/location/south-congress/) and [2026 South Congress guide](https://static.spacecrafted.com/d040f8afb48144a5bebba9e7217f85ce/r/cb21817008c240789eaaa68de8a591bf/1/2026_SoCo_Digital_Guide_FINAL.pdf#page=14) informed the frontage studies. The 5.19 and 6.55 m figures are City maxima. Awning depths, lamps and seating are estimates.
* **714471 and 732528, South Mall.** Six halls follow the City courts and OSM ways 150732420 through 150732425. The [campus tour](https://www.virtually-anywhere.net/tours/utexas/campus/vtour/index.html) describes the tree-lined lawn and roof colors. Story counts are taken from OSM. The tagged heights are 20 m except for Rainey at 16 m. Calhoun has no numeric height and uses 20 m as a proxy. Tile pitches are estimates. The [Smithsonian record](https://www.si.edu/object/siris_ari_21827) informed the palette at Littlefield Fountain. The sculptural group is an original interpretation. OSM ways 201514442 v5, 31961471 v14 and 1266812900 v2 supply the basin, Main Mall and South Mall lawn. The basin blocks walkers and vehicles.
* **Capitol and campus paths.** The pinned north extract supplies 325 clipped pieces of 320 public ways. Generated records retain the way ID and version, with no user metadata. The Capitol water features use nodes 2167146210 and 2167146219. Other landscaping, monument forms, path widths, steps, gate placement and ornamental paving still need visual comparison.

Run the pipeline in [build order](../pipeline/README.md). The automated checks in [congress.test.ts](../tests/congress.test.ts) cover the split areas and cap triangulation, road grade, collision clearance, terrain under the boardwalk and the two levels under I-35. These checks do not certify visual accuracy, individual finishes or current street conditions.

## Capitol Extension and the north garden

The [State Preservation Board architecture gallery](https://tspb.texas.gov/prop/tc/tc-architecture/index.html) gives the open-air rotunda a diameter of 60 feet (18.288 m). The [grounds tour](https://www.tspb.texas.gov/plan/brochures/doc/in_print/grounds/grounds_brochure.pdf#page=4) describes the granite paving, flower garden, skylights and four stair buildings. The [Texas Capitol Complex guide](https://ftp.txdot.gov/pub/txdot-info/library/pubs/travel/capitol-complex.pdf#page=5) describes the two visible levels. The [north entrance restoration notes](https://tspb.texas.gov/prop/projects/index.html) and OSM roof 952130555 v5 informed the portico. The column spacing, pediment, panes, trim and planting are estimates. No reference imagery ships with the model.

The bounds of OSM way 649213699 v3 center on (10.625, −132.625) in game coordinates. Railing 1131088151 v2 follows the same plan. The original coordinates remain in the garden data. The circular model uses (10.06, −132.18), an estimate from the drain and rail returns in [USGS tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7). The star and letters follow the motif in the State Preservation Board gallery. Their dimensions, the intermediate trim, glazing and columns are estimates.

The [2017 observations](court-survey.json) use heights above the model lake reference of 130.4204 m NAVD88. The earlier 10 m terrain grid smoothed the deep opening into a shallow bowl. The new floor rises about 1.79 cm per metre out from the central drain. The gallery has an open space beneath it.

| Surface | Distance from center | Returns | Median | Model |
| --- | ---: | ---: | ---: | ---: |
| Lower floor | 0–6.6 m | 558 | 25.60 m | 25.518 m plus the radial slope |
| Intermediate gallery | 7.5–8.8 m | 244 | 29.96 m | 29.96 m |
| Upper walk | 11–12 m | 296 | 37.26 m | 37.246 m |

The model was fitted and checked against the same observations. These residuals describe agreement with the historical flight. The survey does not establish exact present-day elevations or finishes. The two terrain resolutions both leave the same six 10 m grid squares for the separate court mesh. The player can walk around the stone rim. The lower court, underground offices and skylights remain scenery.

* The two axial skylights follow OSM 269078410 v2 and 93135773 v3 with a 2 m nominal peak.
* The western rows from north to south use 269078415 v1, 269078411 v2 and 269078413 v1, paired with City records 549696, 676189 and 633420.
* The eastern rows use 93135761 v1, 93135675 v3 and 93135618 v6, paired with City records 588778, 590681 and 732333. The six lateral glass areas are inset from their source polygons to leave space for the City outlines and paths. The lateral ridge and framing rise about 1.58 m, an estimate.
* The 11 local paving adjustments in the garden export preserve the original path points in `p` and the rendered locations in `paving`. The visible strips follow these alternate points to pass the pavilion walls. The alternate positions are artistic corrections for the collision envelope. They are unsuitable as measurements of actual path positions.

## Capitol Square and the Great Walk

The [State Preservation Board](https://tspb.texas.gov/prop/tcg/tcg/grounds.html) describes the restored south grounds and the later north extension. Its archived [Trail of Trees](https://tspb.texas.gov/plan/brochures/doc/out_of_print/trees_brochure/trees_brochure.pdf) identifies live oaks along a checkerboard walk. The game follows all nine points of [OSM way 25795452](https://www.openstreetmap.org/way/25795452) version 15. The earlier curved overlay and the straight generic strip both gave way to a single paved path. The centerline spans 162.98 m and descends about 8.89 m. The light standards and the exact colors are interpretations.

The paving, its kerbs and its seats follow the City's aerials of 2015 to 2025 ([ImageServer](https://maps.austintexas.gov/gis/Image/AerialMosaics)), straightened along the mapped line:

* The kerbs are 7.76 m apart from middle to middle in the 2023 flight, which leaves the 25 feet given on the [marker by the walk](https://www.hmdb.org/m.asp?m=96239) between them. They are pale limestone with a rounded top. The height of 11 cm above the paving is judged from the marker's photographs.
* Pale squares stand on their points among darker ones, 1.0 m from point to point (2019 and 2023). The State Preservation Board calls the pattern black and white diamonds. Before the drive at the Capitol the squares are 1.52 m wide and lie straight, five across.
* The white line of the kerb runs on across the paths that come in. The game lays it level there.
* Four bands of limestone cross the walk above 11th Street. The aerials do not show whether they are steps, so they lie level.
* OpenStreetMap has six pairs of seats, mapped by hand and up to 1.2 m out across the walk. Trees hide most of them. The fourth pair shows in 2023, and its western seat in 2017 to 2025: both have their backs to the kerbs, straight across from one another, 83.3 m from the drive. All six pairs and the four bins stand that way in the game (`pipeline/furniture.mjs --turn`). The other five keep the mapped distance along the walk.
* The aerials show the whole walk about 1 m west of the mapped line. The game keeps the mapped line, which the monuments, paths and trees around it share.

The site uses [Capitol Square](https://www.openstreetmap.org/relation/13105661) outer way 974459674 minus building 25758443. The [planting register](../src/data/square.json) contains local east, south, canopy height estimate, branch spread and source node. Zero in the last field identifies a peak estimated from USGS vegetation returns. The 2017 tile is the same one used for the rotunda. The imagery in the State Preservation Board references remains with the publisher.

* 198 OSM tree nodes fall within the site. The model uses 173 with supporting returns and enough space. Existing City positions take priority. A 4 m separation reduces duplicates and also accounts for nearby City trees just beyond the boundary.
* From the remaining isolated vegetation peaks, 80 additional locations pass the spacing and clearance filters. The canopy height estimate uses the 96th percentile within 4 m, relative to the game terrain. Peaks may belong to the same tree. Crown widths and species are approximate.
* 18 City trees remain after the road, path and building checks. Three other City entries are hidden here. The source features remain in the City table. This pass replaces 190 decorative positions on the south lawn.

The comparison measures one-metre cells with class 5 observations at least 5 m above local ground. Each column counts cells within 10 m of a modeled trunk. These are coverage indicators, not individual tree identifications. The Lady Bird Johnson garden (way 269074930) is part of the north area.

| Region | Survey cells | Earlier build | Current build |
| --- | ---: | ---: | ---: |
| North | 12,149 | 1,097 | 11,225 |
| South | 23,131 | 12,667 | 20,633 |
| Entire square | 35,280 | 13,764 | 31,858 |
| Flower garden | 1,102 | 0 | 1,070 |

The square's monuments have [their own page](monuments.md).

## County block

Record 677681 covers several buildings. The City gives the lowest base as 497.25 ft and the maximum elevation as 703.22 ft. Subtracting these gives 205.97 ft, or 62.78 m. The previous game placed that entire rise above the middle of the block, where the ground is about 8.37 m higher than the low end. Its highest roof reached 92.29 m above lake level.

The western tower now has two offset barrel roofs. The [public exterior photograph](https://www.tcsheriff.org/inmate-jail-info/jail-info/facilities) is a color and form reference. Each roof uses a circular profile of approximately 9 m radius. The [2017 USGS observations](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7) place the highest building return at 83.89 m. The City maximum converts to 83.92 m and the model reaches 83.63 m including roof seams. On the east side, the historic courthouse steps down from its upper slab to two lower wings. Colors and window layouts are artistic estimates. The interiors are fictional.

The [surface comparison](county-survey.csv) uses 32,951 paired half-metre cells inside a one-metre setback from the perimeter. Both game meshes include the landing. Missing building returns are excluded. The median absolute difference fell from 15.95 m to 0.06 m. The 90th percentile fell from 50.71 m to 1.22 m with the [open yard and plaza revision](county.md). A few edge cells differ by more than 50 m. This comparison uses the same flight used for the roof fit. The 5,555 ground samples around the perimeter have a 0.26 m median absolute difference. These observations predate 2026.

The older playable landing floated above the revised central mass. Loading an older save moves a player at that former height vertically to the revised game landing. The horizontal position, other rooftop players and interior state stay unchanged.
