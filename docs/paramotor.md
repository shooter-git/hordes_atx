# Scout Austin by paramotor

Choose **Where → County garage roof** for a run beside a rescue paramotor on the top deck of the Travis County garage at San Antonio and West 10th. Run east down the deck to launch: it needs under 10 m of the roughly 60 m. In other runs, look for the turquoise canopy on the district map. It tracks the surviving craft when you land elsewhere.

| In the game | Keyboard and mouse | Controller | Touch |
|---|---|---|---|
| Board or dismount | Use | X | Use or Exit |
| Launch and climb | Hold W | Hold RB or push forward | Push the stick forward |
| Bank | A / D | Left stick | Movement stick |
| Look around | Mouse | Right stick | Drag |
| Glide | Release W | Release RB or the stick | Release the stick |
| Flare | Space or S | A or pull back | Flare or pull back |
| Draw the weapon | Fire, Aim, R, wheel or 1-9 | RT, LT, Y or LB | Draw |
| Back to the controls | Use, or flare | X, or flare | Stow, or flare |
| Fire / aim | Left / right click | RT / LT | Fire / Aim |
| Reload | R | Y | Reload |
| Next weapon | Wheel, Q or 1-9 | LB | Swap |
| What Fire works, with kits fitted | X | D-pad right | Tap the weapon panel |

Power starts a running launch and inflates the canopy. Look up to see the cells and suspension lines above the harness. At speed the engine draws infected toward you. Cut power for a quiet glide. The panel shows speed, height above the nearest surface below, fuel in litres and flight status. Powered flight also shows the vertical speed in metres per second.

Let the wing slow for a landing. A brief flare checks the descent. Holding it too long stalls the wing and increases sink. The pilot must stop before dismounting. Hard landings and hitting buildings cost hull strength. Landing on water disables the paramotor and releases the pilot. A wreck on dry ground can be field-repaired by anybody, whoever flew it: press Use beside it and stay there for 40 seconds. A Mechanic needs 15. In the water it can't be mended. Fuel is finite and there is no refuelling system. Existing saves acquire one craft. An active flight, its fuel and the location of a parked vehicle persist across reloads.

## Shooting from the harness

The pilot flies with a brake toggle in each hand and the weapon holstered. The first press of Fire, Aim, Reload or a weapon key draws: each hand lifts its toggle to the keeper on the riser, the right one first, and the weapon comes up. That takes 0.85 s and nothing fires until it is done; a trigger held through it fires then. Use puts the weapon back in 0.75 s. With it out, the same stick or keys still climb and steer: the throttle is strapped to the hand, and the pilot flies by leaning. `changeOver` in `src/openCraft.ts` has the rules. Nothing here changes the wing: a glide with the motor off is still the quiet way in, and every shot is heard on the ground below as it is from the street.

- **Looking and aiming.** The view turns 150 degrees to either side, past the shoulder to the cage. While Aim or Fire is held, the sight stays on what it points at as the wing turns underneath. The canopy, the lines and the cage never stop the pilot's own shots.
- **The wing's way.** Whatever leaves the hands keeps the speed of the wing. At 11 m/s abeam a pistol round lands about a metre and a half to the side at fifty metres; a rifle round, half a metre. With a mouse, a small ring shows where the next round will pass whenever that is clear of the crosshair. On touch and gamepads the shot is held into the drift instead, and goes where the reticle points, with the same assistance as on foot. Scatter counts the arms, not the flight: it is a little wider than standing still.
- **Throwing.** Bottles, pipe bombs, propane and cinder blocks fall ahead along the wing's path. The drawn arc includes that, to the ground.
- **Recoil.** A shot pushes the pilot the other way under the wing, and they swing back. A pistol hardly shows; a shotgun heels the view by about three degrees, turns the wing a fraction of a degree and, fired ahead, takes a little of its speed. Held automatic fire leans on it.
- **No clubs.** There is no room to swing in a harness. Switching passes over them, and a pilot who boards with one in hand draws the first gun or bottle that has something in it.
- **Both hands.** Braking needs both. Flare, S or the stick pulled well back holsters the weapon and takes the toggles again, and a trigger still held does not draw it. The wing answers the brakes at once, so a late flare still works. Putting the weapon by stops a reload.

Fitted flares and the crop duster share Fire. X goes round the weapon, the flares and the spray; choosing a weapon goes back to it. With flares picked, each press drops one. With the duster picked, a press opens or shuts the spray, which runs on while the hands are busy with a gun.

The parts common to any craft without a cabin are in `src/openCraft.ts`. `node bench/aloft.mjs <dist> <output> High wing wing-night wing-phone wing-tall` plays them in the built game, and `tests/wing-guns.test.ts` checks them.

## Place and design

The paramotor first waited on the Auditorium Shores event lawn by Lady Bird Lake; a save that left it parked there finds it on the garage. The garage deck is the same surveyed roof the game already models (`src/garagePlan.ts`). The rescue staging, vehicle and controls are fictional. This is no indication of a real launch site, an aircraft present there or permission to fly.

The original mesh uses a twin-hoop guard, radial net, two-blade pusher, exhaust, cooling fins, tank, webbing and pilot harness. Propeller proportions reflect the size class described by [Vittorazi](https://vittorazi.com/en/motori/moster-185/). The original 48-cell, 9.62 m projected-span wing references the curved ram-air planform, inflation and engine-off glide of powered wings such as the [Ozone Roadster 2](https://flyozone.com/paramotor/products/gliders/roadster-2). Four [CC0 field recordings](paramotor-audio.md) provide the powered passes and the sound of moving air. Music has a separate bus.

The pilot wears leather hiking boots with asymmetrical toe boxes, a raised rubber rand and crossed laces. The leather, midsole and lug construction use [a hiking boot reference](https://global.danner.com/styles/boots/mountain-600-4-5-rich-brown.html). Profiles and colors are original. Each leg pivots separately at hip, knee and ankle. As the canopy takes the load, the thighs lift forward and the knees relax. A separate cockpit harness keeps the webbing and buckles visible when looking down. Looking down shifts the view up to 15 cm forward over the lap. The sleeve bends with the brake toggle, with a shorter forearm and a padded forearm-to-shoulder section. The straps now stay on the pack while the guide points lift around the cage. Eight tapes and 24 line segments use two instanced meshes.

After building, run `node bench/pilot.mjs .cache/pilot Low Landscape Medium` to review launch, glide, bank, full flare, level flight and night views. The two phone sizes use Low. The [geometry tests](../tests/webbing.test.ts) cover both ends of the straps, clearance from the sleeves and cage, shoulder contact and the downward view. The camera lean and grip spacing are view adjustments. They do not move the collision body.

The 60 Hz flight model approximates trim, bank-dependent turning, drag, braking, energy loss, powered climb, stall and rollout. It uses still air, assisted takeoff and a soft world boundary. It probes the pilot and wing against solid city geometry. Nearby tree trunks and ellipsoidal crowns share the existing street grid and use the same measured or seeded sizes as the display trees. Individual branches, leaf sprays and lines are outside that collision model. It does not simulate weather, fabric deformation or detailed engine management.

Run `node --import tsx --test tests/paramotor.test.ts` to check the launch, landing, flight state, older saves, interaction and cockpit geometry against the game map.

## Flight checks

A camera 145 m above the lake datum revealed gaps between water and low-detail terrain. At more than eight metres above the local ground the renderer keeps the visible coarse banks through the camera range. A single additional mesh restores the triangles beneath garages until the corresponding interiors stream in. The supports at both ends of the wing lines now follow the same deployment and braking pose as the fabric.

The regression cases are in `tests/wing-anchors.test.ts` and `tests/parking-fill.test.ts`. On software WebGL, a flight from the event lawn reached the area above the Earle roof after 131 seconds and nine save cycles. The mobile checks used emulated portrait and landscape screens. Real-device frame time, heat, battery use and control feel remain open.
