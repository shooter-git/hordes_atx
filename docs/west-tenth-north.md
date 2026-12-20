# Block 0218 north

West Eleventh runs along the north edge of this block between West Avenue and Rio Grande. City outlines locate eight structures. The [City’s 2025 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.74906,30.27341,-97.74719,30.27515&bboxSR=4326&imageSR=4326&size=1340,1250&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) shows the roof groupings. Mature trees obscure portions of the rear lots. The [West Downtown Austin Historic District inventory](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf) provides photographs of seven structures and the dates and architectural classifications below. Dates include survey estimates. The [current property listing at 1012 Rio Grande](https://www.ecrtx.com/properties/1012-rio-grande/) describes office use in the converted house.

| City ID | Street address and inventory page | Model | Returns | Median / p90 error in metres |
| --- | --- | --- | --- | --- |
| 507697 | 1007 West Avenue, p. 40 | 1916 Prairie house. Yellow siding, two storeys of white galleries, intersecting hips and lower south service wing. | 1,014 | 0.22 / 0.51 |
| 653326 | 1005 West Avenue, p. 40 | 1922 Craftsman bungalow. White lap siding, recessed porch, overlapping front gables and a low east addition. | 535 | 0.20 / 0.34 |
| 732931 | 703 West Eleventh, p. 19 | 1935 Prairie apartments. Two storeys of buff brick, paired sash, central projecting entrance and broad hipped roof. | 1,108 | 0.14 / 0.35 |
| 655063 | 701 West Eleventh, p. 19 | Circa 1930 Craftsman bungalow. Tan siding, dark red door, gabled porch with square piers and white trim. | 773 | 0.20 / 0.50 |
| 593943 | 1012 Rio Grande, p. 34 | 1900 Queen Anne. Two storeys of blue siding with pale window surrounds, intersecting gables, projecting bays and lower street gallery. | 945 | 0.14 / 0.46 |
| 551727 | 1010 Rio Grande, p. 33 | 1920 Prairie house. Two storeys, light finish, dark trim, screened porch, dormer and lower north projection. | 618 | 0.17 / 0.77 |
| 592609 | 701 West Eleventh B, p. 19 | Circa 1930 garage. Two levels, light horizontal siding, offset door and long gable parallel to the alley. | 207 | 0.18 / 0.30 |
| 661156 | Between 701 and 1012 | Small light-roofed shed. Height, use, pitch and exterior finishes inferred. | 0 | Unmeasured |

## Evidence limits

The height check cast vertical rays at all 5,200 non-withheld building-classified returns at least 0.38 m inside those City outlines in USGS tile 3097433c1. Every ray met the lower-detail exterior mesh. Median absolute vertical difference was 0.18 m and the 90th percentile was 0.44 m. The same historical returns informed the fit. These figures measure agreement with that survey, not present-day accuracy.

Of those returns, 165 differed by more than one metre. Wall hits, roof edges, small projections and offsets between the City outlines and older flight all affect the comparison. The largest difference was 7.24 m at 703 West Eleventh, where the classified return was near grade under a two-storey roof. The small shed had no class-six samples. The 2025 aerial does not establish changes after the flight.

The City polygons include porch roofs. Four main walls are recessed beneath those edges, with separate decks, landings and rails. The six approaches follow measured sidewalk locations where available. Tread counts, porch depths, screened openings, rear and obscured elevations, trim colours, lights and smaller fittings are approximations. The source photographs are references only. The [regression tests](../tests/west-tenth-north.test.ts) check model geometry, roof stations, stair surfaces and clearance at both detail levels.
