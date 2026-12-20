# Nueces to San Antonio, block 0204

Between West Eleventh and West Twelfth, twelve City outlines have custom exteriors. The [Nueces frontage](nueces-east.md) includes Tucker’s brick arch and timber service stair. The [San Antonio frontage](antonio-west.md) includes the Kleberg porch, the 505 office and Allan House with its seasonal canopy. Those notes distinguish photographed elevations from inferred finishes, rear openings and porch dimensions.

## Street and terrain evidence

- [City survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) feature 1329705 defines the divided road on Twelfth. The [paving model](../pipeline/nueces_paving.py) retains a 312 m² median, the service lane, walks, drives, lots and courtyard. The two carriageways use estimated widths of 8.28 and 8.72 m. Nueces follows a separate curb profile with six driveway openings.
- [USGS 2017 tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7) supplies class 2 ground returns for a 2 m grid with interpolation across gaps. From Nueces east to San Antonio the game climbs 8.51 m along Eleventh and 6.08 m along Twelfth. The [five street profiles](grades.csv) cover segments 49, 55, 56, 67 and 1054.
- [City sign records](https://catalog.data.gov/dataset/roadway-sign-assets) guide six paired payment flags, crossing faces 757523, 757641 and 760432, and parking panels 68977, 68979 and 845013. The panels use simplified artwork and adjusted setbacks. Eight Nueces lamp sites, stall spacing, the hedges and limestone returns at walk 712899 and the stepped Allan House retaining wall are estimates. Two tree points inside buildings were omitted. Two courtyard trees pass through the tent.

## Geometry

Indexed triangles before batching, including exterior lamps and the separate 34-triangle near canopy film. Shared paving, roads, streetlights and tree meshes are excluded. Lot lines load with the separate detail layer.

| Geometry | Near | Far |
| --- | --- | --- |
| Six Nueces exteriors | 11,499 | 3,985 |
| Six San Antonio exteriors | 8,760 | 3,722 |
| Retaining bank | 5,784 | 120 |
| Stone garden | 2,034 | 0 |
| Sign poles and faces | 710 | 0 |
| Lot lines | 560 | 0 |
| Total | 29,347 | 7,827 |

## Checks and limits

The [street checks](../tests/nueces-street.test.ts) cover the split, fixture clearance and stair contacts. The dense road sweep found a peak asphalt offset error of 6.1 cm across 175,948 samples. All 24 scripted routes completed with traffic and infected disabled. The first Kleberg step still rises about 30 cm. Off the street, 72 open-ground samples showed support gaps over 25 cm and the two terrain meshes differed by up to 52.5 cm at the retaining bank.
