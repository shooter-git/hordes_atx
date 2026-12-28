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
| Next kit on Fire | X | D-pad right | Tap the weapon panel |
| Back to the pilot's own weapon | Wheel or number keys | LB | Swap |

## Flying it

Heat has weight behind it. A burn takes a second or two to be felt and goes on lifting after it ends, so burn early and briefly. Left alone the balloon cools and settles at about a metre a second. The vent sinks it faster. A soft landing asks for one last short burn near the ground.

The wind is slow by the ground and faster above, about 9 m/s from 200 m up, and it turns clockwise with height, once round the compass every 400 m. Some height therefore blows any way a pilot wants to go. The layers slide up and down by some 20 m through the day. The panel names where the wind blows here, 50 m higher and 50 m lower. About 130 to 170 m up it blows east, from the parks over the lake to downtown.

Left and right push it across the way the pilot looks, at up to 3.5 m/s through the air: enough to pass a tower, to line up a street or a roof, and to hold against the wind close to the ground, but not up high. Look where the balloon is going and the push is a sidestep. The basket itself does not turn. A push moves the stick's burn and vent aside, so a thumb held sideways does neither.

A full tank is 100 L and one second of burner takes a litre. Three kilometres on the wind for downtown take about six minutes and less than half of it. More comes from:

- a **propane tank** found in the city: Use beside the landed balloon connects it for 35 L, and one carried aboard goes on the line by itself when the last runs dry;
- a ready **street ammo cache** beside where it lands;
- its own mooring, where it fills while it stands there.

The view turns right round. To look down, whoever is aboard steps to the rim and leans out over it, so nothing of the basket is in the way of a shot straight down. Shots and throws keep the speed of the wind, as from the [paramotor](paramotor.md). The pilot and up to three passengers all shoot. When the pilot jumps or falls, a passenger takes the burner.

## Kits

Six [upgrade kits](upgrades.md) fit it, all at once if you like. Four of them go on the pilot's Fire, one at a time, after their own weapon.

- **Rim gun.** A belt-fed gun on a rail outside the rim, with 200 rounds on the belt and 800 more. It rolls round to whichever side the pilot looks, and points from 80 degrees down to 50 up, where its rounds pass under the cloth. Aim zooms it. A ring leads its rounds, as with any gun aboard.
- **Propane bombs.** Eight 9 kg bottles, one to a press, half a second apart. Each keeps the balloon's drift as it falls and explodes where it lands, deadly within about 5 m and hurtful to 8.5. The ring shows where one let go now would land. Below 24 m of clear air the ring turns red and the panel says too low: the blast then throws the balloon up and tears the cloth, worse the lower it is, and within 8.5 m it hurts those aboard. On the ground the rack stays shut.
- **Fireworks.** Six salvos of five rockets, to the crosshair and up to 180 m. They burst round it, hurt within 6 m, and bring the infected within 160 m to look for 14 s.
- **Steering fans.** They raise the sideways push from 3.5 to 9 m/s, enough to hold against the wind anywhere below about 240 m and to gain on most of it. They run only while you push, take a quarter of a litre of propane a second, and are heard for 90 m. Out of propane, the plain push is left.
- **Anchor.** With the anchor on Fire, a press drops the hook on whatever is below, street or roof, from up to 60 m above it. The line then holds the balloon there against the wind, swinging a few metres, and a pilot light keeps it level for 0.06 L a second. Burn climbs on the line to its full 60 m and Vent comes down it. Another press winds it in. Landing frees it, and so does sinking below a roof it holds; a balloon left empty settles to the ground as ever.
- **Tough envelope.** Webbing over the cloth. Holes leak a third as fast, and corners tear a quarter as much.

Bombs, rockets and belts fill at a ready ammo cache and at the mooring, one a second there.

## Harm

Rounds and sharp corners make holes. Holes leak: with many, no burner keeps it up, and it comes down at the speed of a parachute, never faster. It cannot be shot down in flames. On the ground, Use patches the envelope in nine seconds. The burner is heard for 75 m and draws the infected there; drifting makes no sound.

The envelope and the basket are both solid. Walls, roofs, posts and trees turn them aside or hold them, and the edge of the map is still air. Left alone out of sight for a quarter of an hour of play, the balloon goes back to its mooring.

## In the code

- `balloon` in `src/data/districts.json` is its place: position and yaw, the only one. Choose level ground with 14 m clear all round. A balloon nobody has moved follows the entry when it changes, in saves too (`balloonRevision`, and `home` in its state).
- `src/balloon.ts` holds the rules: the wind, lift, contacts, and where those aboard stand and lean. The map's edge comes from the world.
- `src/balloonModel.ts` draws it, in one new shader. The burner is no light in the scene; the cloth, the wicker and the grass take its glow from a number.
- `src/balloonKits.ts` holds the rules of the kits and where their parts sit, and `gear` in `src/upgrades.ts` their numbers. `src/balloonGear.ts` draws them, in the balloon's own material. The kits' pickups have IDs of their own (`kit:`), so older saves gain them and nothing else moves (`kitRevision`).
- `src/openCraft.ts` holds what it shares with the paramotor.
- Other players receive it as any vehicle. The pilot's own copy flies ahead of the owner's; damage and fuel are always the owner's. What is on Fire and what is left on the racks is the pilot's own guess until the owner has disagreed for most of a second.
- The burner's sound is the game's existing fire recording, played at two speeds.
- `node bench/aloft.mjs <dist> <output> High balloon balloon-night balloon-phone` draws it, and the scenes in `bench/balloon-scenes.mjs` draw its kits; `tests/balloon.test.ts` and `tests/balloon-kits.test.ts` check it.
