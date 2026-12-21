"""Who the infected were: build, face, clothes, hair and wounds of each body.

Colours here are only the parts a look never re-dyes. src/infected.ts dyes the
cloth, skin and hair of each of the 24 looks.
"""

BASE = dict(shoulder=0.205, muscle=1.0, fat=0.0, female=0, claw=0.75, gaunt=0.4, stare=0.5, gape=0.6, face=0,
            hem=0.900, sleeve=0.17, neckline=1.470, ease=1.0, legs=0.075, shoes='sneaker', hair='short', gray=0.0, seed=1, wounds=[], extras=[])


def who(**k):
    return {**BASE, **k}


CAST = {
    # Hooded sweatshirt over jeans.
    'hoodie': who(face=0, top='hoodie', sleeve=0.505, hem=0.885, ease=1.25, neckline=1.482, bottom='jeans', hair='short', gray=0.4, seed=3, gaunt=0.7,
                  wounds=[('head', (0.052, 1.575, -0.085), 0.017), ('body', (-0.075, 1.20, -0.12), 0.045)]),
    # T-shirt, jeans and long hair.
    'tee': who(face=4, female=1, shoulder=0.182, muscle=0.86, top='tee', sleeve=0.115, hem=0.890, ease=0.85, bottom='jeans', hair='long', seed=5, gape=0.9,
               wounds=[('neck', (0.048, 1.475, -0.030), 0.026), ('arm', (0.0, 0.20, -0.03), 0.030)]),
    # A big man in a polo shirt and shorts.
    'polo': who(face=2, fat=0.85, shoulder=0.216, muscle=1.14, gaunt=0, top='polo', neckline=1.486, sleeve=0.17, hem=0.885, ease=0.9, bottom='shorts', legs=0.42, hair='crop', seed=8,
                wounds=[('body', (0.070, 1.06, -0.175), 0.050), ('arm', (0.0, 0.40, -0.02), 0.026)]),
    # Office shirt, sleeves rolled, with a loosened tie.
    'office': who(face=3, shoulder=0.198, muscle=0.86, gaunt=0.6, top='shirt', sleeve=0.33, hem=0.905, ease=1.0, neckline=1.490, bottom='slacks', shoes='dress', hair='fringe', gray=1.0, seed=13, extras=['tie'],
                  wounds=[('head', (-0.040, 1.700, -0.080), 0.019), ('body', (0.060, 1.30, -0.10), 0.034)]),
    # Hospital scrubs.
    'scrubs': who(face=1, female=1, shoulder=0.192, muscle=0.95, fat=0.32, gaunt=0, top='scrubs', sleeve=0.18, hem=0.850, ease=1.25, neckline=1.455, bottom='scrubs', legs=0.09, shoes='clog', hair='crop', gray=0.35, seed=21, extras=['badge'],
                  wounds=[('body', (0.02, 1.11, -0.13), 0.052), ('neck', (-0.050, 1.485, -0.02), 0.022)]),
    # Road crew: work shirt, reflective vest and hard hat.
    'worker': who(face=5, shoulder=0.212, muscle=1.12, gaunt=0.2, top='shirt', sleeve=0.505, hem=0.900, neckline=1.488, bottom='jeans', shoes='boot', hair='crop', gray=0.6, seed=34, extras=['hivis', 'hardhat'],
                  wounds=[('head', (0.050, 1.560, -0.080), 0.016), ('body', (-0.09, 1.26, -0.10), 0.030)]),
    # Uniform shirt, body armour and duty belt.
    'officer': who(face=2, shoulder=0.210, muscle=1.10, gaunt=0.35, top='uniform', sleeve=0.17, hem=0.910, neckline=1.488, bottom='slacks', shoes='boot', hair='crop', seed=40, extras=['armour', 'belt'], gape=0.8,
                   wounds=[('neck', (0.050, 1.480, -0.025), 0.026), ('head', (-0.046, 1.590, -0.090), 0.014), ('arm', (0.0, 0.42, -0.02), 0.030)]),
    # Bare-chested and starved, in what is left of his trousers.
    'starved': who(face=0, shoulder=0.200, muscle=0.80, gaunt=1.0, top=None, bottom='rags', legs=0.22, shoes=None, hair='wisps', gray=0.7, seed=55, stare=0.9, gape=1.0,
                   wounds=[('body', (0.065, 1.13, -0.10), 0.060), ('body', (-0.085, 1.33, -0.09), 0.026), ('head', (0.050, 1.572, -0.080), 0.024), ('arm', (0.0, 0.36, -0.02), 0.034)]),
    # Tank top and running shorts.
    'runner': who(face=4, female=1, shoulder=0.184, muscle=0.92, gaunt=0.35, top='tank', sleeve=-0.01, hem=0.900, ease=0.55, neckline=1.405, bottom='shorts', legs=0.60, hair='tail', seed=68, gape=0.75,
                  wounds=[('arm', (0.0, 0.10, -0.02), 0.034), ('body', (-0.05, 1.16, -0.10), 0.034), ('head', (0.045, 1.580, -0.085), 0.013)]),
    # Firefighter's turnout coat and trousers.
    'turnout': who(face=5, shoulder=0.212, muscle=1.06, gaunt=0.3, top='coat', sleeve=0.515, hem=0.790, ease=2.1, neckline=1.492, bottom='turnout', legs=0.085, shoes='boot', hair='crop', gray=0.3, seed=77, extras=['strips'],
                   wounds=[('head', (0.0, 1.700, -0.095), 0.018), ('body', (0.08, 1.16, -0.13), 0.040)]),
    # Guardsman: camouflage uniform, plate carrier and helmet.
    'guard': who(face=0, shoulder=0.210, muscle=1.08, gaunt=0.45, top='uniform', sleeve=0.500, hem=0.905, neckline=1.490, ease=1.15, bottom='slacks', shoes='boot', hair='crop', seed=89, extras=['armour', 'belt', 'helmet'],
                 wounds=[('head', (-0.050, 1.575, -0.085), 0.018), ('arm', (0.0, 0.33, -0.02), 0.034)]),
    # State trooper: tan shirt, blue tie, straw hat.
    'trooper': who(face=3, shoulder=0.208, muscle=1.06, gaunt=0.4, top='uniform', sleeve=0.505, hem=0.905, neckline=1.488, bottom='slacks', shoes='boot', hair='crop', gray=0.8, seed=95, extras=['belt', 'tie', 'hat'], gape=0.8,
                   wounds=[('neck', (-0.050, 1.482, -0.025), 0.024), ('body', (0.075, 1.15, -0.12), 0.040), ('head', (0.048, 1.575, -0.085), 0.013)]),
    # Travis County deputy: tan short-sleeved shirt, black trousers and belt.
    'deputy': who(face=0, shoulder=0.209, muscle=1.10, gaunt=0.4, top='uniform', sleeve=0.17, hem=0.910, neckline=1.488, bottom='slacks', shoes='boot', hair='short', gray=0.1, seed=101, extras=['belt'], gape=0.75,
                  wounds=[('arm', (0.0, 0.33, -0.02), 0.032), ('body', (-0.060, 1.14, -0.12), 0.042), ('head', (-0.048, 1.578, -0.085), 0.014)]),
}
