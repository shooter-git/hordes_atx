"""Build or check the active Capital Metro stop register. No runtime changes."""

import argparse
import csv
import hashlib
import io
import json
from pathlib import Path

import shapely as sh

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "raw/transit.geojson"
OUT = ROOT / "docs/transit.csv"
PIN = "df0304e46efba961087325a799b961cdf02423115941931076007778581e42e9"
SNAPSHOT = 1786838400000  # 2026-08-15 00:00 UTC
FIXTURES = ("BENCHES", "SHELTERS", "BIKERACKS", "TRASHCANS")
TYPES = ("Bus Stop", "Rapid Station", "Rail Station")


def stops(data, boundary):
    if data.get("exceededTransferLimit") or data.get("type") != "FeatureCollection":
        raise ValueError("Incomplete stop layer")
    area = sh.Polygon(boundary)
    if area.is_empty or not area.is_valid:
        raise ValueError("Missing or invalid game boundary")
    ids = set()
    for feature in data["features"]:
        fields = feature["properties"]
        if fields["STATUS"] != "Active" or fields["SOURCEDATE"] != SNAPSHOT:
            raise ValueError("Unexpected service status or stop survey date")
        number = fields["STOP_ID"]
        kind = fields["STOP_TYPE"]
        if type(number) is not int or number <= 0 or number in ids or kind not in TYPES:
            raise ValueError("Invalid or duplicate stop identity")
        ids.add(number)
        counts = [fields[key] for key in FIXTURES]
        if any(type(value) is not int or value < 0 for value in counts):
            raise ValueError(f"Unresolved fixture counts for stop {number}")
        point = feature["geometry"]
        if point["type"] != "Point":
            raise ValueError(f"Invalid geometry for stop {number}")
        lon, lat = point["coordinates"]
        if not (-180 <= lon <= 180 and -90 <= lat <= 90):
            raise ValueError(f"Invalid coordinates for stop {number}")
        # Match build.py. Clip before rounding and include boundary points.
        x = (lon + 97.74) * 96200
        z = (30.2747 - lat) * 110980
        if area.covers(sh.Point(x, z)):
            yield number, kind, f"{x:.2f}", f"{z:.2f}", *counts


def register(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != PIN:
        raise ValueError("City transit data changed. Review the snapshot before updating the pin.")
    boundary = json.loads((ROOT / "public/data/world.json").read_bytes())["boundary"]
    rows = sorted(stops(json.loads(raw), boundary))
    table = io.StringIO()
    writer = csv.writer(table, lineterminator="\n")
    writer.writerow(["stop_id", "stop_type", "x", "z", *(key.lower() for key in FIXTURES)])
    writer.writerows(rows)
    return table.getvalue().encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=CACHE, help="Local copy of the pinned City export")
    parser.add_argument("--check", action="store_true", help="Compare without writing")
    args = parser.parse_args()
    if not args.input.is_file():
        parser.error("Missing raw/transit.geojson. See docs/transit.md for cache instructions.")
    result = register(args.input)
    if args.check:
        if not OUT.is_file() or OUT.read_bytes() != result:
            parser.error("The stop register is out of date")
    else:
        OUT.write_bytes(result)
    print(f"docs/transit.csv   {len(result.splitlines()) - 1} stops   {hashlib.sha256(result).hexdigest()}")


if __name__ == "__main__":
    main()
