# The creatures

The rare infected (Gorger, Howler, Spire, Brood, Drowned) each have a mind, a
body and a model of their own, on one shared footing in `src/creatures/`.

| File | What it holds |
| --- | --- |
| `beast.ts` | The state every creature carries: phase, move, move time, wounds, torn parts, aim. Saved with the run and packed for the wire |
| `arena.ts` | What a mind may ask of the simulation and do to it |
| `minds.ts` | Which mind runs which kind |
| `fallout.ts` | Slicks on the ground and things in the air |
| `cues.ts` | Named moments: recordings already in the game, layered, with their shake, dust and startled birds |
| `clip.ts` | Moves written as poses |
| `rig.ts` | The skeleton at work: melting between clips, planted hands and feet, looking, soft parts that swing |
| `flesh.ts` | The skin: wet, thin against the sun, open where it is hurt |
| `model.ts` | Loads `public/models/creatures/` |
| `body.ts` | A drawn body: levels of detail, wounds, pieces that fall off |
| `menagerie.ts`, `bestiary.ts` | Gives each creature near the player a body; which kinds have one |
| `limbs.ts`, `carcass.ts` | The Spire's and the Howler's own footing: long limbs solved on any surface (a wall, a ledge, an underside), hanging cords, detail and wounds |
| `scars.ts` | Claw marks on buildings, one draw call for all of them |
| `mess.ts` | Blood, stains, dust, slicks and birds, one draw call each |

## Adding one

1. **Mind**, `src/creatures/<name>Mind.ts`: export a `Mind` and add it to
   `minds.ts`. `think(arena, m, players)` runs one 1/60 s tick; return false to
   leave the tick to the ordinary walker (indoors, on a roof). `m.beast` is there
   before the first call. Change moves with `begin(b, moves, 'slam', aim, to)`,
   and strike when `landing(...)` says the window opens. Moves are sent by their
   number: only ever append to the list.
2. **Chance**: use `roll(b)`, never `sim` randomness or `Math.random`. Each
   creature has a stream of its own, so no other draw in a run shifts. For
   something done one tick in n use `every(b, tick, n)`, not the seed: `roll` moves
   the seed on, and the two can stay out of step for good.
3. **Numbers of its own** go in `b.mind`. They are saved but not sent: the copy
   on another machine sees phase, move, time, wounds, torn parts, `aim` and `to`.
4. **Holding a player**: call `arena.hold(p, m, at)` every tick. The player can
   look, shoot and heave free, and comes loose by themself once nothing calls it,
   so nobody can be left stuck.
5. **Garages**: `arena.route(m, p)` is the next point to walk to when a garage's decks
   lie between it and someone; walk straight when it gives nothing. `arena.decks(roof)`
   says whether a roof is one. Where a mind hands the walking back to the ordinary
   walker, that one also strikes for it, with no warning: don't hand it back in reach of anybody. `tests/garage-hunt.test.ts` follows each kind in and out.
6. **Body**: a `Species` in `bestiary.ts` naming the model file and making a
   `CreatureView`. Most are a `Body` with an `Anatomy` (limbs, gait, soft parts,
   clips), updated from `m.beast`.
7. **Sounds**: add names with `addCues` (`cues.ts`), using recordings in `public/sfx`
   that load as effects: not `ambience-*` or `motor-*`. Every blow draws back with a
   cue of its own, named `...-back`, and has another as it lands or misses.
   `tests/special-attacks.test.ts` fights each kind and fails on a blow nobody heard coming.

## Clips

A pose turns bones by degrees about the model's own axes (x right, y up, the face
toward -z). Bones rest unturned, so `thigh_l: [30, 0, 0]` is always the leg
swung thirty degrees forward. `'hips:at'` shifts a bone in metres. A bone needs
keys only where it does something, and never overshoots them. `mirror` swaps
sides. A clip has the same name as its move, and `m.beast.t` is its clock.

Limbs named in the gait stand on the drawn ground and step in turn whatever the
clip does; `rig.plant('arm_l', 0)` gives a limb to the clip, for a blow, and
`rig.stamp('arm_l', x, z)` brings it down on a spot away from its usual one, so
a slam lands where it hurts. Steps come back in `rig.falls`, for sounds and dust
at the moment they land. Hands and feet a clip has to itself are kept above the
street, and a soft part with `clear` (its thickness in metres) lies along it.

## Models

`pipeline/creatures/ship.py` writes a form (one size or shape) as arrays,
`pipeline/creatures/pack.mjs` packs all the forms of a creature into
`<name>.bin` at three levels of detail (about 60,000, 22,000 and 7,000 triangles)
and encodes two sheets for each form:

- `<name>-<form>-color.ktx2`: the paint; alpha is how thin the skin is.
- `<name>-<form>-normal.ktx2`: the relief; alpha is roughness, low where wet.

`flesh-detail.ktx2` (`pores.py`) is shared by all of them. Each vertex names a
part and a region. Parts 0 to 7 can be torn off; 8 to 15 are the stumps, seen
only once part minus 8 is gone; 16 and up are always there: 17 is cut out by the
colour sheet's alpha (weed, hair, fishing line) and 18 gives off light
(`skin.lit`). Regions 0 to 7 choose
the wound that opens the skin.

## Looking at them

After a build, `bench/showroom.mjs` with the scene `creatures` draws every kind
by day, dusk and night, near and at 60 m, all round, and a strip of frames through
each move. `creatures:gorger` shows one kind, `creatures:gorger:slam` one move,
and `creatures:gorger:live` plays its best moments under the real rules.
`FILM=<path to ffmpeg>` (the one Playwright installs will do) films them too.
`hunts` plays the Spire and the Howler for real on the streets: `hunts:den` (seen on
a wall, then not), `hunts:roof` (up a building after you), `hunts:ledge` (shoved off
a roof, and back up) and `hunts:call` (a call, then one cut off).
