# The Gorger

A starved man whose throat became the whole of him. His jaw has come unhinged
into a wide hoop, and a bag of thin skin hangs from it down to the belly. What
he swallows goes in there first. Then it goes under his skin with the rest:
the people he has eaten are packed over his shoulders and back in the clothes
they died in, their faces and hands drawn tight against the inside of him. They
have not all stopped moving. His fingers are other people's forearms, and he
walks on the backs of their hands.

He was designed for this game around one rule: nothing on him is a monster's
part. No horns, claws, plates or tentacles; everything is somebody. What makes
him ours is the bag, which is his mouth, his stomach, his way of healing and the
way to kill him, all in plain view.

## Three bodies

| Size | When | What it is |
| --- | --- | --- |
| Small, 2 m | up to 5 bodies eaten | a man of ribs and tendons, the bag an empty apron of skin |
| Grown, 3.3 m | 6 to 15 | five people under one skin, up on two legs and his knuckles |
| Huge, 4.7 m and up | 16 and more | a dozen, on four limbs, the bag dragging in the road |

All three share one skeleton of 45 bones and one set of moves.

## How he behaves

What he decides is in `src/creatures/gorgerMind.ts`, with every number to tune
in the `gorger` table at its top.

- **The larder.** He keeps one spot, drags the dead home to it and eats at
  leisure. Coming near it, or taking from it, wakes him.
- **Stalking.** He follows while your back is turned, working round behind you,
  and stands still when you look round, for a few seconds.
- **He goes where you are going.** He keeps a sense of which way you are running,
  about a third of a second behind the truth, and aims everything at where that
  will put you. Running on in a line, or in rings round him, is what he wants.
  Turning back once he has committed, or getting out of reach, beats every blow.
- **The charge.** He rears and roars for a second, then comes to cut you off, and
  swings in over the last few metres. The final stride is committed. Turn back and
  he skids past, already coming round, or hits the wall behind you and
  hangs his head for two seconds, the bag open to fire.
- **Up close.** A sweep, a two-handed slam whose ring can be jumped, and a grab,
  each with a stride into it. Past a couple of bodies, a sweep can turn into a grab.
  Held, you can still shoot, and heaving or hurting the bag makes him let go. The
  shaking never takes the last of your health.
- **In a garage.** He goes in at the gate and up the ramps as any walker does, but
  what he does to you there is his own: he stops in reach and sweeps or slams, told
  as on the street and with the same rest after. He doesn't charge, grab or throw
  under a ceiling. Standing in front of him there costs 11, 27 or 43 health a second
  with 0, 9 or 20 eaten.
- **At a distance.** He pulls somebody off his own back and throws them.
- **Vehicles.** He tears at the one you are in, shoulders parked ones aside, and
  swats at an aircraft hovering in reach.
- **Bringing it up.** Three heaves, then a fan of bile, thrown across the way you
  are running, that slows you, the ones
  who had not finished dying, and the first time, somebody's shotgun.
- **Swallowing.** Hurt badly, he lifts one of the infected over the hoop and
  swallows it, and that heals him. Shoot the bag before it is down and he chokes:
  he loses the meal and stands helpless for two seconds. The more he has eaten,
  the sooner and oftener he reaches for one.

Every blow has a wind-up you can see and hear, more than half a second long, one
moment in which it lands, and a recovery that shortens as he grows. No single one
kills from full health. `tests/gorger.test.ts` holds him to all of it, and
`tests/special-attacks.test.ts` to being heard first, on the street, at a garage's
gate and up on its decks.

Each blow draws back with a noise of its own, because each has a different answer:

| Blow | Drawing back | What to do |
| --- | --- | --- |
| Sweep | A growl and skin stretching | Step back |
| Slam | A long breath in as he rears, under a low growl | Get away from his hands, or jump the ring |
| Grab | A wet gargle | Sidestep: he reaches straight ahead |
| Throw | Somebody tearing loose | Move across |

His arm is heard going by whether or not it meets you.

| Bodies eaten | 0 | 9 | 20 |
| --- | --- | --- | --- |
| Health lost a second, sprinting sideways round him | 7 | 16 | 19 |
| Standing in front of him | 9 | 30 | 37 |
| Reading the wind-ups and moving | 0 | 0 | 0 |
| Seconds of rifle fire into the bag to kill him | 2.3 | 2.7 | 6.6 |

**Weak spot.** The bag takes half as much damage again, a little less once he is grown and
its skin thickens, and more as it tears. It
glows with the light behind it and the shadow of the last meal shows through. The
people on his back soak up much of what hits them. An arm ruined comes off, and he
fights without it; a ruined leg slows him.

**Deaths.** The bag bursts and he tries to gather it up; a leg goes and he comes
down on his side; or he sits down in the road.

## Making him

`pipeline/creatures/gorger/` sculpts him as distance fields: `forms.py` says
where the joints are and whom each body has eaten, `kit.py` poses people from
the infected's own anatomy (`pipeline/infected/anatomy.py`) and pulls a skin
tight over them, `flesh.py` builds the frame, the hoop, the bag and the hands.

```bash
W=raw/gorger
for f in small grown huge; do
  blender -b --factory-startup -P pipeline/creatures/gorger/build.py -- $W $f
  python3 pipeline/creatures/gorger/paint.py $W $f
done
NEAR=22000 MID=8000 FAR=3000 GRAIN=3 RDO=2 COLOR_Q=60 NORMAL_Q=60 \
  node pipeline/creatures/pack.mjs $W/arrays $W/sheets gorger small,grown,huge
```

`clay.py` renders a quick grey look at any of them. The moves are poses in
`src/creatures/gorgerClips.ts`; the drawn body is `src/creatures/gorger.ts`.
[The creatures](creatures.md) describes what he shares with the others.
