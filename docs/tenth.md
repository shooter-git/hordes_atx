# Congress between Tenth and Eleventh

Two City of Austin 2023 records cover the storefronts nearest Tenth. Coordinates follow the Congress frame in `src/avenuePlan.ts`. Heights are metres above the game lake datum. The [roof survey](flight.csv) compares the geometry to USGS 3DEP class 6 observations from 2017 tile 3097433c1. A building may have multiple roof levels and several different addresses.

## 734453, east side

[Congress Holdings](https://www.congressholdings.com/properties.html) lists four stories at 1001 and ten at 1005. The [existing conditions photo on page 7](https://services.austintexas.gov/edims/document.cfm?id=395825#page=7) shows the brick corner with tall framed bays and arched upper windows. The proposed signage is excluded. The [1005 gallery](https://congressholdings.com/properties/1005_congress.html) shows pale bands, inset balconies and dark glazing.

The corner roof at 41.55 m steps down to 38.33 m toward the east. Behind it the taller roof reaches 63.49 m, with two raised areas at 68.48 and 67.08 m. A smaller raised area reaches 43.65 m on the low roof. The median absolute difference across 6,366 paired cells was 0.27 m. The 90th percentile was 2.00 m and the maximum 36.13 m. The changes in height near the roof edges need closer registration. The ground floor, interior shades and exact balcony depths are estimates.

## 593966, west side

The [City’s Old Bakery and Emporium page](https://www.austintexas.gov/old-bakery) describes the plaza and mural. The [City’s 2024 mural application](https://services.austintexas.gov/edims/document.cfm?id=427757#page=1) documents the south wall. The [2013 exterior photograph](https://austin.culturemap.com/news/innovation/01-22-13-16-26-new-mobile-app-features-historic-austin-tours) informs the arched upper openings and wood gallery.

The primary roof is 35.90 m and the rear wing 34.98 m. The porch is open behind four posts. The median absolute difference across 920 cells was 0.21 m, the 90th percentile 0.93 m and the maximum 6.97 m. The painted wall carries original landscape art. Its imagery, the green trim, porch dimensions and furnishings are artistic interpretations. The plaza requires a separate ground survey.

## Reproduction

Run `python pipeline/city_scan.py` with the pinned survey files. After building, run `node bench/congress.mjs` for 16 positions in daylight and at night. The fixed cameras provide regression views. They do not certify current tenants, roof equipment, building condition or the unseen returns toward Brazos and Colorado. Reference imagery stays outside the build.
