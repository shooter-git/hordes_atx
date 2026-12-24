# Street paint

Every street without a fitted plan of its own used to get a double yellow line, two dashed lines and two edge lines, whichever way its traffic ran, and a crossing only at a signal. Nearly 28 km of them are one-way.

## What is surveyed

The City of Austin keeps an inventory of its markings, edited daily. `pipeline/street_paint.py` ties each record inside the edge of play to a street of `world.json`, by its distance along the street:

- 1,007 crosswalks with bars and 14 with plain lines
- 861 stop lines and 17 yield lines
- arrows, ONLY and BUS, bicycle symbols, sharrows, green pads
- the ends of parking stalls

Lane counts, directions, turn lanes and bicycle lanes are OpenStreetMap's. A street has lane lines only where the City's long-line inventory says it is striped. Kerb parking comes from the City's count of spaces. All were read on 24 December 2026.

Bus lanes are red between the first and last red word or arrow the City records on San Jacinto, Trinity and West Fifth, and on Guadalupe south of 17th and Lavaca south of 15th, as seen in the City's aerial of January 2025.

## What is worked out

No source gives the place of a lane line across a street. `sectionOf` in `src/streetPaint.ts` shares the asphalt out: gutters, bicycle lanes and parking at their usual widths, the rest among the lanes, 3.6 m at most. Where the mapped street is too narrow it gives up parking, then width, then a lane, but never a direction. When a street's width is corrected the paint follows by itself.

Marks take the City's place along the street and the middle of the nearest lane across it. A crosswalk that spans most of the street reaches both kerbs. One that would lie on the crossing street is moved back to its edge.

## What stays

The fitted blocks downtown, Congress and South Congress, 12th Street west of the Capitol, the park's own streets and Interstate 35 keep the paint they had. Signals keep their places. Posts and rubber kerbs beside bicycle lanes are a later piece.

## Known gaps

- Bicycle tracks mapped as their own ways, such as the two-way track on Rio Grande, aren't drawn yet.
- About 10 km of street has no match in OpenStreetMap's current map and keeps the old paint. Much of it is Interstate 35 and streets that have since moved.
- Lanes change count at a point, without a taper.
