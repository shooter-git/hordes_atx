# César Chávez to Fifth, both sides of Congress

The [block register](blocks.csv) numbers the parcels. The eight groups below share 26 street segments. The eastern strip lies between Brazos and San Jacinto and the western strip between Lavaca and Colorado. Twenty building records have individual models. A single record can include several street addresses.

## Reading the four sides

The [frontage measurements](frontages.csv) cover both true compass axes and Austin's street grid. For every building, intersect each outline with parallel lines at most half a metre apart. Take the first hit from each direction. Repeat after rotating into avenue coordinates, where u increases toward San Jacinto and v toward the lake. The ground layer includes only the volumes touching the ground. The projected layer adds the upper volumes, including covered areas. Neither layer includes the thickness of decorative trim or foliage.

Positive differences in metres extend outward. A negative value is recessed. A missing section crosses only the source. An extra section crosses only the model. The extent compares overall bounds and can miss a deep recess. The signed peak and station fields locate the largest signed discrepancy on paired sections, using a transverse station in metres. Columns for the median and 90th percentile use absolute differences. A narrow gap opening at a corner can move the first intersection all the way across a courtyard. The last two columns report the largest nearest-edge distance in each direction, including unpaired sections. At 699336, for example, a north-facing ray jumps 22.94 m at a corner, while the maximum sampled boundary gap is less than 0.7 m. An extreme section by itself cannot tell us which wall to change.

Each cell below counts building faces for which every paired section differs by **less than one metre** and no section is missing or extra. The denominator is twice the number of records on that block. Read each pair as **ground / projected**. This strict test uses the exported source ring as the reference even where photographic or elevation evidence justifies a different ground wall. It is separate from the citywide GIS simplification test.

| Block | Faces per pair | N and S | W and E | Grid N and S | Grid W and E |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0350 · West Fourth to Fifth | 6 | 6 / 3 | 6 / 4 | 5 / 3 | 6 / 5 |
| 0369 · West Third to Fourth | 6 | 6 / 5 | 6 / 4 | 6 / 5 | 6 / 5 |
| 0386 · West Second to Third | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| 0402 · West César Chávez to Second | 2 | 2 / 1 | 2 / 1 | 2 / 1 | 2 / 1 |
| 0374 · East Fourth to Fifth | 4 | 2 / 2 | 3 / 3 | 3 / 3 | 0 / 0 |
| 0389 · East Third to Fourth | 6 | 1 / 2 | 0 / 0 | 1 / 2 | 0 / 0 |
| 0404 · East Second to Third | 8 | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 0 |
| 0416 · East César Chávez to Second | 4 | 0 / 4 | 0 / 1 | 4 / 4 | 0 / 0 |

For the nearest-edge measurement, 108 of the 160 ground faces and 122 of the 160 projected faces stay below one metre in both directions. This includes all four street-grid and four compass directions per record. A match against the original outline cannot establish a current built condition.

### What is still open

- [West Fourth and Fifth](lavaca-mid.md) include the cut-through at 733321, projecting upper floors at 300 Colorado and a construction site. Check the existing work against built conditions before updating it to any proposed design.
- [West Second and César Chávez](lavaca-east.md) include an office terrace, covered circulation and a recessed court. The West Second pass has particularly good plan agreement. This cannot verify door types, roof equipment or current tenants.
- [East Third through Fifth](brazos-north.md) include a group of warehouse fronts, balconies, parking roofs on posts and courtyard openings. The 301 Brazos southeast podium and upper east wall now reach u192.91 and u191.96 respectively. The upper balcony edges project another 1.13 m. An open carport would become impassable if its entire roof projection were a solid wall.
- [East Second and César Chávez](brazos-pair.md) recover the hotel and public house that disappeared when a larger historical footprint was replaced. The upper hotel wing reaches v1163.05. Keep the overlapping source rings for overlay checks and partition the actual adjacent ground floors. The corner returns, raised parking and covered valet still need comparison to current site photos.

The [2017 flight](flight.csv) covers fifteen of these records in detail. The two newer towers, active site, tiny roof core and sparse public house have no comparable current surface in that flight. Fitting the two raised court roofs at the Railyard covers the 25 historical cells that fell into the passage in the first model. One gap at 301 Brazos is charged at ground level in the reported error.

## Public space

The [City surface survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplies the hardscape boundaries. See the [paving notes](side-paving.md) for the approach slabs. The original street graph stays connected at both ends. Each curb is sampled at its own longitudinal cut. Reusing a survey point from inside a junction displaced the south return on West Fifth near Colorado by 6.69 m. The revised profiles compare within 0.061 m across 28,532 samples at 0.1 m intervals outside driveway openings and their immediate transitions. The samples compare the game to the interpolated survey in the same coordinate system. Survey date, narrow islands and the unsampled part inside the intersection limit the result.

The [City transit program](https://www.austintexas.gov/transportation-public-works/programs/transit-enhancement-program) documents red bus lanes from Third to Fifteenth on Lavaca. This pass includes Third to Fifth. The northbound right turn approaching Fourth follows [OpenStreetMap contributors, way 1343944165](https://www.openstreetmap.org/way/1343944165). The red surface shares road geometry and wheel wear. Stencil size, paint wear and the precise color transition are estimates. Bicycle markings use the [City bicycle network](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/TRANSPORTATION_bicycle_facilities/FeatureServer/0).

The [City banner inventory](https://maps.austintexas.gov/arcgis/rest/services/AmandaROW/SignsBanners/MapServer/1) anchors 27 of 113 lamp positions on the revised roads. The rest use estimated spacing and setbacks. Near West Second, one western Lavaca pole moved into the wider recess. Tree locations combine the inventory, historical canopy returns and openings in the hardscape. Some planted wells, street signs, bins, bicycle racks and bench locations are inferred. Transit stop counts constrain the shelters and seats. The [street inventory notes](north-streets.md) list sources. The only appearance of a grid failure is part of the fictional game timeline.

The [City dedication](https://www.austintexas.gov/capital-delivery/news/city-austin-dedicates-official-lgbtqia-historical-marker-honoring-decades) places the LGBTQIA+ historical marker on the southwest corner of Fourth and Colorado. [KUT's reporting and photographs](https://www.kut.org/austin/2026-08-21/austin-tx-lgbtq-historical-marker-4th-street) inform the rainbow brickwork and plaque. The inscription is original to the game. Plinth dimensions and the utility cabinet offset are estimates. The block stays open to traffic. A proposed plaza and permanent replacement crosswalk art remain unconfirmed.
