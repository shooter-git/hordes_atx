"""The two machines that carry one person through the air, and what is bolted
to them. The Grackle: a white-nosed frame of black tube on four arms. The
paramotor: a cage, a two-stroke and a harness; its cloth stays in
src/wingModel.ts, which animates it.

Airframes stand on the ground at y 0, nose to -z. Fitted gear has its own
origin; src/grackle.ts and src/kitArt.ts say where each hangs.
"""
from shapes import *
from shapes import pack as pack_

pack = 'gear'

black_, carbon, white = 0x292c2f, 0x2c2f32, 0xe7e9e8
hubs = [(-620, -860), (620, -860), (-620, 860), (620, 860)]


def tube(a, b, r=22, c=black_, collar=True):
    bar(c, 'steel', a, b, r, 14)
    if collar and not low():
        # A welded sleeve near each end.
        for p, q in ((a, b), (b, a)):
            v = Vector(q) - Vector(p)
            if v.length > 160:
                v.normalize()
                bar(c, 'steel', tuple(Vector(p) + v * 26), tuple(Vector(p) + v * 48), r + 3, 14)


def node(p, r=27, c=black_):
    ball(c, 'steel', *p, r, 14)


def fairing(rows, split, finish=('enamel', 'polymer'), colours=(white, carbon)):
    """The TS model's own outline, smoothed: (z, top, bottom, half width). The
    white top and the carbon belly are two shells with a shadow gap."""
    rows = lerp_rows(sorted(rows), 45)
    n = 10 if low() else 22
    upper, lower = [], []
    for z, t, b, h in rows:
        line = b + (t - b) * split
        arc = [(-cos(a) * h, line + 4 + (t - line - 4) * max(0, sin(a)) ** .6, z) for a in (pi * i / n for i in range(n + 1))]
        upper.append(arc + [(h * .5, line + 4, z), (-h * .5, line + 4, z)])
        belly = [(cos(a) * h * .985, b + (line - 4 - b) * (1 - sin(a)) ** 1.4, z) for a in (pi * i / n for i in range(n + 1))]
        lower.append(belly + [(-h * .5, line - 4, z), (h * .5, line - 4, z)])
    top = solid(colours[0], finish[0], upper, 0, smooth=.8)
    under = solid(colours[1], finish[1], lower, 0, smooth=.8)
    return top, under


def grackle():
    # Skids, their shoes and cross tubes.
    for s in (-1, 1):
        pipe(black_, 'steel', [(s * 300, 112, -985), (s * 300, 60, -880), (s * 300, 36, -790), (s * 300, 35, -500), (s * 300, 35, 600), (s * 300, 36, 850), (s * 300, 60, 930), (s * 300, 112, 1025)], 19, 14, 4)
        for z in (-990, 1030):
            ball(0x17191a, 'rubber', s * 300, 114, z, 21, 12)
        for z in (-620, 100, 700):
            block(0x141617, 'rubber', s * 300, 13, z, 62, 26, 180, 6, 2)
            block(0x6f7679, 'steel', s * 300, 42, z, 50, 32, 46, 5, 2)
            bolt(s * 326, 42, z, 6, 'x', s)
        at_, bt = (s * 260, 440, -300), (s * 250, 620, 550)
        tube((s * 300, 35, -550), at_)
        tube((s * 300, 35, 100), at_)
        tube((s * 300, 35, 100), bt)
        tube((s * 300, 35, 750), bt)
        tube(at_, bt, 20)
        tube(at_, (s * 240, 600, -620), 20)
        for p in (at_, bt, (s * 300, 35, 100)):
            node(p)
    for z in (-800, 100, 860):
        tube((-300, 35, z), (300, 35, z), 16)
    # Two battery trays under the seat.
    for z in (-360, 320):
        with at(0, 72, z):
            plate(0x23272a, 'polymer', rounded(420, 500, 30, 5), 0, 196, 8, 'y', segments=2)
            plate(0x33383c, 'polymer', rounded(388, 460, 22, 4), 194, 206, 3, 'y', segments=2)
            if not low():
                for k in range(6):
                    for s in (-1, 1):
                        block(0x30353a, 'polymer', s * 210, 98, -190 + k * 76, 8, 150, 46, 3)
                for s in (-1, 1):
                    pipe(black, 'rubber', [(s * 120, 206, -120), (s * 120, 224, -100), (s * 120, 224, 100), (s * 120, 206, 120)], 9, 8, 3)
            for s in (-1, 1):
                block(amber, 'polymer', s * 208, 150, 216, 16, 44, 46, 4, 2)
            block(0x101213, 'polymer', 0, 120, 251, 300, 70, 5, 1.5)
            for k in range(4):
                block(0x52e08a, 'glow', 92 + k * 24, 168, 252, 16, 8, 4, 0)
            print_(0xd9d5c8, 'FLIGHT PACK 63V', 0, 120, 254.2, 24, 1, 'paint', axis='z')
        for s in (-1, 1):
            block(0x6f7679, 'steel', s * 250, 60, z, 90, 14, 60, 3)
    # Seat tub: a moulded shell, thin at its lip.
    def tub(u, v):
        # u runs from the front lip, down the pan and up the back; v across.
        key = [(-225, 330), (-120, 306), (120, 296), (380, 300), (500, 350), (570, 560), (640, 800), (668, 985)]
        t = u * (len(key) - 1)
        i = min(len(key) - 2, int(t))
        f = t - i
        z, y = (key[i][k] + (key[i + 1][k] - key[i][k]) * f for k in (0, 1))
        q = (v - .5) * 2
        wall = max(0, abs(q) - .62) / .38
        side = (200 - 70 * max(0, u - .7) / .3) if u > .12 else 60 + 140 * u / .12
        up_ = wall ** 1.5 * side
        back = max(0, u - .55) / .45
        return (copysign(min(abs(q) / .62, 1) * 205 + 78 * sin(wall * pi / 2), q), y + up_ * (1 - back), z - up_ * back * .9)
    sheet(carbon, 'polymer', tub, 28, 22, 7, smooth=.9)
    # Cushions: stitched leather pads.
    for (y, z, w, h, d, rx) in ((338, 120, 372, 380, 66, pi / 2 - .06), (640, 520, 360, 470, 66, -.33), (905, 602, 210, 150, 62, -.33)):
        with at(0, y, z, rx=rx):
            plate(0xe4e3dd, 'leather', rounded(w, h, 54 if h > 200 else 40, 6), -d / 2, d / 2, 24, 'z', segments=4)
            if not low():
                ring_ = rounded(w + 2, h + 2, 54 if h > 200 else 40, 6)
                sweep(0x35393c, 'cloth', [(x, q, 0) for x, q in ring_], 4, 6, closed=True)
                if h > 200:
                    for k in (-1, 0, 1):
                        block(0x9d9c96, 'cloth', 0, k * h * .24, d / 2 - 1, w - 70, 4, 3, 1)
    # Four-point harness lying on the seat.
    for s in (-1, 1):
        strap([(s * 70, 950, 640), (s * 84, 940, 560), (s * 92, 760, 520), (s * 84, 600, 460), (s * 60, 470, 372), (s * 34, 420, 262)], 48, 4, 0x1c1f21)
        strap([(s * 208, 420, 300), (s * 190, 400, 190), (s * 120, 384, 130), (s * 40, 392, 170)], 46, 4, 0x1c1f21)
        block(0xb9bfc2, 'bright', s * 62, 480, 372, 58, 34, 8, 2, rx=-.6)
    lathe(0xb9bfc2, 'bright', [(-10, 36), (-7, 40), (7, 40), (10, 34)], 'y', 24, y=404, z=214, x=0)
    lathe(signal, 'polymer', [(10, 20), (15, 18), (16, 3)], 'y', 20, y=404, z=214)
    # Controls: a lever on the left, a four-axis stick on the right.
    for s in (-1, 1):
        block(0x23272a, 'polymer', s * 312, 452, 0, 62, 34, 230, 9, 3)
        block(0x23272a, 'polymer', s * 312, 400, 60, 30, 90, 40, 5, 2)
        lathe(0x17191a, 'rubber', [(468, 30), (478, 26), (486, 28), (494, 22), (502, 24), (512, 15)], 'y', 18, x=s * 312, z=-60)
    bar(0x6f7679, 'steel', (-312, 500, -60), (-312, 600, -112), 9)
    with at(-312, 640, -130, rx=.4):
        lathe(0x1d2022, 'stipple', [(-50, 14), (-46, 22), (46, 22), (50, 14)], 'x', 18)
    with at(312, 508, -66, rx=-.12):
        prof = [(0, 0, 0, 17, 20), (30, 0, 2, 19, 24), (70, 0, -2, 18, 23), (108, 0, -6, 20, 26), (140, 0, -10, 24, 32), (160, 0, -12, 21, 28), (168, 0, -12, 12, 18)]
        stave(0x1d2022, 'stipple', lerp_rows(prof, 14), 20)
        lathe(signal, 'polymer', [(160, 8), (174, 8), (177, 5), (177.5, 1)], 'y', 14, z=-24)
        lathe(0x8f969a, 'polymer', [(160, 7), (172, 6), (180, 8), (183, 4)], 'y', 12, x=-9, z=-4)
        block(0xd8a21c, 'polymer', 0, 126, -40, 12, 30, 12, 4, 2)
    # Footwell: chequer plate, two rests.
    with at(0, 262, -600, rx=-.09):
        plate(0x5c6367, 'chequer', rounded(410, 760, 24, 4), -6, 6, 2, 'y')
        for s in (-1, 1):
            block(0x8d9498, 'steel', s * 96, 40, -230, 130, 14, 90, 3, rx=.7)
            for k in range(3):
                block(0x17191a, 'rubber', s * 96, 50 + k * 14, -232 - k * 17, 108, 7, 9, 2, rx=.7)

    # Nose and tail fairings.
    nose = [(-190, 742, 250, 332), (-450, 722, 240, 322), (-750, 642, 240, 270), (-1000, 540, 260, 180), (-1140, 470, 300, 92), (-1190, 436, 334, 34), (-1206, 414, 356, 8)]
    fairing(nose, .55)
    # The cowl's rear lip, a dark well and a small hooded screen.
    lip = [(-cos(a) * 326, 250 + 492 * .55 + 492 * .45 * max(0, sin(a)) ** .6, -188) for a in (pi * i / 26 for i in range(27))]
    sweep(0x17191a, 'rubber', lip, 9, 8)
    plate(0x15181a, 'polymer', [(x * .95, 500 + (y - 500) * .94) for x, y, _ in lip], -190, -184, 0, 'z')
    with at(0, 748, -330, rx=-.55):
        plate(0x1b1e20, 'polymer', rounded(210, 110, 20, 5), -14, 12, 5, 'z', segments=2)
        plate(0x0a2230, 'glow', rounded(186, 86, 10, 4), 11, 12.6, 0, 'z')
        if not low():
            for k, w in enumerate((130, 96, 112)):
                block(0x5fd0e8, 'glow', -12 - (130 - w) / 2, 24 - k * 22, 13, w, 5, 1, 0)
            block(0x52e08a, 'glow', 72, 2, 13, 18, 50, 1, 0)
    if not low():
        for s in (-1, 1):
            # Cooling inlets with a raised lip.
            with at(s * 120, 634, -800, rx=-1.24, rz=0):
                plate(0x0c0d0e, 'rubber', [(s * a, b) for a, b in ((-46, -70), (52, -46), (34, 62), (-34, 74))], -2, 4, 0, 'z')
                sweep(white, 'enamel', [(s * a, b, 3) for a, b in ((-50, -74), (57, -49), (38, 66), (-37, 79))], 6, 8, closed=True)
                for k in range(3):
                    block(0x2c2f32, 'polymer', 0, -34 + k * 34, 4, 84, 5, 5, 1, rx=.5)
            # Screws round the seam.
            for z, h, y in ((-300, 327, 505), (-520, 313, 500), (-740, 270, 462), (-930, 212, 428)):
                screw(0x8d9498, s * (h + .5), y + 22, z, 6, 'x', s)
    for s in (-1, 1):
        path = curve([(s * 334, 502, -210), (s * 325, 497, -450), (s * 274, 461, -750), (s * 184, 412, -1000), (s * 97, 392, -1140), (s * 34, 390, -1192)], 6)
        sweep(0x141617, 'polymer', path, 11, 8)
        sweep(0xf6fbff, 'glow', [(x + s * 5.5, y, z) for x, y, z in path], 7.5, 8)
    pipe(0xff2a1e, 'glow', [(0, 380, -1207), (0, 334, -1180), (0, 292, -1100), (0, 262, -1010)], 7, 8)
    tail = [(545, 842, 360, 332), (780, 800, 380, 300), (1000, 682, 420, 202), (1120, 594, 456, 108), (1172, 540, 486, 40), (1184, 524, 500, 10)]
    fairing(tail, .5)
    plate(0x15181a, 'polymer', [(-cos(a) * 316, 610 + 220 * max(0, sin(a)) ** .6) for a in (pi * i / 24 for i in range(25))], 538, 546, 0, 'z')
    for s in (-1, 1):
        path = curve([(s * 306, 594, 760), (s * 262, 580, 900), (s * 208, 555, 1000), (s * 110, 527, 1122), (s * 44, 514, 1174)], 5)
        sweep(0x141617, 'polymer', path, 11, 8)
        sweep(0xff2a1e, 'glow', [(x + s * 5.5, y, z) for x, y, z in path], 7.5, 8)
        if not low():
            for k in range(5):
                with at(s * (196 - k * 9), 748 - k * 15, 760 + k * 44, rz=-s * .62):
                    block(0x141617, 'polymer', 0, 0, 0, 96, 6, 20, 2, rx=.3)
        # Side panels: carbon below, a white blade above.
        plate(carbon, 'polymer', [(-195, 400), (548, 400), (548, 640), (300, 655), (-195, 640)], *sorted((s * 322, s * 332)), 3, segments=2)
        plate(white, 'enamel', [(-195, 648), (300, 664), (548, 650), (548, 812), (430, 800), (-195, 740)], *sorted((s * 322, s * 338)), 4, segments=2)
        if not low():
            for z, y in ((-160, 690), (140, 700), (510, 730), (-160, 430), (510, 430)):
                screw(0x8d9498, s * (338 if y > 600 else 332), y, z, 6, 'x', s)
            with at(s * 338.4, 726, 210, ry=s * pi / 2):
                print_(0x23272a, 'ATX 07', 0, -26, 0, 58, 1, 'paint', axis='z')
    # Roll hoops with padded crowns.
    for s in (-1, 1):
        hoop = curve([(s * 250, 600, 640), (s * 243, 800, 632), (s * 240, 980, 600), (s * 225, 1170, 450), (s * 200, 1200, 200), (s * 160, 1080, -160), (s * 115, 850, -460), (s * 95, 690, -635)], 3 if low() else 7)
        sweep(0x3a3f44, 'steel', hoop, 19, 16)
        k0, k1 = int(len(hoop) * .42), int(len(hoop) * .62)
        sweep(0x1b1d1f, 'rubber', hoop[k0:k1], 28, 14)
        with at(s * 95, 684, -640, rx=.5):
            block(0x6f7679, 'steel', 0, 0, 0, 60, 14, 76, 4, 2)
            bolt(0, 8, -26, 7)
            bolt(0, 8, 26, 7)
    tube((-240, 980, 600), (240, 980, 600), 18, 0x3a3f44)
    tube((-200, 1200, 200), (200, 1200, 200), 16, 0x3a3f44)
    tube((-225, 1170, 450), (200, 1200, 200), 12, 0x3a3f44, False)
    lathe(0x1d2022, 'polymer', [(1160, 26), (1206, 26), (1212, 20)], 'y', 18, x=225, z=470)
    lathe(0xff2a1e, 'glow', [(1212, 17), (1226, 14), (1232, 3)], 'y', 14, x=225, z=470)
    # Arms, mounts, motor pairs.
    for x, z in hubs:
        s, front = copysign(1, x), z < 0
        root = Vector((s * 270, 620, -450 if front else 600))
        tip = Vector((x, 620, z))
        v = (tip - root).normalized()
        sweep(carbon, 'polymer', [tuple(root), tuple(tip)], 1, 20, up=(0, 1, 0), section=[(46 * cos(tau * k / 20), 34 * sin(tau * k / 20)) for k in range(20)])
        for f, r in ((.10, 1.16), (.74, 1.12)):
            a = root + (tip - root) * f
            sweep(0x6f7679, 'steel', [tuple(a), tuple(a + v * 34)], 1, 20, up=(0, 1, 0), section=[(46 * r * cos(tau * k / 20), 36 * r * sin(tau * k / 20)) for k in range(20)])
        with at(*root, ry=atan2(v.x, v.z)):
            oval(white, 'enamel', [(-110, 0, 30, 30), (-90, 0, 62, 62), (-30, 0, 76, 74), (40, 0, 66, 58), (100, 0, 52, 41), (106, 0, 47, 36)], n=28)
        # Three phase leads along the arm.
        if not low():
            side = Vector((v.z, 0, -v.x))
            for k in (-1, 0, 1):
                a, b = root + v * 100 + side * k * 11 + Vector((0, 38, 0)), tip - v * 60 + side * k * 11 + Vector((0, 38, 0))
                bar([0xd8a21c, 0x17191a, 0x2f6fc0][k + 1], 'rubber', tuple(a), tuple(b), 4.5, 6)
        with at(x, 620, z):
            lathe(0x8d9498, 'cast', [(-38, 48), (-34, 58), (34, 58), (38, 48)], 'y', 28)
            for q in (-1, 1):
                prof = [(38, 50), (42, 66), (50, 73), (108, 73), (116, 68), (122, 52), (126, 30), (130, 26), (138, 26)]
                lathe(0x24282b, 'cast', [(q * a, r) for a, r in prof][::q], 'y', 36, smooth=.5)
                lathe(0xb98f47, 'brass', [(q * 72, 73.4), (q * 73, 74.4), (q * 76, 74.4), (q * 77, 73.4)][::q], 'y', 36)
                if not low():
                    for k in range(14):
                        a = tau * k / 14
                        with at(73 * sin(a), q * 92, 73 * cos(a), ry=a):
                            block(0x0b0c0d, 'rubber', 0, 0, 0, 8, 22, 2, .4)
                    for k in range(4):
                        a = tau * (k + .5) / 4
                        bolt(46 * sin(a), q * 121, 46 * cos(a), 4.5, 'y', q)
            hue = (0xff2a1e if x < 0 else 0x2aff5a) if front else 0xf6fbff
            block(0x1b1e20, 'polymer', s * 66, 0, 0, 34, 44, 44, 6, 2)
            block(hue, 'glow', s * 85, 0, 0, 8, 28, 30, 2, 1)
    # Chin post that carries the gun's cradle.
    lathe(0x8d9498, 'steel', [(244, 20), (250, 26), (330, 26), (336, 20)], 'y', 20, z=-980)
    block(black_, 'steel', 0, 332, -960, 96, 18, 150, 4, 2)
    # Whip aerial.
    if not low():
        lathe(0x17191a, 'polymer', [(636, 13), (668, 11), (686, 4), (880, 2), (882, .8)], 'y', 10, z=1050)


def propeller(R, chord, pitch, tip=None, c=0x1f2224, hub=45):
    """Two blades turning about y, the hub at the origin."""
    for s in (0, 1):
        with at(ry=pi * s):
            rows = []
            n = 6 if low() else 14
            for i in range(n + 1):
                t = i / n
                r = hub * .7 + (R - hub * .7) * t
                w = chord(t)
                q = pitch(t)
                th = 5.5 - 3.6 * t
                sec = [(-1, 0), (-.72, .72), (-.25, 1), (.3, .7), (1, .05), (.4, -.28), (-.4, -.45), (-.8, -.4)]
                rows.append([(r, th * b * cos(q) + w * a * sin(q), -w * a * cos(q) + th * b * sin(q)) for a, b in sec])
            blade = solid(c, 'polymer', rows, 0, smooth=1.0)
            if tip:
                tint(blade, lambda x, y, z: tip if hypot(x, z) > R * .9 else c)
    lathe(0x3a3f43, 'cast', [(-15, hub * .8), (-12, hub), (12, hub), (15, hub * .8)], 'y', 24)
    lathe(0xb9bfc2, 'bright', [(15, hub * .55), (20, hub * .52), (26, hub * .3), (28, 3)], 'y', 18)
    for k in range(4):
        a = tau * (k + .5) / 4
        bolt(hub * .72 * sin(a), 15, hub * .72 * cos(a), 5)


def grackle_prop():
    propeller(520, lambda t: 40 - 22 * t + 12 * sin(pi * min(1, t * 1.6)) * (t < .63), lambda t: .3 - .2 * t, 0xd8d4c8)


def siren():
    """The searchlight's own hailer, under the tail: driver at the origin."""
    horn(0x3a3f43, 110, 190, 0, 0, 0)
    block(black_, 'steel', 0, 62, -30, 120, 30, 150, 5, 2)


def thermite_rack():
    """Two rails under the tail, in the airframe's own space."""
    for s in (-1, 1):
        x = s * 200
        block(black_, 'steel', x, 336, 800, 22, 24, 400, 3)
        for k in range(3):
            # A spring clip to each can, and its red release.
            block(0x6f7679, 'steel', x, 318, 670 + k * 130, 36, 14, 44, 3, 2)
            block(signal, 'polymer', x + s * 20, 322, 670 + k * 130, 8, 20, 22, 2)
    for z in (620, 980):
        block(black_, 'steel', 0, 352, z, 430, 20, 26, 3)
    pipe(signal, 'rubber', [(-200, 352, 600), (-120, 366, 640), (120, 366, 700), (200, 352, 760)], 4, 6)


def cargo_winch():
    """Under the belly: the drum's middle at the origin."""
    with at(s=.86):
        winch()
    for x in (-140, 140):
        block(black_, 'steel', x, 40, 0, 26, 130, 60, 4, 2)
    with at(0, -118, 10, s=.8):
        hook()


def spare_cell():
    """Behind the seat: its base's middle at the origin."""
    pack_(450, 170, 220, 'RESERVE 63V')
    for x in (-150, 150):
        strap([(x, 0, 116), (x, 160, 116), (x, 176, 90), (x, 176, -90), (x, 160, -116), (x, 0, -116)], 34, 3)


def thermal_camera():
    turret()
    lathe(black_, 'steel', [(97, 60), (100, 66), (150, 60), (152, 50)], 'y', 24)
    # An arm in to the chin.
    sweep(black_, 'steel', [(20, 140, 0), (-60, 146, 0), (-150, 176, 0)], 1, 4, section=[(-30, -9), (30, -9), (30, 9), (-30, 9)], up=(0, 0, 1))


def loudspeaker():
    """A pair of horns on a bar over the seat, sounding forward (-z)."""
    with at(ry=pi):
        for s in (-1, 1):
            with at(s * 160, 0, -20, ry=s * .06):
                horn(0xdedbd0, 104, 185)
    block(black_, 'steel', 0, -64, 30, 460, 18, 60, 4, 2)
    for s in (-1, 1):
        block(0x6f7679, 'steel', s * 206, -86, 20, 24, 44, 40, 4, 2)


def flare_rack():
    """Four flares in clips on the cage's right side: the lowest at the origin."""
    block(graphite, 'steel', -30, 105, 0, 12, 270, 60, 3)
    for k in range(4):
        with at(0, k * 70, 0, ry=pi / 2, s=.8):
            flare()
        for z in (-52, 52):
            sweep(zinc, 'steel', [(-24, k * 70, z), (-20, k * 70 + 18, z), (0, k * 70 + 24, z), (18, k * 70 + 16, z)], 2.6, 6)


def fuel_can():
    """Upright on the cage's left: the can's middle at the origin, broad side out."""
    with at(0, -150, 0, ry=pi / 2, s=.66):
        jerrycan()
    for y in (-70, 60):
        strap([(-52, y, -112), (-58, y, -60), (-58, y, 60), (-52, y, 112)], 30, 3, up=(0, 1, 0))
        block(zinc, 'steel', -60, y, 0, 6, 38, 30, 1.5)
    block(graphite, 'steel', 0, -156, 0, 130, 10, 230, 2)


def spray_boom():
    """3.2 m of boom under the seat, nozzles every half metre, and its tank, in
    the paramotor's own space."""
    al, Y, Z = 0xb4bbbe, 196, 40
    bar(al, 'galvanised', (-1600, Y, Z), (1600, Y, Z), 19, 16)
    for s in (-1, 1):
        lathe(0x17191a, 'polymer', [(0, 20), (10, 22), (26, 21), (28, 4)] if s > 0 else [(0, 4), (2, 21), (18, 22), (28, 20)], 'x', 16, x=1598 if s > 0 else -1626, y=Y, z=Z)
        for x in (520, 1040):
            lathe(0x5b6165, 'steel', [(-26, 22), (-24, 26), (24, 26), (26, 22)], 'x', 16, x=s * x, y=Y, z=Z)
        bar(0x5b6165, 'steel', (s * 200, 520, 130), (s * 560, Y + 14, Z), 8, 8)
        block(0x5b6165, 'steel', s * 196, 170, 90, 30, 90, 130, 4, 2)
    for k in range(7):
        with at(-1500 + k * 500, Y, Z):
            lathe(0x17191a, 'polymer', [(-20, 20), (-19, 25), (19, 25), (20, 20)], 'x', 16)
            lathe(0xb98f47, 'brass', [(-72, 2), (-70, 7), (-52, 9), (-50, 12), (-22, 12)], 'y', 12)
            block(sun, 'polymer', 0, 30, 0, 22, 20, 26, 4, 2)
    pipe(0x17191a, 'rubber', [(-1480, Y + 30, Z), (-1000, Y + 20, Z + 22), (-500, Y + 30, Z + 10), (0, Y + 24, Z + 26), (500, Y + 30, Z + 10), (1000, Y + 20, Z + 22), (1480, Y + 30, Z)], 7, 8, 4)
    with at(0, 366, 30):
        lathe(0xe2ddcd, 'polymer', [(-206, 6), (-203, 50), (-190, 84), (-166, 100), (-140, 104), (140, 104), (166, 100), (190, 84), (203, 50), (206, 6)], 'x', 40, smooth=.9)
        for x in (-100, 100):
            lathe(0x5b6165, 'steel', [(x - 16, 104), (x - 15, 108), (x + 15, 108), (x + 16, 104)], 'x', 40)
        lathe(0x17191a, 'polymer', [(96, 32), (122, 32), (126, 26), (127, 4)], 'y', 24, x=150, shape=lambda a, u: 1 + .05 * cos(a * 9))
        with at(0, 0, -104.8, ry=pi):
            print_(0xb8261b, 'FUEL', 0, -10, 0, 50, 1, 'paint', axis='z')


def paramotor():
    """Cage, engine, harness and tank; the prop turns at (0, 860, 478)."""
    ash, alloy, orange = 0x4f5a64, 0xb7bfc1, 0xf05a26
    rim = lambda a, r, z: (sin(a) * r, 860 + cos(a) * r, z)
    n = 36 if low() else 84
    for z in (360, 580):
        tint(sweep(alloy, 'galvanised', [rim(tau * k / n, 717, z) for k in range(n)], 14, 12, closed=True),
             lambda x, y, z: orange if y > 860 + 717 * .1 or abs(x) > 717 * .98 else alloy)
    for k in range(16):
        a = tau * k / 16
        bar(ash, 'steel', rim(a, 717, 360), rim(a, 717, 580), 9, 8)
        if k % 2 == 0:
            bar(carbon, 'polymer', rim(a, 200, 322), rim(a, 712, 360), 13, 12)
            for z in (360, 580):
                with at(*rim(a, 717, z), rz=-a):
                    block(0x23272a, 'polymer', 0, 0, 0, 40, 34, 34, 6, 2)
    m = 24 if low() else 64
    for k in range(m):
        a = tau * k / m
        bar(0x3a4147, 'wire', rim(a, 195, 366), rim(a + .05, 710, 364), 2.6, 4)
    for r in (345, 493, 620):
        sweep(0x3a4147, 'wire', [rim(tau * k / n, r, 365) for k in range(n)], 2.4, 4, closed=True)
    # Harness: a padded back, a seat, side wings, all in quilted cloth. The back
    # is a part of its own: the pilot's own view moves it out of the way.
    navy, lining = 0x27405c, 0xe36a2a
    rows = []
    q = 5 if low() else 14
    for i in range(q + 1):
        u = i / q
        w = 178 + 22 * sin(pi * u) - 44 * max(0, u - .8) / .2
        y = 575 + 690 * u
        zc = 62 - 26 * sin(pi * min(1, u * 1.1))
        quilt = 3.5 * abs(sin(u * pi * 5))
        e = 1 - .6 * abs(2 * u - 1) ** 9
        rows.append([(w * copysign(abs(cos(t)) ** .55, cos(t)), y, zc + (42 * e + quilt) * copysign(abs(sin(t)) ** .7, sin(t))) for t in (tau * (j + .5) / 28 for j in range(28))])
    with layer('back'):
        tint(solid(navy, 'cloth', rows, 0, smooth=1.0), lambda x, y, z: lining if abs(abs(x) - 118) < 8 else navy)
    with at(0, 566, -52, rx=.06):
        tint(plate(navy, 'cloth', rounded(392, 360, 50, 6), -44, 44, 22, 'y', segments=4), lambda x, y, z: lining if abs(abs(x) - 130) < 8 else navy)
        plate(0x1b1e20, 'polymer', rounded(380, 340, 44, 5), -58, -44, 4, 'y')
    for s in (-1, 1):
        strap([(s * 188, 560, 60), (s * 212, 700, 20), (s * 214, 900, 34), (s * 212, 1100, 60), (s * 212, 1240, 84)], 42, 5, 0x34393b)
        strap([(s * 110, 1240, 36), (s * 112, 1160, -26), (s * 116, 960, -36), (s * 120, 780, -26), (s * 150, 650, -10)], 46, 5, 0x34393b)
        block(alloy, 'bright', s * 116, 960, -42, 60, 40, 8, 2)
        # Side guards and the hang points.
        plate(navy, 'cloth', [(-200, 570), (90, 570), (90, 760), (-20, 770), (-160, 660)], *sorted((s * 196, s * 216)), 8, segments=3)
        bar(ash, 'steel', (s * 195, 1205, 112), (s * 212, 1205, 85), 14, 12)
        block(0x23272a, 'cast', s * 212, 1205, 85, 50, 60, 18, 5, 2)
        ring_ = [(s * 212 + s * sin(tau * k / 20) * (25 + cos(tau * k / 20) * 4), 1259 + 31 * cos(tau * k / 20), 85) for k in range(20)]
        sweep(0x9aa1a5, 'bright', ring_, 5, 8, closed=True)
        lathe(0xc05a24, 'enamel', [(1244, 8), (1247, 9), (1275, 9), (1278, 8)], 'y', 12, x=s * 186, z=85)
    # Frame: two uprights, runners and stays.
    for s in (-1, 1):
        x = s * 195
        pipe(ash, 'steel', [(x, 47, 432), (x, 47, 300), (x, 47, 170), (x, 60, 146), (x, 100, 140), (x, 700, 126), (x, 1280, 112)], 17, 12, 4)
        bar(ash, 'steel', (x, 47, 420), (x, 610, 140), 13, 10)
        block(0x17191a, 'rubber', x, 22, 280, 54, 44, 340, 10, 3)
        bar(alloy, 'galvanised', (s * 185, 550, 145), (s * 214, 864, -178), 12, 10)
        ball(0x17191a, 'rubber', s * 214, 866, -180, 16, 12)
        bar(ash, 'steel', (s * 128, 868, 240), (s * 189, 550, 170), 16, 10)
        lathe(0x17191a, 'rubber', [(-22, 26), (-20, 32), (20, 32), (22, 26)], 'z', 18, x=s * 128, y=868, z=236)
    for y in (300, 1270):
        bar(ash, 'steel', (-195, y, 134 if y < 600 else 112), (195, y, 134 if y < 600 else 112), 13, 10)
    # Tank: see-through nylon with the mix showing through.
    prof = [(130, 40, 40), (142, 180, 92), (180, 214, 112), (300, 220, 118), (390, 208, 110), (440, 160, 84), (452, 40, 30)]
    rows = [[(w * copysign(abs(cos(t)) ** .62, cos(t)), y, 252 + d * copysign(abs(sin(t)) ** .62, sin(t))) for t in (tau * (j + .5) / 32 for j in range(32))] for y, w, d in lerp_rows(prof, 16)]
    tint(solid(0xd3c7ab, 'polymer', rows, 0, smooth=.9), lambda x, y, z: mix(0xb27a3c, 0xddd3ba, step(276, 284, y)))
    lathe(orange, 'polymer', [(438, 36), (446, 40), (470, 40), (474, 34), (475, 4)], 'y', 24, x=140, z=246, shape=lambda a, u: 1 + .05 * cos(a * 9))
    if not low():
        for k in range(4):
            block(0x6b5a3e, 'paint', -60, 200 + k * 50, 372, 26 if k % 2 else 40, 3, 2, 0)
    # Engine: crankcase, finned barrel leaning left, head, recoil, reduction.
    with at(0, 840, 0):
        lathe(0x777f84, 'cast', [(206, 20), (210, 132), (222, 146), (372, 146), (386, 130), (398, 70), (400, 10)], 'z', 32, smooth=.5)
        lathe(0x23272a, 'polymer', [(186, 6), (188, 60), (196, 104), (210, 112)], 'z', 28, smooth=.6)
        if not low():
            for k in range(8):
                a = tau * k / 8
                bolt(138 * cos(a), 138 * sin(a), 386, 7, 'z', 1)
                with at(rz=a):
                    block(0x0c0d0e, 'rubber', 0, 74, 189, 14, 44, 3, 1)
    with at(-46, 922, 280, rz=.48):
        for k in range(10):
            plate(0x777f84 if k < 7 else 0x868e92, 'cast', rounded(212 - 6 * (k == 9), 172, 26, 4), k * 19, k * 19 + 6, 1.4, 'y')
        lathe(0x5c6367, 'cast', [(-20, 74), (196, 70), (200, 40)], 'y', 24)
        plate(0xe2571f, 'enamel', rounded(170, 138, 30, 5), 196, 224, 9, 'y', segments=3)
        lathe(0xe8e4d8, 'enamel', [(224, 12), (250, 11), (252, 8)], 'y', 12)
        lathe(0x17191a, 'rubber', [(250, 13), (288, 12), (292, 8)], 'y', 12)
        pipe(0x17191a, 'rubber', [(0, 290, 0), (30, 320, -10), (90, 260, -40), (130, 60, -50)], 5, 8, 4)
    # Airbox and carburettor on the right.
    with at(135, 913, 262, rz=-.95):
        lathe(0x9aa1a5, 'cast', [(-90, 40), (-86, 56), (40, 56), (44, 46)], 'y', 24)
    with at(238, 1040, 262):
        rows = [[(w * copysign(abs(cos(t)) ** .7, cos(t)), y, d * copysign(abs(sin(t)) ** .7, sin(t))) for t in (tau * (j + .5) / 28 for j in range(28))] for y, w, d in lerp_rows([(-160, 30, 26), (-150, 66, 56), (-100, 88, 72), (90, 88, 72), (146, 64, 54), (158, 24, 20)], 22)]
        solid(0x1f2325, 'polymer', rows, 0, smooth=.9)
        for y in (-60, 70):
            sweep(alloy, 'bright', [(90 * copysign(abs(cos(t)) ** .7, cos(t)), y, 74 * copysign(abs(sin(t)) ** .7, sin(t))) for t in (tau * j / 28 for j in range(28))], 3.4, 6, closed=True)
    # Tuned pipe: header, swollen chamber, can.
    lathe(0x8c6a4a, 'galvanised', [(500, 18), (512, 30), (560, 54), (700, 64), (820, 62), (930, 40), (975, 26)], 'y', 28, x=-262, z=284, smooth=.9)
    pipe(0x8c6a4a, 'galvanised', [(-150, 1030, 284), (-210, 1052, 284), (-256, 1020, 284), (-262, 965, 284)], 25, 14, 5)
    for y in (560, 900):
        lathe(alloy, 'bright', [(y - 9, 58 if y < 600 else 49), (y - 8, 61 if y < 600 else 53), (y + 8, 62 if y < 600 else 50), (y + 9, 58 if y < 600 else 46)], 'y', 28, x=-262, z=284)
    pipe(0x5c6367, 'steel', [(-262, 505, 284), (-268, 450, 300), (-282, 432, 360)], 20, 12, 4)
    # Reduction pulley, belt, the prop's bearing.
    lathe(alloy, 'cast', [(398, 40), (400, 62), (416, 62), (420, 48), (424, 26), (440, 24)], 'z', 28, y=860)


def paramotor_prop():
    """Turns about z in src/wingModel.ts, so this one lies in x and y."""
    with at(rx=pi / 2):
        propeller(640, lambda t: 34 + 20 * sin(pi * min(1, .15 + t)) - 14 * t, lambda t: .52 - .38 * t, 0xf2b01e, 0x24282b, 66)


items = tidy({'Grackle': grackle, 'Paramotor': paramotor, 'Spray boom': spray_boom}, step=80, clean=('enamel', 'polymer')) | tidy({
    'M249': m249, 'Grackle prop': grackle_prop, 'Flamethrower': flamethrower, 'Searchlight': searchlight, 'Siren': siren,
    'Thermite rack': thermite_rack, 'Thermite grenade': grenade, 'Cargo winch': cargo_winch, 'Flight battery': spare_cell,
    'Thermal camera': thermal_camera, 'Loudspeaker': loudspeaker,
    'Paramotor prop': paramotor_prop, 'Flare rack': flare_rack, 'Fuel can': fuel_can,
})
