"""Things to throw: what they look like from outside, nothing more.

The gloves press on the surfaces listed in src/carry.ts; keep those radii.
"""
from craft import *

poses = {k: 'throw' for k in ('Molotov', 'Pipe bomb', 'Propane tank', 'Cinder block', 'Fireworks')}
closeups = {}


def molotov():
    glass = 0x4c6b34
    # Bottle: a pushed-up base, straight sides, soft shoulder and a ringed neck.
    outer = [(-30, 6), (-31.5, 24), (-34, 28), (-34, 31), (-32, 34.5), (-27, 36.4), (-10, 36.8), (40, 36.8), (92, 36.8), (108, 35.4), (122, 31), (136, 24), (148, 18.6), (162, 15.6), (185, 14.4), (206, 13.8),
             (207, 15.8), (209, 16.6), (215, 16.6), (217, 15.4), (218, 13.8), (229, 13.6), (231, 12.4), (231, 9.6)]
    lathe(glass, 'glass', outer, 'y', 36, smooth=.8)
    fill = [(-24, 5), (-27, 26), (-24, 32), (-18, 33.6), (60, 33.8), (74, 33.8), (74.2, 30), (74.2, 4)]
    lathe(0xa8742a, 'liquid', fill, 'y', 28, smooth=.8)
    label = 0xc9bb92
    if not low():
        r = 36.85
        torn = [(-46, -34), (46, -34), (47, 8), (44, 30), (33, 25), (27, 33), (14, 30), (6, 34), (-20, 33), (-46, 34)]
        tint(decal(label, 'paper', torn, r, 38, 0, .2), lambda x, y, z: mix(label, 0x7d6540, step(30, 0, y) + .4 * step(20, 36, abs(x))))
        frame_ = [(-41, -29), (41, -29), (41, -27.2), (-41, -27.2)]
        decal(0x5b1f19, 'paper', frame_, r, 38, 0, .3)
        curl(print_(0x5b1f19, 'HILL COUNTRY', 0, 0, 0, 7.4, axis='z', f='paper'), r, 52, 0, .34)
        curl(print_(0x2f2a22, 'RESERVE', 0, 0, 0, 11, axis='z', f='paper'), r, 36, 0, .34)
        curl(print_(0x2f2a22, 'AUSTIN TEXAS', 0, 0, 0, 4.4, axis='z', f='paper'), r, 20, 0, .34)
    # A strip of shirt stuffed in the neck, one tail up and one hanging.
    rag, wet = 0xb9ab8e, 0x6d5c3c

    def soaked(x, y, z):
        c = mix(rag, wet, step(262, 225, y))
        return mix(c, 0x15120f, step(30, 58, x) * step(232, 270, y))
    with dusty(spatter((20, 240, 0, 60, .4))):
        lobe = lambda a, u: 1 + .16 * sin(a * 3 + u * .06) + .09 * sin(a * 7 - u * .1)
        tint(lathe(rag, 'cloth', [(196, 8.6), (228, 9), (232, 11.6), (240, 13.4), (250, 12.4), (258, 9), (262, 3)], 'y', 30, shape=lobe, smooth=1.1), soaked)

        def tail(path, wide, seed):
            p = curve(path, 8)

            def f(u, v):
                k = u * (len(p) - 1)
                i = min(len(p) - 2, int(k))
                c = Vector(p[i]).lerp(Vector(p[i + 1]), k - i)
                w = wide * (.42 + .58 * step(0, .35, u)) * (1 - .12 * sin(9 * u + seed))
                fold_ = 5.2 * sin(v * 8.2 + seed + u * 1.8) * (.5 + .5 * u) + 2.2 * n3(u * 60, v * 60, seed, .06)
                return c.x + fold_ * .55, c.y + fold_ * .5, c.z + (v - .5) * 2 * w
            return f
        tint(sheet(rag, 'cloth', tail([(0, 244, 0), (12, 264, 0), (30, 276, 2), (48, 270, 4), (62, 252, 5)], 15, 1), 22, 12, 1.1, smooth=1.1, bevel=0), soaked)
        tint(sheet(rag, 'cloth', tail([(0, 246, 0), (-14, 254, 1), (-24, 240, 2), (-25, 214, 3), (-22, 184, 5), (-25, 160, 8)], 13, 4), 24, 12, 1.1, smooth=1.1, bevel=0), soaked)
        wrap(0x3a2a1c, 'cloth', 206, 226, lambda y: (15.6 if y > 206 else 14, 15.6 if y > 206 else 14), 3.4, 3.4, 1.1, 3)
    mark('wick', 58, 262, 5)
    with layer('accent'):
        # Tongues of flame at the charred end; the effects add light and smoke.
        def fire(x, y, z):
            k = step(250, 312, y)
            return mix(mix(0xffe9a8, 0xffa62e, step(0, .45, k)), 0xe04a10, step(.5, 1, k))
        for dx, dz, h, r in ((56, 6, 62, 8.4), (47, -4, 40, 6.4), (62, 13, 34, 5)) if not low() else ((56, 6, 62, 8.4),):
            rows = [(248, dx, dz, r * .3, r * .3)] + [(248 + h * t, dx - 9 * t * t + 3 * sin(5 * t + dx), dz + 3 * sin(4 * t), r * w, r * w) for t, w in ((.1, .8), (.25, 1), (.45, .78), (.65, .46), (.85, .2), (1, .03))]
            tint(stave(0xffb040, 'glow', rows, 12), fire)
closeups['Molotov'] = ((.12, .36, .42), (.01, .14, 0))


def pipe_bomb():
    zinc, caps = 0x8f9594, 0x7b8180
    lathe(zinc, 'galvanised', [(-24, 23.6), (146, 23.6)], 'y', 32)
    for s, y in ((1, 122), (-1, -2)):
        if not low():
            thread = []
            for k in range(6):
                q = y - s * (2 + k * 2.4)
                thread += [(q, 23.4), (q - s * .9, 24.3), (q - s * 1.8, 23.4)]
            lathe(0x6f7573, 'steel', thread[::-s] if s > 0 else thread, 'y', 32, smooth=.3)
        # A cast cap: a rolled band, straight skirt with lugs, shallow dome.
        prof = [(0, 24), (0, 30.4), (1.6, 32.6), (7, 32.8), (8.8, 31.2), (10, 30.4), (28, 29.8), (32, 28), (35, 22), (36.4, 12), (36.8, 2)]
        with dusty(spatter((0, y + s * 10, 0, 60, .35))):
            lathe(caps, 'cast', [(y + s * u, r) for u, r in prof][::s], 'y', 36, smooth=.4)
            if not low():
                for k in range(8):
                    a = tau * k / 8
                    with at(30.2 * cos(a), y + s * 19, 30.2 * sin(a), ry=-a):
                        block(caps, 'cast', 0, 0, 0, 3.2, 17, 5, 1.1, 2)
    # Tape, a second layer peeling at the end.
    wrap(0x8b8f90, 'cloth', 6, 114, lambda y: (23.7, 23.7), 21, 34, .55, 3)
    if not low():
        # A card label, stuck on by somebody careful.
        decal(0xc9bb92, 'paper', [(-13, -14), (14, -12), (12, 13), (-14, 11)], 24.6, 58, -.55, .2)
        curl(print_(0x7a1713, 'DO NOT', 0, 0, 0, 4.2, axis='z', f='paper'), 24.6, 62, -.55, .3)
        curl(print_(0x7a1713, 'DROP', 0, 0, 0, 5.4, axis='z', f='paper'), 24.6, 54, -.55, .3)
    lathe(0x3a3c3b, 'rubber', [(156, 6), (161, 5.4), (163, 3)], 'y', 14)
    fuse = curve([(0, 158, 0), (0, 172, 0), (4, 186, 2), (14, 194, 5), (24, 190, 9), (30, 196, 12), (31, 208, 12)], 5)
    sweep(0x35502c, 'cloth', fuse, 2.5, 8)
    mark('wick', 31, 209, 12)
    with layer('accent'):
        lathe(0xffb04a, 'glow', [(206, 1), (208, 3.2), (211, 3.4), (215, 2), (219, .3)], 'y', 10, x=31, z=12)
closeups['Pipe bomb'] = ((.12, .28, .34), (0, .07, 0))


def propane_tank():
    white, red = 0xd4d2c6, 0xa8261d
    R = 123
    chips = spatter((40, -130, 90, 90, .8), (-90, -110, 60, 70, .8), (-60, 170, 80, 40, .75), (90, 34, 85, 40, .75), (0, -140, -110, 120, .8))
    dirt = spatter((0, -135, 0, 150, .75), (0, 34, 120, 40, .3), (0, 190, 0, 90, .3))
    dome = lambda y0, s, h: [(y0 + s * h * sin(a), R * max(.02, cos(a)) ** .8) for a in (pi / 2 * k / 8 for k in range(9))]
    n = 56
    with dusty(dirt):
        low_, up = dome(-88, -1, 56)[::-1], dome(150, 1, 60)
        rubbed(lathe(white, 'enamel', low_ + [(-40, R), (8, R), (18, R), (24, R), (28, R)], 'y', n), chips)
        rubbed(lathe(white, 'enamel', [(39, R), (43, R), (50, R), (60, R), (90, R)] + up, 'y', n), chips)
        # The girth weld where the two halves meet.
        lathe(white, 'enamel', [(27, R), (30, R + .5), (32.5, R + .9), (35, R + .5), (39.5, R)], 'y', n, shape=None if low() else (lambda a, u: 1 + .002 * abs(sin(a * 58)) * (1 if 28 < u < 38 else 0)), smooth=.9)
        # Foot ring, rolled at the floor.
        rows = [(-172, 88), (-172, 92), (-169, 94), (-164, 91.4), (-128, 88.4), (-128, 85), (-164, 87)]
        rubbed(solid(white, 'enamel', [[(r * cos(tau * j / seg(48)), y, r * sin(tau * j / seg(48))) for j in range(seg(48))] for y, r in rows], closed=True), lambda x, y, z: .9)
        # Collar: a guard of rolled plate with two hand holes.
        cr = 71

        def arc(a0, a1, y0, y1):
            def f(u, v):
                a = a0 + (a1 - a0) * u
                y = y0 + (y1 - y0) * v
                r = cr + 5 * step(246, 216, y)
                return r * sin(a), y, r * cos(a)
            return f
        span = (.62, tau - .62)
        rubbed(sheet(white, 'enamel', arc(*span, 196, 226), 40, 3, 3, bevel=.8), lambda x, y, z: .5)
        for a, b in ((.62, 1.05), (2.3, 3.98), (5.23, tau - .62)):
            sheet(white, 'enamel', arc(a, b, 226, 268), max(4, int((b - a) * 7)), 3, 3, bevel=.8)
        rubbed(sheet(white, 'enamel', arc(*span, 268, 288), 40, 2, 3, bevel=.8), lambda x, y, z: .6)
        rim = [(cr * sin(a), 289, cr * cos(a)) for a in (span[0] + (span[1] - span[0]) * k / seg(44) for k in range(seg(44) + 1))]
        sweep(white, 'enamel', rim, 4.2, 10)
    # Valve: brass body, side outlet with its black nut, hand wheel.
    lathe(0xa8823c, 'brass', [(198, 21), (212, 21), (214, 15), (232, 14), (234, 17), (246, 17), (248, 10), (258, 9)], 'y', 24, limit=.4)
    lathe(0xa8823c, 'brass', [(8, 12), (34, 12), (36, 14)], 'z', 20, y=236)
    if not low():
        lathe(0x17181a, 'polymer', [(34, 17), (38, 19), (58, 19), (60, 17), (60, 12), (50, 11)], 'z', 28, y=236, shape=lambda a, u: 1 + .05 * cos(a * 10))
        lathe(0x8a8d8c, 'steel', [(-30, 7), (-14, 8)], 'z', 12, y=236)
    lathe(0x1b1c1e, 'polymer', [(257, 20), (259, 27), (264, 29), (269, 27.5), (271, 20), (270, 6)], 'y', 40, shape=lambda a, u: 1 + .1 * cos(a * 6))
    if not low():
        nut(0x8a8d8c, 0, 270, 0, 5, 4, 'y', 1)
        r = R + .05
        lab = lambda w, h: [(-w, -h), (w, -h), (w, h), (-w, h)]
        fade = lambda c: (lambda x, y, z: mix(c, 0xb9b3a0, .35 + .3 * step(60, 130, y)))
        tint(decal(red, 'paper', lab(76, 19), r, 112, 0, .2), fade(red))
        curl(print_(0xe4e0d2, 'PROPANE', 0, 0, 0, 23, axis='z', f='paper'), r, 112, 0, .32)
        decal(0xd8d4c4, 'paper', lab(76, 21), r, 71, 0, .2)
        curl(print_(0x24262a, 'FLAMMABLE GAS', 0, 0, 0, 9, axis='z', f='paper'), r, 81, .1, .32)
        for k, w in enumerate((52, 58, 44)):
            decal(0x55565a, 'paper', [(-w / 2, -.9), (w / 2, -.9), (w / 2, .9), (-w / 2, .9)], r, 70 - k * 6.4, .1, .32)
        dia = lambda q: [(0, -q), (q, 0), (0, q), (-q, 0)]
        decal(red, 'paper', dia(17), r, 71, -.44, .32)
        decal(0xe4e0d2, 'paper', dia(14.8), r, 71, -.44, .42)
        decal(red, 'paper', dia(13.6), r, 71, -.44, .52)
        # A small flame in the diamond.
        fl = [(-5, -6), (-6.4, -1), (-3.4, 1.6), (-3, 6), (.6, 9), (1.2, 3.4), (4, 4.6), (5.6, -1), (4, -6)]
        decal(0xe4e0d2, 'paper', fl, r, 70, -.44, .62)
    mark('valve', 0, 236, 40)
closeups['Propane tank'] = ((.3, .5, .55), (0, .14, 0))


def cinder_block():
    grey = 0x8f8d85
    y0, y1, hx, hz = -55, 85, 139, 71
    cy, h = (y0 + y1) / 2, y1 - y0
    skin = plate(grey, 'concrete', [(-hx, y0), (hx, y0), (hx, y1), (-hx, y1)], -hz, hz, 2.2, 'z')
    wall = 31
    w = (2 * hx - 3 * wall) / 2
    for s in (-1, 1):
        # The cells taper with the mould that made them.
        ring_ = lambda k: [(s * (w + wall) / 2 + a * k, cy + b * k) for a, b in rounded(w, h - 2 * wall, 13, 3 if low() else 5)]
        carve(skin, raw([[(x, y, z) for x, y in ring_(k)] for z, k in ((-hz - 3, .9), (hz + 3, 1.04))]))
    chips = [(-hx, y1, hz, 15, (1, -.8, -.9)), (hx, y0, hz, 11, (-1, .7, -1)), (hx, y1, -hz, 20, (-.8, -1, 1)), (-24, y1, hz, 9, (.1, -1, -1)), (hx - 52, y0, hz, 8, (0, 1, -.8)), (-hx, y0, -hz, 14, (1, 1, 1)), (60, y1, -hz, 12, (.2, -1, 1))]
    for x, y, z, d, n in chips:
        n = Vector(n).normalized()
        m = Matrix.Translation(Vector((x, y, z)) + n * (d * .45 - 30)) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(x, 4, 'Z')
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=60)
        bm.transform(m)
        carve(skin, bm)
    recast(skin, 7 if low() else 2.6, 1500 if low() else 9000, .9, .06, 4)
    skin.smooth = 1.2
    skin.dust = spatter((0, y0, 0, 120, .5), (-hx, y1, hz, 60, .35))
closeups['Cinder block'] = ((-.25, .3, .5), (0, .01, 0))


def fireworks():
    inks = [(0xa32620, 0xd8cfb8), (0x24457a, 0xd8cfb8), (0xb98a2c, 0x7a1d18), (0x2c6a45, 0xd6b25a), (0x5a2d73, 0xd8cfb8)]
    for i, (a_, b_) in enumerate(inks):
        a = i * tau / 5 + .32
        rise = (6, -4, 12, 0, 8)[i]
        with at(26.4 * sin(a), rise, 26.4 * cos(a), ry=a, rz=.012 * (i - 2)):
            r = 16.6
            tint(lathe(a_, 'paper', [(-44, 11), (-44, 15.8), (-42, r), (100, r), (102, 15.6)], 'y', 26, smooth=.5), lambda x, y, z, a_=a_: mix(a_, 0x3a2c20, .35 * step(-10, -46, y)))
            if not low():
                # A printed spiral, foil bands and a row of stars.
                for q in range(3):
                    bar = [(-9 + 0, -5), (9, 7), (9, 12), (-9, 0)]
                    decal(b_, 'paper', bar, r, -22 + q * 15, 0, .16)
                for y in (36, 88):
                    lathe(0xc8a24a, 'brass', [(y - 2.4, r + .16), (y + 2.4, r + .16)], 'y', 26)
                star = [((7.4 if k % 2 else 3.1) * sin(tau * k / 10), (7.4 if k % 2 else 3.1) * cos(tau * k / 10)) for k in range(10)]
                decal(b_, 'paper', star, r, 49, 0, .18)
            # Cone caps and the guide sticks that make them rockets.
            tint(lathe(b_, 'paper', [(100, r + 1.6), (102, r + 1.9), (103, r + 1.4), (138, 2.6), (140, .5)], 'y', 26), lambda x, y, z, b_=b_: mix(b_, 0x4a3626, .3 * step(120, 145, y)))
            with plain(60):
                block(0xb38a55, 'timber', 14.7, -92, 10.3, 5, 246, 4.4, .5, ry=.95)
            fuse = curve([(0, -43, 0), (1, -56, 2), (4 - i, -66, -8), (0, -72 - i * 2, -20), (2, -84, -25)], 4)
            sweep(0x3f5a34, 'cloth', fuse, 1.7, 6)
    # Tied together: brown tape, then string.
    around = lambda y: (43.4, 43.4)
    lobes = lambda a, u: .965 + .035 * abs(cos((a - .32 + pi / 2) * 2.5))
    lathe(0x5f4a2c, 'polymer', [(-8, 42.8), (-7.6, 43.8), (17, 43.9), (17.6, 42.8)], 'y', 60, shape=lobes, smooth=.4)
    if not low():
        for k in range(5):
            lathe(0x9b8a62, 'cloth', [(74 + k * 2.6 - 1.4, 43.2), (74 + k * 2.6, 44.5), (74 + k * 2.6 + 1.4, 43.2)], 'y', 60, shape=lobes, smooth=1)
        sweep(0x9b8a62, 'cloth', curve([(-20, 80, 39), (-24, 70, 44), (-18, 56, 47), (-21, 40, 48)], 5), 1.2, 6)
        sweep(0x9b8a62, 'cloth', curve([(-20, 80, 39), (-30, 76, 40), (-36, 64, 40), (-33, 50, 43)], 5), 1.2, 6)
    mark('wick', 2, -84, 2)
closeups['Fireworks'] = ((.14, .3, .42), (0, .04, 0))

items = tidy({'Molotov': molotov, 'Pipe bomb': pipe_bomb, 'Propane tank': propane_tank, 'Cinder block': cinder_block, 'Fireworks': fireworks})
