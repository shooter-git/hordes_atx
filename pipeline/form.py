"""Original closed, solid scenery for eight fictional first-person props.
Run blender -b -t 2 --factory-startup --python-exit-code 1 -P pipeline/form.py
The profile drawings are in character rig coordinates. No interiors or working
parts. The only animation is rigid movement of painted surfaces in the game.
"""
import base64
import json
from math import pi, sin, cos, copysign
from pathlib import Path
import struct
import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
mats = {}
art = {}
ink, graphite, blue, slate, silver = 0x191d22, 0x333a40, 0x383e43, 0x50585c, 0x88909a
black, rubber, grey = 0x151b19, 0x252425, 0x424849
umber, walnut, grain = 0x442b21, 0x59372a, 0x805136
clay, moss, trim = 0x706252, 0x505344, 0x848275
glass, felt, tan = 0x315466, 0x302622, 0x4c3028

def material(rgb):
    if rgb not in mats:
        m = bpy.data.materials.new('Finish %06X' % rgb)
        m.diffuse_color = [((rgb >> i & 255) / 255) ** 2.2 for i in (16,8,0)] + [1]
        m.metallic = .72 if rgb in (ink, graphite, blue, slate, silver, black, trim) else .03
        m.roughness = .36 if m.metallic > .5 else .61
        mats[rgb] = m
    return mats[rgb]

def solid(c, rows, bevel=0, seg=1):
    n = len(rows[0])
    xyz = [(x*.001, -z*.001, y*.001) for row in rows for x,y,z in row]
    faces = [tuple(range(n)),tuple(range(len(xyz)-n,len(xyz)))]
    for k in range(len(rows)-1):
        for j in range(n):
            a,b = k*n+j,k*n+(j+1)%n
            faces.append((a,b,b+n,a+n))
    mesh = bpy.data.meshes.new('Surface')
    mesh.from_pydata(xyz,[],faces)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new(layer.title(),mesh)
    group.objects.link(ob)
    if is_patch:
        for v in mesh.vertices:
            v.co.y+=.18*(v.co.z+.060)-.002
    ob.location.x = shift
    mesh.materials.append(material(c))
    if bevel:
        m=ob.modifiers.new('Soft edge','BEVEL')
        m.width=bevel*.001
        m.limit_method='ANGLE'
        m.angle_limit=.48
        m.segments=seg
        m.harden_normals=True
    for p in mesh.polygons:
        p.use_smooth=True
    mesh.use_auto_smooth=True
    mesh.auto_smooth_angle=1.08
    m=ob.modifiers.new('Preserve planes','WEIGHTED_NORMAL')
    m.keep_sharp=True
    m.weight=67
    art[variant].setdefault(layer,[]).append((ob,c))

def panel(c, points, width, bevel=1, x=0, seg=1):
    solid(c,[[(u,y,z) for z,y in points] for u in (x-width,x+width)],bevel,seg)

def strip(c,z,y,d,h,w,b=1,x=0,tilt=0,seg=1):
    panel(c,[(z-d/2-tilt,y-h/2),(z+d/2-tilt,y-h/2),
             (z+d/2+tilt,y+h/2),(z-d/2+tilt,y+h/2)],w,b,x,seg)

def oval(c, rows, exponent=1, count=24, x=0):
    def f(t):
        return copysign(abs(t)**exponent,t)
    solid(c,[[(x+w*f(cos(a)),y+h*f(sin(a)),z)
              for a in (2*pi*(k+.5)/count for k in range(count))]
             for z,y,w,h in rows])

def bead(c,z,y,r,d,x=0,n=20):
    oval(c,[(z-d/2,y,r*.94,r*.94),(z-d*.32,y,r,r),
            (z+d*.32,y,r,r),(z+d/2,y,r*.92,r*.92)],1,n,x)

def disk(c,z,y,r,x,d,n=12):
    solid(c,[[(u,y+r*cos(j*2*pi/n),z+r*sin(j*2*pi/n)) for j in range(n)]
             for u in (x-d/2,x+d/2)])

def dots(z,y,x,r=4):
    for s in (-1,1):
        disk(black,z,y,r*1.16,x*s,1.1)
        disk(slate,z,y,r*.83,(x+.55)*s,1.3)
        disk(black,z,y,r*.46,(x+1.24)*s,.36,6)

def groove(c,z,y,d,h,x,t=0):
    for sign in (-1,1):
        strip(c,z,y,d,h,1,.58,sign*x,t)

def shadow_loop(c=rubber,k=1):
    # k shortens the guard toward the grip for a compact frame.
    panel(c,[(-33+(z+33)*k,y) for z,y in [(-38,-15),(-42,-25),(-49,-30),(-81,-30),(-88,-28),(-94,-12),
            (-104,-18),(-99,-30),(-91,-35),(-80,-36),(-46,-36),(-37,-33),(-33,-22)]],8,1.9,seg=2)

def short_art():
    global layer
    layer='shell'
    panel(rubber,[(-204,8),(42,8),(52,-7),(58,-13),(56,-19),(37,-22),(28,-34),
                  (-42,-34),(-53,-23),(-87,-23),(-100,-29),(-190,-29),(-204,-23)],23,2.6,seg=2)
    shadow_loop()
    panel(grey,[(-198,-24),(-193,-29),(-175,-29),(-172,-22),(-168,-22),(-166,-29),
                (-148,-29),(-144,-22),(-139,-22),(-136,-29),(-109,-29),(-105,-23),
                (-103,-14),(-197,-14)],24,1.1)
    for s in (-1,1):
        panel(black,[(-104,-6),(-97,-12),(-50,-15),(-40,-24),(25,-23),(35,-15),(44,-13),
                     (42,-5)],1.1,.7,s*23)
        panel(graphite,[(-58,-9),(-53,-15),(-20,-15),(-15,-19),(5,-19),(9,-10)],1,.7,s*24)
        for i in range(5):
            strip(black,-10+3*i,-14,1.4,7,.6,.23,s*25,1)
    for z in [-78,17]:
        dots(z,-12,24,3.7)
    layer='motion'
    # Faceted graphite with interrupted chamfers and a darker brushed top.
    outline=[(-23,3),(-23,26),(-20,34),(-16,39),(16,39),(20,34),(23,26),
             (23,3),(19,0),(-19,0)]
    solid(blue,[[(x*u,y*v+dy,z) for x,y in outline]
                for z,u,v,dy in [(-211,.87,.84,4),(-207,.96,.97,1),(-190,1,1,0),
                                 (31,1,1,0),(41,.99,.94,1),(46,.84,.86,3)]],.75,2)
    for s in [-1,1]:
        for k in range(8):
            strip(ink,23-k*5.2,16,3.3,27,.79,.42,22.85*s,-3.8)
        for k in range(5):
            strip(ink,-177+k*5.2,14,2.9,21,.71,.39,22.74*s,-3)
        panel(graphite,[(-155,11),(-151,26),(-39,26),(-30,10)],.56,.45,22.8*s)
        strip(slate,-142,32,93,1.1,.65,.23,20.7*s)
    strip(ink,-81,39,200,1.1,12,.37)
    for s in [-1,1]:
        strip(slate,-82,39.35,195,1,1.2,.32,13*s)
    strip(black,-67,39.7,53,1.9,13,.8)
    strip(slate,-65,40.55,44,1.5,11,.65)
    strip(graphite,-66,41.1,42,1.1,9,.4)
    strip(ink,46,18,3.6,27,15,1.1,seg=2)
    strip(graphite,48,18,2.6,22,12,1.1,seg=2)
    for j in range(5):
        strip(ink,49.2,12+j*3,1.2,1.2,11,.4)
    strip(ink,20,41,31,7,22,1.2)
    for s in [-1,1]:
        panel(ink,[(4,43),(13,52),(29,55),(34,52),(34,41)],7,1.25,s*13,2)
        bead(0xb3b29e,34.5,48,2.25,1.6,13*s,12)
    strip(ink,-193,44,16,12,4,1.2)
    for side in [-1,1]:
        for i in range(5):
            strip(slate,30-i*4,38,2.6,1.35,1.5,.44,16*side)
    for i in range(7):
        strip(blue,34.1,43.5+i*1.3,.46,.62,6,.16,-13)
        strip(blue,34.1,43.5+i*1.3,.46,.62,6,.16,13)
    bead(0xd18b4e,-184,46,2.6,2,0,12)
    layer='load'
    panel(rubber,[(-26,-120),(-18,-139),(49,-139),(52,-128),(48,-122)],28,3,seg=2)
    panel(black,[(-18,-136),(48,-136),(49,-141),(-17,-141)],28,1,seg=2)

def tail(color,soft):
    # The near end recedes past the player's view rather than facing the camera.
    if soft:
        oval(color,[(22,11,24,28),(44,8,27,30),(70,0,22,25),(91,-4,21,23),
                    (123,1,24,26),(154,4,26,26),(202,-3,28,35),(280,-20,30,53),
                    (318,-26,31,62),(324,-26,30,61)],.65)
        oval(rubber,[(322,-26,31,63),(326,-26,32,64),(339,-26,32,64),(343,-26,29,60)],.57)
        oval(umber,[(40,8,28,32),(44,8,28,31),(46,7,27,31)],.64)
        for s in (-1,1):
            panel(umber,[(53,17),(79,4),(107,4),(127,10),(102,-2),(75,-4),(55,4)],1,1,s*22)
    else:
        for z,r,c,d in [(58,23,ink,30),(76,21,slate,14),(100,18,graphite,61),(129,19,black,12)]:
            bead(c,z,20,r,d)
        panel(color,[(112,40),(131,47),(236,47),(268,38),(306,30),(318,12),
                     (325,-69),(300,-73),(258,-24),(128,-11),(113,3)],24,4,seg=2)
        panel(rubber,[(304,32),(320,27),(333,9),(338,-71),(315,-76),(311,-70)],26,3,seg=2)
        panel(rubber,[(117,40),(148,50),(252,50),(271,36),(266,24),(135,26)],26,3,seg=2)
        for s in (-1,1):
            panel(black,[(150,14),(266,13),(305,-48),(251,-14),(166,-4)],1.5,1,s*24)
            panel(grey,[(182,10),(262,8),(281,-21),(249,-9)],1,1,s*25)
        dots(135,9,24,5)
        dots(291,8,24,5)

def lens():
    y=112
    oval(ink,[(-298,y,41,41),(-294,y,44,44),(-240,y,44,44),(-232,y,42,42),
              (-198,y,26,26),(-187,y,24,24),(-29,y,24,24),(-13,y,31,31),
              (20,y,38,38),(84,y,38,38),(91,y,37,37)],1,40)
    for z,r,d,c in [(-293,46,8,graphite),(-231,43,4,slate),(-171,27,11,graphite),
                     (-121,29,28,graphite),(-61,27,12,graphite),(12,37,4,slate),
                     (30,40,22,rubber),(48,39,4,slate),(76,40,12,graphite),(88,38,7,black)]:
        bead(c,z,y,r,d,0,32)
    for j in range(36):
        a=j*pi/18
        strip(black,30,y+40*sin(a),18,3,1.8,.6,40*cos(a))
    bead(graphite,92,y,36,4,0,40)
    bead(black,94,y,34,4,0,40)
    oval(glass,[(96,y,30.5,30.5),(97,y,29,29),(98,y,21,21),(98.5,y,9,9)],1,48)
    for z in [-171,-61]:
        strip(graphite,z,80,27,40,17,2)
        strip(ink,z,69,36,12,26,1.8)
        dots(z,70,26,5)
    for x in [-1,1]:
        disk(ink,-121,112,20,x*28,19,28)
        disk(graphite,-121,112,23,x*36,14,28)
        disk(slate,-121,112,20,x*43,2,28)
        disk(ink,-121,112,18,x*44,2,28)
    strip(ink,-121,137,31,17,16,4,seg=2)
    solid(graphite,[[(r*cos(j*pi/16),h,-121+r*sin(j*pi/16)) for j in range(32)]
                  for h,r in [(142,18),(146,22),(159,22),(161,19)]])

def long_art(style):
    global layer
    wood=style=='cedar'
    optic=style=='sand'
    c=walnut if wood else clay if optic else moss
    layer='shell'
    tail(c,wood or optic)
    if wood or optic: bead(ink,55,9,29,18)
    shadow_loop()
    panel(ink,[(56,-4),(47,-17),(28,-21),(23,-32),(-42,-32),(-54,-19),(-98,-19),
               (-111,-30),(-198,-30),(-214,-14),(-200,27),(56,27)],24,2,seg=2)
    panel(graphite if wood else c,[(-207,-11),(-204,42),(-182,52),(32,52),(51,39),
         (51,7),(37,-10),(-80,-11),(-102,-23),(-193,-23)],27,3,seg=2)
    for side in [-1,1]:
        panel(ink,[(-187,15),(-173,38),(27,38),(40,19),(30,9),(-145,9)],
              1.45,1,27*side)
        panel(blue if wood else c,[(-187,18),(-173,35),(-23,35),(-15,16)],
              1,1,28.4*side)
        panel(black,[(-111,27),(-105,33),(-29,33),(-22,19),(-100,19)],.8,.7,29.4*side)
        strip(slate,-68,27,72,9,1,.8,30*side)
        strip(graphite,-71,26,58,6,.8,.6,30.5*side)
        for k in range(5):
            strip(ink,5+k*5,24,3,21,.96,.36,29*side,-2)
    for z,y in [(-174,-9),(-121,-6),(-12,0),(27,0)]:
        dots(z,y,27)
    if not wood:
        strip(graphite,-123,54,318,9,18,1.7)
        panel(ink,[(-287,34),(-274,49),(-192,52),(-189,32)],12,2)
        for i in range(24):
            strip(ink,30-i*13,61,8.7,7,20,1)
        strip(black,33,61,18,9,21,1.4)
        if not optic:
            for s in [-1,1]:
                panel(graphite,[(-4,62),(9,84),(32,80),(37,63)],4,2,14*s)
                dots(21,73,18,4)
            bead(ink,19,77,11,12)
            bead(slate,25,77,8,3)
            bead(black,27,77,6,2)
    else:
        strip(blue,-87,53,221,5,9,1)
        strip(slate,-90,56,216,2,4,.6)
        for j in range(6):
            groove(blue,-165+j*6,26,3,10,29.5,1)
    if optic: lens()
    if not wood:
        for s in (-1,1):
            # Painted edge breaks and a small worn metal badge.
            panel(graphite,[(-109,0),(-99,5),(-59,5),(-59,-5),(-96,-5)],2,1,27*s)
            for k in range(4):
                strip(slate,-95+k*5,0,2.2,6,.7,.5,29*s,1)
            panel(blue,[(-39,-2),(-32,2),(-7,-6),(-14,-10)],1.7,.9,27*s)
        dots(-35,-2,29,5)
        panel(graphite,[(30,43),(42,42),(55,35),(60,23),(57,6),(51,3),(44,17),(32,32)],29,2)
        strip(ink,43,42,16,10,34,2)
        dots(45,40,34,3)
    limit=-680 if optic else -560 if wood else -540
    bead(ink,(limit-170)/2,24,18,-limit-170)
    bead(blue,limit+25,24,21,47)
    if not wood:
        bead(black,limit+44,24,23,13)
        bead(slate,limit+55,24,19,6)
        bead(black,limit+9,24,22,6)
        if not optic:
            strip(ink,limit+74,40,27,31,15,3)
            strip(graphite,limit+74,59,15,18,5,1)
    if wood:
        bead(black,-365,-15,17,336)
        for z in (-210,-494,-527):
            bead(blue,z,-15,20,13)
        oval(ink,[(-231,-1,26,36),(-194,-1,29,36),(-178,2,28,35)],.6)
        layer='motion'
        oval(walnut,[(-448,-16,26,36),(-439,-17,33,39),(-424,-17,34,40),
             (-322,-17,34,40),(-279,-13,34,32),(-271,-13,30,27)],.68)
        for j in range(12):
            z=-424+j*11
            oval(umber,[(z,-17,34,40),(z+2,-17,35,41),(z+5,-17,35,41),(z+7,-17,34,40)],.68,16)
    else:
        end=-493 if optic else -425
        oval(c,[(end,3,28,33),(end+6,3,31,36),(end+19,3,32,36),
                (-230,3,32,36),(-208,3,31,36),(-188,3,28,34)],.38)
        for s in (-1,1):
            for row in range(2):
                for j in range(7 if optic else 5):
                    z=end+26+j*38
                    strip(black,z,19-row*20,29,11,1,1,s*(30 if not row else 31),seg=2)
                    strip(ink,z+1,20-row*20,25,7,1,.9,s*(30.4 if not row else 31.4))
        for z in [end+8,-222]:
            oval(ink,[(z,3,32,36),(z+3,3,33,37),(z+8,3,33,37),(z+10,3,32,36)],.38,16)
        for j in range(8 if optic else 5):
            strip(ink,end+17+j*17,39,10,4,13,1)
        layer='load'
        panel(rubber,[(-180,-14),(-105,-14),(-110,-105),(-134,-172),
                      (-210,-155),(-185,-95)],21,3,seg=2)
        for s in (-1,1):
            for i in range(3):
                z=-121-i*21
                panel(grey,[(z,-40),(z-3,-100),(z-23,-161+i*5),(z-33,-159+i*5),
                            (z-14,-95),(z-11,-40)],1.5,1,s*21)
        panel(black,[(-136,-163),(-210,-148),(-215,-158),(-133,-177)],23,1)
    layer='motion'
    strip(graphite,-61,26,22,11,31,1.5)


# The later street arsenal. Each keeps the shared fitted grip and the guard
# loop, so the gloves close on the same surfaces as the original four.
def revolver_art():
    global layer
    st,dk,bore=0xb4b9bb,0x7d8487,0x202326
    layer='shell'
    shadow_loop(st,.55)
    # Frame: recoil shield, top strap and grip frame over the fitted grip.
    panel(st,[(-64,-12),(-64,32),(4,36),(22,34),(36,22),(44,6),(50,-8),(40,-20),
              (28,-34),(-42,-34),(-52,-22)],14,2,seg=2)
    bead(st,-35,10,21,42,0,30)
    for z in (-57,-13):
        bead(dk,z,10,19.5,2.4,0,30)
    for k in range(6):
        a=k*pi/3+pi/6
        bead(dk,-36,10+18.6*sin(a),3,30,18.6*cos(a),10)
    bead(st,-137,20,8.5,150,0,24)
    bead(bore,-212.4,20,4.6,1.2,0,16)
    panel(st,[(-62,16),(-212,16),(-212,4),(-206,-2),(-70,-2),(-62,-8)],7,1.2,seg=2)
    strip(st,-137,29.5,146,3,4.2,.8)
    panel(st,[(-196,30),(-208,30),(-205,41),(-198,41)],1.8,.5)
    strip(0xc8402a,-201,37.5,4,4,1.95,.3)
    strip(dk,4,38,10,4,6,.6)
    for s in (-1,1):
        strip(0x1a1c1e,4,40.6,8,2,1.8,.3,s*3.6)
    strip(dk,-6,14,12,6,2,.5,-14.6)
    for s in (-1,1):
        panel(dk,[(-8,-6),(-8,24),(14,28),(28,16),(24,-6)],.5,.4,s*14.2)
    dots(12,2,14.6,2.6)
    bead(bore,-11.5,10,15,1.2,0,24)
    layer='motion'
    panel(dk,[(24,30),(30,44),(40,52),(46,50),(44,42),(34,30),(32,22)],3.5,.8,seg=2)

def flare_art():
    global layer
    o,d,ink2=0xe25a1f,0xa53c12,0x1b1b1b
    layer='shell'
    shadow_loop(o,.55)
    panel(o,[(-44,-10),(-44,30),(10,36),(30,34),(44,22),(50,4),(46,-10),(36,-22),
             (28,-34),(-42,-34),(-52,-22)],18,2.5,seg=2)
    # The break-open twelve-gauge barrel with its moulded muzzle collar.
    oval(o,[(-46,22,20,20),(-44,22,21,21),(-172,22,21,21),(-176,22,23.5,23.5),
            (-192,22,23.5,23.5),(-195,22,21.5,21.5)],1,32)
    bead(ink2,-195.4,22,15.5,1,0,32)
    disk(d,-46,4,7,0,38,16)
    strip(d,-38,38,16,6,9,1)
    for s in (-1,1):
        panel(0xefe2c4,[(-84,13),(-84,31),(-150,31),(-150,13)],.5,.3,s*21.2)
        for k in range(4):
            strip(d,-176+k*5,22,1.6,46,24,.4)
    layer='motion'
    panel(0x1c1c1c,[(30,30),(36,46),(46,52),(50,48),(46,38),(40,28)],4,.8,seg=2)

def lever_art():
    global layer
    layer='shell'
    tail(walnut,True)
    shadow_loop(blue)
    # Slab-sided receiver inside the original lower receiver's envelope.
    panel(blue,[(56,-4),(50,30),(40,46),(20,52),(-150,52),(-160,46),(-160,-14),
                (-110,-28),(-98,-19),(-54,-19),(-42,-32),(23,-32),(28,-21),(47,-17)],19,2.5,seg=2)
    panel(graphite,[(-124,0),(-124,24),(-72,24),(-66,4)],.8,.5,19.6)
    strip(slate,-34,38,92,12,1,.5,19.6)
    for s in (-1,1):
        dots(-18,30,19*s,3)
        dots(14,8,19*s,3)
    # The finger lever continues ahead of the guard loop.
    strip(blue,-95,-45,8,30,4,1)
    strip(blue,-122,-63,62,8,4,1)
    strip(blue,-152,-45,8,40,4,1,0,4)
    bead(blue,-390,44,9.5,460,0,24)
    bead(0x101214,-620.4,44,5,1,0,16)
    bead(blue,-370,24,8,400,0,20)
    bead(slate,-571,24,7,3,0,20)
    oval(walnut,[(-425,3,28,33),(-419,3,31,36),(-406,3,32,36),(-230,3,32,36),
                 (-208,3,31,36),(-188,3,28,34)],.55)
    for z in (-430,-562):
        oval(blue,[(z-4,34,12,22),(z+4,34,12,22)],1,20)
    panel(blue,[(-600,52),(-612,52),(-610,64),(-604,64)],1.6,.4)
    bead(0xd6c27a,-606,64,1.8,2,0,12)
    panel(blue,[(-250,52),(-262,52),(-262,58),(-259,62),(-253,62),(-250,58)],7,.6)
    layer='motion'
    panel(blue,[(36,40),(44,58),(56,64),(60,60),(54,50),(46,38)],4,.8,seg=2)

def double_art():
    global layer
    case,dk=0x6f6759,0x4b463d
    layer='shell'
    tail(walnut,True)
    shadow_loop(case)
    # Boxlock action and standing breech below the barrels.
    panel(case,[(56,-4),(47,-17),(28,-21),(23,-32),(-42,-32),(-54,-19),(-98,-19),
                (-118,-6),(-132,14),(-132,36),(-120,44),(-100,46),(0,46),(30,44),
                (50,34),(56,14)],22,3,seg=2)
    for s in (-1,1):
        panel(0x857b68,[(-110,0),(-110,34),(16,34),(32,20),(28,0)],.6,.4,s*22.4)
        dots(-60,18,22*s,3.4)
        bead(blue,-340,38,11.5,440,s*11.5,24)
        bead(0x0f1012,-560.4,38,8.5,1,s*11.5,20)
    strip(blue,-340,50.5,436,3,4,.8)
    strip(blue,-340,27,436,4,8,.8)
    bead(0xd6c27a,-552,54,2,3,0,12)
    oval(walnut,[(-380,3,28,33),(-374,3,31,36),(-362,3,32,36),(-170,3,32,36),
                 (-156,3,31,36),(-148,3,28,34)],.5)
    strip(case,-372,-30,16,6,6,.6)
    layer='motion'
    panel(dk,[(30,48),(40,50),(60,44),(58,40),(36,42)],5,.8)
    for s in (-1,1):
        panel(dk,[(14,40),(20,58),(30,66),(34,63),(28,52),(24,38)],3,.6,s*9,seg=2)

# Grip finishes: the moulded rubber of the originals, then wood and polymer.
grips={'steel':(0x5b2a1c,0x6d3523,0x4a2014),'ember':(0xe25a1f,0xbf4716,0xa53c12),
       'hickory':(walnut,umber,0x3a2219),'briar':(walnut,umber,0x3a2219)}
variants=['ash','cedar','olive','sand','steel','ember','hickory','briar']
for index, variant in enumerate(variants):
    shift=(index-1.5)*.28
    group=bpy.data.collections.new(variant.title())
    scene.collection.children.link(group)
    art[variant]={}
    is_patch=True
    layer='shell'
    body,side_plate,inset=grips.get(variant,(rubber,grey,rubber))
    oval(body,[(-44,-73,12,44),(-40,-74,21,49),(-30,-74,26,53),
        (-20,-74,28,54),(21,-74,28,54),(34,-74,25,54),(41,-74,14,53),(42,-74,9,52)],.31,20)
    for side in (-1,1):
        panel(side_plate,[(-30,-34),(-21,-24),(22,-24),(32,-41),(32,-118),(-19,-121),
                    (-26,-113)],1.7,1.3,side*26.6,2)
        panel(inset,[(-23,-44),(-18,-35),(18,-35),(25,-44),(25,-111),
                      (-16,-112)],1.05,.95,side*27.6)
        dots(14,-37,28,3)
    is_patch=False
    if index==0: short_art()
    elif index<4: long_art(variant)
    else: dict(steel=revolver_art,ember=flare_art,hickory=lever_art,briar=double_art)[variant]()

# Bake only the visual surface, evaluating edge highlights and quantizing
# each loop normal. A new point is needed only at a hard edge.
bpy.context.view_layer.update()
graph=bpy.context.evaluated_depsgraph_get()
def encode(data):
    return base64.b64encode(data).decode('ascii')
def export(objects):
    points, faces, colors = bytearray(), bytearray(), []
    for ob,color in objects:
        mesh=ob.evaluated_get(graph).data
        mesh.calc_loop_triangles()
        mesh.calc_normals_split()
        table={}
        for t in mesh.loop_triangles:
            corners=[]
            for j in t.loops:
                loop=mesh.loops[j]
                x,y,z=mesh.vertices[loop.vertex_index].co
                p=tuple(round(v*40000) for v in (x,z,-y))
                x,y,z=loop.normal
                n=tuple(round(v*127) for v in (x,z,-y))
                corners.append(p+n)
            a,b,c=corners
            # A sliver from triangulating a bevel may flatten on the export grid.
            if all((b[i]-a[i])*(c[j]-a[j])==(b[j]-a[j])*(c[i]-a[i])
                   for i,j in ((0,1),(1,2),(2,0))):
                continue
            for key in corners:
                if key not in table:
                    table[key]=len(points)//9
                    points.extend(struct.pack('<hhhbbb',*key))
                faces.extend(struct.pack('<H',table[key]))
        if colors and colors[-1][0]==color: colors[-1][1]+=len(table)
        else: colors.append([color,len(table)])
    return dict(points=encode(points),triangles=encode(faces),colors=colors)
out={key:{k:export(v) for k,v in sets.items()} for key,sets in art.items()}
for key,obj in out.items():
    print(key,sum(len(a['triangles'])//8 for a in obj.values()),'triangles')
Path('src/data/form.json').write_text(json.dumps(out,separators=(',',':'))+'\n')
dest=Path('previews/form')
dest.mkdir(exist_ok=True,parents=True)
bpy.context.preferences.filepaths.save_version=0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=1.25
            area.spaces.active.shading.color_type='MATERIAL'
path=dest.resolve()/'Form.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=False)
data=path.read_bytes()
for folder in (Path.cwd(),Path.home()):
    value=str(folder).encode()
    if len(value)>1:data=data.replace(value+b'\0',bytes(len(value)+1))
path.write_bytes(data)
