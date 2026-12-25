# The Spire

A rope-access worker who never came down. Its arms and legs have gone on
growing until they fold in three; the harness it can't take off has worn
through to the bone, and a coil of static rope still hangs from its hip. It
lives on the faces of buildings, and spends most of its time being mistaken for
part of one.

What makes it its own: a carpenter's folding rule for a body. Every limb has one
joint too many, and shuts flat. Folded against a wall it is a bracket or a
downpipe. Its attacks are the rule opening.

## Knowing it is there

- **Claw marks.** Four gouges at a time, scattered round the place it sleeps
  and along the ways it climbs. A marked wall is somebody's.
- **The harness.** Its buckles clink when it moves off, and now and then when
  it feels the wall for footsteps.
- **It holds still when it is looked at.** For four or five seconds a Spire you
  are looking at is a thing on a building. Then it comes anyway.

## What it does

`src/creatures/spireMind.ts`. `phase` is where it is: 0 on the flat, 1 a wall,
2 the air, 3 a vehicle. `mind.will` is what it means to do.

| Will | What it does |
| --- | --- |
| Den | Hangs folded, head down, 4 to 45 m up. One arm comes out to feel for you |
| Stalk | Along and down the face to above you, still while watched. Up to a roof you are on, a look over the edge, then over |
| Hunt | On foot: creeps, runs, crosses in front of you between attacks. Close to a wall it goes up it instead |
| Flee, hide | After four attacks, or 30% of its strength lost: up, round the building or behind it, and 4 to 10 seconds of nothing |

| Move | Tell | Blow | How to beat it |
| --- | --- | --- | --- |
| Pounce | 0.9 s coiled, elbows climbing | 24, and it lands on where you were as it left | Move once it jumps. It lies open for 0.85 s after |
| Rake | 0.6 s reared, one hand high | 14, then 14 | Step back: it reaches 2.7 m |
| The rule | 0.8 s, one arm folding away | 18 at 3.5 m, and pulls you in | Step aside: it is narrow |
| Shove | 0.65 s, both palms drawn back | 6, and thrown | Don't stand with your back to a drop |
| The ledge | You catch the edge | One reach over it for 18 | Heave (use or jump) within 5 s, or have a friend shoot it. Climb back and it goes off over the roof's edge, and won't try that again for 20 s |
| Riding | Lands on the roof | 7 to the vehicle, every 1.2 s, for 8 s | Brake, swerve, or hit something |

You hear which is coming: a snarl and the harness swinging for the rake, joints
cracking shut one after another for the rule, a heave for the shove, and all of its
joints and a hiss for the pounce. Each arm is heard going by, hit or miss.

Hard blows (120 inside a second or so) knock it off a wall, out of the air or off
a car. The head takes 1.9 times the damage, limbs 0.8. Its left forearm comes off
at 180 damage to that arm: it can't climb away any more, drags itself, and fights
to the end. Below 30% it doesn't run either.

It dies two ways: shot off a wall it shuts joint by joint as it falls and lands
as a bundle; on the ground its neck lets go of all its turns at once.

In a garage it goes in at the gate and up the ramps after you like anything else on
foot. Under a ceiling it doesn't pounce, climb or shove you off an edge.

## The body

`pipeline/creatures/spire/form.py` is the sculpt: strokes in order, sampled by
`sculpt.py`, turned into a game mesh by `forge.py`, painted by `paint.py` and
packed by `pack.mjs`. About 3.4 m long standing.

`src/creatures/limbs.ts` solves its poses. A stance says where the hips, hands
and feet are on whatever surface it is on, and each limb finds its own way
there, so one set of moves (`spireMoves.ts`) serves a street, a wall and a car
roof, and planted hands stay planted. `carcass.ts` hides the jump from floor to
wall and lets the rope hang. Move lengths are in `spireTiming.ts`, which the
simulation reads; `tests/spire.test.ts` holds the two together.

`pipeline/creatures/make.sh spire` forges, paints and packs it.

## Recordings it still wants

Its harness and its joints are [real ones](voice-recordings.md#special-infected),
but its hold on a wall is still a scrape of glass. Better, once recorded: nails on
stone, dragged slowly and fast; a throat clicking with no voice behind it.
