"""West Seventh to Ninth. See docs/west-ninth.md and docs/bremond.md.

Counts describe the principal wall, excluding dormers and partial basements.
The evidence describes the model reference, not present-day verification.
"""

# Name, material, tone, form, roof, estimated principal levels.
west = {
    # Nueces to San Antonio, Eighth to Ninth
    "550197": ("811 Nueces", "painted wood siding", "sage and white", "paired windows and offset porch", "north–south ridge and cross gable", 1),
    "696587": ("809 Nueces", "painted wood siding", "deep sage and cream", "wide front porch with partial railing", "broad west gable", 1),
    "717130": ("807 Nueces", "painted wood siding", "pale sage and white", "projecting south porch", "paired pitches with lower rear ridge", 1),
    "571037": ("Rise on 8th", "metal screen, cladding and glass", "white and red-brown", "offset balcony stacks over screened parking", "west pool terrace and three raised tower caps", 22),
    "719137": ("812 San Antonio", "concrete and reflective glass", "white and blue", "banded east office block and split parking decks", "recessed upper floor and raised cap", 7),
    "675979": ("West Eighth and San Antonio corner", "painted masonry", "cream", "bracketed gable above a sloping base", "overlapping hips and gable", 2),
    "530392": ("506 West Eighth", "masonry", "buff and pale trim", "setback house with exposed west basement", "long hip", 2),
    "525659": ("West Eighth lower house", "painted masonry", "pale with dark shutters", "compact south front beside parking screen", "short hip", 2),
    # San Antonio to Guadalupe, Eighth to Ninth
    "502652": ("Original Austin History Center", "limestone and metal", "cream and bronze", "triple arch loggia between Renaissance Revival wings", "raised center and smaller upper core", 1),
    "697943": ("John Henry Faulk Building", "concrete and glass", "pale concrete and dark blue", "deep piers over recessed base with blind north bays", "flat slab and rooftop plant", 4),
    # San Antonio to Guadalupe, Seventh to Eighth
    "677592": ("John Bremond Jr. House", "brick and cast iron", "yellow and white", "curved galleries above basement arches", "dormered mansard", 2),
    "484179": ("Pierre Bremond House", "masonry and painted wood", "gold and cream", "wraparound balcony and round corner turret", "hip and red cone", 2),
    "571499": ("Eugene Bremond House", "masonry and painted wood", "pale stone and cream", "raised gallery and taller rear wing", "separate hips", 1),
    "594417": ("Walter Bremond House", "limestone and wood", "pale stone and blue", "projecting west balcony and shuttered windows", "crested mansard", 2),
    "506710": ("Alfred Robinson House", "masonry and painted wood", "buff and white", "two-level west gallery and narrower upper floor", "hip and chimney", 2),
    "570361": ("Phillips–Bremond–Houston House", "stone and wood", "tan and dark green", "center door in five-bay Guadalupe front", "two intersecting hips", 1),
    "697151": ("Eighth Street outbuilding", "masonry", "buff", "low volume with paired openings", "hip", 1),
    # Nueces to San Antonio, Seventh to Eighth
    "503402": ("North–Evans Chateau", "stone and masonry", "warm gray and cream", "three-arch arcade and lower hall wing", "stepped roof and corner tower", 2),
    "463982": ("North Cottage", "painted masonry", "pale tan and red", "projecting bay and San Antonio steps", "red hip", 1),
    "591340": ("North Flats", "masonry and painted wood", "pale tan", "three stacked galleries above Seventh", "hip", 3),
    "612248": ("702 San Antonio former boarding house", "masonry and metal", "gray-buff", "shallow entrance canopy and exposed downhill floors", "flat with cornice", 4),
    "570544": ("West slope service building", "masonry and metal", "gray", "small rectangular volume", "flat with raised cap", 1),
    "718789": ("West slope shed", "metal and masonry", "warm gray", "low rectangular volume", "flat", 1),
    "590321": ("West Seventh lower west building", "masonry", "gray-buff", "long downhill frontage", "hip and shorter north rise", 1),
    "732956": ("West Seventh lower east building", "brick", "warm red-brown", "narrow elongated volume", "long hip", 1),
}

west_evidence = {
    "550197": "Texas Historical Commission registration and 2017 roof comparison, chimney position inferred",
    "696587": "Texas Historical Commission registration and 2017 roof comparison, porch details inferred",
    "717130": "Texas Historical Commission registration and 2017 roof comparison, trim inferred",
    "571037": "Rhode Partners completed views and 2017 roof comparison, pool edges and equipment inferred",
    "719137": "Owner photographs and 2017 roof comparison, owner lists seven levels and OSM six",
    "675979": "2017 roof comparison and partial corner view, finishes and lower openings inferred",
    "530392": "OSM address and 2017 roof comparison, facade and basement openings inferred",
    "525659": "2017 roof comparison, identity uncertain and shutters inferred",
    "502652": "Restoration architect and dated photographs with 2017 roof comparison, ornament estimated",
    "697943": "Restoration architect and 2025 photograph with 2017 roof comparison, rooftop plant inferred",
    "677592": "District history and dated photographs with 2017 roof comparison, ironwork simplified",
    "484179": "District history and dated photographs with 2017 roof comparison, railing pattern estimated",
    "571499": "HABS account and historical photographs with 2017 roof comparison, rear finish inferred",
    "594417": "District history and dated photographs with 2017 roof comparison, cresting simplified",
    "506710": "District history and exterior photographs with 2017 roof comparison, chimney and trim inferred",
    "570361": "District history and marker for identity, 2017 roof comparison with inferred facade",
    "697151": "2017 roof comparison, use uncertain and openings inferred",
    "503402": "Austin Woman’s Club history and dated views with 2017 roof comparison, hall details inferred",
    "463982": "Exterior photographs and 2017 roof comparison, downhill openings inferred",
    "591340": "Mapped address and 2017 roof comparison, lower levels and railings inferred",
    "612248": "Preservation architect and 2017 roof comparison, exposed openings estimated",
    "570544": "Sparse 2017 returns preclude roof comparison, height and equipment uncertain",
    "718789": "2017 roof comparison, use uncertain and finish inferred",
    "590321": "2017 roof comparison, wall material and openings inferred",
    "732956": "2017 roof comparison, brick finish and openings inferred",
}

_status_exceptions = {
    "675979": "matched / 2017 roof comparison, estimated finish",
    "530392": "matched / 2017 roof comparison, estimated finish",
    "525659": "matched / 2017 roof comparison, estimated finish",
    "570361": "matched / 2017 roof comparison, estimated finish",
    "697151": "matched / 2017 roof comparison, use uncertain",
    "591340": "matched / 2017 roof comparison, lower levels inferred",
    "570544": "matched / sparse 2017 returns, height uncertain",
    "718789": "matched / 2017 roof comparison, use uncertain",
    "590321": "matched / 2017 roof comparison, estimated finish",
    "732956": "matched / 2017 roof comparison, estimated finish",
}
west_status = {
    key: _status_exceptions.get(key, "matched / 2017 roof comparison")
    for key in west
}
