"""Pack measured parking, driveway and hardscape boundaries into three strips.

Each band spans 1,152 pixels, with 16 overlapping pixels on either side for
filtering. One 1.05 m sample per pixel. City geometry uses the game projection.
"""

from pathlib import Path
import hashlib
import json

import numpy as np
import shapely as sh
from rasterio import open as raster
from rasterio.features import rasterize
from rasterio.transform import Affine

root = Path(__file__).resolve().parents[1]
sources = json.loads((root / "pipeline/sources.json").read_bytes())
weights = {
    "Unpaved Parking": 86,
    "Unpaved Driveway": 86,
    "Recreation Court/Ball Field": 152,
    "Courtyard": 174,
    "Pavement": 186,
    "Paved Driveway": 212,
    "Paved Alley": 228,
    "Paved Parking": 255,
}


def pavement():
    features = []
    for part in ["apron", "lot", "drive"]:
        name = "ground-" + part + ".geojson"
        expected = sources["files"][name]
        data = json.loads((root / "raw" / name).read_bytes())
        rows = data["features"]
        ids = sorted(row["id"] for row in rows)
        key = ",".join(map(str, ids)).encode()
        if (
            data.get("exceededTransferLimit")
            or len(set(ids)) != expected["features"]
            or hashlib.sha256(key).hexdigest() != expected["idSetSHA256"]
        ):
            raise ValueError("Review revised survey " + name)
        for row in rows:
            geom = sh.transform(
                sh.geometry.shape(row["geometry"]),
                lambda a: (a + [97.74, -30.2747]) * [96200, -110980],
            )
            if not geom.is_valid:
                geom = sh.make_valid(geom)
            features.append((geom, weights[row["properties"]["FEATURE"]]))
    # Darker asphalt wins ties at adjoining concrete aprons.
    features.sort(key=lambda item: item[1])
    surface = rasterize(
        features,
        out_shape=(4096, 3488),
        transform=Affine(1.05, 0, -2096.8, 0, 1.05, -1680),
        dtype="uint8",
    )
    print(
        len(features),
        "survey features,",
        np.count_nonzero(surface),
        "paved or compacted pixels",
    )
    return np.stack([surface[:, i : i + 1184] for i in (0, 1152, 2304)])


if __name__ == "__main__":
    img = pavement()
    with raster(
        root / "public/surfaces/pavement.png",
        "w",
        driver="PNG",
        width=1184,
        height=4096,
        count=3,
        dtype="uint8",
    ) as dest:
        dest.write(img)
