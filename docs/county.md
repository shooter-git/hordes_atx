# The Travis County complex

At West Tenth and San Antonio, look for six narrow bands of dark glass on the warm concrete jail. The pale tower beyond it is the Blackwell-Thurman Criminal Justice Center. The two curved green roofs belong to that tower. The wire enclosure sits on the lower jail.

## Exterior references

| View | Visible evidence | Source |
| --- | --- | --- |
| Jail above the courthouse | Pale rectangular cage, level open lattice over the deck, narrow wall braces and raised solid caps beside it | [January 2010](https://commons.wikimedia.org/wiki/File:BlackwellThurmanCriminalJusticeCenter-Jan2010.JPG) |
| South side | Three groups of strip windows, small pyramid lights, broad glazed center and ten top windows on the tower | [January 2009](https://commons.wikimedia.org/wiki/File:BlackwellThurmanCriminalJusticeCenter-Jan2009.JPG) |
| Northeast | Different gable heights, recessed glazing with four vertical bays, punched windows, projecting top bay and metal vent band | [August 2009](https://commons.wikimedia.org/wiki/File:BlackwellThurmanCriminalJusticeCenter-Aug2009.JPG) and [wider context](https://commons.wikimedia.org/wiki/File:TravisCountyDowntownComplex-Aug2009.JPG) |
| West Tenth | Paired vertical projections, six slit rows, taller lower glazing and three flags | [Corner photograph](https://commons.wikimedia.org/wiki/File:TravisCountyJailTX.JPG) and [glass recess](https://commons.wikimedia.org/wiki/File:TravisCountyJailTX2.JPG) |
| Public plaza | Divided glazing, concrete crosspiece with two slots, lettered canopy, dark benches, post lamps, bins and planting | [Plaza photograph](https://commons.wikimedia.org/wiki/File:Blackwell-ThurmanJusticeCenterAustinTX.JPG) and [county directions](https://www.traviscountytx.gov/district-clerk/jury-duty) |

The first four photographs are by LoneStarMike under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The last three are public-domain photographs by WhisperToMe from October 2009. No photograph was included in the build. The later survey supports a longer gable above the public walk than the older plaza photograph shows.

## What the measurements establish

The 2023 City outline 677681 groups multiple buildings. The separate 677392 record lies across the public walk. We retain both original records, assign the latter to a roof above open space and split the crosswalk connection off the ground-level mass. The game lobby and rooftop landing remain fictional. Existing saves retain their landing reference.

The [USGS 2017 flight](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7) has paired returns through the enclosure to a lower surface. The median heights of the two layers differ by about 6.57 m. The model puts a slab beneath a separate five-panel wire surface with pale frames and open trusses. The upper surface counts toward the first-return comparison. Lighting and sight lines leave the space below open. The model uses two different roof crests, approximately 4.86 m spacing on the justice tower and 2.83 m spacing between jail strips. The pole positions follow three vertical clusters in the same flight. Cloth and graphics are interpretations of the older view.

| Joined footprint comparison | Before | Current |
| --- | ---: | ---: |
| Paired half-metre cells | 32,951 | 32,951 |
| Median absolute roof error | 0.07 m | 0.06 m |
| 90th percentile absolute roof error | 2.03 m | 1.22 m |

The [roof report](county-survey.csv) excludes unpaired cells and the perimeter metre. It cannot establish every edge, material or present condition. The 5,555 ground cells in that report compare with the base terrain. For the locally corrected [nine streets](county-streets.md), see [street elevations](grades.csv) for segments 49, 100, 109, 165, 262, 463, 734, 946 and 972. The elevated connector and plaza are checked separately with rays from both sides. Camera heights follow the local surface unless the shot is explicitly elevated.

## Remaining uncertainty

A direct recent photograph of the full Nueces wall and a dated current roof view are missing. The western window pattern uses the return cadence and the opposite end as a guide. The wire spacing, individual braces, colors, smaller roof fittings, the third flag motif and exact bench and lamp spacing remain estimates. No court markings or sports equipment were assigned without clear photographic evidence. No development rendering was used as proof of existing construction.

Run `python3 pipeline/campus_scan.py --county --check` with the [pinned flight](../pipeline/sources.json) for the roof comparison. Run `node --import tsx --test tests/county*.test.ts tests/justice-plaza.test.ts tests/plaza-grade.test.ts` for geometry and circulation checks. After a production build, `node bench/county.mjs` captures the review views in daylight and at night on the Low and Medium presets.
