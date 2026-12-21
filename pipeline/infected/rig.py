"""Bones and skin weights, on the skeleton src/horde.ts poses.

0 pelvis, 1 spine, 2 head, 3/4 left arm, 5/6 left leg, 7/8 right arm,
9/10 right leg, 11/12 ankles; then the sculpted bodies' own: 13 jaw,
14/15 hands, 16/17 fingers.
"""
import numpy as np

import anatomy as A
from dress import arm_frame
from noise import step

BONES = 18


def hinge(q, b):
    """How far each point swings with the jaw."""
    m = A.face(b['face'])
    y, z = q[:, 1], q[:, 2]
    # From the corner of the mouth back to the ear.
    line = m['lips'] - 0.001 + np.clip((z + 0.100) / 0.095, 0, 1) * (1.600 - m['lips'])
    down = step(0.004, -0.010, y - line)
    front = step(0.012, -0.035, z)
    throat = step(1.500, m['chin'] + 0.004, y)
    return down * front * throat


def weights(p, b, part='skin'):
    """p in the sculpting pose -> (n, BONES)."""
    n = len(p)
    w = np.zeros((n, BONES), np.float32)
    if part in ('head', 'eyes', 'hair', 'hardhat', 'hat', 'helmet', 'upper'):
        w[:, 2] = 1
    if part == 'lower':
        w[:, 13] = 1
        return w
    if part in ('eyes', 'hardhat', 'hat', 'upper'):
        return w
    if part == 'helmet':
        j = hinge(p, b) * (p[:, 1] < 1.60)
        w[:, 2], w[:, 13] = 1 - j, j
        return w
    neck = step(1.445, 1.545, p[:, 1] + 0.25 * (p[:, 2] - 0.0))
    if part == 'head':
        j = hinge(p, b)
        w[:, 2] = neck * (1 - j)
        w[:, 13] = neck * j
        w[:, 1] = 1 - neck
        return w
    if part == 'hair':
        t = step(1.42, 1.56, p[:, 1])
        w[:, 2], w[:, 1] = t, 1 - t
        return w
    side = np.where(p[:, 0] < 0, -1, 1)
    S, d = arm_frame(b)
    q = p * np.stack([side, np.ones(n), np.ones(n)], 1) - S
    t = q @ d
    perp = np.linalg.norm(q - t[:, None] * d, axis=1)
    # The hand's fingers stray further from the arm's axis than its sleeve.
    reach = 0.105 + 0.03 * b['ease'] * (part == 'top') + 0.12 * step(0.20, 0.45, t)
    arm = step(-0.050, 0.060, t) * (1 - step(reach, reach + 0.05, perp)) * (np.abs(p[:, 0]) > 0.06)
    if part in ('bottom', 'shoes', 'armour', 'hivis', 'belt', 'tie', 'badge'):
        arm = arm * 0
    fore = step(0.262, 0.328, t)
    hand = step(0.515, 0.560, t) * (part in ('skin', 'hands'))
    # Fingers bend past the knuckles, measured in the hanging hand.
    W = np.array(A.joints(b)['wrist'])
    h = (p * np.stack([side, np.ones(n), np.ones(n)], 1) - S) @ A.swing() + S
    grip = step(W[1] - 0.074, W[1] - 0.098, h[:, 1]) * hand * (h[:, 2] > W[2] - 0.052)
    y = p[:, 1]
    leg = step(0.905, 0.780, y)
    if part in ('bottom',):
        leg = step(0.915, 0.760, y)
    if part in ('top', 'hivis', 'armour', 'belt', 'tie', 'badge'):
        leg = step(0.90, 0.72, y) * 0.8
    shin = step(0.515, 0.425, y)
    foot = step(0.125, 0.070, y) if part != 'shoes' else step(0.20, 0.115, y)
    if part == 'bottom':
        foot = step(0.115, 0.050, y) * 0.5
    right = step(-0.030, 0.030, p[:, 0])
    core = (1 - arm) * (1 - leg)
    spine = step(0.930, 1.075, y)
    if part == 'belt':
        spine = spine * 0
    if part == 'armour':
        spine = spine * 0 + 1
    nk = neck if part in ('skin', 'hands', 'top') else 0 * neck
    if part == 'top':
        nk = nk * 0.35
    w[:, 0] += core * (1 - spine)
    w[:, 1] += core * spine * (1 - nk)
    w[:, 2] += core * spine * nk
    for s, k in ((0, 3), (1, 7)):
        m = arm * (side > 0 if s else side < 0)
        w[:, k] += m * (1 - fore)
        w[:, k + 1] += m * fore * (1 - hand)
        w[:, 14 + s] += m * fore * hand * (1 - grip)
        w[:, 16 + s] += m * fore * hand * grip
        g = (1 - arm) * leg * (right if s else 1 - right)
        w[:, k + 2] += g * (1 - shin)
        w[:, k + 3] += g * shin * (1 - foot)
        w[:, 11 + s] += g * shin * foot
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)


def relax(p, w, b):
    """Swing the arms back down to the bind pose."""
    out = p.copy()
    for side, bones in ((-1, (3, 4, 14, 16)), (1, (7, 8, 15, 17))):
        a = w[:, bones].sum(1, keepdims=True)
        S, _ = arm_frame(b, side)
        m = A.swing(side)
        out = out + a * (((p - S) @ m + S) - p)
    return out


def bind(b):
    s = b['shoulder']
    W = A.joints(b)['wrist']
    m = A.face(b['face'])
    return dict(shoulder=s, wrist=[0.004, W[1] - 1.073, W[2]], knuckle=[0.002, -0.080, -0.004], jaw=[0, 0.128, -0.006], chin=m['chin'])
