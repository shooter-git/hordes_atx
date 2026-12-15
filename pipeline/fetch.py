"""Fetch and cache City of Austin data. Never commit the raw cache."""

from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests, json, time, hashlib, warnings, argparse

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / "pipeline/sources.json").read_text())
cache = root / "raw"
cache.mkdir(exist_ok=True)
spatial = dict(
    geometry=",".join(map(str, sources["bounds"])),
    geometryType="esriGeometryEnvelope",
    inSR=4326,
    outSR=4326,
    spatialRel="esriSpatialRelIntersects",
)


def get(url, params, name):
    path = cache / (name + ".geojson")
    if path.exists():
        return json.loads(path.read_bytes())
    for i in range(4):
        try:
            response = requests.get(url, params=params, timeout=180)
            response.raise_for_status()
            data = response.json()
            if "error" in data:
                raise ValueError(data["error"])
            if data.get("exceededTransferLimit"):
                raise ValueError("truncated")
            path.write_bytes(response.content)
            return data
        except Exception as err:
            print(name, str(err)[:120], flush=True)
            if i == 3:
                raise
            time.sleep(2**i)


def get_ids(name):
    url = sources["root"] + sources["layers"][name]["path"] + "/query"
    ids = sorted(
        get(url, dict(spatial, returnIdsOnly="true", f="json"), name + "-ids")[
            "objectIds"
        ]
    )
    if (
        hashlib.sha256(json.dumps(ids).encode()).hexdigest()
        != sources["layers"][name]["idSetSHA256"]
    ):
        warnings.warn(
            f"{name} record IDs differ from the source snapshot. Review the updated map."
        )
    print(name, len(ids), flush=True)
    return name, ids


def download(task):
    name, ids = task
    layer = sources["layers"][name]
    url = sources["root"] + layer["path"] + "/query"
    params = dict(
        f="geojson",
        outFields=layer["fields"],
        outSR=4326,
        objectIds=",".join(str(i) for i in ids),
        geometryPrecision=7,
    )
    data = get(url, params, name + "-" + str(ids[0]))
    if len(data["features"]) != len(ids):
        print(name, ids[0], "missing", len(ids) - len(data["features"]), flush=True)


def source_file(name, source):
    path = cache / name
    if not path.exists():
        with requests.get(
            source["url"],
            params=source.get("params"),
            timeout=180,
            stream=True,
            headers={"User-Agent": "HordesAustinOfflineMap/0.1 (data verification)"},
        ) as r:
            r.raise_for_status()
            tmp = path.with_suffix(".part")
            with tmp.open("wb") as out:
                for chunk in r.iter_content(1024 * 1024):
                    out.write(chunk)
            tmp.replace(path)
    if "sha256" in source:
        with path.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != source["sha256"]:
                warnings.warn(f"{name} raster or point cloud changed. Review the updated map.")
    else:
        data = json.loads(path.read_bytes())
        if isinstance(data, dict) and (
            "error" in data or data.get("exceededTransferLimit")
        ):
            raise ValueError(f"{name} incomplete")
        if "ways" in source:
            ways = {
                str(e["id"]): e["version"]
                for e in data["elements"]
                if e["type"] == "way"
            }
            for i, v in source["ways"].items():
                if ways.get(i) != v:
                    warnings.warn(
                        f"OpenStreetMap way {i} changed. Review the updated map."
                    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--survey", action="store_true",
        help="Fetch and verify only the eleven USGS tiles for city_scan.py",
    )
    if parser.parse_args().survey:
        for name, source in (sources["files"] | sources["surveyFiles"]).items():
            if name.endswith(".laz"):
                source_file(name, source)
        raise SystemExit(0)
    for name, source in sources["files"].items():
        source_file(name, source)
    with ThreadPoolExecutor(5) as pool:
        tasks = []
        for name, ids in pool.map(get_ids, sources["layers"]):
            size = 155
            tasks.extend([(name, ids[i : i + size]) for i in range(0, len(ids), size)])
        list(pool.map(download, tasks))
