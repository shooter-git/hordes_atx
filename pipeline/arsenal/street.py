"""What stands in the street for the taking: the ammunition cache.

Ground at y 0. `shell` is the open crate, `load` its lid with two cans on it,
`open` the lid thrown back when it has been emptied.
"""
from craft import *

drab, pale, wood = 0x4a5236, 0xc9b56a, 0x8d7350


def painted(seed):
    """Brushed paint, gone where boots and rope have rubbed it."""
    def f(x, y, z):
        t = grain(x, y, z, .03, seed)
        return mix(mix(drab, 0x3d452d, n3(x, y, z, .012, seed)), wood, step(.60, .74, t))
    return f


def board(x, y, z, w, h, d, seed, grain_='x'):
    s = tint(block(drab, 'timber', x, y, z, w, h, d, 1.6, 1), painted(seed)) if not low() else block(drab, 'timber', x, y, z, w, h, d, 0)
    s.grain = grain_
    s.fine = 40
    return s


def lid(seed=9):
    for k in range(3):
        board(0, 0, -139 + k * 139, 622, 18, 136, seed + k)
    for x in (-215, 215):
        board(x, 15, 0, 52, 14, 404, seed + 5 + (x > 0), 'z')


def can(x, seed):
    """A steel can: ribbed sides, a hinged lid, a latch and a folded handle."""
    c = 0x515c38
    w, d, y0, y1 = 70, 140, 0, 178
    with at(x, 354, 4, ry=.05 * seed):
        plate(c, 'enamel', [(-w, -d), (w, -d), (w, d), (-w, d)], y0, y1, 5, 'y', segments=2)
        plate(0x465030, 'enamel', [(-w - 3, -d - 3), (w + 3, -d - 3), (w + 3, d + 3), (-w - 3, d + 3)], y1 - 14, y1 + 9, 4, 'y', segments=2)
        sweep(0x2f3330, 'steel', curve([(0, y1 + 8, -62), (0, y1 + 15, -56), (0, y1 + 16, 0), (0, y1 + 15, 56), (0, y1 + 8, 62)], 3), 3.6, 6 if low() else 9)
        if low():
            return
        for s in (-1, 1):
            plate(c, 'enamel', [(-112, 26), (112, 26), (112, 132), (-112, 132)], *sorted((s * (w - 1), s * (w + 1.8))), 1.6)
            print_(pale, '168 CART', s * (w + 1.9), 92, 0, 19, s, 'paint')
            print_(pale, 'BALL', s * (w + 1.9), 60, 0, 19, s, 'paint')
            lathe(0x3a3f3a, 'steel', [(-24, 3.6), (24, 3.6)], 'x', 10, y=y1 - 12, z=-d - 3)
        plate(0x3a3f3a, 'steel', [(-20, y1 - 74), (20, y1 - 74), (20, y1 + 2), (13, y1 + 10), (-13, y1 + 10), (-20, y1 + 2)], d + 1, d + 7, 1.4, 'z')
        lathe(0x6b706a, 'steel', [(-17, 4.4), (17, 4.4)], 'x', 10, y=y1 - 66, z=d + 9)


def ammo_cache():
    with dusty(lambda x, y, z: .55 * step(90, 0, y)):
        for s in (-1, 1):
            for k in range(3):
                board(0, 58 + k * 100, s * 199, 584, 97, 18, 20 + k + 3 * (s > 0))
                board(s * 300, 58 + k * 100, 0, 18, 97, 380, 30 + k + 3 * (s > 0), 'z')
            for x in (-215, 215):
                board(x, 159, s * 215, 52, 302, 14, 40 + s, 'y')
        board(0, 14, 0, 580, 16, 380, 50)
        for s in (-1, 1):
            # A cleat and a rope handle at each end.
            board(s * 316, 226, 0, 16, 44, 236, 60 + s, 'z')
            sweep(0xa58f64, 'cloth', curve([(s * 324, 226, -72), (s * 334, 196, -64), (s * 339, 170, -30), (s * 340, 166, 0), (s * 339, 170, 30), (s * 334, 196, 64), (s * 324, 226, 72)], 3), 6.5, 6 if low() else 9)
            if low():
                continue
            for x in (-215, 215):
                for y in (40, 78, 140, 178, 240, 278):
                    lathe(0x6e675a, 'galvanised', [(222, 4.6), (223, 4.4), (223.6, 2)][::1] if s > 0 else [(-223.6, 2), (-223, 4.4), (-222, 4.6)], 'z', 8, x=x + (12 if y % 76 else -12), y=y)
            with at(0, 0, 0, ry=pi / 2 * (1 - s)):
                for t, y, h in (('AMMUNITION', 206, 34), ('SMALL ARMS', 122, 24)):
                    flat(print_(pale, t, 0, y, 208.4, h, 1, 'paint', axis='z'))
        # Straw and a dark floor inside.
        flat(block(0x6f6040, 'cloth', 0, 40, 0, 560, 30, 370, 0))
    with layer('load'):
        with at(0, 320, 0):
            lid()
        can(-150, 1)
        can(146, -2)
    with layer('open'):
        with at(0, 306, -214, rx=-1.95):
            with at(0, 0, 206):
                lid(70)


items = {'Ammo cache': ammo_cache}
