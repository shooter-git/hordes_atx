"""The Gorger's three bodies: where their joints are, and whom each has eaten.

Metres, x right, y up, the face toward -z. Joints named _r have a mirrored _l.
All three share one list of bones, so every clip plays on every size.
"""
import numpy as np

# name, parent
BONES = [('hips', None), ('spine', 'hips'), ('chest', 'spine'), ('hump', 'chest'), ('neck', 'chest'), ('head', 'neck'), ('jaw', 'head'),
         ('crop1', 'chest'), ('crop2', 'crop1'), ('crop3', 'crop2'), ('belly', 'spine'),
         ('rider1', 'hump'), ('rider2', 'hump'), ('rider3', 'chest'), ('rider4', 'spine')]
for s in 'lr':
    BONES += [(f'clav_{s}', 'chest'), (f'arm_{s}', f'clav_{s}'), (f'fore_{s}', f'arm_{s}'), (f'hand_{s}', f'fore_{s}')]
    for f in 'abcd':
        BONES += [(f'{f}1_{s}', f'hand_{s}'), (f'{f}2_{s}', f'{f}1_{s}')]
    BONES += [(f'leg_{s}', 'hips'), (f'shin_{s}', f'leg_{s}'), (f'foot_{s}', f'shin_{s}')]
NAMES = [b[0] for b in BONES]

J = dict(
    # A starved man, two metres stooped, his throat already a slack bag.
    small=dict(
        height=2.05, hips=(0, 1.04, 0.10), spine=(0, 1.24, 0.09), chest=(0, 1.50, 0.02), hump=(0, 1.74, 0.14), neck=(0, 1.70, -0.10), head=(0, 1.80, -0.26), jaw=(0, 1.735, -0.24),
        crop1=(0, 1.60, -0.30), crop2=(0, 1.38, -0.30), crop3=(0, 1.16, -0.27), belly=(0, 1.20, -0.02),
        rider1=(0.10, 1.80, 0.20), rider2=(-0.14, 1.74, 0.16), rider3=(0.12, 1.45, 0.16), rider4=(-0.10, 1.22, 0.16),
        clav=(0.05, 1.62, 0.0), arm=(0.235, 1.63, 0.02), fore=(0.33, 1.19, 0.07), hand=(0.33, 0.74, -0.08),
        leg=(0.11, 1.00, 0.10), shin=(0.15, 0.55, -0.03), foot=(0.15, 0.10, 0.09)),
    # Five people under one skin, up on two legs and his knuckles.
    grown=dict(
        height=3.30, hips=(0, 1.30, 0.34), spine=(0, 1.62, 0.30), chest=(0, 2.08, 0.08), hump=(0, 2.62, 0.36), neck=(0, 2.34, -0.38), head=(0, 2.42, -0.72), jaw=(0, 2.35, -0.70),
        crop1=(0, 2.12, -0.86), crop2=(0, 1.72, -0.84), crop3=(0, 1.34, -0.74), belly=(0, 1.50, -0.12),
        rider1=(0.40, 2.80, 0.42), rider2=(-0.46, 2.66, 0.30), rider3=(0.46, 2.15, 0.46), rider4=(-0.34, 1.62, 0.56),
        clav=(0.20, 2.36, -0.04), arm=(0.70, 2.36, -0.06), fore=(1.04, 1.60, 0.12), hand=(1.00, 0.86, -0.34),
        leg=(0.30, 1.26, 0.32), shin=(0.40, 0.68, 0.06), foot=(0.38, 0.13, 0.24)),
    # A dozen, on four limbs, the bag dragging under him.
    huge=dict(
        height=4.70, hips=(0, 1.72, 1.10), spine=(0, 2.18, 0.92), chest=(0, 2.86, 0.30), hump=(0, 3.84, 0.62), neck=(0, 2.98, -0.62), head=(0, 2.98, -1.16), jaw=(0, 2.88, -1.12),
        crop1=(0, 2.52, -1.34), crop2=(0, 1.86, -1.26), crop3=(0, 1.18, -1.02), belly=(0, 1.60, 0.30),
        rider1=(0.84, 4.02, 0.52), rider2=(-0.94, 3.78, 0.40), rider3=(0.98, 2.90, 0.96), rider4=(-0.66, 2.30, 1.40),
        clav=(0.48, 3.26, -0.02), arm=(1.52, 3.24, -0.14), fore=(2.10, 2.02, 0.02), hand=(1.94, 0.86, -0.56),
        leg=(0.62, 1.66, 1.08), shin=(0.88, 0.90, 0.70), foot=(0.88, 0.18, 0.98)),
)
# The hoop of his unhinged jaw: half width, reach ahead of the hinge, height of the chin.
HOOP = dict(small=(0.115, 0.23, 1.665), grown=(0.40, 0.62, 2.14), huge=(0.62, 0.86, 2.52))


def mirror(p):
    return (-p[0], p[1], p[2])


def joints(form):
    """Every bone's joint in the model's space."""
    j = J[form]
    out = {}
    fingers = fingers_of(form)
    for name in NAMES:
        base, side = (name[:-2], name[-1]) if name[-2:] in ('_l', '_r') else (name, '')
        if len(base) == 2 and base[0] in 'abcd' and base[1] in '12':
            p = fingers[base[0]][int(base[1]) - 1]
        else:
            p = j[base]
        out[name] = np.array(mirror(p) if side == 'l' else p, float)
    return out


def fingers_of(form):
    """Three fingers and a thumb: (knuckle, wrist of the arm that serves as a finger, its fingertips)."""
    j = J[form]
    h = np.array(j['hand'])
    s = {'small': 0.36, 'grown': 1.0, 'huge': 1.40}[form]
    out = {}
    for f, k, m, t in (('a', (-0.17, -0.11, -0.12), (-0.24, -0.50, -0.30), (-0.22, -0.72, -0.24)),
                       ('b', (0.00, -0.14, -0.15), (0.02, -0.53, -0.36), (0.03, -0.76, -0.30)),
                       ('c', (0.16, -0.11, -0.10), (0.26, -0.48, -0.24), (0.27, -0.70, -0.18)),
                       ('d', (-0.13, -0.04, 0.10), (-0.26, -0.34, 0.20), (-0.27, -0.55, 0.14))):
        out[f] = [h + np.array(v) * s for v in (k, m, t)]
    if form == 'small':
        # Still a man's hand, only longer.
        for f in out:
            out[f] = [h + (v - h) * (0.9, 0.95, 0.8) for v in out[f]]
    return out


D, U = (0, -1, 0), (0, 1, 0)
# Whom he has eaten. place.py sets them into him and writes eaten.py, each as:
# build, clothes (paint.py), pose, which way they face, which way their head
# lies, where their breastbone is, how deep they have sunk (0 plain to see, 1
# gone), and the bone they move with.
TEE, POLO, OFFICE, SCRUBS, WORKER, RUNNER, HOODIE = (dict(face=4, female=1, shoulder=0.182, muscle=0.86), dict(face=2, fat=0.6, shoulder=0.212), dict(face=3, shoulder=0.198, muscle=0.86), dict(face=1, female=1, shoulder=0.190, fat=0.2),
                                                     dict(face=5, shoulder=0.210, muscle=1.1), dict(face=4, female=1, shoulder=0.184, muscle=0.92), dict(face=0, shoulder=0.205, gaunt=0.8))
