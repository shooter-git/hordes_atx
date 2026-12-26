# Transit fixtures inside the game boundary

[transit.csv](transit.csv) records **121 bus and Rapid locations** plus one separately labeled rail station. It is an audit of public stop points and fixture counts. No objects are placed in the game by this register. The rail station itself stands since December 2026: see [Downtown Station](downtown-station.md).

The [City of Austin Capital Metro Bus Stops layer](https://maps.austintexas.gov/gis/rest/Shared/Transportation_1/MapServer/3) returned 356 active point records across the project’s source rectangle. Every record carries a source date of **August 15, 2026**. Clipping to the playable polygon in [world.json](../public/data/world.json) retained 122. Bus-only review can select the first two rows of the table by `stop_type`.

| Stop type     | Locations | Benches | Shelters | Bicycle racks | Trash cans |
| ------------- | --------: | ------: | -------: | ------------: | ---------: |
| Bus Stop      |        95 |      84 |       43 |             1 |         67 |
| Rapid Station |        26 |      26 |       16 |            12 |         20 |
| Rail Station  |         1 |       0 |        1 |             0 |          0 |
| All in bounds |       122 |     110 |       60 |            13 |         87 |

## How to use the register

- Join by the integer `stop_id`, which is the agency’s STOP_ID. The rows are sorted by that identifier.
- `x` and `z` are game metres east and south. The [generator](../pipeline/transit.py) uses the same projection as [build.py](../pipeline/build.py). It clips before rounding and includes points on the boundary. The two decimal places support repeatable plotting. They imply no particular survey accuracy.
- `benches`, `shelters`, `bikeracks` and `trashcans` are independent fixture counts. All 26 records reporting zero in all four fields are retained. Missing or negative values fail validation. Counts do not specify exact locations, orientation, appearance, current condition or physical clearance.
- Compare other sources by stop identity and street side. At [stop 5937](https://www.capmetro.org/ride/plan/schedmap/stopdetail/5937), the City snapshot lists one bench and one shelter. The [earlier OpenStreetMap observation](https://www.openstreetmap.org/node/12421303000/history/5) differs. Stop 6314 has one bench and two shelters in the City snapshot. Check these discrepancies against dated evidence before moving furniture. A service change after August would require another review.

## Reproduce the audit

Run from the project root with [pipeline dependencies](../pipeline/requirements.txt) installed. The normal [fetcher](../pipeline/fetch.py) caches the public query under `raw/transit.geojson`. To fetch only this layer on a fresh checkout, use the exact URL from [sources.json](../pipeline/sources.json).

```sh
(
  cd pipeline || exit 1
  python3 - <<'PY'
from fetch import source_file, sources
source_file("transit.geojson", sources["files"]["transit.geojson"])
PY
)
python3 pipeline/transit.py --check
```

Run `python3 pipeline/transit.py` to regenerate the CSV. An archived export can be supplied with `--input PATH`. The pinned source SHA-256 is `df0304e46efba961087325a799b961cdf02423115941931076007778581e42e9`. The live service may change. A changed response stops generation so a replacement snapshot can be checked explicitly. The ignored cache contains the source export. The CSV contains only the identifiers, type, game coordinates and counts.
