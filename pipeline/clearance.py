"""Bake display-only tree and sidewalk edits against the road mesh widths.

Run after build.py. Reuse the same planar coordinates, no projection or raw GIS
downloads required. No game state or world geometry is overwritten.
"""

import argparse
import hashlib
import json
from pathlib import Path

import shapely as sh

ROOT = Path(__file__).resolve().parents[1]
TREE_MARGIN = 0.33
PAVING_MARGIN = 0.09


def bake(path):
    data = path.read_bytes()
    world = json.loads(data)
    roads = [r for r in world["roads"] if not r.get("foot")]
    lines = [sh.LineString(r["p"]) for r in roads]
    radii = [r["w"] / 2 for r in roads]
    widest = max(radii)
    index = sh.STRtree(lines)

    def nearby(geom, margin):
        for j in sorted(index.query(geom, predicate="dwithin", distance=widest + margin)):
            if geom.distance(lines[j]) < radii[j] + margin:
                yield int(j)

    trees = []
    for i, xy in enumerate(world["trees"]):
        if next(nearby(sh.Point(xy), TREE_MARGIN), None) is not None:
            trees.append(i)

    # Sparse replacement lines refer to source records. An empty list means
    # the whole path is under asphalt. Keep source attributes on every piece.
    walks = {}
    count = 0
    for i, row in enumerate(world["sidewalks"]):
        source = sh.LineString(row["p"])
        margin = row["w"] / 2 + PAVING_MARGIN
        affected = list(nearby(source, margin))
        if not affected:
            continue
        clipped = source
        for j in affected:
            clipped = clipped.difference(lines[j].buffer(radii[j] + margin, quad_segs=24))
        pieces = []
        for line in sh.get_parts(clipped):
            if line.length < 0.65:
                continue
            points = [[round(x, 2), round(y, 2)] for x, y in line.coords]
            finished = sh.LineString(points)
            if next(nearby(finished, row["w"] / 2 + 0.025), None) is not None:
                raise RuntimeError(f"Sidewalk {i} intrudes on the carriageway")
            pieces.append(points)
        count += len(pieces)
        walks[i] = pieces

    print(f"{len(trees)} of {len(world['trees'])} trees culled")
    print(f"{len(walks)} of {len(world['sidewalks'])} sidewalk records replaced with {count} remaining pieces")
    return {
        "source": hashlib.sha256(data).hexdigest(),
        "counts": [len(world[k]) for k in ("roads", "trees", "sidewalks")],
        "trees": trees,
        "walks": walks,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("world", nargs="?", type=Path, default=ROOT / "public/data/world.json")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    payload = json.dumps(bake(args.world), separators=(",", ":")) + "\n"
    destination = ROOT / "src/data/clearance.json"
    if args.check:
        if destination.read_text() != payload:
            raise SystemExit("Run pipeline/clearance.py to rebuild stale road clearance")
    else:
        destination.write_text(payload)

