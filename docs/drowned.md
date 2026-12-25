# The Drowned

Somebody the lake kept. Eight of them have Lady Bird Lake between them.

## What makes it ours

Its lungs are outside its back. It rises by filling them and sinks by emptying
them, so you hear one breathe before you see it, and bursting them leaves it
stuck at the surface. The handlebars of a hire scooter, thrown in off the
bridge, have grown into its spine and cut the water behind its head like a fin.
Half a life vest is still buckled on. Its legs are bound into one long tail by
milfoil and fishing line, and mussels have settled on it. Its eyes keep what
light there is, and show through the water before anything else does.

No design, model, texture or picture by anyone else was used or followed.

## What the lake shows

The river is drawn as a mirror, so `src/creatures/wake.ts` draws what is under it
on top: a dark shape with its arms working, two lights, and what it does to the
surface: the vee it pushes, rings, foam, and air coming up. Pulled under, you see
green dark and its face; the lake's mirror is not drawn from below.

## The fight

`src/creatures/drownedMind.ts` holds every number. It notices people within 30 m,
or 48 m at night, and drifts along the bottom toward anyone within 140 m of it,
so at night they gather. Only one at a time goes for each person; the rest circle.

| Move | Warning | What it does | Answer |
| --- | --- | --- | --- |
| Lunge | It circles, then stops, sinks and gathers for 0.85 s | 12, and it has you | It goes for where you were headed: change course as it sinks |
| Drag | | Takes you down: nothing for the first second, then 6 a second for five seconds at most | Heave with Use or Jump, or 28 damage |
| Hull | A dark shape goes beneath | 3 to the hull: a knock, to look | |
| Hand on the side | One hand, then the other, for 1.7 s | Nothing yet | Move off, or 17 damage |
| Aboard | It hauls itself up, over the rail if there is one | Two swipes, each drawn back first: 10 to the hull, 5 to you. Tips a kayak after 3.2 s | 28 damage, or get under way |
| Bank | Two lights in the shallows; they sink for 0.95 s | Throws itself up to 4.5 m up the bank: 14, and knocks you back | Stay back from the edge |

It lets out air to sink, so bubbles break the surface, and are heard, before a lunge
or a rush up the bank. Aboard, it gargles as its arm goes back, 0.7 s before each swipe.

- After a missed lunge it flounders for 1.7 s. After any attack it dives and
  leaves you alone for several seconds.
- On the bank it can only haul itself back, slowly, looking at you.
- **Floats**: 45 damage to the lungs bursts them. It thrashes, cannot dive or
  take anybody under, and swims at two thirds of its speed.
- **Death**: it empties and sinks on its back with its arms rising, or, with its
  floats burst, rolls over on its face and stays up.

## Files

Sculpt: `pipeline/creatures/drowned/`, on the kit in `pipeline/creatures/flesh.py`.
Drawn by `src/creatures/drowned.ts`.

It is 19,000 / 6,000 / 2,000 triangles near, middle and far, and 0.52 MB in the build.
From far off its eyes and the water it pushes up are drawn larger than they are, as
mist would, so it can be seen coming at sixty to a hundred metres, by night too.

After a build, `node bench/lairs.mjs dist out High lake shore lakestrips` draws it in
the lake.
