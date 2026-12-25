# The streets over the creeks

Thirty streets cross Waller, Shoal and West Bouldin Creek on low bridges. The 10 m elevation raster has no bridges in it, so in the game 25 of these streets dropped 1 to 5 m into the creek and climbed out on the other side. The other five lay across it like dams. They now run level, with walls, abutments, piers, rails and footways, and the creek passes below.

| Creek | Streets |
|---|---|
| Waller | East Cesar Chavez, Third, Fourth, Fifth, Sixth, Seventh, Eighth, Ninth, Tenth, Eleventh, Twelfth and Fifteenth (two roadways each), Eighteenth, Twenty-first, Twenty-third and Twenty-fourth; Martin Luther King; Red River twice; Trinity; San Jacinto twice |
| Shoal | West Ninth, Tenth, Twelfth and Twenty-fourth; North Lamar |
| West Bouldin | Barton Springs Road |

- `src/creekStreets.ts` holds the levels, walls and rules for movement, from `src/data/creekStreets.json` (15 KB).
- `src/creekStreetBridges.ts` draws the bridges. The street renderer lays its usual asphalt, kerbs and paint.
- `src/creekWay.ts` finds the way round for the infected.
- [West Fifteenth's viaduct](fifteenth-viaduct.md) over Shoal Creek and Lamar came later and uses the same code.

## Where it comes from

- **Levels, edges and slanted ends:** the 2017 USGS flight, which marks bridge decks apart from ground. `bench/creek-axes.ts` lists the streets that sink at a creek, and `pipeline/creek_streets.py` fits a deck to each. East Fifth, Sixth and Seventh and Barton Springs Road are arches under a fill, which the flight files as culverts.
- **Height above the bed:** measured in the game by `bench/creek-clear.ts`, after the [beds](creek-beds.md) were cut.
- **Whether they still stand:** all 30 were compared with the City's aerial of early 2025. All are there with the same outline except one: the bridge at East Fourth was widened about 5 m to the north for the new railway station, and is drawn that wide. Its ends on that side are read from the picture and approximate.
- **Street photographs:** open ones from December 2026 show only East Eighth and East Cesar Chavez. A photograph of August 2026 shows East Third's concrete balusters and T-shaped piers ([The Confluence](confluence.md)). At the others the newest are from 2016 to 2019, too old to rely on.
- **Estimated:** that all are flat decks, the four arches too, girder depth, the number and place of piers, the pattern of the railings and the thickness of the walls.

At East Twenty-fourth half of the bridge was closed for work in the 2025 aerial. What it looks like since is not known.

## Movement

- People, cars and the infected cross level. They can also walk or wade beneath: every deck has at least 2.5 m below it.
- Rails hold on the bridge itself. Beside the raised street next to it one can step off the edge.
- Round each bridge lies a small field of steps for the infected, tried against the same walls and ground that stop a walker. It is laid out in short slices the first time one of them comes near.
- Cars in an older save that stood in the dip are set on the bridge. One that is parked below it now stays there.

## Still open

- East Second is mapped over Waller Creek where there is no bridge. It is a piece of its own.
- The railway beside East Fourth is not there yet.
