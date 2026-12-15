# Reviewing the map one block at a time

[Building groups](blocks.csv) and [street profiles](grades.csv) are linked by the zero-based street segment number in the exported map. The building IDs link to the [building sheets](buildings.csv), [lidar measurements](flight.csv) and [accuracy register](../ACCURACY.md). Each primary building belongs to one group. The more distant [silhouettes](skyline.csv) remain a separate review.

## How to read the index

The City street graph encloses 326 areas containing primary buildings. Open edges and bridges require special care. Where the street graph leaves a gap, the index groups buildings by the closest section of street and marks each group `open-`. There are 260 such groups. A closed outline is a review unit, not a legal property boundary. Trails and bridge decks are excluded from polygonization. Dead ends, plazas, ramps and omitted service drives can leave multiple physical blocks in one group. The index assigns a point inside each footprint, preserving concave buildings. Numbers are specific to this export.

For each group, check the address divisions and all walls, then the sidewalk, curb, travel lanes, crossings, signs, trees, lighting and seating. Compare northbound, southbound and side-street views at both detail levels. Record actual evidence of construction separately from development plans. An exterior can have a measured roof while doors, finishes or the current use remain unresolved.

| Group | Current work | Outstanding review |
| --- | --- | --- |
| 0264 | [900 and the nine historic fronts](ninth-west.md), [Colorado and the two low courtyard structures](colorado.md) | North return, alley fittings and exact colors. The small roofs have no usable class 6 observations. |
| 0274 | [901 through 919](ninth-east.md), [Millett Opera House and garage](brazos.md), [studio and annex](station.md) | Current repairs, secondary wall finishes and utility structures. |
| 0256 | [1001 and 1005](tenth.md), [Greer and outbuilding](greer.md), [East Tenth](tenth-east.md) | Verify service connections, present equipment and secondary facades. |
| 0244 | [Old Bakery](tenth.md), plaza, bus stop, service drive, parking, [Lavaca row](lavaca-row.md) and [four garden outlines](west-yard.md) | The exported graph extends west to Lavaca. Carriage house finishes, exact greenhouse placement, tree positions and paving remain estimates. |
| 0284 | [West of Congress](eighth.md), Municipal Building and the passage to Ninth | Entrance headroom and courtyard details. |
| 0289 | [Five historic frontages](eighth.md), 823 and [Brazos Place](brazos-place.md) | Present state of 809 and rear openings. |
| 0304 | [Norwood](norwood.md), Motoramp and [the theatre-side shops](seventh.md) | Ornament and parking entrances. |
| 0310 | [Theatres](avenue.md), [Perry-Brooks](perry-brooks.md) and garage | Hotel work after the historical survey. |

The [Eighth Street review](eighth.md) includes the four groups above. The [transit register](transit.md) lists the agency’s counts for benches, shelters, bike racks and bins throughout the visible map.

## Street grades and clearances

The [2017 flight](setbacks.md) provides historical ground samples. The street profile takes a sample every five metres or less, including both endpoints. It compares the simulation's walking surface at the source centerline with the median of at least four half-metre class 2 cells within 1.25 m. Missing observations stay blank. It excludes 47 bridge records from the ground comparison. Ramps, lower roads under bridges and post-flight construction require individual interpretation. A large gap does not by itself justify moving the road.

The local correction for 18 segments between Colorado and Brazos uses a four-metre grid. Each valid grid station uses at least eight ground cells within 1.8 m. The correction rejects wall-like discontinuities and blends into the surrounding terrain. The renderer and simulation share the same heights. Median absolute differences for West Tenth fell from 0.129 to 0.039 m and for Congress north of Ninth from 0.081 to 0.029 m. These are fits to the same survey. The comparison excludes paint, curb and paving thickness.

[City centerlines](https://maps.austintexas.gov/arcgis/rest/services/Shared/Property/MapServer/1) give the network. The display alignment at Tenth and Eleventh moves east toward the observed gap between the tree rows. Nine of the ten rejected trunks along the two west-side rows now clear the roadway. The shifted intersections retain the original City signal IDs. The source network and saved coordinates are unchanged.

* Ninth uses three eastbound lanes following [West Ninth](https://www.openstreetmap.org/way/655501854) and [East Ninth](https://www.openstreetmap.org/way/15383474). [West Tenth](https://www.openstreetmap.org/way/15384832) and [East Tenth](https://www.openstreetmap.org/way/204964690) use two westbound lanes. The current one-way treatment is separate from proposed conversions.
* Eleventh has four lanes and bicycle markings. The central span is estimated at 20.5 m from historical drainage lows and the [western](https://www.openstreetmap.org/way/15410418) and [eastern](https://www.openstreetmap.org/way/15386128) street records. [West of Colorado](https://www.openstreetmap.org/way/30756757) the narrower section omits curb parking. The [next eastern block](https://www.openstreetmap.org/way/204998672) retains the wider profile. The Ninth and Tenth lane groups have separate edge lines. Widths, curb ramps and paint patterns remain estimates.
* [Congress cycle tracks](congress-lanes.md) use white posts and buffered striping. The [City project page](https://www.austintexas.gov/transportation-public-works/congress-avenue) distinguishes the northern street from the proposed plaza. The avenue remains open to vehicles here.

## Signs, seating and lighting

[City roadway sign assets](https://catalog.data.gov/dataset/roadway-sign-assets) are still under quality review. The bounded December 2026 query returned 39,104 records. The importer retains only active, quality-checked entries without a removal date. It accepts five regulatory types plus names corroborated by a nearby exported road. The game groups the resulting 4,471 panels at 3,770 candidate locations and filters for road, building, tree, lamp and water clearance. The street profile test retained 2,760 panels at 2,345 locations. No free-form messages or maintenance data are exported. Individual heights, green street blades, support styles and the rotation to the nearest road direction are estimates. Co-located signs may actually share a signal post.

The [existing fixtures on page 114](https://downtownaustin.com/wp-content/uploads/2022/04/Congress-Avenue-Urban-Design-Initiative-Vision-Plan-2022.pdf#page=114) inform the dark green poles. The banners carry original river and skyline graphics. Their positions and the fixture spacing are illustrative. The [Old Bakery rental photos](https://www.austintexas.gov/old-bakery/rentals) inform the movable red tables and chairs. The [bus platform](https://www.openstreetmap.org/node/3218108790), [bench](https://www.openstreetmap.org/node/3218108789), [bin](https://www.openstreetmap.org/node/3218108788) and [two](https://www.openstreetmap.org/node/11601239003) [racks](https://www.openstreetmap.org/node/11724873095) use mapped positions. The furnishings are scenery. Their exact material and arrangement remain uncertain.

## Mapped street fixtures and vegetation

The [furniture importer](../pipeline/furniture.mjs) merges point observations from the five pinned OpenStreetMap extracts for the north, towers, railway, East Sixth and West Sixth. Their coverage is incomplete. The samples contain 227 benches, 145 bins, 185 bicycle parking sites, 224 street lamps and 1,883 trees before exclusions. Dedicated Bakery fixtures are modeled separately. Additional objects use their mapped positions, rounded to 0.1 m. Unsupported equipment types, private and indoor tags, occupied locations, bridge surfaces, the lake and steep or obstructed placements are filtered. The script also excludes narrow walking corridors and reserves the locations of the existing tree, sign and street lighting layers. Filtering can omit valid locations when these surveys disagree.

The result is 117 benches, 82 bins, 84 single bike stands, 74 pedestrian lights and 865 additional tree locations after the Eighth Street overlap check. Benches preserve material, backrest and orientation where recorded. Unspecified backs and finishes default to green metal with a backrest. Most benches face a nearby path or road. Seat width, fixture design and pole height are estimates. The pedestrian fixtures have individual light pools in the nighttime texture. These objects are visual scenery. A marked rack does not establish an exact count of stands.

An additional 16 [Lavaca canopy peaks](../pipeline/lavaca_trees.py) use the historical class 5 data from USGS tile 3097433c1. The fit takes smoothed local maxima relative to nearby class 2 ground. The crowns range from 5.2 to 15.7 m in estimated height. Peaks are a proxy for tree locations and can merge adjacent trees or split a single tree. Trunk position, pruning, species, new plantings and removals need field confirmation. The current light maps include the added canopies.

## Rear access and parking

The [western alley](https://www.openstreetmap.org/way/818448574), [eastern alley](https://www.openstreetmap.org/way/818449052), [east-west alley](https://www.openstreetmap.org/way/1042538995), [Colorado service drive](https://www.openstreetmap.org/way/27398035) and [curved continuation](https://www.openstreetmap.org/way/134566740) follow mapped centerlines. The [west lot](https://www.openstreetmap.org/way/1317011691) and [east lot](https://www.openstreetmap.org/way/1316929336) use the mapped perimeters. The importer lists all ten original lane and lot ways and three additional Colorado segments with versions. Surface widths and stall stripes are estimates. No new vehicle routing is implied. Map references are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

## Reproduction

With the pinned local inputs, run `python pipeline/avenue_grade.py`, `python pipeline/service_lanes.py` and `python pipeline/signs.py` before rebuilding the roof comparison. Run `python pipeline/lavaca_trees.py` then `node --import tsx pipeline/furniture.mjs` before baking lighting and reflections. Re-run the latter with `--check` to check reproducibility. Run `python pipeline/block_scan.py --check` to compare the index and profiles. Run `node bench/congress.mjs` and `node bench/block.mjs` after building to inspect the same corners and returns in daylight and darkness. The cameras test a static street scene. They cannot certify current construction, mobile frame rate or final playthrough quality.
