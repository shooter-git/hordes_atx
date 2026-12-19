"""San Jacinto worksheet targets. See docs/jacinto-inventory.md for provenance.

Keep City IDs even when several fronts share a ring or a structure was removed.
The floor field counts modeled wall levels in the tallest part of each group.
"""

jacinto = {
    # Cesar Chavez to Third
    "612352": ("Austin Marriott Downtown", "glass and metal", "blue and silver", "east tower and dining gallery", "pool terrace and lounge", 31),
    "596899": ("Former restaurant at 307 East Second", "removed", "none", "cleared site", "none", 0),
    "611992": ("117 San Jacinto restaurant row", "brick and glass", "red clay", "three glazed fronts", "flat with overrun", 1),
    "551482": ("207 San Jacinto dining row", "brick and glass", "red and brown", "three bays and clerestory", "flat with equipment", 1),
    "504868": ("Third and Trinity corner", "brick and metal", "clay and bronze", "service court and corner canopy", "split terrace", 1),
    "548918": ("Block 16 restaurant ranges", "brick", "ochre and red", "two ranges with covered decks", "flat with raised returns", 1),
    # Third to Fifth
    "503420": ("301 to 311 East Fifth and Hotel Trinity", "brick and composite panels", "clay and sand", "restaurant, music venue and hotel", "pool deck and lounge", 14),
    "502206": ("Residence Inn and Courtyard", "brick and concrete", "red and tan", "two wings over a recessed court", "two heights and a service cap", 11),
    "622435": ("Railyard east courts", "brick", "red and brown", "two interlocking courts", "pitched ridges", 3),
    "732908": ("Railyard parking shelters", "steel", "gray", "two open rows on posts", "low metal covers", 1),
    "699715": ("301 San Jacinto and 304 East Third", "brick and metal", "red and clay", "dining and warehouse bays", "split flat roofs", 1),
    "633631": ("310 East Third", "brick", "red", "low street frontage", "flat", 1),
    "651813": ("Third Street outbuilding", "concrete", "gray", "small detached volume", "metal cap", 1),
    # Fifth to Seventh
    "549629": ("East Sixth north row at Trinity", "brick and stone", "buff and red", "nine fronts, arches and marquee", "stepped parapets", 3),
    "617611": ("East Sixth south row at Trinity", "brick and stone", "red and cream", "twelve fronts and corner arch", "stepped parapets", 2),
    "466030": ("Westin Austin Downtown", "glass and metal", "blue and bronze", "upper wings and glazed base", "pool terrace and screen", 18),
    "677163": ("Coppertank block", "brick", "red", "warehouse and dining bays", "two roof levels", 1),
    # Seventh to Ninth
    "656414": ("St David’s Episcopal Church and parish campus", "stone and concrete", "buff and gray", "nave, parish wings and garage", "pitched halls and parking decks", 7),
    "697107": ("J. J. Pickle Federal Building", "concrete and granite", "pale gray and charcoal", "chamfered bays over a plinth", "west equipment screen", 11),
    # Ninth to Eleventh
    "570103": ("Former post office at Ninth", "concrete and glass", "gray and ivory", "long slab and plaza return", "western screen", 3),
    "590584": ("Ninth Street small structure", "metal", "steel gray", "detached bay", "flat", 1),
    "527558": ("Veterans Building and Capital Studios", "brick and metal panels", "clay, jade and blue", "shaded office and courtyard housing", "stepped roofs", 6),
    "506699": ("East Tenth low row", "brick", "tan", "two rows of windows", "flat", 2),
    "566828": ("Tenth Street small structure", "metal", "steel gray", "detached bay", "flat", 1),
    "625176": ("East Tenth low annex", "concrete", "gray", "clipped corner", "flat", 1),
    # Lake frontage
    "624402": ("San Jacinto Center", "limestone and granite", "cream and pink", "receding corner bays", "pyramidal cap", 21),
    "568078": ("San Jacinto lakeside annex", "stone and glass", "pink and charcoal", "lower level exposed to the trail", "flat with small overrun", 2),
    "655236": ("Four Seasons Residences", "masonry and glazing", "stone and blue", "balconies and covered passage", "stepped penthouse", 32),
    "715185": ("Four Seasons Hotel Austin", "masonry and glazing", "warm ivory", "arrival canopy and low ballroom", "three hips", 10),
    "587277": ("Hotel east return", "stone and glass", "cream and blue gray", "narrow projection", "flat", 1),
    "697971": ("Poolside outbuilding", "stone and glass", "cream and blue gray", "small detached volume", "flat", 1),
}

jacinto_evidence = {
    "612352": "CTBUH 117.7 m, builder and 2021 opening, post-flight tower",
    "596899": "City demolition permit 2024-161015 BP final 10 March 2025",
    "611992": "USGS roof and operator listing, relocation announced but demolition unconfirmed",
    "551482": "USGS roof and operator photographs, interpreted shop divisions",
    "504868": "USGS roof and OSM service recess, estimated canopy and finishes",
    "548918": "USGS roofs and City decks 473234 and 580519, Block 16 proposal excluded",
    "503420": "USGS west roofs and DPR 2026 completion, estimated 47.53 m for the east hotel",
    "502206": "USGS split roofs and hotel galleries, modeled height 42.8 m",
    "622435": "USGS ridges and owner references, estimated eaves",
    "732908": "USGS cover strips and OSM 135049622, posts and beam depths estimated",
    "699715": "USGS roof pair and OSM frontages, estimated finishes",
    "633631": "USGS roof and OSM 328634445, estimated finish",
    "651813": "City height, use and finish unverified",
    "549629": "USGS roof breaks and Texas Historical Commission district survey, original marquee",
    "617611": "USGS roof breaks and district survey, interpreted shop widths and awnings",
    "466030": "USGS roof tiers, engineer and hotel references, estimated pool layout",
    "677163": "USGS roofs, OSM and operator references, estimated openings",
    "656414": "USGS ridges and decks, parish restoration and campus references",
    "697107": "USGS roof tiers and GSA architectural history",
    "570103": "USGS roof, public law and GSA history, estimated screen",
    "590584": "City height, use and finish unverified",
    "527558": "USGS roof split, state and housing architect references, estimated window counts",
    "506699": "USGS roof median, estimated facade",
    "566828": "City height, use and finish unverified",
    "625176": "USGS roof at local y35.16 takes precedence over the City height in the model",
    "624402": "USGS roof tiers, owner and historic exterior photograph",
    "568078": "USGS roof, City patio and OSM footprint, use unverified",
    "655236": "USGS roof sequence and architects, estimated recess depths",
    "715185": "USGS roof tiers, owner and architect photographs, City deck and OSM pool",
    "587277": "Measured roof return, use and finish unverified",
    "697971": "City height, use and finish unverified",
}

jacinto_status = dict.fromkeys(jacinto, "matched / 2017 roof fit")
jacinto_status.update({
    "596899": "former ring / demolished",
    "612352": "matched / post-flight published height",
    "503420": "mixed ages / east hotel height estimated",
    "611992": "matched / demolition unconfirmed",
    "625176": "matched / 2017 roof replaces taller estimate",
    "568078": "matched / roof fit, use unverified",
    "587277": "matched / roof return, use unverified",
})
for _key in ("651813", "590584", "566828", "697971"):
    jacinto_status[_key] = "matched / small structure, estimated finish"
