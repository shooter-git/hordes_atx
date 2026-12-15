# Across West 20th from Whitis to University

Use the Whitis and West 21st crossing as the plan origin at (−75.4, −1003.5) in metres. The local east axis turns 0.09 radians toward positive map Z. Elevations use the same local lake datum as the street mesh. On West 20th the road drops about 5.7 m toward University. A single grade across the block would bury the glazing on one side or leave a gap below it on the other.

## Mulva Hall

The [McCombs photos](https://mulvahall.mccombs.utexas.edu/mulva-hall-news/gallery/) show the removal of Dobie Garage in 2024. The 2017 flight and the City record 718615 still describe that garage. The December model uses the record as a streaming anchor only. The [University project](https://mulvahall.mccombs.utexas.edu/the-building/) puts the entrance on University and describes a 17-story design. The [architect](https://perkinswill.com/project/mulva-hall-the-mccombs-school-of-business-at-the-university-of-texas-at-austin/) shows the relationship between the lower wing and tower. The [construction report](https://news.mccombs.utexas.edu/news/mulva-hall-construction/) describes two cranes.

The July 14 photo shows an eighth slab rising over the classroom roof. A [late August update](https://www.linkedin.com/posts/bstaats_last-friday-i-took-my-first-hard-hat-tour-activity-7500321999655919616-SuLB) describes level 13 and lower windows. The [November capital program](https://www.utsystem.edu/sites/default/files/documents/2017/cip-updates/fy-2027-2032-cip-november-2026.pdf#page=31) still lists work in progress. The illustrated December state extrapolates to 16 upper slab elevations. The worksite fencing, crane positions, number of glass panels, temporary guardrails and exposed floors are estimates. No photo or construction drawing was embedded.

| Part | East span in m | South span in m | Model elevation above lake in m |
| --- | --- | --- | --- |
| Foundation | 14–83 | 61–116 | 41.4 |
| Terrace | 14–83 | 61–116 | 57.6 |
| Classrooms | 14–71 | 61–116 | 77.6 |
| Chamfered upper slab | 45–71 | 61–116 | 118.28 |

The four-volume model in [mulvaPlan.ts](../src/mulvaPlan.ts) has a lower western roof, narrower eastern tower, tall core and recessed corner. Expect several metres of uncertainty, roughly 5–10 m in plan. These are design estimates excluded from the verified height targets. The [public UT advisory](https://construction.utexas.edu/construction-advisory/USB-Underground-Infrastructure) describes walk and lane impacts. The playable city retains the four street alignments and outside paths to allow continuous district travel. The temporary traffic controls remain approximate. The existing small building 464830 still intersects part of a mapped path.

## University Catholic Center

The [owner's exterior photographs 7–9](https://utcatholic.org/photoalbums/our-building) and [2019 corner photograph by Michael Barera](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_33_(University_Catholic_Center).jpg) informed the upper windows, pale return, glass entrance and six relief panels. The Catholic Center is on the southwest corner opposite Littlefield Fountain. The slender cross appears over the entry in the street view. It sits on the rear east–west ridge in the survey. No sign lettering or owner imagery was imported.

The [roof sample](chapel-survey.csv) uses the same 0.5 m gridding and 1 m inset as the [campus study](halls.md). The ridge lies near south 45.75 at elevation 53.55 m. The hip and chapel slopes rise about one metre for every two horizontal metres. A cluster of higher returns around east 74.56, south 45.73 suggests the cupola, with two near 58.31 m consistent with the crossbar. These are outside the class 6 comparison. The 58.65 m tip and the entrance depth are inferred. A flat extrusion to the 20.16 m City maximum overstated most of the building.

With the pinned campus tile and pipeline dependencies installed, reproduce the figures with `python3 pipeline/campus_scan.py --chapel --check`. This checks the actual roof triangles, including roof units and trim. Of 6,643 eligible roof cells, 5,869 have building returns. Median absolute separation is 0.05 m and the 90th percentile is 0.45 m. The median ground difference is 0.10 m over 1,469 exterior samples. This measures the fit to the historical source used for modeling. It cannot verify current construction or certify the wall positions.
