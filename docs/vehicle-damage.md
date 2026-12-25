# What breaks a vehicle

Every vehicle has 100 health. How much of a blow reaches it depends on the vehicle and on what struck it. The numbers are one table in [`src/toughness.ts`](../src/toughness.ts). Where it was struck is kept in [`src/dents.ts`](../src/dents.ts), and [`src/softBody.ts`](../src/softBody.ts) bends the bodywork there.

## Why it changed

Players found vehicles died too fast. Measured with `bench/toughness.ts`, the causes were:

- a bus, a car and a bicycle all took the same damage;
- brushing a wall cost as much as driving straight into it, though 24 of 61 wall crashes in test drives were within 30° of the wall's line and only 6 were square on;
- each infected a car went through cost it about five of its 100 health, so 17 to 22 of them ended any vehicle.

## Now

Health lost, or how much it takes to destroy one. The old figures were the same for every vehicle.

| | Before | Sedan | Pickup | City bus | Golf cart | Bike |
| --- | --- | --- | --- | --- | --- | --- |
| Into a wall at 10 mph | 6 | 1 | 1 | 1 | 2 | 3 |
| 20 mph | 13 | 5 | 4 | 3 | 8 | 13 |
| 40 mph | 25 | 19 | 17 | 12 | too slow | too slow |
| 60 mph | 38 | 43 | 37 | too slow | too slow | too slow |
| Infected run down before it is wrecked | 17 to 22 | 49 | 60 | over 100 | 29 | 22 |
| Four of them beating on it, parked | 8 s | 40 s | 46 s | 79 s | 20 s | 10 s |
| Ten of them | 3 s | 16 s | 18 s | 31 s | 8 s | 4 s |
| Pistol rounds | 5 | 25 | 29 | 70 | 14 | 10 |
| Rifle rounds | 5 | 21 | 25 | 60 | 12 | 9 |
| Shotgun shells | 2 | 8 | 10 | 22 | 5 | 4 |
| Pipe bomb against it | wrecked | wrecked | wrecked | 67 lost | wrecked | wrecked |

In automatic drives through the city, five of nearly two minutes each way, a sedan loses 12 health a minute, down from 34, and 29 while hunting the infected, down from 74. A pickup loses 9, down from 40, and 28 while hunting, down from 63. A bike is as fragile as it was.

- **Crashes** cost by the square of the speed into the wall, as energy does. Along a wall only the part of the speed that goes into it counts. When two vehicles meet, the lighter one takes more.
- **The nose stops.** A vehicle used to stop only when its middle came near a wall, so its nose went in: over a metre on a sedan, four on a bus. Now the middle of its nose or tail stops it. The corners can still go in, as they could before. A nose that has swung into a wall in a turn is let go, so nobody gets stuck.
- **Difficulty.** Speed, crowds, the big ones and bombs still end any of them. A crash at 60 mph costs a car more than it did.
- **Upgrades** multiply what is left: the bumper, plow, armor and run-flat tires take off the same share as before. So does a Mechanic aboard (35% less).
- **Aircraft and the balloon** are as they were.
- **Co-op.** The run's owner works out all damage, as before, and the message format did not change. A vehicle's dents are sent with it, at most six, under 200 characters.
- **Saves** keep health and dents. Older saves load with no dents.

## Against real vehicles

- **Crashes.** Of vehicles in police-reported crashes in the United States, 26% were damaged enough to be towed. Of towed cars damaged in front whose speed change is known, a third had changed by 10 mph or less and another 57% by 11 to 20 mph ([NHTSA, 1994–96](https://webharvest.gov/peth04/20041016195535/http://www-nass.nhtsa.dot.gov/NASS/CDS/Annrpts/CDS1994-1996.pdf)). So one 40 mph crash ends a real car. Here it costs a fifth: nobody wants to walk home after one corner.
- **Speed.** Going from 40 to 60 mph raises the energy by 125% ([IIHS](https://www.iihs.org/topics/speed)). The game now does the same.
- **Bullets.** Engine blocks stop most small arms, and a car that has lost its radiator still runs for three or four minutes ([Police Magazine](https://www.policemag.com/articles/lead-vs-steel)). One SUV was hit by five guns, took dozens of rounds and still drove a mile ([LAist](https://laist.com/news/kpcc-archive/police-in-la-county-shot-at-cars-nearly-30-times-i)). Five pistol rounds was far too few.
- **Fists.** Hands would hardly mark a real bus. Here a crowd must stay a threat, so it still breaks one in time.

The masses and the shares in the table are our own estimates, set by how the game plays.

## The bending

Each struck vehicle gets a cage of 450 weights joined by springs (108 for a bike). A spring pushed past its limit stays bent. The nose and tail give easily, the cabin hardly, and the doors a little. What struck it is pushed in: a wall flattens the front, a post wraps it into a V, a body or a fist leaves one dish, a blast takes a whole side. The bonnet folds up as it is shortened, wheels are pushed back whole, and the body rocks on its suspension.

- **How deep.** Crash investigators find that lasting crush grows in a straight line with impact speed ([Campbell, SAE 740565](https://saemobilus.sae.org/content/740565)). The game uses such a line. Its slope is our estimate: about half a metre at 35 mph.
- **How it is drawn.** The cage is a small 3D texture. The shader moves each point of the body, its glass and its shadow with the cage, folds the paint and scuffs it where it was struck. This adds no draws and no download. The driver sees the same bonnet from inside.
- **What it costs.** With a desktop graphics card, three vehicles crumpling at once added 1 to 4 ms a frame for the first 0.4 s after a blow, and nothing once they were still. Vehicles that come into view already bent are worked out a little at a time. Phones have not been measured.
- **From the side.** A blow to a door goes in about half the car's half-width at most, because people sit there. The dark inside of the doors is cut into small pieces when a vehicle loads, so that it bends too: as one flat piece it came through the metal.
- **What it leaves out.** Bending does not change how a vehicle drives or what it collides with. Parts do not come off, and lamps keep working.
- Mending a vehicle beats its dents out as its health comes back.

## Checking

- `node --import tsx bench/toughness.ts` prints the tables above. `SRC=<another checkout>/src` measures an older version, and `ONLY=drive` runs only the city drives.
- `node bench/turntable.mjs <out.png> <views.json>` draws a damaged vehicle: give a view `hp`, `dents` and, to see it mid-crash, `after` in seconds.
- `node bench/aloft.mjs <dist> <out> High crash film:crash-film crash-cost` drives cars into a wall in the built game, films one and times the frames (`bench/crash-scenes.mjs`).
- `node bench/aloft.mjs <dist> <out> High ally-dents` pictures friends shooting from four vehicles that were hit from the side.
- `tests/toughness.test.ts` and `tests/softBody.test.ts` hold the numbers and the shapes. `tests/doors.test.ts` keeps people and what they hold out of bent doors.
