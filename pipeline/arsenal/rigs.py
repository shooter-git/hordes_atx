"""The chainsaw, the nail gun and the two bows: outer skins and the visible
moving parts. Fictional designs.

The gloves fit the volumes in src/fit.ts: the pistol grip below y -36, the
crossbow's forearm near z -300 and the nail gun's drum near (y -102, z -183).
"""
from craft import *

poses = {'Chainsaw': 'gun', 'Nail gun': 'short', 'Crossbow': 'gun', 'Compound bow': 'bow'}
closeups = {}
black, graphite = 0x191a1c, 0x2c2e31


def vent(c, x, y, z, w, h, n, gap, axis='x', out=1, lean=0):
    """A row of dark slots let into a panel that faces along an axis."""
    for k in range(n):
        q = (k - (n - 1) / 2) * gap
        if axis == 'x':
            block(c, 'rubber', x, y + q, z, .5, h, w, 0, rx=lean)
        elif axis == 'y':
            block(c, 'rubber', x + q, y, z, h, .5, w, 0)
        else:
            block(c, 'rubber', x, y + q, z, w, h, .5, 0)


# ---- chainsaw ------------------------------------------------------------
bar_x, bar_y, tail_z, nose_z, bar_r = 52, 18, -262, -690, 39


def track(d, r):
    """Where the chain is after d mm along its loop: (z, y, angle)."""
    run = tail_z - nose_z
    half_ = pi * r
    total = 2 * run + 2 * half_
    d %= total
    if d < run:
        return tail_z - d, bar_y + r, pi
    d -= run
    if d < half_:
        a = d / r
        return nose_z - r * sin(a), bar_y + r * cos(a), pi + a
    d -= half_
    if d < run:
        return nose_z + d, bar_y - r, tau
    a = (d - run) / r
    return tail_z + r * sin(a), bar_y - r * cos(a), a


def saw_chain(offset):
    r = bar_r + 2.6
    total = 2 * (tail_z - nose_z) + 2 * pi * r
    count = round(total / 19.5) // 2 * 2
    pitch = total / count
    if low():
        n = 40
        pts = [track(total * k / n, r + 2) for k in range(n)]
        sweep(0x55585a, 'steel', [(bar_x, y, z) for z, y, _ in pts], (2.6, 4.4), closed=True, up=(1, 0, 0), section=rounded(2, 2, .3, 2))
        return
    link = [(-8.6, 0), (-6.6, 2.7), (-2.6, 1.7), (2.6, 1.7), (6.6, 2.7), (8.6, 0), (6.6, -2.7), (-6.6, -2.7)]
    for k in range(count):
        z, y, a = track(offset + (k + .5) * pitch, r)
        side = 1 if k % 4 == 0 else -1 if k % 4 == 2 else 0
        with at(bar_x, y, z, rx=-a):
            # +z of the link runs with the chain, +y away from the bar.
            for s in (-1, 1):
                if s == side:
                    continue
                plate(0x4a4d4f, 'steel', [(p, q) for p, q in link], *sorted((s * 1.5, s * 2.9)), 0)
            if side:
                # A cutter: raker, gullet, and a top plate over the kerf.
                cut_ = [(8.6, -2.6), (-8.6, -2.6), (-9, 3), (-8.4, 8.6), (.4, 7.6), (2, 3), (4.4, 2.6), (5.6, 6.6), (8.6, 5.4)]
                plate(0x8a8d8f, 'ground', cut_, *sorted((side * 1.5, side * 2.9)), 0)
                plate(0x9a9da0, 'ground', [(min(-side * .6, side * 4.4), 8.4), (max(-side * .6, side * 4.4), 8.4), (max(-side * .6, side * 4.4), 9.6), (min(-side * .6, side * 4.4), 9.6)], -8.6, .8, 0, 'z')
            for u in (-4.9, 4.9):
                lathe(0x77797b, 'bright', [(-3.5, 1.7), (3.5, 1.7)], 'x', 6, z=u, exact=True)
            z2, y2 = 9.7, 0
            block(0x3f4244, 'steel', 0, -1.4, z2, 1.5, 7, 9, 0)


def chainsaw():
    orange, dark, pale = 0xc9531b, black, 0xd9d4c4
    grime = spatter((bar_x, 0, -270, 110, .8), (30, -30, -200, 90, .5), (-70, 30, -165, 60, .35), (0, 100, -140, 60, .25))
    with dusty(grime):
        # Crankcase.
        case = [(-62, -34), (-256, -34), (-280, -24), (-292, -4), (-292, 34), (-280, 58), (-250, 72), (-150, 84), (-84, 84), (-62, 70), (-54, 30), (-54, -14)]
        plate(orange, 'polymer', case, -60, 36, 5, segments=3)
        plate(dark, 'polymer', [(-66, -40), (-262, -40), (-276, -30), (-276, -24), (-62, -24)], -56, 34, 3, segments=2)
        # Top cover over cylinder and filter, held by one clip.
        top = [(-82, 78), (-244, 70), (-256, 80), (-250, 98), (-222, 112), (-120, 118), (-92, 112), (-78, 96)]
        plate(graphite, 'polymer', top, -48, 28, 7, segments=3)
        plate(orange, 'polymer', [(-96, 104), (-222, 98), (-216, 112), (-122, 118.6), (-100, 114)], -30, 10, 3.4, segments=2)
        if not low():
            for k in range(7):
                block(0x0c0c0d, 'rubber', -48.1, 92 - k * .3, -128 - k * 13, .7, 15, 6, 0, rx=-.35)
                block(0x0c0c0d, 'rubber', 28.1, 92 - k * .3, -128 - k * 13, .7, 15, 6, 0, rx=-.35)
            lathe(dark, 'polymer', [(110, 13), (118, 13), (120, 11.6)], 'y', 24, x=-10, z=-100, shape=lambda a, u: 1 + .06 * cos(a * 8))
            block(0x3c3f42, 'polymer', -10, 121, -100, 5, 3, 22, 1)
        # Starter housing on the left: a louvred dish with a centre cap.
        lathe(dark, 'polymer', [(-88, 14), (-88, 34), (-86, 46), (-80, 52), (-58, 55)], 'x', 44, y=28, z=-172, limit=.3, bevel=.8)
        if not low():
            for k in range(16):
                a = tau * k / 16
                with at(-85.6, 28 + 30 * sin(a), -172 + 30 * cos(a), rx=-a + .5):
                    block(0x070708, 'rubber', -.8, 0, 0, 1.4, 4.6, 17, .4, rz=.0)
            lathe(orange, 'polymer', [(-90.4, 4), (-90, 11), (-87.6, 13)], 'x', 28, y=28, z=-172)
            for a in (.8, 2.4, 3.9, 5.5):
                screw(0x7f8284, -58, 28 + 60 * sin(a) * .93, -172 + 60 * cos(a) * .93, 4.4, 'x', -1)
            print_(pale, 'MESQUITE', -48.4, 95, -84, 9, -1, 'paint')
        # Pull cord with its grip parked against the housing.
        sweep(dark, 'rubber', [(-72, 76, -212), (-66, 80, -226), (-44, 82, -236)], [(5, 6), (6.4, 7.6), (5, 6)], 14)
        # Fuel and oil caps, tied by a lug.
        for z, c in ((-92, dark), (-250, dark)):
            lathe(c, 'polymer', [(-70, 12), (-69, 16.6), (-60, 17.6), (-56, 17.6)], 'x', 26, y=-6, z=z, shape=None if low() else (lambda a, u: 1 + .045 * cos(a * 12)))
            if not low():
                block(0x3c3f42, 'polymer', -71, -6, z, 4, 4.4, 24, 1, rx=.6)
        # Clutch cover on the right, two bar nuts, chip chute.
        cover = [(-150, -36), (-262, -36), (-292, -14), (-294, 50), (-270, 64), (-176, 66), (-150, 48), (-142, 10)]
        plate(graphite, 'polymer', cover, 38, 74, 5, segments=2)
        plate(orange, 'polymer', [(-166, -22), (-250, -22), (-272, -6), (-274, 40), (-258, 52), (-184, 52), (-166, 38)], 72, 77, 2.4, segments=2)
        for z in (-238, -266):
            nut(0x8a8d8c, 77, 18, z, 7.5, 7, 'x', 1, 'steel', stud=6)
        # Bumper spikes either side of the bar.
        for x in (43.4, 58.4):
            dogs = [(-286, -20), (-300, -22), (-314, -12), (-302, -4), (-318, 8), (-304, 16), (-320, 30), (-304, 36), (-314, 52), (-298, 54), (-286, 50)]
            plate(0x6d7072, 'ground', dogs, x - 1.3, x + 1.3, .4)
        # Exhaust: a pressed box browned by heat, a deflector and a dark mouth.
        with at(-14, 14, -308):
            tint(plate(0x4e4a45, 'steel', rounded(74, 66, 9, 4), -20, 16, 2.4, 'z', segments=2), lambda x, y, z: mix(0x54504b, 0x59381f, step(-306, -330, z) * step(-20, 40, x + 40)))
            plate(0x3d3a37, 'steel', rounded(60, 52, 7, 4), -23, -19, 1, 'z')
            if not low():
                for k in range(4):
                    block(0x060606, 'rubber', -4, 12 - k * 8, -23.1, 34, 3.6, .6, 0)
                for s in (-1, 1):
                    screw(0x77736c, s * 24, s * 18, -23, 4, 'z', -1)
        # Front handle: tube bent over the top, sleeved where it is held.
        hoop = [(-74, -34, -196), (-92, -22, -200), (-98, 10, -204), (-98, 70, -210), (-94, 112, -214), (-76, 132, -216), (-40, 137, -217), (30, 137, -217), (62, 130, -216), (76, 108, -214), (80, 70, -210), (80, 40, -206)]
        hoop = curve(hoop, 5)
        sweep(0x3a3c3e, 'paint', hoop, 9.6, 16)
        sleeve = [p for p in hoop if p[1] > 60 or p[0] < -88 and p[1] > 4]
        ribbed = [10.9 + (.9 if i % 2 else 0) for i in range(len(sleeve))]
        sweep(dark, 'rubber', sleeve, ribbed if not low() else 11.4, 16, limit=.9)
        # Hand guard, standing ahead of the handle.
        guard = [(-88, 60), (-92, 104), (-86, 150), (-66, 172), (40, 172), (62, 156), (70, 118), (66, 84), (50, 84), (54, 116), (48, 146), (34, 156), (-60, 156), (-72, 144), (-77, 104), (-73, 60)]
        with at(0, 0, -258, rx=-.16):
            plate(dark, 'polymer', guard, -6, 5, 2.4, 'z', segments=2)
        for x in (-80, 58):
            pin(0x8a8d8c, 'steel', x, 66, -262, 6, 10, n=16)
        # Rear handle: a closed loop the hand reaches through.
        ribbed_grip(dark, 'polymer', 0x232426, 9)
        plate(dark, 'polymer', [(26, -30), (32, -14), (20, 4), (-10, 14), (-60, 40), (-76, 40), (-76, -6), (-46, -16), (-34, -26), (-30, -34)], -17, 17, 6, segments=3)
        lower = curve([(0, -108, 8), (0, -122, -4), (0, -121, -40), (0, -108, -70), (0, -72, -84), (0, -34, -84), (0, -10, -84)], 4)
        sweep(dark, 'polymer', lower, (17, 9.5), 14, up=(1, 0, 0), section=rounded(2, 2, .7, 4))
        plate(orange, 'polymer', [(18, 0), (-6, 12), (-52, 34), (-66, 33), (-66, 20), (-20, 0)], -18.4, 18.4, 2, segments=2)
        if not low():
            # The throttle lock, on the back of the grip.
            plate(0x3c3f42, 'polymer', [(27, -22), (34, -34), (34, -62), (27, -70)], -8, 8, 2.4)
    trigger(orange, -36, -50, high=30)
    # Guide bar: ground plate, a groove round its rim, a sprocket nose.
    n = 10 if low() else 22
    outline = [(tail_z + 60, bar_y + bar_r - 14), (tail_z + 40, bar_y + bar_r - 4), (tail_z, bar_y + bar_r)] + [(nose_z - bar_r * sin(a), bar_y + bar_r * cos(a)) for a in (pi * k / n for k in range(n + 1))] + [(tail_z, bar_y - bar_r), (tail_z + 40, bar_y - bar_r + 4), (tail_z + 60, bar_y - bar_r + 14)]
    with bloody(spatter((bar_x, bar_y, -560, 120, .8), (bar_x, bar_y + 20, -400, 50, .55))), dusty(spatter((bar_x, bar_y, -300, 90, .6))):
        plate(0x9a9da0, 'ground', outline, bar_x - 2.3, bar_x + 2.3, .8)
        if not low():
            inner = [(z + (6 if z < nose_z else 0), bar_y + (y - bar_y) * .84) for z, y in outline]
            for s in (-1, 1):
                x = bar_x + 2.3 * s
                for z, w in ((-392, 120), (-470, 14), (-494, 14)):
                    flat(block(orange, 'paint', x, bar_y, z, .3, 34, w, 0))
                print_(pale, '18 IN', x + .4 * s, bar_y, -392, 20, s, 'paint')
                for k in range(5):
                    a = pi * (k + .5) / 5
                    lathe(0x6c6f71, 'steel', [(x - .2, 2.6), (x + .4 * s, 2.4)][::s], 'x', 12, y=bar_y + 17 * cos(a), z=nose_z - 17 * sin(a))
                lathe(0x7d8082, 'steel', [(x - .2, 6), (x + .3 * s, 5.8)][::s], 'x', 18, y=bar_y, z=nose_z)
        with layer('chain'), plain():
            saw_chain(0)
    mark('muzzle', bar_x, bar_y, nose_z - bar_r, (0, 0, -1))
    mark('support', -14, 137, -217, (1, 0, 0))
    mark('chainTail', bar_x, bar_y, tail_z)
    mark('chainNose', bar_x, bar_y, nose_z)
    mark('chainRadius', bar_r + 2.6, 0, 0)
    mark('exhaust', -14, 14, -334)
closeups['Chainsaw'] = ((-.5, .55, .32), (-.02, .03, -.27))


# ---- nail gun ------------------------------------------------------------
def nail_gun():
    yellow, dark = 0xd99a22, black
    grime = spatter((0, 0, -220, 80, .6), (0, -100, -170, 90, .4), (0, -150, 10, 60, .4))
    with dusty(grime):
        ribbed_grip(dark, 'polymer', 0x26282a, 9)
        plate(dark, 'polymer', [(38, -4), (30, -34), (-34, -34), (-46, -12), (-62, 0), (-40, 14), (30, 14)], -20, 20, 5, segments=2)
        # Motor and drive housing.
        g = .72
        oval(yellow, 'polymer', [(46, 28, 24, 25), (40, 28, 33, 34), (34, 28, 35.4, 36.4), (-24, 28, 36, 37), (-60, 28, 36, 37), (-96, 28, 34, 35), (-122, 27, 30, 31), (-130, 27, 27, 28)], g, 44)
        oval(dark, 'polymer', [(66, 28, 16, 17), (64, 28, 25, 26), (56, 28, 31, 32), (45, 28, 32.5, 33.5), (42, 28, 32, 33)], g, 40)
        oval(dark, 'polymer', [(-104, 28, 34.6, 35.6), (-108, 28, 36, 37), (-118, 27.5, 33.8, 34.8), (-122, 27, 31, 32)], g, 40)
        if not low():
            for s in (-1, 1):
                for k in range(6):
                    flat(block(0x070708, 'rubber', 35.6 * s, 28, 24 - k * 8, 1.2, 30 - k * 1.6, 3, .3, rx=.25))
                print_(0x1a1a1a, 'PECAN 16', 36.1 * s, 34, -58, 11, s, 'paint')
                flat(block(0x1a1a1a, 'paint', 36.05 * s, 22, -58, .3, 2, 58, 0))
                for z, y in ((38, 48), (38, 8), (-92, 50), (-92, 6)):
                    screw(0x2f3133, 33.6 * s if abs(z) < 60 else 31.5 * s, y, z, 3.4, 'x', s)
            for k in range(5):
                block(0x070708, 'rubber', 0, 28 - 14 + k * 7, 66.2, 26 - 4 * abs(k - 2), 2.6, .6, 0)
        # Magnesium nose: drive tube, depth wheel, work contact and its spring.
        with bloody(spatter((0, 12, -236, 40, .7))):
            lathe(0x7d8082, 'cast', [(-128, 24), (-134, 25), (-146, 22), (-160, 17), (-172, 15)], 'z', 28, y=26, limit=.3)
            lathe(0x9a9da0, 'ground', [(-232, 6.4), (-230, 8), (-170, 8.6)], 'z', 20, y=26)
            bore(0x6d7072, -238, 26, 3.6, 5.4, n=20, depth=10)
            plate(0x6d7072, 'steel', [(-150, 48), (-214, 44), (-228, 36), (-228, 30), (-210, 36), (-150, 40)], -9, 9, .8)
            if not low():
                helix = [(6.4 * cos(t * .9) + 0, 50 + 5.2 * sin(t * .9), -146 - t * .62) for t in range(64)]
                sweep(0x9a9da0, 'bright', helix, .9, 5)
                for s in (-1, 1):
                    screw(0x8a8d8c, 16 * s, 26 + 12, -150, 3.6, 'x', s)
                lathe(dark, 'polymer', [(-17, 9), (-16, 11.4), (16, 11.4), (17, 9)], 'x', 24, y=8, z=-150, shape=lambda a, u: 1 + .07 * cos(a * 12))
                lathe(0xc9531b, 'rubber', [(-240, 7), (-241, 10.6), (-232, 11.4), (-226, 10.4)], 'z', 20, y=26)
        # Battery on the foot of the grip: rails, latch, charge lamps.
        plate(dark, 'polymer', [(-30, -120), (36, -120), (48, -128), (48, -136), (-40, -136), (-40, -128)], -30, 30, 3, segments=2)
        plate(graphite, 'polymer', [(-44, -136), (52, -136), (56, -142), (56, -172), (48, -180), (-40, -180), (-48, -172), (-48, -142)], -36, 36, 4, segments=2)
        plate(yellow, 'polymer', [(-40, -146), (48, -146), (48, -152), (-40, -152)], -37, 37, 1.4)
        if not low():
            print_(0xd9d4c4, '18V', 36.3, -164, 6, 12, 1, 'paint')
            print_(0xd9d4c4, '18V', -36.3, -164, 6, 12, -1, 'paint')
            block(0x111214, 'polymer', 0, -141, 56.6, 30, 6, 2, .8)
            # Belt hook.
            sweep(0x55585a, 'steel', curve([(30, -126, 30), (44, -122, 34), (46, -96, 34), (45, -70, 30), (50, -60, 28)], 4), (1.2, 7), up=(1, 0, 0), section=rounded(2, 2, .4, 3))
    trigger(0xc9531b, -16, -46, high=30)
    with layer('load'), dusty(grime):
        # Drum of collated nails, with a clear door on the left.
        cy, cz, r = -74, -166, 58

        def drum(x, k=1):
            pts = []
            m = 14 if low() else 30
            for j in range(m):
                a = tau * j / m
                y = max(-60.5, r * k * sin(a))
                pts.append((cz + r * k * cos(a), cy + y))
            return pts
        plate(dark, 'polymer', drum(0), -27, 27, 4, segments=2)
        plate(yellow, 'polymer', drum(0, .82), 26, 30, 2, segments=2)
        plate(0x2a2c2e, 'polymer', drum(0, .86), -29, -26, 1.4)
        plate(dark, 'polymer', [(-140, -30), (-140, -10), (-156, 14), (-196, 18), (-200, -8), (-196, -36)], -15, 15, 3)
        if not low():
            # Wound nails, seen edge on through the window.
            for q in range(3):
                rr = 40 - q * 9
                m = 40 - q * 9
                for j in range(m):
                    a = tau * j / m
                    lathe(0xb5904f if q else 0x9a9da0, 'brass' if q else 'bright', [(-29.6, 2), (-28.6, 2.1)], 'x', 6, y=cy + rr * sin(a), z=cz + rr * cos(a), exact=True)
            lathe(0x3c3f42, 'polymer', [(-32, 6), (-31, 9), (-28, 9.6)], 'x', 20, y=cy, z=cz)
            screw(0x8a8d8c, 30, cy, cz, 7, 'x', 1)
    with layer('accent'):
        for k in range(3):
            block(0x59ff7a, 'glow', -9 + k * 6, -146.4, 57, 3, 2, 1, 0)
    # A bright button in the tail cap that knocks back with each nail.
    with layer('motion'):
        lathe(0xc9531b, 'polymer', [(60, 7.6), (69, 7.6), (71, 6)], 'z', 20, y=46)
    mark('muzzle', 0, 26, -242, (0, 0, -1))
    mark('support', 0, -102, -166, (0, 0, -1))
    mark('sight', 0, 82, 0)
closeups['Nail gun'] = ((-.42, .26, .24), (0, -.02, -.09))


# ---- crossbow ------------------------------------------------------------
def crossbow():
    olive, dark = 0x474c38, black
    grime = spatter((0, -20, -300, 80, .35), (0, 0, 250, 70, .4), (0, 20, -480, 70, .4))
    with dusty(grime):
        ribbed_grip(dark, 'polymer', 0x26282a, 9)
        # Trigger housing and receiver.
        plate(olive, 'polymer', [(46, 6), (34, -26), (-34, -30), (-100, -30), (-128, -18), (-160, -12), (-160, 34), (52, 34), (58, 24)], -25, 25, 4, segments=3)
        sweep(dark, 'polymer', curve([(0, -26, -34), (0, -40, -40), (0, -52, -62), (0, -50, -88), (0, -30, -100)], 4), (2.6, 7), up=(1, 0, 0), section=[(b, a) for a, b in rounded(2, 2, .7, 3)])
        # Barrel: an anodised rail with the bolt's groove down the middle.
        prof = [(-19, 28), (19, 28), (19, 40), (15, 44), (4.6, 44), (2.6, 41), (-2.6, 41), (-4.6, 44), (-15, 44), (-19, 40)]
        plate(graphite, 'steel', prof, -478, -40, .7, 'z', limit=.4)
        # Forearm, where the left hand lies.
        oval(olive, 'polymer', [(-446, 6, 20, 22), (-438, 2, 28, 28), (-420, 0, 33, 33), (-400, 0, 34.4, 34), (-220, 0, 34.4, 34), (-196, 2, 32, 32), (-168, 6, 25, 26), (-150, 8, 22, 24)], .55, 36)
        if not low():
            for s in (-1, 1):
                for k in range(9):
                    block(0x111214, 'rubber', 34.4 * s, -4, -236 - k * 19, 1.4, 22, 7, .5, rx=.3)
                for z in (-128, -20, 30):
                    screw(0x5c6062, 25 * s, 14, z, 4, 'x', s)
                print_(0xb9b39c, 'BARTON 175', 25.3 * s, 22, -78, 8, s, 'paint')
                # Finger flanges keep the thumb below the string.
                plate(dark, 'polymer', [(s * 26, 22), (s * 47, 30), (s * 48, 34), (s * 44, 35), (s * 22, 28)], -430, -190, 1.4, 'z')
        # Stock: a strut frame, a comb and a rubber butt.
        frame_ = [(46, 30), (120, 30), (250, 36), (286, 40), (294, 30), (296, -92), (284, -98), (262, -92), (150, -30), (84, -20), (44, -10)]
        st = plate(olive, 'polymer', frame_, -18, 18, 5, segments=3)
        window = [(118, 8), (238, 12), (258, 4), (262, -58), (250, -62), (156, -12), (120, -6)]
        carve(st, raw([place(window, x, 'x') for x in (-30, 30)]))
        plate(dark, 'rubber', [(290, 42), (308, 36), (312, -30), (308, -96), (290, -100)], -20, 20, 5, segments=2)
        plate(dark, 'rubber', [(130, 32), (252, 38), (262, 44), (240, 52), (150, 50), (126, 42)], -16, 16, 6, segments=3)
        # Riser: a forked casting that holds the limbs.
        ri = [(-62, 22), (-56, 44), (-20, 47), (20, 47), (56, 44), (62, 22), (52, 8), (20, 2), (-20, 2), (-52, 8)]
        plate(graphite, 'cast', ri, -500, -462, 3, 'z', segments=2)
        for s in (-1, 1):
            plate(graphite, 'cast', [(s * 44, -500), (s * 84, -492), (s * 88, -478), (s * 80, -466), (s * 44, -462)][::s], 10, 44, 2.4, 'y')
            if not low():
                for y in (18, 36):
                    screw(0x8a8d8c, s * 66, y, -498, 5, 'z', -1)
        # Stirrup for a boot.
        sweep(0x3a3c3e, 'paint', curve([(-36, 14, -496), (-46, 8, -520), (-50, -2, -556), (-38, -8, -580), (0, -9, -588), (38, -8, -580), (50, -2, -556), (46, 8, -520), (36, 14, -496)], 5), 5, 12)
        # Reflex sight on a rib: an open window so nothing hides the street.
        plate(dark, 'steel', [(-8, 34), (8, 34), (8, 74), (-8, 74)], -124, -52, 1.2, 'z')
        if not low():
            for k in range(8):
                block(0x111214, 'steel', 0, 75.5, -122 + k * 10, 20, 3.4, 5.4, .6)
        plate(dark, 'steel', [(-126, 74), (-50, 74), (-50, 82), (-64, 86), (-110, 86), (-126, 82)], -15, 15, 1.4)
        for s in (-1, 1):
            plate(dark, 'steel', [(-124, 80), (-108, 80), (-104, 96), (-106, 124), (-122, 124)], *sorted((s * 17, s * 20.4)), 1)
        plate(dark, 'steel', [(-20.4, 121), (20.4, 121), (18, 126), (-18, 126)], -122, -106, .9, 'z')
        plate(0x8fb2a8, 'glass', [(-17, 84), (17, 84), (17, 121.4), (-17, 121.4)], -116, -114.6, 0, 'z')
        lathe(dark, 'polymer', [(20, 7), (28, 7), (29, 5.6)], 'x', 18, y=88, z=-88)
    trigger(0x8a8d8c, -26, -62, 'steel', 26)
    tip = (292, 28, -352)
    with layer('limbs'), dusty(grime):
        for s in (-1, 1):
            spine = curve([(s * 66, 28, -482), (s * 130, 28, -470), (s * 200, 28, -440), (s * 256, 28, -398), (s * 282, 28, -366), (s * 296, 28, -346)], 5)
            m = len(spine) - 1
            for y in (17, 39):
                rows = [(p[0], y, p[2]) for p in spine]
                sweep(0x2b3026, 'polymer', rows, [(8.6 - 3 * i / m, 4.4 - 1.6 * i / m) for i in range(m + 1)], section=rounded(2, 2, .5, 3), up=(0, 1, 0))
            for q in (1, m - 1):
                x, _, z = spine[q]
                block(dark, 'rubber', x, 28, z, 12, 34, 9, 1.6, ry=-s * .5)
            # Tip blocks, and a silencer on each limb.
            lathe(0x7d8082, 'bright', [(8, 6), (9, 7.4), (47, 7.4), (48, 6)], 'y', 18, x=s * tip[0], z=tip[2])
            if not low():
                lathe(dark, 'rubber', [(44, 5), (46, 10), (54, 11), (57, 7)], 'y', 18, x=s * 200, z=-440)
    with layer('string'), plain(60):
        latch = (0, 46.4, -158)
        # Drawn back to the latch; the served middle is a little thicker.
        for s in (-1, 1):
            a = Vector((s * tip[0], 34, tip[2] + 7))
            b = Vector((s * 9, latch[1], latch[2] - 2.6))
            sweep(0xb8ad8c, 'cloth', [tuple(a.lerp(b, k / 10)) for k in range(11)], 1.7, 8)
            sweep(dark, 'cloth', [tuple(a.lerp(b, k)) for k in (.72, .8, .9, 1)] + [(s * 3, latch[1], latch[2]), (0, latch[1], latch[2])], 2.3, 8)
    # The latch claw over the string.
    plate(0x8a8d8c, 'ground', [(-166, 44), (-152, 44), (-148, 50), (-152, 56), (-164, 52), (-168, 46)], 4.4, 8.4, .8)
    plate(0x8a8d8c, 'ground', [(-166, 44), (-152, 44), (-148, 50), (-152, 56), (-164, 52), (-168, 46)], -8.4, -4.4, .8)
    with layer('load'), plain(60):
        rod(0x1c1d1f, 'polymer', -340, 47.4, 4.2, 356, n=14)
        lathe(0x8a8d8c, 'ground', [(-548, .3), (-526, 5), (-520, 5.4), (-512, 4.3)], 'z', 14, y=47.4)
        for k in range(3):
            with at(0, 47.4, 0, rz=tau * k / 3 + pi / 2):
                plate(0xc2461c if k == 0 else 0xd8d2c0, 'polymer', [(-172, 3.6), (-228, 3.6), (-212, 13), (-178, 14)], -.6, .6, 0)
                if not low():
                    plate(0xa3a6a8, 'ground', [(-514, 4), (-540, 4), (-524, 14), (-514, 15.6)], -.5, .5, 0)
        lathe(0xc2461c, 'polymer', [(-168, 4.4), (-162, 4.2)], 'z', 12, y=47.4)
    with layer('accent'):
        lathe(0xff4a2a, 'glow', [(-114.2, .9), (-113.8, .9)], 'z', 10, y=104)
    mark('sight', 0, 104, 0)
    mark('muzzle', 0, 47, -560, (0, 0, -1))
    mark('support', 0, 0, -300, (0, 0, -1))
    mark('nock', 0, latch[1], latch[2])
    mark('nockRest', 0, 34, tip[2] - 30)
    mark('tip', tip[0], 34, tip[2] + 7)
closeups['Crossbow'] = ((-.42, .42, .3), (0, .02, -.2))


# ---- compound bow --------------------------------------------------------
def compound_bow():
    olive, dark, limb = 0x454a37, black, 0x24261f
    nock = (0, 30, 192)
    axle = (0, 404, 152)
    grime = spatter((0, -200, 0, 80, .4), (0, 330, 0, 60, .3))
    # The window is cut past centre: the riser steps aside where the arrow flies.
    aside = lambda y: 17 * step(8, 34, y) * step(196, 150, y)
    with dusty(grime):
        out = [(26, -300), (6, -304), (-18, -296), (-40, -244), (-46, -200), (-34, -150), (-24, -118), (-22, -100), (-22, -34), (-26, -8), (-40, 14), (-64, 40), (-76, 80), (-76, 130), (-64, 176), (-46, 222), (-34, 262), (-18, 300), (6, 306), (26, 300),
               (24, 262), (4, 226), (-18, 180), (-28, 130), (-28, 84), (-12, 44), (16, 20), (24, 4), (22, -20), (16, -40), (14, -104), (4, -128), (2, -160), (-6, -200), (4, -246), (24, -276)]
        fine = []
        for a, b in zip(out, out[1:] + out[:1]):
            m = 1 if low() else max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 14))
            fine += [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for k in range(m)]
        riser = plate(olive, 'steel', fine, -11, 11, 1.8, segments=2)
        windows = [[(-52, 58), (-64, 86), (-64, 118), (-42, 100), (-40, 78)], [(-62, 134), (-54, 170), (-36, 170), (-42, 132), (-46, 122)], [(-46, 188), (-34, 224), (-14, 232), (-28, 190)], [(-24, 244), (-14, 282), (8, 288), (-2, 250)],
                   [(-32, -160), (-38, -196), (-16, -200), (-10, -164), (-14, -140), (-22, -136)], [(-34, -214), (-22, -258), (-8, -240), (-16, -212)], [(-14, -270), (-6, -290), (14, -288), (0, -262)]]
        if not low():
            for w in windows:
                carve(riser, raw([place(w, x, 'x') for x in (-40, 40)]))
        # Cut flat, then bent, in slices so that every face stays plane.
        for bm in filter(None, (riser.bm, riser.whole)):
            for y in (8, 14, 20, 27, 34, 150, 162, 174, 186, 196):
                bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, y, 0), plane_no=(0, 1, 0), dist=.01)
            for v in bm.verts:
                v.co.x += aside(v.co.y)
        # Grip: two walnut cheeks on the hands' usual volume.
        grip(0x4b2b19, 'wood')
        for s in (-1, 1):
            if not low():
                with raked():
                    screw(0xb08a48, s * 28.2, -58, 2, 3.4, 'x', s, f='brass')
                    screw(0xb08a48, s * 28.2, -104, 2, 3.4, 'x', s, f='brass')
        # Pockets, split limbs, cams.
        for u in (-1, 1):
            flip = (lambda pts: pts) if u > 0 else (lambda pts: [(z, -y) for z, y in pts][::-1])
            plate(graphite, 'steel', flip([(-22, 284), (30, 284), (42, 300), (44, 318), (30, 326), (-14, 320), (-26, 306)]), -21, 21, 3, segments=2)
            lathe(0x8a8d8c, 'steel', [(320 * u, 7), (330 * u, 7), (332 * u, 5.6)][::u], 'y', 18, z=-4)
            if not low():
                lathe(0x0a0a0b, 'rubber', [(331.8 * u, 3.4), (332.3 * u, 3.4)][::u], 'y', 6, z=-4, exact=True)
                print_(0xb9b39c, 'BARTON', 21.3, 305 * u, 10, 7, 1, 'paint')
    with layer('limbs'), dusty(grime):
        for u in (-1, 1):
            for s in (-1, 1):
                path = curve([(s * 14, u * 306, -6), (s * 14, u * 330, 24), (s * 14, u * 360, 66), (s * 14, u * 386, 112), (s * 14, u * 404, 154), (s * 14, u * 408, 163)], 5)
                m = len(path) - 1
                sweep(limb, 'polymer', path, [(5.6 - .8 * i / m, 5.6 - 1.6 * i / m) for i in range(m + 1)], section=rounded(2, 2, .5, 3), up=(1, 0, 0))
                if not low():
                    x, y, z = path[len(path) // 2]
                    block(olive, 'polymer', x, y, z, 11.8, 30, 11, .6, rx=-u * .98)
            lathe(0x9a9da0, 'bright', [(-21, 3), (-20, 3.6), (20, 3.6), (21, 3)], 'x', 14, y=u * axle[1], z=axle[2])
    with layer('cams'):
        for u in (-1, 1):
            ring_ = []
            m = 18 if low() else 48
            egg = lambda a: 34 + 6 * cos(a - .5) + 2.4 * cos(2 * a)
            for j in range(m):
                a = tau * j / m
                ring_.append((axle[2] + 5 + egg(a) * cos(a), u * (axle[1] + egg(a) * sin(a))))
            for x, k in ((-4.4, 1.04), (4.4, 1.04)):
                pts = [(axle[2] + (z - axle[2]) * k, u * axle[1] + (y - u * axle[1]) * k) for z, y in ring_]
                w = plate(0x6d7072 if x < 0 else 0x7d8082, 'ground', pts, x - 1.3, x + 1.3, .5)
                if not low():
                    for a0, a1, r0, r1 in ((.4, 1.5, 13, 27), (2, 3.1, 13, 25), (3.7, 5.6, 13, 25)):
                        hole = [(axle[2] + 5 + r1 * cos(a0 + (a1 - a0) * j / 6), u * (axle[1] + r1 * sin(a0 + (a1 - a0) * j / 6))) for j in range(7)] + [(axle[2] + 5 + r0 * cos(a1 - (a1 - a0) * j / 4), u * (axle[1] + r0 * sin(a1 - (a1 - a0) * j / 4))) for j in range(5)]
                        carve(w, raw([place(hole, q, 'x') for q in (-10, 10)]))
            plate(dark, 'steel', ring_, -3.2, 3.2, 0)
            lathe(dark, 'steel', [(-9, 7), (-8, 9), (8, 9), (9, 7)], 'x', 18, y=u * axle[1], z=axle[2])
    # String and cables run between the cams.
    sz = nock[2]
    with layer('string'), plain(60):
        for y0, y1, r, c in ((-398, -120, 1.35, 0x8a7a3a), (-120, -20, 1.35, 0x8a7a3a), (-20, 78, 2, dark), (78, 180, 1.35, 0x8a7a3a), (180, 398, 1.35, 0x8a7a3a)):
            sweep(c, 'cloth', [(0, y0 + (y1 - y0) * k / 8, sz) for k in range(9)], r, 7)
        if not low():
            # Loop at the nocking point, peep sight, whiskers that hush it.
            sweep(0x9c2f1c, 'cloth', curve([(0, 38, sz), (0, 38, sz + 7), (0, 30, sz + 13), (0, 22, sz + 7), (0, 22, sz)], 4), 1.5, 7)
            lathe(dark, 'polymer', [(sz - 4, 3), (sz - 3, 5.6), (sz + 3, 5.6), (sz + 4, 3)], 'z', 18, y=126, shape=None)
            for y in (-210, 236):
                for k in range(9):
                    a = tau * k / 9
                    sweep(0x26272a, 'rubber', [(0, y, sz), (10 * cos(a), y + 5 * sin(3 * a), sz + 10 * sin(a))], .9, 4)
    for s in (-1, 1):
        sweep(0x3a3b36, 'cloth', [(s * 5, -396, 146 + 6 * s), (12 + s * 2.4, -60, 122), (12 + s * 2.4, 60, 122), (-s * 5, 396, 146 - 6 * s)], 1.5, 7)
    with dusty(grime):
        # Cable guard rod and slide.
        rod(0x2b2d30, 'steel', 72, -14, 4, 124, x=13, n=14)
        block(dark, 'polymer', 13, -14, 122, 14, 16, 12, 2.4)
        # Stabiliser below the grip, reaching forward.
        rod(0x1b1c1e, 'polymer', -118, -138, 7, 150, n=18)
        lathe(dark, 'rubber', [(-226, 9), (-224, 14), (-204, 15), (-196, 12), (-192, 8)], 'z', 24, y=-138, shape=None if low() else (lambda a, u: 1 + .05 * cos(a * 10)))
        lathe(0x8a8d8c, 'bright', [(-46, 9), (-34, 9.6)], 'z', 18, y=-138)
        # Arrow rest: an arm from the riser with a soft ring of bristles.
        block(dark, 'steel', 14, 14, -14, 14, 9, 26, 1.4)
        ringp = [(15 * cos(a), 30 + 15 * sin(a), -20) for a in (tau * k / 24 for k in range(24))]
        sweep(dark, 'polymer', ringp, 3, 10, closed=True)
        if not low():
            for k in range(18):
                a = tau * k / 18
                sweep(0x3a3c40, 'cloth', [(13 * cos(a), 30 + 13 * sin(a), -20), (4.6 * cos(a), 30 + 4.6 * sin(a), -19)], 1, 4)
        # Sight: a round guard with three fibre pins down its middle.
        block(dark, 'steel', 26, 84, -92, 5, 14, 60, 1)
        ring_ = [(24 * cos(a), 80 + 24 * sin(a), -122) for a in (tau * k / 32 for k in range(32))]
        sweep(dark, 'polymer', ring_, (3.4, 6), 10, closed=True, up=(0, 0, 1), section=rounded(2, 2, .6, 3))
        for k, y in enumerate((88, 80, 72)):
            sweep(0x2a2c2e, 'steel', [(23, y - 3, -122), (8, y - 1, -122), (0, y, -122)], .8, 5)
        # Quiver on the outside: hood, grip and three arrows, fletching down.
        block(dark, 'polymer', 32, 208, -40, 28, 12, 20, 2)
        plate(dark, 'polymer', [(30, 196), (62, 196), (66, 214), (66, 262), (58, 274), (34, 274), (26, 262), (26, 214)], -58, -30, 5, 'z', segments=2)
        block(dark, 'rubber', 40, -160, -36, 48, 11, 16, 2)
        for j in range(3):
            x = 36 + j * 11
            with plain(60):
                lathe(0x1c1d1f, 'polymer', [(-330, 3), (210, 3)], 'y', 10, x=x, z=-46 + 5 * (j % 2))
            for k in range(3):
                with at(x, 0, -46 + 5 * (j % 2), ry=tau * k / 3 + j):
                    plate(0xc2461c if k == 0 else 0xd8d2c0, 'polymer', [(3, -318), (11, -312), (10, -280), (3, -262)], -.5, .5, 0, 'z')
    with layer('accent'):
        for y, c in ((88, 0x9cff6a), (80, 0xffd35c), (72, 0xff6a5c)):
            lathe(c, 'glow', [(-121, 1.3), (-119.4, 1.2)], 'z', 8, y=y)
    with layer('load'), plain(60):
        rod(0x1c1d1f, 'polymer', -166, 30, 3.4, 700, n=12)
        lathe(0xc2461c, 'polymer', [(176, 3.5), (190, 3.7), (193, 2.4)], 'z', 12, y=30)
        for k in range(3):
            with at(0, 30, 0, rz=tau * k / 3 + pi / 2):
                plate(0xc2461c if k == 0 else 0xd8d2c0, 'polymer', [(164, 3), (112, 3), (128, 13), (160, 14.6)], -.5, .5, 0)
                plate(0xa3a6a8, 'ground', [(-514, 3), (-548, 1.6), (-528, 13), (-514, 15)], -.5, .5, 0)
        lathe(0x8a8d8c, 'ground', [(-562, .3), (-540, 3.4), (-512, 4)], 'z', 12, y=30)
    mark('sight', 0, 80, 0)
    mark('muzzle', 0, 30, -565, (0, 0, -1))
    mark('nock', *nock)
    mark('nockDrawn', 0, 34, 430)
    mark('camTop', *axle)
    mark('camBottom', 0, -axle[1], axle[2])
closeups['Compound bow'] = ((-.7, .3, .62), (0, .05, .02))

items = tidy({'Chainsaw': chainsaw, 'Nail gun': nail_gun, 'Crossbow': crossbow, 'Compound bow': compound_bow}, .3)
