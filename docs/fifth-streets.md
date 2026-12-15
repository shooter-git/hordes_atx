# Congress from Fifth to Sixth

Two blocks run from Colorado through Congress to Brazos. The four City footprints group offices, historic shops, parking decks, restaurants and homes together. See the [western field study](fifth-west.md) for Scarbrough and Colorado, and the [eastern field study](fifth-east.md) for the two offices, lofts and garages. Exterior openings do not imply playable interiors.

## Roof comparisons

Absolute differences in metres between the rendered roof and the 2017 USGS half-metre grid. The [flight table](flight.csv) includes all four. Heights refer to the top surface at each sampled position within a one-metre inset. These samples also informed the design.

| City ring | Paired cells | Flat median | Model median | Model p90 | Model maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 569132 · Scarbrough and shops | 14,086 | 26.155 | 0.13 | 1.935 | 28.67 |
| 699591 · Bank and Colorado | 13,240 | 10.316 | 0.04 | 4.87 | 22.76 |
| 505100 · 501 and 515 Congress | 14,759 | 78.923 | 0.03 | 1.71 | 96.69 |
| 503010 · Lofts and garages | 14,714 | 4.519 | 0.07 | 0.89 | 23.84 |

The older stepped 515 model already achieved a 0.03 m median. Its 90th percentile was 3.842 m. Large residuals at the tower edge remain. The restaurant at 501 Colorado opened after the flight. Its modeled profile and changing retail finishes need current measurements.

## Streets and elevation

The [2023 City pavement polygons](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) include Paved Road 1329703 and driveway polygons. The game retains the street graph and interpolates the paved edges along it. Sharp changes on Fifth are spread over 30 cm. The [City construction schedule](https://services.austintexas.gov/edims/document.cfm?id=474063#page=13) places the 500 block in 2027. Future raised bikeways and furnishings are excluded.

- [West Fifth](https://www.openstreetmap.org/way/1583020211) has four eastbound lanes approaching Congress. [East Fifth](https://www.openstreetmap.org/way/15388175) has three eastbound lanes up to [Brazos](https://www.openstreetmap.org/way/1505491831).
- [Colorado](https://www.openstreetmap.org/way/1352941069) is two-way. [Brazos](https://www.openstreetmap.org/way/204998668) gains a northbound lane [near Sixth](https://www.openstreetmap.org/way/207524116).
- Five lanes on Congress include a turn pocket. The [south](https://www.openstreetmap.org/way/30756754) and [north](https://www.openstreetmap.org/way/891734324) sections have opposite splits. Lane widths, pocket transition, surface wear and arrows are estimates.
- The [west](https://www.openstreetmap.org/way/818437865) and [east](https://www.openstreetmap.org/way/1505491833) alleys have continuous concrete. The east alley meets the recessed ground walls under the projecting survey outlines. The curb ramps use City driveway observations 629764, 695644, 665207, 726777, 523041, 508434, 556042 and 500776, plus alley mouths 674327 and 575067. Release testing sampled 1,763 positions inside the mouths, 56,400 across the alleys and eight intersection corners. These checks cover the game surface. They cannot confirm current vehicle access.

The [grade correction](../pipeline/avenue_grade.py) uses 2017 class 2 returns. On the seven perimeter and shared segments, all 183 [stations](grades.csv) paired. The largest difference is 0.113 m on East Fifth. From Fifth to Sixth the game rises 1.593 m on Colorado, 1.860 m on Congress and 1.007 m on Brazos. This is historical ground fit, with no new elevation survey of construction.

## Sidewalks

In the local [avenue frame](../src/avenuePlan.ts), the review covers −168 < u < 100 and 784 < v < 894. It includes parts of the adjacent intersections. The available data and photographs have different dates. They establish the kind of fixture more reliably than its exact position today.

- The display retains all 27 City trees in this window. The three recovered sites are two trees near the west corner at Fifth and one at the Brazos tree well. A supplemental tree near 501 Congress and one beside the [Colorado bin and hoop](https://www.mckinneyyork.com/wp-content/uploads/2019/12/courtyard11911793-sq.jpg) bring the total to 29. The west Congress row uses the eight City sites to avoid double counting.
- The [Scarbrough entrance](https://www.ecrtx.com/wp-content/uploads/2020/10/Scarbrough-152.jpg) and [corner photograph](https://www.ecrtx.com/wp-content/uploads/2020/10/Scarbrough-156-1.jpg) show seating, planters and a bin. The original game geometry approximates the slatted seats with two bench modules. The [515 terrace](https://515congressave.com/wp-content/uploads/2021/02/Gorgeous-Open-Exterior.jpg) has planter seating, tables and strings of lights. Present occupancy and movable furniture are unconfirmed.
- Bicycle parking on West Sixth follows [three](https://www.openstreetmap.org/node/10609222716) [stand](https://www.openstreetmap.org/node/10609222718) [locations](https://www.openstreetmap.org/node/10609222753). On Colorado, both the [east](https://www.openstreetmap.org/node/10609222737) and [west](https://www.openstreetmap.org/node/10609222713) groups sit behind the curb. The centers are moved onto the walk to clear traffic and the tree well. Two bicycles per stand and one stand when capacity is unspecified give eleven loops plus the separate photographed hoop. No active transit stop appears in this window in the [August register](transit.csv).
- The [City sign extract](north-streets.md) contributes 15 of 26 support locations in the window, up from 13. Other points conflict with pavement, buildings or nearby fixtures. One post moves 2.85 m east along the same curb to clear driveway 556042. The [built Sixth and Brazos corner](https://burtgroup.com/wp-content/uploads/2015/08/119-E-6th-St-large-013-Street-Signs-and-Exteriors-1500x955-72dpi.jpg) guides the fluted post and dark blades with the Pecan Street inscription. Text size and the attachment are approximate.
- Four sparse high-return groups on the west Congress walk suggest a pitch of about 28 m. The corresponding [lamp positions](../src/lampSites.ts) across the street are inferred. Mesh and light pool share a source. Banner art is original.

The [30 fixed cameras](../bench/fifth.mjs) include dedicated views of seating, the terrace, blades and bicycle stands. The private comparisons use two game builds. A pass against contemporary photographs is still open. No source photos, tenant graphics or sign artwork are redistributed. Map data © OpenStreetMap contributors under the [Open Database License](https://www.openstreetmap.org/copyright).
