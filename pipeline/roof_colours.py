"""Read the colour of every roof from the City's aerial of January 2025.

  python pipeline/roof_colours.py --raw raw/real-austin/roofs [--sheet out.jpg]

Writes src/data/roofColours.json: one letter for each building of world.json
in its order ("roofs"), and one for each level of a building whose levels differ
("levels"); "." where the photograph cannot tell. The aerial (public domain)
is fetched by hand in squares of 600 m, a<x>_<z>.jpg, and stays out of the
repository.
"""
import argparse, json, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
from shapely.geometry import Polygon
from skimage import measure

# The shades fall into these groups by themselves (k-means over the medians of
# 2,900 roofs); the rarer ones at the end were added by eye.
KINDS = {  # letter: (name, colour it has in the photograph, sRGB)
    'k': ('near black', (52, 53, 62)), 'd': ('dark grey', (83, 83, 90)), 'c': ('dark warm grey', (94, 89, 87)), 'g': ('grey', (102, 100, 105)),
    'h': ('blue grey', (114, 118, 129)), 'i': ('middle grey', (132, 131, 136)), 'l': ('light grey', (157, 155, 157)), 'p': ('pale grey', (183, 181, 179)),
    'w': ('white membrane', (214, 212, 208)), 't': ('gravel', (118, 109, 103)), 's': ('light gravel', (147, 140, 131)), 'y': ('sand', (186, 172, 154)),
    'b': ('brown', (110, 92, 83)), 'x': ('old clay tile', (94, 70, 64)), 'o': ('clay tile', (122, 81, 72)), 'r': ('bright clay tile', (156, 98, 76)),
    'm': ('red metal', (188, 92, 84)), 'n': ('green', (78, 102, 96)), 'u': ('blue', (108, 126, 152)),
}
def lab(rgb):
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    m = c @ np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]) / np.array([.9505, 1, 1.089])
    f = np.where(m > .008856, np.cbrt(m), 7.787 * m + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

# Roofs as dark as shade, told apart by eye in the same photograph, and the flat
# roof of the Main Building, whose tile is drawn apart.
HAND = {'526807': 'k', '624111': 'k', '624236': 'k', '720180': 'l'}
# What looks like a second material here is the shadow of a canopy, a lawn and a bank of machines.
WHOLE = {'506704', '683590', '683551'}
# The kinds that count as one material when a roof has two.
GROUPS = ['wp', 'lis', 'ght', 'dckb', 'xorm', 'n', 'u', 'y']

def main():
    a = argparse.ArgumentParser(); a.add_argument('--raw', required=True); a.add_argument('--sheet'); a.add_argument('--ids'); o = a.parse_args()
    S, N = 600, 1500
    k = N / S
    world = json.load(open('public/data/world.json'))
    now = json.load(open('src/data/buildingsNow.json'))
    rows = {**json.load(open('src/data/uptown.json')), **json.load(open('src/data/eastAvenue.json'))['rows'], **now['rows']}
    tiles = {}
    def tile(i, j):
        if (i, j) not in tiles:
            f = f'{o.raw}/a{i * S}_{j * S}.jpg'
            tiles[i, j] = np.asarray(Image.open(f).convert('RGB')) if os.path.exists(f) else None
        return tiles[i, j]
    names, target = list(KINDS), lab([v[1] for v in KINDS.values()])
    weight = np.array([.55, 1.35, 1.35])
    near = np.exp(-(((target[:, None] - target[None]) * weight) ** 2).sum(-1) / 2 / 6 ** 2)
    def read(p, holes=(), only=None):
        """The colour most of an outline has, without the parts in holes; within the rings of only."""
        xs, zs = [q[0] for q in p], [q[1] for q in p]
        x0, z0, x1, z1 = min(xs) - 1, min(zs) - 1, max(xs) + 1, max(zs) + 1
        w, h = int((x1 - x0) * k) + 1, int((z1 - z0) * k) + 1
        img = np.zeros((h, w, 3), np.uint8); seen = np.zeros((h, w), bool)
        for i in range(int(x0 // S), int(x1 // S) + 1):
            for j in range(int(z0 // S), int(z1 // S) + 1):
                t = tile(i, j)
                if t is None: return None
                ax, az = round((i * S - x0) * k), round((j * S - z0) * k)
                l, u, r, d = max(0, ax), max(0, az), min(w, ax + N), min(h, az + N)
                if r > l and d > u: img[u:d, l:r] = t[u - az:d - az, l - ax:r - ax]; seen[u:d, l:r] = True
        def fill(rings, value, m):
            g = ImageDraw.Draw(m)
            for q in rings: g.polygon([((x - x0) * k, (z - z0) * k) for x, z in q], fill=value)
            return m
        m = fill([p], 255, Image.new('L', (w, h)))
        if only is not None: m = Image.fromarray(np.minimum(np.asarray(m), np.asarray(fill(only, 255, Image.new('L', (w, h))))))
        m = fill(holes, 0, m)
        inner = m
        for size in (7, 5, 3):  # Leave out the edge: walls lean in the photograph.
            inner = m.filter(ImageFilter.MinFilter(size))
            if (np.asarray(inner) > 0).sum() > 60: break
        px = img[(np.asarray(inner) > 0) & seen]
        if len(px) < 25: return None
        v = lab(px)
        # Deep shadow is dark and blue; trees are green and mottled.
        shade = (v[:, 0] < 27) & (v[:, 2] < -3)
        tree = (v[:, 1] < -1.5) & (v[:, 2] > 5) & (v[:, 0] < 50)
        good = v[~shade & ~tree]
        if len(good) < max(25, .22 * len(v)): return None
        d = (((good[:, None] - target[None]) * weight) ** 2).sum(-1)
        votes = np.bincount(d.argmin(1), minlength=len(names)) / len(good)
        s = near @ votes  # Neighbouring shades share a roof: count near ones in part.
        return names[int(s.argmax())], float(votes.max()), 1 - len(good) / len(v)
    def wing(w):
        x, z, l, b, a = w[:5]; c, s = np.cos(a), np.sin(a)
        return [(x + u * c - v * s, z + u * s + v * c) for u, v in ((-l, -b), (-l, b), (l, b), (l, -b))]
    mark = lambda r: r[0] if r else '.'
    def parts(p, row):
        """One letter for each flat level; for wings, the flat between them, each tower, then each wing."""
        if row.get('t'):
            rings = [(h, q or p) for h, q in row['t']]
            return ''.join(mark(read(q, [r for g, r in rings if g > h])) for h, q in rings)
        if row.get('r'):
            towers = [q for _, q in row.get('u', [])]
            wings = [wing(w) for w in row['r']]
            each = [read(p, towers + [q for q, v in zip(wings, row['r']) if v[6] > w[6] + .5], [wing(w)]) for w in row['r']]
            return mark(read(p, towers + wings)) + ''.join(mark(read(q)) for q in towers) + ''.join(map(mark, each))
        return ''
    def patches(p, row, whole):
        """Broad parts of a flat roof in another material than the rest: [letter, x, z, x, z, ...]."""
        if row and row.get('r'): return []
        rings = [(h, q or p) for h, q in row['t']] if row and row.get('t') else [(0, p)]
        found = []
        for h, q in rings:
            mine = Polygon(q).buffer(0)
            for g, r in rings:
                if g > h: mine = mine.difference(Polygon(r).buffer(0))
            if mine.area < 450: continue
            base = read(q, [r for g, r in rings if g > h])
            if not base: continue
            x0, z0, x1, z1 = mine.bounds; w, d = int((x1 - x0) * k) + 1, int((z1 - z0) * k) + 1
            img = np.zeros((d, w, 3), np.uint8)
            for i in range(int(x0 // S), int(x1 // S) + 1):
                for j in range(int(z0 // S), int(z1 // S) + 1):
                    t = tile(i, j)
                    if t is None: return found
                    ax, az = round((i * S - x0) * k), round((j * S - z0) * k)
                    l, u, r, b = max(0, ax), max(0, az), min(w, ax + N), min(d, az + N)
                    if r > l and b > u: img[u:b, l:r] = t[u - az:b - az, l - ax:r - ax]
            to = lambda g: [([((x - x0) * k, (z - z0) * k) for x, z in ring.coords]) for ring in [g.exterior, *g.interiors]]
            inside = np.zeros((d, w), bool)
            for g in getattr(mine.buffer(-1), 'geoms', [mine.buffer(-1)]):
                if g.is_empty: continue
                m = Image.new('L', (w, d)); D = ImageDraw.Draw(m); rs = to(g); D.polygon(rs[0], fill=1)
                for r in rs[1:]: D.polygon(r, fill=0)
                inside |= np.asarray(m) > 0
            v = lab(nd.median_filter(img, size=(7, 7, 1)))
            pool = (v[..., 1] < -6) & (v[..., 2] < -4) & (v[..., 0] > 38)
            shade = (v[..., 0] < 45) & (v[..., 2] < -3.5) | (v[..., 1] < -1.5) & (v[..., 2] > 5) & (v[..., 0] < 50)
            near_ = (((v[:, :, None] - target[None, None]) * weight) ** 2).sum(-1).argmin(-1)
            kind = np.array([next(i for i, g in enumerate(GROUPS) if c in g) for c in names])[near_]
            kind[shade] = -1; kind[pool] = 99; kind[~inside] = -2
            own = next(i for i, g in enumerate(GROUPS) if base[0] in g)
            for c in [*range(len(GROUPS)), 99]:
                if c == own: continue
                hit = kind == c
                r = 2 if c == 99 else 5
                disc = np.hypot(*np.ogrid[-r:r + 1, -r:r + 1]) <= r
                hit = nd.binary_opening(nd.binary_closing(hit, disc) & inside, disc)
                marks, n = nd.label(hit)
                for one in range(1, n + 1):
                    lines = measure.find_contours(np.pad(marks == one, 1).astype(float), .5)
                    g = max((Polygon([(x - .5, z - .5) for z, x in q]) for q in lines), key=lambda q: q.area).buffer(0)
                    least = 30 if c == 99 else max(70, .07 * mine.area)
                    if g.area / k ** 2 < least: continue
                    g = Polygon(max(getattr(g, 'geoms', [g]), key=lambda q: q.area).exterior)
                    box = g.minimum_rotated_rectangle
                    if g.area < .8 * box.area: continue  # Ragged ones look like stains.
                    g = box
                    px = v[hit & (np.asarray(paint(g, w, d)) > 0)]
                    if not len(px): continue
                    letter = 'a' if c == 99 else names[int((((np.median(px, 0) - target) * weight) ** 2).sum(-1).argmin())]
                    if letter != 'a' and np.hypot(*((np.median(px, 0) - target[names.index(base[0])]) * [.8, 1.2, 1.2])[:2]) < 11: continue
                    g = Polygon([(x / k + x0, z / k + z0) for x, z in g.exterior.coords]).buffer(0).intersection(mine.buffer(-.6))
                    for part in getattr(g, 'geoms', [g]):
                        if part.geom_type == 'Polygon' and part.area >= least * .8:
                            found.append([letter, round(h, 1), *(round(a, 1) for xz in Polygon(part.exterior).simplify(.7).exterior.coords[:-1] for a in xz)])
        return found
    def paint(g, w, d):
        m = Image.new('L', (w, d)); ImageDraw.Draw(m).polygon(list(g.exterior.coords), fill=1); return m
    # The whole of these is one concrete deck, whatever lies in shade.
    plain = set(re.findall(r'\b(\d+): all', open('src/roofDecks.ts').read())) | {'592310'}
    gone = set(now['gone']); out = []; seen = {}; levels = {}; spots = {}
    decks = set(re.findall(r'\b(\d+): (?:all|\[)', open('src/roofDecks.ts').read()))
    built = [(b['id'], now['outlines'].get(b['id'], b['p'])) for b in world['buildings']]
    for id, p in built:
        r = None if id in gone else (HAND[id], 1, 0) if id in HAND else read(p)
        out.append(mark(r)); seen[id] = r
        row = rows.get(id)
        if row and id not in gone:
            q = parts(p, row)
            if set(q) - {mark(r)} and id not in HAND and id not in plain: levels[id] = q
        if id not in gone and id not in HAND and id not in decks and id not in WHOLE:
            for q in patches(p, row, r): spots.setdefault(id, []).append(q)
    text = ''.join(out)
    print({KINDS[c][0] if c in KINDS else '?': text.count(c) for c in '.' + ''.join(names)}, len(levels), 'with levels')
    print(sum(map(len, spots.values())), 'patches on', len(spots))
    json.dump({'roofs': text, 'levels': levels, 'patches': spots}, open('src/data/roofColours.json', 'w'), separators=(',', ':'))
    if o.ids:
        for i in o.ids.split(','): print(i, seen.get(i), levels.get(i))
    if o.sheet:
        x0, z0 = map(int, o.sheet.split('@')[1].split('_'))
        im = Image.open(f'{o.raw}/a{x0}_{z0}.jpg').convert('RGB'); g = ImageDraw.Draw(im)
        def show(p, c):
            if c not in KINDS: return
            q = [((x - x0) * k, (z - z0) * k) for x, z in p]; g.line(q + q[:1], fill=(255, 255, 0), width=2)
            cx, cz = np.mean(q, 0); g.rectangle((cx - 13, cz - 13, cx + 13, cz + 13), fill=KINDS[c][1], outline=(255, 0, 255)); g.text((cx - 3, cz - 6), c, fill=(0, 0, 0) if c in 'wlspy' else (255, 255, 255))
        for id, p in built:
            if not (x0 < p[0][0] < x0 + S and z0 < p[0][1] < z0 + S) or id in gone: continue
            row = rows.get(id, {}); l = levels.get(id) or mark(seen[id]) * 99
            if row.get('t'): [show(q or p, l[i]) for i, (_, q) in enumerate(row['t'])]
            elif row.get('r'): show(p, l[0]); [show(wing(q), l[i + 1 + len(row.get('u', []))]) for i, q in enumerate(row['r'])]
            else: show(p, l[0])
            for c, _, *f in spots.get(id, []):
                q = [((f[i] - x0) * k, (f[i + 1] - z0) * k) for i in range(0, len(f), 2)]; g.line(q + q[:1], fill=(0, 255, 255), width=3); g.text(q[0], c, fill=(0, 255, 255))
        im.save(o.sheet.split('@')[0], quality=88)
main()
