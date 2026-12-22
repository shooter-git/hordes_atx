"""Clothes: cut from the body's own distance field, then draped with cloth."""
import bmesh
import bpy
import numpy as np

import anatomy as A
from dress_hairline import hairline
from noise import fbm, step, value
from sdf import Field, ball, bone, mirror, slab, turned, vec

to_b = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
to_g = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)


def mesh_object(name, pts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(to_b(np.asarray(pts, np.float64)).tolist(), [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    me.shade_smooth()
    return o


def points(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', v)
    return to_g(v.reshape(-1, 3)).astype(np.float32)


def put(o, pts):
    o.data.vertices.foreach_set('co', to_b(np.asarray(pts, np.float64)).ravel())
    o.data.update()


def arm_frame(b, side=1):
    """Origin and direction of an arm as sculpted (swung out)."""
    j = A.joints(b)
    S, E = np.array(j['shoulder']), np.array(j['elbow'])
    d = A.swing() @ ((E - S) / np.linalg.norm(E - S))
    s = np.array([side, 1, 1])
    return S * s, d * s


def along_arm(b, p):
    """Distance down the nearer arm and from its axis; the arm bends little."""
    side = np.where(p[..., 0] < 0, -1, 1)
    S, d = arm_frame(b)
    q = p * np.stack([side, np.ones_like(side), np.ones_like(side)], -1) - S
    t = q @ d
    return t, np.linalg.norm(q - t[..., None] * d, axis=-1)


def bisect(bm, faces, co, no):
    """Cut faces along a plane and delete what lies past it."""
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=to_b(np.array([co]))[0], plane_no=to_b(np.array([no]))[0], clear_outer=True, dist=1e-5)


def trim(o, b, kind, lower):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    game = lambda f: (lambda c: np.array([c.x, c.z, -c.y]))(f.calc_center_median())
    if not lower:
        bisect(bm, list(bm.faces), (0, b['hem'], 0), (0, -1, 0))
        for side in (1, -1):
            S, d = arm_frame(b, side)
            cut = S + d * b['sleeve']
            sel = []
            for f in bm.faces:
                c = game(f)
                q = c - S
                t = q @ d
                if c[0] * side > 0.05 and np.linalg.norm(q - t * d) < (0.13 if b['sleeve'] > 0.05 else 0.09) and t > b['sleeve'] - 0.12:
                    sel.append(f)
            bisect(bm, sel, cut, d)
        # The neckline slopes down to the front.
        tilt = {'tank': 0.62, 'scrubs': 0.60, 'tee': 0.36}.get(kind, 0.30)
        reach = {'tank': 0.125, 'scrubs': 0.10}.get(kind, 0.105)
        n = np.array([0, 1, -tilt])
        sel = [f for f in bm.faces if abs(game(f)[0]) < reach + 0.02 and game(f)[1] > 1.30]
        bisect(bm, sel, (0, b['neckline'], 0.02), n / np.linalg.norm(n))
    else:
        bisect(bm, list(bm.faces), (0, 0.985 if kind != 'rags' else 0.965, 0), (0, 1, 0))
        bisect(bm, list(bm.faces), (0, b['legs'], 0), (0, -1, 0))
    # Keep the garment, drop crumbs left by the cuts.
    seen, best = set(), []
    for f in bm.faces:
        if f in seen:
            continue
        part, stack = [], [f]
        seen.add(f)
        while stack:
            g = stack.pop()
            part.append(g)
            for e in g.edges:
                for h in e.link_faces:
                    if h not in seen:
                        seen.add(h)
                        stack.append(h)
        if len(part) > len(best):
            best = part
    keep = set(best)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context='FACES')
    bm.to_mesh(o.data)
    bm.free()


def garment(b, kind, lower, step_=0.011):
    """The uncut cloth: the body's field grown by the garment's ease."""
    f = Field((-0.80, 0.03, -0.32), (0.80, 1.60, 0.32), step_)
    e = b['ease']
    if lower:
        for s, k in A.torso_shapes(b)[2:4]:
            f.add(s, k)
        for s, k in A.leg_shapes(b):
            f.add(s, k)
            f.add(mirror(s), k)
        p = f.p
        loose = {'jeans': 0.010, 'slacks': 0.015, 'scrubs': 0.024, 'shorts': 0.022, 'rags': 0.016, 'turnout': 0.018}[kind]
        off = 0.006 + loose * step(0.93, 0.70, p[..., 1])
        if kind in ('slacks', 'scrubs', 'turnout'):
            # The leg hangs straight from the knee.
            axis = np.hypot(np.abs(p[..., 0]) - 0.101, p[..., 2] - 0.006) - (0.074 if kind == 'slacks' else 0.088 if kind == 'scrubs' else 0.086)
            f.d = np.where(p[..., 1] < 0.62, np.minimum(f.d - off, np.maximum(axis, p[..., 1] - 0.60)), f.d - off)
        elif kind == 'jeans':
            axis = np.hypot(np.abs(p[..., 0]) - 0.101, p[..., 2] - 0.010) - 0.066
            f.d = np.where(p[..., 1] < 0.50, np.minimum(f.d - off, np.maximum(axis, p[..., 1] - 0.48)), f.d - off)
        else:
            f.d = f.d - off
    else:
        for s, k in A.torso_shapes(b):
            f.add(s, k)
        for s, k in A.leg_shapes(b)[:1]:
            f.add(s, k)
            f.add(mirror(s), k)
        S = A.joints(b)['shoulder']
        for s, k in A.arm_shapes(b)[:10]:
            s = turned(s, S, A.swing())
            f.add(s, k)
            f.add(mirror(s), k)
        p = f.p
        t, _ = along_arm(b, p)
        off = 0.005 + e * (0.012 + 0.018 * step(1.34, 1.02, p[..., 1]) * (1 - step(0.0, 0.10, t)) + 0.013 * step(0.02, 0.14, t))
        # Cloth falls straight from chest and shoulder blades.
        fall = np.hypot(p[..., 0] / (0.158 * b['shoulder'] / 0.205 + 0.035 * b['fat'] + 0.012 * e), (p[..., 2] - 0.004) / (0.108 + 0.10 * b['fat'] + 0.010 * e))
        tube = (fall - 1) * 0.11
        f.d = np.minimum(f.d - off, np.maximum(np.maximum(tube, p[..., 1] - 1.22), 0.80 - p[..., 1]))
    v, q = f.mesh()
    o = mesh_object('garment', v, q)
    trim(o, b, kind, lower)
    return o


STIFF = {'jeans': (25, 3.0), 'slacks': (15, 0.6), 'scrubs': (12, 0.35), 'shorts': (15, 0.8), 'rags': (12, 0.4), 'turnout': (40, 14.0),
         'tee': (10, 0.18), 'tank': (10, 0.15), 'polo': (14, 0.5), 'shirt': (14, 0.45), 'uniform': (18, 0.9), 'hoodie': (18, 1.6), 'coat': (45, 16.0)}


def drape(o, body, b, kind, lower, frames=54):
    p = points(o)
    g = o.vertex_groups.new(name='pin')
    if lower:
        w = step(0.925, 0.950, p[:, 1])
    else:
        # Held along the yoke, so the cloth hangs from the shoulders.
        w = step(1.385, 1.425, p[:, 1]) * (np.abs(p[:, 0]) < 0.15)
        if kind == 'tank':
            w = step(1.33, 1.38, p[:, 1])
        if b['sleeve'] > 0.4:
            # The cuff grips the wrist, so the sleeve can't ride up.
            t, _ = along_arm(b, p)
            w = np.maximum(w, step(b['sleeve'] - 0.035, b['sleeve'] - 0.015, t))
    for i in np.nonzero(w > 0.01)[0]:
        g.add([int(i)], float(w[i]), 'REPLACE')
    m = o.modifiers.new('cloth', 'CLOTH')
    c, k = m.settings, m.collision_settings
    stiff, bend = STIFF[kind]
    # Blender's cloth mass is per vertex, so a fine mesh needs very little.
    c.quality = 9
    c.mass = 0.035
    c.tension_stiffness = c.compression_stiffness = stiff
    c.shear_stiffness = stiff * 0.4
    c.bending_stiffness = bend
    c.air_damping = 1.5
    c.vertex_group_mass = 'pin'
    c.shrink_min = {'tank': -0.01, 'jeans': -0.025, 'tee': -0.02, 'coat': -0.02}.get(kind, -0.035)
    k.collision_quality = 3
    k.distance_min = 0.004
    k.use_self_collision = True
    k.self_distance_min = 0.0045
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, frames
    if not body.modifiers.get('collide'):
        body.modifiers.new('collide', 'COLLISION')
        body.collision.thickness_outer = 0.003
        body.collision.cloth_friction = 3
    for i in range(1, frames + 1):
        sc.frame_set(i)
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    v = np.empty(len(ev.data.vertices) * 3)
    ev.data.vertices.foreach_get('co', v)
    o.modifiers.clear()
    v = to_g(v.reshape(-1, 3))
    # A failed step leaves NaNs or a runaway vertex; keep the cut shape there.
    bad = ~np.isfinite(v).all(1) | (np.linalg.norm(np.nan_to_num(v) - p, axis=1) > 0.30)
    v[bad] = p[bad]
    put(o, v)
    # Round the folds: the drape is coarse, the bake wants them smooth.
    m = o.modifiers.new('round', 'SUBSURF')
    m.levels = m.render_levels = 1
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    o.modifiers.clear()
    o.vertex_groups.clear()
    o.data = me
    sc.frame_set(1)
    return int(bad.sum())


def tear(o, b, kind, lower):
    """Rips over the wounds, frayed hems, and holes worn at the knees."""
    p = points(o)
    away = np.full(len(p), 1.0)
    for c, r in wound_spots(b):
        d = np.linalg.norm((p - c) * (1, 0.62, 1), axis=1)
        away = np.minimum(away, d - r * (0.55 + 0.9 * value(p, 55, b['seed'])))
    hem = b['legs'] if lower else b['hem']
    rag = {'rags': 0.13, 'tee': 0.022, 'tank': 0.02}.get(kind, 0.008)
    ragged = p[:, 1] - hem - rag * step(0.42, 0.80, fbm(p * (1, 0.16, 1), 26, 3, b['seed'] + 5))
    if not (kind == 'coat' or kind == 'turnout'):
        away = np.minimum(away, ragged)
    if kind in ('jeans', 'rags'):
        for side in (1, -1):
            if (b['seed'] + side) % 3:
                d = np.linalg.norm((p - (side * 0.10, 0.478, -0.06)) * (1, 1.5, 1), axis=1)
                away = np.minimum(away, d - 0.026 * (0.4 + value(p, 90, 9)))
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(away < 0)[0]], context='VERTS')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()


def wound_spots(b):
    out = []
    for where, c, r in b['wounds']:
        if where == 'arm':
            S, d = arm_frame(b, 1 if b['seed'] % 2 else -1)
            out.append((S + d * c[1] + (0, 0, c[2]), r))
        else:
            out.append((np.array(c), r))
    return out


def hemmed(o, depth=0.020, thick=0.0035):
    """Turn every open edge inside, so no garment shows a paper-thin rim."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    for d, inset in ((0.0008, thick), (depth, thick + 0.001)):
        edges = [e for e in bm.edges if e.is_boundary]
        inward = {}
        for e in edges:
            f = e.link_faces[0]
            c = f.calc_center_median()
            for v in e.verts:
                n = inward.setdefault(v, [None, None])
                n[0] = (c - v.co) if n[0] is None else n[0] + (c - v.co)
                n[1] = v.normal.copy()
        r = bmesh.ops.extrude_edge_only(bm, edges=edges)
        new = {}
        for g in r['geom']:
            if isinstance(g, bmesh.types.BMVert):
                # The copy sits on top of the original it came from.
                new[tuple(round(x, 7) for x in g.co)] = g
        for v, (dirn, nrm) in inward.items():
            g = new.get(tuple(round(x, 7) for x in v.co))
            if g:
                dirn = dirn - nrm * dirn.dot(nrm)
                g.co = v.co + (dirn.normalized() * d if dirn.length else dirn) - nrm * inset
        bm.normal_update()
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()


# ---- Solid pieces --------------------------------------------------------
def shoe_field(kind, side):
    f = Field((0.02, 0.0, -0.22), (0.18, 0.30, 0.12), 0.003)
    x = 0.103
    f.add(ball((x, 0.050, -0.128), (0.046, 0.036, 0.064)), 0.03)
    f.add(ball((x - 0.002, 0.058, -0.060), (0.040, 0.045, 0.066)), 0.03)
    f.add(ball((x, 0.058, 0.028), (0.034, 0.048, 0.042)), 0.03)
    if kind == 'boot':
        f.add(bone((x, 0.09, 0.008), (x, 0.225, 0.012), 0.044, 0.050), 0.03)
        f.add(ball((x, 0.055, -0.135), (0.049, 0.040, 0.062)), 0.02)
        f.cut(slab((x, 0.30, 0), (0.2, 0.070, 0.2)), 0.002)
    elif kind in ('sneaker', 'dress'):
        f.add(bone((x, 0.075, 0.012), (x, 0.108, 0.014), 0.037, 0.040), 0.02)
        f.cut(slab((x, 0.170, 0), (0.2, 0.060, 0.2), rot=(-0.10, 0, 0)), 0.002)
        f.add(ball((x, 0.098, -0.040), (0.026, 0.024, 0.030), (0.5, 0, 0)), 0.015)
    if kind is None:  # A bare foot.
        f = Field((0.02, 0.0, -0.22), (0.18, 0.20, 0.12), 0.0025)
        f.add(bone((x - 0.004, 0.14, 0.014), (x, 0.075, 0.012), 0.031, 0.030), 0.02)
        f.add(ball((x, 0.040, 0.034), (0.027, 0.032, 0.030)), 0.02)
        f.add(ball((x - 0.002, 0.050, -0.035), (0.030, 0.030, 0.062), (0.32, 0, 0)), 0.03)
        f.add(ball((x + 0.002, 0.030, -0.095), (0.042, 0.018, 0.036)), 0.02)
        for i, (dx, l, r) in enumerate(((-0.026, 0.040, 0.0125), (-0.006, 0.040, 0.0085), (0.009, 0.034, 0.0080), (0.023, 0.026, 0.0078), (0.035, 0.016, 0.0080))):
            f.add(bone((x + dx, 0.026, -0.112), (x + dx * 1.1, 0.0185, -0.124 - l), r * 1.05, r), 0.006)
        for s, k in [(ball((x + 0.030, 0.082, 0.016), 0.011), 0.012), (ball((x - 0.032, 0.088, 0.008), 0.012), 0.012)]:
            f.add(s, k)
        f.cut(slab((x, -0.02, 0), (0.2, 0.024, 0.3)), 0.004)
        return f
    # A welted sole with a heel.
    h = 0.024 if kind in ('sneaker', 'boot') else 0.015
    f.cut(slab((x, -0.03 + h * 0.6, 0), (0.2, 0.03, 0.3)), 0.002)
    sole = Field((0.02, 0.0, -0.22), (0.18, 0.30, 0.12), 0.003)
    sole.add(ball((x, 0.02, -0.112), (0.050, 0.1, 0.088)), 0.02)
    sole.add(ball((x - 0.002, 0.02, -0.030), (0.040, 0.1, 0.08)), 0.03)
    sole.add(ball((x, 0.02, 0.030), (0.038, 0.1, 0.046)), 0.02)
    y = sole.p[..., 1]
    under = np.maximum(sole.d, y - h)
    under = np.maximum(under, 0.012 - y)
    arch = np.maximum(np.abs(sole.p[..., 2] + 0.018) - 0.022, y - 0.019)
    if kind in ('dress', 'boot'):
        under = np.maximum(under, -arch)
    f.d = np.minimum(f.d, under)
    return f


def shell(o_field, inner, outer):
    """The solid between two offsets of a field."""
    return np.maximum(o_field - outer, inner - o_field)


def extras(b, top):
    """Rigid and heavy pieces worn over the clothes: name -> (vertices, faces)."""
    out = {}
    near = None
    if set(b['extras']) & {'armour', 'hivis', 'belt', 'strips'}:
        near = Field((-0.30, 0.86, -0.30), (0.30, 1.50, 0.26), 0.005)
        for s, k in A.torso_shapes(b):
            near.add(s, k)
        p = near.p
        loose = 0.010 + 0.022 * step(1.34, 1.02, p[..., 1])
        tube = (np.hypot(p[..., 0] / (0.160 * b['shoulder'] / 0.205), (p[..., 2] - 0.004) / 0.112) - 1) * 0.11
        near.d = np.minimum(near.d - loose, np.where(p[..., 1] < 1.22, tube - 0.006, 9))
    if 'armour' in b['extras']:
        f = Field((-0.30, 0.86, -0.30), (0.30, 1.50, 0.26), 0.005)
        p = f.p
        d = shell(near.d, 0.004, 0.032)
        d = np.maximum(d, 1.035 - p[..., 1])
        d = np.maximum(d, np.abs(p[..., 0]) - (0.150 - 0.060 * step(1.26, 1.36, p[..., 1])))
        neck = np.hypot(p[..., 0], p[..., 1] - 1.462) - 0.085
        d = np.maximum(d, -neck)
        d = np.maximum(d, p[..., 1] - 1.425)
        front = p[..., 2] < -0.03
        for x, y, w, h, t in ((-0.080, 1.105, 0.030, 0.042, 0.022), (0.0, 1.105, 0.034, 0.042, 0.020), (0.078, 1.110, 0.032, 0.036, 0.026), (0.075, 1.285, 0.034, 0.026, 0.014)):
            box = np.maximum(np.maximum(np.abs(p[..., 0] - x) - w, np.abs(p[..., 1] - y) - h), np.maximum(near.d - 0.032 - t, 0.02 - near.d))
            d = np.where(front, np.minimum(d, box), d)
        f.d = d.astype(np.float32)
        out['armour'] = f.mesh()
    if 'hivis' in b['extras']:
        f = Field((-0.30, 0.86, -0.30), (0.30, 1.50, 0.26), 0.005)
        p = f.p
        d = shell(near.d, 0.012, 0.020)
        d = np.maximum(d, 0.905 - p[..., 1])
        d = np.maximum(d, np.abs(p[..., 0]) - np.where(p[..., 1] > 1.22, 0.175 - 0.055 * step(1.22, 1.36, p[..., 1]), 0.4))
        vee = np.where(p[..., 2] < 0, np.abs(p[..., 0]) - 0.075 * step(1.12, 1.46, p[..., 1]) - 0.004, np.hypot(p[..., 0], p[..., 1] - 1.475) - 0.080)
        d = np.maximum(d, -vee)
        d = np.maximum(d, p[..., 1] - 1.445)
        f.d = d.astype(np.float32)
        out['hivis'] = f.mesh()
    if 'belt' in b['extras']:
        f = Field((-0.26, 0.86, -0.26), (0.26, 1.02, 0.26), 0.0035)
        p = f.p
        ring = np.hypot(p[..., 0] / 0.176, (p[..., 2] - 0.006) / 0.134)
        d = np.maximum(np.abs((ring - 1) * 0.15) - 0.005, np.abs(p[..., 1] - 0.945) - 0.024)
        f.d = d.astype(np.float32)
        for x, z, w, h, t, yaw in ((-0.172, -0.045, 0.019, 0.040, 0.030, 0.9), (0.160, -0.066, 0.018, 0.034, 0.028, -0.8), (0.120, -0.106, 0.016, 0.030, 0.026, -0.45), (0.186, 0.020, 0.024, 0.075, 0.034, -1.45)):
            f.add(slab((x, 0.945 - (h - 0.030), z), (t, h, w), 0.006, (0, yaw, 0)), 0.002)
        f.add(slab((0, 0.945, -0.133), (0.030, 0.021, 0.006), 0.003), 0)
        out['belt'] = f.mesh()
    if 'hardhat' in b['extras']:
        f = Field((-0.15, 1.64, -0.20), (0.15, 1.86, 0.17), 0.003)
        p = f.p
        c = np.array([0, 1.690, -0.008], np.float32)
        dome = np.linalg.norm((p - c) / (0.094, 0.112, 0.116), axis=-1)
        dome = (dome - 1) * 0.10
        d = np.maximum(shell(dome, -0.0035, 0.0), 1.690 - p[..., 1])
        rim = np.hypot(p[..., 0] / 0.106, (p[..., 2] + 0.030) / 0.150)
        brim = np.maximum(np.maximum((rim - 1) * 0.12, np.abs(p[..., 1] - 1.6915 + 0.16 * np.maximum(-p[..., 2] - 0.11, 0)) - 0.0022), -dome - 0.003)
        rib = np.maximum(np.maximum(dome - 0.006, -dome), np.maximum(np.minimum(np.abs(p[..., 0]), np.abs(np.abs(p[..., 0]) - 0.026)) - 0.004, 1.735 - p[..., 1]))
        f.d = np.minimum(np.minimum(d, brim), rib).astype(np.float32)
        out['hardhat'] = f.mesh()
    if 'hat' in b['extras']:
        # A creased straw western hat, brim curled up at the sides.
        f = Field((-0.20, 1.66, -0.24), (0.20, 1.88, 0.22), 0.003)
        p = f.p
        up = np.clip((p[..., 1] - 1.705) / 0.105, 0, 1)
        taper = 1 - 0.16 * up ** 2
        dome = np.hypot(p[..., 0] / (0.081 * taper), (p[..., 2] + 0.002) / (0.103 * taper)) - 1
        top_y = 1.818 - 0.020 * np.exp(-(p[..., 0] / 0.020) ** 2) - 0.10 * np.maximum(0, -p[..., 2] - 0.045) + 0.06 * np.maximum(0, p[..., 2] - 0.05)
        outer = np.maximum(dome * 0.085, p[..., 1] - top_y)
        pinch = np.linalg.norm((np.abs(p) * (1, 0, 0) + p * (0, 1, 1) - (0.072, 1.806, -0.075)) / (0.026, 0.030, 0.042), axis=-1) - 1
        outer = np.maximum(outer, -pinch * 0.026)
        d = np.maximum(shell(outer, -0.0035, 0.0), 1.703 - p[..., 1])
        rim = np.hypot(p[..., 0] / 0.150, (p[..., 2] + 0.004) / 0.184)
        lift = 1.7055 + 0.050 * np.abs(p[..., 0] / 0.150) ** 2.6 - 0.016 * np.abs(p[..., 2] / 0.184) ** 2
        brim = np.maximum(np.maximum((rim - 1) * 0.16, np.abs(p[..., 1] - lift) - 0.0019), -(outer + 0.0035))
        band_ = np.maximum(shell(outer, -0.001, 0.0022), np.abs(p[..., 1] - 1.7175) - 0.0085)
        f.d = np.minimum(np.minimum(d, brim), band_).astype(np.float32)
        out['hat'] = f.mesh()
    if 'helmet' in b['extras']:
        f = Field((-0.16, 1.58, -0.19), (0.16, 1.84, 0.17), 0.003)
        p = f.p
        c = np.array([0, 1.690, -0.004], np.float32)
        dome = (np.linalg.norm((p - c) / (0.099, 0.112, 0.120), axis=-1) - 1) * 0.105
        # Cut high over the brow, down over the ears and the nape.
        edge = 1.700 - 0.050 * step(-0.075, -0.030, p[..., 2]) - 0.012 * step(0.02, 0.08, p[..., 2])
        d = np.maximum(shell(dome, -0.008, 0.0), edge - p[..., 1])
        for s, k in ((slab((0, 1.752, -0.108), (0.020, 0.019, 0.010), 0.004, (0.45, 0, 0)), 0.004), (slab((0.100, 1.695, 0.010), (0.007, 0.010, 0.045), 0.003), 0.004), (slab((-0.100, 1.695, 0.010), (0.007, 0.010, 0.045), 0.003), 0.004)):
            d = np.minimum(d, s[2](p))
        # Chin strap.
        for side in (1, -1):
            for a, e in (((0.083, 1.668, -0.045), (0.066, 1.555, -0.060)), ((0.066, 1.555, -0.060), (0.0, 1.512, -0.088)), ((0.082, 1.655, 0.040), (0.066, 1.555, -0.060))):
                a, e = np.array(a) * (side, 1, 1), np.array(e) * (side, 1, 1)
                d = np.minimum(d, bone(a, e, 0.0032, 0.0032, (1, 1, 2.2))[2](p))
        f.d = d.astype(np.float32)
        out['helmet'] = f.mesh()
    if 'tie' in b['extras']:
        tp = points(top)
        rows = []
        for y in np.linspace(1.425, 1.03, 22):
            sel = tp[(np.abs(tp[:, 1] - y) < 0.012) & (np.abs(tp[:, 0]) < 0.05) & (tp[:, 2] < 0)]
            z = sel[:, 2].min() if len(sel) else -0.12
            rows.append((0.012 * np.sin((1.425 - y) * 5), y, z - 0.004))
        rows = np.array(rows)
        rows[:, 2] = np.minimum(rows[:, 2], np.convolve(np.pad(rows[:, 2], 2, 'edge'), np.ones(5) / 5, 'valid'))
        f = Field((-0.07, 1.00, -0.22), (0.07, 1.46, -0.02), 0.0028)
        for i, (a, c) in enumerate(zip(rows, rows[1:])):
            w = 0.013 + 0.017 * min(1, i / 15)
            f.add(bone(a, c, 0.0042, 0.0042, (w / 0.0042, 1, 1)), 0.003)
        f.add(ball(rows[0] + (0, 0.006, -0.004), (0.016, 0.015, 0.010)), 0.004)
        out['tie'] = f.mesh()
    if 'badge' in b['extras']:
        tp = points(top)
        sel = tp[(np.abs(tp[:, 1] - 1.235) < 0.012) & (np.abs(tp[:, 0] - 0.07) < 0.015) & (tp[:, 2] < 0)]
        z = sel[:, 2].min() if len(sel) else -0.13
        f = Field((0.02, 1.17, z - 0.03), (0.12, 1.29, z + 0.02), 0.002)
        f.add(slab((0.07, 1.225, z - 0.004), (0.022, 0.032, 0.0022), 0.0015, (0.05, 0.25, 0.09)), 0)
        out['badge'] = f.mesh()
    return out


def collar(b, kind, top):
    """Shirt collars and hoods, built around the neck."""
    if kind not in ('shirt', 'uniform', 'polo', 'hoodie', 'coat'):
        return None
    f = Field((-0.17, 1.34, -0.17), (0.17, 1.60, 0.20), 0.0032)
    p = f.p
    n = 1 + 0.2 * b['fat']
    r = np.hypot(p[..., 0] / (0.070 * n), (p[..., 2] - 0.012) / (0.074 * n))
    front = step(0.02, -0.07, p[..., 2])
    if kind == 'hoodie':
        pts = [(s * 0.118 * np.sin(a), 1.462 - 0.060 * np.cos(a) ** 2 * (np.cos(a) > 0) + 0.018 * (np.cos(a) < 0), 0.030 - 0.098 * np.cos(a)) for s in (1, -1) for a in np.linspace(0.06, np.pi, 11)]
        for i in range(21):
            if i == 10:
                continue
            a, c = pts[i], pts[i + 1]
            t = (i % 11) / 10
            f.add(bone(a, c, 0.018 + 0.016 * t, 0.018 + 0.016 * (t + 0.1), (1, 1.25, 0.8)), 0.024)
        f.add(ball((0, 1.425, 0.128), (0.085, 0.070, 0.026), (0.12, 0, 0)), 0.03)
        f.cut(ball((0, 1.50, 0.02), (0.078, 0.09, 0.078)), 0.014)
        return f.mesh()
    stand = 1.462 - 0.030 * front
    h = {'coat': 0.060, 'polo': 0.030}.get(kind, 0.036)
    t = 0.006 if kind == 'coat' else 0.0030
    band = np.maximum(np.abs((r - 1.05) * 0.070) - t * 0.6, np.abs(p[..., 1] - stand - h * 0.5) - h * 0.5)
    # The fold turns out and down over the band.
    y = (stand + h - p[..., 1]) / (h + 0.012)
    fold = np.maximum(np.abs((r - 1.09 - 0.30 * y) * 0.070) - t * 0.75, np.maximum(p[..., 1] - stand - h, stand - 0.004 - 0.016 * front * step(0.045, 0.015, np.abs(p[..., 0])) - p[..., 1]))
    opening = 0.012 + 0.10 * np.maximum(0, stand + h - p[..., 1])
    split = np.where(p[..., 2] < 0, opening - np.abs(p[..., 0]), -1)
    f.d = np.maximum(np.minimum(band, fold), split).astype(np.float32)
    return f.mesh()


# ---- Hair ----------------------------------------------------------------
STYLES = {
    #           locks, length, width, lift, droop, how far down the brow and nape
    'short': (260, 0.052, 0.013, 0.010, 0.5, 0.0, 0.0),
    'crop': (0, 0, 0, 0, 0, 0, 0),
    'long': (430, 0.235, 0.017, 0.006, 1.9, 0.0, 0.0),
    'fringe': (170, 0.045, 0.013, 0.008, 0.7, 1.0, 0.0),
    'wisps': (90, 0.120, 0.009, 0.004, 1.9, 0.7, 0.0),
    'tail': (240, 0.085, 0.014, 0.005, 0.0, 0.0, 0.0),
}


def hair(b, scalp, normals):
    """Matted locks as tapered strips: vertices, faces, uv (across, along)."""
    count, length, width, lift, droop, _, _ = STYLES[b['hair']]
    if not count:
        return None
    rng = np.random.default_rng(b['seed'] * 7 + 1)
    ok = np.nonzero(hairline(b, scalp) > 0.001)[0]
    roots = []
    for i in rng.permutation(ok):
        if len(roots) >= count:
            break
        if all(np.linalg.norm(scalp[i] - scalp[j]) > 0.0062 for j in roots[-90:]):
            roots.append(i)
    # Extra tufts close the crown, where every lock leads away.
    top = [i for i in rng.permutation(ok) if np.hypot(scalp[i][0], scalp[i][2] - 0.02) < 0.05 and scalp[i][1] > 1.70]
    tufts = set() if b['hair'] in ('wisps', 'fringe') else set(top[:max(24, count // 5)])
    roots = roots + list(tufts)
    V, F, U = [], [], []
    crown = np.array([0.008, 1.752, 0.030])
    tail = np.array([0.0, 1.700, 0.098])
    centre = np.array([0, 1.672, -0.008])
    radii = np.array([0.0725, 0.089, 0.093]) + 0.003
    for i in roots:
        p, n = scalp[i].astype(float), normals[i].astype(float)
        flow = (p - crown) if b['hair'] != 'tail' else (tail - p)
        if b['hair'] in ('long', 'wisps'):
            # Fallen either side of a parting, off the face.
            s_ = np.sign(p[0] - 0.010 + rng.normal(0, 0.003)) or 1
            flow = np.array([s_ * 0.075, 0.0, 0.030 + 0.030 * (p[2] > -0.02)]) + 0.35 * flow
        flow = flow - n * (flow @ n)
        flow = flow / (np.linalg.norm(flow) + 1e-6) + rng.normal(0, 0.28, 3)
        L = length * rng.uniform(0.55, 1.15)
        if i in tufts:
            L = min(L, 0.055)
            if b['hair'] != 'tail':
                flow = rng.normal(0, 1, 3) * (1, 0.2, 1)
        if b['hair'] == 'tail':
            L = np.linalg.norm(tail - p) * rng.uniform(0.95, 1.1)
        w = width * rng.uniform(0.6, 1.3)
        seg = 7 if L > 0.12 else 5
        d = flow / np.linalg.norm(flow) + n * (0.12 if b['hair'] in ('long', 'wisps', 'tail') else 0.45)
        d /= np.linalg.norm(d)
        off = lift * rng.uniform(0.3, 1.1)
        k = len(V)
        q = p - n * 0.003
        curl = rng.normal(0, 0.30, 3)
        for s in range(seg):
            t = s / (seg - 1)
            # Stay outside the skull, and off the neck and shoulders below it.
            rel = (q - centre) / radii
            m = np.linalg.norm(rel)
            if m < 1 + off * 9 * min(1, t * 3):
                q = centre + rel / max(m, 1e-6) * radii * (1 + off * 9 * min(1, t * 3))
            if q[1] < 1.56:
                r = np.hypot(q[0], q[2] - 0.02)
                keep = 0.074 + 0.050 * step(1.50, 1.40, q[1])
                if r < keep:
                    q[0], q[2] = q[0] * keep / r, 0.02 + (q[2] - 0.02) * keep / r
            if q[2] < -0.045 and q[1] < 1.700 and b['hair'] != 'short':
                wide = 0.058 + 0.10 * max(0, 1.62 - q[1]) if rng.random() > 0.012 else 0
                if abs(q[0]) < wide:
                    q[0] = np.sign(q[0] or 1) * wide
            out = q - centre
            side = np.cross(d, out)
            side /= np.linalg.norm(side) + 1e-6
            half = side * w * 0.5 * (1 - 0.88 * t ** 1.5) * (0.75 + 0.5 * np.sin(np.pi * min(1, t * 1.6)))
            V += [q - half, q + half]
            u = rng.random() if s == 0 else u
            U += [(0, t), (1, t)]
            if s:
                a = k + 2 * s
                F.append((a - 2, a - 1, a + 1, a))
            d = d + np.array([0, -droop * 0.55, 0]) * (0.5 + t) + curl * 0.22
            if b['hair'] == 'tail':
                d = (tail - q) + n * 0.01
            d = d / (np.linalg.norm(d) + 1e-6)
            q = q + d * L / (seg - 1)
    if b['hair'] == 'tail':
        for _ in range(46):
            k = len(V)
            q = tail + rng.normal(0, 0.006, 3)
            d = np.array([rng.normal(0, 0.12), -0.35, 1.0])
            w = 0.013 * rng.uniform(0.6, 1.2)
            for s in range(7):
                t = s / 6
                half = np.array([np.cos(k), 0.2, np.sin(k)]) * w * 0.5 * (1 - 0.85 * t)
                V += [q - half, q + half]
                U += [(0, t), (1, t)]
                if s:
                    a = k + 2 * s
                    F.append((a - 2, a - 1, a + 1, a))
                d = d / np.linalg.norm(d) + (0, -0.55, 0)
                q = q + d / np.linalg.norm(d) * 0.036 * rng.uniform(0.8, 1.1)
    return np.array(V), F, np.array(U)
