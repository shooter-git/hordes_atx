# Scout Austin by paramotor

Choose **Start → County garage roof** for a run beside a rescue paramotor on the top deck of the Travis County garage at San Antonio and West 10th. Run east down the deck to launch: it needs under 10 m of the roughly 60 m. In other runs, look for the turquoise canopy on the district map. It tracks the surviving craft when you land elsewhere.

| In the game | Keyboard and mouse | Controller | Touch |
|---|---|---|---|
| Board or dismount | Use | X | Use or Exit |
| Launch and climb | Hold W or Fire | Hold RT or push forward | Hold Power or push forward |
| Bank | A / D | Left stick | Movement stick |
| Look around | Mouse | Right stick | Drag |
| Glide | Release power | Release power | Release power |
| Flare | Space or S | A or pull back | Flare or pull back |

Power starts a running launch and inflates the canopy. Look up to see the cells and suspension lines above the harness. At speed the engine draws infected toward you. Cut power for a quiet glide. The panel shows speed, height above the nearest surface below, fuel in litres and flight status. Powered flight also shows the vertical speed in metres per second.

Let the wing slow for a landing. A brief flare checks the descent. Holding it too long stalls the wing and increases sink. The pilot must stop before dismounting. Hard landings and hitting buildings cost hull strength. Landing on water disables the paramotor and releases the pilot. Fuel is finite and there is no refuelling system. Existing saves acquire one craft. An active flight, its fuel and the location of a parked vehicle persist across reloads.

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
