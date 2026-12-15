# Service paving between Fifth and César Chávez

The eight blocks run from Lavaca to Colorado on the west and from Brazos to San Jacinto on the east. Coordinates below are metres in the Congress frame, with u increasing east and v increasing south.

## Provenance and fit

[City of Austin Impervious Cover 2023](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplied the road, parking and drive observations. These polygons were traced from early 2023 aerials. Their outlines can end at a roof, join another paving type, or cross a newer building. The rendered intervals below combine the public observations and ground-level wall positions. They are a reconstruction. Building plates take priority under overhangs.

|Location|City feature IDs and on-site limits used|
|---|---|
|West Fifth to Fourth|The service passage on 1329703 with 643013 and 608575 runs between the 570947 and 550157 rear walls and the 733321 row. The Colorado apron at 673626 comes through from the east. The southern courtyard and steps have their own floor.|
|West Fourth to Third|544740 crosses the block at v1054 with irregular recesses along both walls. 508547 approaches the tower on Colorado.|
|West Third to Second|574113 and 508542 meet the 527469 retail base. The apparent courtyard on the apartment deck is above street level.|
|West Second to César Chávez|559220 and 584479 on Colorado and the west arrival meet 624210. The court has its own stone terrace. Both the long divided-road median and the small passenger island use interior rings of 1329703. The latter runs from u−232.01 to −222.75. The fitted street carries the passenger loop.|
|East Fifth to Fourth|664251 and the adjacent apron reach San Jacinto at v957.95–964.52. Aisle v947 connects both ends. The western loading strip and office return follow the rear walls.|
|East Fourth to Third|691062 and 501542 accommodate the east-west car aisle, the post row at v1049.81 and the service aisle south of it. Entrance 540672 reaches back to u183.30 below the overhang. The courtyard and its through passage are paved by the building.|
|East Third to Second|705240, 468639 and the newer hotel bases bound a through aisle at v1165. Side openings reach u117.40 and u182.12. 513485 has been superseded by the pub. Its deck uses a separate finish.|
|East Second to César Chávez|474974 at v1274.8 and 599543, 726014, 498734 meet the open lower plates. Both flanks have two distinct garage aprons. The [Convention Center](https://www.austinconventioncenter.com/) confirms continued garage operation during redevelopment.|
|Third Street refuges|664776 and 665632 locate the larger noses. Split the corresponding 1329703 islands at the level crossing openings. The north-south gaps at u−184.61…−182.32 and u192.11…194.26 are fitted estimates.|

Parking pitches, paint, tones, sub-slab reaches and continuations hidden beneath roofs are inferred. No private driveway or service aisle grants access through a closed building. City road, pedestrian and vehicle simulation remain unchanged.

## Rendering and verification

Each patch belongs to one stable building ID in the streaming grid. The authoring pass subtracts the fitted street, existing sidewalk strips, enclosed building ground plates and dedicated court floors from the block interiors. It assigns parking first, then the service and hotel aprons, then the remaining sidewalk returns. A narrow overlap of about two centimetres tucks the return below the outer sidewalk edge. Avoid trimming returns to the nominal centerline road width.

The compact `src/data/sidePaving.json` records the resulting meshes. Each entry has paired u,v centimetres in `p`, triangle indices in `i` and exposed edge index pairs in `rim`. Material kinds 0–4 denote concrete, asphalt, service slab, raised refuge and warm entry paving. Subdivide on a 2.45 m grid, reduced to 1.62 m on raised islands. Winding faces up for correct shadow bias. The renderer samples the current ground at each vertex. The walls use the same boundary vertices as the caps. New service paving sits 54 mm above grade, below the drive and sidewalk lips. Bay lines are 23 mm above the pavement and interrupted at the carport supports.

Run `node --import tsx --test tests/side-paving.test.ts`. When adjusting a façade or curb, verify both approach ends and the full paved strip between adjoining buildings. Check the road access at the curb separately from the recessed opening.
