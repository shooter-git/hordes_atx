# Congress and the lakefront

The large footprints in this district often join a garage, podium, tower and smaller buildings. Their recorded maximum height applies to the whole record. Using it for every square metre used to hide parts of Congress and block the view from the lake.

The overlay uses the City roof register. At [Sixth](sixth.md), the modeled south wall of 569077 extends about 3.8 m past the City perimeter. At Seventh, [ground walls](seventh.md) move back from the overhangs. The [fitted sections](../pipeline/setbacks.py) use local axes and absolute elevations above the game lake. Each upper outline is clipped inside the one supporting it. Cladding, window pitch, balconies and plant enclosures are estimates. Public building names below identify references only. The game omits brand artwork.

## What was measured

The [citywide flight comparison](flight.csv) lists all 4,064 primary records including the backdrop. The USGS TX Central B1 flight is from 2017. The point clouds appear in the [pinned source manifest](../pipeline/sources.json). The City layer reflects 2023 aerial photography. Some OSM, owner and architect sources are more recent. A return over a newer building outline may belong to a predecessor.

The tool takes the highest non-withheld class 6 observation per half-metre cell inside the perimeter inset by one metre. It removes the UT Main Building and Welch courtyards. The ground samples use class 2 maxima between 0.9 and 6 metres outside the footprint. Ground bias is observation minus the interpolated 10 m terrain. Median absolute differences use metres. A cell can contribute to multiple nearby perimeters. Gaps in the flight are left blank.

- 3,441 rows have at least four square metres of interior, five roof cells and three ground cells. These include 1,981 of the 2,300 records touching the playable area.
- 384 interiors are too small and 239 have sparse roof observations. Five backdrop records near East Riverside have no usable ground observations. These are 463422, 486121, 633459, 656741 and 676630. Some extend beyond the flight coverage.
- The paired rows include 8,005,383 roof cells and 5,397,550 ground samples. The median of the lot-level median ground differences is 0.136 m and the 90th percentile is 0.410 m. Local errors can be several metres.
- Coverage is the percentage of interior cells with observed class 6 returns. 159 paired records have less than 50% coverage. The roof comparison on rendered buildings requires at least 60%. The 36 selected sites each exceed 65%.
- The p99 height above the perimeter median is a separate statistic from the City maximum height or the architectural height including a spire. No registered heights were replaced by this statistic.

Twenty-one sites use fitted sections, including [1010 Lavaca](guadalupe.md). The other fifteen use dedicated meshes for [900 Congress and the Larmour row](ninth-west.md), [two records north of Tenth](tenth.md), [the county garage](garage.md), [the west side of Congress at Seventh](seventh.md), [the library and teaching center](library.md), [University Christian Church](littlefield.md) and [the Capitol and six extension houses](capitol.md). For the 36 fitted sites, 532,451 paired cells have a median absolute gap of 31.828 m for a plain extrusion at the registered height. With the rendered geometry the median is 0.180 m. The 90th percentile falls from 103.368 to 3.960 m. These are deliberately selected large mismatches. The results describe fit to the source survey. They do not establish a citywide improvement of the same size or a 2026 photo match.

The maximum remaining gap is 137.37 m at the Fairmont. The observation is 9.83 m above lake level, the model is 147.20 m, and the median measured elevation in the surrounding three metres is 146.81 m. The raw value remains in the results. Some disagreements elsewhere are genuine geometry errors near the edges of roofs. The two-dimensional footprint comparison measures perimeter agreement alone.

## Exterior studies

| City ID | Model decisions and references |
|---|---|
| 190232 | [Design architect](https://www.rafiiarchitects.com/projects/spring/) and [contractor](https://www.henselphelps.com/project/spring-condominiums/) describe a slender tower above parking. They count 42 and 44 levels respectively. Use 42 as a catalog estimate. Glass and balcony bands follow the 821 m² plate at the southeast, with a split penthouse. The [adjoining retail](https://www.tdlr.texas.gov/TABS/Search/Print/TABS2026002776) stays low. |
| 504145 | [Texas renovation record](https://www.tdlr.texas.gov/TABS/Projects/TABS2025022415) and [factory operator](https://www.basepowercompany.com/core). Retain the building at 305 South Congress. A west office band, middle roof, collar and press hall follow historical observations. Current openings, indoor workshop and finish are estimates. |
| 484112 | [UT Dobie Twenty21](https://housing.utexas.edu/housing/residence-halls/residence-hall-locations/dobie-twenty21). Turn the upper slab relative to the larger podium and recess the two plant levels. [Height register](https://www.skyscrapercenter.com/building/dobie-center/10776). |
| 505100 | [515 Congress](https://guidetoaustinarchitecture.com/places/515-congress/). Black horizontal spandrels and a 26-floor shaft in the northwest of the ring. |
| 505907 | [City exterior photographs](https://services.austintexas.gov/edims/document.cfm?id=401159) and [terrace](https://services.austintexas.gov/edims/document.cfm?id=423849). Lower rowing bays beneath glazing, a timber soffit and rising canopy. The 2017 roof returns set the slope and the opposite pitch of the narrower entrance wing. |
| 715185 | Four Seasons Hotel Austin. West block, low ballroom, three hipped roof sections and plant box. OSM way 134807221 supplies identification and ten levels. Distinct from the residential tower in record 655236. |
| 505265 | [East Ninth and Capitol Center](ninth-east.md). Modeled folded window bays, gable and low row from historic photographs and class 6 returns. Later alterations remain unconfirmed. |
| 466764 | [One American Center](sixth.md) has three five-bay sections with folded corner glazing, a long curved roof and three transverse entry vaults. |
| 569077 | [Littlefield](https://guidetoaustinarchitecture.com/places/littlefield-building/) has a cornice and brick piers at the south end. Separate silver [hotel](https://www.dpr.com/projects/aloft-element-hotel) at the north end. Street-level ornament remains approximate. |
| 570352 | [301 Congress](https://guidetoaustinarchitecture.com/places/301-congress/). Rose granite, two-level base, stepped shoulders and a glazed ridge above the office floors. The glass entry and atrium need more detail. |
| 588439 | [Hilton Austin](https://archive.hotelbusiness.com/new-hilton-convention-center-property-opens-doors-in-austin/). A 31-story L-shaped mass around an open terrace above an eight-story base. |
| 610779 | South-bank [Hyatt Regency](https://www.hyatt.com/hyatt-regency/en-US/ausra-hyatt-regency-austin). The fan-shaped wing, low middle section and garage use measured roof tiers. The pool, entry and glazing remain incomplete. |
| 653992 | [Ashton](https://greencreative.com/wp-content/uploads/GREEN-CREATIVE-AUSTIN-CASE-STUDY-1.pdf#page=1). Residential slab over a shorter deck, corner glazing and estimated projecting balconies. |
| 655110 | [JW Marriott](https://guidetoaustinarchitecture.com/places/jw-marriott-austin/) and [HKS](https://www.hksinc.com/what-we-do/projects/jw-marriott-austin/). Warm copper-toned panels in three shades and a pale stone base around a recessed upper slab. |
| 655236 | [Four Seasons Residences](https://michaelgraves.com/project/four-seasons-residences/). The south terrace drops away from the recessed shaft. The two small flanking volumes are much lower. The bay layout needs further study. |
| 655370 | [823 Congress](https://www.congressave-office.com/). Pale piers and blue glazing, hooked upper floor and rooftop service volume. The exact stage of the proposed entrance renovation remains open. |
| 697223 | East Seventh office block. The western upper mass and roof step use the historical survey. The exterior finish is estimated. |
| 718540 | [Fairmont](https://www.gensler.com/projects/fairmont-austin-hotel). Model the main roof and [lighted crown](https://www.fmsp.com/projects/fairmont-austin/) separately from the spire. Its tip is at +188.85 m using the [180 m architectural height](https://www.skyscrapercenter.com/building/fairmont-austin/13966) and an estimated +8.85 m entry datum. |
| 733229 | Colorado Street block. Two different heights meet at an oblique joint. Newer site conditions need verification. |
| 734506 | [300 West Sixth](https://www.endeavor-re.com/wp-content/uploads/brochures/300WSixth_BRO_OFF_Endeavor_web.pdf#page=1). A curved metal and glass vault completes the south slab. The 23-story [office](https://divcowest.com/divcowest-doubles-presence-in-downtown-austin-with-addition-of-1-8msf-commercial-portfolio/) was mislabeled in a local OSM extract. Norwood Tower is a separate site. |

## Convention district

The [October 2026 project update](https://unconventionalatx.com/site-progress/) documents nearly complete excavation, foundation pours, three cranes and rising steel. The [redevelopment FAQ](https://unconventionalatx.com/frequently-asked-questions/) documents demolition and the expected reopening. The former hall, City 655736, stays in the historical register. The simulation uses its perimeter as a closed site. It has no playable interior or roof.

Both terrain detail levels remove 532 grid triangles covering 26,600 m² entirely within that perimeter. An independently resident apron, retaining panels and foundation floor cover the opening. The three lattice cranes and incomplete framing are art estimates. Excavation limits, depth, fence, crane positions, construction heights and exact December progress have not been surveyed. Street grades and player collision are unchanged. The replacement block and the other fifteen sites now inform the baked ground shadows and reflection probes. The probes approximate curved caps as horizontal plates and omit thin spires and open trusses.
