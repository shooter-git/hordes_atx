"""The living: six people, their bodies, faces and what they wear.

Bodies and faces are MakeHuman's sliders (human.py); src/people.ts holds the same
six in the same order with their colours.
"""

BOTH = lambda name, w: {name.replace('*', s): w for s in 'lr'}
E = 'eyes/*-eye-'

SIX = [
    # A lean man past fifty in a field jacket.
    dict(female=0, age=52, muscle=0.62, weight=0.50, race={'caucasian': 0.8, 'african': 0.2}, tall=1.77, skin='middleage_caucasian_male',
         wear=['male_casualsuit05', 'shoes02'], hair='short02', brow='eyebrow009', eyes='blue', stubble=0.55,
         detail={'nose/nose-hump-incr': 0.5, 'nose/nose-scale-vert-incr': 0.3, 'chin/chin-width-incr': 0.4, 'chin/chin-prominent-incr': 0.4, **BOTH('cheek/*-cheek-bones-incr', 0.5), 'head/head-rectangular': 0.4}),
    # A woman of forty, close-cropped, in a tee and jeans.
    dict(female=1, age=36, muscle=0.62, weight=0.52, race={'african': 1.0}, tall=1.68, skin='middleage_african_female',
         wear=['female_casualsuit01', 'shoes02'], hair='curls', brow='eyebrow001', eyes='brown', stubble=0,
         detail={**BOTH('cheek/*-cheek-bones-incr', 0.5), 'head/head-oval': 0.5, 'chin/chin-prominent-incr': 0.2}),
    # A broad young man in a sweater and a plate carrier.
    dict(female=0, age=30, muscle=0.80, weight=0.52, race={'caucasian': 0.7, 'asian': 0.3}, tall=1.80, skin='young_caucasian_male',
         wear=['male_casualsuit02', 'shoes02'], hair='short04', brow='eyebrow008', eyes='brownlight', stubble=0.35, gear=['vest'],
         detail={'head/head-square': 0.6, 'chin/chin-jaw-drop-incr': 0.2, 'chin/chin-width-incr': 0.5, 'nose/nose-width2-incr': 0.3}),
    # An old man, heavier, in a work shirt and a cap.
    dict(female=0, age=68, muscle=0.50, weight=0.62, race={'caucasian': 1.0}, tall=1.74, skin='old_caucasian_male',
         wear=['male_casualsuit01', 'shoes01'], hair=None, brow='eyebrow012', eyes='grey', stubble=0.45, gear=['cap'],
         detail={'nose/nose-volume-incr': 0.4, 'nose/nose-hump-incr': 0.3, 'ears/l-ear-scale-incr': 0.4, 'ears/r-ear-scale-incr': 0.4, 'head/head-round': 0.3}),
    # A slight young woman with a ponytail under a cap.
    dict(female=1, age=26, muscle=0.58, weight=0.42, race={'asian': 1.0}, tall=1.65, skin='young_asian_female',
         wear=['male_casualsuit03', 'shoes02'], hair='ponytail01', brow='eyebrow004', eyes='brown', stubble=0, gear=['cap'],
         detail={'head/head-oval': 0.5, 'chin/chin-triangle': 0.2}),
    # A big man in overalls with a beard and a wool hat.
    dict(female=0, age=45, muscle=0.75, weight=0.68, race={'african': 1.0}, tall=1.81, skin='middleage_african_male',
         wear=['male_worksuit01', 'shoes01'], hair=None, brow='eyebrow009', eyes='brown', stubble=0, beard=1, gear=['beanie'],
         detail={'head/head-square': 0.4, 'chin/chin-width-incr': 0.4, 'nose/nose-flaring-incr': 0.2}),
]
