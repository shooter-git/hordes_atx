# The shoulder tubes

Two rocket launchers and one bazooka lie in the city, in the same places in every run. `src/launchers.ts` has the places and what comes out of the back. The rest of their figures are with the other weapons in `src/data/gear.json`. How they are used is in the [player's guide](players-guide.md#rocket-launcher-and-bazooka), and how they are made in [arsenal.md](arsenal.md#the-two-shoulder-tubes).

| Weapon | Place | Game x, z |
|---|---|---|
| Rocket launcher | Pavement outside 210 West Seventh Street | -408, 567.5 |
| Rocket launcher | The Capitol's west checkpoint, Colorado at 14th | -100.4, -185.2 |
| Bazooka | Bullock Texas State History Museum, inside | 88.5, -620.6 |

## Why there

- **West Seventh.** The Army had a headquarters on two floors of the University of Texas System building at 210 West Seventh: [Army Futures Command](https://en.wikipedia.org/wiki/United_States_Army_Futures_Command), until October 2025. It then became part of a [new command](https://www.army.mil/article-amp/289007/transformation_and_training_command_activated). OpenStreetMap (ODbL) has the headquarters and the address there.
- **The Capitol's west checkpoint.** OpenStreetMap has the booth, as way 1020968895. Soldiers of the Texas Guard [stood at the Capitol in June 2020](https://www.dvidshub.net/news/372680/texas-guard-supports-law-enforcement-partners), with shields and visors. The article does not say at which gate.
- **The Bullock museum.** It shows a [training aircraft of the Second World War](https://www.thestoryoftexas.com/artifact-stories/the-pilot-maker/), and [everything in its galleries is on loan](https://www.thestoryoftexas.com/about/about-the-museum).

## What is made up

- **That any of them were there.** The Army's place on West Seventh is an office, and nothing says that soldiers with launchers ever stood outside it or at the Capitol. In the game they came when the infected did, and left these behind.
- **The bazooka in the museum is our invention.** We found nothing that says the Bullock ever showed one.
- **The weapons.** Both are designs of our own after their kinds, with no maker's name, model or unit on them. Range, speed and harm are set for the game.

## In a save

Each has an ID of its own, so one that was taken stays taken. A save from before they came gains all three once (`armsRevision`).
