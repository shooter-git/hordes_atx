"""Bake terrain material weights for the whole DEM, including the far skyline."""
from pathlib import Path
import json
import numpy as np
import shapely as sh
from rasterio import open as raster
from rasterio.features import rasterize
from rasterio.transform import Affine
from scipy.ndimage import gaussian_filter, distance_transform_edt
from build import features

root = Path(__file__).resolve().parents[1]
world = json.loads((root / "public/data/world.json").read_bytes())
t = world["terrain"]
shape = ((t["rows"]-1)*3, (t["cols"]-1)*3)
pixel = t["step"]/3
def weight(polygons):
    return rasterize(polygons, out_shape=shape, transform=Affine(pixel,0,t["x"],0,pixel,t["z"]),
                     fill=0, default_value=1, dtype="uint8").astype("float32")

def streets():
    for k, line in features("streets"):
        if not k["BUILT_STATUS"] or k["ROAD_CLASS"] in (13, 17):
            continue
        width = {1: 13, 2: 16, 4: 16, 5: 13, 6: 9, 8: 11, 9: 7, 10: 6, 11: 4, 14: 4}
        yield line.buffer(width.get(k["ROAD_CLASS"], 8) / 2, quad_segs=2)

road = weight(streets())
buildings = weight(sh.Polygon(b["p"]) for b in world["buildings"]+json.loads((root/"raw/skyline.json").read_bytes()))
park = weight(sh.Polygon(p) for p in world["parks"])
trees = weight(sh.Point(*p).buffer(4.8,quad_segs=2) for p in world["trees"])
# An estimated apron of paved surfaces at the edge of buildings and roads.
apron = np.exp(-distance_transform_edt((buildings+road)==0)*.48)
greens = np.maximum(park,1-apron)
for data in (road,greens,trees):
    gaussian_filter(data,.49,output=data)
with raster(root/"public/surfaces/cover.png","w",driver="PNG",width=shape[1],height=shape[0],count=3,dtype="uint8") as output:
    output.write(((np.stack([road,greens,trees])*15).round()*17).round().astype("uint8"))
