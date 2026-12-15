# East Sixth street profiles

The display layer uses the same City centerlines as the simulation. All three segments run from west to east in the City data. The corresponding OpenStreetMap ways run from east to west and have `oneway=yes`. The white broken lines and directional arrows follow those ways. The game does not enforce traffic rules, including conditional closures on some ways.

| East Sixth block | City street ID | City sidewalk IDs north / south | OSM way and cached version | Westbound lanes | Estimated asphalt width |
| --- | --- | --- | --- | ---: | ---: |
| 400 | 29307 | 180538705 / 180323206 | [422088229 v5](https://www.openstreetmap.org/way/422088229/history/5) | 3 | 12 m |
| 500 | 13185 | 180540170 / 180325618 | [315904408 v9](https://www.openstreetmap.org/way/315904408/history/9) | 4 | 13.6 m |
| 600 | 32122 | 180468553 / 180324739 | [37749556 v19](https://www.openstreetmap.org/way/37749556/history/19) | 4 | 13.6 m |

Source extracts are pinned in [the manifest](../pipeline/sources.json). The geometry comes from the City of Austin [streets](https://maps.austintexas.gov/gis/rest/Shared/Property/MapServer/1), [sidewalks](https://maps.austintexas.gov/gis/rest/Shared/Transportation_1/MapServer/15) and [trees](https://datahub.austintexas.gov/resource/wrik-xasw.json) datasets. The lane counts and direction are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The first two ways are in the cached `towers.json` extract. The third is in both `towers.json` and `east-sixth.json`. No photograph or external map is loaded by this feature.

## Width and pavement estimates

The citywide classification assigned all three streets a width of 16 m. That pushed the south curb into the inventoried walkways. In a one-metre section sample excluding 12 m at either end, the nearest southern pavement edges were about 6.8, 7.9 and 8.9 m from the centerlines, respectively. The nearest inventoried tree trunks were about 7.4–7.5 m from those same centerlines. Fitting a narrower surface keeps those positions clear and leaves space for the recorded lane count. The model uses cast-stone paving with an inset border to connect each curb and sidewalk. Apron extents, tree wells, material colors, dash spacing, arrows and stop bars are artistic estimates.

After applying the display clearance corrections, the adjusted streets recover 16 inventoried trees and 65.82 m of sidewalk from the original City positions. The two restored south sidewalk centerlines have lengths of 87.60 m and 88.20 m. Each restored walk is checked across its width for conflicts with other modeled streets. The code preserves the wider simulation clearance, source coordinates and route anchors. See [profile tests](../tests/street-profiles.test.ts) for the local checks.
