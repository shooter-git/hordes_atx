# Two blocks of Congress Avenue

## Downtown

The City perimeter at 651841 includes roof overhangs. Extending the spectator entrances from that edge put the old marquee out in the street. The [ground plan](../src/theatrePlan.ts) now projects the party lines to the back of the block, sets the State and Paramount entrance walls 3.50 and 3.63 m inside the canopy edges and passes those recessed walls to both the renderer and the collision system. The municipal source perimeter is still in the inventory. The [avenue source list](avenue.md) identifies each OSM outline.

- At **713**, the [theatre's construction journal](https://www.austintheatre.org/shineon/timeline/) records a June closure, replacement of balcony doors by October and work on the metal pediments. The [December program](https://www.austintheatre.org/events/holidays/) locates holiday events next door. The restoration notice, posters and shuttered ticket booth are interpretations. Temporary lane closures and exterior scaffolding on the date of the game remain uncertain.
- The [restored blade](https://www.austintheatre.org/about/the-paramount-blade/) measures 12 ft 6 in by 48 ft. The modeled double-sided sign spans 3.810 m across its fan and 14.6304 m vertically. Its tip is 22.50 m above the estimated entrance grade. The [preservation photograph on page 7](https://services.austintexas.gov/edims/document.cfm?id=251231#page=7) informed the three iron-railed balconies, pale curved pediments, upper lights and marquee. The [City application](https://services.austintexas.gov/edims/document.cfm?id=469828#page=1) informed the three pairs of central doors. The prop uses a fictional name and a star medallion.
- At **719**, the offset illuminated sign, dark horizontal rails and white stepped front follow the [historic State Theatre photograph on page 20](https://services.austintexas.gov/edims/document.cfm?id=255898#page=20). The roof behind the parapet steps up near the auditorium.
- The [2025 photograph on page 3](https://services.austintexas.gov/edims/document.cfm?id=463496#page=3) shows the arched brick openings, painted balcony, scalloped wood skirt and three bays at **709**. The modeled porch is about 2.8 m deep. Post spacing and all lighting are estimates.
- At **701**, a [second-floor terrace](https://www.sonesta.com/hotels/tx9883-stephen-f-austin-royal-sonesta-hotel/dining/bar) overlooks Congress. OSM way 328526453 version 11 and the 2017 survey distinguish a low northern wing from the approximately 16 m wide tower. The modeled primary roof is 71.87 m above lake level. The highest part occupies the rear mechanical roof. Terrace furnishings, cladding and floors are approximate. The neighboring northern hotel at 721 opened after the flight and is excluded from this comparison.

## South Congress

The [operator's page](https://homeslicepizza.com/location/south-congress/) distinguishes dining and walk-up ordering. The [parking description](https://homeslicepizza.com/about/) places parking between the two. See the [2026 corridor guide](https://static.spacecrafted.com/d040f8afb48144a5bebba9e7217f85ce/r/cb21817008c240789eaaa68de8a591bf/1/2026_SoCo_Digital_Guide_FINAL.pdf#page=14) and [local mural guide](https://www.austintexas.org/austin-insider-blog/blog/post/austins-best-murals/). All sign faces, illustrations and menu text in the game are original. The landscape mural is fictional.

At **1415** the main roof now sits at 34.46 m above lake level. The model retains the City frontage because the mapped projections disagree. The counter follows the sidewalk slope. At **1421** the serving wall sits 1.56 m behind the roof edge and the main roof is at 36.34 m. A smaller awning follows Elizabeth. Patio locations, paint, parking spaces and awning slopes need independent current reference views.

## Roof measurements

The [profile tool](../pipeline/congress_scan.py) samples the visible triangle geometry at centres of 50 cm cells. It compares the roof with the highest USGS class 6 observation per cell, using the [same scale and flight](setbacks.md) as the city survey. Each row in the [profile table](congress-roofs.csv) covers one metre of depth measured from the City edge. The strips omit one metre by each neighboring wall and three metres on the northern side of 709. The irregular rearmost metres are excluded. Only cells observed in both datasets contribute to a comparison. Unpaired cells are counted. A blank value means missing data.

| Frontage | Paired cells | Prior error (m) | Revised error (m) |
| --- | ---: | ---: | ---: |
| State | 2,075 | 1.040 | 0.390 |
| Paramount | 3,593 | 3.145 | 0.145 |
| 709 Congress | 474 | 0.883 | 0.585 |
| 701 Congress | 5,297 | 7.155 | 0.390 |
| 1415 South Congress | 807 | 2.240 | 0.010 |
| 1421 South Congress | 793 | 2.928 | 0.250 |

Each error is the median of the populated strips' median absolute cell differences. This gives each metre equal weight. The earlier comparison uses commit 1717298. Both versions sample 13,049 historical returns. The revision has 13,039 paired cells. Nine observations at the Paramount and one at 701 lack a rendered overhead surface. The first State strip has no usable returns. High signs, irregular edges and roof equipment can cause large local differences. The source survey also informed the model, so the numbers measure fit to that survey only. They do not verify present-day exterior finishes, architect heights or visual equivalence.

After fetching the survey sources and installing the pipeline prerequisites, run `python pipeline/congress_scan.py --check` from the project root. The [geometry tests](../tests/theatres.test.ts) cover sidewalk clearance, support endpoints, sign coordinates, the Elizabeth lane, eye-level clearance and prior saves.
