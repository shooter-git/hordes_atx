# The Brood

Everybody who was in the lobby when the lights went out, grown into one thing
that has the whole room. It cannot move, so the room is the fight.

## What makes it ours

It is made of the building as much as of people. It has grown along the wiring,
swallowed the lobby's lamp, and holds it: ten arms folded shut over the only
light left in the room. The phones of the people in it are still lit under the
skin. Light goes out from the lamp along its cords in slow pulses, over the
floor, up the walls and under the ceiling, and when it dies the light goes
last. Five of its faces are left. Each dreams by itself until you come in, and
then they all turn to you at the same speed.

Everyone in it is an adult, and so are its crawlers: the upper half of a grown
man or woman, walking on their hands and on their own opened ribs.

No design, model, texture or picture by anyone else was used or followed.

## The room

`src/creatures/lair.ts` grows the tissue to fit each lobby from its own
measurements: a skin over the floor and stairs that climbs whatever wall it
meets and turns back under the ceiling, a web at 5.5 m in any room, cords from
the crown to the walls, and roots to each of eight sacs. Both doors stay clear.
The lobby's own lamps are out, and stay out; the core lights what stands near it
(`hearth` in `src/creatures/flesh.ts`, a term in the creatures' own shaders, so no
other shader in the city is compiled again). It comes up before every blow.

Outside, the growth breaks out round the street door, with sacs hung over it that
are lit from inside and have something turning in them. By day it is the one thing
on the street with no straight line in it; after dark it is the brightest thing at
the foot of the building, from a hundred metres. That is how to tell which building
is taken.

## The fight

`src/creatures/broodMind.ts` holds every number. Standing at the door is out of
reach of everything but the snatch.

| Move | Warning | What it does | Answer |
| --- | --- | --- | --- |
| Slam | A limb goes up to the web and hangs there; it picks its line at 0.62 s, lands at 0.9 s | 18, along a line 1.2 m wide and 7.6 m long | Step aside after it stops following |
| Sweep | A limb drawn out to one side for a second | 14, across the front out to 6.2 m | Jump it, or stand back |
| Snatch | An upper limb folds back; it aims until 0.95 s, throws at 1.28 s | Takes hold up to 15 m off and pulls at 2.2 m a second; 8 if it gets you in | Walk away from it: three metres won, 60 damage or four seconds snaps it |
| Swell | A sac near you fills for 1.35 s, the floor under it lit | 16 within 2.7 m | Leave, or shoot it first |
| Birth | It heaves for 1.3 s | One crawler, every 20 seconds, ten alive at most | |
| Cry | Every mouth open | Calls its crawlers to you | |

**Where the floor lights up is where it will hit.** The cords in the floor come alight
along the slam's line and the snatch's, all across the front for a sweep, and in a ring
round a sac about to burst, growing from its source and brightest before the blow. A limb
drawn back is over your head or lost against the mass, so light also runs down that limb
into its hands. The strengths and times are in `warn` in `src/creatures/brood.ts`; the
lines and rings come from the same numbers in `nest` that decide who is hit.

The slam, the sweep and the snatch each sound different as they draw back: a limb
hauled up with a groan, skin stretching twice along the wall, and a run of cracks and
snarls as the hands open. Hauling you in, it heaves hand over hand every 0.8 s.

- **Sacs** burst when shot: 40 to the Brood, 60 to any crawler beneath.
- **Stages** at two thirds and one third of its 900 health. The gate of arms
  loosens, then tears open. Its hide lets through about a quarter of a shot, the
  core behind closed arms half, and the open core all of it and a tenth more.
  Blasts do half as much again anywhere.
- **Death**: it withers over seven seconds, one limb and one face at a time, or
  bursts if a blast killed it. Any of its crawlers in the room die within four
  seconds. Then it is quiet, and the husk stays.

While nobody is in the room it breathes and gropes, and sometimes stops, all at
once, and points every hand at the door.

## Its crawlers

Born folded, they take 1.6 s to unfold and can be shot meanwhile. A little under
half go up a wall and out along the web to wait. One above you lets go of the
ceiling with 0.9 s of warning (grit falls, and it shrieks) and hits for 10 if
you are still there. Shot off the web, it falls.

## Files

Sculpts: `pipeline/creatures/brood/`, `pipeline/creatures/broodling/`, on the kit
in `pipeline/creatures/flesh.py`; `build.py` bakes, `lair_paint.py` paints. Drawn by
`src/creatures/brood.ts` and `src/creatures/broodling.ts`.

| | Triangles near, middle, far | In the build |
| --- | --- | --- |
| Brood | 26,000 / 8,000 / 2,400 | 0.70 MB |
| Crawler | 7,000 / 2,400 / 900 | 0.18 MB |

The tissue in the room is one more mesh, grown when you go in, and the door's another.

After a build, `node bench/lairs.mjs dist out High street lobby brood strips`
draws it in its lobbies.
