# Darrell K Royal-Texas Memorial Stadium

The stadium was one closed block with seats painted on. It is open now: one can walk in from the street, down the tunnel to the grass, up through the halls and ramps, and to the highest row, 51 m above the field. The plazas and streets round it are new as well.

| Part | What is there |
|---|---|
| Field | Turf at 30.25 with yard lines, numbers, burnt-orange ends that read TEXAS and LONGHORNS, two goals and the benches' sidelines |
| Horseshoe | Lower rows on three sides, a hall behind them at 35.2, the main hall at 45.1 (44.2 on the east side), the club rows, two upper decks from 62.85 and 65.4 up to 81 |
| Ways up | Four ramps in the round towers, one long stair in the south-west, short stairs out of every opening in the seats |
| Tunnel | From the glass hall on DeLoss Dodds Way to the grass, 12 m wide. Every car, bus and fire truck in the game fits |
| South end | The bowl of 2021 with its sloping band in burnt orange, the dark board above it, the terraces beside it and the brick building with two round towers |
| Fronts | Slanted ribs in the west, brick piers and blue glass in the north and east, five round brick towers with glazed tops |
| Plazas | The memorial plaza in the north-west with its flags, brick band and soldier; the plazas in the north-east and south-east; the walk, terraces and zigzag ramp in the south-west |
| Streets | The buses' carriageway south of DeLoss Dodds Way, its planted islands with yellow kerbs, the brick-red cycle tracks on Robert Dedman Drive, 95 crosswalk bars, slanted stalls on San Jacinto |

## Files

- `src/stadiumPlan.ts` has every floor, wall, rail and closed mass, `src/stadiumKit.ts` the parts they are made of. Nothing in them draws.
- `src/stadium.ts` draws the stadium. `src/stadiumGrounds.ts` draws the plazas from `src/groundsPlan.ts`.
- `pipeline/stadium-ground.mjs` writes what has to be dug or filled in the terrain, `pipeline/stadium-routes.mjs` the net the infected walk by. Run both, in that order, after any change to a floor or a wall.
- `pipeline/stadium_grounds.py` writes `src/data/stadiumGrounds.json`, 12 KB: the plazas' outlines, trimmed to the kerbs as the game draws them. Run it again after a change to a street there.
- `src/stadiumCrowd.ts` lists the crowd, the finds and the cart.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| City of Austin [aerial](https://data.austintexas.gov/stories/s/ranj-cccq) and building outlines | early 2025 | Rows, aisles, openings, towers, everything on the ground outside |
| USGS LPC TX Central B1 2017, public domain | January 2017 | Heights of the horseshoe, the decks and the lights, which the aerial of 2025 shows in the same places |
| [Photograph by ajay_suresh](https://commons.wikimedia.org/wiki/File:Darrell_K_Royal%E2%80%93Texas_Memorial_Stadium_-_Texas_Longhorns_(54983869867).jpg), CC BY 4.0 | 10 December 2025 | Round towers, brick, glass |
| Photographs by Johntex, CC BY 4.0: [one](https://commons.wikimedia.org/wiki/File:20260905-Cam_Coleman_Texas_Longhorn.jpg), [two](https://commons.wikimedia.org/wiki/File:UT_QB_Arch_Manning_20261121_1080px.jpg) | 5 September and 21 November 2026 | Turf, walls round the field, lower rows |
| Mapillary photographs by mly_aus01, CC BY-SA 4.0: [west](https://www.mapillary.com/app/?pKey=2779293172381702), [north-west](https://www.mapillary.com/app/?pKey=1892091130947840), [north](https://www.mapillary.com/app/?pKey=758467598061267), [north-east](https://www.mapillary.com/app/?pKey=3939684159413565), [east](https://www.mapillary.com/app/?pKey=495916591600144), [south-east](https://www.mapillary.com/app/?pKey=1404787883210081) | 10 October 2017 | The fronts on the street. They are the only open street photographs there. The aerial of 2025 shows the same walls, towers and piers; the south, which has been rebuilt, was not taken from them |
| The builders on the south end: [Metal Architecture](https://www.metalarchitecture.com/projects/darrell-k-royal-texas-memorial-stadium-austin-texas/), [Alucobond](https://www.alucobondusa.com/blog/new-stadium-end-zone-stands-out-with-first-ever-seating-bowl-team-logo-clad-in-alucobond-plus/) | 2021 | What it is made of, the size of the board |
| [Regents' agenda](https://www.utsystem.edu/sites/default/files/offices/board-of-regents/board-meetings/agenda-book-facilities-planning/11-2024FPCCpp138-170.pdf) | November 2024 | Work on the west side and the corners up to 2026 |

The photographs and the aerial were looked at and measured from. None of them is in the repository. No Google imagery was used.

## How it plays

- **In from anywhere.** The plazas lead to the halls, the halls to the ramps and seats. A test walks the whole place in half-metre steps, reaches the grass, every ramp and the top row, and falls from nowhere.
- **Cars drive in** by the tunnel, round the goal and out again.
- **Lorries go in by the north.** The way for vehicles passes on either side of the bronze before the glass hall, between two brick piers and down the tunnel to the grass. The ground beneath the stands is bare concrete.
- **One sees from seat to seat.** Only the towers and closed blocks count as cover when the game leaves out what cannot be seen (`src/congressWalls.ts`). The stands, decks and glass do not.
- **The infected know the way.** They follow a net of 3,750 places over all five floors to whoever hides there.
- **A last crowd** of 24 stands on the grass, in the halls and on the decks. They are drawn from the two districts beside the stadium, so the city holds as many as before.
- **Finds:** a scoped rifle in the top rows of the west deck, fireworks high in the north, a shotgun in the main hall, a bat on the field, a pipe bomb in the south, two crates of ammunition and a golf cart on the sideline.
- **Older saves load** and gain the finds and the cart. Nobody is left in a wall, and a car that stood in the block stands on open ground.

## Not exact

- The halls' inner walls, the undersides of the stands and the rooms behind the glass are ours: no open photograph shows them. The rooms are closed.
- Heights of the south end are worked out from photographs and storey counts. It was built after the flight of 2017.
- The real balcony in the south has the outline of a longhorn. That is the university's mark, so ours is a plain sloping band. Its logo, and those of the conference and sponsors, are left out.
- The structures added on the south corners and at the top of the north side between 2024 and 2026 stand where the aerial shows work, in a shape we guessed.
- The south-west terraces and their ramp lie on the slope as the aerial shows them. Their steps and exact levels are not known. The site fences and containers seen there in early 2025 are left out as temporary.
- Of the bronzes, the soldier stands where it is mapped, and Julius Whittier where a nameless statue is, probably his. Earl Campbell and Ricky Williams are only known to stand at the south-west corner. The figures are simple shapes and no likeness. Those of Darrell Royal and Joe Jamail are missing, because no open source gives their place.
- The practice building south of the stadium, opened in September 2026, and the ground of the arena begun in December 2026 are not built yet.
