"""Bake one skyline reflection probe per surveyed footprint in world order."""
import json
from pathlib import Path
import numpy as np
from rasterio import open as raster
from rasterio.features import rasterize
from rasterio.transform import Affine
from roof_plates import centers_on_land, surfaces

root = Path(__file__).resolve().parents[1]
world = json.loads((root / 'public/data/world.json').read_bytes())
buildings = world['buildings']
centers, ground = centers_on_land(world)
terrain = world['terrain']
resolution = 2
factor = terrain['step'] // resolution
x0, z0 = terrain['x'], terrain['z']
# Resolve each 2 m sample to a roof plate and its parent lot. Keeping
# owners separate avoids reflecting a lot's own podium in its windows.
plates = [(polygon, index + 1, top) for index,b in enumerate(buildings)
          for polygon,_,top in surfaces(b,ground[index])]
plates.sort(key=lambda row: row[2])
owners=np.array([0]+[row[1] for row in plates],dtype=np.int32)
roof=np.array([-1000.]+[row[2] for row in plates])
ids = rasterize(((p[0], i + 1) for i, p in enumerate(plates)),
                out_shape=(terrain['rows'] * factor, terrain['cols'] * factor),
                transform=Affine(resolution, 0, x0, 0, resolution, z0), dtype='uint16')
# Dense local rays, coarser sampling for the distant skyline. Keep the
# apparent highest obstruction with distance for per-fragment parallax.
n = 256
theta = (np.arange(n)+.5)*2*np.pi/n - np.pi
distances = np.r_[np.arange(2,128,2), np.arange(128,384,5),np.arange(384,920,12),np.arange(920,2201,24)]
dx = np.outer(np.sin(theta),distances)
dz = np.outer(np.cos(theta),distances)
atlas = np.zeros((3,len(buildings),n), dtype='uint8')
for i,(x,z) in enumerate(centers):
    ix = ((x-x0+dx)/resolution).astype(np.int32)
    iz = ((z-z0+dz)/resolution).astype(np.int32)
    valid = (ix>=0)&(iz>=0)&(ix<ids.shape[1])&(iz<ids.shape[0])
    other = ids[iz.clip(0,len(ids)-1),ix.clip(0,ids.shape[1]-1)]
    other[(~valid)|(owners[other]==i+1)]=0
    angle = (roof[other]-ground[i]-min(14, buildings[i]['h']*.33))/distances
    k = angle.argmax(axis=1)
    picked = other[np.arange(n),k]
    # The sentinel for open sky has zero distance and zero height.
    atlas[0,i] = np.round(np.sqrt((roof[picked]+32).clip(0,400)/400)*255)
    atlas[1,i] = np.where(picked, np.round(np.sqrt(distances[k]/2400)*255),0)
    atlas[2,i] = ((owners[picked]*113)%251)
assert atlas[1].any() and not np.isnan(atlas).any()
with raster(root/'public/surfaces/skyline.png','w',driver='PNG',width=n,height=len(buildings),count=3,dtype='uint8') as dest:
    dest.write(atlas)
print(len(buildings), 'probes at', n, 'bearings')
