# Waterloo Park and the blocks around it

December 2026. The park is drawn as it stands in late 2026. The blocks around it follow the City of Austin 2023 building register and © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)), with roofs that stood in 2017 from the [USGS Central Texas lidar flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/). No photograph or aerial is in the repository, and no Google imagery was used.

## The park

Moody Amphitheater and the park round it opened in August 2021. Nothing was found that says it was rebuilt since: the City's aerial of early 2025, the photographs of August 2026 and the venue's own plan for 2026 agree.

| Part | What is there |
|---|---|
| Stage | A concrete floor 1.3 m above the hard ground before it, with six broad steps along the whole front, and a curved wall behind |
| Canopy | Nine great beams and six across, 6.1 m apart and turned 18 degrees, with several layers of thin white tubes, on thin white columns. Its underside is 7.7 m above the stage |
| Rooms | Under the plaza north of the stage: a lounge with a glass front on the court, a dressing room, a door to the stage and one to the yard |
| Yard | The sunken yard behind the rooms, open to the north by a gate: a walled plant, racks of barriers, a tour bus |
| Plaza and terrace | The roofs of the rooms and the ground west of the stage, 3.4 m above the stage, with the oaks of the Tree Deck |
| Lawn | Three pieces between two paths, a kerb, granite paving with chairs, and the control desk under its black cloth |
| Hill | Held by a ring-shaped path on a wall over the pond |
| Pond and inlet | The round intake with its open roof, the service hall, two concrete spits, walls all round, loose stone on the west bank |
| Creek | Waller Creek from the weir to the pond: still water from wall to wall, a ribbed wall in the east, a ledge of limestone and a green bank with an oak in the west |
| Skywalk and bridge | Both can be walked on and passed beneath. The old Fourteenth Street bridge has two arches on one pier, a balustrade, and a brick drain in its solid west end |
| Play area, Lebermann Plaza, gardens | Climbing logs, limestone blocks, beds of shrubs and agaves, the oak with its steel ring, a food truck |

### Files

- `src/waterlooPlan.ts` holds the plan: walls, doors, levels, paving, trees, what one stands on (`waterlooDeck`), what stops a body (`waterlooBarrier`) and what stops a look or a shot (`parkShut`).
- `src/waterloo.ts` draws it, near and far.
- `pipeline/waterloo-ground.mjs` writes `src/data/waterloo.json`, 20 KB: the ground dug and filled for the park. `src/waterlooGround.ts` reads it. Run it again after a change to walls or levels. It needs the City's contours in `raw/real-austin/contours21`, as fetched by `pipeline/creek_beds.py`.
- `src/waterlooCrowd.ts` lists the crowd and the finds.
- `src/waterlooWay.ts` sends the infected round the walls, through the doors and onto the walks. Its list of places comes from `pipeline/waterloo-ways.mjs`, about four minutes. Run that again after a change to walls.

### Where it comes from

| Source | Date | Used for |
|---|---|---|
| [City of Austin aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | early 2025 | Lines of walls, beams, paths, lawns, beds, pond, yard and trees |
| [City of Austin two-foot contours](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/ELEVATION_contours_2021/FeatureServer/0), public domain | flown March 2021 | The ground, the plaza at 23.2 m, the pond's walls. The park was all but finished then |
| Photographs by Nv8200pa, CC BY 4.0: [amphitheater](https://commons.wikimedia.org/wiki/File:Moody_Amphitheater_Waterloo_Park_Austin_Texas_2026.jpg), [oaks](https://commons.wikimedia.org/wiki/File:Oak_Trees_Waterloo_Park_Austin_Texas_2026.jpg), [playscape](https://commons.wikimedia.org/wiki/File:Playscape_Waterloo_Park_Austin_Texas_2026.jpg), [skywalk](https://commons.wikimedia.org/wiki/File:Suzanne_Deal_Booth_Skywalk_Austin_Texas_2026.jpg), [inlet](https://commons.wikimedia.org/wiki/File:Waller_Creek_Tunnel_Inlet_Austin_Texas_2026.jpg), [creek](https://commons.wikimedia.org/wiki/File:Waller_Creek_Waterloo_Park_Austin_Texas_2026.jpg) | 19 August 2026 | Heights of stage, walls and canopy, the columns before and on the stage, ivy, railings, chairs, surfaces |
| © OpenStreetMap contributors, ODbL: [canopy](https://www.openstreetmap.org/way/958516771), [skywalk](https://www.openstreetmap.org/way/855449621), [bridge](https://www.openstreetmap.org/way/970507263) | December 2026 | Names, lines of the walks |
| The venue's [seating programme](https://cdn.prod.website-files.com/602e8a6244132fbe18e04337/691f5f6763f4178a958b9252_Moody_Amphitheater_PSS_Deck_2026-2.pdf) and [information](https://www.waterlooparkamp.com/information/) | 2026 | Which part is what: Tree Deck, terrace, lounge, control place, entrances |
| [Architectural Record](https://www.architecturalrecord.com/articles/15387-moody-amphitheater-and-waterloo-greenway), [the engineers](https://www.sgh.com/project/waterloo-greenway-moody-amphitheater/), [Waterloo Greenway](https://waterloogreenway.org/a-look-at-moody-amphitheater-construction/) | 2021 | How the canopy is built, what lies under the plaza |

Heights of the stage (19.8 m), the foot before it (18.5), the walls (24.5) and the underside of the canopy (27.5) were solved from the photograph of the amphitheater, with the camera fitted to places known from the aerial. All levels are metres above the game's lake.

### The creek and its level

The channel's edges were read at some thirty places between the pond and the weir, to about half a metre: off the aerial, and in the shade of the bridge and the trees off the photograph of the creek. The bridge (11.4 m wide), its pier and the bar of gravel above it come from the same two. The camera of the creek photograph was fitted to them, and the game can be pictured from the same place.

- **Level.** The contours of 2021 give bounds, not a number: 14.06 m runs along both edges of the water up to the weir, 13.45 m crosses it only where the pond begins, so the creek lies between them, and above the weir between 14.06 and 14.67. The photograph shows it as high as the pond but for a thin line across, aslant from the end of the ramp's wall. So the pond and the creek up to that line stand at 13.60, the water above it at 13.66. A riffle at the bridge comes down from 13.85, and the weir from 14.48. These last two are estimates within the bounds.
- **Depth** is not known. It is ankle-deep over the concrete floor by the pond, knee-deep above it.
- `src/creekWater.ts` draws the creek north of the weir and south of the pond, `src/wallerWater.ts` the pond and the creek between them. All of it is one mesh in one material. Each vertex of the park's water carries the colour of its floor and a mark in `uv.x`: from 0 to -1 the old creek clears over the last 17 m above the weir, from -1 to -2 the water breaks white. Every other creek has 0 there and looks as it did.
- The boulders of the weir follow the aerial. The single stones in the fast water and along the weir's banks are ours. None of them is in anybody's way.

### How it plays

- **The stage is open.** Its steps run the whole front, a door in the wing leads to the rooms, and from there one gets to the court or the yard. The other wing is shut by the ivy wall.
- **Upstairs** the plaza and the Tree Deck look down on the stage and the lawn over the heads of the walls. One can fire over them, not jump them: the ways down are the stairs and the paths round the outside.
- **The walls are real cover.** They stop bodies, looks and shots, though they are only 45 cm thick.
- **The infected get everywhere** a player can: tests walk 992 pairs of places, and real ones come at a player on the stage, in the rooms, on the plaza, on the skywalk, in the pond and in the creek. They go round the three garages next door too, both ways.
- **A last crowd** of 14 is still here: on the stage, before it, on the lawn, in the court, on the plaza and the terrace, under the oaks, in the rooms and in the yard. They are drawn from the two districts beside the park, so the city holds as many as before.
- **Finds:** a guitar in the dressing room, a scoped rifle on the terrace, a pipe bomb by the inlet, and ammunition in the alley behind the racks of the yard. Older saves gain these, not the crowd.
- **The pond and the creek** can be waded, under both arches and over the weir. One gets out on the limestone ledge, on the banks of earth by the bridge and above it.
- Cars can use the lawn, the wide paths, the bridge and the yard. Walls, rails, columns and trees stop them.
- **Older saves load.** Whoever and whatever stood here is set on the floors and the ground of today, once (`bedRevision` and `roofRevision` 6). Saves made before the creek was dug to its real width are set down in it (`bedRevision` 7).

### Not exact

- **Behind the walls** the layout is ours: the rooms, their doors and what stands in them. Only the glass front and the doors to the yard are seen from outside.
- **Columns.** The real canopy stands on 45. Here are 31: fifteen read off the photograph, the rest where beams cross on the plaza.
- **The night after a show** is made up: loudspeakers, lamps, drums, cases, the bus. On the photograph the stage is empty. So are the name on the north wall and the park signs.
- **By the creek** the single stones, the bushes and what grows on the floor under the water are ours, laid where the aerial and the photograph show such stuff. The east bank's trees are the game's, thinner than the real ones.
- Tree heights and the exact place of single logs, blocks and lamps are estimates. Plants are of the kinds the game has.
- The kitchens, bars and toilets that come for concerts are missing, apart from tents at the Red River entrance.

## Hospital, health buildings and Symphony Square

Plans are in `src/waterlooBlocksPlan.ts`.

| Record | Building | Levels |
| --- | --- | --- |
| 652137 | Dell Seton Medical Center | lidar: bed tower y60.7, entrance wing y52.4, podium y39.1 |
| 466150 | Health Discovery Building, laboratories and garage | lidar: y61.7, garage y40.5 |
| 718847 | Health Learning Building | lidar: y54 to y60 |
| 683588 | Medical office tower with garage podium | 82.75 m register height |
| 726170 | The Waller apartments | 112.46 m register height |
| 596831 | Alexan Waterloo | 108.93 m register height |
| 724656 | Symphony Square offices | 39.19 m register height |
| 714006 | Hotel on East Eleventh | lidar: y63.4 |
| 502069 | Frank Erwin Center | demolished in 2024, height 0 |

Photographs: Dell Seton Medical Center (2020 and 2025), Dell Medical School Health Discovery Building 2020 and Research Building 2016, and WaterlooGreenwayAtRedRiver (2025).

The arena keeps its record for index stability. It has no floors, doors or solid geometry. Its site is drawn as bare ground inside a construction fence with the Red River gate open. The current state of the real site is not confirmed.

Panel patterns, shutter positions, garage screens and the depth of the office tower's sunshades are inferred.
