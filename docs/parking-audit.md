# Parking structures in the play area

[Parking audit](parking-audit.csv) lists 115 game building IDs with evidence of structured parking. The table counts footprints. Some sites span several footprints and several garages can share one outline. The records identify modeling targets. They do not establish stall counts, exact interior plans, public access or the state of construction today.

| Form | IDs | Evidence and limits |
| --- | ---: | --- |
| standalone | 18 | Parking occupies most of the outline. |
| mixed | 74 | Parking is part of a site or shares a footprint with other uses. This includes covered ground floors and cases where the vertical arrangement is uncertain. |
| underground | 17 | There is evidence of below-grade parking. |
| both | 6 | The sources indicate both upper and lower parking levels. |

## Reading a record

Join `building_id` to the playable rows of the [building register](buildings.csv). The site label uses the nearest street and ID when no name was established. A street in a label need not face the actual drive.

- **way** identifies an OpenStreetMap garage polygon. The selected game footprint covers the largest share of that polygon. Every selected polygon has at least 88% coverage. Small polygons inside a larger block identify only that portion.
- **deck** and **underground** identify mapped multi-storey and underground nodes. Most are inside or within 1.6 m of the associated footprint. The Quincy and Texas Law Center have offsets of 2.2 and 6.9 m respectively and additional published support.
- **entry** marks a parking entrance. A generic entrance can serve an open lot. [Four unresolved records](parking-candidates.csv) are kept separate, including a smaller Rainey wing mapped as part of the same complex as 548152.
- **register**, **survey** and **model** point to existing game building notes, linked exterior studies and modeled garage features respectively. **publication** gives additional project, agency, trade or parking references. **driveway** records the City drive on San Antonio beside the covered parking under the Posada del Rey court.

The Seaholm entrances at 125542 and 216451 serve a shared underground system. The LINE hotel and annex, 462758 and 507616, share a parking wing. Keep the P6 terrace above the remaining parking. Surface lots, carports, open parking shelters, former garages such as 507138, the cleared 415 Lavaca site and the Mulva Hall worksite are excluded.

## Sources and attribution

The [City of Austin survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/0) provides the base building outlines. Supplementary IDs prefixed with `osm-` reference OpenStreetMap ways. The map evidence comes from the north, towers, east-sixth, west-sixth, train and Long Center extracts used in the [pipeline](../pipeline/sources.json) and [Long Center survey](../pipeline/long_center.py).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The four map reference columns contain space-separated numeric IDs. Open a `parking_ways` ID as a [way](https://www.openstreetmap.org/way/153385795) and a node ID as a [node](https://www.openstreetmap.org/node/7524724630) by substituting the ID in the link.

## Playable coverage

Zoom in on the district map and select a blue P for a route to a driveway. Each site uses a continuous walk from street to deck. The [county garage](garage.md) keeps all four openings and its roof walk. The remaining 114 records each have one playable entrance. Together they add 495 parking levels. Vehicles remain outside. The deployed layouts represent playable sections of the buildings. They cannot establish that two adjacent garage records connect, that every level was modeled or that a particular entrance is publicly accessible.

[Layout data](../src/data/parkingSites.json) covers 111 fits. A reference beginning with d identifies a City driveway, n an OpenStreetMap node. There are 56 driveway fits, 21 node fits and 34 inferred approaches marked fit. The remaining three [hand fits](../src/parkingSites.ts) use [West Sixth](guadalupe-sixth.md), [Seven](rio.md) and [Posada](nueces.md) geometry. The podium at Sixth and Guadalupe uses [14 parking levels](https://jedunn.com/projects/sixth-and-guadalupe/). Other floor counts and interior arrangements are generally inferred. Underground sections descend from grade. Each has a single playable lower level.

The fit uses straight outline edges with space for an interior rectangle at least 14 m wide and 20 m deep. Candidate entrances use nearby parking nodes and City driveway intersections before testing regular offsets along the available frontage. The fit penalizes obstructions, wet ground, excessive slope and proximity to another door. Manual inspection adjusted five approaches and moved the Austin Proper entry away from a steep crossfall. Structural piers, colored bands, striping, lamps, and ramp arrangements are original game details.

Run `node bench/parking-gates.mjs` to walk all 118 thresholds and compare them with the streamed geometry. Optional building IDs restrict the sweep. Run `node bench/parking-views.mjs` after the production build for fixed exterior and interior cameras. These views isolate architecture, so they hide all actors. The unit tests check occupancy, traversal, weapon fire, pursuit, steps and reloading.
