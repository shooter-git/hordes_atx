# Congress Avenue at Eighth

The four groups run from Seventh to Ninth and from Colorado to Brazos. The [block register](blocks.csv) ties seven [City outlines](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/0) to the rendered blocks. A single outline can include several buildings, canopies, driveways and addresses.

| Block | West to east | What still needs checking |
| --- | --- | --- |
| 0284 | Former Municipal Building, 816 Congress, 804 and 800 | Lobby glazing, actual alley headroom, courtyard planting and terrace furnishings |
| 0289 | 823 Congress and the historic row, [Brazos Place](brazos-place.md) | Current state of 809, bronze wing and deck openings |
| 0304 | [119 W Eighth, Motoramp and Norwood](norwood.md), [722 through 700 Congress](seventh.md) | Garage apertures, rooftop garden, street-level signs and secondary elevations |
| 0310 | [Theatres and hotel](avenue.md), [Perry-Brooks and parking](perry-brooks.md) | Rear elevations and post-flight changes |

## The west side

[800 Congress](https://800congressevents.com/about/) retains the low brick envelope and a roofed street terrace. The game lets pedestrians walk under the east end. Three supports are modeled estimates. The roof sits at 29.3 m above lake level. One height across this entire frontage previously put the low corner almost 10 m too high.

The [Bosche-Hogg building](https://www.ecrtx.com/properties/804-congress-ave/) has a three-storey masonry front at 804 with [dark projecting bays](https://images1.showcase.com/d2/7cJeSLFn09K7YuWDkpW9mYW2_s8W3wNhYlkp2_EV9J8/document.pdf#page=2). Its six-storey portion sits back from Congress. The street edge reaches 38.1 m, the central projection 40.8 m and the larger rear section 50.2 to 53.2 m.

The [20-storey office building](https://www.endeavor-re.com/properties/816-congress/) occupies the diagonal upper levels. The model separates the 53.1 m podium, 74.17 m east wing, 91.6 m shoulders and 95 to 99.75 m core. A [renovation account](https://design-milk.com/a-modern-transformation-for-a-landmark-building-in-austin/) and [designer photographs](https://ia.design/projects/regent-properties) inform the dark arch and double-height glass on Congress. The arcade and courtyard walls follow the City recess. The [covered alley](https://www.openstreetmap.org/way/818448575) goes through to Ninth. Its 5.5 m model width and 34 m soffit elevation are inferred. At the Colorado corner, the [municipal study](https://services.austintexas.gov/edims/document.cfm?id=347144#page=23) and [historic resources survey](https://services.austintexas.gov/edims/document.cfm?id=397977#page=8) inform the three-storey sandstone treatment and vertical detail facing Eighth.

## The east side

The [City address layer](https://maps.austintexas.gov/gis/rest/Shared/Property/MapServer/0), [lot lines](https://data.austintexas.gov/Locations-and-Maps/Lot-Line/r8wq-g5d8) and [2026 assessment roll](https://services.austintexas.gov/edims/document.cfm?id=477876#page=5) resolve conflicting address tags in the map extract. The two OSM footprints immediately south of 823 carry numbers one shop farther south. The following stations use the avenue coordinates in [the model](../src/avenuePlan.ts). The southward distances measure roof transitions. They can differ from ownership lines.

| Address | Southward span in m | Model decision |
| --- | ---: | --- |
| 823 | 469–512.82 | The [exterior photograph](https://s3.us-east-2.amazonaws.com/media.myelisting.com/listings/8/212031/823congressflyerlease-W8W-wj0.pdf#page=1) shows ivory piers, blue glazing and a vertical address sign. Use original numerals. The two measured caps occupy separate corners. [Planned work](https://www.congressave-office.com/) remains unconfirmed. |
| 811 | 512.82–520.96 | The [landmark designation](https://services.austintexas.gov/edims/document.cfm?id=79710#page=1) locates Allen–Von Boeckmann. [Texas Architect](https://magazine.texasarchitects.org/wp-content/uploads/2024/09/TA08_09.10_Web-4.pdf#page=76) supports the three-bay limestone front. The cornice includes a semicircular rise. |
| 809 | 520.96–527.5 | Keep the narrow raised street wall at 31 m above lake datum, with a lower 27.8 m roof behind. The [2026 application](https://services.austintexas.gov/edims/document.cfm?id=467832#page=2) describes proposed demolition behind the wall. The model retains historical massing pending dated evidence. |
| 807 | 527.5–534.6 | The [Steiner building](https://services.austintexas.gov/edims/document.cfm?id=316611#page=10) has a lower roof at about 32 m. Projecting rail and balcony details are estimates. |
| 805 and 803 | 534.6–542 | The two address points share a roof interval. The brick frontage at 36 m steps up to 40.7 m in the rear. Precise tenant divisions remain uncertain. |
| 801 | 542–556.7 | The [Eugene Bremond building](https://services.austintexas.gov/edims/document.cfm?id=188059#page=3) has [tan brick](https://images1.showcase.com/d2/xpKMP27LXpyHpeFaUakwue_WWTBiowBySxbufo3Nj3c/document.pdf#page=5), arched side windows and retail at street level. Keep the clipped corner and the walk under the canopy. |

## Street and ground checks

The [lane study](eighth-street.md) covers directional markings, cycle buffers and service drives. The [fixture review](eighth-furniture.md) records the sign, seating and tree checks. Four west-side tree positions are fitted to the furnishing strip. Three had been dropped by the road clearance filter. Four nearby OSM tree candidates are then excluded by the minimum spacing rule. These are estimates of trunk position. The original points remain available to reproduce the check.

The [grade table](grades.csv) samples the original City centerlines, including ten additional segments with 253 paired positions. The simulation climbs from 22.55 m at Congress to 30.76 m on Colorado and 26.29 m on Brazos along Eighth. Across these ten segments, median absolute differences from the historical flight range from 0.019 to 0.047 m, with a maximum of 0.226 m on East Seventh. Curb offsets, steps and asphalt thickness require separate checks.

## Reproduction and limits

The [split generator](../pipeline/eighth.py) uses the 2023 City plan, with cuts fitted to the 2017 USGS class 6 returns from [tile 3097433c1](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz). Separate polygons carry the low awnings, mechanical caps and open passage. The export suppresses party walls and shares roof heights with the lighting pipeline. It supersedes the older 733229 and 655370 partitions in the generic setbacks file.

| City record | Paired half-metre cells | Median absolute roof gap | 90th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: |
| 733229 | 24,711 | 0.09 m | 3.06 m | 65.75 m |
| 655370 | 14,214 | 0.15 m | 2.03 m | 65.43 m |
| 508060 | 10,790 | 0.09 m | 2.77 m | 32.48 m |
| 588848 | 11,239 | 0.12 m | 1.75 m | 39.11 m |
| 613259 | 14,500 | 0.05 m | 0.64 m | 35.07 m |

The same flight informed the model. These are in-sample height checks. Individual returns at sharp transitions can still miss by tens of metres. Across the two previously fitted records, the 90th percentile fell from 9.85 m at 733229 and 9.24 m at 655370. The earlier 697547 model has its own [comparison](seventh.md). The hotel in 651841 postdates the flight. A current photo comparison remains open for all four groups.

Run the [pipeline steps](../pipeline/README.md#eighth-street), then [the fixed cameras](../bench/eighth.mjs). The geometry tests exercise the front and rear roof levels, both rendering distances, the elevated sight lines and 3,003 walking positions along the passage. All image references informed original work. No photograph or commercial identity ships with these buildings.
