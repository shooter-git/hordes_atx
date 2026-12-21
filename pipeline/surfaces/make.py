"""Draws every tiling surface the streets share, from nothing but noise.

  python3 pipeline/surfaces/make.py <output directory>

asphalt  aged downtown paving, 3 m a side
turf     a Texas lawn in December: dormant Bermuda, some green, thin soil
weather  four separate masks for walls, walks, roads and roofs, 4 m a side:
         R fine mineral grain, G broad mottling, B rain streaks (up is +v),
         A nearness to a crack
leaves   2 x 2 sprays: live oak, cedar elm, crape myrtle, litter

No photograph, scan or third-party texture goes in. Everything wraps.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
N = 1024


def noise(seed, beta, lo=1, hi=N, ax=1.0, ay=1.0, n=N):
    """Periodic noise with a power-law spectrum between two frequencies."""
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    v, u = np.meshgrid(np.fft.fftfreq(n) * n * ay, np.fft.fftfreq(n) * n * ax, indexing='ij')
    r = np.hypot(u, v)
    r[0, 0] = 1
    k = r ** (-beta) * (r >= lo) * np.exp(-((r / hi) ** 2))
    k[0, 0] = 0
    a = np.fft.ifft2(f * k).real
    return (a - a.mean()) / a.std()


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, s):
    return nd.gaussian_filter(a, s, mode='wrap')


def normal(h, strength):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    n = np.dstack([-dx, dy, np.ones_like(h)])  # OpenGL: green is up
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def cells(seed, count, spread=0.5):
    """Nearest stone, its distance as a share of its radius, and an id."""
    rng = np.random.default_rng(seed)
    g = int(np.sqrt(count))
    p = (np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2) + 0.5 + rng.uniform(-spread, spread, (g * g, 2))) * N / g
    tree = cKDTree(p % N, boxsize=N)
    y, x = np.mgrid[0:N, 0:N]
    d, i = tree.query(np.stack([x.ravel(), y.ravel()], 1), k=2)
    return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), i[:, 0].reshape(N, N), g * g


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def linear(rgb):
    a = np.asarray(rgb, float) / 255
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def save(name, a, mode='RGB'):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), mode).save(out / f'{name}.png')
    print(name, a.shape, a.reshape(-1, a.shape[2]).mean(0).round(3))


def asphalt():
    d, e, i, n = cells(3, 215**2)
    d2, e2, i2, n2 = cells(4, 340**2)
    rng = np.random.default_rng(5)
    big = rng.random(n)
    # Larger limestone and river-gravel chips stand in a finer sandy binder.
    chip = step(0.2, 1.2, (e - d)) * (big[i] > 0.6)
    fine = step(0.1, 1.2, (e2 - d2))
    worn = noise(8, 1.6, 1, 60)
    h = 0.75 * chip * (0.7 + 0.5 * big[i]) + 0.32 * fine + 0.12 * worn
    tones = linear([[128, 124, 117], [150, 143, 130], [112, 111, 110], [96, 95, 96], [163, 154, 139], [120, 112, 102]])
    kind = rng.integers(0, len(tones), n)
    stone = tones[kind[i]] * (0.74 + 0.3 * rng.random(n)[i])[..., None]
    grit = linear([96, 94, 91]) * (0.72 + 0.56 * rng.random(n2)[i2])[..., None]
    c = grit * (1 - chip[..., None]) + stone * chip[..., None]
    pits = step(0.9, 1.9, noise(9, 0.4, 30, 260))
    c *= (1 - 0.5 * pits)[..., None]
    # Hairline crazing only. Long cracks are drawn in world space, so that
    # the same one doesn't come round every three metres.
    ridge = np.abs(noise(11, 1.5, 3, 90))
    hair = (1 - step(0.0, 0.035, ridge)) * step(0.35, 1.2, noise(12, 2, 1, 6))
    c *= (1 - 0.42 * hair)[..., None]
    c *= (1 + 0.075 * worn)[..., None]
    c *= 0.158 / c.mean()
    save('asphalt_diff', srgb(c))
    save('asphalt_nor', normal(blur(h - 0.7 * pits - 0.9 * hair, 0.6), 1.05) * 0.5 + 0.5)


def turf():
    rng = np.random.default_rng(21)
    thin = noise(22, 1.8, 2, 40)
    soil = linear([134, 117, 92]) * (1 + 0.22 * noise(23, 0.8, 8, 300))[..., None]
    d, e, i, n = cells(24, 70**2)
    size = rng.random(n)
    pebble = (d < 1.4 + 3.2 * size[i]) * (size[i] > 0.8)
    soil = np.where(pebble[..., None], linear([176, 166, 146]) * (0.7 + 0.5 * rng.random(n)[i])[..., None], soil)
    ss = 2
    im = Image.fromarray((srgb(soil) * 255).astype(np.uint8)).resize((N * ss, N * ss), Image.BICUBIC)
    hm = Image.new('L', im.size, 40)
    dr, dh = ImageDraw.Draw(im), ImageDraw.Draw(hm)
    straw = [(178, 160, 113), (164, 146, 98), (190, 174, 130), (150, 134, 92)]
    green = [(96, 107, 56), (110, 120, 66), (84, 96, 52), (124, 130, 76)]
    brown = [(112, 94, 66), (98, 82, 58)]
    grow = noise(25, 1.7, 1, 24)
    total = 135000
    for k in range(total):
        x, y = rng.uniform(0, N, 2)
        t = thin[int(y), int(x)]
        if t < -1.0 and rng.random() < 0.8:
            continue
        g = grow[int(y), int(x)]
        r = rng.random()
        pal = brown if r < 0.13 else green if r < 0.42 + 0.2 * g else straw
        f = 0.55 + 0.55 * k / total + 0.14 * rng.standard_normal()
        c = tuple(int(min(255, v * f)) for v in pal[rng.integers(len(pal))])
        a = rng.uniform(0, 2 * np.pi)
        L = rng.uniform(4, 10)
        bend = rng.uniform(-0.7, 0.7)
        dx, dy = np.cos(a) * L, np.sin(a) * L
        ex, ey = np.cos(a + bend) * L * 0.8, np.sin(a + bend) * L * 0.8
        for ox in (0, -N) if x > N - 20 else (0, N) if x < 20 else (0,):
            for oy in (0, -N) if y > N - 20 else (0, N) if y < 20 else (0,):
                q = [((x + ox) * ss, (y + oy) * ss), ((x + ox + dx) * ss, (y + oy + dy) * ss), ((x + ox + dx + ex) * ss, (y + oy + dy + ey) * ss)]
                dr.line(q, fill=c, width=2)
                dh.line(q, fill=int(70 + 180 * k / total), width=2)
    c = linear(np.asarray(im.resize((N, N), Image.LANCZOS)))
    c *= 0.17 / c.mean()
    save('turf_diff', srgb(c))
    h = np.asarray(hm.resize((N, N), Image.LANCZOS)) / 255
    small = normal(blur(h, 0.8), 1.5) * 0.5 + 0.5
    save('turf_nor', np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)) / 255)


def weather():
    d, e, i, n = cells(31, 190**2)
    rng = np.random.default_rng(32)
    grain = 0.5 + 0.13 * noise(33, 0.55, 20, 420) + 0.2 * (rng.random(n)[i] - 0.5)
    pit = step(1.5, 2.3, noise(34, 0.5, 40, 200))
    grain -= 0.3 * pit
    blotch = 0.5 + 0.16 * noise(35, 1.25, 2, 120)
    edge = np.abs(noise(36, 2.0, 1, 12))
    blotch -= 0.12 * (1 - step(0.0, 0.12, edge)) * step(0, 1, noise(37, 2, 1, 5))
    a = noise(38, 0.75, 2, 260, 1, 26)
    b = noise(39, 1.0, 1, 60, 1, 14)
    streak = step(0.35, 2.3, a * 0.75 + b * 0.8)
    save('weather', np.dstack([grain, blotch, streak, cracks()]), 'RGBA')


def cracks():
    """Wandering splits that fork, as nearness: 1 on the crack, 0 by 14 px."""
    rng = np.random.default_rng(51)
    line = np.zeros((N, N), bool)

    def walk(x, y, a, left, depth):
        # Holds its course overall and kinks from stone to stone on the way.
        drift = kink = 0.0
        while left > 0:
            drift = 0.992 * drift + rng.normal(0, 0.045)
            kink = 0.85 * kink + rng.normal(0, 0.28)
            b = a + drift + kink
            x, y = x + np.cos(b) * 0.7, y + np.sin(b) * 0.7
            line[int(y) % N, int(x) % N] = True
            left -= 0.7
            if depth and rng.random() < 0.0026:
                walk(x, y, b + rng.choice([-1, 1]) * rng.uniform(0.5, 1.3), rng.uniform(40, 320), depth - 1)

    for _ in range(5):
        walk(*rng.uniform(0, N, 2), rng.uniform(0, 2 * np.pi), rng.uniform(420, 1100), 2)
    tiled = np.pad(line, 20, mode='wrap')
    d = nd.distance_transform_edt(~tiled)[20:-20, 20:-20]
    return np.clip(1 - d / 14, 0, 1)


def leaf(kind, rng, L):
    """Half-outlines along the midrib, in units of the leaf's length."""
    t = np.linspace(0, 1, 9)
    w = {
        'oak': 0.2 * np.sin(np.pi * t**0.85) ** 0.8,
        'elm': 0.25 * np.sin(np.pi * t**0.75) ** 0.85,
        'myrtle': 0.24 * np.sin(np.pi * t**0.9) ** 0.7,
    }[kind]
    return t * L, w * L * rng.uniform(0.8, 1.15)


def spray(kind, seed, size=512, ss=4):
    rng = np.random.default_rng(seed)
    S = size * ss
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    c = S / 2
    style = {
        # leaf length px, leaves a twig, side twigs, palette, bark
        'oak': (15, 19, 11, [(74, 92, 44), (88, 104, 52), (62, 80, 40), (102, 114, 60), (112, 116, 72)], (92, 82, 70)),
        'elm': (13, 17, 10, [(128, 132, 58), (146, 142, 62), (112, 122, 54), (168, 150, 66), (100, 112, 52)], (104, 92, 78)),
        'myrtle': (16, 11, 8, [(136, 92, 48), (152, 104, 52), (118, 78, 44), (112, 108, 56), (164, 116, 62)], (142, 124, 104)),
    }[kind]
    L0, per, sides, pal, bark = style

    def draw_leaf(x, y, a, depth):
        L = L0 * ss * rng.uniform(0.7, 1.15)
        t, w = leaf(kind, rng, L)
        fore = rng.uniform(0.45, 1)  # turned from the eye
        ca, sa = np.cos(a), np.sin(a)
        up = [(x + ca * p - sa * q * fore, y + sa * p + ca * q * fore) for p, q in zip(t, w)]
        dn = [(x + ca * p + sa * q * fore, y + sa * p - ca * q * fore) for p, q in zip(t, w)]
        if min(min(p) for p in up + dn) < 5 * ss or max(max(p) for p in up + dn) > S - 5 * ss:
            return
        base = np.array(pal[rng.integers(len(pal))], float) * depth * rng.uniform(0.82, 1.18)
        side = 1.13 if sa < 0 else 0.9
        dr.polygon(up + dn[::-1], fill=(*np.clip(base * side, 0, 255).astype(int), 255))
        dr.polygon(up + [(x, y)], fill=(*np.clip(base * (2 - side) * 0.94, 0, 255).astype(int), 255))
        dr.line([(x, y), (x + ca * L * 0.9, y + sa * L * 0.9)], fill=(*np.clip(base * 1.25 + 8, 0, 255).astype(int), 255), width=max(1, ss // 2))

    shoots = []
    count = {'oak': 36, 'elm': 29, 'myrtle': 24}[kind]
    for j in range(count):
        a = j * 2.39996 + rng.uniform(-0.2, 0.2)
        r = S * 0.44 * np.sqrt((j + 1.5) / (count + 1))
        shoots.append((r, a))
    for order, (r, a) in enumerate(sorted(shoots, key=lambda s: -s[0])):
        depth = 0.5 + 0.56 * order / len(shoots)
        x0, y0 = c + 0.1 * r * np.cos(a), c + 0.1 * r * np.sin(a)
        bend = rng.uniform(-0.5, 0.5)
        pts = [(x0 + r * t * np.cos(a + bend * t), y0 + r * t * np.sin(a + bend * t) * 0.92) for t in np.linspace(0, 1, 9)]
        dr.line(pts, fill=(*[int(v * depth) for v in bark], 255), width=int(1.7 * ss))
        for k in range(sides):
            t = 0.18 + 0.82 * (k + rng.random() * 0.6) / sides
            p = pts[min(8, int(t * 8))]
            b = a + bend * t + (1 if k % 2 else -1) * rng.uniform(0.35, 1.1)
            m = S * rng.uniform(0.055, 0.1)
            q = (p[0] + m * np.cos(b), p[1] + m * np.sin(b))
            dr.line([p, q], fill=(*[int(v * depth) for v in bark], 255), width=ss)
            for n in range(per):
                s = rng.uniform(0.1, 1.15)
                draw_leaf(p[0] + (q[0] - p[0]) * s + rng.normal(0, 3 * ss), p[1] + (q[1] - p[1]) * s + rng.normal(0, 3 * ss), b + rng.normal(0, 0.95), depth * rng.uniform(0.85, 1.15))
    return finish(im, size)


def litter(size=512, ss=4):
    """Fallen leaves, a few twigs, flat paper and a crushed cup, seen from above."""
    rng = np.random.default_rng(77)
    S = size * ss
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dr = ImageDraw.Draw(im)
    pal = [(150, 116, 66), (128, 92, 52), (168, 136, 78), (104, 78, 50), (140, 126, 70), (172, 110, 58)]
    for k in range(820):
        # Thickest along the middle: a drift the wind left.
        x = rng.uniform(0.04, 0.96) * S
        y = S * np.clip(0.5 + rng.normal(0, 0.16), 0.05, 0.95)
        L = ss * rng.uniform(9, 19)
        a = rng.uniform(0, 2 * np.pi)
        t, w = leaf('oak' if k % 3 else 'elm', rng, L)
        f = rng.uniform(0.5, 1)
        col = np.array(pal[rng.integers(len(pal))]) * rng.uniform(0.7, 1.15)
        up = [(x + np.cos(a) * p - np.sin(a) * q * f, y + np.sin(a) * p + np.cos(a) * q * f) for p, q in zip(t, w)]
        dn = [(x + np.cos(a) * p + np.sin(a) * q * f, y + np.sin(a) * p - np.cos(a) * q * f) for p, q in zip(t, w)]
        dr.polygon(up + dn[::-1], fill=(*np.clip(col, 0, 255).astype(int), 255))
        dr.line([up[0], up[-1]], fill=(*np.clip(col * 0.7, 0, 255).astype(int), 255), width=ss // 2)
    for _ in range(16):
        x, y = rng.uniform(0.1, 0.9) * S, S * np.clip(0.5 + rng.normal(0, 0.14), 0.1, 0.9)
        a, L = rng.uniform(0, np.pi), rng.uniform(16, 44) * ss
        dr.line([(x, y), (x + np.cos(a) * L, y + np.sin(a) * L)], fill=(88, 72, 54, 255), width=int(1.4 * ss))
    return finish(im, size)


def finish(im, size):
    """Shrink, then carry the leaf colours out under the empty texels."""
    im = im.resize((size, size), Image.LANCZOS)
    a = np.asarray(im).astype(float) / 255
    al = a[..., 3]
    solid = al > 0.6
    near = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = a[..., :3][near[0], near[1]]
    return np.dstack([rgb, al])


def leaves():
    top = np.hstack([spray('oak', 41), spray('elm', 42)])
    low = np.hstack([spray('myrtle', 43), litter()])
    save('leaves', np.vstack([top, low]), 'RGBA')


for f in sys.argv[2:] or ['asphalt', 'turf', 'weather', 'leaves']:
    globals()[f]()
