"""Split two joined municipal roofs at the grade and height breaks in docs/eighth.md."""
import json
import math
from pathlib import Path
import shapely as sh
from shapely.geometry.polygon import orient

root = Path(__file__).resolve().parents[1]
s, c = math.sin(.306), math.cos(.306)
rect = sh.box


def plan(outline, east):
    remaining, parts = outline, []

    def add(name, area, y, base=None):
        for poly in sh.get_parts(area):
            if poly.area < 1e-6:
                continue
            assert not poly.interiors and poly.is_valid
            parts.append((name, base, y, orient(poly, -1)))

    def cut(name, boundary, y, base=None):
        nonlocal remaining
        area = remaining.intersection(boundary)
        remaining = remaining.difference(boundary)
        add(name, area, y, base)
        return area

    if east:
        # Canopies outboard of the shop line, including the cut corner.
        cut('shade', rect(-24, 512.82, -17.06, 519), 26.91, 26.56)
        cut('shade', rect(-24, 525.69, -17.13, 558), 26.56, 26.23)
        office = cut('823', sh.Polygon([(-24,465), (36,465), (36,492.85), (26,492.85),
                      (26,486), (6,486), (6,512.82), (-24,512.82)]), 85.48)
        add('plant', office.intersection(sh.Polygon([(18.9,477),(33.4,477),(33.4,492.85),
            (26,492.85),(26,486),(18.9,486)])), 93.4, 85.48)
        add('plant', rect(-10.2,491,3.9,505), 89.4, 85.48)
        cut('court', rect(6,486,18,500), 30.5)
        rear = cut('deck', rect(6,486,36,512.82), 34)
        add('plant', rear.intersection(rect(22,501,30,509)), 38.18, 34)
        add('plant', rect(6,505,9.8,512.82), 42, 34)
        cut('annex', rect(6,512.82,36,520.96), 40.65)
        cut('811', rect(-24,512.82,6,520.96), 37.5)
        # Narrow raised street wall, distinctly above the low rear.
        cut('809', rect(-24,520.96,-15.55,527.5), 31.0)
        cut('store', rect(-15.55,520.96,36,527.5), 27.8)
        cut('rear', rect(26.1,530,36,542), 36.1)
        cut('rear', rect(13.85,532.05,26.1,534.6), 36.06)
        cut('807', rect(-24,527.5,36,534.6), 32)
        cut('annex', rect(-9,534.6,23,542), 40.7)
        cut('805', rect(-24,534.6,36,542), 36)
        cut('801', rect(-24,542,-3.2,558), 37.92)
        cut('bremond', remaining, 37.4)
    else:
        # The alley continues beneath the office, with a clear opening to Ninth.
        passage = rect(-106.6,465,-101.1,508.4)
        def office(name, area, y):
            nonlocal remaining
            poly = remaining.intersection(area)
            remaining = remaining.difference(area)
            add(name, poly.difference(passage), y)
            add(name, poly.intersection(passage), y, 34)
            return poly

        main = office('tower', sh.Polygon([(-158,492),(-133,467),(-115,467),
                        (-88,492.85),(-88,508.4),(-107.65,508.4),(-107.65,509.65),(-158,509.65)]), 91.6)
        core = main.intersection(sh.Polygon([(-149,493),(-131,475),(-107,475),
                          (-88,492.85),(-88,509.65),(-149,509.65)]))
        add('core',core,95,91.6)
        cap = sh.union_all([rect(-136,486,-88,500.8),rect(-149,495,-142,509.65),
            rect(-149,505,-88,509.65),rect(-102,476,-88,509)])
        add('plant',core.intersection(cap),99.75,95)
        office('podium',rect(-160,466,-102,493),53.1)
        office('wing',sh.Polygon([(-102,465),(-96.7,465),(-68.6,493.1),
                                  (-68.6,519.5),(-102,519.5)]),74.17)
        hall = cut('hall', rect(-158,508.4,-122,554),44.1)
        add('crest',hall.intersection(rect(-150.2,545,-128.92,552)),46.6,44.1)
        add('plant',rect(-140.8,527,-136.6,535),46.6,44.1)
        cut('service',rect(-122,508.4,-105,554),34)
        cut('terrace',rect(-58,540.5,-50,556),29.3,28.74)
        cut('800',rect(-105,540.5,-58,556),29.3)
        back = cut('upper',rect(-105,526.55,-58.25,540.5),50.2)
        add('frame',back.intersection(rect(-64,526.55,-58.25,540.5)),53.2,50.2)
        cut('804',rect(-58.25,526.55,-50,540.5),38.1)
        add('gable',rect(-58.25,531.3,-53,534.8),40.8,38.1)
        atrium = cut('816',remaining,39.13)
        add('arch',atrium.intersection(rect(-64,510,-52,518)),42.9,39.13)
    assert remaining.is_empty
    assert sh.union_all([p for _, _, _, p in parts]).symmetric_difference(outline).area < .001
    return parts


def export(parts):
    def xy(u,v):
        return [round(c*u-s*v,4),round(c*v+s*u,4)]

    for name, base, top, poly in parts:
        # Node at adjacent party walls and suppress buried elevations. Keep the
        # inner reveals below suspended plates, including the service passage.
        panels = []
        ring = list(poly.exterior.coords)
        for a, b in zip(ring, ring[1:]):
            edge = sh.LineString([a,b])
            if edge.length < .001:
                continue
            nodes = {0,edge.length}
            for _, _, _, q in parts:
                for p in sh.get_coordinates(q):
                    if edge.distance(sh.Point(p)) < .00001:
                        nodes.add(edge.project(sh.Point(p)))
            nodes = sorted(nodes)
            for i,j in zip(nodes,nodes[1:]):
                if j-i < .001:
                    continue
                p = edge.interpolate((i+j)*.5)
                test = sh.Point(p.x-(b[1]-a[1])*.0001/edge.length,p.y+(b[0]-a[0])*.0001/edge.length)
                spans = [(base or 0,top)]
                for _, lo, hi, q in parts:
                    if q.contains(test):
                        spans = [(m,n) for l,h in spans for m,n in
                                 [(l,min(h,lo or 0)),(max(l,hi),h)] if n>m]
                for l,h in spans:
                    panels.append([xy(*edge.interpolate(i).coords[0]),xy(*edge.interpolate(j).coords[0]),l,h])
        yield [name,base,top,[xy(*p) for p in ring[:-1]],panels]


if __name__ == '__main__':
    world = json.loads((root/'public/data/world.json').read_bytes())
    data = {}
    for b in world['buildings']:
        if b['id'] in ('733229','655370'):
            outline = sh.Polygon([(c*x+s*z,c*z-s*x) for x,z in b['p']])
            data[b['id']] = list(export(plan(outline,b['id']=='655370')))
    (root/'src/data/eighth.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
