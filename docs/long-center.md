# The Long Center, Palmer Events Center and Butler Park

[pipeline/long_center.py](../pipeline/long_center.py) fits the site from [USGS 2017 TX Central B1 tiles 3097424d4 and 3097433c3](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/). The script verifies both tiles against the digests in `pipeline/sources.json`, then rasterizes them at 1 m. Class 6 returns give the roofs and class 2 returns the ground. It also reads an Overpass extract of the park's paths, pond and fountain (© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)). The output is `src/data/longCenter.json`. Heights are metres above the game lake (NAVD88 minus 130.42039489746094). x increases east and z south.

## Surveyed levels

| Feature | Level | Source |
| --- | ---: | --- |
| City Terrace | 9.87 | Median class 2 inside the ring |
| Ring beam top | 19.90 | Class 6 on the free-standing north-east arc |
| Ring radii | 38.94 / 44.25 m | Least-squares fits to both edges of the arc, less 0.75 m of cell blur |
| Lobby roof | 19.99 | Class 6 band |
| Side volumes | 26.80 | Class 6 band |
| Dell Hall | 33.05 | Class 6 band |
| Fly tower | 37.49 | Class 6 band |
| Service annexes | 13.87 | Class 6 band, median of four |
| Palmer flat membrane | 21.61 | Connected class 6 region at the centre |
| Service wing / raised roofs | 20.15 / 22.08 | Median within each footprint and elevation band |
| Palmer skin maximum / typical eaves | 29.60 / 17.57 | Maximum filtered sample / median around inset perimeter |
| Garage deck / stair towers | 19.26 / 22.70 | Class 6 bands |
| Palmer Pond surface | 5.78 | Lowest bank sample |

The ring centre (−1058.99, 1593.00) lies within 1.1 m of the OSM ring way. The fitted radii are close to that way's 39.7 m and 44 m. The previous generic massing put the whole footprint, including the open terrace, at 42.3 m. That was 9 m above the hall roof and 22 m above the terrace floor.

## Ground

A 1 m patch of class 2 ground, median-filtered over 3 m, covers the terrace, its retaining walls and the upper lawn (x −1125 to −990, z 1500 to 1665). It blends into the 10 m terrain over its last 4 m. Simulation, the rendered terrain and the street renderer all sample it through `siteGround`. The 10 m grid was already within 1 m of the lidar on 97% of the site. The patch restores the sharp 4 m drop from the terrace to the east drive. Palmer Pond gets a basin 0.25 to 0.55 m deep under its water surface.

## Appearance

Photographs informed colours and details only. No imagery is embedded. The references are Michael Barera's 2019 Long Center series (CC BY-SA 4.0), LoneStarMike's 2010 series (CC BY-SA 3.0), Kevinwagn's 2011 side entrance (CC BY-SA 3.0) and Larry D. Moore's 2019 Butler Park views (CC BY 4.0), all on Wikimedia Commons.

- **Dell Hall:** a patchwork of reused multi-tint aluminium sheets. The fly tower is plain dark taupe and the side volumes are charcoal metal panel.
- **Lobby wall:** the faces toward the terrace carry the two-storey glass wall, with silver mullions and teal and green accent panels.
- **Ring beam:** a white slab with a 1.3 m fascia. Its underside is set 8.7 m above the terrace, a photo estimate. It stands on nine round white columns about 15 m apart, only where the ring is clear of the building. The column count is inferred from photographs.
- **Lawn features:** the old dome's compression ring is a lit glass disc. The H-E-B Stage is a printed concrete shell under a rust-coloured halo.
- **Palmer Events Center:** limestone piers and glazing under a standing-seam roof. The roof follows a fitted surface rising from the eaves to the rim and falling to the flat.

The column count, the ring's fascia depth, the stage's exact plan and all colours remain estimates. The 2017 flight predates the 2023 H-E-B Stage.

## Coverage at the south service drive and terrace

The shared service area is on the south side, as described in the [venue specifications, p. 4](https://thelongcenter.org/wp-content/uploads/2025/11/FINAL-Dell-Hall-Tech-Specs-25-11-06.pdf#page=4). Two height bands were previously clipped to the old auditorium circle. The rear volume now follows the City perimeter behind the lobby, excluding the four lower annexes. The wall materials and the line between lobby returns are estimates. The survey also picked up the ring over open space. Only the overhead slab and columns cross the free arc between bearings −7.5° and 104.5°. Walking and projectile tests check both the ring and the approach beneath it.

The Palmer roof climbs to the edge of a recessed membrane. A 105 × 103 grid sampled every two metres stores elevations of the surrounding metal roof. Each unsigned byte is a height in 8 cm increments above 12 m. A 3 × 3 median filter limits isolated returns. The slope, rim and eaves now share the same boundary subdivisions. Collision uses the same field and a separate level for the membrane. The survey shows the north point about 4 m below the typical eave.

| City outline | Half-metre cells | Median absolute error | 90th percentile | Largest |
| --- | ---: | ---: | ---: | ---: |
| 1329477 · Long Center | 22,578 | 0.10 m | 0.79 m | 20.05 m |
| 27978 · Palmer | 53,590 | 0.14 m | 0.31 m | 13.53 m |
| 1329594 · Garage | 41,214 | 0.07 m | 1.86 m | 15.77 m |

Four Long Center samples still fall outside the modeled surfaces. Two are just inside the open ring, one is 9 cm outside its rim and one lies 25 cm beyond the east lobby. The [comparison](flight.csv) scores those against bare terrain. The same 2017 survey informed the fit, so the table measures agreement with historical returns. Current exterior details, loading openings, apron paving, lights and vegetation remain open for photo checks.
