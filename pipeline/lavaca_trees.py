"""Infer historical crowns around the Lavaca lawn from one pinned USGS tile."""
import json
import math

import numpy as np
import shapely as sh
from scipy.ndimage import gaussian_filter, maximum_filter, distance_transform_edt
from city_scan import root, scan, empty

def crowns():
    world = json.loads((root/'public/data/world.json').read_bytes())
    sources = json.loads((root/'pipeline/sources.json').read_bytes())
    name = '3097433c1.laz'
    planes = {k:np.full((350,350), empty, np.int16) for k in [2,5]}
    scan(root/'raw'/name, (sources['files'] | sources['surveyFiles'])[name], (-390,125,350,350), planes)
    ground, canopy = planes[2], planes[5]
    nearest = distance_transform_edt(ground == empty, return_distances=False, return_indices=True)
    rise = (canopy.astype(float) - ground[tuple(nearest)])*.01
    valid = (rise > 3) & (rise < 30)
    density = gaussian_filter(valid.astype(float), 2.8)
    smooth = gaussian_filter(np.where(valid,rise,0), 2.8)/np.maximum(.25, density)
    peaks = np.argwhere((maximum_filter(smooth, 13) == smooth) & (smooth > 5) & (density > .35))
    walls = sh.STRtree([sh.Polygon(b['p']) for b in world['buildings']])
    c,s = math.cos(.306),math.sin(.306)
    trees = []
    for j,i in sorted(peaks,key=lambda p:-smooth[tuple(p)]):
        x,z = -390+i*.5+.25, 125+j*.5+.25
        u,v = x*c+z*s,z*c-x*s
        if not (-264 < u < -177 and 251 < v < 339):
            continue
        # Exclude the newer greenhouse and trunks near buildings, existing
        # street trees or another stronger peak on the same broad canopy.
        if abs(u+230)<6 and abs(v-259)<5:
            continue
        if len(walls.query(sh.Point(x,z),predicate="dwithin",distance=3.2)):
            continue
        h = round(float(smooth[j,i]),1)
        radius = round(min(5.8,h*.34),1)
        if any(math.hypot(a-x,b-z)<max(5,radius*1.27) for a,b,*_ in world['trees']+trees):
            continue
        trees.append([float(x),float(z),h,radius,0])
    return trees

if __name__ == '__main__':
    data = crowns()
    print('Historical canopy peaks',len(data))
    (root/'src/data/lavacaTrees.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
