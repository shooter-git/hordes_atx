# West Ninth to West Eighth, Nueces to San Antonio

Block 0261 contains eight [City of Austin 2023 outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1). Heights here are absolute metres above the game lake. The measured layers come from the [2017 USGS survey](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7), tile 3097433c1. The model uses the northwest corner of 811 Nueces as its origin, rotated 0.312 radians. The flight and the City outlines disagree along some eaves. The ground plan retains the City vertices. The [shared plates](../src/westNinthPlan.ts) approximate sloping roofs by their ridge height for baking, while the visible meshes use separate sloping faces.

## From Nueces

The [Texas Historical Commission registration](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=28) shows three contributing Craftsman bungalows dated 1927. The west fronts use painted horizontal siding, gable trim, divided windows, low planted borders and covered entries. The steps meet the local slope. The paths end over the sidewalk surface, at the wide paving for the southernmost house.

| City outline | West front | Roof treatment |
| --- | --- | --- |
| 550197 | [811 Nueces](https://www.openstreetmap.org/way/379166044), paired north windows and offset porch | 25.87 ridge running north–south with a 24.32 cross gable. Chimney position is inferred from high returns. |
| 696587 | [809 Nueces](https://www.openstreetmap.org/way/379166038), wide front gable and partial railing | 25.02 east–west ridge above a 22.83 eave |
| 717130 | [807 Nueces](https://www.openstreetmap.org/way/379166029), projecting southern porch | Two pitches meeting at the rear, 25.08 and 24.46 |

At **571037** the completed [architectural photographs and description](https://www.rhodepartners.com/rise-on-8th) show a 22-storey building rising behind the lower west pavilion. Narrow slots break up its white parking screen. Three levels of red-brown cladding and projecting balconies sit between the screen and the pool terrace. The pale upper façade has six balcony stacks across the upper south elevation. The locations of two stacks change partway down the wall. The north elevation carries a contrasting concrete pier and vertical red fins. The long wing also fronts San Antonio. The terrace reaches 46.36 and the high roof 87.02, with three higher masses at 90.34, 90.51 and 90.42. The pool location follows a roughly five-by-nine-metre gap in the deck returns. The architect confirms a rooftop pool. Coping, deck furniture, screening and the function of individual high returns remain interpretations.

## From San Antonio

**719137** combines [812 San Antonio](https://www.endeavor-re.com/properties/812-san-antonio/) with its parking structure. The [leasing photographs and building sheet, pages 1–2](https://www.endeavor-re.com/wp-content/uploads/brochures/812SanAntonio_BRO_OFF_Endeavor_web.pdf) show blue reflective bands, plain white end walls, slatted entrance trim and raised planting. The office and garage have very different roof lines. The open parking deck steps from 34.74 down to 33.36, the office shoulders reach 54.58 and the smaller roof reaches 57.84 beneath a 61.97 cap. The model uses the owner's seven-storey count. [OpenStreetMap](https://www.openstreetmap.org/way/328649877) lists six. The western parking bays and top-floor glazing need closer photographic comparison.

## From West Eighth

The three smaller south buildings follow the grade west down the hill. The architectural photographs above show portions of the street, with trees and neighboring buildings obscuring the rest. Finishes, doors, exposed basement openings, bay counts and exact lot identities here remain estimates. No commercial labels or presumed tenants are shown.

- **675979** at the top of the slope has four overlapping roof sections between 39.23 and 40.83. The light finish and bracketed gable follow the oblique view of the corner.
- **530392** at [506 West Eighth](https://www.openstreetmap.org/way/379165912) stands back from the street with a long hipped roof at 36.50. The west wall exposes a lower level.
- **525659** has a small hipped roof at 31.16 beside the parking screen. The model uses a lighter wall and darker shutters on the low south frontage.

These sources document different years. Current exterior paint, landscape details and storefront conditions are unconfirmed. Photographs are visual references only. The [project credits](../CREDITS.md) apply to the data layers. Run `node --import tsx --test tests/west-ninth.test.ts` to check both detail levels, roof elevations, triangle limits, window probes and lane clearance.
