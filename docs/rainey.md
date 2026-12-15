# Rainey Street, River Street to Davis Street

The City of Austin [street inventory](https://maps.austintexas.gov/gis/rest/Shared/Property/MapServer/1) gives a 263.2 m centerline, feature 31507. The [pedestrian inventory](https://maps.austintexas.gov/gis/rest/Shared/Transportation_1/MapServer/15) shows existing sidewalks and driveway crossings on its west side. Extraction versions and field names are in the [source manifest](../pipeline/sources.json). Distances below use the exported local metric coordinates.

The original road-class estimate of 11 m centered on the City line covered most of this western path. In one-metre cross sections from 12 m after River to 12 m before Davis, the western walk's nearest paved edge comes within 2.47 m of the line. The nearest eastern walk edge in those sections stays at least 8 m away. The display model therefore uses an estimated 8.4 m surface, with its middle shifted 2.15 m east. The surface tapers back to the recorded intersections over 20 m at River and 38 m at Davis. These are visual estimates of pavement extents. The source geography, street routing and simulation stay unchanged.

| Reinstated path type | City object IDs |
| --- | --- |
| Existing west sidewalk, south to north | 180316102, 180516791, 180290028, 180544864, 180316192 |
| Driveway crossings along the same path | 180496814, 180290027, 180346981, 180500268 |
| Existing perpendicular connections | 180550236, 180582175 |

The display restores 169.64 m along Rainey and 2.65 m of adjoining pavement, totaling 172.30 m before rounding the components. The narrowest remaining separation between the displayed asphalt and a restored sidewalk edge is about 0.42 m. The roughly 38 m interval marked as planned, feature 180582204, stays open. The scooter near this interval remains on the verge. No new trees are inferred.

The [profile tests](../tests/street-profiles.test.ts) check the intersections, displacement, recovered distance and road clearance at 10 cm intervals along each restored path. They also check that retained tree trunks remain clear of the modeled traffic lanes.
