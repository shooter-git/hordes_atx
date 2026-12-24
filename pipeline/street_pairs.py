"""Set open street photographs beside the game, seen from the same spot.

    python pipeline/street_pairs.py K8 J9        choose and fetch, print the survey's places
    node bench/survey.mjs <dist> <shots> High --size=960x720 $(cat raw/real-austin/photos/K8/places.txt)
    python pipeline/street_pairs.py --sheet K8 <shots>

For each block front in a square it takes the best photograph from the last
year, and none from before any building work there: an old picture is no
reference. Pictures, credits and sheets stay in raw/real-austin/photos: they
are for looking at, and nothing in the game is made from them. See
street_photos.py, which finds out where the photographs are.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen
import json
import math
import sys
import time

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.spatial import cKDTree

from street_photos import faces, kept, last_change, today

fields = 'id,captured_at,creator,thumb_1024_url,camera_parameters,camera_type,width,height,computed_rotation,quality_score'


def ask(photo, token):
    url = f'https://graph.mapillary.com/{photo}?fields={fields}'
    with urlopen(Request(url, headers={'User-Agent': 'open-data-reader', 'Authorization': 'OAuth ' + token}), timeout=60) as r:
        return json.load(r)


def choose(square):
    rows = [(k, *v) for k, v in json.loads(kept.read_bytes()).items() if v[2] is not None and not v[4]]
    where, look = np.array([r[1:3] for r in rows]), np.radians([r[3] for r in rows])
    look = np.c_[np.sin(look), -np.cos(look)]
    day = np.array([r[4] / 86400 for r in rows])
    last = last_change()
    tree = cKDTree(where)
    for i, road, line, out, points in faces():
        middle = line.interpolate(.5, normalized=True)
        if chr(65 + int((middle.x + 3150) // 300)) + str(int((middle.y + 1650) // 300) + 1) != square:
            continue
        best = None
        for p, n in zip(points, out):
            near = np.array(tree.query_ball_point(p, 32), int)
            if not len(near):
                continue
            to = p - where[near]
            far = np.linalg.norm(to, axis=1)
            to /= np.maximum(far, .1)[:, None]
            turn, face = (to * look[near]).sum(1), to @ n
            good = (far > 6) & (face > .3) & (turn > .82) & (day[near] > max(today() - 366, last(p, n)))
            if good.any():
                score = np.where(good, face + turn, -9)
                k = int(score.argmax())
                if best is None or score[k] > best[0]:
                    best = float(score[k]), rows[near[k]]
        if best:
            yield road, middle, out[len(out) // 2], best[1]


def fetch(square):
    token = (Path.home() / '.config/hordes-atx/mapillary-token').read_text().strip()
    folder = kept.parent / square
    folder.mkdir(parents=True, exist_ok=True)
    chosen = {}
    for road, middle, n, photo in choose(square):
        facing = ('north' if n[1] > 0 else 'south') if abs(n[1]) > abs(n[0]) else ('west' if n[0] > 0 else 'east')
        chosen.setdefault(photo[0], (road.get('name', ''), facing, middle, photo))

    def one(item):
        k, (name, facing, middle, photo) = item
        path = folder / f'{k}.json'
        if not path.exists():
            path.write_text(json.dumps(ask(k, token)))
        about = json.loads(path.read_bytes())
        picture = folder / f'{k}.jpg'
        if not picture.exists():
            with urlopen(Request(about['thumb_1024_url'], headers={'User-Agent': 'open-data-reader'}), timeout=60) as r:
                picture.write_bytes(r.read())
        w, h = about.get('width') or 4, about.get('height') or 3
        focal = (about.get('camera_parameters') or [.85])[0] or .85
        fov = min(80, math.degrees(2 * math.atan(h / max(w, h) / 2 / focal)))
        return dict(id=k, street=name, front=facing, x=photo[1], z=photo[2], yaw=round(photo[3], 1), fov=round(fov, 1),
                    date=time.strftime('%Y-%m-%d', time.gmtime(photo[4])), author=photo[6])

    with ThreadPoolExecutor(3) as pool:
        rows = sorted(pool.map(one, chosen.items()), key=lambda r: (r['street'], r['z'], r['x']))
    for n, r in enumerate(rows):
        r['name'] = f'{square}-{n + 1:02d}'
    (folder / 'pairs.json').write_text(json.dumps(rows, indent=1))
    (folder / 'places.txt').write_text(' '.join(f"--at={r['name']}:{r['x']},{r['z']},{r['yaw']},2.2,0,{r['fov']}" for r in rows) + '\n')
    print(square, len(rows), 'fronts', rows[0]['date'] if rows else '')


def sheet(square, shots):
    folder, font = kept.parent / square, ImageFont.load_default(18)
    rows = json.loads((folder / 'pairs.json').read_bytes())
    # Nothing can be judged from a picture taken at night.
    rows = [r for r in rows if np.asarray(Image.open(folder / f"{r['id']}.jpg").convert('L')).mean() > 60]
    for part in range(0, len(rows), 6):
        some = rows[part:part + 6]
        page = Image.new('RGB', (1650, 440 * ((len(some) + 1) // 2)), (20, 20, 22))
        draw = ImageDraw.Draw(page)
        for k, r in enumerate(some):
            x, y = k % 2 * 830, k // 2 * 440
            draw.text((x + 6, y + 4), f"{r['name']}  {r['street']}, front facing {r['front']}  photo {r['date']}", fill='white', font=font)
            for j, path in enumerate((folder / f"{r['id']}.jpg", Path(shots) / f"{r['name']}.jpg")):
                picture = Image.open(path).convert('RGB')
                picture.thumbnail((405, 405))
                page.paste(picture, (x + j * 410, y + 30))
        page.save(folder / f'sheet-{part // 6 + 1}.jpg', quality=88)
    print(square, 'sheets', math.ceil(len(rows) / 6))


if __name__ == '__main__':
    if sys.argv[1] == '--sheet':
        sheet(sys.argv[2], sys.argv[3])
    else:
        for name in sys.argv[1:]:
            fetch(name)
