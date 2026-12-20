"""West Downtown inventory. See docs/nueces.md for sources and limits."""
nueces = {
    "486659": ("Paired bungalows on West Ninth", "wood siding", "gray", "single storey with two rear wings", "hip and rear returns", 1),
    "549754": ("801 Rio Grande", "painted siding", "cream", "Queen Anne with stacked porches", "hip", 2),
    "550512": ("808 Nueces", "concrete and glass", "white and charcoal", "long ribbon windows and projecting entry", "flat, raised strip", 2),
    "550627": ("West Ninth outbuilding", "masonry", "neutral gray", "detached shed", "hip", 1),
    "614244": ("603 West Ninth", "masonry", "brown", "Colonial duplex", "hip", 2),
    "625253": ("809 Rio Grande", "painted siding", "pale", "corner residence", "hip", 2),
    "652313": ("600 West Eighth", "concrete and glass", "white", "framed office bays", "two plant rooms", 3),
    "698070": ("609 West Ninth", "painted siding", "pale", "Foursquare", "two hips", 2),
    "700086": ("807 Rio Grande", "masonry", "buff", "school", "flat with raised center", 2),
    "718307": ("Crow-Tenant House", "painted siding", "gray", "inset porch and upper window bay", "truncated hip and shed", 2),
    "720074": ("Rio Grande annex", "painted siding", "pale", "rear volume", "flat", 2),
    "503676": ("Posada del Rey", "stucco", "warm beige", "arched street front with balconies", "tiled edge and raised entrance", 3),
    "529111": ("507 West Seventh", "wood siding", "gray", "Craftsman bungalow", "main and rear hip", 1),
    "570832": ("Stratford Arms", "brick", "buff", "paired sashes and projecting cornice", "chimneys", 3),
    "587877": ("512 and 520 West Sixth", "masonry and glass", "tan and dark metal", "adjoining shopfronts", "stepped rear", 1),
    "654552": ("Emma West Flats", "brick", "tan", "stacked galleries", "flat and chimneys", 2),
    "699602": ("607 Nueces", "limestone", "white", "narrow house", "gable", 1),
    "548904": ("Sixth and Guadalupe", "glass and metal", "blue-gray", "folded office and stepped residential slab over parking", "screened crown and pool terrace", 66),
    "715410": ("James T Brown House", "brick and painted wood", "yellow and white", "shuttered windows and columned porch", "hip", 1),
}
for key in ("505747", "528471", "652499", "663109", "736574"):
    nueces[key] = ("Accessory structure " + key, "estimated metal", "gray", "small detached volume", "flat", 1)
for key, name in (("594575", "Rio Grande canopy"), ("655571", "Nueces covered patio")):
    nueces[key] = (name, "estimated metal", "dark", "open sides on posts", "flat", 1)

nueces_evidence = dict.fromkeys(nueces, "Historic district inventory and 2017 roof returns, side bays estimated")
nueces_evidence.update({
    "548904": "Gensler and JE Dunn completion views, TerraFrost 2024, internal deck lines estimated",
    "715410": "Travel Photo Base and 2017 roof returns, rear details inferred",
    "587877": "OSM and 2017 returns, storefront divisions inferred",
    "570832": "Location photographs and 2017 returns, cornice spacing estimated",
    "503676": "Listing views, City pool and drive, 2017 returns, courtyard details estimated",
    "486659": "District inventory and 2017 returns, OSM street number differs",
    "720074": "2017 roof returns, annex use and finish inferred",
    "550627": "2017 roof returns, use and finish uncertain",
})
nueces_status = dict.fromkeys(nueces, "matched / 2017 roof comparison")
nueces_status["548904"] = "matched / post-flight tower"
for key in ("505747", "528471", "594575", "652499", "655571", "663109", "736574"):
    nueces_status[key] = "matched / small core, estimated finish"
    if key in ("594575", "655571"):
        nueces_status[key] = "matched / sparse roof, estimated finish"
    nueces_evidence[key] = "Insufficient historical interior returns, estimated finish and supports"
