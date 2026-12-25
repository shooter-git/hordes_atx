# QA and release review

## West Sixth and West Avenue

- Corrected a sloping shed that crossed a flat terrace, the high edges of the Seventh Street landing, three garage driveway samples, the one-way lane drop at West Avenue and a sign intruding into the street.
- Recheck the changes of level in [the terrace row](docs/west-sixth-hill.md), the west approach to Sixth beyond the block and the actual extent of the recent patio work.

## West Seventh and Rio Grande

- Corrected the tree in the Rio Grande drive, the east alley gap, a missing Eighth Street parking arrow, the projected fascia at 706 and the floating roof access at 717. A regression covers standing and airborne visitors returning to the corrected deck.
- Check the porch plantings, trim transitions and sheltered parking views on [0266](docs/west-seventh-hill.md). The western parking grade, three roof heights and current street appearances need stronger evidence.

## West Eighth and West Avenue

- Compared 809 West Avenue with the district photograph and corrected the arched entry, narrow lower opening and upper window alignment. Adjacent bands of paint replace overlapping siding strips at close range.
- Corrected the end of the player grade coverage on West Avenue, the driveway wall, one tree inside 803½ West and the opposite curb gaps. Closed exposed porch edges, supported the front dormer and fitted the two sections at 804 Rio Grande separately.
- Inspect [0251](docs/west-eighth-hill.md) for changing roof trim at distance and the visibility of the Kuehne garden wall. Confirm the inferred bank, two outbuildings and the present ramp at 802 Rio Grande. Historical vertical errors remain open.

## West Avenue at Ninth

- Extended the slab below the carport and portico. Matched the projecting gables to the collision model and replaced the outbuilding gable behind 707 West Tenth with a single slope.
- Closed an 8 mm separation beneath the timber rake. Added separate support for the projecting chimney caps, including the outer corners on the Miller house.
- [Block 0234](docs/west-ninth-hill.md) needs current measurements for the rear store and 901 West Avenue, confirmation of the covered drive and a follow-up on the two 5.61 m roof outliers. The former outdoor venue’s present furnishings remain uncertain.

## West Ninth to Tenth

- Closed missing paving beside the traffic circle, a raised sidewalk at Celia’s Court and two unguarded landing edges. Split the low east wing at 907 Rio Grande where the roof dipped below its collision surface. Independent checks now cover 27,902 roof probes and 120 walking trials.
- Recheck the [15.02 m discrepancy](docs/nueces-ninth.md) and inferred garage plan, the outbuilding uses and the rear elevations. Inspect small roof trim offsets, the distant parking interior transition and the shared sidewalk boundary near the northeast corner during final footage review.

## West Tenth and Nueces

- Closed the west garage wall at the upper ramp, aligned paving cuts and repaired the return drive at 601 West Eleventh. Matched the exposed garage corners to their walls and corrected the pooled water and garage collision ceilings. The carriage apron now meets the paving.
- Confirm the internal connections, recent facade finishes, pool edge and planting against current evidence. Inspect the 16.18 m maximum at 600 West Tenth and the north roof changes at the Sampson house. Review the 1.21 m grade difference west of the pool and check the corner on a physical phone.

## West Tenth and Rio Grande

- Corrected a gap in the service lane, the step through the north curb, the unguarded rear deck edge and the bus turn at the circle. The two lowest treads now follow the cross slope.
- Open checks include the largest individual historical roof residuals, the finish of the small outbuilding, the appearance of the upper balcony after remodeling and the precise street furniture and planting. The continuation east of Rio Grande now joins at the circle.

## Pease and West Avenue

- Closed the gym roof seam, placed paving beneath the diagonal canopy and cleared the foot of the north stair. The West Eleventh sidewalk now clears the south terrace in both directions. Added physical contact for the wire fences, retaining walls, swing seats and slide.
- Before the West Tenth update, nine test points south of West Eleventh lay over 0.25 m below the intended support level. The largest discrepancy was 0.289 m. The extended survey cleared all nine.
- Current photos still need to confirm service building finishes, details of the play equipment and the condition of the school during redevelopment. Hardware performance on phones remains unverified.

## Paramotor in landscape

- The sleeves intersected the front suspension lines. The folded wing pulled the guides through the pusher. Check the [attachment and clearance tests](tests/webbing.test.ts) before changing the wing, glove, harness or shoulder profiles.
- The original straight sleeves left a gap at the shoulder, and the backrest obscured the bottom of the view. The revised cockpit passes the shoulder contact and downward camera probes. Check touch control overlap on a physical phone in both orientations.

## Recorded sound checks

- A full-volume rifle hit with two close explosions exceeded full scale. A 2× oversampled output stage now passes the [same-frame reproduction](tests/peaks.spec.ts). The follow-up sweep found no true-peak overloads in 360 scenes.

- Mobile WebKit rejected the second wind and wave elements. A Web Audio fallback now continues through the next take. A 56-second mobile-mode run covered sustained playback, changes of take, leaving the shore and returning. Pausing during the crossfade also preserves its position.
- Removed overlapping recordings from attack, impact and feeding groups. Every source interval and all six ambient cuts have regression coverage.

- Replaced five CC0 packs with undocumented capture methods. Steady flames now use separate recordings from ignition, and browser checks reject empty or silent short effects.

- Fixed missing offline MP3 files, silent wind after an Opus failure, engine exports deleting heavy-engine clips and early disconnection of delayed layers. The bank and worker checks cover both codecs. Three car alarm loops and three flight layers have dedicated browser checks.
- Open for physical listening are headset balance, iPhone interruption and resume, and the 34–40 ms quiet interval measured in WebKit between alarm loops.

## Rio Grande at West Eleventh and Twelfth

- Resolved two reversed staircases, two pairs of duplicate trees, two trunks in buildings, the missing Nueces apron, a low return at 602 and a spawn pocket under the porch. The follow-up found no open positions among 151 formerly exposed points. All 30 stair runs and 14 furniture routes passed. The outer soil now blends past the walks along Rio and Eleventh. Grade checks of visible open surfaces passed after adjustment. The bare mesh under raised surfaces can still sit more than a metre below the treads, so keep the overlying steps and contact volumes together.
- Reviewed 31 day and 31 night captures at Medium, including the view in both directions on each road section. The rear elevation of Capitol Quarters and the garden edges still read as flat, especially by day. Check those finishes at High. The mixer and emulated layout checks still need an outdoor headphone and physical phone pass.
- Open for photographic review are the contemporary finishes, the missing fence and gate at 606, use of the alley buildings and the north sidewalk across West Twelfth. The 2017 scan predates Capitol Quarters. The 8.2 m local historical outlier at 602 needs a new height reference.

## Nueces and San Antonio, pilot view

- Fixed the steep sideways approaches to the porch landings, the Tucker rear guard and the unguarded tent column. The lower Tucker windows remain visible beneath its stair. Independent checks found no gaps in 312,089 exterior wall probes. Revisit the 29–30 cm first rise at Kleberg and the change of up to 52 cm in the terrain mesh at distance near the retaining wall. [Survey limits](docs/nueces-street.md) include the inferred tent installation and unsampled roofs.
- The reported paramotor view showed square toes, five bars instead of lacing, segmented legs and an open harness. Check the revised [cockpit views](bench/pilot.mjs) on a physical phone in portrait and landscape during takeoff and banking. Compare the offline audio transition from power to glide on a Home Screen install.

## West Eleventh and flight

- Recheck [block 0217](docs/guadalupe-west.md) against recent photographs. The two smallest buildings have no verified finish, the current occupation of the older corner is uncertain and the 2017 survey predates the Earle roof. Check the elevated parking edge, alley, median finish, inferred lights and sign clearances in both directions. Large residuals remain at the church and the southwest office roof.
- Fixed two Granger corner reports, where the concrete bands stepped and the north recess exposed interior walls. Recheck the sparse parapet returns 15–16 m south of the joint against a newer survey. Verify the regression from `57-south`, `twelfth-west`, `joint-west` and `joint-north` at both detail settings after any change to the parking geometry.
- Flight review caught suspension lines separating by up to 30 cm, missing terrain behind the lake, and two visible openings in distant garage foundations. Software-rendered checks passed after correcting all three. Measure added aerial rendering cost on phones, then recheck the horizon and cockpit during rotation and landing.

## West Twelfth review

- The expanded checks found abrupt steps where sloping streets meet level decks. Blend the final 2.8 m to the threshold. Keep the Congress bay inside the recessed facade, the Lavaca entrance between mapped trees, the San Jacinto Center descent on the longer apron and the West Fifth approach clear of terrain.

- The first approach pass found a construction pit under the newer Ronald Earle drive. Refit to the surviving sidewalk. The expanded pass also caught uneven outer sills, an estimated lamp in the Granger bay and a runner losing track of the street midway up a basement ramp. Tests cover the corrected geometry and pursuit.
- Verify the annex finish against a current exterior photo. Review the carriage roof slopes and the large local residuals near the office edges. Keep [block 0220](docs/granger.md) open until these and the street comparisons have independent review.

## Parking, launch and courts

- Verify the garage fit and floor arrangements against published plans where possible. The blue map points lead to game openings. Confirm the Executive Office Building entrance and the extent of the covered Rainey wing. The [remaining surface lot](docs/parking-candidates.csv) has been excluded. The threshold, approach and column tests are regression checks.
- On real devices check the turn toward the lake, banked flight and power-off glide. Review the lawn at a shallow angle for residual single-pixel edge glints observed under software rendering. Check canopy and hand framing on phones with sensor cutouts.
- The [review at Seven](docs/rio.md) retains conflicting lidar measurements in the reported maximum. Inspect the remaining eight cells above 1 m error at Crow-Tenant. The Posada gate is open for play. Fountain dimensions, finish and planting are estimates.

The southbound segment 390 render showed broken concrete bands at [300 West Sixth](docs/guadalupe-sixth.md). The two wall heights now agree and the pier closes the seam. Verify the finish, bay spacing and corner treatment against a dated view. Stop 1967 also overlapped the walking path. Its pole and bin now sit toward the building, with the pole covered by the 1.8 m path test.

## West Sixth, Nueces and Rio Grande

- Inspect the southeast shoulder and north window reflections at Sixth and Guadalupe in motion. Check the tower silhouette against an additional view from the south. The northern comparator uses a 2024 skyline.
- The roof discrepancies and court are addressed in the parking and courts review above. The Sayers House flight coverage is below the comparison gate.
- Check the estimated lamp intervals, new tree wells, canopy posts, rear service structures and storefront divisions against recent imagery. Review the curb transitions on physical phones. Keep the corrected porch, crossing and slope checks in the suite.

## West Tenth plaza and the four blocks from Ninth to Seventh

- The garage now admits pedestrians at all four aprons. The game uses a partial lowest deck, inferred turns and painted arrows. Check the estimated surfaces against any future licensed interior views.
- The corner marker and the seating now occupy the plaza separately from the five benches under the canopy. The plaque uses a symbolic relief and abbreviated lettering. The bench lengths and the former fountain finish still need current, independently licensed close photographs.
- The skywalk grade, return and abutment now have two-distance geometry checks. Verify the glazing, interior lighting and soffit finishes against a more recent public view.
- The lower West Seventh curb, rocky bank and two-stage stair widening have been corrected. Inspect diagonal gallery joints and distant tree transitions in motion. Review the sparse outbuilding and the outliers around the pool tower before signing off these blocks.
- Confirm the wooded area, signs and street furniture on physical phone hardware. Compare GPU timings on the ground with those looking across the entire city from the courthouse roof.

## County complex

- The earlier solid jail roof and the solid 677392 plaza block are gone. Check the strand filter, canopy shadows and flag movement on phone hardware. Review the inferred façade on Nueces and street furniture against dated exterior photographs.
- Control rays cover the former gap at the courthouse connection and the walk across the block. Keep the bank below the public paving when adjacent sidewalk data changes. Inspect four tree contacts on the next block south of Ninth.
- The older photo and the later survey support a framed recreation deck. Markings and individual fixtures on the slab remain unconfirmed. The 2026 appearance has no full photographic signoff.

This ledger distinguishes measured checks from pending review. A green CI run only covers executable gates.

## Guadalupe and Trinity

- Corrected the theater landing, three stair runs and low City Hall stage, and kept terrain below the waterfront pool. Recheck the estimated coping, stair treads and handrails against present-day photos.
- Patched five roof gaps and the Block 21 landing at 116 previously uncovered survey cells. Review the remaining roof edge errors and the 122 ground and 105 projected faces outside the [directional test](docs/middle-streets.md).
- Restored eight junction approaches, closed 18 paving gaps and resampled the road surface beside the two squares. Check painted offsets, temporary works, shelter orientation and inferred lamp spacing on the ground. Recheck the inferred trunk positions west of Guadalupe and the bike stand at West Fourth. The surveyed location has about 17 cm of variation across its base and was rejected by the placement check.
- Inspect both screen orientations and the high-detail night route before final visual signoff.

## Fifth to Eleventh

- Corrected soil showing through the Brazos approach, high asphalt along East Eleventh, the offset west pinnacle and the cathedral doorway. Closed the southwest return near u91 v356.2. Check transitions behind the curb on steep slopes. Residual height differences around 0.32–0.36 m remain on Brazos and on West Tenth and Eleventh.
- Removed a false wall beneath the Long Center canopy, restored service roofs and closed the Palmer roof returns. Four canopy and lobby edge observations score against bare ground. Review the Palmer approach, paving markings, service doors, terrace details and event lighting against current ground photography.

- Closed the missing roof samples at the cathedral return and the join on the Ninth Street garage. Kept six missing intersection approaches in the signal inventory when applying the new curb profiles.
- Check [directional differences](docs/upper-streets.md), especially East Eighth to Tenth, against current photographs. Do not close open passages to improve agreement with an overhead outline.
- Verify lamp spacing, shelter offsets and the adjusted dock positions. Inspect the Lavaca crossing where the survey has a break under the skybridge. Keep present-day planting, curb signs and materials open for review.

## Signals and street lighting

- The solid red signal lenses now alternate with unlit red glass. An early build rendered bright orange under filmic tone mapping. Lowered the emissive intensity and removed most of the green. Verified both phases in daylight and at night, with the same phase restored after loading. Check long play on a physical phone and the stationary background cache during a real campaign.
- The curb interpolation initially left eight signal shafts outside the revised sidewalk bake. Regenerated the paving and checked the supports again. The midblock lamp west of Lavaca near Second now stands in the wider recess.
- The [eight-block check](docs/side-streets.md) identifies directional differences on both axes. Ground walls, upper projections, active construction, sign placement and the current state of trees remain open.

## César Chávez to Fifth on the two outer strips

- The north curb of East Third reached three earlier trunk centers. Refit the wells clear of the cycle approach. Clear the Whitley garage, the San Jacinto entries, the hotel court opening on West César Chávez and the narrow south walk along East Fourth of lamp bases. The independent fixture scan found no driveway core overlap.
- The 301 Brazos lower southeast corner stopped short of the surveyed sidewalk. Extending the base and garage by 1.27 m reduced uncovered roof samples from seven to one. The easternmost 2023 aerial trace at u196.64 still differs from the façade returns around u193.11. The wide service opening and higher setback stay open.
- Current elevations and storefront details need photo review. Verify the remaining narrow sidewalk opposite the Lavaca apartments, the outlet by the garage on San Jacinto and the separation between the transit shelters and adjacent façades. The Fourth Street marker and cabinet need a close camera check.
- Keep the 2017 comparison separate for the Hanover and 300 Colorado towers and the active Fifth Street construction site. The earlier structures occupied those lots during the flight. The small utility building and pub lack enough classified roof samples.

## The lake approach, 0.2.12

- Removed a 1.5 m sidewalk remnant over the 3.5 m trail and corrected downward pavement normals. Reduced self-shadow bands on mobile. The landing, fork and connecting path cleared 32,225 samples after trimming.

- Closed a 1.7 m gap at the west walk of Congress. Graded the Butler fork and replaced the flat strip beneath the road with the [north bank trail crossing](docs/river-bridges.md#north-bank-trail-bridge-and-overlook). Removed grass covering up to 73 cm of the deck edge. Independent checks found no further terrain intrusion in 64,782 samples at both detail levels. Fourteen directional routes and five jumping routes passed. Verify the hidden curve, approach grades and illuminated railing against additional photographs.
- Moved a shade post off the north stairs. Added physical edges at the garden seat and mist poles. Old saves now recover outside the sealed pool terrace and two vehicle pockets. Independent checks cover 54 placement cases.
- Corrected five crossing centers, added the bridge approach crossing, closed a thin gap under the angled landing and moved both cycle transitions clear of the curb. The largest East César Chávez grade error fell from 0.361 m to 0.071 m.
- Moved a blade away from the lamp at Congress, shifted light standards off several drives, cleared the hotel entrance and moved a shrub off the bike stand. The original faceted shrubs have been replaced with the leafy material. Confirm the 100 block poles, bins, planted species and the inferred garage recess in current photos.
- [The roof comparison](docs/first-streets.md) still has large outliers, including a 3.45 m median offset at the lake terrace. Check the redeveloped shade roof and the missing historic pavilion. The steep garden turf beside the paths is approximate. The lakeshore end of Brazos still differs from historical ground by almost two metres.

## Second to Third, 0.2.11

- Fixed two concrete tapers cutting into the southbound cycle route by up to 52 cm. The independent check now clears the central 2.25 m along both tracks. Grounded eight signal masts and moved the tree well clear of the restaurant shade. Check foliage at full maturity and after seasonal planting.
- Removed duplicate entrance geometry in front of the Austonian and Frost. The roof check now uses the actual Austonian mesh and landing. Corrected the gallery party wall after 37 missing cells in the restaurant roof comparison.
- Repositioned lamps along Congress, including a post on a tree well in the 900 block. Some supports remain estimates. Check the remaining corner records against current photography before adding any further posts.
- Large roof outliers remain visible in the [historical comparison](docs/second-streets.md). Current paint at 201 Colorado and the precise furniture and planting installed on Congress remain open. The adjacent 100 block still needs its plazas and walkable grade changes.

## Third to Fourth, 0.2.10

- Fixed the missing northeast signal at Third and Congress. The route node sits near the bike refuge. Using half a nominal street width placed the crossing in traffic. The crossing now starts beyond the surveyed north curb. The junction suite checks all 675 candidate approaches and the new local test checks the crossing and pole clearances.
- Restored 16 suppressed trees and four sign posts. The west alley and Colorado garage drives stay clear. The trailer stops movement and legacy saves resume outside its footprint. Check recent imagery for signs displaced by roadwork and for the current trailer position, canopy spread, street seating, tree condition and lamp types.
- Extended the Koppel cornice to cover 32 missed roof cells while leaving the street wall recessed. The maximum residual at Colorado Tower is still 120.72 m. Check abrupt edges and lower surfaces individually. Floor counts and upper screening remain approximate.
- A network change interrupted a lighting request during an earlier public test. The texture now retries twice without replacing its material or navigating the page. Recheck on real phones switching networks.

## Fourth to Fifth, 0.2.9

- The original Frost roof was unsupported and the alley was closed. The new east terrace, covered lane, arcade and old saves have independent movement and surface checks. Lighting, soffit beams and drains break up the initial plain passage.
- Patched eight corner gaps, three raised service lips, bare ground by the western towers, a seam between the towers and a lamp that narrowed the walk. The Colorado and Brazos centerlines stay straight across the short loading insets. Identified two tree points on the new south carriageway and moved them to the adjacent walk. Retained the narrow 1.1 m section of West Fifth dictated by wall and curb.
- A grade correction extended into the courthouse landing. Restricted it to the southern extension and repeated the landing rays. Updated the rooftop tests to sample the actual Frost mesh and terrace perimeter.
- Replaced the first blocked review cameras, refined the repeated lobby displays, corrected surface markings, and separated crown lighting from the glass. Current [reference gaps](docs/fourth-streets.md) include large individual roof errors, the exact 408 lot condition and street work, new tower offsets and current fixture placement.

## Fifth to Sixth, 0.2.8

- Fixed eight unpaved corner gaps, two lamp positions inside the western building, the south walk behind the lofts and bare ground in both alleys. A second pass found a small gap by the western rooftop venue and uncovered strips beneath the east projections. The corrected surfaces passed the independent sampling check.
- Moved an East Sixth sign and lamp out of the surveyed driveway area. Twelve new bike hoops clear the regular pedestrian ribbons. Corrected two review cameras obstructed by fixtures and added four close views.
- The 500-block turn arrows crossed the sidewalk in the first render. Corrected the coordinate order and tested every stripe vertex against the variable curb line. Shortened the opposing signal arm to maintain clearance at the narrower corner. A second regression test measures the paint area of the combined East Fifth arrow after correcting its folded contour.
- Open review includes present seating, actual post offsets, upper bays along Fifth, the southwest courtyard, the 515 tower edge and through access. The [reference notes](docs/fifth-streets.md) distinguish conditions visible in older photographs from survey points. Hardware and full day and night checks across the city remain open.

## Sixth to Seventh, 0.2.7

- The street-level comparison showed exposed terrain at the Sixth and Brazos corner. Added a rounded return and landing at the two measured curb ends. Local texture coordinates keep the vertical curb face in the concrete material. A mesh test checks the material range, orientation and both end heights.
- The old Driskill mass obstructed the arcade. The replacement keeps supports outside both walking lines and separates roof and ground collision. The near view showed blinds stretched across tall entry arches. The entries now have glazing bars, brass trim and door reveals.
- The hotel on Seventh had no pedestrian opening on its south side once the road moved. The low canopy now overhangs the walk. Recheck the inferred wall line against a current side view. One additional signal approach now clears the pole placement tests.
- A north lamp on Seventh intersected the building. Removed it. Check the Brazos sign by the restored tree from both sidewalk directions. Its post clears the trunk but foliage may obstruct the face.
- Open review includes the exact canopy dimensions, the current Seventh annex entrance, the covered alley west of Congress and the newer hotel terrace. The 2017 comparison retains 45 perimeter misses on the Driskill.

## Eighth Street and Congress, 0.2.6

* A second sidewalk view revealed overlapping atlas cells at 823. The address and takeaway lettering now occupy separate regions. A regression test checks the full set of rectangles and the space between them.

* A Low camera revealed alternating dark triangles on the West Seventh boarding pad. Corrected the surface winding on both sides of the street. The regression test checks each triangle against the upward direction.
* Corrected the blocked passage under 816, raised sight lines through its walls, pavement crossing the lower rear glazing, the offset wing and four misassigned storefronts. The walking test samples 1,001 stations along three parallel lines. Four tree grate checks cover lamp clearance, signs and lane edges.
* Keep the historic roof comparison open. The [record-level results](docs/eighth.md) include large local misses at the roof transitions. The 2017 returns cannot determine the current condition of the rear work at 809 or the post-flight hotel.
* Check the [furniture audit](docs/eighth-furniture.md) against recent licensed views, especially the stop locations, traffic sign omissions and any new street trees. The [agency inventory](docs/transit.md) describes 122 sites, with individual placement still pending for much of the map.

## Cross streets and rear elevations, 0.2.5

Review found floating grates and bench feet, gaps at the curb, missing alley pavement and an abrupt transition on Eleventh. Fitted the supports to the grade, extended paving and continued the adjacent road profiles. The [street study](docs/north-streets.md) records the assumptions behind the corrections.

A small exposed patch on East Tenth came from an alley apron approximately 4 mm above the asphalt. Lowered the overlapping ends, rechecked four locations and compared both lighting states. Filtered lamps overlapping Pfluger and corrected the bench slat tilt and foot depth. A bench near campus still leaves approximately 1.18 m of clear passage in the mapped walk. Recheck after path refinement.

Open review includes carriage house finishes, rear walls with sparse detail, exposed grass at some alley edges, curb ramps, parking layout, present signal and lamp spacing, tree species and pruning, secondary facades, sign rotation and current movable furniture. Day and night stills exclude the horde and interface. Motion, physical phone and laptop performance, and final photo comparison remain open.

## Ninth through Eleventh on Congress, 0.2.4

- The first integrated render lost an exterior return, left grass at entrances, and used the grass texture channel on some concrete. The review also found speckles in night windows and excessive geometry drawn behind buildings. The corrected captures show continuous balcony walls, visible paving joints and stable window panes.
- Reproduce with `node bench/congress.mjs` on a production build. Inspect all 16 views on both presets by day and night. These street-only captures complement the character review.
- Open issues include turf and a slab edge at the southwest Tenth crossing, the extent of protected bicycle lanes and posts, current street furniture, the streets toward Brazos and Colorado, and registration of tall roof edges. A complete recorded review and physical phone test remain open.

## Character review, 0.2.3

- Run `node bench/characters.mjs` after building. Compare the outside and inside frames for color, posture and ground contact. Evaluate the advance and face frames separately. Include the night captures. These staged frames isolate a particular encounter.
- Four upright models on the opening street had roughly 70–75 mm of shoe penetration before the pavement correction. The moving sample came within 3 mm after correction. Check more curbs and sloped intersections. Crawler support remains approximate, especially when reaching across a grade.
- The high-detail hair, caps, fingers and jacket silhouettes still change at close range. Compare the new distant mesh in motion on physical phones. Continue reviewing street-level repetition, vehicles, transitions, lighting and distant window detail in each district.

## Phone display review, 0.2.2

- Both the installed title and street lost the bottom 59 CSS pixels in a simulated short fixed layout. Run `node bench/viewport.mjs` after building. Repeat with `ATX_ENGINE=webkit` using Playwright WebKit. This checks painted pixels, crosshair alignment, control hit areas, rotation and ordinary tabs. Physical iPhone confirmation remains open.
- A stationary shadow refresh could run while the street was hidden. Force a visible draw for solar changes and the first outdoor frame after indoor reconfiguration. Check the cached street between 59.9 and 60.01 game seconds.
- Visual review remains open. At the Congress start, sparse street furniture, repeated facades, vehicle surfaces and distant character silhouettes still need improvement. Measure moving frame times on actual hardware after the resolution increase.

## Reproduced and fixed

| Observation | Recheck |
| --- | --- |
| UT Tower finial reached 97.50 m against the 93.57 m height field. | The finial was shortened. The mesh test now checks all 11 landmark peaks against their height fields. |
| Roof entries initially landed in the air over architectural crowns. | Landings moved to supported areas. Vertical rays at 81 sample points per hero found no gaps or projections over 20 cm in the sampled roof surfaces. |
| Eleven City structures below 5 m² were missing in the play area. | All 3,501 exported outlines now match the GIS cache. Six City polygons are superseded by OSM ways. No other downloaded City polygons intersecting the boundary were omitted. |
| A disconnected controller left aim assist on. After touch input, switching to a mouse could also prevent looking around. | The mixed-input regression failed four checks on the old code. With the fix it passed all six, including disconnect, controller to mouse, touch to mouse and ignoring a compatibility click generated by touch. |
| Per-step simulation cost was high with 474 infected. | Bridge segments, shoreline and buildings now have spatial lookups. Full simulation tests were repeated after the change. |

## Reproducible evidence

* `npm test` exercises the fixed-step simulation on both fixtures and the exported city. District travel checks start at each road anchor and apply commands for one second on foot and in a sedan. Lobby tests begin at exterior doors and traverse both directions, including the roof. Equipment checks inspect all pickup and vehicle placements.
* `node --import=tsx tests/sweep.mjs` runs a full simulated campaign. With the original dawn start, the assisted bot cleared 510 including reinforcements and won at tick 330,624. After the change to a 10 am start, an independent run with assist disabled cleared 516 including reinforcements and won at tick 348,252 with 100 health, 0 remaining and a 24-hour clear streak. Both used a marksman at two real seconds per game hour. The new default is 1,800 seconds per game hour. The bot issues commands directly and has access to world state. This does not test a physical controller.
* `python tests/check_overlay.py` uses the downloaded source cache to write plan-view SVG and JSON evidence in `test-results`. At the tested revision, the maximum sampled outline discrepancy was 0.296 m rounded up. See [ACCURACY.md](ACCURACY.md) for coverage limits.
* `npm run smoke` checks the static build. Use `ATX_REVIEW=1 npm run smoke -- -g "fixed camera"` for the High day and night recording and [reference gallery](docs/viewpoints.md). Keep evidence before rerunning Playwright, which cleans its output directory by default.

## Full input campaigns

Run `node tests/browser-campaigns.mjs` to launch the campaigns and the input switching check in headless Chromium. Append `mouse`, `touch`, `gamepad` or `mixed` to select one check.

Each bot starts a fresh solo marksman game at 10 am with 474 infected, checks the 1,800-second default and selects the two-second game hour. The planner reads simulation state for routing and target selection. Every simulation tick receives only the command returned by the game's `Input` class. Reinforcements, damage, ammo and the 24-hour hold use the ordinary game rules. The gamepad planner has to turn more slowly during obstacle recovery to stay within the right stick's maximum turn speed.

The mouse campaign dispatches keyboard, mouse button and drag events. Touch uses synthetic pointers for the virtual stick, look area and action buttons with emulated capture. Controller input uses a synthetic Gamepad API device. The harness skips rendering and runs fixed ticks as fast as the CPU allows. Separate smoke tests check the menu, HUD and win panel. Physical devices, trusted pointer lock, sustained frame rates and human difficulty still need hands-on review.

Before moving the five district anchors to their named streets, all three campaigns cleared 516 infected and held the city for 24 hours. Mouse and keyboard won at tick 326,826, touch at 318,155 and gamepad at 417,325.

The follow-up run used the revised Red River, Sixth Street, Rainey, South First and SoCo anchors and the input switching fix. Chromium reported no page or console errors. Reinforcements differ because night waves contain more infected.

| Synthetic input | Winning tick | Cleared | Remaining | Health | Clear hours |
| --- | ---: | ---: | ---: | ---: | ---: |
| Mouse and keyboard | 334,386 | 513 | 0 | 100 | 24 |
| Touch | 367,665 | 513 | 0 | 100 | 24 |
| Gamepad | 422,820 | 516 | 0 | 100 | 24 |

## Mobile and crossing review

* The Pease Park crossing disappeared with the distant lake group in the first High review. The five creek crossings now have independent visibility bounds. The geometry check casts a ray against those production meshes at each route.

* Fixed two overlapping touch targets on narrow phones, the low joystick at short heights and a drag handler that depended on relative mouse motion. Check two simultaneous fingers, rotation, map selection and pause/save/resume after layout changes.
* Adjusted the north Lamar connection, both low landings at Congress and the east Corgan transition. The trail east of Waller Creek still intersects building 528656 about 34 m from the crossing. Check the trail alignment and overhang against current photography before changing the building.
* The initial hosted software renderer missed the Low frame-time limit. Phone heat, memory, frame pacing, safe-area behavior on hardware and current bridge finishes remain open.

## Open review

| Area | Required evidence or correction |
| --- | --- |
| Viewpoints | Resolve remaining differences in the [second comparison](docs/viewpoints.md#second-comparison-pass). Several photos predate major development. |
| Districts | Correct road and terrain overlaps and recurring window patterns. Review continuous moving gameplay through the 21 districts. |
| Buildings | Independently confirm facade, roof, doorway and silhouette details. Check non-landmark access near equipment and non-convex roof edges. |
| Character motion | Inspect close-up model reuse across distance changes, crawler and corpse poses, foot contact, stagger, falls and interaction transitions. |
| Effects and mix | Check every impact surface, chained blasts, positional audio and loudness in a representative recorded playthrough. |
| Controllers | Confirm the three automated runs with physical controllers, touchscreens and a mouse with pointer lock. |
| Hardware | Verify frame time, peak resident memory and initial transfer on physical target laptops and phones. Software Chromium timings cannot certify those devices. |

## First High review

The first recording includes all 42 district captures, twelve comparison positions and 2,700 video frames. The frame scan found no blank intervals. A visual review of the 54 stills found the issues below. See [the comparison notes](docs/viewpoints.md#first-comparison-pass) for individual references. Run `python tests/scan_review.py PATH_TO_CAPTURE_DIRECTORY` with ffmpeg and NumPy for the per-frame report.

| Area | Findings to recheck |
| --- | --- |
| UT South, West Campus | Sparse dirt setbacks and repeated institutional facades. Main Mall missing pavement and arches. |
| Museum District, Judges Hill | A tree trunk and sidewalk intrude on the Museum District road. Lampposts appear in the Judges Hill intersection. |
| Medical District, Waterloo, Courthouse | Ground-floor walls with little variation. Windows and asphalt patterns repeat. |
| Capitol, Congress | The dome is visible from Congress, but unlit at night. The park needs trees and paths. |
| Old West, Red River, Sixth Street | Some roadside trees clip sidewalk edges. Commercial areas lack doors, awnings and varied storefronts. |
| Market District, Republic Square, Warehouse | Pale sidewalk strips cover portions of asphalt. Glass shows a noisy edge between bright and dark reflections. |
| Seaholm, Convention Center | Bare banks and incomplete paths. Lights lack a visible pool of illumination. |
| Rainey | A patch of ground shows through the roadway. Lake and skyline lack reflections. |
| Auditorium Shores, South First, SoCo | Open dirt strips separate roads from generic building masses. Dark local roads have little ambient fill. |
| Controls | The keyboard, synthetic gamepad and emulated phone each cleared a staged final encounter and reached the win panel. This is distinct from three full physical-device runs. |
| Performance | The first software Low trace exceeded the 450 ms tail guard. Recheck after optimization. The initial Medium dev run was interrupted by a hot reload. |

## Second High review

The follow-up recording covered the same 21 district anchors at noon and 10 pm, plus all 12 recalibrated [comparison views](docs/viewpoints.md#second-comparison-pass). The Playwright run passed. The automated luminance scan examined all 3,105 frames and found 56 scene transitions with no uniformly blank frames. QA also examined every day and night still side by side. These are static camera positions with moving actors hidden. The review cannot establish animation continuity or playthrough quality.

* The Museum District traffic lane is clear of the earlier tree and walkway, the Judges Hill intersection no longer has poles in the center, and the Capitol dome is lit from Congress at night. The new rail crossing is visible from Seaholm.
* UT South now shows paving and trees, but an abrupt transition from paved plaza to road remains. Shopfronts and awnings add variation in West Campus, Waterloo, Old West, Courthouse, Red River, Sixth, Market and Warehouse. Empty stretches, repeated upper windows and flat ground still stand out in Medical, Capitol, Republic Square, Convention Center and on the south bank.
* Market and Warehouse still show pale strips over the roadway. The Rainey anchor shows an exposed patch of soil. Night streets remain dark in the follow-up capture. Later lamp and street edits need another review.
* The Low rerun in software Chromium reported 45 frames with a median of 84.9 ms and a 90th percentile of 298.5 ms, below the regression cap. This was a stationary view with cached background and animated foreground. Check a moving camera and thermal behavior on target devices before approving performance.

## High gameplay captures

QA inspected all 168 street images on seven contact sheets, revisited selected originals in every district and checked all 18 interior originals. The first active recording covered 1.15 m of movement per street clip, four frames at noon and four at 10 pm in each district. Each of the nine interiors has two frames from one position. The scan found no blank or consecutive identical images. The six-frame-per-second preview has 186 frames over 31 seconds. These samples cannot establish continuous animation quality or audio sync.

The following findings refer to the first active capture before the pickup, parking and landscape revisions. Street references use the sector number, hour and frame index from the image names.

| Capture | Observation and recheck |
| --- | --- |
| All street starts | Vehicles and pickups recur at the same offsets on the left, opposite a red-topped pipe on the right. Pickups rotate and hover at a common height regardless of size. The guitar is upside down beside both the Red River fire truck and Sixth Street pedicab. Vary placement and check contact shadows. |
| UT South, West Campus, Museum | The plaza stripes stop abruptly at the asphalt in s0-12-0. Broad dirt setbacks front the West Campus shops. Near the Museum bus, storefront glass becomes a nearly continuous black wall. |
| Medical, Judges Hill | In s3-12-0 the left building's lower window row runs into rising ground. An unbroken gray base and repeated square windows dominate the opposite side. The unlit lane is hard to follow beyond the player light in s3-22-3. Judges Hill has broad empty slopes with isolated box-shaped buildings. |
| Capitol, Waterloo, Courthouse | At s5-12-3 the center line seems to end at a glass wall across bare soil. Waterloo repeats window bands above dark storefronts. At s7-12-1 clipped branches protrude from the flat brown wall on the right, and the next block is nearly black in s7-22-3. |
| Old West, Congress, Red River, Sixth | Hard edges meet bare soil beside the Old West creek. The Capitol is clear from Congress, but the red-topped pipes stand in traffic lanes. At Sixth the double yellow stripe runs through the crosswalk. |
| Market, Republic Square, Warehouse | A front wheel sinks into asphalt in s12-12-2 and s12-22-1. Republic Square has a long dark glass ground floor. Warehouse repeats shutter and awning patterns. |
| Seaholm, Convention Center, Rainey | The railway is visible at Seaholm. Convention Center and Rainey still show unlandscaped ground beside the lanes. The earlier soil patch is absent from the relocated Rainey view, which no longer samples the same roadway. |
| Auditorium Shores, South First, SoCo | Bare verges flatten the park at s18-12-1. Repeating gray bays line the right side at South First. SoCo has exceptionally wide empty lanes and a sparse right frontage. |
| Nine interiors | The centered ROOF doors and flanking panels repeat in every room. The garage lane points into a pedestrian door. The workshop has no visible workbench. Identical wheel exhibits repeat on both museum walls. The rotunda galleries and floor star are distinctive. Check the two prone figures on the gallery stairs in motion for tread contact. |
| Interior props and poses | The item in stacks hovers in the center of the approach. Residence, museum and detention repeat this placement. The held item rises from below the camera during the tower pair and first UT South sequence, so the first frame is unsuitable for a settled pose comparison. |

### Follow-up geometry checks

* The original pipe centers fell inside 12 of 21 mapped road strips, by 2.00 to 4.44 m. This uses distance to each non-foot road segment and half its mapped width. After revision all 21 pipe centers are at least 1.85 m outside the road strips. All 21 outdoor pickup centers are at least 2.00 m outside them. Check pedestrian clearances separately.
* Both pickup checks in `tests/pickup-ground.test.ts` passed on the revised meshes. All 18 items sit at local height zero, preserve their centered footprints on reuse and leave at most 5 mm between the nearest vertex and a tilted test surface elevated 20 cm above the initial placement. Review actual curb, stair and doorway placement in new captures.
* An independent CPU check loaded the High street geometry for the first parked vehicle in each of the 21 districts. It compared the lowest sampled points on each wheel to downward ray hits on asphalt, concrete and terrain. The samples included mesh vertices within 25 mm of the local floor and 13 points across each sedan and cruiser tread. Texture and canvas drawing were disabled.
* At the revised curbs, with a 0.82 m sedan half-track, the sampled contacts ranged from 14 mm below the surface to 17 mm above it, rounded to the nearest millimeter. Without alignment, Judges Hill reached 344 mm below the surface and Market reached 327 mm below. With alignment, Judges Hill was within 1 mm and Market within 17 mm. Medical retained 12–14 mm of penetration along the concrete edge. These checks cover the parked starts only. Check moving vehicles, secondary spawns and transitions between detail levels separately.

## Streamed skyline and revised approaches

QA reviewed the twelve High captures from the first run with the outlying skyline, using the credited [photo pairs](docs/viewpoints.md). Each camera loaded its requested tiles with zero outstanding requests and zero reported failures. These are still images. Rapid turns and transitions between levels of detail need separate playback review.

### Geometry and framing

* The original distant buildings were axis-aligned boxes that omitted most surrounding blocks. The revised camera test decodes all 121 GLBs with the game's Three.js Meshopt loader, verifies hashes, checks triangles and bounds for each level, and reconciles the 62 tile counts against 19,527 unique IDs outside the simulation inventory. Both skyline tests and the three existing geometry checks passed.
* An independent full-detail check compared 245,645 roof corners from the local skyline export input against decoded vertices after applying each mesh's world transform. No corner was missing. Maximum horizontal displacement was under 0.026 m. Maximum vertical displacement was under 0.013 m. This measures export fidelity. It does not validate source heights against surveyed elevations.
* The Travis was a 35.33 m block in the older city layer, explaining the missing tower just left of Waterline in the aerial photo. The revised height is 171.30 m. The test now checks that both crowns project into the aerial frame in the expected order. Additional tests check the tower order from Pfluger Bridge and Lou Neff Point and confirm that both East Sixth storefront groups span their camera centers.
* The earlier Lou Neff estimate placed the camera roughly 38 m offshore. The new position moves it about 42 m toward the bank. The aerial retains its published horizontal position with a revised estimate of 223 m above the water datum. The 500 block heading now centers the facades instead of the intersection.

### Visual findings

| Camera | Observed changes and remaining issues |
| --- | --- |
| Congress Avenue Bridge | The closest signal bar no longer crosses the Capitol dome. Distance haze still washes out the limestone against the sky. |
| Pfluger Bridge | Both tower crowns fit the frame, with the Independent near the left edge and Block 185 right of center. The train and bridge are visible. The sail remains darker and the shoreline less wooded than in the reference. |
| UT South Mall | The clock and arcade read clearly. The flat green hedge occupies much of the foreground and the right tree obscures the upper wing. |
| Lou Neff Point | More water and a more continuous skyline are visible. The far shoreline and tree density remain sparse. The 2008 reference lacks most of today's tallest buildings. |
| Bullock Museum | The mall wall, seal, star, rotunda and arches align more closely. The wing on the right is obscured by foliage. The flagpoles and sign lack detail. |
| Capitol south grounds | The curved drive and lawn are visible. A lamp overlaps the entrance and foliage conceals the upper part of the right monument. |
| East Sixth, 600 block | The blue, four-bay storefront is centered between shorter neighbors. The streetlamp bisects it. The upper wall is unpainted on the side, and most shop windows appear black. |
| Colorado River aerial | The Travis now appears between the river and Waterline. The former white strip across the back of the city has mostly filled in. Small isolated gray slivers persist near the horizon. Rooftops, banks, docks and paths lack the detail of the 2026 photo. |
| Rainey southeast | The Travis and Waterline are distinct, but the first revised image put the crown against the top edge and a rail across the lower right. The next pose moves about 1.4 m toward the bridge edge and widens the lens. |
| Frost | The crown is visible above the tower shaft. The low brick frontage covers more of the base than in the portrait reference. |
| East Sixth, 500 block | The blue and black facades and stone arches occupy the intended part of the street. Signs, poster detail, glazing and upper parapets still differ. |
| Rainey east | The mid-bridge signal is gone. Two streetlights cross the view. The bank, distant tower proportions and sunset highlights remain approximate. The 2024 Rainey photos show ongoing construction. |

All twelve visual comparisons remain open. The automated checks establish framing and geometry coverage, with separate gaps in photographic and moving-playback review.

## Transport regression checks

A test bridge exposed two errors. A player standing on a deck 10 m above a kayak saw a boarding prompt for the kayak. A sedan crossing the same deck could damage the kayak below. The simulation now checks vertical separation. With that change, cars crossed over watercraft and watercraft crossed under parked cars without damage, a crash event or a change of surface.

Run `node --import tsx --test tests/driving-coverage.test.ts` for the four checks. The fixture positions players and vehicles on a synthetic channel or straight test lane. From there it sends simulation commands. All eleven vehicle types passed approach, simultaneous boarding attempts by two players, acceleration, steering, braking, reverse and nearby dismount. Separate runs verified impact and rebound at a 10 cm wall, a parked car and the shoreline from both land and water. These checks exercise simulated controls. They do not assess physical controllers, camera motion or collision clearances on every street.

## High comparison follow-up

Reviewed the twelve revised 960 × 540 frames. The UT path is open and the clock shows the requested 14:00. Flags flank the Bullock rotunda. Both the Capitol entrance and right-hand monument are clear, though foliage hides the left monument. The wider Rainey southeast view includes the crown and clears the railing. The aerial horizon appears continuous at this size. Roof details remain sparse. Both Sixth Street views still have conspicuous black storefronts and lamps crossing the featured buildings. The other Rainey bridge view retains two foreground lamps.

A CPU check advanced the UT clock through one hour at 60 ticks per second at both 1,800 and 2 seconds per hour. The instance matrix version advanced exactly 60 times in each run. The cached background now keys on the same minute interval, and surface readiness includes the baked light and cover images. This measures update frequency, not GPU time or memory use.

## Terrain and background review

Run `node --import tsx --test tests/render-cache.test.ts` for the six offline checks. All passed with the revised renderer.

* The original coarse grid skipped two out of three boundary samples. Before road height adjustments, 110 of 4,439 intermediate edge samples inside the play boundary differed from the straight segment by more than 1 m. The largest sampled difference was 3.07 m near local coordinates (−1540, 940). These figures measure potential gaps at changes in detail. They do not count cracks visible from a specific viewpoint.
* Coarse boundaries now retain every fine edge. Full and partial DEM tiles (24 and 20 cells across, 24 and 23 cells deep) passed edge pairing, winding and projected area checks. Moving the test camera across three tiles changed the packed draw range as expected. Staying within the same band left the index version unchanged.
* A failed skyline request used to require a reload. A simulated clock and mocked requests verified recovery after five seconds for both the manifest and a tile. The previous detail level remained visible during a failed transition. The queue reached four concurrent requests, released unused geometry after the switch to Low and avoided redundant loads at a stationary viewpoint.
* The stationary background originally hid the camera's light with the player's hands. A recording renderer verified that the cached street pass now includes the light, excludes actors and hands and retains a depth texture. Minute, quality, resolution, scene revision and camera changes all invalidated the cache. The test verifies selection of a half-float target when supported. Pixel output and frame cost need real graphics hardware for validation.

## East Sixth, Rainey and stair contact recheck

The next High gallery contains twelve new game frames alongside the same credited photographs. Its cameras omit moving actors. The 500 and 600 blocks of East Sixth now show reflections, pendants, lit interiors and illustrated signs in windows that previously appeared black. A tree partly obscures the rightmost facade on the 500 block as in the photograph. The streetlight across the blue 600 block storefront remains farther left than the photograph's utility pole. The river views retain sparse shoreline planting, simplified roofs and a hazier horizon than the aerial comparison. The southeast Rainey view keeps the tower crown in frame. The other bridge view retains two lamps absent from the older photo. These images predate the Rainey street adjustment below.

* The [Rainey display profile](docs/rainey.md) reconnects two tapers to the source road endpoints. Before joining the asphalt strips, vertical raycasts missed the paving at 736 of 4,342 probes near the southern bend and 304 of 4,342 near the northern bend. After the change, all 8,684 hit the road mesh. This CPU check sampled a 0.5 m strip across each turn, within 4.15 m of its centerline. It excludes curb geometry. The scooter remains on the verge beside the planned sidewalk gap.
* `node --import tsx --test tests/road-joins.test.ts` checks both taper cuts at 10 cm intervals. It also checks that both sides of each displayed street and sidewalk segment advance in the direction of travel, including at short turns, and that bridge ends remain unchanged. Both tests passed.
* `node --import tsx tests/check-stair-contact.mjs` samples 240 poses on the UT stairs and garage ramp at five locations and four headings. It compares each near mesh's lowest signed vertex clearance with the local simulation floor. Before the fix, a fallen crawler penetrated the stairs by 45 cm. Afterward the worst penetration was 4.03 cm and the largest gap was 4.58 cm, rounded up. This check covers live crawlers and shamblers, plus all four types after collapse. It does not measure foot sliding in motion, contacts between samples or distant animation.

## Waterfront and Seaholm follow-up

Six paired High views show the Rainey display changes at both ends and midblock. The west sidewalk now separates from the road beside a grass strip and receives more light at night. The nearest building face remains very dark. The bridge approach looking north loses overlapping lamps while retaining the Capitol sightline. The east-facing view now has one foreground lamp. These inspections hide moving actors.

Run `node --import tsx --test tests/seaholm-view.test.ts` for three offline checks. All passed with the revised world and tower model.

* The center of the Seaholm roof projects about 96 pixels higher in the 960 × 540 Pfluger Bridge camera after the change from 61.49 m to 103.94 m. Three rays at row 218 hit Seaholm before the Independent. At row 85 all three hit the Independent. This places the shorter tower in front as in the [2022 photograph](docs/viewpoints.md). The check uses the two building meshes and the simulation's line of sight. It does not rate materials or the entire skyline.
* The world digest matches the data pipeline and the outlying tile manifest. The two revised heights and floor counts match the building inventory. Only Seaholm's height changed in the world data between these revisions. Its footprint stayed in place.
* All 403 rows of the [City and OSM comparison](docs/heights.csv) passed the checks for unique pairs, model area, height, arithmetic and the 3% classification. Forty rows exceed that threshold. Sixty-four ways mention the City as a source. The test checks the exported evidence and does not independently survey the buildings.

## Twelve daylight times and west shoreline

The two time series each contain twelve 960 × 540 High captures. They predate the denser north bank and the later Seaholm glass treatment.

* Run `node --import tsx tests/check-daylight.mjs previews/daylight` with ffmpeg installed and the local gallery present. The check reads the gallery labels, decodes both series on the CPU and samples the projected hour and minute hands against nearby dial regions. Dark pixels were found at every predicted sample within a one-pixel tolerance. The strongest control response was one in seven. This checks the displayed times at these angles and resolution.
* Mean image luma on a 0–255 scale ranged from 39 to 181 at South Mall and 35 to 162 at Pfluger Bridge. Both views brightened through the morning and darkened toward night. At night the clock remained legible. On the lake, unlit upper facades stood out against rows of lit windows on neighboring blocks. Stills do not establish motion stability or the absence of shimmer.
* The newer shoreline pass adds 367 inferred trees and shrubs. `node --import tsx --test tests/shore-clearance.test.ts` verified dry roots, dock clearance and nominal canopy separation from the displayed routes. The smallest plan gap to a pedestrian route was about 0.64 m. Treat individual locations and canopy widths as estimates.
* Projected tree bounds covered 73.8% of the sampled 350 × 135 pixel bank region at Pfluger Bridge and 60.2% of a 600 × 82 pixel region at Lou Neff Point. Their tops remained below the upper skyline. This estimates coverage before leaf transparency, wind, other vegetation or objects in front. It is not a measured share of the final rendered image. The three Seaholm sightline and source checks also passed after the balcony revision.

## Evening windows and street follow-up

The new High gallery retained the twelve times at South Mall and Pfluger Bridge. The clock check again found every sampled hand position, with at most one in seven samples positive in the blank region. Whole-frame mean luma ranged from 39 to 181 at South Mall and 35 to 159 at Pfluger. Vegetation now covers more of the bank, although the crowns look repetitive in places.

The updated `tests/check-daylight.mjs` also compares four fixed facade crops at 23:45 from the Pfluger camera. The previous gallery failed this check. In the refreshed gallery, all three foreground towers show illuminated windows against dark glass.

| Crop | Earlier pixels above luma 90 | Revised pixels above luma 90 |
| --- | ---: | ---: |
| Independent | 0% | 11.2% |
| Seaholm | 0% | 7.4% |
| Block 185 | 0% | 11.0% |
| Nearby block | 10.8% | 10.8% |

Each percentage counts bright pixels in the same rectangle at 960 × 540. The measurement is sensitive to camera placement and does not indicate the fraction of rooms occupied.

The nine midday curb comparisons still show a bare downhill slope at Judges Hill (`s4-12-1`), where low buildings appear partly buried and the distant terrain has a flat edge. At Courthouse (`s7-12-1`), a broad dark wall occupies the right side behind the trees. These pairs predate the next street and actor changes.

### Offline checks of the next street and actor meshes

* Ten South Congress driveway aprons passed 20,090 vertical ray probes against the generated curb batch. For each source crossing the probes sampled 49 stations, from 2% to 98% along the crossing, and 41 points from 3 cm outside the road to 50 cm short of the mapped sidewalk center. Hits were 6.1–9.5 cm above the local terrain. Six former streetlamp conflicts cleared. On East Riverside the six restored paths remained at least 1.27 m from vehicle pavement in a plan check sampling both edges every 5 cm. These checks cover the display geometry.
* For twelve upright infected variants, a viewer at 1.6 m height and 2 m horizontal distance had a clear frontal view of 16–18 of the 18 bright eye triangle centers on each side. This sampled the posed head against its own geometry. The nearby models use 7,014–7,576 triangles each, averaging 7,265 versus 8,687 previously. This comparison measures geometry cost. Motion, appearance in the street and frame cost need separate playback checks.
* The first intersection pass still placed 18 sampled stripe endpoints inside the adjoining road after applying the bend adjustment. With the additional margin, zero of 14,886 checks failed. This compares stripe and crosswalk endpoints against shared cross streets at angles of at least about 35 degrees, excluding the separately authored East Sixth markings. The closest signal post to a sampled streetlamp moved from 0.25 m to 0.90 m away, measured between centers. None of the 649 posts fell inside a South Congress driveway.

## Active walk and entry review

These High preset captures show the version with updated intersection markings. They precede the next interior lighting, character texture and hand revisions. Each outdoor sequence starts at the district marker and contains six gameplay frames. The 12:00 and 22:00 walks cover a short section of the road. Each interior has two entry frames. This is a visual review of staged starts, with no evidence of sustained frame rate or an uninterrupted playthrough.

### Main menu and in-game information

The title illustration has legible type, strong backlighting and a clear focal point. In the desktop and phone captures, flat window grids, little contact shading under parked vehicles and sharp silhouettes make the transition into play conspicuous. On the phone the objective banner uses some of the space above the Capitol. The action controls remain readable. The map at 960 × 540 shows nine destinations at a time with no obvious scrolling cue. District numbers compete with the orange markers.

### Day and night street pairs

| District | Closest visible issue or improvement |
| --- | --- |
| UT South | The broad, pale plaza has little surface relief. After dark the first figure blends into the building and asphalt behind it. |
| West Campus | The bike and double yellow lines read clearly. Ranks of bare dark shopfronts on both sides stand out under the streetlamps. |
| Museum District | The close bus has a long opaque black window strip. Its stripe and the street markings stay clear at night. |
| Medical District | Trees and lighting break up the verge. The open parking decks on the right stay almost black even at noon. |
| Judges Hill | The exposed slope and low buildings that appear buried still dominate the daylight view. At night there is little light around the nearest figure. |
| Capitol | The office tower dominates this heading. At night its outline largely disappears around the bright rectangles of the windows. |
| Waterloo | A lively scooter color contrasts with broad, nearly vacant sidewalks and regular glass grids. The closest road is much brighter than the figures at night. |
| Courthouse | The long wall behind the trees on the right still has almost no detail. The dark outfit on the left is difficult to see after sunset. |
| Old West | The park opens the right side of the view. Evenly spaced, similar crowns and flat ground lighting make the park look sparse. |
| Congress | The lit Capitol draws the eye. A nearby signal interrupts the dome, especially at noon in the fourth frame. |
| Red River | The parked truck provides a good sense of scale. The nearest shop panels on the right are almost featureless. |
| Sixth Street | The crossing bands and red signals now define the intersection. Dark storefronts below the trees obscure the sidewalk at night. |
| Market District | The right awning is distinct at noon. The bright street patch below the camera and lit upper windows compete with the approaching figures at night. |
| Republic Square | The large bus frames the scene like the Museum District bus. Its dark glazing merges with shaded facades at night. |
| Warehouse | Tall walls shade most of the road at noon. Bright upper windows contrast with nearly black shop-level panels at night. |
| Seaholm | The rail crossing, masts and trees establish depth. Several horizontal bars coincide near the horizon. |
| Convention Center | Crawlers stand out against the lit road at night. Their hands and bodies lack clear contact shading at noon. |
| Rainey | A scooter sits in the open verge, with a conspicuous sidewalk gap beside it. The figures move almost in parallel toward the camera. |
| Auditorium Shores | A low figure nearly blends into the road at night. The verge across the park has little variation under the repeated tree crowns. |
| South First | A hard light boundary crosses the parked sedan and road. The right wall repeats the same garage bays down the block. |
| SoCo | The long boulevard and skyline remain readable. The night streetlights highlight the edges and leave a dark strip around the closest figures. |

### Exposure and movement

Run `node tests/check-walks.mjs previews/latest` on the local [inspection captures](README.md) with ffmpeg available. All 270 frames decoded across 51 clips. Each district had matching player coordinates and simulation ticks at both hours, moving 1.92 m between first and last frames. No adjacent frames within a clip were identical after downsampling. Four room frames and 92 street frames were 960 × 540. Adaptive resolution reduced 14 room frames to 844 × 475 and 160 street frames to 614 × 345. The street drop is visible in the third nighttime Courthouse frame. The capture harness advances a synthetic clock, so this is not a GPU benchmark.

| Outdoor crop | Noon | 22:00 |
| --- | ---: | ---: |
| Mean image luma | 100.7 | 40.8 |
| Mean luma near the approaching figures | 69.4 | 36.6 |
| Mean luma on the road just ahead | 66.0 | 75.7 |
| Lower right foreground below luma 15 | 21.3% | 80.8% |

The checker scales each image to 160 × 90 and uses fixed rectangles on the 0–255 luma scale. These include background pixels. At night the hands lose detail in dark patches, while the road in the near light pool appears brighter than the approaching figures. The figures often have weak shadows at their feet and the similar approach paths reflect the four staged starting positions. Review the foreground lighting, foot contact and adaptive image quality in motion.

### Room entries

Both entry frames of each style contain a distinct roof sign and a way through the center. The garage ramp and orange bands, rotunda star and balcony, stacks of books, detention bars and framed abstract art make five of the spaces recognizable. The museum repeats one wheel motif along the walls. The residence, workshop and tower are difficult to distinguish from the entry, with nearly identical broad stairs, flat light and empty floor space. Weak contact shadows make the gallery crawlers appear to hover along the stairs. The hands initially enter from below the frame in the tower and UT South sequences.

### Subsequent CPU checks

* `node --import tsx tests/check-headroom.mjs` checks the shell and lighting mesh of each revised room. Across 69 interiors, 3,933 pairs of vertical rays covered the center and both sides, 39 cm from the wall. Maximum floor error was 2.4 cm and minimum measured headroom was 3.33 m. None of the 1,618,062 vertices extended into the movement area between 20 cm and 2.1 m above the local floor. These samples cannot rule out every intersecting face.
* `node --import tsx --test tests/actor-pool.test.ts` reverses the viewer's proximity order for two actors with the same appearance on alternate frames. Over 540 animation updates both kept their own head direction and blinking in agreement with a fixed-order control. Both sets of eyelids closed independently and stopped blinking after collapse. A separate check of the twelve near models after the hand and sleeve changes counted 6,470–7,080 triangles each.

## Multi-level contact and street lighting

The independent co-op fixture placed a live kayak rider directly below a deck shambler. The second player stood one meter away on the deck. The first run missed that player for all 120 ticks. The contact priority change produces an immediate encounter with the deck player and the same saved state on replay. QA also checked the shoulder reaction across repeated actor-pool reordering. The small residual overlap in crowded poses needs a separate motion review.

The five northern I-35 links with 440 uncovered centerline samples at cold Low starts now retain the owning cells for the entire run. QA found zero misses along the same stretches after the change. The additional test covers all road, sidewalk and building outlines at endpoints and midpoints. The test checks the distance calculation, not the rendered geometry.

The initial High comparison uses four steps at noon and 10 PM on six matching street approaches, with four nearby infected repositioned for inspection. The Medical District is an extra inspection. The Courthouse had a long blank wall and now has stone coursing and visible lamps. The nearest Congress signal arm cleared the Capitol. The initial dome lighting lost architectural detail and the row of storefronts was too bright, especially in Warehouse. The first streetlight pass also left some front-facing eyes and mouths hard to distinguish in shadow. Sixth Street retained high rendering cost from the lake pass. The second pass adjusted individual dimmers and floodlighting and restricted reflections inland. The stonework and interior patterns still repeat. The gallery is separate from the full motion and accuracy gates.

## Campus and west Capitol tower checks

The City height values for Westgate and Union on 24th differed from the selected published roof elevations. Both now pass the overlay check against targets expressed in feet. Separate model tests exercise near and distant geometry, four broad Westgate faces, the Union courts and upper-floor bridge, and the lack of an interactable door on either site. This does not certify facade color or court dimensions. The 38 remaining disagreement cases in the OSM sample and all 12 camera approvals stay open.

## Fixed-resolution High review and mix diagnostics

The lead inspected two sets of 270 images on contact sheets and revisited selected originals. Each set covers all 21 districts, two times of day and six frames per walk, plus two frames from each of nine interiors. Each street clip covers about half a second and repositions four existing infected. Independent review, longer uninterrupted sessions, normal horde density and the final three tower changes are outside this comparison. Keep those release checks open.

| Where | Finding and follow-up |
| --- | --- |
| UT South, West Campus, Museum District | The first approach includes the draw animation. Campus paving and repeated window spacing stand out. The bus previously read as a single black panel. The new glass shows distant light, structural divisions and seat silhouettes. Check the curb highlight on West Campus and transition into the first visible hand pose. |
| Medical, Judges Hill, Capitol | Parking deck lighting and shop glazing are visible. Open lots look sparse toward Judges Hill. The district marker at the Capitol looks toward office glazing with prominent poles, so the route needs a second approach that shows the grounds. |
| Waterloo, Courthouse, Old West | Repeated office modules, simple tree crowns and vehicle outlines remain conspicuous. Check the cabin reflection at grazing angles. |
| Congress, Red River, Sixth Street | The Capitol remains in view from Congress. The cruiser and fire truck show more cabin light. Repeated shop contents, dark approach figures and uniform vehicle paint need another pass. |
| Market District, Republic Square, Warehouse | Similar frontage rhythms and bright night shops remain. Overshading in two streets failed the day/night check. See the measured results below. |
| Seaholm, Convention Center, Rainey | The fire station approach and signal structures read clearly. Street furniture and thin verge detail need work. The Convention Center route failed the first contrast check. |
| Auditorium Shores, South First, SoCo | Repetitive trees and long uniform road markings stand out. The sample covers the roads, not an independent inspection of the trail or boardwalk. |
| Interiors and characters | Distinct lighting and finishes on the rotunda, garage and gallery do not resolve the repeated aisle, paired doors and central stairs. Several faces and shoulders still look stylized. The first-person thumb web was too abrupt. Its new shape and flex panel need inspection across every animation and item. |

The original High baseline at `537a768` failed the required noon-to-night luma ratio above 1.5. The revised street materials retain more daylight in shadow. The same camera points, game ticks and test threshold now give the following six-frame ratios.

| District | Original | Revised |
| --- | ---: | ---: |
| Republic Square | 1.4966 | 1.7318 |
| Warehouse | 1.3302 | 1.5113 |
| Convention Center | 1.4226 | 1.5642 |

All 21 revised pairs passed and all 270 frames decoded without blank or consecutive duplicate frames within clips. Warehouse remains close to the limit. Sampled foreground crops include background. These checks cannot establish artifact-free motion. The comparison predates the Monarch, Third + Shoal and 300 Colorado changes.

The first 36-second daytime and nighttime audio runs were too quiet at −17.5 and −17.9 LUFS. Shorter compressor recovery, lower threshold and adjusted input trim brought both into the target range on the moving-listener capture. Listen for pumping, transient distortion and repeated synthetic voices during longer sessions. The device profiler previously capped intervals above 1,250 ms in percentile estimates. A repeatable overflow test now covers sparse long delays and active-session boundaries.

## Character and foreground review
The first portrait plates revealed stretched texture coordinates behind the cheek, abruptly dark facial hair, hard fringes and repeated eye and mouth shapes. The revised meshes use vertical scalp coordinates, graded stubble and grouped tapered strands. Each face has its own iris offset and mouth shape. The two morph targets now store normal deltas. A test for returning a second player to the infected pool checks that the material changes and the jaw starts moving again.

The 12 front views, six open jaw profiles and six closed eye profiles are still images. The new surface work is visibly stylized. The caps, hairline, teeth, skin at the ear and fabric below the neck still need close review in motion. Six facial textures recur across the roster. The lighting bake for gloves and equipment covers the rest pose. Dynamic contact, clipping and complete day and night playthroughs remain open.

A staged noon encounter beside the bus in the Museum District showed abrupt cuts through the shoulder caps and a wide opening at the back of the collar. Revised upper sleeves overlap the torso, taper into the shoulder and blend into the chest joint. The neck connects the skull and torso through the same weight transition. A coverage test checks both shoulders and the neck across the wardrobe.

## Wardrobe and movement
Independent review of the first six close poses found that connecting the sleeves removed the sharp overlap and the elbow gap. Further corrections closed the fingertips, tapered the bare wrists and split skin UVs from fabric. The earlier waist had holes at the top of the legs. A common inseam and a belt connected to the shirt now cover these gaps. A repeat review of the first 480-frame reel identified identical bright patches at both knees, a pointed rear hip and possible folding at the belt. The revised version pins the shirt hem to the pelvis, rounds the seat and varies the wear pattern with the actor and side.

The first review includes the full 480-frame contact sheets and selected full-resolution frames. It covers short, staged turns, reaches and strides. Shoulder texture stretching remains visible from close range, particularly near the top seam. Extreme armpit folds, finger penetration during contact, abrupt pose changes and the transitions into collapse remain open. The automated seam test excludes the neckline, head, boot openings and bottom hems. A successful run cannot rule out self-intersection.

## Foreground surfaces and contact
The earlier instrument used overlapping volumes, and the common handle intersected its fingerboard. The first replacement showed the background through the sound hole and strings through the glove. The corrected pose places the thumb across the strings. An inward-facing lining closes the cavity from oblique views. Local material assignments also separate dark rubber and dark metal. Contact on moving hands, repetition in the original silhouettes and sustained visual quality under changing light still require review. The sampled infected poses also show a stiff finger cluster and a slight shirt flare near the belt.

Independent review of all 19 pairs confirmed a continuous instrument body, correct string occlusion and a dark opening. It also flagged a repeated thumb pose, flat orange detail in the bottle view and weak separation of the gloves at low light. The glove shader now adds a cool, directional reflection in shade. Dark interior and outdoor motion still need comparison.

## Camera and terrain observations
* The initial traversal clock sometimes produced a 215-tick walk against 216 ticks, shifting the endpoint by one simulation step. The integer clock now checks six ticks after each successive 100 ms step. A camera turn also had its yaw overwritten by the input adapter. Rebinding the adapter and checking both headings fixed that inspection. The earlier captures are excluded from the comparison.
* Both builds show grass across Shoal Creek near local coordinates (−1203.1, 642.5). Independent mesh intersections found 8.76 m² above the water on this segment, covering 2.43 m of the centerline and rising 10.4 cm above the water. The rendered ground uses triangular planes and the water samples bilinear terrain. Across the creek strips, 1,229 of 29,664 m² were below detailed ground, counting overlaps by line. A separate experimental surface clears the detailed ground but still needs checks on distant terrain and pavement crossings. The visibility change preserves the defect in the paired images.
* The moving trace ran on a busy software renderer. Some baseline samples overlapped a separate image capture. Wall time varies with host contention. Hardware timing and memory remain open.

## Large props and glove contact
The generic pose intersected the four larger carried objects in all six hand positions. The first correction left pointed fingertips. Independent review of 48 images across three versions also noted a row of straight fingers beside the block and an abrupt thumb bend. The latest sculpt rounds and staggers the fingertips and adds contact shadows. Recheck the side and underside in street lighting, the movement of the wrists, the release animation and prop detail. The flat orange accent in the bottle study remains open.

## Stream crossing recheck
The closer check on the earlier creek trial found five pavement crossings totaling 7.73 m² and two walkways with only about 2 mm clearance. Localized ground adjustments restore clearance at all seven. Geometric checks cover both ground resolutions and projected pavement triangles, with the full results in PROGRESS.md. The matched Shoal Creek image shows water through the bend where grass used to interrupt it. Lake images at sunset and night are unchanged. The uniformly wide stream and sparse banks remain conspicuous from above. Check repeating ripples, bank vegetation, terrain contact and the additional reflection cost in the next district recordings.

Independent review of the final glove poses accepted the curled fingertips and softer thumb bend. Straight middle sections of the fingers and a broad thumb shadow remain apparent in close-ups.

## Session export
The finish screen omitted the performance action documented for opt-in sessions. The candidate adds it for both results. Verify the downloaded JSON in the browser suite, including defeat after starting a second game. Retain the two failed Medium attempts as inconclusive. Capture the state before sending Escape during future timing runs. The native-clock software renderer still shows stalls of several seconds.

## Surface and skyline review
A second reviewer found clearer grain and more distinct materials in the new studio renders. Inspect residual graphite speckles, faint waves in the glass and aliasing on fine strings during motion. The stylized proportions and the silhouettes of the hands and equipment need further review in gameplay. Session reports now passed the pause, victory and defeat browser checks.

The independent review of four licensed skyline comparisons flagged the symmetry and ribs of the Block 185 sail in view 1, the shoulder and crown contrast of Frost in view 9, the recessed top of Waterline in view 7 and the washed-out Capitol lantern in view 0. Check the camera offsets, dates and sightlines in docs/viewpoints.md before changing geometry. None of these views has final approval.

## Blender review
The earlier first-person prop shapes drew criticism for looking artificial. The Blender revision targets the first-person silhouettes of the Runner and Clearer. Check the transition from the new surfaces to the older code-built geometry, especially the side panels, the existing gloves and the rear leather seam. Verify the cost of the increased triangle counts on actual devices. Neither a studio frame nor passing mesh integrity tests count as final art approval.

## Four replacement silhouettes

The earlier forms still shared much of the same boxy shape after the first Blender pass. The old artwork also intersected both gloves. The latest independent review covered the player view and four other angles per model. It found distinct silhouettes, attached fingers, no visible loose parts and no hand crossings in 306 animation samples. Earlier single-hand and paired carry poses were also checked for palm and thumb folds. Each revised pose passed. Discrete samples cannot rule out a brief crossing.

Open close-up issues include stiff fingers, an angular thumb root, low contrast on the dark side panels and a large glass reflection in the scoped view. The sleeve ends are visible from outside the first-person camera in the inspection studio. The profile gallery therefore includes separate views of the standalone collectibles. Review these materials at night and on target hardware. The previous comparison pages show superseded artwork.

## Magnified view and touch controls

Initial phone captures showed the district label over the power display. The revised view suppresses secondary labels during zoom. Review identified three other issues. Repeated 80 ms wheel events advanced only once, a keyboard zoom step dismissed a touch view and the smallest landscape layout overlapped the health panel. Check sustained scrolling, hybrid input and a 568 × 320 viewport after the fixes. At 7× a light-shirted figure and distant sidewalk groups still show faceted surfaces on Low. The camera favors visible characters within the preset limit. A second render of the peripheral view would require a separate performance review.

Low timing varied from 171.4 to 574.3 ms at the 90th percentile on the same pre-zoom build in software rendering. The latter exceeds the 450 ms check. Keep both observations in the review. A passing repeat cannot establish laptop or phone performance.

## Second skyline and zoom review

The first stepped version of Frost lacked an underside where the upper mesh extended over the footprint. A new cap closes this gap and the crown tips are separated. The new tests probe from below and check that the gallery glazing on Waterline sits behind its columns. Independent assessment favored the revised stepped shoulders, the Block 185 ribs and the recessed gallery. The Capitol lantern was still lost in haze on Congress. A subsequent daylight revision reduces haze on High and Ultra. The distant row remains simplified, the Frost foreground obstructs the base, light panels are still flat, and the relative density of trees by the lake is low.

Touch review found that pressing Shift before Equal could exit zoom. A combined key test covers that sequence. The 568 × 320 view also needed more clearance between Swap and the circular edge. Verify physical gestures and touch target spacing at additional sizes. The synthetic runs cannot confirm physical device latency.

The first 568 × 320 circular frame cleared Swap by 4.7 CSS pixels before counting the outer border. A narrower frame increased the gap to 12 pixels. During the transition the enlarging frame briefly crossed the control. The compact landscape layout now keeps the frame fixed while the projection and opacity animate. The follow-up at 640 × 360 measured a 0.375 pixel overlap between the Jump and inventory rectangles. Button offsets now include the inventory panel's vertical inset.

## Congress and university pass

The initial theater row appeared as a single glass building. The first subdivision had a self-intersecting 709 roof and hidden State doors. Independent inspection identified the crossing edge and the masonry over the glass. Revised seams triangulate to the original area and the entrance sits forward of the masonry. The grade reversal and boardwalk conflicts are recorded in [progress](PROGRESS.md). The expanded map has 202 mapped signal nodes, 201 rendered junctions and 672 mast positions.

Open visual work includes the simplified figures and fixed water streams at Littlefield Fountain, stone and window repetition, sparse planting, abrupt curb and lawn joins, upper facade interiors, bridge support spacing and occasional lettering aliasing. The new roofs need individual height checks. The USGS approach fit does not certify all side streets, pedestrian ramps or collision heights. Local comparative renders are development evidence only.

## Stair, ramp and deck contact

The UT stair and garage ramp regression now passes in the independent 1,536-pose review. The separate underpass check distinguished both decks at the same plan position. The checks measure the lowest surface point. They cannot rule out sliding, visible root movement between adjacent poses, contact errors during the fall or artifacts on a distant actor.

## Capitol Extension

A camera embedded in a pavilion, a missing north portico and striped paving under the terrace were visible in the first eight views. Moved the camera to the open walk, added a portico and corrected the upward normals and overlapping walk ends. Aligned the two western light courts and corrected six shared paving points to clear the full walkway width. The projection and trim still use estimated dimensions. The six small buildings, dark glazing, planting, unlit beds and the distant edges of the north lawn need further visual review. The lower courtyard is visible scenery behind a railing.

## UT Main Building review

The first revision corrected the tower location and revealed deck clipping, trim across arch openings, dial depth conflicts and camera intrusion into the arcade. The revised roof and clock passed the spatial checks. Independent review also found visible striping from coincident deck surfaces and two banner poles beyond the camera stop. The revised model omits the duplicate surface and recesses the poles. Recheck from gameplay and the high east view.

Open visual work includes the simplified neighboring blocks, visibility from the east, the terrace lawns, actual construction staging, both wing roof profiles and shadow depth at night. The South Mall game view and 2012 reference still differ. No citywide visual signoff.

## Campus halls review

Independent checks found three door thresholds outside grade, an absent Painter entrance, an omitted courtyard door, low banner poles, gaps at walkway bends, paving inside walls and narrow seams at the five treads. The revised doors follow local grade, the poles start more than 3 m above ground and the joined path geometry stops at walls. The distant terrain originally buried the entire Welch stair and 671 m² of the new paths. The second terrain check compared actual triangle intersections across both resolutions and found zero buried area. The smallest margin was 3.98 cm.

Two corner cuts still shorten coverage by approximately 2 mm. The higher library terrace covers 10.17 m² of the path beneath it. The trees still have visibly similar crowns, and shadows, window depth, upper-floor details, distant blocks and the 10.21 m Welch height disagreement need review. The local gallery has sixteen matched views. These are game comparisons, with no new photo signoff.

## 2017 survey checks

Scoring every return as roof geometry inflated Garrison's 90th percentile difference to 15.84 m. The report uses classified building returns and excludes courtyards. At the five revised sites the median and 90th percentile gaps both decreased. The Main Building and Welch retain 90th percentile differences above six metres. The auditorium stage, equipment on Flawn and ground near the octagonal annex remain open. This comparison does not establish current appearance or heights.

## Capitol courtyard

The earlier floor was about 2.6 m too high and the intermediate gallery was missing. Independent review of the three new surfaces found 90th percentile absolute differences of 1.5, 1.0 and 3.4 cm against the same 2017 data. The review also caught overlapping trim, a collar extending 9.6 cm beyond the collision polygon, unsupported window bars and an open edge on the paving. Adjusted the trim and collision, added sills and closed the outer edge. Rays at 80 angles check the radial slope, gallery underside and passage outside the collar. The lower court remains inaccessible. Landscape density, current materials, window depth and real photo comparison remain open.

Independent recheck found zero degenerate triangles in the revised 23,178-triangle model. The gallery and trim share one edge. All 1,440 collision directions cleared the collar, all 180 bars reached their sills and the 20 cm skirt covered up to 15.61 cm of exposed edge.

## Great Walk and garden trees

Inspection found two overlapping alignments of the Great Walk, 17 trunks on paved paths and no modeled trees in the flower garden. Independent checks measured at most 6.4 mm between the new path and the mapped segments and at least 0.818 m between the new trunk centers and the garden path edges. The spacing filter now includes nearby trunks outside the garden. The four monument peaks follow the historical observations within 1.5 cm. Four columns floated above the downhill edge. Extended the shafts below grade and checked the twelve bases against the terrain.

The original canopy missed most of the north lawn. 924 north and 2,498 south survey cells still lie more than ten metres from a modeled trunk. The monument silhouettes are simplified and the surrounding office buildings, grass transitions, tree shapes and current skyline still differ from reference photos. A first test of the moving leaf cards found a lower corner near head height. The planting pass now raises low cards relative to their local ground.

## County skyline

The high wing was in the middle of the block, the central roof was about 50 m too high and the western barrel roofs were missing. The revision moves the high floors west, lowers the center and provides setbacks on the historic courthouse. Independent review caught a 1.2 m overhang hiding trim, a six-story panel above a low wing and two exposed corners. Adjusted the affected masses, reduced the offending panel to three stories and closed the undersides. The first game-only comparisons also showed repetitive windows and plain wall finishes. Remaining gaps include the eastern edge elevations, the garage, lower terraces and decorative details. The historical roof survey is a fit check only.

A legacy save during a jump could suspend a player more than 50 m above the revised roof. The first migration only handled a standing player. The correction keeps the height above the surface and vertical velocity on ascent and descent. The general landmark test also still sampled an unused uniform extrusion. It now follows the same corridor pass as the streamed renderer, with all 81 landing samples and the same tolerance.

## Downtown skyline and worksite

Fifteen large podiums occupied the full height of their upper towers. The first measured revision had 220 balcony collisions, six buried column bases, disconnected truss diagonals and hooks, overlapping fence markings and a temporary gap when the worksite streamed out. The current revision keeps the excavation shell resident, matches the same terrain cut at both distances, separates fence markings and adds jib crossbars. Independent reinspection found none of the original intersections or disconnected crane members. Reframed four initial cameras after the first comparison found obstructions.

Open defects include many plain podiums and roof finishes outside these blocks, excess warmth on the Second Street hotel panels, limited framing detail at 301 Congress and the street-level entrances, ground material transitions at the south bank, historical survey outliers, and the garage near Dobie that was replaced by the [Mulva Hall project](https://mulvahall.mccombs.utexas.edu/mulva-hall-news/gallery/). The 2017 flight predates new construction. The 2026 convention-site model approximates the stage of works reported in October. The current light bakes use simplified roof planes. Physical performance and complete day and night review are pending.

## Congress street review

Independent QA identified unsupported marquee hangers, floating masonry and sockets, coplanar paint on the crest, a missing parapet backing, a tiled pattern of light on the plaza, short string-light cables, a detached counter display and camera penetration at the restaurant doors. Revised supports use local wall axes. The facade follows its own grade and the canopies follow the flight cross sections. Six close approaches to the restaurant doors cleared the camera near plane by at least 7.7 cm. The marquee, occupied car, walking route and legacy placement checks are in [the regression suite](tests/theatres.test.ts).

Open items include limited contact shading, repeated interior artwork, flat parking pavement and incomplete neighboring blocks. The 2017 roof fit leaves ten unpaired observations on the two downtown overhangs. Recheck the protected walk, street staging, canopy finishes and post-restoration details against dated independent images before signing off.

## University Avenue revision

* Corrected the former Dobie Garage and retail treatment on 699919. The owner photographs show a two-story corner and a rear ridge. Independent checks reproduced the [historical roof fit](docs/chapel-survey.csv). The December construction height, fence and crane positions still need independent contemporary evidence.
* The touch and gamepad bot could loop around the same corner at 464572. The mouse bot then chose a goal on the other side of 677345. Both approaches now have command-level checks. Independent QA replayed 135 local traces and all three full input campaigns subsequently won.
* The first contact-lighting trial cast dark repeated stripes ahead of the café seats. Rotating sample directions reduced this. The takeout hatch now reveals the oven, and the dining room spans seven windows. Evaluate fine noise on moving geometry and reflective glass, especially at dusk.
* Open observations include walk 5452 crossing a small structure near 21st, visibility sampling at sub-1.25 m wall distances, road paint and street furniture near campus, and the remaining repetitive neighboring buildings. The December worksite preserves game travel lanes. Temporary closures and traffic direction remain inaccurate.

## Waterfront review · December 14

Fixed in the local waterfront branch and covered by geometry regressions. The low Butler Trail formerly jumped to road height. The printing plant inherited the site maximum across the lobby roof, and the west portal floated beyond the wall. The main rowing gangway crossed a slope break. The eastern Congress rail, concrete walk and lane stripe split at the reversed centerline. The older parking layer showed grass on mapped asphalt.

Still open. Review current materials and the parking islands, limited paint visibility at long range, the hard transition to the landing apron, uniform trees, building window repetition and boathouse deck details. The 2023 survey and 2017 flight predate current renovations. The fitted sample is a small fraction of the full city. The rear of the hotel, bridge underside, rail details and skyline outside the fitted parcels need independent images. Littlefield Fountain remains too tall at the lower rim and its figures are too far south. The University Christian Church roof has yet to be split into nave, chapel and tower. Earlier animation, controller, audio and physical device gates remain open.

## Littlefield review · December 14

- Resolved in geometry checks. The lower pool no longer hides under rising terrain. The middle shelf clears the terrain by at least 6 cm in the sampled section. Both thin wings block movement and sampled visibility. Clear paths on their sides remain open. Saved positions intersecting new fixtures move to a nearby free point.
- Resolved in the camera review. The tall maximum over the whole church, elevated door gaps, floating buttresses and obsolete stores were removed. The light bakes now use the active construction and both church profiles. Joined paving replaces grass wedges and overlapping brick on the curving walks.
- Open. The central bronze collision envelope is approximate around the prow and back of the vessel. Some wall edges in the tower survey disagree by more than 10 m. Review fine carving, clothing, secondary glazing, temporary traffic changes, street furniture, trees and close material detail. The Perry–Castañeda Library and teaching center are still merged as a large plain block. The Capitol wings, dome and front arch need a dedicated survey pass. Check the tribunal relief and lower Congress changes against dated photographs.

## Capitol hill and the north extension

- Resolved in geometry tests. The centerline of the north landing used to intersect the camera, the end pavilion peaks had pinholes and the dome did not occlude rays from the east landing. Solid supports, sloped paving, a closed core and explicit roof sight lines now cover these cases.
- Resolved in fixed views. The north portico had one arch and overlapping window rows. It has three arches beneath four columns and two decks. Four smaller garden houses now rise to 42.31 m, and the larger houses reach 45.67 m. The pink mass of the north skylight is screened by a hedge.
- Open. The Capitol pediments, figure, doors, granite, stone carving, south portico and planting need further photographic work. The north garden has visible differences in color, density, window depth, distant tower shapes and lighting. The garden buildings retain approximate bounds for lighting and visibility. A 36.73 m maximum roof residual remains where the survey includes an entrance beneath a gable. Check the complete route in motion on physical target devices.

## East 21st and Speedway

- Fixed the diagonal paving seam, the low window strip, the bridge landing and the grade under the lower awning. The main entrance keeps its 52 upper panes at distance. The crosswalk meets the eastern sidewalk. The six small Capitol garden buildings now keep separate crests at both detail levels and share the visibility model.
- Fixed one tree in the path and an older saved cart appearing 2.93 m below the plaza. The save check covers parked and occupied vehicles.
- Open. The photograph shows darker pavers and broader, lower tree crowns. Stone variation, sky, nearby buildings, foreground lawn edges, railing detail and planting remain visibly different. The bridge is exterior scenery. Confirm campus gate details and construction south of the library. Recheck the 24.13 m roof outlier at the blade.

## Guadalupe Street and Wooldridge Square

- Fixed the low point of the bowl, the bench jump, buried south annex sills, missing approach trees and the flat Lavaca roof hiding the upper dome. The path follows the bowl and now flares gradually to remove six folded triangles at the steps. Tests cover both terrain levels and the dome sightline.
- Open. Sunlight, stone coloration and wear, trees, the small annexes, carved details and planting still differ from the two historical photographs. The lobby is shared. Two players leaving it on the same tick appear at the same point and can move apart. The stage stairs use ramp collision. Review the 13.83 m edge difference at Lavaca and present-day changes to the north facade.

## Sixth through Eighth

- Fixed the missing western storefronts, black upper glazing, terrace occlusion, low clock and canopy, the misplaced roof equipment, the corner sidewalk and the four tree collisions. The piers now stop the street camera. Older saves move actors and occupied vehicles clear.
- Open. Canopy and alley cells remain up to 15.55 m and 9.44 m apart. The western shops still need more variation in stone, carving, night displays and furniture. The tower behind the row, the corner of Sixth and the street north of Eighth differ from reference views. Check the three existing trees over the mapped pedestrian strip south of Seventh. Verify parking, barriers, current construction and the exact podium setback. The local photo has different lighting, vegetation, viewpoint and passing traffic.

## Sixth and Congress

- Corrected the walk-through portal, two missed pier crossings, clock sightlines, extra Littlefield window row, canopy masking the hotel doors and fascias crossing the fanlights. Added masonry and measured window groups on the rear and alley elevations. Added repeatable checks for roof shape, all nine floors, legacy positions and continuous walking routes.
- Open. The two site maxima remain 110.89 m and 95.45 m. Littlefield's ground wall departs from the municipal polygon by about 3.8 m. Rear sash dimensions, aging, detailed sculpture, terrace furniture, shadows and planting need further photographic review. Downtown rooftops can trigger a costly reflection pass over dry ground. The county garage has a flat top about 12.4 m above the median surveyed roof return.

## West 10th review

- Corrected the flat roof, the false mid-wall lobby, the floating generic marker model and the lost south-wing recess. Four measured pavement cuts replace the invented glass doors and canopy. The geometry test checks the new game prompt and rays into the openings.
- Open. The 2013 and 2016 [photos from the park](docs/garage.md) establish the older east elevation. Current aperture heights, pedestrian access and late-2026 finishes still need verification. Concrete weathering, deep shadow in the slots and roof furniture still need review.
- Corrected in the crossing branch. The Butler Trail no longer lifts walkers onto the decks above. The six routes have independent heights. A stored jump no longer follows the player into a vehicle or across the next dismount.
- Corrected the missing San Antonio trees, clipped west sidewalk and ground gap behind the two apron edges. The park photo still shows a denser canopy and different lower openings.
- Corrected missing coarse terrain near the bank edges, one tree on the path, the spiral pier at the stair foot, and three distant soil intrusions at north Lamar. Independent checks found continuous ground at both distances.
- Open. The spiral reference has sparser winter foliage and sharper rail shadows. Compare the hidden turn and furniture against additional dated imagery. Detailed railings increase triangle counts and still need hardware timing.

## South First Street review

The old north trail climbed into the Guadalupe and Lavaca fork. The south side used a flat 8.5 m deck. Independent tests now cover both crossings, car and kayak travel, a reload below traffic, and all eight stair flights. Lateral checks caught rail gaps and older saves inside piers. The regressions now pass. Early High images also exposed lifted shoreline geometry, a tree crossing the west rail and grass protruding through the north abutment. Those areas now share corrected terrain and clearance checks.

Open items include underpass material detail, pier spacing, transitions to the surrounding streets, contemporary tree coverage, the precise upstream camera pose and the missing present-day comparison. The 2016 photograph cannot confirm later changes. Citywide day and night review and device profiling remain open.

## Mobile installation review

- Corrected the hidden phone version, the short landscape menu overlapping the home gesture area with a save present, and releases of interrupted touch gestures. The portrait foreground now stays farther inside the frame.
- Rechecked the project path, decoded launcher icons and simulated cutouts. Keep installation from a physical Safari share sheet and an Android launcher, system interruption and resume, offline relaunch, and device thermal tests open.
- The six creek landings now have closed slab ends and graded banks. Separate clearance checks found pavement above the lip near North and Corgan. The revised trail surfaces tuck below the deck. Keep exact 2026 materials and bank elevations open pending additional measurements.
