# The hot air balloon

A balloon waits on its lines on open grass south of the lake. It is slow, quiet between burns, and goes where the wind goes, with a gentle push to either side. The craft and its artwork are the game's own.

| In the game | Keyboard and mouse | Controller | Touch |
|---|---|---|---|
| Climb in, ride along, get out | Use | X | Use or Exit |
| Burn and rise | Hold W | Hold RB or push forward | Hold Burn or push forward |
| Open the vent and sink | Hold Space or S | Hold A or pull back | Hold Vent or pull back |
| Push gently to the side | A / D | Left stick | Stick, or slide the thumb on Burn |
| Look, aim, fire, reload, switch, throw | As on foot | As on foot | As on foot |
| Jump with a parachute, 60 m up or more | Use | X | Use |

## Flying it

Heat has weight behind it. A burn takes a second or two to be felt and goes on lifting after it ends, so burn early and briefly. Left alone the balloon cools and settles at about a metre a second. The vent sinks it faster. A soft landing asks for one last short burn near the ground.

The wind is slow by the ground and faster above, about 9 m/s from 200 m up, and it turns clockwise with height, once round the compass every 400 m. Some height therefore blows any way a pilot wants to go. The layers slide up and down by some 20 m through the day. The panel names where the wind blows here, 50 m higher and 50 m lower. About 130 to 170 m up it blows east, from the parks over the lake to downtown.

Left and right push it across the way the pilot looks, at up to 3.5 m/s through the air: enough to pass a tower, to line up a street or a roof, and to hold against the wind close to the ground, but not up high. Look where the balloon is going and the push is a sidestep. The basket itself does not turn. A push moves the stick's burn and vent aside, so a thumb held sideways does neither.

A full tank is 100 L and one second of burner takes a litre. Three kilometres on the wind for downtown take about six minutes and less than half of it. More comes from:

- a **propane tank** found in the city: Use beside the landed balloon connects it for 35 L, and one carried aboard goes on the line by itself when the last runs dry;
- a ready **street ammo cache** beside where it lands;
- its own mooring, where it fills while it stands there.

The view turns right round. To look down, whoever is aboard steps to the rim and leans out over it, so nothing of the basket is in the way of a shot straight down. Shots and throws keep the speed of the wind, as from the [paramotor](paramotor.md). The pilot and up to three passengers all shoot. When the pilot jumps or falls, a passenger takes the burner.

## Harm

Rounds and sharp corners make holes. Holes leak: with many, no burner keeps it up, and it comes down at the speed of a parachute, never faster. It cannot be shot down in flames. On the ground, Use patches the envelope in nine seconds. The burner is heard for 75 m and draws the infected there; drifting makes no sound.

The envelope and the basket are both solid. Walls, roofs, posts and trees turn them aside or hold them, and the edge of the map is still air. Left alone out of sight for half an hour of game time, the balloon goes back to its mooring.

## In the code

- `balloon` in `src/data/districts.json` is its place: position and yaw, the only one. Choose level ground with 14 m clear all round. A balloon nobody has moved follows the entry when it changes, in saves too (`balloonRevision`, and `home` in its state).
- `src/balloon.ts` holds the rules: the wind, lift, contacts, and where those aboard stand and lean. The map's edge comes from the world.
- `src/balloonModel.ts` draws it, in one new shader. The burner is no light in the scene; the cloth, the wicker and the grass take its glow from a number.
- `src/openCraft.ts` holds what it shares with the paramotor.
- Other players receive it as any vehicle. The pilot's own copy flies ahead of the owner's; damage and fuel are always the owner's.
- The burner's sound is the game's existing fire recording, played at two speeds.
- `node bench/aloft.mjs <dist> <output> High balloon balloon-night balloon-phone` draws it; `tests/balloon.test.ts` checks it.
