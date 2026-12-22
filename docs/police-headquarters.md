# Austin Police headquarters

From the corner of East Eighth and the frontage road, climb the steps to the dark glass doors. The brick wall beside them carries the name. South of the building a fenced lot runs down to Seventh, with its rolling gate stopped part way.

City outline 651650 joins five structures: the 1982 headquarters at 715 East Eighth, the former Municipal Court at 700 East Seventh, the department's main garage, a bridge and the patrol building beside Waller Creek. Outline 490474 is the second garage across Eighth. Both keep their original ids and ground boundaries.

## References

| Part | Visible evidence | Source |
| --- | --- | --- |
| Front from Eighth | Two brick masses with a stepped, glazed recess between them, rounded bands under each ribbon of windows, folded wall planes, steps, two poles and a mast | [2005 photograph](https://commons.wikimedia.org/wiki/File:AustinPoliceHQ.JPG), public domain, WhisperToMe |
| East wall | Dark blue banner, planting and the frontage road | [Community Impact, September 2020](https://communityimpact.com/central-austin/public-safety/effort-to-reimagine-austins-downtown-police-hq-set-to-begin/) |
| Former court | Brick piers, ochre panels, a deep ground floor and wide steps | News and visitor photographs of 700 East Seventh |
| Barriers | Red and white plastic barriers across the approach | 2020 news photographs |
| Plan and uses | [Headquarters](https://www.openstreetmap.org/way/328649852), [patrol building](https://www.openstreetmap.org/way/328649864), [main garage](https://www.openstreetmap.org/way/328649883), [second garage](https://www.openstreetmap.org/way/379166000), [fence](https://www.openstreetmap.org/way/987871072), [gate](https://www.openstreetmap.org/way/987871075) and drives | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright) |

The department has used the building [since 1982](https://library.austintexas.gov/ahc/subject-guides/austin-police-department). Photographs were looked at and not copied. The game uses plain lettering and a blank disc where a seal would be.

## Heights

Roofs follow the 2017 USGS flight (tiles 3097433c1 and c2), in metres above the lake.

| Roof | Height |
| --- | ---: |
| Main block / stair / plant | 35.97 / 38.50 / 39.62 |
| Wing with the name | 31.73 |
| Former court | 25.30 |
| Link, low wing and dock | 20.30 / 18.95 / 18.00 |
| Main garage, west and east decks | 21.85 / 20.30 |
| Patrol building | 28.03 |
| Entrance court | 14.50 |

Against the highest building return in each half-metre cell, a metre inside the outline, 651650 has 23,978 cells with a median difference of 0.04 m and a 90th percentile of 1.66 m. The largest is 32.17 m, at a gap between roofs that the model covers. The second garage has 10,740 cells, a median of 0.34 m, a 90th percentile of 1.86 m and a maximum of 10.07 m. The same flight was used to set the heights, so this checks the fit and is not independent evidence.

## After dark

Lamps in the entrance soffit, over the name, in the corner bed, along the foot of the east wall and above the banner light what they stand by. Offices keep more windows lit than their neighbours do, in uneven groups. The yard and the lots have poles in the fence line and lamps on the walls, and both garages burn their ceiling fittings. None of these fittings was surveyed. They all go out with the power grid.

The glow is part of the shared building material: a surface stores its distance from a row of lamps in reserved texture coordinates (`floodBrick`, `floodWall`, `floodPool` in `src/windowGrid.ts`), and the ground reads the street lamp map. It costs no extra lights or draw calls.

## What is inferred

- The south and west walls of headquarters, their ribbon windows, both garage facades and every wall of the patrol building.
- The rolling doors, their sign and the use of the drive beside the garage as the sallyport.
- The levels of the garage facades. They follow the three playable decks, so the real decks, ramps and lamps show through the openings. The view passes, but the low wall and the cables above it still stop people and bullets.
- Repairs, sealed cracks, oil and wheel stops in the yard and lots. Brick size, movement joints, and the stains below copings and sills.
- Stalls, trees, the card reader and the position of the gate. The fence follows its mapped line approximately. The poles stand 4 to 7 m from their mapped nodes because the photographs place them in the entrance court.
- The six barriers at the steps, from other scenes of the same kind. A way through is left on both flights.
- The southbound frontage road was drawn as two lanes over a four-lane street. The drawn road is now 13.2 m wide between the same junctions. The simulation keeps the City centreline.

The main garage's playable entrance now fits the garage itself. Its earlier approach used City drive 704737, which leads to the sallyport.

Run `node --import tsx --test tests/police-hq.test.ts` for the outline, roof, step, fence and saved-game checks.
