"""Blender source for the fictional walnut and leather art shell.

Run from the project root with blender -b -t 2 --factory-startup --python-exit-code 1 -P pipeline/atelier.py
Repeat with -- --compact to generate the enamel edition.
The evaluated surfaces are quantized together so the game can batch the artwork
with the rest of the prop. All controls below are in the artist's local space.
"""
import base64
import json
from math import cos, sin, pi, copysign
from pathlib import Path
import struct
import sys

import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
colors = {
    'Figured walnut': 0x59372a, 'End grain': 0x442b21, 'Saddle': 0x4c3028,
    'Edge dye': 0x231e1b, 'Waxed thread': 0xb49a74, 'Steel blue': 0x333a40,
    'Dark enamel': 0x191d22, 'Patinated brass': 0x9b835c, 'Bright lip': 0xcca470,
    'Leather welt': 0x302622, 'Slate': 0x383e43,
}
parts = []
paints = {}
for title, rgb in colors.items():
    m = bpy.data.materials.new(title)
    m.diffuse_color = [((rgb >> i & 255) / 255) ** 2.2 for i in (16, 8, 0)] + [1]
    m.metallic = .75 if title in ('Patinated brass', 'Bright lip', 'Steel blue', 'Slate') else .05
    m.roughness = .34 if m.metallic > .5 else .55
    paints[title] = m


def sheet(name, color, rings, cyclic=True, smooth=0, close=False):
    count = len(rings[0])
    verts = [(x * .001, -z * .001, y * .001) for ring in rings for x, y, z in ring]
    faces = []
    for row in range(len(rings) - 1):
        for j in range(count if cyclic else count - 1):
            a, b = row * count + j, row * count + (j + 1) % count
            faces.append((a, b, b + count, a + count))
    if close:
        center = tuple(sum(c)/count for c in zip(*verts[-count:]))
        base = len(verts) - count
        for j in range(count):
            faces.append((base+j,base+(j+1)%count,len(verts)))
        verts.append(center)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.materials.append(paints[color])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True
    if smooth:
        mod = obj.modifiers.new('Flowing profile', 'SUBSURF')
        mod.levels = mod.render_levels = smooth
    parts.append((obj, colors[color]))


compact = '--compact' in sys.argv
if compact:
    profile = [
        (-175, 24, 24, 27), (-163, 27, 27, 28), (-149, 28, 29, 28),
        (-97, 29, 30, 28), (-52, 29, 30, 28), (-13, 30, 31, 28),
        (18, 31, 32, 28), (34, 31, 32, 28), (48, 29, 30, 28),
        (55, 26, 27, 28), (59, 22, 23, 28)
    ]
else:
    # A continuous arched back, a dipped waist and a rising flared end.
    profile = [
        (-68, 32, 34, 21), (-55, 37, 41, 21), (-32, 38, 44, 21),
        (7, 38, 45, 21), (36, 37, 44, 20), (54, 33, 40, 19),
        (74, 27, 30, 22), (94, 23, 23, 25), (109, 22, 21, 25),
        (123, 23, 23, 21), (144, 25, 27, 13), (160, 27, 34, 6),
        (181, 28, 42, -3), (194, 28, 44, -7), (198, 26, 43, -8)
    ]


def section(z):
    # Centred tangents preserve a soft transition from wood to leather.
    i = next((i for i in range(len(profile)-1) if z <= profile[i+1][0]), len(profile)-2)
    a, b = profile[i:i+2]
    l, r = profile[max(0, i-1)], profile[min(len(profile)-1, i+2)]
    d = b[0] - a[0]
    t = (z-a[0])/d
    def cubic(j):
        m = (b[j]-l[j])/(b[0]-l[0])
        n = (r[j]-a[j])/(r[0]-a[0])
        return a[j]+(b[j]-a[j])*t*t*(3-2*t)+d*t*(1-t)*(m*(1-t)-n*t)
    return cubic(1), cubic(2), cubic(3)


def pt(z, a, offset=0):
    w, h, y = section(z)
    power = .66 - .23 * max(0, min(1, (70-z)/30))
    def curve(v):
        return copysign(abs(v)**power, v)
    v = curve(sin(a))
    return ((w+offset)*curve(cos(a))*(1+.13*v), y+(h+offset)*v, z)


def ribbon(title, color, rows, n=32, bow=0, smooth=0):
    def row(z, rise):
        return [pt(z + bow*sin(a), a, rise) for a in (2*pi*(j+.5)/n for j in range(n))]
    sheet(title, color, [row(z, rise) for z, rise in rows], True, smooth)


if compact:
    ribbon('Midnight enamel', 'Steel blue', [(z, 0) for z in
        [-175,-174,-168,-162,-148,-135,-99,-72,-43,-21,3,19,32,42,48,52,55,57,59]],
        n=24, smooth=1)
    ribbon('Rolled trim', 'Dark enamel', [(-158,-.5),(-157,1.2),(-154,1.65),
        (-148,1.5),(-147,-.5)], bow=-3)
    ribbon('Straw gold', 'Patinated brass', [(-151,1.4),(-150,1.83),(-149,1.74),(-148,1)], bow=-3)
    ribbon('Camera leather', 'Edge dye', [(-13,-1),(-12,1.6),(-10,2.1),
        (6,2.3),(24,2.2),(31,1.7),(32,-1)], bow=-7)
    for z in (-12,31):
        ribbon('Fine bead', 'Slate', [(z-1,-.4),(z-.8,1.8),(z,2.45),
            (z+.8,2.25),(z+1,.4)],bow=-7)
    for j in range(6):
        z = -6 + 6.3*j
        ribbon('Fluted enamel', 'Dark enamel', [(z-1.95,1.4),(z-1.2,3.3),(z+.25,3.6),
            (z+1.3,3.15),(z+1.85,1.4)],bow=-7)
    ribbon('Rolled bezel', 'Dark enamel', [(46,-.9),(47,1.35),(51,1.8),(54,1.9),(57,1.4),(59,0),(59,-3)])
    ribbon('Stepped bevel', 'Patinated brass', [(53,1.6),(53.6,2.2),(54.7,2.11),(55,1.3)])
    def face(z,w,h):
        def ease(f):
            return copysign(abs(f)**.5,f)
        return [(w*ease(cos(a)),28+h*ease(sin(a)),z)
                for a in (2*pi*(j+.5)/32 for j in range(32))]
    sheet('Face • enamel', 'Slate', [face(58,21,21),face(59,21,21),face(59.6,20,20),
        face(59.6,18,18),face(58.1,17,17)])
    sheet('Face • leather', 'Edge dye', [face(58.2,18,18),face(58.5,14,14),
        face(58.6,6,6)], close=True)
    # An asymmetric fan of low relief bands over dark leather.
    for j in range(5):
        rows=[]
        for v in [-1,-.6,.6,1]:
            rows.append([(k*(15-abs(j-2)*1.12),19+j*4.5+v*1.18+(1-k*k)*1.68,
                59.35 if abs(v)<.9 else 58.26) for k in [-1,-.88,-.66,-.33,0,.33,.66,.88,1]])
        sheet('Low relief', 'Patinated brass' if j==2 else 'Slate', rows, False)
else:
    ribbon('Walnut • broad sweep', 'Figured walnut', [(z, 0) for z in
        [-68,-65,-55,-41,-22,-4,12,32,43,54,64,74,85,94,104,117,127,139,151,161,173,185,192,196,198]],
        n=24, smooth=1)
    ribbon('Enamel surround', 'Steel blue', [(-61,-.6),(-59,1.1),(-55,1.7),(-45,1.4),
        (-39,1.2),(-38,-.6)], bow=-3)
    ribbon('Fine line', 'Patinated brass', [(-44,1.3),(-43.7,1.9),(-42.2,1.9),(-42,1.2)], bow=-3)
    ribbon('Rolled edge', 'Dark enamel', [(24,-.7),(25,1.6),(27,2),(30,1.6),(31,-.5)], bow=-7)
    ribbon('Binding', 'Bright lip', [(25.8,1.8),(26.3,2.25),(27.4,2.25),(28,1.8)], bow=-7)
    ribbon('Leather • wrap', 'Saddle', [(126,-.7),(127,1.3),(129,2.2),(133,2.5),
        (144,2.6),(158,2.7),(170,2.5),(174,2.0),(175,-.5)], bow=-5)
    for edge in (128,173):
        ribbon('Corded border', 'Leather welt', [(edge-1,-.6),(edge-.7,2.4),(edge+.2,3),(edge+1,2.6),(edge+1.3,.1)], bow=-5)
    for edge in (133,168):
        for j in range(34):
            # Short rounded dashes follow the folded edge, including its bow.
            a = (j+.17)*2*pi/34
            b = (j+.83)*2*pi/34
            rows = []
            for shift, lift in [(-.52,2.19),(0,3.03),(.52,2.19)]:
                rows.append([pt(edge-5*sin(t)+shift,t,lift) for t in (a,(a+b)/2,b)])
            sheet('Hand stitch', 'Waxed thread', rows, False)
    ribbon('Heel shadow', 'Edge dye', [(182,-.9),(183,1.8),(186,2),(190,1.7),(191,-1)])
    ribbon('End fillet', 'Patinated brass', [(183,1.5),(183.4,2.2),(184.8,2.2),(185,1.6)])
    ribbon('Leather • roll', 'Leather welt', [(188,0),(189,2),(192,3),(196,3),(198,1),(198,-2)])
    cap = [pt(198, 2*pi*(j+.5)/32, -1) for j in range(32)]
    sheet('Leather • end', 'Edge dye', [cap,[(x*.96,y*.96-.32,199) for x,y,z in cap],
        [(x*.08,y*.08-7.36,201) for x,y,z in cap]], close=True)
    # Pair of tapered, stepped decorative inlays following the waist.
    for left in [False,True]:
        for title, color, lift, inset in [('Outline','End grain',.9,0),('Inlay','Patinated brass',1.32,1),
                                           ('Recess','Dark enamel',1.55,2),('Sliver','Bright lip',1.84,3)]:
            rows = []
            for j in range(19):
                u = j/18
                z = 35 + inset*3 + (77-inset*7)*u
                span = (.036+.36*sin(pi*u)**.76)*[1,.9,.75,.065][inset]
                mid = .21+.31*u+.08*sin(2*pi*u)
                rows.append([pt(z,pi-a if left else a,lift-(.28 if k in (0,6) else 0))
                    for k,a in enumerate(mid+span*(i/3-1) for i in range(7))])
            sheet(title, color, [list(reversed(r)) for r in rows] if left else rows,False)

# Evaluate Blender's modifier stack, then serialize only geometry and colors.
bpy.context.view_layer.update()
graph = bpy.context.evaluated_depsgraph_get()
positions, indices, runs = bytearray(), bytearray(), []
for obj, rgb in parts:
    mesh = obj.evaluated_get(graph).data
    mesh.calc_loop_triangles()
    first = len(positions)//6
    for v in mesh.vertices:
        x, y, z = v.co
        positions.extend(struct.pack('<hhh', *(round(f*100000) for f in (x, z, -y))))
    for tri in mesh.loop_triangles:
        indices.extend(struct.pack('<HHH', *(first+i for i in tri.vertices)))
    if runs and runs[-1][0] == rgb:
        runs[-1][1] += len(mesh.vertices)
    else:
        runs.append([rgb, len(mesh.vertices)])


def encode(buf):
    return base64.b64encode(buf).decode('ascii')


asset = 'enamel' if compact else 'atelier'
Path('src/data', asset+'.json').write_text(json.dumps(dict(colors=runs, vertices=encode(positions),
    faces=encode(indices)),separators=(',', ':'))+'\n')
print('Atelier', len(positions)//6, 'vertices', len(indices)//6, 'triangles')
# The editable file is a local inspection aid and stays outside the build.
dest = Path('previews/finish')
dest.mkdir(exist_ok=True, parents=True)
bpy.context.preferences.filepaths.save_version = 0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_distance = .41
            area.spaces.active.region_3d.view_location = (0, -.06, 0)
            area.spaces.active.shading.color_type = 'MATERIAL'
path = dest.resolve()/(asset.title()+'.blend')
bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=False)
# Factory startup persists the file browser's home folder. Clear that
# fixed-width field in the uncompressed copy without shifting offsets.
data = path.read_bytes()
for private in [Path.cwd(), Path.home()]:
    value = str(private).encode()
    if len(value) > 1:
        data = data.replace(value+b'\0', bytes(len(value)+1))
path.write_bytes(data)
