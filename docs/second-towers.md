# Second Street towers and Republic Square

Eleven City outlines between Guadalupe and Shoal Creek, from West Fifth to César Chávez, replace extruded boxes. The plan is in `src/secondTowersPlan.ts` and the drawing in `src/secondTowers.ts`. Ground walls keep the City ring. Upper masses are fitted in the Congress Avenue frame.

| ID | Place | Roof, m above lake | Basis for the massing |
| --- | --- | ---: | --- |
| 733827 | 360 Nueces | 155.6, mast 184.4 | 2017 returns |
| 715486 | 500 West Second | 134.4 | 2017 returns |
| 716408 | 202 Nueces | 133.2 | Built after the flight. Floor count and stepped plan from the architect's description |
| osm-1120921408 | 401 West Fourth | 229.4 | Built after the flight. Published height and floor count, open plaza on the square |
| 699103 | 110 San Antonio | 134.2 | 2017 returns |
| 652898 | 421 West Third | 79.4 | 2017 returns |
| 592780 | 400 West César Chávez | 41.2 | 2017 returns |
| 484690 | 501 West Fifth, federal courthouse | 58 | 2017 returns |
| 530133 | 501 West Third, dance studios | 23 | 2017 returns |
| 505683 | State garage, San Antonio Street | 42.8 at the tank | 2017 returns |
| 633533 | 605 West Fourth | 24.5 | 2017 returns |

## What is inferred

- Facade bay widths, reveal depths and glass tints are read by eye from photographs. None is a measurement.
- The corners and setbacks of 401 West Fourth and 202 Nueces are fitted to published descriptions. The skins of 421 West Third and 605 West Fourth are the least certain.
- The courthouse slots follow the pinwheel arrangement visible in photographs, not a count of windows.
- Shops carry generic trades. No tenant name or logo is reproduced.
- Parking interiors at 505683, 652898, osm-1120921408 and 699103 were cut to the levels that fit below the modelled roofs. See the [parking audit](parking-audit.md).

## The landmark towers beside them

Two towers that already had their own models were corrected in place.

- The Independent (124279, `src/independent.ts`) is now four offset glass masses with dark joints, a terrace that hangs past the east face, an open crown of blades and a screened garage. The offsets are estimated from photographs against the 210 m roof.
- The sail at Second and the creek (1329200) has slimmer, closer white fins over bluer glass.

## Surveyed walks

`pipeline/west_blocks_paving.py` turns the City's 2023 impervious cover survey into about 117,000 m² of sidewalk, plaza, drive and lot panels from Guadalupe to Lamar. The panels stop at the kerbs, at walls, at blocks fitted earlier and at the [creek decks](shoal-creek.md). Run it with `--check` to compare the stored data with the survey. The mapped sidewalk centrelines are clipped inside the same limits.

## References

Looked at only. Nothing was copied or traced.

- Wikimedia Commons: photographs of the 360 Condominiums from 2009 to 2021, "The Northshore Austin", and the December 2025 skyline photographs 54987239041 and 54987491839 (CC BY 4.0).
- Flickr, Creative Commons sets of Second Street, the creek and the towers.
- Project pages by Handel Architects and Thornton Tomasetti for 202 Nueces. Coverage of 401 West Fourth by Urbanize Austin, Building Design and Construction and CultureMap.
- © OpenStreetMap contributors (ODbL) for building parts and names.
- USGS 3DEP Texas Central 2017 lidar, tiles 3097433c1, 3097433c3, 3097424d2 and 3097424d4.
- City of Austin impervious cover, 2023.
