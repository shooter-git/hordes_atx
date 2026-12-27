"""Pack measured parking, driveway and hardscape boundaries into three strips.

Each band spans 1,152 pixels, with 16 overlapping pixels on either side for
filtering. One 1.05 m sample per pixel. City geometry uses the game projection.

A pixel on an edge holds the share of it that is paved, in quarters of the
surface's own weight, so that the shader (src/lighting.ts) can draw the edge as
the straight line or curve it is. The ground beside the freeway is carried over
from the picture as it stands: `east_avenue.py paint` made it.
"""

from pathlib import Path
import base64
import hashlib
import json

import numpy as np
import shapely as sh
from PIL import Image, ImageDraw
from scipy import ndimage as nd

root = Path(__file__).resolve().parents[1]
picture = root / "public/surfaces/pavement.webp"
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
WIDE, HIGH, STEP, LEFT, NORTH = 3488, 4096, 1.05, -2096.8, -1680
OVER = 4  # samples across a pixel
# Paving of this survey that has gone since: west, north, east and south. The Blanton Museum's patio is a lawn there.
lifted = [(199, -729, 212, -711)]


def read(path=picture):
    """The strips side by side again."""
    bands = np.moveaxis(np.asarray(Image.open(path).convert("RGB")), -1, 0)
    return np.hstack([bands[0][:, :1168], bands[1][:, 16:1168], bands[2][:, 16:]])


def write(surface, path=picture):
    bands = np.stack([surface[:, i : i + 1184] for i in (0, 1152, 2304)], -1)
    Image.fromarray(bands).save(path, "WEBP", lossless=True, quality=100, method=6)


def draw(features, over=1):
    """Later features cover earlier ones."""
    image = Image.new("L", (WIDE * over, HIGH * over))
    pen, k = ImageDraw.Draw(image), over / STEP
    # The pen counts from the middle of a pixel.
    local = lambda ring: [((x - LEFT) * k - 0.5, (z - NORTH) * k - 0.5) for x, z in ring.coords]
    for geom, value in features:
        for part in getattr(geom, "geoms", [geom]):
            if part.geom_type != "Polygon" or part.is_empty:
                continue
            if not part.interiors:
                pen.polygon(local(part.exterior), fill=value)
                continue
            west, north, east, south = part.bounds
            u, v = int((west - LEFT) * k) - 2, int((north - NORTH) * k) - 2
            mask = Image.new("L", (int((east - west) * k) + 6, int((south - north) * k) + 6))
            cut = ImageDraw.Draw(mask)
            for ring, fill in [(part.exterior, 255)] + [(h, 0) for h in part.interiors]:
                cut.polygon([(a - u, b - v) for a, b in local(ring)], fill=fill)
            image.paste(value, (u, v), mask)
    return np.asarray(image)


def survey():
    sources = json.loads((root / "pipeline/sources.json").read_bytes())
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
    return sorted(features, key=lambda item: item[1])


def pavement(features):
    fine = draw(features, OVER)
    # Neighbouring outlines were traced apart. Close the cracks between them,
    # then drop scraps of paving and of grass too small to be either.
    solid = fine > 0
    crack = nd.binary_closing(solid, iterations=2) & ~solid
    fine = np.where(crack, nd.maximum_filter(fine, 5), fine)
    least = round(5 / (STEP / OVER) ** 2)
    def scraps(here):
        marks, count = nd.label(here)
        small = np.bincount(marks.ravel(), minlength=count + 1) < least
        small[0] = False
        return small[marks]

    fine = np.where(scraps(fine > 0), 0, fine)
    fine = np.where(scraps(fine == 0), nd.maximum_filter(fine, 13), fine)
    tiles = fine.reshape(HIGH, OVER, WIDE, OVER)
    share = (tiles > 0).mean((1, 3))
    # The surface that has most of a pixel lends it its weight.
    best = np.zeros((HIGH, WIDE))
    most = np.zeros((HIGH, WIDE))
    for value in sorted(set(weights.values())):
        part = (tiles == value).mean((1, 3))
        best, most = np.where(part >= np.maximum(most, 1e-9), value, best), np.maximum(most, part)
    return np.rint(np.rint(share * 4) / 4 * best).astype(np.uint8)


def beside_freeway():
    """The pixels of the freeway's own sheet, as east_avenue.py lays it out."""
    ground = json.loads((root / "src/data/freeway.json").read_bytes())
    unit, (x, z) = ground["unit"][0], ground["origin"]
    ground = ground["ground"]
    words = lambda v: np.frombuffer(base64.b64decode(v), "<u2")
    posts = np.c_[words(ground["x"]) * unit + x, words(ground["z"]) * unit + z]
    corners = words(ground["index"]).reshape(-1, 3)[np.frombuffer(base64.b64decode(ground["kind"]), np.uint8) < 6]
    sheet = sh.union_all(sh.make_valid(sh.polygons(posts[corners]))).buffer(0.8)
    return draw([(sheet, 1)]) > 0


def clear(surface):
    """Take away the paving that has gone."""
    for west, north, east, south in lifted:
        rows = slice(round((north - NORTH) / STEP), round((south - NORTH) / STEP))
        surface[rows, round((west - LEFT) / STEP) : round((east - LEFT) / STEP)] = 0


if __name__ == "__main__":
    features = survey()
    before = read()
    surface = np.where(beside_freeway(), before, pavement(features))
    clear(surface)
    write(surface)
    print(len(features), "survey features,", np.count_nonzero(surface), "pixels,", picture.stat().st_size, "bytes")
