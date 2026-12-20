"""Rio Grande to Nueces, West Sixth to Eighth. See docs/rio.md."""

# Name, material, tone, form, roof, principal levels. The shop names in
# this reference worksheet do not appear as brand graphics in the game.
rio = {
    "675245": ("Sayers House", "painted stucco and brick", "ochre with ivory trim", "Foursquare with balcony and square porch piers", "hip, west dormer and chimney", 2),
    "588988": ("707 Rio Grande", "brick and glass", "brown and charcoal", "two-level office with narrow street end", "flat with low north equipment", 2),
    "588017": ("Gilfillan House", "brick and stone", "salmon and pale trim", "Mission parapet, west carriage arch and east loggia", "wide hip and rear return", 2),
    "486167": ("Nueces alley outbuilding", "masonry and sheet metal", "buff and gray", "small detached volume", "low hip", 1),
    "568273": ("Martin House", "brick and painted wood", "buff with dark shutters", "west gable and open two-storey south gallery", "metal hips with front dormer", 2),
    "506563": ("701 Rio", "brick, glass and metal", "white piers, dark base and bronze screen", "paired double-height frames over recessed southwest lobby", "flat terrace and raised central plant", 5),
    "735287": ("Seven Apartments", "concrete and glass", "blue-green glass and pale framing", "faceted residential shaft over parking", "separate ledge, screened plant and southeast pool terrace", 24),
    "587544": ("Nueces restaurant and bar group", "brick, timber and metal", "brown, red and teal", "low north restaurant, side awnings and taller rear venue", "barrel roof and rising alley pitch", 2),
    "462908": ("Nueces alley food trailer", "sheet metal", "silver and teal", "short body with serving hatch", "flat", 1),
    "487808": ("West Sixth and Nueces corner bar", "metal and glass", "light fascia over dark slats", "front patio and recessed window bays", "higher rear deck", 1),
    "530377": ("Canopy Austin Downtown", "brick, concrete and glass", "tan west and red east wings", "courtyard hotel with restaurant, projecting balconies and east drive", "lower north bar, pool deck and pavilion", 6),
    "569049": ("620 West Sixth", "masonry and steel", "red-brown and charcoal", "two floors of street frontage under an open terrace", "raised side screens around lower center", 2),
}

rio_evidence = {
    "675245": "City 2026 permit photograph and 2017 roof returns, later rehabilitation unconfirmed",
    "588988": "City 2020 zoning review and 2017 roof returns, finish and bays estimated",
    "588017": "Texas Historical Commission 2019 photo and 2017 roof returns, side openings inferred",
    "486167": "2017 roof returns, openings and function uncertain",
    "568273": "Texas Historical Commission 2019 photo and 2017 roof returns, rear details estimated",
    "506563": "Completed architect and glazing photos after 2017, City MAX with inferred equipment",
    "735287": "2017 roof returns, 2019 Commons photo and owner amenities, pool extent inferred",
    "587544": "2017 roof returns, OSM and venue references, exact tenancy and awnings uncertain",
    "462908": "Small core with no usable 2017 roof returns, City MAX and inferred trailer finish",
    "487808": "2017 roof returns and adjoining hotel opening photograph, rear facade inferred",
    "530377": "2020 completion photos after 2017, City MAX with estimated upper setbacks",
    "569049": "2017 roof returns and 2026 alteration filing, construction progress uncertain",
}

_exceptions = {
    "675245": "matched / partial 2017 roof, 48.7% coverage",
    "506563": "matched / post-flight exterior study",
    "530377": "matched / post-flight exterior study",
    "462908": "matched / small core, estimated finish",
    "588988": "matched / 2017 roof comparison, estimated finish",
    "486167": "matched / 2017 roof comparison, use uncertain",
    "569049": "matched / 2017 roof comparison, alterations uncertain",
    "587544": "matched / 2017 roof comparison, estimated finish",
}
rio_status = {key: _exceptions.get(key, "matched / 2017 roof comparison") for key in rio}
