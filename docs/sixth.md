# Sixth Street at Congress

The corner climbs to the west. A 51 m walk east from Congress above the north curb of Sixth descends from 19.568 m to 18.875 m above the game lake. At the 25 m mark the elevation is 19.276 m. The Seventh Street entrance to the hotel sits at 20.63 m, about 1.39 m above the Sixth Street side entrance. The paving samples terrain along the curb and wall independently.

## What the measurements cover

Both blocks use the [City footprint register](../ACCURACY.md), the [2017 flight](flight.csv) and local axes at 0.306 radians in the map frame. Along these axes positive u runs east and positive v south. Coordinates in [the roof generator](../pipeline/setbacks.py) are metres. Elevations are absolute in the lake datum. The roof statistics use the highest visible surface at the center of each half-metre cell with a usable return, starting one metre inside the registered boundary.

| City site | Paired cells | Earlier median | Current median | Current P90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 466764 | 16,367 | 77.028 m | 0.080 m | 3.750 m | 110.89 m |
| 569077 | 13,298 | 1.460 m | 0.120 m | 1.440 m | 95.45 m |

The first baseline is the former single extrusion. The second is the previous four-part mesh, which already included the larger hotel roof. The two baselines differ. The current medians measure agreement with the same historical flight used for fitting. They cannot verify later changes. Four samples near u from −94 to −89 and v about 706 lie at 22.8 to 23.0 m amid returns near 133.7 m. The model keeps the roof continuous. The low samples remain in the error report.

The rounded southwest corner and Sixth Street side of 569077 extend beyond the City's polygon. The fitted ground outline and source polygon differ by about 3.8 m at the widest separation. That exceeds the one-metre target even though the source overlay matches. Keep this exception visible. The City ring stays in the source inventory. The fitted ring governs rendering, shadows, reflections, the collision index and line of sight. Its east cut-ins retain the registered alley outline. Older flight returns suggest one recess could be deeper.

## West of Congress

[One American Center](https://guidetoaustinarchitecture.com/places/600-congress/) and [the City elevations](https://services.austintexas.gov/edims/document.cfm?id=397309#page=4) guide the material, fenestration and terraces. The main block rises to 133.66 m with two lower shoulders. Three crowns descend south. Reentrant corners at v724.79 and 744.71 divide the Congress wall into three groups of five bays. The tallest service cap reaches 143.28 m. The [entry review](https://services.austintexas.gov/edims/document.cfm?id=433455) informs the portal. A quarter-round roof runs down the joint behind three barrel vaults. The round windows, bronze trim, arch ribs, column sizes and lighting are approximations. The doors mark the exterior boundary.

## East of Congress

The [City block schedule](https://services.austintexas.gov/edims/document.cfm?id=466267#page=12) and OSM ways 368003367, 1213502018 through 1213502014, 516286387 and 516286385 inform the party lines. The [Littlefield Building](https://guidetoaustinarchitecture.com/places/littlefield-building/) has seven floors below the principal cornice and two more above it. The [historic district survey](https://www.thc.texas.gov/public/upload/preserve/survey/highway/Sixth%20St%20Historic%20District%20Austin.pdf#page=6), [restoration notes](https://walkerconsultants.com/projects/littlefield-building/) and [awning review](https://services.austintexas.gov/edims/document.cfm?id=340591) inform the pilasters, sash groups, stone trim and curved awnings. The roof steps north in two stages. The [post clock](https://services.austintexas.gov/edims/document.cfm?id=147498#page=11) stands at an estimated position. Both faces use simulation time. This is a separate site from the fountain on campus.

The fronts at 617, 615, 613, 611, 609 and 607 step down from north to south. Each has its own entrance position, parapet and rear roof. The 617 balcony follows the [proposed elevation](https://services.austintexas.gov/edims/document.cfm?id=468213#page=5) and [2026 filing](https://www.tdlr.texas.gov/TABS/Search/Print/TABS2026007841). Completion and finishes remain unconfirmed. The [613 fascia](https://services.austintexas.gov/edims/document.cfm?id=279718), [609 review](https://services.austintexas.gov/edims/document.cfm?id=455921) and [607 photographs](https://services.austintexas.gov/edims/document.cfm?id=318162#page=3) are historical evidence. Business art is omitted throughout.

The [north hotel](https://www.dpr.com/projects/aloft-element-hotel) uses the [architect's elevations](https://services.austintexas.gov/edims/document.cfm?id=210766#page=20) for proportions and cladding. The tower has a south recess from elevation 38.64 m up to 119.69 m. The roof plant reaches 121.23 m. The terrace at 25.93 m sits under slats descending from 33.16 to 30.48 m. Table placement, planting, roof equipment and furnishings are inferred.

Run `node --import tsx --test tests/sixth.test.ts tests/setbacks.test.ts` for geometry, sightlines, clock clearance, route continuity and save recovery. The photo comparisons remain open. Differences in surrounding construction, rooftop detail, glass and trees are visible.

## Alley and rear walls

The 2017 returns on the east elevation cluster in seven bands, two substantially narrower than the others. The model leaves the 3 m interval between the third and fourth groups solid. The first north face has six estimated groups on either side of a broad solid section. A shorter face has only 22 relevant observations, enough to suggest one window stack. Four shallow groups line the easternmost north wall. The seven upper sill courses and spacing are inferred from offsets in classified returns. The precise number of panes, shadow depth, brick bonds and metalwork remain estimates.
