# The LBJ Library's terrace

The LBJ Library stands on a plaza of its own, held six metres above the lawn by walls of travertine. The game's 10 m terrain had turned those walls into a gentle grass slope, with a plain ring in it where the fountain is. The plaza is a level of its own now.

| Part | What is there |
|---|---|
| Plaza | A level floor at 50.42, 80 m wide and 90 m deep, of dark squares between pale joints, with a stone bench for a parapet |
| Walls | Travertine in courses, up to 9 m above the lawn on the west side |
| Ramp and court | A ramp 38 m long along the south wall, down to the lower court in front of the auditorium |
| Library | Two long walls that swell towards the ground, set back 3 m under one storey that overhangs all round, and a low dome on its white roof |
| Sid Richardson Hall | Two rows of deep square bays over a glazed ground floor behind round columns, on the plinth that runs south beside the lawn |
| Fountain | A round basin 25 m across, filled to the brim, with one tall jet |
| Beds and flags | Three square beds of shrubs beside the library, two flagpoles above the court |

## Files

- `src/lbjPlan.ts` has the library's own frame, every level and wall, and the way round them. `src/lbj.ts` draws them, the library and Sid Richardson Hall.
- `pipeline/lbj_terrace.py` writes `src/data/lbj.json`, 9 KB: what has to be dug from the terrain so that the lawn reaches the foot of the walls. Run it again after any change to a wall's place.
- `src/wallWay.ts` finds the way round a few straight walls. The Seaholm substation uses it too.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| USGS 3D Elevation Program, 1 m grid, public domain | as served in December 2026 | The lawn, the court, the plaza's level, the ramp's slope |
| City of Austin building outlines and [aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | outlines as in the game, aerial early 2025 | Places of walls, ramp, beds, poles, paving squares and fountain |
| Photographs by ajay_suresh, CC BY 4.0: [the library from the south-east](https://commons.wikimedia.org/wiki/File:LBJ_Presidential_LIbrary_-_UT_Austin_(54984753236).jpg), [the same with parapet and flagpoles](https://commons.wikimedia.org/wiki/File:Lyndon_Baines_Johnson_Library_and_Museum_-_UT_Austin_(54983870232).jpg), [Sid Richardson Hall](https://commons.wikimedia.org/wiki/File:LBJ_School_of_Public_Affairs_-_UT_Austin_(54985039435).jpg) | 10 December 2025 | Shapes, stone, paving, parapet, beds, fronts |
| [Photograph by LBJLibraryNow](https://commons.wikimedia.org/wiki/File:Lyndon_Baines_Johnson_Library_and_Museum_-_1.jpg), public domain | 15 June 2022 | The jet, flags, and the walls seen from the lawn. The aerial of 2025 shows the fountain in the same place and full, and the photographs of 2025 the same library, so this one still holds |

The photographs and the aerial were looked at and measured from. None of them is in the repository.

## How it plays

- **Two ways up:** the ramp on the south side, and the open ground at the north-east corner. The plinth's southern end is level with the land too. Everywhere else the walls stop walkers, cars and shots.
- **The infected know both.** Whoever stands on the plaza is reached by the nearer one.
- **The space under the overhang is open**, and the library is entered as it really is, by the low glazed front between the two long walls at its south end.
- **Older saves load.** Whoever stood on the old slope stands on the plaza, and nobody is left inside a wall, a bed or the basin.

## Not exact

- The library's inner walls, their swelling and the depth of the overhang are measured from photographs, to half a metre. So are the basin's rim and the height of the jet.
- The rooms under the plaza are closed. The number of beams, bays and stone courses is ours where no photograph shows a side.
- The height of the dome is a guess: from the lawn only its top shows.
- The jet stands still. It is drawn as streaks of spray.
