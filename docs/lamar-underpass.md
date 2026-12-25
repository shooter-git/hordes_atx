# North Lamar under Third Street and the railway

North Lamar drops between two retaining walls and passes under the Union Pacific railway and West Third Street. The 10 m elevation raster drew that as a soft valley, with Third Street and the track running down one side and up the other. The street now has its walls, and both crossings are level with the banks.

`src/lamarPlan.ts` holds the plan, the levels and the rules for movement. `src/lamarUnderpass.ts` draws the walls and bridges. The street renderer lays its usual asphalt, kerbs and paint.

| | Height above the lake |
|---|---:|
| Lowest point of the street, 40 m south of the railway | 5.4 m |
| Street below the railway | 6.1 to 6.7 m |
| Railway bridge | 12.6 m |
| Street below Third Street | 6.8 to 7.6 m |
| Third Street bridge | 12.7 m |
| Street where the walls end, near Fifth Street | 14.4 m |

The headroom is 3.7 m at the tightest corner, at the north side of Third Street.

## Where it comes from

- **Levels:** `pipeline/lamar_underpass.py` fits ground returns of the 2017 USGS flight every 4 m, with the street and the ground above it kept apart at the walls. The flight's returns also give the lines of the walls and the two decks.
- **What is there now:** two photographs of 16 December 2026 on Mapillary, [one](https://www.mapillary.com/app/?pKey=1188678677180487) and [another](https://www.mapillary.com/app/?pKey=1537538244980988), by aHS, CC BY-SA 4.0. They show the walls and both bridges where the 2017 flight has them, a painted mural on both walls, and a railing along the top. They were looked at and are not in the repository.
- **Estimated:** the depth of the girders, the shape of the pier's openings, the railings and the thickness of the walls.
- **The paintings are our own.** The real mural is somebody's work, so the walls have simple hills and flowers in similar colors, not a copy.

Third Street lay 5.4 m south of its bridge in the street file, and two sidewalks ran through the walls. `pipeline/build.py` moves these onto the measured lines. No road, sidewalk or point was added or removed.

## Movement

- Anyone on a bridge stays on it, and anyone more than about a metre below it passes under.
- The walls stop people and cars from below. The railings stop them above, and there is one on each side of both bridges.
- The infected walk round the ends of the walls, or over a bridge by its ends, instead of straight at a wall.
- Cars and dropped things from an earlier save are set on the new street or bank.

The track runs 43 m to each side of Lamar and stops there. The rest of the line is a later piece.
