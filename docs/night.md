# The dark

| What | Where | Numbers |
| --- | --- | --- |
| Night sky light and moonlight, with the grid and without | `nightSky`, `moonlight` in `src/darkness.ts` | 0.44 and 0.30 with, 0.25 and 0.31 without; times the Brightness setting, 1.2 on a phone, and up to 1.9 from high up |
| Headlamp | `worn` in `src/headlamp.ts` | 46 m; half as bright 22 degrees off its middle as in it and gone by 43, over a weak spill to the sides, weaker still on what you hold (`HELD`); trails the head by 70 ms; narrower and longer down a scope |
| Car lights | `carLamps` in `src/headlamp.ts`, `src/drivingLamps.ts` | 62 m from the nose; one lamp gone under half hull, failing under a quarter, out for 0.4 s after a hard crash. They hang below a face and two metres ahead of the driver, so they have a falloff of their own: `lampLow` lifts the beam to whoever stands close before the hood, `lampCar` keeps a face about the same from 3 to 9 m from the seat, close by the light falls on it from higher than the lamp is, and the road below keeps what it had |
| Friends' lamps | `src/friendLamps.ts` | a light in the lamp they wear (`headlamp` in `src/survivors.ts`), a red one behind, all in one draw; no wider than the lamp until 8 m, so that a face shows; none on the plain body that stands in until theirs is loaded; at High the nearest friend within 90 m also lights the street, as far as the first wall |
| Parking decks | `shadeDecks` in `src/darkness.ts` | the two nearest: the sky's light falls to a seventh, softer within 9 m of an open edge |
| Lobbies | `src/roomLight.ts` | lamps at about half; by night the windows are dark blue over a warm street; one in five has most of them out, one in six flickers; red door signs on batteries in a blackout; the fewer lamps, the more the headlamp shows, up to 2.2 times close by and never on the wall at the far end, which would outshine whoever stands before it |
| The evening | `lamplight`, `keys` in `src/skyLight.ts` | windows, signs and the Capitol come on with the height of the sun: a third of the way at 17:00, nearly full by 17:40, when a new game begins, always ahead of the dark. The horizon is gold from an hour before sunset; the light of the sky on a face stays as at noon until the sun is down |
| Street lamps | `src/pools.ts`, `src/poolLight.ts` | pools of their light on the asphalt, and on whatever is painted or lies on it: `streetLit` marks what a batch lays flat on a street, or by night a white line is darker than the road |
| The blackout | `failing`, `dips`, `bangs` in `src/gridPower.ts` | 13.6 s: the lights sink, then go block by block from the lake north, the Capitol last |
| Smoke over the town | `src/plumes.ts` | four columns, one draw, never in front of the Capitol |

The number of lights in the scene never changes, because three.js would make every shader again. The headlamp and the car's lights are therefore one spotlight, and it has a stand-in like the others (`src/steadyLights.ts`). Its falloff is the game's own: a spotlight whose `decay` is negative gets it, in the lighting chunks `patchLights` changes.

Shaders that take no lights (smoke, dust, blood, marks) are black in the beam unless they ask for it: `beamGlsl` and `beamUniforms` in `src/darkness.ts` give what the headlamp adds at a point, in view space. Blood's red is held up after dark so that it is not soot (`src/bleed.ts`); in the beam it is lit, so there most of that is left out (`lampOn`).

The headlamp must not turn a face white. `lampNear` and `lampFall` in `src/darkness.ts` see to that: from one metre to eight a body gets much the same light, so bodies need no rule of their own, and from there it falls, to about a half at sixteen, so that the eyes come before the face. In pictures at High the brightest twentieth of a head (a pale walker, a city officer, the Drowned from 2 to 6 m, a friend at 1.8) stays between 135 and 160 of 255 all the way in, and eyes, mouth and sores can be read. With the most light at 4.5 m it once reached 200 there, and a runner's face was a white patch. `wornLight` is what the lamp gives at a point whichever way it faces: a hanging face gets a little of it back (`faceFill` in `src/actorLight.ts`).

Being hurt (`src/hurt.ts`) closes the edges of the picture in by day. After dark they are black already, so by `nerves.dim` (0 by day, near half under lit street lamps, 1 in a blackout) they are left at about a third of that and red comes in over them with the heart, and the last moments stay clear for the lamp on the face above until the black.

The gloves (`src/gloves.ts`) have a sheen of the sky painted on them, which no light makes: `sheen` in `src/spatter.ts` takes it away with the light, or they would glow in a dark street, and the blood on them too.

Eyes shine by the headlamp's own strength, so they also show in dark lobbies and parking decks. From eight metres they are half as bright again, except at Low, where light is added to finished colours and is strong enough.

The grid fails at 10:00 on the second day (`outageHour` in `src/gridPower.ts`). A run can name another hour in `State.outage`; no game does so now, only tests and pictures. Friends are told that hour with everything else about the run. It is heard as four transformers going at the edges of the city, each just after its flash (`grid` in `src/audio.ts`), by the run's own clock, so that a pause holds them too. The flashes and the sweep follow from the hour alone, so everyone sees the same.

A new game begins at dusk (`usualHour` in `src/opening.ts`, 17:40) and a game hour takes four minutes of play (`usualClock`) unless another clock is picked in Settings. By that clock it is dark after a little over three minutes, a herd sets off after seven, the sun is back after fifty-one and the grid fails after sixty-five. Saved games keep their hour and their clock, which is only lent to Settings while one is played (`lend` in `src/input.ts`). Settings saved with the half hour of before are put to four minutes once (`quickened` in `src/input.ts`), for any choice used to save the clock with it; other clocks, and half an hour picked since, stay. With `?debug=1` it begins in the morning, for pictures and measurements to compare.

Waits are set down in game hours for a clock of half an hour to each. `Simulation.after` stretches them by a faster one, so a cache is empty as long in play by either; new waits belong there. Breaches are stretched by two at most (`waveStretch`), so they come more often by a faster clock, but by less than the hours do. Changing the clock in a run leaves what is under way as far off as it was (`setClock`).

Any shader that reads `gridPower` or `redLight` and has fog reads them for its own block while the grid is failing (`gridShare`).

The street behind the menu follows the Brightness slider, and all of the menu but that row steps aside while it moves, by mouse, finger, keys or pad (`src/main.ts`, `aside` in `src/ui.ts` and `src/style.css`).

`bench/night.mjs` takes the pictures and measures how far a body stands out from the street by distance.
