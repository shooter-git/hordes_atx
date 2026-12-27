# Congress Avenue from Third to Eleventh

How the avenue is drawn as of December 2026, and what each part rests on. Lengths are in metres.

## What is there

| Part | In the game | Source |
| --- | --- | --- |
| Kerbs, Sixth to Eleventh | The measured line on both sides, within 0.1 | City of Austin impervious cover, 2025 |
| Yellow line | Where the aerial shows it. It drifts about 1 m west on the way down each long stretch | City aerial, 2025 |
| Lanes | Two each way, 3.0 wide. Between Fifth and Sixth a fifth lane for turning | City aerial, 2025, and the City's list of lane markings |
| Bicycle lanes | At the kerb, behind two white lines 0.7 apart above Seventh and one white line below it | The same, and street photographs of 16 December 2026 |
| Green marks over the crossings | Three for each direction at every crossing from Tenth to Fourth, with a white arrowhead | The City's list of markings, 42 records |
| Parking bays | 34 bays cut into the brick, nose in, with a slanted corner at each tree. Their floors are asphalt, with a short line between the cars | City impervious cover and aerial, 2025. The slant is from the photographs |
| Parked cars | 17 stand nose in at the bays in a new game: sedans, pickups and two kinds of Tesla. Each can be driven away | Ours. The bays are real, and which of them are taken is chosen for the game |
| Walks, Sixth to Eleventh | Reddish brick from the kerb to the shops | City aerial, 2025, and the photographs |
| Street trees | The City's list. Twelve move up to 5.2 to the wells in the paving survey: six between Ninth and Tenth, four in the 800 block and two at Seventh. Three trees of a second list stood at the same wells and are gone | City tree inventory and impervious cover |

## No posts

The game used to have white plastic posts between the traffic and the bicycle lanes. They were put up in [November 2020](https://www.safestreetsaustin.org/successful-campaigns-1/congress-m6xam), and the [Bicycle Advisory Council's record of February 2026, page 2](https://services.austintexas.gov/edims/document.cfm?id=472151#page=2) says the lanes need repair. They are gone:

- Photographs from a drive up the avenue on 16 December 2026 show none on the east side from just north of Eighth to just short of Eleventh. They are by the Mapillary contributor aHS, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), for example [2108380519958421](https://www.mapillary.com/app/?pKey=2108380519958421) and [4974860402800967](https://www.mapillary.com/app/?pKey=4974860402800967).
- The City's aerial of 2025 shows none on any block from Third to Eleventh, and none of the hatching they stood in.

The City's list of markings still has the posts as active. Most of its records of that kind carry one and the same date in October 2026, so the date says when the list was loaded and not when anyone looked.

For the west side, and for both sides below Eighth, the aerial of 2025 is the newest source. Posts put back there since would not be known.

## What is estimated

- The width of the brick corners at the trees, 2.6, is judged from the photographs.
- The cars in the bays, and the empty bays between them. They keep out of the traffic lanes, and a game saved before they came does not gain them.
- The size and the two tones of the bricks. The photographs show the colour, and they are too coarse for the pattern.
- The walks at the corners of the cross streets stay in pale stone, as they were.
- The low kerb round each bay is lowered where cars drive in. Its height is ours.
- The slope of the avenue follows the ground of the game, and every line, mark and slab lies on it.
- A builder's container that stood near Ninth in December 2026 is left out, as it will not stay.

The avenue below Third keeps its own drawing, described in [Second Street](second-streets.md). The City's [plan for Congress Avenue](https://www.austintexas.gov/transportation-public-works/congress-avenue) is not built and not drawn.

## Making it again

`python pipeline/upper_congress.py` writes `src/data/upperCongress.json` from the City's files, and `--check` compares. `src/pavedEdges.ts` fits the street to the kerbs, `src/congressLanes.ts` has the widths of the lanes, `src/avenueBays.ts` cuts the bays, `src/data/bayCars.json` lists the cars in them, and `tests/upper-congress.test.ts` holds all of it to the survey.

OpenStreetMap's lines for the avenue are © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
