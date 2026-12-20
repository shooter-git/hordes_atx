# Ronald Earle Building

[Travis County](https://districtattorney.traviscountytx.gov/about-us/) identifies this office at 416 West Eleventh. Its [facilities inventory](https://www.traviscountytx.gov/images/facilities/Docs/Countywide_FMD_Management_Apr2025.pdf#page=1) groups the building and garage. The [County’s 2018 award](https://www.traviscountytx.gov/images/facilities/Austin-Energy-Green-Building.png) credits Page on the project team.

## Footprint and height

[City of Austin survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) feature **700362** records a base elevation of 535.51378 ft and maximum elevation of 627.45934 ft. These correspond to 32.80 and 60.83 metres above the game’s lake datum. The [plan](../src/earlePlan.ts) divides the eight-corner game outline at the 4.12 m return on Eleventh. The two volumes preserve the surveyed perimeter and the small eastern step by the neighboring building.

The [2017 flight](flight.csv) saw the excavation and provides zero classified roof cells here. The model uses the City peak for the high parapet. The 60.04 m main roof, 56.06 m eastern roof, coping, seams and position of the height break are estimates. No rooftop equipment positions could be verified.

## Completed building and design evidence

The southwest view on the [county’s FY2019 budget cover](https://www.traviscountytx.gov/images/planning_budget/Docs/fy19/FY_2019_Vol_I_Web.pdf#page=1) shows six levels, green-blue glass, thin pale floor bands and white fins stopping below the upper windows at the corner. The Eleventh Street face has a tall warm stone panel. A [county photograph](https://districtattorney.traviscountytx.gov/wp-content/uploads/2022/12/TCDA-josegarzaREBBldg2-1.jpg) shows raised metal lettering and narrow stone courses. The lettering in the game uses original strokes.

The [2017 DA annual report, page 24](https://www.tdcaa.com/wp-content/uploads/Travis-County-2017-da-annual-report.pdf#page=24) shows the proposed design. The projecting west bay and lower entrance wing draw on this rendering and remain uncertain. Fin counts, the precise entry and canopy layout, alley elevations, garage finish and individual lights are interpretations. All geometry and colors are original. No photo or rendering is included.

## Street contact

City driveway **546456** anchors the [San Antonio opening](parking-audit.md) near avenue coordinates u −480.21, v 185.47. Both detail levels take the opening width, threshold and head clearance from the shared garage model. The glazing follows the highest sidewalk point under each pane. [Tests](../tests/earle.test.ts) check both jambs, headroom, the unobstructed opening, glass clearances, roof elevations and footprint area.

## The street block

[The five neighbors](guadalupe-west.md) share the City street ring with the County office. The [2023 City survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) places the north lot roughly 3–5 m above parts of San Antonio and Twelfth. A steep grassy slope connects those levels in the game. Its finish and any retaining structures need further evidence.

- Feature 1329705 separates two vehicle paths on Twelfth. The game uses estimated uniform widths of 8.55 and 8.37 m, the surveyed median polygon and separate curb profiles on San Antonio and Guadalupe. The original City graph remains available for comparing the [five grade profiles](grades.csv). The block ledger lists its four immediate edges. The second carriageway, 933, is across the median.
- Sidewalks 471129, 471870, 482923, 600201, 635509, 648284 and 705984, patio 711351, parking lots 474336 and 603500, drives 546456, 597425 and 620872, and paving 578058 set the public surface boundaries. The remaining green strips, the diner threshold connection and lane paint are inferred.
- [City roadway signs](https://catalog.data.gov/dataset/roadway-sign-assets) 757619 and 757630 share existing supports. Two opposing pairs 757625–28 mark parking. A bicycle panel and arrows 757622–24 show routes 48 and 33. Original graphics omit service branding. Sixteen lights along the two north–south roads use estimated spacing. Three crown locations at two walls and a garage mouth are omitted. The café uses two chairs to keep the walk clear.

Run `python3 pipeline/earle_paving.py --check` to reproduce the paving with the pinned survey. The local terrain uses `python3 pipeline/rio_grade.py --twelfth --check`. Run `node bench/west-surfaces.mjs --earle --dense` to compare both terrain levels and the street mesh to collision. Run `ATX_BUILD_DIR=dist node bench/earle.mjs .cache/earle Medium` to review the street views. The survey and the camera checks cannot verify undocumented exterior details.
