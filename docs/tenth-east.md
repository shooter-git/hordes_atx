# Tenth Street garage and Brazos roofs

[City of Austin 2023 footprint](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) 626468 spans several different heights. Separate outlines for the [garage](https://www.openstreetmap.org/way/328649869), [corner property](https://www.openstreetmap.org/way/328649882) and [1008 Brazos](https://www.openstreetmap.org/way/328649866) also appear in OpenStreetMap (© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)). The model splits the original City polygon at observed roof transitions. [Congress Holdings](https://www.congressholdings.com/properties.html) describes [1000 Brazos](https://www.congressholdings.com/properties/1000_brazos.html) as a two-story property.

## Visible structure

The right background of [LoneStarMike’s 2010 view east along Tenth](https://commons.wikimedia.org/wiki/File:1005Congress-2010-08-b.JPG) shows the garage behind the arched building at 1001 Congress. It has three broad dark openings per visible row, pale uprights, fine horizontal joints and small rectangular windows along the raised western corner. Trees conceal much of the lower wall. The far left of [the same photographer’s 2009 view from the Capitol](https://commons.wikimedia.org/wiki/File:1005Congress-Feb2009.JPG) shows part of the opposite end and a reddish elevated link. Both photographs are [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) and served only as historical visual references. The geometry is original and unbranded.

## Measured levels

The [2017 USGS 3097433c1 tile](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) in the [source catalog](../pipeline/sources.json) supplies the following approximate measurements. The Congress grid uses metres east (u), south (v) and above the lake datum (y). Roof bands use classified building returns. Ground and upper returns together show the alley crossings.

| Section                            | Observations                                                                                  | Modeled treatment                                                                       |
| ---------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Garage at u 40–74                  | Broad surfaces at y 46.0 north and 47.4 south. Taller western corners at 48.9 and 50.2.       | Two plates with separate raised ends. The middle ramps and low parapets are simplified. |
| Corner at u 74–88, v 308–338       | The roof rises from about 39.5 to 40.9 near u 81.5 before descending toward Brazos.           | A pitched roof over an eave-height obstruction.                                         |
| Short north wing near v 300        | Roof near 35.45.                                                                              | A separate flat cap.                                                                    |
| Crossings at v 307–309 and 324–327 | Returns near 39.5–39.9 and 41.4–41.8. Ground in the same alley falls from about 27.4 to 27.2. | Two raised spans, with estimated bottoms at 36.94 and 38.53, leave ground clear.        |

## Limits

The photos cannot establish the present finish. The Brazos wall materials, window spacing and trim are estimates. The lower and hidden garage bays, crossing sides and slab spacing extrapolate from the visible portions. No entrances are inferred. [Geometry tests](../tests/tenthEast.test.ts) check the City perimeter, deck and roof levels, window data and passage beneath the crossings at both distances.
