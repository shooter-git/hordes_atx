"""Split academic buildings within City outlines, using the pinned north OSM extract."""
from pathlib import Path
import json
from math import sin, cos
import shapely as sh
from shapely.affinity import affine_transform, rotate

root = Path(__file__).resolve().parents[1]
plan = json.loads((root / 'src/data/university.json').read_bytes())
ox, oz = plan['origin']
c, s = cos(plan['angle']), sin(plan['angle'])
local = [c, s, -s, c, -c*ox-s*oz, s*ox-c*oz]

def project(lon, lat):
    return ((lon+97.74)*96200, (30.2747-lat)*110980)

def coords(p):
    return [[round(x, 4), round(z, 4)] for x, z in p]

world = json.loads((root / 'public/data/world.json').read_bytes())
source = json.loads((root / 'raw/north.json').read_bytes())['elements']
nodes = {v['id']: project(v['lon'], v['lat']) for v in source if v['type'] == 'node'}
ways = {w['id']: w for w in source if w['type'] == 'way'}

def line(key):
    return affine_transform(sh.LineString([nodes[n] for n in ways[key]['nodes']]), local)

def city(key):
    ring = next(row['p'] for row in world['buildings'] if row['id'] == str(key))
    return affine_transform(sh.Polygon(ring), local)

def interior():
    for file in sorted((root/'raw').glob('buildings-[0-9]*.geojson')):
        for row in json.loads(file.read_bytes())['features']:
            if row['properties']['OBJECTID'] == 507353:
                _, inner = row['geometry']['coordinates']
                return affine_transform(sh.Polygon([project(x,z) for x,z in inner]), local)
    raise ValueError('Missing Welch Hall in City features')

court = interior()
welch = city(507353).difference(court)
out = {'court': coords(court.exterior.coords[:-1]), 'parts': [], 'roofs': [], 'walks': []}
assigned = {}

def take(key, way, bounds, levels, style, shape=None, rise=None, bridge=False):
    # Cut the measured outline, keeping the seams shared even where the two
    # surveys disagree. Use the OSM heights for individual roof subdivisions.
    if key not in assigned:
        assigned[key] = welch if key == 507353 else city(key)
    p = assigned[key]
    if bounds:
        p = p.intersection(sh.box(*bounds))
        p = sh.union_all([g for g in sh.get_parts(p) if g.area > 0])
    assert p.is_valid and p.geom_type == 'Polygon' and not p.interiors, (key,way,p.wkt[:120])
    assigned[key] = assigned[key].difference(sh.box(*bounds)) if bounds else sh.Polygon()
    outer = welch if key == 507353 else city(key)
    ring = sh.orient_polygons(p,exterior_cw=True).exterior
    edges = []
    for a, b in zip(ring.coords, list(ring.coords)[1:]):
        segment = sh.LineString([a,b])
        if outer.boundary.distance(segment.interpolate(.5, normalized=True)) < .0001:
            edges.append(len(edges))
        else:
            edges.append(-1)
    t = ways[way]['tags']
    h = float(t['height'])
    shape = shape or t.get('roof:shape','flat')
    if rise is None:
        rise = 0 if shape == 'flat' else float(t['roof:height'])
    out['parts'].append(dict(key=str(key),way=way,v=ways[way]['version'],p=coords(ring.coords[:-1]),
                             outside=[i for i in edges if i>=0],h=h,shape=shape,rise=rise,
                             levels=levels,style=style,bridge=bridge))

take(464845,38607779,None,5,'lab')
take(466687,1549503205,(-5,-170,28.76,-115),4,'painter')
take(466687,1549503206,(28.76,-170,88,-119.8),4,'painter')
take(466687,1549503209,None,4,'lab')
take(487501,38607780,(-150,40,-102.05,110),5,'office')
take(487501,1549503204,(-102.05,40,-87.88,110),4,'stack')
take(487501,1549503203,None,2,'library')
take(504223,1549749283,None,2,'octagon')
take(527965,1549749293,(-170,-150,-140,-60),3,'stage')
take(527965,1549749286,(-114,-150,-90,-60),2,'auditorium')
take(527965,1549749289,(-140,-150,-114,-94),2,'north','north')
take(527965,1549749290,(-140,-80,-114,-65),2,'south','south')
take(527965,1549749288,None,2,'theater')
take(528705,38607983,None,4,'hogg')
take(587403,42561353,(91.56,65,142,110),4,'garrison')
take(587403,42561353,None,4,'garrison')
take(699570,1549749278,None,5,'flawn')
take(734466,38607992,None,4,'gebauer')
# Elevations for the two missing relation members are estimated from the
# connected eastern return. The passage follows covered way 865876282.
take(507353,1549749276,(80,-180,210,-107.4),4,'welch')
take(507353,1549749272,(123,-68.65,166.08,-56.78),1,'porch','south',3)
take(507353,1549749273,(115.36,-90.82,122.41,-68.65),3,'passage',bridge=True)
take(507353,1549749274,(80,-107.4,118,-68.65),5,'chem')
take(507353,1549749273,(122.41,-90.82,128.9,-68.65),3,'portal')
take(507353,1549749270,None,4,'science')
for key, rest in assigned.items():
    assert rest.area < .001,(key,rest.area)
for key in [1549503207,1549503208,1549503210,1549749279,1549749280,1549749281,1549749282]:
    way = ways[key]
    out['roofs'].append(dict(way=key,v=way['version'],h=float(way['tags']['height']),
                             p=coords(line(key).coords[:-1])))
for key in [865876282,573368337,147365547,147365551,147365564,147365576,147365578,1558419789]:
    way = ways[key]
    out['walks'].append(dict(way=key,v=way['version'],steps=way['tags']['highway']=='steps',p=coords(line(key).coords)))
def pitches(part):
    """Clip the planes of a hipped, gabled or shed roof to every setback."""
    p = sh.Polygon(part['p'])
    a, b, x, z = p.bounds
    dx, dz = x-a, z-b
    end = min(dx,dz)*.36
    if part['shape'] == 'gabled':
        end = 0
    if part['shape'] in ('north','south'):
        faces = [[(a,b),(a,z),(x,z),(x,b)]]
    elif dx > dz:
        m = (z+b)/2
        faces = [[(a,b),(x,b),(x-end,m),(a+end,m)],[(a,z),(x,z),(x-end,m),(a+end,m)]]
        if end:
            faces.extend([[(a,b),(a,z),(a+end,m)],[(x,z),(x,b),(x-end,m)]])
    else:
        m = (a+x)/2
        faces = [[(a,b),(a,z),(m,z-end),(m,b+end)],[(x,z),(x,b),(m,b+end),(m,z-end)]]
        if end:
            faces.extend([[(a,b),(x,b),(m,b+end)],[(a,z),(x,z),(m,z-end)]])
    def lift(u,v):
        if part['shape'] == 'north':
            t = (v-b)/dz
        elif part['shape'] == 'south':
            t = (z-v)/dz
        else:
            t = min(u-a,x-u)/(dx/2 if dx<=dz else end or 100000)
            if not end and dx>dz:
                t = 1
            t = min(t,min(v-b,z-v)/(dz/2 if dx>dz else end))
        return round(part['h'] - (1-t)*part['rise'],4)
    sheets=[]
    for idx,face in enumerate(faces):
        for piece in sh.get_parts(p.intersection(sh.Polygon(face))):
            if piece.area < .0001:
                continue
            sheet = [[u,v,lift(u,v)] for u,v in coords(sh.orient_polygons(piece,exterior_cw=True).exterior.coords[:-1])]
            sheets.append(dict(face=idx,p=sheet))
    assert abs(sum(sh.Polygon([pt[:2] for pt in sheet['p']]).area for sheet in sheets)-p.area)<.05
    return sheets

for part in out['parts']:
    part['sheets']=pitches(part) if part['rise'] else []


# Use the public network between 24th and the South Mall. Stay outside
# existing garden coverage and remove stretches through solid City walls.
old = rotate(sh.box(-18,-1212,106,-993),.09,origin=(44,-1100),use_radians=True)
area=sh.box(-159,-157,184,113).difference(affine_transform(old,local))
nearby=[]
for b in world['buildings']:
    if b['id']=='507353':
        nearby.append(welch.difference(sh.box(115.36,-90.82,122.41,-68.65)))
    elif any(abs(x-ox)<245 and abs(z-oz)<200 for x,z in b['p']):
        nearby.append(affine_transform(sh.Polygon(b['p']),local))
# Leave room for pedestrians at the wall and for the projections of the
# Main Building's arcade, which are absent from the source perimeter.
nearby.extend([sh.box(-21,26,20,28.28),sh.box(-36.3,40,35.3,42.3).difference(
    sh.box(-19.2,39,18.3,43)),sh.box(-21,27,-19.3,42),sh.box(18.4,27,21,42)])
area=area.difference(sh.union_all(nearby).buffer(.61))
extra = []
existing={v['way'] for v in out['walks']}
for key,way in ways.items():
    t=way['tags'] if 'tags' in way else {}
    if (key in existing or t.get('highway') not in ('footway','steps','pedestrian')
        or t.get('area')=='yes' or t.get('access') in ('private','no')
        or t.get('indoor')=='yes' or t.get('tunnel') or t.get('layer','0')!='0'):continue
    for segment in sh.get_parts(area.intersection(line(key))):
        if segment.length<1:continue
        extra.append(dict(way=key,v=way['version'],steps=t['highway']=='steps',p=coords(segment.coords)))
out['campus']=extra
# A single apron across the covered turns eliminates half-width gaps
# and coplanar triangles from the intersecting path rectangles.
apron=sh.union_all([line(w['way']).buffer(1.025,quad_segs=3,join_style='bevel')
                     for w in out['walks'] if not w['steps']])
flight = line(147365547).buffer(1.20, cap_style='flat')
walls = sh.union_all(nearby)
apron = apron.difference(flight).difference(walls)
assert all(not p.interiors for p in sh.get_parts(apron))
out['aprons']=[coords(p.exterior.coords[:-1]) for p in sh.get_parts(apron)]
west=ways[1562669937]
out['west'] = dict(way=west['id'],v=west['version'],p=coords(line(west['id']).coords[:-1]))

# Merge path intersections before triangulation. Retain the lawns inside
# loops. Clip at the surveyed walls even where a path runs tight against one.
paths = sh.union_all([sh.LineString(r['p']).buffer(1.2 if r['steps'] else 1.025,
                      quad_segs=2, join_style='bevel') for r in extra])
paths = paths.difference(walls).difference(flight).difference(apron)
paths = paths.difference(sh.Polygon(out['west']['p'])).simplify(.006)
out['paving'] = [dict(p=coords(p.exterior.coords[:-1]),
                       holes=[coords(r.coords[:-1]) for r in p.interiors])
                 for p in sh.get_parts(paths) if p.area>.001]

# Keep the original OSM positions. Omit trees that would grow through
# the game buildings, pedestrian routes, existing mall plantings or roads.
obstacles = [sh.union_all(nearby).buffer(2.35), sh.Polygon(out['west']['p']),
             sh.box(-70,46,-60,95), sh.box(-36,40,36,121)]
for path in out['walks'] + out['campus']:
    obstacles.append(sh.LineString(path['p']).buffer(1.65))
for path in world['roads'] + world['sidewalks']:
    if len(path['p']) > 1 and any(abs(x-ox)<300 and abs(z-oz)<300 for x,z in path['p']):
        obstacles.append(affine_transform(sh.LineString(path['p']),local).buffer(path['w']/2+.55))
clear = area.difference(sh.union_all(obstacles))
present = affine_transform(sh.MultiPoint(world['trees']), local)
sh.prepare(clear)
out['trees'] = []
for row in source:
    if row['type']!='node' or row.get('tags',{}).get('natural')!='tree':
        continue
    p = affine_transform(sh.Point(nodes[row['id']]),local)
    if clear.contains(p) and not sh.dwithin(p, present, 2.5):
        out['trees'].append(dict(node=row['id'],v=row['version'],p=coords(p.coords)[0]))

(root/'src/data/halls.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
