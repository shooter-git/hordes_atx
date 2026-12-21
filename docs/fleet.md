# Vehicles and driver's views

Every street and lake vehicle, its driver's view and its fitted upgrade kits are modelled by script and loaded from `public/models/fleet/`. The designs, names and liveries are fictional. The Grackle and the paramotor have models of their own in code ([paramotor](paramotor.md)).

## Making them

```bash
pipeline/fleet/build.sh
```

- **Surfaces** (`solid.py`): a body is a function of the curves of its side, front and top views, blended at the edges. It is meshed at about 12 mm and settled onto the true surface, so highlights run smoothly over it. The mesh is then split along further curves: glass, lamps, grilles, wheel arches and panel gaps have exact edges at any level of detail.
- **Vehicles:** `sedan.py`, `police.py` (what a patrol car adds to the sedan), `pickup.py`, `bus.py`, `fire.py` and `small.py`. `cockpit.py` makes the driver's views, `kits.py` the upgrade kits.
- **Finishes:** each vertex names a finish from `src/data/finish.json`.
- **Packing** (`pack.mjs`): three levels of detail share one set of vertices. Ambient light is worked out per vertex, and the result is quantized and compressed with meshoptimizer. All 23 files come to 2.5 MB. No textures are downloaded.

Hubs, tyre radii and overall size match `hulls` and the seats in the simulation; `tests/fleet.test.ts` holds them there.

## In the game

- `src/fleetModel.ts` loads the files once a run is being drawn. Until then, or if one fails, the simpler body built in `src/fleet.ts` is used.
- `src/fleetShade.ts` is the one shader. Reflections come from the skyline probes the windows already used. Panel gaps are drawn from a distance kept in the vertices, so they stay a clean line at any range. Road dirt, dust, scratches, blood and cracked glass come from a small tile made at start, placed by the vehicle's id. The id also picks the paint, inside and out.
- `src/fleetSheet.ts` draws number plates, lettering, dials and screens with the page's fonts.
- Head and tail lamps light with a driver aboard, brake lamps on slowing, and the light bars flash. A wreck is dented, burnt and missing its glass.
- The speedometer and hull gauge read the vehicle, and the wheel follows the steering. Sun falls into the cabin through the windows.

A vehicle is two draws near by (body and glass) and one beyond about 44 m. Under way, its wheels are drawn separately.

| Triangles | Before | Near | Middle | Far |
| --- | --- | --- | --- | --- |
| Sedan | 3,598 | 27,016 | 10,260 | 5,302 |
| Police cruiser | 3,790 | 29,901 | 10,971 | 5,406 |
| Pickup | 3,954 | 28,998 | 10,718 | 5,044 |
| City bus | 3,598 | 36,133 | 13,157 | 4,287 |
| Fire truck | 5,750 | 38,994 | 17,468 | 6,594 |
| Golf cart | 3,314 | 13,724 | 5,078 | 1,626 |
| Pedicab | 4,308 | 13,602 | 4,443 | 1,464 |
| Bike | 2,888 | 6,854 | 2,420 | 811 |
| E-scooter | 1,932 | 4,676 | 1,374 | 312 |
| Kayak | 420 | 4,794 | 973 | 384 |
| Pontoon boat | 1,972 | 15,992 | 4,265 | 1,202 |

## Looking at them

```bash
node bench/turntable.mjs out.png views.json              # seconds, without the city
node bench/showroom.mjs dist out High vehicles fleet kits cockpits pace
```
