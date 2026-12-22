# South Congress, Bouldin and Travis Heights

The avenue between Academy and Monroe has 39 individually drawn structures. Around them, 1,156 more City outlines south of the lake are built from a compact table of survey facts. Plans, streets and the ground stay as exported. Sources and guesses are listed separately below.

## What is measured

- **Outlines and streets** are the City planimetrics already in the world file. Building ids, their order and the ground grid are unchanged.
- **Roof levels** come from the January 2017 USGS flight (tiles 3097424d4, 3097433c3, 3097502b2 and 3097511a1). [south_buildings.py](../pipeline/south_buildings.py) pairs class 6 and class 5 returns with each outline. City heights here often describe the tree over a house. A roof the flight could not see keeps the City height. Buildings finished after 2017 also keep it.
- **Trees** are 3,872 crown tops from the same flight, found by [south_trees.py](../pipeline/south_trees.py). Position is good to a couple of metres. Later felling and planting is not corrected. The runtime drops any crown that falls on a wall, lane, stall, drive or lobby door.
- **Stepped blocks**: the newspaper plant (504145) and the lakeside hotel (610779) keep the levels in [the setback survey](setbacks.md). Six others split into roof blocks listed in [southPlan.ts](../src/southPlan.ts).

## What is inferred

- The kind of building (house, shed, shop, apartments or larger block) follows from its size, height and nearest street.
- Street sections: five lanes 15.3 m wide, back-in angled stalls and a curb 12.85 m from the centerline. The 2019 street views below show the arrangement. The widths were chosen to fit between the mapped shopfronts.
- Bay widths, storey counts, colors, porches, roof pitch on hidden roofs, rear elevations and shop interiors.
- House streets have no center stripe and carry lamps along one side.
- Signs, words and murals are our own drawings. They name a kind of business, never the business on the site, and none repeats a real mural.

Twelve buildings with a lobby keep the roof level that saved games know. The hotel wing at 463976 is now flat and 1.76 m lower. A visitor saved on its old roof lands on the new one.

## The south shore

- The 1969 stone pavilion (657084) stands open on its City outline. Its height is the City and lidar peak. The shell curve, piers, ribs and benches are estimated from photographs.
- The guitarist by the trail is our own bronze figure at the spot recorded by OSM node 281230952. It is not a likeness of the statue there and has no collision.
- Bats leave the Congress Avenue bridge from 17:12 to 19:00 and stream down the lake. Real winter flights are far smaller. One draw call of 8,000 triangles, moved in the vertex shader.

## References

Viewed on Wikimedia Commons for materials, bays and street layout. Nothing was copied, traced or embedded.

- Street-level drive along South Congress, December 11, 2019, Mapillary imagery by oscartx512
- *Neighborhood ATX-12* and *ATX-13*, Hensbread, December 30, 2024, CC BY 4.0
- *John Deere 1 2023-11-16*, *Austin Street 1 2023-11-16*, *SoCo.jpg*, *Soco-Austin-Jul2010-1*
- *Austin Motel Sign*, *HotelSanJoseAustin*, *The Continental Club Austin 2019*, *Allens Boots Austin Texas 2020*, *Jo's Coffee & Tacos*, *South Congress Austin – i love you so much*
- *Soco Business District*, *Crossing South Congress* and *South River City* from Panoramio
- *Austin August 2019 22 (Fannie Davis Town Lake Gazebo)*, Michael Barera, CC BY-SA 4.0; *Fannie Davis Town Lake Gazebo*, Bryanrutherford0, CC BY-SA 4.0; *Fannie Davis Gazebo Interior Austin 2017*, Nv8200pa, CC BY 4.0; *Congress Avenue Bats*, Capvideo, CC BY-SA 4.0

[OpenStreetMap](https://www.openstreetmap.org/copyright) supplied the kinds of business and storey tags. No Google imagery was used.

## Checks

`node --import tsx --test tests/south.test.ts tests/street-decks.test.ts` checks the roof plates against each outline, mesh validity near and far, sign spacing, tree clearance, lobby doors and roof landings.
