# West Avenue to Rio Grande between Ninth and Tenth

West Avenue descends 6.5 m over one block. Start at the front steps of 707 West Tenth, walk down West Avenue and look back from the lower court. The small outbuilding appears almost buried from the upper lawn. The doors open toward the low side. The roof follows a single plane fitted to 52 historical samples. In the other direction the alley climbs toward a covered drive on the Rio Grande side and continues across the street to [Celia’s Court](nueces-ninth.md).

The [north building sheet](west-ninth-north.md) covers the upper lawn, 703 West Tenth and the two houses and carport facing Rio Grande. The [south sheet](west-ninth-south.md) covers the West Avenue renovation, porches along Ninth and the rear store. The [street sheet](west-ninth-street.md) identifies the two retaining faces, curb cuts, signs and plantings. The modeled outdoor approaches are accessible. House interiors and the private single-car bay at 901 West Avenue remain closed.

## Historical roof fit

The [flight table](flight.csv) compares the actual render mesh and a flat extrusion with the same 2017 USGS observations used for fitting. These are absolute vertical errors in metres. The 4,735 observed cells measure agreement with that flight. They cannot establish the buildings’ current dimensions independently.

| City outline | Cells | Flat median | Mesh median | Mesh p90 | Mesh max |
| --- | ---: | ---: | ---: | ---: | ---: |
| 501857 | 135 | 0.955 | 0.02 | 0.05 | 0.36 |
| 502986 | 583 | 1.654 | 0.19 | 0.58 | 5.61 |
| 503625 | 52 | 1.887 | 0.015 | 0.03 | 0.28 |
| 512859 | 409 | 3.734 | 0.35 | 0.96 | 4.2 |
| 512961 | 589 | 4.596 | 0.55 | 1.552 | 5.3 |
| 533823 | 528 | 4.569 | 2.48 | 4.35 | 5.61 |
| 569514 | 627 | 2.105 | 0.07 | 0.374 | 2.4 |
| 624295 | 503 | 2.687 | 0.07 | 0.18 | 3.81 |
| 677493 | 549 | 2.446 | 0.21 | 0.89 | 2.11 |
| 698772 | 434 | 2.529 | 0.09 | 0.22 | 2.45 |
| 714503 | 326 | 1.277 | 0.07 | 0.14 | 2.71 |

The rear store, 663096, has seven classified cells out of 28. Its 25% coverage falls below the 60% minimum for scoring a rendered roof. The 2.48 m median at 901 West Avenue includes a later upper storey and roof terrace. The 2025 permit and photographs inform the shape, but its height still needs a contemporary survey. Single cells at both 901 West and 502986 differ by 5.61 m.

## Ground and movement

Each [street segment](grades.csv) has 23 historical pairs. The greatest absolute vertical difference is 0.029 m along West Avenue (163), 0.032 m along Rio Grande (828), 0.038 m along Tenth (1273) and 0.030 m along Ninth (466). These centreline measurements do not resolve individual curbs, steps or walls.

Run `node --import tsx --test tests/west-ninth*.test.ts` for the block checks. After building, run `node bench/westNinth.mjs .cache/west-ninth Medium` to capture the routes in both directions and the 24 additional views by day and night.

Independent simulation checks covered 147 walking trials and 18 vehicle routes. The paving covers all 198,085 surveyed sample positions. Across 110,896 road probes the largest difference between asphalt and movement grade after removing the nominal road lift was 41 mm. These checks measure internal consistency.

In both detail levels the roof test found support at 21,102 probes. Another 7,134 facade rays hit the intended surfaces. The first sweep exposed a narrow gap under the projecting gable trim and a chimney cap that extended 54 mm beyond its collision boundary. The trim now meets the wall and the cap has its own support at the top of the stack. These checks leave the historical roof errors above unchanged.
