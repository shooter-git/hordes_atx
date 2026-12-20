"""Bake ambient occlusion and the seasonal path of direct light onto ground cells."""
from pathlib import Path
import math
import json
import numpy as np
from rasterio import open as dataset
from rasterio.features import rasterize
from rasterio.transform import Affine
from scipy.ndimage import gaussian_filter, distance_transform_edt
from shapely import MultiPoint, Point
from shapely.affinity import translate
from roof_plates import centers_on_land, surfaces, contact, campus, avenue

world=json.loads(Path('public/data/world.json').read_text())
size=(2325,1800)
transform=Affine(2,0,-2100,0,2,-1500)
_,ground=centers_on_land(world)
footprints=[(contact(b),b['h']) for b in world['buildings'] if b['id'] not in ('596899','677392')]
volumes=[(poly,low-h,top-h) for b,h in zip(world['buildings'],ground)
         for poly,low,top in surfaces(b,h)]
def mask(polys):
    return rasterize(polys, out_shape=size, transform=transform, fill=0, default_value=1, dtype='uint8').astype('float32')
ao=1-.47*np.exp(-distance_transform_edt(1-mask(p for p,h in footprints))*.32)
oaks=[campus(Point(u,v)) for u,v in [
    (95.3,26),(56,7.8),(125.5,25.34),(125.66,31.86),(125.6,40.93),(125.75,46.15),
    (144.36,20.73),(138.25,-10.52),(146.16,-19.38),(138.26,-24.91),
    (76.77,-9.85),(74.89,-19.29),(82.08,-27.98)
]]
oaks.extend(Point(96.97+u*math.cos(.0815)-v*math.sin(.0815),
                  -973.55+u*math.sin(.0815)+v*math.cos(.0815)) for u,v,_ in
            json.loads(Path('src/data/speedwayTrees.json').read_text()))
def outside_square(p):
    x,z=p[0]+569.91,p[1]-120.065
    c,s=math.cos(.306),math.sin(.306)
    return not (19<c*x+s*z<113 and 66<c*z-s*x<164)
existing=[Point(avenue()['coloradoTree'])]
city_crowns=[Point(*p[:2]).buffer(p[3] if len(p)>2 else 3.3,quad_segs=2)
             for p in avenue()['crowns'] if outside_square(p) and tuple(p[:2]) not in {(-266,958.5),(-449.6,882.3)}]
existing.extend(Point(p) for p in json.loads(Path('src/data/furniture.json').read_text())['tree'])
c,s=math.cos(.306),math.sin(.306)
civic=json.loads(Path('src/data/wooldridgePark.json').read_text())
park=[Point(-569.91+c*u-s*v,120.065+s*u+c*v).buffer(r,quad_segs=3)
      for u,v,_,r,*_id in civic['crowns']+civic['courthouse']]
park.extend(Point(x,z).buffer(r,quad_segs=3) for x,z,h,r,_ in
            json.loads(Path('src/data/lavacaTrees.json').read_text()))
trees=mask([p.buffer(3.3,quad_segs=2) for p in [*existing,*oaks]]+park+city_crowns)
def bake(hour):
    lat,dec,a=map(math.radians,[30.27,-23.18,(hour-12.42)*15])
    u=math.cos(dec)*math.cos(a)
    dy=max(.14,math.sin(lat)*math.sin(dec)+math.cos(lat)*u)
    x=math.cos(dec)*math.sin(a)/dy
    z=-(math.sin(lat)*u-math.cos(lat)*math.sin(dec))/dy
    def cast(p,low,high):
        bottom=min(low,100)
        top=min(high,100)
        return MultiPoint([*translate(p,xoff=bottom*x,yoff=bottom*z).exterior.coords,
                           *translate(p,xoff=top*x,yoff=top*z).exterior.coords]).convex_hull
    shade=mask(cast(p,lo,hi) for p,lo,hi in volumes if p.geom_type=='Polygon')
    canopy=np.roll(trees,(round(z*2.4),round(x*2.4)),axis=(0,1))
    return (255*ao*(1-.59*gaussian_filter(shade,.64))*(1-.34*gaussian_filter(canopy,.64))).astype('uint8')
states=[bake(hour) for hour in (7.8,12.42,16,17.1)]
states.extend([(ao*255).astype('uint8'),(ao*(1-.4*trees)*255).astype('uint8')])
for j in range(2):
    with dataset(f'public/surfaces/lighting{j}.png','w',driver='PNG',width=size[1],height=size[0],count=3,dtype='uint8') as output:
        output.write(np.stack(states[j*3:j*3+3]))
