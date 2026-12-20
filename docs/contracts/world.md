# World contract v1
Meters, Y up. x east = (lon + 97.7400)*96200, z south = (30.2747 - lat)*110980. Ground height relative to lake at y=0. Angles radians, yaw=0 faces north (-z), positive yaw faces RIGHT (+x), positive pitch looks up. Feet y.
GIS produces public/data/world.json, loaded at startup, typed below. Buildings represented by closed perimeter (implicit final edge, no duplicated last), [x,z] pairs in order. h above grade meters. landmark optional slug. Roads are centerlines, width meters. Heights are row-major samples. Keep data under 20 MB gzip. Landmarks use one main polygon per slug.

## Covered parking

The [site registry](../../src/parkingSites.ts) places the center of each entry wall in world coordinates. Its normalized inward vector is (dx, dz). Local v follows that vector and u follows (dz, −dx). The opening spans gate ± span/2. The optional building field groups independent garage IDs within one City outline. Deck zero is the lowest floor. The optional entryLevel field counts floors below the street. Each apron interpolates from the sampled sill to the entrance deck, with other levels offset by multiples of rise. The simulation, cut meshes, map anchors, ramps and piers use the same transforms. The custom [county model](../garage.md) retains its own four cut lines.
