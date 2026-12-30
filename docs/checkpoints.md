# Checkpoints

A run keeps itself while it is played, so that whoever dies can go back to a little before, and a phone that closes the page costs them minutes. `src/keeper.ts` decides when, `src/checkpoint.ts` writes it down small, and it lies in a place of its own (`atx-auto-1`), beside the six for saves somebody makes. It is never one of those and never replaces one. Where a browser has no room for both, the checkpoint goes.

## When

- **At a quiet moment**, at most every minute and a half: on the ground, not hurt for a while, health of 50 or more, something in hand to fight with, nobody after them within 15 m and at most two within 25 m, and not in anything that is about to hit something (`calm()`). In a run with a pace that is in its quiet phase only ([pace.md](pace.md)), so nobody goes back to a crowd on its way.
- **At one that will do**, after three minutes without: up to seven may be after them from beyond 15 m, and it may be their bare hands. After five minutes, on the ground, unhurt for ten seconds and with nobody having got at them for thirty, whoever is near. Those a relief has just sent away count as if they were still after them.
- **On a pause and as the page goes**, if that is a quiet moment with no crowd on its way, or if the last one is three minutes old and they aren't as good as dead.
- **Never when they are as good as dead**: under 35 health, down, held, thrown, falling, or with more than three after them within 7 m or nine within 16 m. The one before stays.

A save made by hand is the later of the two and takes its place, unless it was made as good as dead. A new run leaves the last one's where it is for its first five minutes, and holds its own in memory until then. A victory leaves nothing to go back to.

## Where it is offered

- **After a death** it comes first, with how long before that was. Without one, a save of the same run comes first, and without that **Try again**.
- **On the menu**, **Continue** leads to the later of the last save made alone and the checkpoint, and says which.
- **Among the saved games** it is listed as the last checkpoint, and can be deleted there.

## With friends

A run with friends in it isn't kept: whoever dies goes back to them, and they carry it on when a page closes. When all of them die at once there are only the saves somebody made. Once they have all left it is kept again, marked with their names. Going back to it says that it is a run alone now, which they can still join.

## So that nobody feels it

Those who stand about are written down first, 32 at a time. What is kept is the moment that ends: whoever has stirred by then is taken as they are then, and if it has gone wrong for the player meanwhile nothing is kept. Then the whole is packed 12,000 letters at a time. All of it takes about a millisecond of each picture (`share`), over about a second. A page that is going does what is left at once.

`?debug` leaves it off, unless the address names a `seed` as well.
