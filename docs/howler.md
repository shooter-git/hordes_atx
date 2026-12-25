# The Howler

He was singing when it happened. The breastbone has parted, and seven cords of
voice are strung down the opening with the rib ends for a comb. Two lungs have
torn out through his back and fill above his shoulders before he sounds. He
still has the microphone. He is deaf.

What makes it its own: it is an instrument, and it conducts. Everything it does
is a performance with an order in it, and the breath before is the part you can
stop.

## The calls

`src/creatures/howlerMind.ts`. First the breath: 1.4 s, both lungs rising. Every
infected within 45 m stops and turns to face it. Then one of four calls, each with
its own cry and its own gesture:

| Call | Gesture | What the crowd does |
| --- | --- | --- |
| Hunt | One arm straight at you | Everything within 300 m comes. Always its first call |
| Send | A hand cast overarm | They go to where you were last seen: if you have moved, let them |
| Scatter | Arms crossed, then flung wide | Those already near you go round, and close from every side |
| Gather | Both arms up, drawing in | A wall of bodies between you and it |

It follows you into a garage, a deck at a time, for as long as it knows you are there.
It rests 11 to 17 s between calls, and uses the crowd: it keeps 19 to 36 m off
and backs away behind whoever is nearest.

## Silencing it

A full lung stands above its shoulder, in plain sight from the front. 75 damage to
one, or 115 anywhere, during the breath or the call, and the lung goes: the call
is cut off in its throat, it folds round the hole, and every infected within
70 m stops where it is and forgets where it was going. Lose both lungs and it can
never call again, so it comes for you itself. Kill it while it is calling and the
strings go too.

Hits to a slack lung only bruise it. The head takes 1.8 times the damage.

## Close to

| Move | Tell | Blow | How to beat it |
| --- | --- | --- | --- |
| Shriek | 0.63 s, hands to its head | Thrown back up to 6.5 m/s; no harm. What you hear is dull for 4 s, never louder | Stay beyond 8.5 m, or burst it |
| Lash | 0.74 s, microphone round its head | 14 at 3.2 m | Step back |
| Clutch | 0.5 s, both arms out | 11 at 1.7 m | Don't corner it by hand |

He swings at who he can reach, and runs from anybody further off. His shriek
throws you just past his reach, so what follows it is him leaving, unless you go
after him or he has nowhere to run.

It dies two ways: deflating to its knees on one long flat note, or, caught
mid-call, bursting.

The breath before a call is two real ones, half way and then full, over his ribs
stretching. He gasps before the shriek, the cable whirls before the lash, and the
clutch comes with a snarl. The microphone and his arms are heard going by when they miss.

## The body

Made as the Spire is (`docs/spire.md`), from `pipeline/creatures/howler/form.py`.
`howler.ts` drives four numbers of its own from the clips: how full each lung is,
how far the ribs have parted, and how hard the strings ring. The cable and the
hair hang (`carcass.ts`).

`pipeline/creatures/make.sh howler` forges, paints and packs it.

## Recordings it still wants

Its calls are the game's one howl at different pitches, layered. Better, once
recorded: a sung low call, a hunting call
and a broken one, each a different voice of the same throat; gut strings let go
one after another (cut off mid-call); a bellows tearing.
