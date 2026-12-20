# Guadalupe at West Eleventh

Block 0220 includes three distinct rooflines along Guadalupe and West Eleventh. The City of Austin 2023 outlines in the world file set the ground contacts. Above them, the model uses roof returns from tile `3097433c1` of the [2017 USGS survey](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7). Heights here are world elevations in metres, measured from the game's 130.42 m vertical origin.

| City ID | Structure | Main modeled elevations |
| --- | --- | --- |
| 547879 | Houghton Carriage House | West office 40.60, eaves 42.32, high deck 45.13, cupola peak 47.72 |
| 611501 | Probable Carriage House Annex | West strip 48.60, east roof 48.81, raised seam 49.79 |
| 732497 | Ned Granger Building | East wing 44.54, main roof 53.56, highest south enclosure 58.03 |

These are fitted planes. The older cloud and the City outlines differ locally by roughly 1–3 m in plan. The county rooftop enclosures have been aligned to their roof edges while retaining the City's ground perimeter. Some individual returns rise above the planes, including the dish on the county building. The detail models draw these separately. Collision and the lighting bake share the main slabs and a stepped approximation of the sloping roof.

## What the references establish

* At [1111 Guadalupe](https://www.openstreetmap.org/way/379165890), the [Historic American Buildings Survey report TX-3264A](https://tile.loc.gov/storage-services/master/pnp/habshaer/tx/tx0300/tx0391/data/tx0391data.pdf#page=6) and [measured elevations](https://commons.wikimedia.org/wiki/Category:Houghton_Carriage_House) establish the white painted brick, dentils, slate mansard, louvered cupola and gable dormers. The lower south dormer interrupts the cornice. The broad carriage opening below the other south dormer was filled with a wall and glazing. Steel casements distinguish the 1946 west addition. The original dimensions are slightly smaller than today's mapped outline, so the openings use approximate survey proportions.
* The [Texas project record for 1111B Guadalupe](https://www.tdlr.texas.gov/TABS/Projects/EABPRJB5804264) names the annex. The association with the adjacent roof is positional. The record describes interior work and does not establish the façade. The two visible wall faces use an estimated three floors with plain divided windows. The lower roof returns on the west are ambiguous. No tenant signs or named entrances have been added there.
* [Travis County](https://www.traviscountytx.gov/county-attorney/family-violence/contact) identifies the [county building](https://www.openstreetmap.org/way/379165896) at 314 West Eleventh. [WhisperToMe's photograph](https://commons.wikimedia.org/wiki/File:TravisCounty.JPG) shows five levels of pale piers and grouped windows, the contrasting red-brown entrance frame, a light plaque, paired flagstaffs and a rooftop dish. Bay spacing, colors and the small civic lettering are approximations. The reverse façades and lower east wing have less evidence. Their finishes and rhythm are inferred.

The historical sources cannot establish all late-2026 finishes. The artwork is original geometry. No reference images are shipped. Map references © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

Run `node --import tsx --test tests/granger.test.ts` to check all three plan areas, window lighting coordinates, triangle counts, roof elevations and open space between structures at both detail levels.

## Parking signs and street furniture

The [City roadway sign inventory](https://catalog.data.gov/dataset/roadway-sign-assets) records the opposing station flags 757484 and 757485, mobile payment panels 844788, 844789 and 844822, and their small lower plates. One support stays at its survey point. The refitted Guadalupe curb shifts 844788 and 844789 east by 27 and 10 cm. To clear the corner wall, 844822 moves 48 cm east and 2.55 m south. The offsets use street axes and remain estimates. Arrow directions follow the records. The panel faces use original lettering, estimated mounting heights and colors. On West Eleventh, panels 849490, 68115 and 849489 attach below existing restriction signs.

Locations 757482, 757488 and 757493 would intersect a current tree or the building relief. They are omitted pending better evidence. The [two](https://www.openstreetmap.org/node/13036454301) [lamps](https://www.openstreetmap.org/node/13036454302) near Lavaca and Eleventh already have nearby street lighting in the game. No extra lamps, benches or trees are inferred here. The [Fulmore marker](https://www.hmdb.org/m.asp?m=25699) is described on the opposite side of Guadalupe. Its [mapped point](https://www.openstreetmap.org/node/12453752221) falls in the travel lane in this street model.

Run `node --import tsx --test tests/granger-street.test.ts` to check the four new posts against the street, inventory and City tree locations and the three panels against the supports they require.

## Street and terrain checks

Compare the entire block along segments 57, 60, 61 and 833 with `ATX_BUILD_DIR=dist node bench/twelfth.mjs .cache/twelfth Medium` after building. Each street has two views and an eleven-station profile. The [survey report](grades.csv) uses denser samples.

Regenerate the two-metre terrain with `python3 pipeline/rio_grade.py --twelfth`. Rebuild the sidewalk, alley, driveways and parking panels from City hardscape boundaries with `python3 pipeline/twelfth_paving.py`. The 2017 ground returns at the Ronald Earle site include an excavation about ten metres below the sidewalk. The approach follows the surviving sidewalk elevation. One canopy point inside driveway 546456 is suppressed. Estimated streetlights are offset away from driveways while surveyed banner supports keep their coordinates.
