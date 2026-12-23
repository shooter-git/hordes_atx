"""The living: who they are and the clothes they share.

Six people, one for each generated, fictional face on public/surfaces/cast.ktx2.
Heads are one mesh fitted to six skulls. Clothes are three tops over one pair of
trousers and boots. src/survivors.ts dyes and combines them.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'infected'))
from cast import BASE

# hair: how thick it stands off the scalp (metres).
LIVING = dict(living=True, gaunt=0, gape=0, stare=0.35, claw=0.5, wounds=[], hair='crop')


def who(**k):
    return {**BASE, **LIVING, **k}


HEADS = [
    who(face=0, thick=0.0045, seed=3),
    who(face=1, thick=0.0100, seed=5, female=1, fat=0.30, shoulder=0.186),
    who(face=2, thick=0.0016, seed=7, fat=0.35),
    who(face=3, thick=0.0050, seed=9),
    who(face=4, thick=0.0050, seed=11, female=1, shoulder=0.186),
    who(face=5, thick=0.0035, seed=13),
]
MAN = who(face=2, shoulder=0.205, muscle=1.02, seed=21)
WOMAN = who(face=4, shoulder=0.186, muscle=0.88, female=1, seed=23)
LOWER = {**MAN, 'bottom': 'jeans', 'legs': 0.105, 'shoes': 'boot'}
TOPS = {
    'jacket': {**MAN, 'top': 'uniform', 'sleeve': 0.508, 'hem': 0.835, 'neckline': 1.488, 'ease': 1.30, 'seed': 31},
    'hoodie': {**MAN, 'top': 'hoodie', 'sleeve': 0.508, 'hem': 0.872, 'neckline': 1.482, 'ease': 1.05, 'seed': 37, 'extras': ['armour']},
    'shirt': {**WOMAN, 'top': 'shirt', 'sleeve': 0.315, 'hem': 0.862, 'neckline': 1.490, 'ease': 0.95, 'seed': 41},
}
# Which tops carry the straps of a pack, and how far out they sit.
STRAPS = {'jacket': 0.088, 'shirt': 0.078}
