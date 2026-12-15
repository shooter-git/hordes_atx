# Pfluger Bridge and the Butler Trail

The model follows six connected routes on the [City trail survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/Transportation_1/MapServer/5). The geometry uses the City trail structures layer pinned in [the source register](../pipeline/sources.json), [OpenStreetMap](https://www.openstreetmap.org/copyright) way connections and the 2017 USGS 3DEP flight. All coordinates and elevations below are metres on the game grid, relative to the lake datum. Widths include railings and vary along a span.

| City feature | Path | Horizontal length | Height profile |
| --- | --- | ---: | --- |
| 1065 | Southwest to the north approach | 317.17 | 8.13 to 10.25 to 6.64 |
| 947 | South fork | 73.38 | 6.70 to 8.89 |
| 1168 | East arm | 43.93 | 9.49 to 10.03 |
| 922 | Cross connection | 17.48 | 9.98 to 10.03 over a 10.05 landing |
| 755 | North spiral | 147.01 | 10.03 to 3.96 |
| 1009 | Stairs | 34.10 | 10.05 to 2.70 |

The 3097424d2 and 3097424d4 returns resolve both y9.95 and y6.58 near the beginning of the turn. Fitting the visible arc gives a 12.30 m radius around (−1473.33, 948.36) and a 3.36 m fall per revolution. The final 46 m are partly obscured. The lower coil follows the same pitch until the measured trail landing. The stair mesh uses horizontal treads on a continuous sloped collision surface. Each walking body remembers its own surface through jumps and saves. The old unversioned crossing saves migrate by the original segment and elevation. A swimmer or boat under the bridge retains the water level.

## Visual checks

* [Sk5893’s panorama](https://commons.wikimedia.org/wiki/File:Pfluger_Pedestrian_Bridge.jpg) guides the two-tone paving, galvanized pickets, pale planter coping and backed benches. The [side view](https://commons.wikimedia.org/wiki/File:Pfluger_pedestrian_bridge.JPG) and [support detail](https://commons.wikimedia.org/wiki/File:Pfluger_pedestrian_bridge_substructure.JPG) by Bryan Rutherford show the flared paired piers.
* [Larry D. Moore’s 2023 image](https://commons.wikimedia.org/wiki/File:Ramp_Pfluger_Pedestrian_Bridge_Austin_Texas_2023.jpg) shows the warm spiral paving, vertical pickets, shallow conical shades and planting within the turn. Lamp clusters in the survey reach 3.7 to 3.9 m above the deck. Four low vegetation clusters replace two generic crowns that clipped through the upper ramp. Leaf cover and shadow sharpness differ from the photograph.
* The [north extension](https://commons.wikimedia.org/wiki/File:Older_women_walking_with_bikes_bike-ped_pfluger_bridge_austin.jpg) has rounded timber rails. The [contractor](https://capitalexcavation.com/project/pfluger-bridge/) and [galvanizing project record](https://galvanizeit.org/project-gallery/james-pfluger-pedestrain-bicycle-bridge) describe the materials and lighting. The game uses original geometry and colors. Fixture spacing, stair details, seat count and hidden supports are estimates.

## Underpasses

The old uniform deck made walkers jump up onto the crossing above them. The lower Butler path now follows separate ground anchors on each bank. Under South First, tile 3097433c3 has 35 nearby ground points at (−787.8, 1422.8) with a median height of 1.67 m and 29 at (−817.7, 1407.7) at 1.73 m. The segment between them is interpolated. The game also samples the low path beneath both ends of Lamar. The [tests](../tests/pfluger.test.ts) carry the previous height between samples to catch wrong-level transitions.

The cached terrain stores centimetres above 130.00 m NAVD88. The game lake is at 130.4204 m. Both Lamar approaches now include this 0.4204 m conversion. Near the north end, the raw flight at (−1547.6, 927) contains 30 ground returns within a 1.5 m radius. Their median is 131.88 m NAVD88, or 1.46 m above lake level. At (−1570.1, 915.6) the road hides the trail from the scanner. The model interpolates a 1.42 m height between measured points. Under the south end, the model similarly estimates 0.81 m at (−1625.9, 1076.1). These ground estimates leave the upper road deck unchanged.
