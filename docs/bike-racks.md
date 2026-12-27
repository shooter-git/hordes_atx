# Bicycle racks

The City of Austin keeps a list of its bicycle racks, with the place, type, number and state of each. The game had 163 stands from OpenStreetMap and from the studies of single streets. Now the City's stand there too: 1,819 more, at 669 places.

`pipeline/bike_racks.mjs` places them and writes `src/data/bikeRacks.json`. They are the same stands as before: solid, and a car or a blast can break them.

## Where it comes from

The City's public layer [Bike Parking](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/Bike_Parking_VL/FeatureServer), edited in December 2026. It names no licence of its own. The City's [open data terms](https://data.austintexas.gov/stories/s/ranj-cccq) offer its public data free and without restriction. The download holds staff addresses, so it is not in the repository. Only places and counts were used.

Left out: racks marked inactive, scooter and shared-bicycle stations, and racks in the roadway.

## How they are placed

- The City's points lie on or near the kerb. Each group stands 0.8 m behind the kerb the game draws, on its own side of the street and in line with it.
- 466 groups had to move for that, at most 5.5 m. Where Colorado Street and Congress Avenue are drawn wider than they are, the pavement begins further back.
- Street trees keep their places: the stands were set around them, at least 1.1 m from a trunk.
- A stand is left out where a tree, sign, door, drive, step or the middle of a walk is in its way. At 96 places nothing fitted.
- No place gets more than six stands.
- A stand the game had already counts toward the City's number when it lies within 8 m of that place: 50 did, and at 15 places they were enough. Without this the same rack stood there twice.

## Not exact

- The list does not say which way a rack faces, or how far apart its stands are. All are in line with the kerb, 1.3 m apart.
- The City also has 27 artistic racks here. They are drawn as plain stands.

## Older pieces that stood in the road

When the streets got their [measured widths](street-widths.md), two benches, seven bins, four racks and five trees were left inside the new kerbs. They now stand behind them.

`tests/bike-racks.test.ts` checks every stand against the streets as drawn, walls, water and the other stands.
