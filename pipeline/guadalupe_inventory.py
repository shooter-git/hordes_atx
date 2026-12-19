"""Offline facade worksheet data for the five Guadalupe-to-Lavaca groups.

See docs/guadalupe-inventory.md. The plan match in each status depends on
inventory.py's checked source digest. These strings do not certify a render.
"""

# Name, material, tone, form, roof, estimated visible levels of principal mass.
guadalupe = {
    # East, blocks 0398 and 0382
    "697347": ("Austin City Hall", "limestone and copper", "buff and weathered copper", "faceted council building over terraced plaza", "sloping planes and photovoltaic canopy", 4),
    "698592": ("Block 21, W Austin and music theater", "glass, metal and concrete", "blue gray with warm soffits", "recessed balcony tower over theater and podium", "stepped crown and separate theater roof", 36),
    # Mid, blocks 0364 and 0342
    "590100": ("Former William P. Hobby state offices", "concrete, stucco and glazing", "sand and bronze", "two office groups around forecourt", "stepped shoulders and raised cores", 14),
    "463503": ("Hotel ZaZa and Gables Republic Square", "brick, masonry and glass", "red and pale stone", "balconies over masonry podium", "upper terraces, pool and plant screens", 24),
    "529498": ("Plaza Lofts, West Fifth venues and Hanover Republic Square", "masonry, glass and metal", "buff and reflective blue", "lofts, two low venues and tower over garage", "split low roofs and high eastern crown", 44),
    # Sixth, blocks 0324 and 0307
    "osm-55932534": ("ATX Tower", "aluminum and glazing", "silver and cool blue", "angled transfers above parking and office levels", "terrace and raised screen", 58),
    "675486": ("301 West Sixth venue row", "brick with stone trim", "red brown and cream", "clipped entry corner and taller central bays", "split roofs with stepped cornice", 2),
    "734506": ("300 West Sixth", "metal and glazing", "bronze and blue gray", "setback office slab and northern garage", "curved vault and separate garage plant", 23),
    "633858": ("Royal Arch Masonic Lodge", "brick and cast trim", "buff and cream", "seven storefront and lodge bays under awning", "three stepped roof levels", 3),
    # Eighth, blocks 0286 and 0269
    "504304": ("700 Lavaca county offices", "stone bands and glazing", "light stone and dark gray", "diagonal shaft above low triangular wings", "three raised service volumes", 15),
    "502598": ("West Eighth county garage", "concrete", "pale gray", "open decks and paired approaches", "sloped parking deck and raised enclosure", 8),
    "551321": ("Hirshfeld House", "brick, stone and wood", "warm brick and pale trim", "curved wraparound gallery and west wing", "stepped roof with flanking chimneys", 2),
    "698282": ("Hirshfeld Cottage", "stone", "pale limestone", "low cottage", "three hipped sections", 1),
    "487267": ("Probable Hirshfeld carriage house", "estimated masonry", "warm neutral", "two-level rear building", "pitched roof", 2),
    "549738": ("Hirshfeld western outbuilding", "estimated masonry", "neutral", "small detached structure", "low hipped roof", 1),
    # Tenth, blocks 0254 and 0237
    "526673": ("306 West Ninth", "estimated masonry", "tan", "one level with driveway opening", "flat parapet", 1),
    "714865": ("West Ninth small enclosure", "estimated solid panels", "neutral", "compact detached enclosure", "low cover", 1),
    "733659": ("West Ninth and Lavaca corner", "estimated masonry and metal", "taupe and gray", "two east openings", "flat roof with narrow elevated rails", 1),
    "507138": ("Rusk Building at 910 Lavaca", "masonry and tile", "cream and terracotta", "former garage with L-shaped loft", "crossing ridges and turret", 2),
    "652663": ("Holt Building", "estimated brick and glazing", "warm tan", "low county office", "flat with southwest projection", 1),
    "633540": ("1010 Lavaca county offices", "estimated brick and glass", "buff and dark glazing", "taller Eleventh wing with lower returns", "stepped wings and equipment enclosure", 4),
}

guadalupe_evidence = {
    "697347": "City perimeter, USGS roof and plaza returns, architect and landscape records",
    "698592": "USGS elevations and published 145.3 m tower, City maximum differs",
    "590100": "USGS complex retained, later redevelopment proposed and current condition uncertain",
    "463503": "2019 hotel and residences, published 93 m and City exterior photograph",
    "529498": "USGS west roofs, post-flight 157.3 m east tower on a shared City record",
    "osm-55932534": "Updated OSM plan, architect completion record and published 675 ft height",
    "675486": "USGS roof sections, historic review and later venue references",
    "734506": "USGS garage comparison and measured curved vault, previous upper setbacks retained",
    "633858": "National Register exterior description and USGS stepped roof",
    "504304": "County study, City photograph and USGS diagonal upper volumes",
    "502598": "County reports seven stories, mapped eight levels include the roof deck",
    "551321": "State heritage records, 2026–27 inspection list and USGS roof returns",
    "698282": "State heritage records and USGS hipped roof fit",
    "487267": "USGS roof and historical context, carriage-house identification uncertain",
    "549738": "City plan and USGS roof comparison, use and finish unknown",
    "526673": "USGS low roof and City driveway, finish estimated",
    "714865": "City plan and sparse upper returns, height and use uncertain",
    "733659": "USGS flat roof and three narrow return bands, function unknown",
    "507138": "County inventory, architectural archive and USGS ridges, turret estimated",
    "652663": "County inventory and USGS roof, facade estimated",
    "633540": "County project record, OSM levels and USGS roof sections",
}

# Distinguish the original municipal MAX from later roof or tower studies.
_status_exceptions = {
    "697347": "matched / 2017 roof fit, City maximum differs",
    "698592": "matched / published target and 2017 roof fit",
    "590100": "matched / 2017 condition, redevelopment uncertain",
    "463503": "matched / post-flight hotel",
    "529498": "matched / mixed 2017 roofs and later tower",
    "osm-55932534": "matched / post-flight tower",
    "487267": "matched / 2017 roof fit, probable identification",
    "549738": "matched / 2017 roof fit, estimated finish",
    "714865": "matched / sparse returns, estimated height",
    "733659": "matched / 2017 roof fit, upper rails estimated",
}
guadalupe_status = {
    key: _status_exceptions.get(key, "matched / 2017 roof comparison")
    for key in guadalupe
}
