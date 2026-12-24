# How the weapons feel

What a weapon does when it is carried, aimed, fired, swung, thrown or reloaded. How the models themselves are made is in
[arsenal.md](arsenal.md).

## Rules, in the simulation

`src/recoil.ts` holds one row a weapon (`feels`): scatter from the hip and down the sights, what each shot adds, how far
a shot lifts the view and how fast that settles, stagger and push, pace while carried, and when a swing or throw connects.

- **Recoil** is added to where the player looks (`sightLine`) and dies away by itself. The camera, the shot and the
  thrown arc all use it.
- **Scatter** is even over a disc. Its two numbers come from the player's id, the weapon and its counts, never from the
  shared random stream, so a player's own copy of a shared run lands its shots where the owner's does. The crosshair is
  drawn as wide as the scatter.
- **Swings and throws** begin on the press and count at `contact`. A blow reaches the bodies in an arc, up to `cleave`.
- **Bodies** lose their footing (`stun`), are driven back (`shove`), and crawl once their legs have taken 45 damage.
  A heavy gives a third of the ground; the Gorger and the lake's dead give none.
- **A Molotov** leaves a pool burning for five seconds outdoors.
- **The rifle** is tight for a burst. Held down from the hip it climbs and spreads, which is what keeps a crowd from
  being mown down in one magazine; aimed fire stays close.

`node --import tsx bench/arsenal.mjs [source directory] [weapon,weapon]` prints time to kill and a crowd's toll for every weapon. Run it
on the old and the new source before changing a row.

## Motion, in the hands

| module | does |
| --- | --- |
| `src/handling.ts` | springs for weight on turning, walking, landing and recoil; breathing; raise and lower; the way to the sights; pump, bolt and lever strokes; the bowstring; the saw |
| `src/reloads.ts` | each kind of reload as beats over the weapon's own reload time, and the sounds that go with them |
| `src/strikes.ts` | swings and throws: wind-up, strike, follow-through, recovery, and the bite when one connects |
| `src/hands.ts` | puts that on the models: parts about their pivots, and each hand closed on what it holds with its forearm running to its elbow |
| `src/flex.ts` | what bends: strings, cams, the saw's chain |
| `src/sights.ts` | per weapon, how far from the eye, how fast it comes up, how much it magnifies and sways |

Bringing a gun up puts the eye on its `sight` pivot's line. A gun without that pivot needs `line` in `src/sights.ts`.
`across` is for a bow, whose riser and string stand in the way: the eye looks past them to the pins.

The line need not run level with the barrel. On the shotgun, double-barrel and lever-action it falls a degree or two
toward the front sight, so that the rib or barrel shows below it. Their stock passes under the cheek: `cheek` in
`src/sights.ts` says from where, and the held gun's shader takes away what lies behind as the eye comes down.
`tests/aim.test.ts` holds the front sight to the middle of the screen and the shot to the front sight.

A pistol or revolver is held in both hands; the flare gun once it is aimed. The left hand is let go for a reload and
may then touch what it carries; at rest the gloves meet the gun without crossing it (`tests/fit.test.ts`).

## Air, marks and pieces

`src/effects.ts` draws from three fixed pools, each one draw call a blend: `src/puffs.ts` (smoke, dust, blood, fire,
sparks), `src/scars.ts` (marks on walls and ground) and `src/litter.ts` (chips, cases). A pool at its cap takes the
oldest place. `puffs.ts` also adds up how many screenfuls its sprites cover and thins them past a budget for each
quality. `src/surfaces.ts` says what a hit surface is made of and what that throws off. All shapes are worked out in
code. Flashes grow and fade once; nothing repeats fast enough to strobe.

Windows of buildings break too (`src/panes.ts`). One round takes the whole pane; a blast takes the nearest that face it.
The walls' own shaders know nothing of this, because they fill most of the screen and would pay for it everywhere.
Instead a patch covers each opening and draws the room behind it, one draw call for all, ahead of the walls so that they
need not be painted there. The latest 40 to 200 openings are kept, by quality, and older ones are glazed again. A plain
wall's windows are read off its pattern coordinates where a ray strikes. Those of modelled towers and shopfronts are
noted while a block is built, about 0.7 MB around the start on a phone, since a phone lets go of the vertices. It is
drawing only: nobody can climb or shoot through, it is neither saved nor sent, and a new run starts whole.

## Looking at it

`bench/showroom.mjs` has strips: `aims line scopes reloads swings shots marks blasts fires`. `ONLY=Rifle,Pistol` narrows them.
`line` puts a body 12 m off on each gun's sights; `VIEW=480x1040` gives another shape of screen and `HOUR=22` night.
`clips` makes short films instead: each gun brought up, fired empty and reloaded, then swings and throws. It needs
ffmpeg, or `FFMPEG` naming one.
