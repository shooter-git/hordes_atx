# West Second surface lot and promenade

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer) identifies surface parking 690609 and paved alley 521437 in block 0392. This model uses the avenue frame in metres, with u east and v south. All surfaces follow local ground. Asphalt sits 63 mm above grade, below the generic 83 mm driveway cut. The flared crossing ends are part of the adjacent street paving.

## Circulation

* The parking lot extends from u −159.57 to −56.32. The Third Street neck narrows to u −101.6 through −95.76. Colorado opens at v 1139.33–1149.53 and tapers inside to v 1142.14–1147.39. The last four metres on the east step back at v 1143.06.
* [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) provide the [Third entrance](https://www.openstreetmap.org/way/240456359), the [north aisle](https://www.openstreetmap.org/way/240456365), [west link](https://www.openstreetmap.org/way/240456360) and [Colorado drive](https://www.openstreetmap.org/way/240456364). The south row breaks at the two connections. The broad building aprons remain unobstructed.
* [Southbound alley](https://www.openstreetmap.org/way/240456363) paving narrows from 4.88 m near v 1147 to 3.85 m at the Second Street flare near v 1211.6. The model follows the surveyed edges. At the outlet, the centre between the mapped edges lies about one metre east of the historical route line.

## Observed pattern and estimates

The [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) survey in the [flight inventory](flight.csv), 2017 tile 3097433c3, shows two rows of vehicle-height returns. West of the Third entrance the strongest repeating interval between elevated clusters is approximately 2.75 m in the north row and 2.79 m in the south row. A separate line of low returns 55–250 mm above local ground runs near v 1122.8 on the west and 1123.3 on the east, including parts of the row with very few vehicles. This supports an interpretation of concrete wheel stops. Individual locations, lengths, stall counts and paint wear are reconstructed. No comparable sequence was clear along the south row. Parked vehicles in the flight are transient and are omitted.

The surveyed north promenade consists of a shop apron, a 2.2–2.3 m continuous middle path and a curbside furnishing strip. At u −151 the first two surfaces meet near v 1209.93, at u −100 near 1210.39. The [completed corner](https://images.squarespace-cdn.com/content/v1/64593ced9608e2069a89fef7/1684789265099-7QD16H1LRXKFQ3865QVB/The+Austonian-23_2000px.jpg) shows large gray paving sections. The [current paired storefront](https://www.masonslobster.com/wp-content/uploads/2025/04/austin-header.jpg) shows round light tables and metal chairs against the glass to either side of the doors. Exact slab joints, movable chair positions and the small soffit lights beneath the warehouse canopy are visual estimates. The storefronts and street fixtures are separate passes.

Run `node --import tsx --test tests/second-lot.test.ts` to check ground-relative heights, paint, aisle and alley clearance, promenade continuity, café placement and budgets. The lot uses 1,750 asphalt triangles at each detail level. Nearby, 2,262 additional opaque triangles and 16 emissive triangles share the city batches.
