# Runtime boundaries

The immutable geographic input is described by [world.ts](../../src/world.ts). The simulation constructor creates a spatial index and access records from this map, [districts.json](../../src/data/districts.json) and [gear.json](../../src/data/gear.json). Street art and visual clipping live outside the simulation.

The authoritative unit is one 60 Hz step. A record maps player IDs to JSON commands, and the result is an array of short-lived presentation events. Commands are edge-triggered for use, jump and cycle. View angles are absolute on foot and relative to the vehicle while driving. Feet positions use the same origin and units as the geographic layer. A visible actor's presentation state can be reconstructed from simulation data. Particle positions, shell impulses, cached street colors and UI focus do not survive a load.

A local client resolves the current ID on every tick. Bindings are in input.ts. Changing the clock while paused changes the duration of subsequent game hours, and leaves what is being waited for as far off in play as it was. The snapshot includes this duration. Its format and future reconciliation rules are in [coop.md](../coop.md). The debug query exposes view, stats and binding controls only for a local browser session.

The graphics and audio layers consume state and events. They must never move entities to make a capture look better. A fixed camera hides the HUD, props, hands and actors to isolate geography. Night and daytime comparison images use the same geometric database and angles.
