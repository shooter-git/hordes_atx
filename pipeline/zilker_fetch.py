"""Fetch the public records that the Zilker extension is built from.

Everything lands in raw/zilker, which is never committed. The first run
records the size and digest of each file under "zilker" in sources.json;
later runs warn when a live service has changed since.

    python pipeline/zilker_fetch.py
"""

import datetime
import hashlib
import json
import time
import urllib.parse
from pathlib import Path

import requests

root = Path(__file__).resolve().parents[1]
cache = root / "raw/zilker"
register = root / "pipeline/sources.json"
agent = {"User-Agent": "offline-map-fetch/1.0"}
# West, south, east, north. Past MoPac on the west and Lamar on the east.
bounds = (-97.7850, 30.2560, -97.7560, 30.2755)
city = "https://maps.austintexas.gov/gis/rest/Shared/"
usgs = (
    "https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/"
    "USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_"
)
osm = "https://api.openstreetmap.org/api/0.6/map.json?bbox="
layers = {
    "buildings": ("PlanimetricsSurvey_1/MapServer/0", "OBJECTID,MAX_HEIGHT,ELEVATION,BASE_ELEVATION"),
    "cover": ("PlanimetricsSurvey_1/MapServer/1", "OBJECTID,FEATURE"),
    "streets": ("Property/MapServer/1", "OBJECTID,FULL_STREET_NAME,ROAD_CLASS,BUILT_STATUS"),
    "lakes": ("Environmental_1/MapServer/6", "OBJECTID,NAME,REG_ELEVATION"),
    "creeks": ("Environmental_1/MapServer/5", "OBJECTID,STREAM_NAME,WATERSHED_NAME"),
    "rimrock": ("Environmental_1/MapServer/3", "*"),
    "trails": ("Transportation_1/MapServer/5", "OBJECTID,SYSTEM_NAME,SEGMENT_NAME,TRAIL_STRUCTURES"),
    "sidewalks": ("Transportation_1/MapServer/15", "OBJECTID,WIDTH_SIDEWALK,PEDESTRIAN_FACILITY_TYPE"),
}


def plain():
    for tile in ("3097424d1", "3097424d3"):
        yield tile + ".laz", usgs + tile + "_LAS_2019.laz", "USGS National Map, TX Central B1 2017"
    w, s, e, n = bounds
    for i, box in enumerate(((w, s, -97.7712, 30.2655), (w, 30.2655, -97.7712, n), (-97.7712, s, e, 30.2655), (-97.7712, 30.2655, e, n))):
        yield f"osm-{i}.json", osm + ",".join(f"{v:.4f}" for v in box), "© OpenStreetMap contributors, Open Database License 1.0"
    query = {
        "$select": "geometry,diameter,species", "$limit": 50000,
        "$where": f"within_box(geometry,{n},{w},{s},{e})",
    }
    yield "trees.json", "https://datahub.austintexas.gov/resource/wrik-xasw.json?" + urllib.parse.urlencode(query), "City of Austin open data"


def pull(url, params=None):
    for i in range(5):
        try:
            r = requests.get(url, params=params, headers=agent, timeout=300)
            r.raise_for_status()
            return r
        except requests.RequestException as err:
            print("  retry", str(err)[:140], flush=True)
            time.sleep(4 * 2**i)
    raise SystemExit("gave up on " + url)


def layer(path, fields):
    """Every feature of a City layer that meets the bounds, in GeoJSON."""
    url = city + path + "/query"
    area = dict(
        geometry=",".join(map(str, bounds)), geometryType="esriGeometryEnvelope",
        inSR=4326, spatialRel="esriSpatialRelIntersects",
    )
    ids = sorted(pull(url, dict(area, returnIdsOnly="true", f="json")).json()["objectIds"] or [])
    out = []
    for i in range(0, len(ids), 150):
        part = pull(url, dict(f="geojson", outFields=fields, outSR=4326, geometryPrecision=7,
                              objectIds=",".join(map(str, ids[i:i + 150])))).json()
        out += part["features"]
    out.sort(key=lambda f: f["properties"].get("OBJECTID", 0))
    return json.dumps({"type": "FeatureCollection", "features": out}, separators=(",", ":")).encode(), len(ids)


def main():
    cache.mkdir(parents=True, exist_ok=True)
    sources = json.loads(register.read_text())
    known = sources.setdefault("zilker", {"bounds": list(bounds), "files": {}})["files"]

    def keep(name, url, provider, **more):
        data = (cache / name).read_bytes()
        row = dict(url=url, provider=provider, bytes=len(data), sha256=hashlib.sha256(data).hexdigest(), **more)
        old = known.get(name)
        if old and old["sha256"] != row["sha256"]:
            print("changed since the pinned copy:", name)
        if not old:
            known[name] = dict(row, version=datetime.date.today().isoformat())
        print(name, len(data), flush=True)

    for name, url, provider in plain():
        if not (cache / name).exists():
            (cache / name).write_bytes(pull(url).content)
        keep(name, url, provider)
    for name, (path, fields) in layers.items():
        file = cache / (name + ".geojson")
        count = None
        if not file.exists():
            data, count = layer(path, fields)
            file.write_bytes(data)
        count = len(json.loads(file.read_bytes())["features"])
        keep(file.name, city + path, "City of Austin open data", features=count)
    # Appended as text, so that the rest of the register keeps its layout.
    text = register.read_text().rstrip()
    at = text.find(',\n  "zilker": {')
    text = text[:at] if at > 0 else text[:-1].rstrip()
    block = json.dumps({"zilker": sources["zilker"]}, indent=2, ensure_ascii=False)
    register.write_text(text + "," + block[1:] + "\n")


if __name__ == "__main__":
    main()
