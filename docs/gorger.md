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
- **Stalking.** He follows while your back is turned and stands still when you
  look round.
- **The charge.** He rears and roars for a second, then comes in a straight line
  he can hardly bend. Step aside and he skids, or hits the wall behind you and
  hangs his head for two seconds, the bag open to fire.
- **Up close.** A sweep, a two-handed slam whose ring can be jumped, and a grab.
  Held, you can still shoot, and heaving or hurting the bag makes him let go. The
  shaking never takes the last of your health.
- **At a distance.** He pulls somebody off his own back and throws them.
- **Vehicles.** He tears at the one you are in, shoulders parked ones aside, and
  swats at an aircraft hovering in reach.
- **Bringing it up.** Three heaves, then a fan of bile that slows you, the ones
  who had not finished dying, and the first time, somebody's shotgun.
- **Swallowing.** Hurt badly, he lifts one of the infected over the hoop and
  swallows it, and that heals him. Shoot the bag before it is down and he chokes:
  he loses the meal and stands helpless for three seconds.

Every blow has a wind-up, one moment in which it lands, and a long recovery. No
single one kills from full health.

**Weak spot.** The bag takes half as much damage again, and more as it tears. It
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
