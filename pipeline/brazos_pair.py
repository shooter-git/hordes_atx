"""Two omissions at Brazos and Third. Append to preserve prior building indices.

In build.py, after collecting buildings and before serializing world.json:
    from brazos_pair import additions
    buildings_list.extend(additions(cache, buildings_list))

The snapshot URL and whole-file hash live in sources.json files.towers.json.
Pin only the contributing ways and coordinate arrays here. Node coordinates
can change independently of way versions. © OpenStreetMap contributors, ODbL.
"""

import hashlib
import json

import numpy as np
import shapely as sh


# Way version, height in metres, hash of ordered [lon, lat] pairs with closure.
PINS = {
    231125471: (7, 62.0, "0707354288b9ef9a1148bee4745d179bee1e4b8ebe105b7c8cca47bb8aba2345"),
    1032979883: (1, 8.5, "a07ad4ee6c612210592205467f88bba40d4569e6d4707ff80f241607ae2c8525"),
}


def additions(cache, buildings):
    items = json.loads((cache / "towers.json").read_bytes())["elements"]
    nodes = {v["id"]: [v["lon"], v["lat"]] for v in items if v["type"] == "node"}
    ways = {v["id"]: v for v in items if v["type"] == "way" and v["id"] in PINS}
    current = {b["id"]: b["p"] for b in buildings}
    for key, (version, height, digest) in PINS.items():
        ident = f"osm-{key}"
        if ident in current:
            raise ValueError(f"Duplicate footprint {ident}")
        way = ways[key]
        pairs = [nodes[n] for n in way["nodes"]]
        data = json.dumps(pairs, separators=(",", ":")).encode()
        if version != way["version"] or hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"Review changed geometry of {ident}")
        poly = sh.Polygon((np.array(pairs) + [97.74, -30.2747]) * [96200, -110980])
        if key == 1032979883:
            # Preserve the City's projecting kitchen and adjoining hotel.
            # Allow for independent centimetre rounding of both outlines.
            neighbor = sh.Polygon(current["718665"])
            poly = poly.difference(neighbor.buffer(0.04, join_style="mitre"))
        outline = sh.set_precision(poly.simplify(0.02), 0.01)
        ring = sh.get_coordinates(outline.exterior).round(2).tolist()[:-1]
        yield {"id": ident, "p": ring, "h": height}
