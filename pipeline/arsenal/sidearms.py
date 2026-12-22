"""The handguns. Fictional designs: outer skins only.

The right glove closes on the shared grip (kit.grip), so nothing else may
stand in its way below y -36 in front or below y -18 behind.
"""
from math import pi, sin, cos, tau

from kit import *

ink, coal, blued, slate, silver = 0x1b1d20, 0x26292c, 0x23272d, 0x43484d, 0x9a9fa3
black, rubber = 0x121314, 0x1a1a1b
olive, sand = 0x4a5140, 0x94836a
walnut, dark_walnut = 0x5a3c28, 0x40291b
brass, copper = 0xb98f47, 0xa4582c
cream = 0xe8e2c8


def guard(path, c=coal, f='steel', w=4.6, thick=1.9):
    """The bow of a trigger guard through (z, y) points."""
    s = sweep(c, f, curve([(0, y, z) for z, y in path], 5), (w, thick), up=(1, 0, 0), section=rounded(2, 2, .8, 4))
    return s


def trigger(z, y, long=23, c=ink, blade=False, w=3.2):
    """A curved trigger as a part of its own, hung from a pin at (y, z)."""
    mark('trigger', 0, y, z, (1, 0, 0))
    with layer('trigger'):
        path = curve([(0, y + 3, z + 2), (0, y - long * .3, z - 1), (0, y - long * .65, z - 1.5), (0, y - long * .88, z - 5), (0, y - long, z - 8.5)], 5)
        n = len(path)
        s = sweep(c, 'steel', path, [(3.4 - 1.5 * i / n, w) for i in range(n)], up=(0, 0, 1), section=rounded(2, 2, .7, 4))
        if blade and not low():
            sweep(0x2a2d30, 'polymer', [(0, p[1], p[2] - 1.1) for p in path[4:-4]], (2.4, 1.1), up=(0, 0, 1), section=rounded(2, 2, .6, 3))
    return s


def looking(y, z, front, far):
    """Mark the line of sight: from a rear sight at (y, z) to the front one's tip."""
    mark('sight', 0, y, z, (0, front - y, far - z))
    mark('bead', 0, front, far)


def notch_sight(y, z, w=9, h=7.5, c=ink, deep=9, gap=3.2, dots=True):
    """A square rear notch with two pale dots, top edge at y, with light to
    either side of the post that stands in it."""
    cut = min(5, h - 1.2)
    s = plate(c, 'steel', [(-w, y - h), (w, y - h), (w - 1, y), (gap, y), (gap, y - cut), (-gap, y - cut), (-gap, y), (-w + 1, y)], z - deep, z, .25, 'z')
    s.wear = .5
    if dots and not low():
        for x in (-(w + gap) / 2 + .3, (w + gap) / 2 - .3):
            lathe(0x0a0a0a, 'polymer', [(z, 1.5), (z + .12, 1.4)], 'z', 16, x=x, y=y - 2.4, exact=True)
            lathe(cream, 'paint', [(z, 1.05), (z + .3, .9)], 'z', 14, x=x, y=y - 2.4, exact=True)


def post_sight(y, z, h=7, dot=0xff7a2c, c=ink, w=1.8):
    plate(c, 'steel', [(z - 8, y - h), (z + 5, y - h), (z + 1.4, y), (z - 2.2, y)], -w, w, .25)
    if dot and not low():
        lathe(0x0a0a0a, 'polymer', [(z + 2.2, 1.25), (z + 2.75, 1.2)], 'z', 14, x=0, y=y - 1.9, exact=True)
        lathe(dot, 'glow', [(z + 2.6, .8), (z + 3, .7)], 'z', 12, x=0, y=y - 1.9, exact=True)


def pins(spots, x, c=slate, f='steel'):
    """Cross pins, domed, some with a hex recess: (z, y, radius)."""
    for z, y, r in spots:
        for s in (-1, 1):
            lathe(c, f, [(-s * 1.4, r), (s * .1, r), (s * .55, r * .7)] if s > 0 else [(1.4, r), (-.1, r), (-.55, r * .7)], 'x', 18, x=s * x, y=y, z=z)
            if not low() and r > 2.4:
                pin(0x0a0a0a, 'rubber', s * (x + .5), y, z, r * .42, .3, n=6)


def round_tip(c, z, r, y, x=0, long=18, flat=.25):
    """A bullet nose pointing down -z from its case mouth at z."""
    lathe(c, 'brass', [(z - long, r * flat), (z - long * .97, r * (flat + .16)), (z - long * .8, r * .66), (z - long * .55, r * .87), (z - long * .25, r * .98), (z, r)], 'z', 20, x=x, y=y)


def cartridge(z, y, r=4.9, long=20, x=0, nose=9, case=brass, tip=copper, back=None):
    """A round lying along z, its head at z, nose toward -z."""
    lathe(case, 'brass', [(z - long, r * .95), (z - 2.6, r), (z - 2.2, r * .84), (z - 1.4, r * .84), (z - 1.2, r * 1.02), (z - .2, r * 1.02), (z, r * .92)], 'z', 24, x=x, y=y, bevel=0)
    if not low():
        lathe(back or 0xc9a565, 'brass', [(z - .1, r * .44), (z + .06, r * .4)], 'z', 16, x=x, y=y, exact=True)
        lathe(0x1b1408, 'rubber', [(z - .1, r * .5), (z + .03, r * .47)], 'z', 16, x=x, y=y, exact=True)
    if nose:
        round_tip(tip, z - long, r * .93, y, x, nose)


def pistol():
    """A full-size service pistol: steel slide on a polymer frame."""
    frame, slide = 0x25272a, 0x33373b
    bore_y, top = 22, 35.5
    mark('muzzle', 0, bore_y, -160)
    mark('eject', 13, 29, -20)
    mark('chamber', 0, bore_y, -42)
    looking(42.5, 32, 42.5, -148)
    g = grip(frame, 'polymer', 0x1d1f21, 'stipple')
    # Frame rails, dust cover and tang.
    body = plate(frame, 'polymer', [(-146, 6), (29, 6), (30, -4), (24, -11), (8, -15), (-20, -24), (-29, -32), (-33, -15), (-84, -13), (-95, -10), (-143, -10), (-146, -7)],
                 -12.4, 12.4, 1.7, segments=3)
    plate(frame, 'polymer', [(16, 5.4), (32, 5.4), (43, 2.6), (49.5, -2.5), (50, -6), (45, -8.5), (36, -10), (28, -16), (18, -18)], -8.2, 8.2, 3, segments=3)
    guard([(-86, -11), (-92, -17), (-93.5, -27), (-88, -34), (-78, -36), (-56, -36), (-42, -35.4), (-33, -32), (-27, -30)], frame, 'polymer', 4.4, 2.1)
    trigger(-51, -3, 27, blade=True)
    if not low():
        cuts = []
        for z in (-134, -122, -110):
            cuts.append(cutter(block, 0, -11, z, 40, 6, 5.2, 0))
        for s in (-1, 1):
            cuts.append(cutter(plate, [(-150, -7.6), (-100, -7.6), (-100, -4), (-150, -4)], *sorted((s * 10.6, s * 14)), 0))
            # A shallow scallop over the trigger for the resting finger.
            cuts.append(cutter(plate, [(z, y) for z, y in ((-74, -6), (-70, -10.5), (-44, -12), (-40, -7), (-44, -2), (-68, -1))], *sorted((s * 11.7, s * 14)), 0))
        body.cut(*cuts)
        body.bevel = .7
        # A steel serial plate let into the dust cover.
        plate(0x8d9195, 'ground', [(-5, -140), (5, -140), (5, -138), (-5, -138)], -10.6, -10.2, .1, 'y')
        for s in (-1, 1):
            # Takedown lever, slide stop, magazine catch.
            plate(coal, 'steel', [(-78, 1.6), (-66, 1.6), (-65, -1), (-68, -3.4), (-78, -3)], *sorted((11.6 * s, 14 * s)), .5, segments=2)
            for k in range(3):
                block(0x111214, 'steel', 14 * s, -.8, -75.4 + k * 2.4, .5, 3, .9, .15)
        lever = plate(coal, 'steel', [(-48, 3.6), (-22, 3.6), (-12, 5.4), (-6, 5.2), (-6, 1.6), (-20, -1.6), (-46, -1.8), (-50, .6)], -14.2, -11.8, .5, segments=2)
        for k in range(5):
            block(0x111214, 'steel', -14.3, 3.4, -8 - k * 2.1, .5, 3.6 - .4 * k, .9, .15)
        lathe(coal, 'steel', [(-13.9, 4), (-12.9, 4.4), (-11, 4.4)], 'x', 28, y=-24, z=-28)
        pins([(-20, -8, 1.9), (-62, -4.4, 1.7), (15, -10, 1.7)], 12.2, 0x1a1b1d, 'polymer')
    # The barrel stands still while the slide runs back over it.
    rod(0x7d8286, 'ground', -88, bore_y, 7.4, 140, n=36)
    hood = plate(0x7d8286, 'ground', [(-7.6, 15), (7.6, 15), (7.6, 30.4), (5, 33.2), (-5, 33.2), (-7.6, 30.4)], -52, -19, .7, 'z', segments=2)
    bore(0x6d7175, -160, bore_y, 4.7, 2.7, n=36)
    rod(0x3a3d40, 'steel', -150, 10.2, 3.6, 12, n=20)
    with layer('motion'):
        outline = [(-12.4, 6.4), (-12.9, 8), (-12.9, 26), (-11.6, 29.6), (-7.8, 34.4), (-6, top), (6, top), (7.8, 34.4), (11.6, 29.6), (12.9, 26), (12.9, 8), (12.4, 6.4)]
        body = solid(slide, 'steel', [[(x * u, 6.4 + (y - 6.4) * v, z) for x, y in outline]
                                      for z, u, v in ((-157.5, .86, .94), (-154, .93, .975), (-147, 1, 1), (35, 1, 1), (37.4, .97, .985))], .55, 2, smooth=.3)
        if not low():
            # Ejection port, muzzle and recoil rod openings, the lightening cuts.
            body.cut(cutter(plate, [(-49, 21), (-18.5, 21), (-18.5, 60), (-49, 60)], -7.7, 30, 0), cutter(rod, -156, bore_y, 7.9, 40, 0, 36, 0),
                     cutter(rod, -156, 10.2, 4.1, 30, 0, 24, 0), cutter(block, 0, 5, -156, 11, 8, 12, 0),
                     *[cutter(plate, [(z, 28), (z + 13, 28), (z + 15.5, 33), (z + 15.5, 60), (z + 2.5, 60), (z + 2.5, 33)], *sorted((s * 7.7, s * 30)), 0)
                       for z in (-126, -104, -82) for s in (-1, 1)])
            grooves(body, [30.5 - k * 3.9 for k in range(7)], 5, 30, 12.9, .9, 2, .16)
            grooves(body, [-140 + k * 3.9 for k in range(4)], 5, 28, 12.9, .9, 2, .16)
            body.bevel, body.limit = .28, .5
            # Fine glare lines along the top, the extractor, the back plate.
            for x in range(-4, 5):
                block(0x191b1d, 'steel', x * 1.05, top + .02, -61, .42, .3, 155, 0)
            plate(0x595e62, 'ground', [(-18, 23), (12, 23), (12, 19.6), (-6, 19.6), (-18, 18.6)], 11.9, 13.3, .35, segments=2)
            plate(0x1e2022, 'polymer', [(-7.4, 9), (7.4, 9), (8, 12), (8, 25), (5.4, 30), (-5.4, 30), (-8, 25), (-8, 12)], 36, 38.1, .5, 'z', segments=2)
            lathe(0x0b0c0d, 'rubber', [(38, 3.1), (38.2, 2.9)], 'z', 24, y=20)
            lathe(0x8a8e92, 'ground', [(37.5, 2.3), (38.9, 2.1), (39.2, 1.5)], 'z', 20, y=20)
            stamp(0x8b9094, 'PECAN ST ARMS', -12.94, 16.6, -84, 3.4, -1, 'ground')
            stamp(0x8b9094, 'AUSTIN TEX', -12.94, 11.6, -84, 2.1, -1, 'ground')
            stamp(0x8b9094, 'M9  9 MM', 12.94, 14, -84, 2.8, 1, 'ground')
        notch_sight(42.5, 32)
        post_sight(42.5, -147)
    mark('mag', 0, -80, 0, (0, -1, rake))
    with layer('load'), raked():
        # The floor plate, and the tube above it that shows when it is out.
        plate(ink, 'polymer', [(-31, -127.4), (30, -127.4), (32, -130), (32, -135), (28, -138), (-33, -138), (-38, -134), (-36, -130)], -17.4, 17.4, 1.8, segments=3)
        plate(0x3c4044, 'steel', [(-25, -129), (23, -129), (23, -24), (18, -18), (-17, -13), (-25, -18)], -10.6, 10.6, 1.8, segments=3)
        if not low():
            for k in range(6):
                for s in (-1, 1):
                    pin(brass, 'brass', 10.6 * s, -40 - k * 13, 15, 1.9, .3, n=16)
                    pin(0x101112, 'rubber', 10.6 * s, -40 - k * 13, 15, 2.5, .16, n=16)
        with at(0, -12.5, 18, rx=.08):
            cartridge(0, 0, 4.8, 19, nose=10)


def revolver():
    """A large double-action revolver in stainless steel with walnut grips."""
    st, dk = 0xb4b7b8, 0x8b8e90
    axis_y, orbit = 11, 12.2
    bore_y = axis_y + orbit
    mark('muzzle', 0, bore_y, -196)
    mark('chamber', 0, bore_y, -14)
    mark('eject', 0, axis_y, 4, (0, 0, 1))
    looking(47, 3.6, 47, -183.5)
    grip(walnut, 'wood', walnut, 'chequer', brass)
    # Frame: top strap, window, recoil shield and backstrap in one forging.
    frame = plate(st, 'ground', [(-60, -13), (-66, -6), (-66, 5), (-59, 6), (-59, -10.6), (-12, -10.6), (-12, 32), (-59, 32), (-66, 32), (-66, 38.4), (6, 38.4),
                                 (14, 35), (19, 28), (23, 17), (29, 7), (36, 0), (38, -6), (34, -12), (25, -15), (10, -18), (-20, -26), (-28, -33), (-33, -20), (-44, -14)],
                  -8.6, 8.6, 1.5, segments=3)
    plate(st, 'ground', [(-12, -11), (-12, 30), (-6, 33), (4, 32), (14, 22), (18, 6), (17, -11), (10, -14), (-6, -14)], -14, 14, 3.6, segments=3)
    guard([(-59, -12), (-66, -18), (-68, -26), (-63, -33.6), (-50, -36), (-38, -35), (-30, -31), (-26, -28)], st, 'ground', 4, 1.9)
    trigger(-42, -8, 24, 0x9a9da0, w=3.4)
    if not low():
        # The side plate's seam and its screws, the cylinder latch.
        both(st, 'ground', [(-7, -9), (-7, 20), (0, 25), (9, 20), (13, 6), (12, -9)], 13.6, .55, .3)
        screws(dk, 14, 2, 14.2, 2.2, f='bright', turn=.3)
        screws(dk, -6, 9, 14.2, 1.9, f='bright', turn=1.3)
        screws(dk, -28, -2, 8.6, 1.9, f='bright', turn=.8)
        latch = plate(dk, 'ground', [(-10, 16), (2, 16), (5, 12.4), (1, 8), (-10, 9)], -17.6, -13.8, .8, segments=2)
        for k in range(5):
            block(0x55585a, 'steel', -17.7, 12.4, -8.4 + k * 2, .5, 5, .8, .15)
        stamp(0x55585a, 'PECAN ST ARMS', -8.66, 36.6 - 1.6, -36, 2, -1, 'steel')
    # Heavy barrel, full under-lug, ventilated rib.
    lathe(st, 'ground', [(-195, 6.6), (-195.8, 7.6), (-194, 9), (-191, 9.4), (-74, 9.8), (-66, 10.6), (-62, 10.8)], 'z', 44, y=bore_y)
    plate(st, 'ground', [(-62, 17), (-188, 17), (-192, 13), (-192, 6), (-186, 2.6), (-76, 2.6), (-66, -2), (-62, -6)], -6.2, 6.2, 2.2, segments=3)
    bore(dk, -196.4, bore_y, 4.7, 2, n=36)
    rib = plate(st, 'ground', [(-62, 30), (-62, 37.4), (-190, 37.4), (-193, 34), (-193, 30)], -3.4, 3.4, .5, segments=2)
    if not low():
        rib.cut(*[cutter(plate, [(z + a, 32.6 + b) for a, b in rounded(16, 2.9, 1.4, 5)], -9, 9, 0) for z in (-82, -105, -128, -151, -174)])
        for k in range(38):
            block(0x5b5e60, 'steel', 0, 37.42, -69 - k * 2.6, 4.6, .24, 1, 0)
        stamp(0x55585a, '.357 MAGNUM', 9.86, 23.6, -120, 3, 1, 'steel')
        stamp(0x55585a, 'AUSTIN TEX', -9.86, 23.6, -120, 3, -1, 'steel')
    # Ramp and blade in front, an adjustable leaf behind.
    plate(ink, 'steel', [(-190, 37), (-160, 37), (-170, 40), (-182.6, 47), (-185, 47), (-187, 44)], -1.9, 1.9, .3)
    if not low():
        with at(0, 43.2, -176.4, rx=-.55):
            block(0xf0562a, 'glow', 0, 0, 0, 2.2, .8, 8, .15)
    plate(ink, 'steel', [(-26, 38), (4, 38), (4, 42), (-4, 43.4), (-26, 40)], -5, 5, .5)
    notch_sight(47, 3.6, 8, 6, ink, 3.6)
    if not low():
        lathe(slate, 'steel', [(41, 1.7), (42.4, 1.7), (42.8, 1.2)], 'y', 16, x=0, z=-13)
        lathe(slate, 'steel', [(6.8, 1.5), (7.6, 1.3)], 'x', 14, y=42, z=0)
    mark('hammer', 0, 6, 15, (1, 0, 0))
    with layer('motion'):
        # The exposed hammer, its spur cut for the thumb.
        plate(dk, 'ground', [(8, 6), (9, 26), (6, 34), (10, 38), (16, 37), (22, 38.6), (29, 42.4), (36, 43.6), (37, 41), (31, 37), (26, 30), (22, 18), (21, 6)], -3.4, 3.4, 1, segments=2)
        with at(0, 42.8, 32.5, rx=.2):
            pad = block(dk, 'ground', 0, 0, 0, 10.4, 2.4, 11, .9, 2)
            if not low():
                for k in range(6):
                    block(0x4a4d4f, 'steel', 0, 1.3, -4 + k * 1.6, 8.8, .5, .7, .12)
    mark('cylinder', 0, axis_y, -34, (0, 0, 1))
    mark('crane', -9, -7, -62, (0, 0, 1))
    with layer('cylinder'):
        drum = lathe(st, 'ground', [(-55.6, 16.6), (-54.6, 18.3), (-52, 19.5), (-14, 19.5), (-13, 18.8)], 'z', 96, y=axis_y, bevel=.35, segments=2)
        drum.grain = 'z'
        if not low():
            flutes = [cutter(lathe, [(-70, 7.2), (-30, 7.2), (-26, 6), (-23.4, 3.4), (-22.8, .3)], 'z', 24, x=24.6 * cos(a), y=axis_y + 24.6 * sin(a))
                      for a in (k * tau / 6 for k in range(6))]
            stops = [cutter(block, 20 * cos(a), axis_y + 20 * sin(a), -16.6, 2, 3, 5, 0, rz=a) for a in ((k + .5) * tau / 6 for k in range(6))]
            holes = [cutter(pin, orbit * sin(a), axis_y + orbit * cos(a), -55, 4.75, 9, 'z', 24, 0) for a in (k * tau / 6 for k in range(6))]
            drum.cut(*flutes, *stops, *holes)
            for k in range(6):
                a = k * tau / 6
                lathe(0x070707, 'rubber', [(-52.4, 4.7), (-51.6, 4.7)], 'z', 18, x=orbit * sin(a), y=axis_y + orbit * cos(a), exact=True)
            # Ratchet star at the back.
            lathe(dk, 'ground', [(-13.4, 7), (-12.2, 7), (-11.9, 6.4)], 'z', 36, y=axis_y, shape=lambda a, u: 1 - .2 * (cos(6 * a) > .2), limit=2)
        rod(dk, 'ground', -78, axis_y, 3, 46, n=20)
        lathe(dk, 'knurl', [(-103, 2.6), (-102, 3.7), (-95, 3.7), (-94, 3)], 'z', 24, y=axis_y)
        # The crane it swings on.
        plate(st, 'ground', [(-64, -6), (-58.6, -6), (-58.6, 13), (-64, 13)], -5, 5, .8, segments=2)
    with layer('load'):
        # Six rounds seated in the drum: their heads show behind it.
        for k in range(6):
            a = k * tau / 6
            x, y = orbit * sin(a), axis_y + orbit * cos(a)
            lathe(brass, 'brass', [(-46, 4.55), (-13.2, 4.7), (-13.1, 5.5), (-12, 5.5), (-11.8, 5.1)], 'z', 22, x=x, y=y)
            round_tip(copper, -46, 4.4, y, x, 7, .5)
            if not low():
                lathe(0xc9a565, 'brass', [(-11.9, 2.2), (-11.6, 2)], 'z', 14, x=x, y=y, exact=True)
                lathe(0x1b1408, 'rubber', [(-11.9, 2.6), (-11.7, 2.4)], 'z', 14, x=x, y=y, exact=True)
    with layer('loader'):
        # The speed loader that brings them: seen only while it's used.
        if not low():
            lathe(black, 'polymer', [(-11.5, 15.6), (-10.5, 17), (-3, 17), (-1.6, 15), (-1, 11), (10, 10)], 'z', 40, y=axis_y, bevel=.4)
            lathe(ink, 'knurl', [(9, 9.4), (10, 10.6), (22, 10.6), (23.4, 9)], 'z', 40, y=axis_y, bevel=.4)


def flare_gun():
    """A single-shot signal pistol in safety orange."""
    o, d = 0xe2571b, 0xb8420f
    y = 20
    mark('muzzle', 0, y, -172)
    mark('chamber', 0, y, -30)
    mark('eject', 0, y, -26, (0, 0, 1))
    mark('hinge', 0, -4, -78, (1, 0, 0))
    looking(47, -34, 47, -158.5)
    grip(o, 'polymer', d, 'stipple')
    plate(o, 'polymer', [(-26, 38), (6, 36), (20, 30), (27, 20), (29, 7), (36, 1), (39, -5), (35, -11), (25, -15), (10, -18), (-20, -26), (-28, -33), (-33, -20), (-40, -12),
                         (-86, -11), (-90, -6), (-88, 1), (-30, 1)], -12, 12, 2.4, segments=3)
    guard([(-80, -11), (-87, -18), (-88, -27), (-82, -34), (-70, -36), (-50, -36), (-38, -34.6), (-30, -31), (-26, -29)], o, 'polymer', 4.8, 2.2)
    trigger(-50, -7, 25, ink)
    pin(slate, 'steel', 0, -4, -78, 4.4, 26.4, n=24)
    screws(slate, 14, 12, 12, 2.5)
    screws(slate, -14, -4, 12, 2.5, turn=1.1)
    screws(slate, 8, -20, 12, 2.2, turn=2)
    if not low():
        # Mould line and ribs, the barrel latch.
        both(o, 'polymer', [(-24, 6), (-24, 30), (2, 29), (14, 22), (19, 8), (16, 2)], 11.6, .8, .5)
        plate(coal, 'steel', [(-24, 40.6), (-4, 40), (0, 37), (-24, 37.6)], -6, 6, .7, segments=2)
        for k in range(4):
            block(ink, 'steel', 0, 40.7 - .06 * k, -18 + k * 3, 10, .7, 1, .2)
        stamp(0x7a2a08, '12 GA SIGNAL', -12.44, 25, -6, 2.3, -1, 'polymer')
        stamp(0x7a2a08, 'AIM UP', 12.44, 18, -4, 3.4, 1, 'polymer')
    with layer('barrels'):
        tube = lathe(o, 'polymer', [(-28, 14.6), (-29, 17.4), (-31, 18.2), (-150, 17.4), (-153, 18), (-156, 20.2), (-168, 20.2), (-171, 19.4), (-172, 17.6), (-171.6, 14.2), (-160, 13.8)],
                     'z', 48, y=y)
        lathe(0x0b0a09, 'rubber', [(-160.6, 13.9), (-159.4, 13.9)], 'z', 36, y=y, exact=True)
        plate(o, 'polymer', [(-34, 6), (-94, 6), (-94, -2), (-86, -9), (-72, -8), (-60, 0), (-36, 3)], -7.6, 7.6, 1.8, segments=3)
        lathe(slate, 'steel', [(-28.4, 13.4), (-27.4, 14.6), (-27, 14.2)], 'z', 36, y=y)
        if not low():
            for k in range(4):
                lathe(d, 'polymer', [(-167.2 + k * 3, 20), (-166.6 + k * 3, 20.9), (-165.6 + k * 3, 20.9), (-165 + k * 3, 20)], 'z', 48, y=y)
            # A worn instruction label: bars where the words were.
            label = lambda z0, z1, a0, a1, c, r, n=9: solid(c, 'paper', [[(s_ * q * cos(a), y + q * sin(a), z) for q, a in
                                                            [(r, a0 + (a1 - a0) * i / n) for i in range(n + 1)] + [(r - .4, a1 - (a1 - a0) * i / n) for i in range(n + 1)]] for z in (z0, z1)])
            for s_ in (-1, 1):
                label(-136, -52, -.45, .75, 0xe6dfc8, 18.35)
                label(-66, -56, -.25, .55, 0xb8231a, 18.5)
                for k, w in enumerate((56, 44, 60, 36)):
                    label(-130, -130 + w, .50 - k * .2, .56 - k * .2, 0x3a332c, 18.5, 3)
        plate(d, 'polymer', [(-166, 39), (-152, 39), (-156, 47), (-161, 47)], -2.2, 2.2, .3, segments=2)
        rear = plate(ink, 'polymer', [(-46, 37), (-32, 37), (-34, 47), (-41, 47)], -7.4, 7.4, .5, segments=2)
        if not low():
            rear.cut(cutter(block, 0, 47, -38, 7, 11, 30, 0))
            rear.bevel = .3
    mark('hammer', 0, 14, 16, (1, 0, 0))
    with layer('motion'):
        plate(coal, 'steel', [(12, 14), (10, 28), (16, 34), (22, 34), (26, 39.4), (35, 44), (39, 42.2), (33, 35.6), (29, 27), (27, 14)], -3.6, 3.6, .9, segments=2)
        if not low():
            for k in range(5):
                with at(0, 41.4 + k * .66, 31 + k * 1.35, rx=.5):
                    block(ink, 'steel', 0, 1, 0, 6.6, .8, .7, .15)
    with layer('load'):
        lathe(0xc03425, 'polymer', [(-92, 11.6), (-90, 12.9), (-42, 13.2)], 'z', 36, y=y)
        lathe(brass, 'brass', [(-44, 13.4), (-28.2, 13.4), (-27.8, 14.6), (-26.4, 14.6), (-26, 13.8)], 'z', 36, y=y)
        if not low():
            lathe(0xc9a565, 'brass', [(-26.1, 3), (-25.8, 2.8)], 'z', 18, y=y, exact=True)
            for k in range(7):
                lathe(0x9b2418, 'polymer', [(-88 + k * 6, 13.05), (-87 + k * 6, 13.3), (-85 + k * 6, 13.05)], 'z', 36, y=y)


items = {'Pistol': pistol, 'Revolver': revolver, 'Flare gun': flare_gun}
