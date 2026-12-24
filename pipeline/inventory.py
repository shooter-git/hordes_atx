"""Generate the building index and facade worksheet from a game map."""

import csv, hashlib, json
from pathlib import Path
from jacinto_inventory import jacinto, jacinto_status, jacinto_evidence
from guadalupe_inventory import guadalupe, guadalupe_status, guadalupe_evidence
from rio_inventory import rio, rio_status, rio_evidence
from nueces_inventory import nueces, nueces_status, nueces_evidence
from west_inventory import west, west_status, west_evidence
import shapely as sh

root = Path(__file__).resolve().parents[1]
data = (root / "public/data/world.json").read_bytes()
city = json.loads(data)
digest = hashlib.sha256(data).hexdigest()
# The plan check covers the building records and play boundary. Later
# terrain-only improvements do not change the verified plan coordinates.
plan = json.dumps([city["buildings"], city["boundary"]], separators=(",", ":"))
checked = hashlib.sha256(plan.encode()).hexdigest() == "653217cfd08512897610f578846e23d3a0a8ba13db223f5ff24007f97ecf4f67"
doc = root / "ACCURACY.md"
separator = "<!-- building index -->"
prefix, _, remaining = doc.read_text().partition(separator)
suffix = remaining.partition("\n\n## ")[2]
info = {
    "capitol": (
        "Texas State Capitol",
        "pink granite",
        "pink",
        "dome and colonnade",
        "lantern and statue",
    ),
    "ut": ("UT Main Building", "limestone", "cream", "central clock shaft", "belfry"),
    "bullock": (
        "Bullock Museum",
        "stone",
        "cream",
        "circular atrium",
        "patinated dome",
    ),
    "jail": (
        "County Jail complex",
        "masonry",
        "sand",
        "combined city footprint",
        "unresolved",
    ),
    "garage": ("San Antonio Garage", "concrete", "grey", "open decks and solid west", "two sloped ramps and east stair"),
    "waterline": (
        "Waterline",
        "glazed curtain wall",
        "blue and copper",
        "stacked terraces",
        "penthouse",
    ),
    "block185": (
        "Block 185",
        "glazed curtain wall",
        "blue",
        "curved western sail",
        "tapered crown",
    ),
    "frost": (
        "Frost Bank Tower",
        "glazed curtain wall",
        "blue",
        "tiered facets",
        "illuminated crown",
    ),
    "independent": (
        "The Independent",
        "glass and concrete",
        "blue and white",
        "offset volumes",
        "open crown",
    ),
    "austonian": ("The Austonian", "glass", "blue", "lens-shaped shaft with terraced balconies", "rounded screen and landing"),
    "sixth": (
        "Sixth and Guadalupe",
        "glass",
        "steel blue",
        "podium and setbacks",
        "screened plant",
    ),
}
heights = {
    "capitol": "SPB",
    "ut": "UT",
    "waterline": "WL",
    "block185": "B185",
    "frost": "CVU",
    "independent": "TOW",
    "austonian": "CVU",
    "sixth": "CVU",
}
fallback = {
    124107,
    127981,
    274850,
    275120,
    397458,
    466858,
    470244,
    502231,
    510490,
    528250,
    530093,
    531841,
    588891,
    593897,
    615189,
    625713,
    663109,
    675961,
    704817,
    718081,
    736574,
}
# The height column retains the source perimeter record. The rendered
# roof sections, independent spire and construction exception are documented
# in docs/setbacks.md. Floor counts describe the principal shaft.
sides = {
    "527903": ("Fifth and Brazos", "glazed balconies over masonry", "grey and blue", "main wing and lower spur", "terrace, pool and pavilion", 32),
    "588427": ("East Sixth south", "stone, metal and masonry", "mixed buff and red", "ten storefronts", "recessed rear returns", 2),
    "654878": ("East Sixth rear structure", "estimated masonry", "neutral", "small detached building", "low roof", 1),
    "566651": ("East Sixth north", "brick and stone", "mixed brick", "eight street bays", "stepped parapets", 2),
    "697223": ("211 East Seventh and historic fire station", "masonry and glazing", "buff and red brick", "tower, garage and station", "stepped plant", 15),
    "677777": ("Austin Centre and hotel", "curtain wall and masonry", "blue glass and brown bands", "twin wings with atrium", "raised screens", 20),
    "612995": ("Central Presbyterian Church", "limestone and stained glass", "warm stone", "sanctuary and wings", "intersecting ridges", 2),
    "716578": ("815 Brazos and Vaughn building", "masonry and glazing", "dark ribbons and pale framing", "offices with annex", "two flats and lower rear", 10),
    "590770": ("220 East Eighth garage", "concrete", "grey", "recessed drive", "sloped deck", 7),
    "512794": ("221 East Ninth", "estimated masonry", "estimated pale stone", "aerial connector", "raised north block", 4),
    "465188": ("Capitol Tower", "ribbon glazing", "white with dark glass", "stepped office", "canopied terrace", 20),
    "657311": ("Saint Mary Cathedral and parish", "stone and tracery", "pale limestone", "sanctuary and bell tower", "ridge and transverse gable", 2),
    "613254": ("Thomas Jefferson Rusk Building", "reflective glazing", "blue and pale grey", "angled tower", "enclosure and lower wing", 7),
    "654648": ("Rusk outbuilding", "estimated masonry", "estimated grey", "small freestanding structure", "flat", 1),
    "675955": ("James Earl Rudder Building", "dressed stone", "warm limestone", "recessed office bays", "cornice with small enclosures", 6),
    "676151": ("Insurance Building Annex", "masonry and glazing", "pale grey", "tall north and low south", "raised core", 4),
    "653216": ("West Fifth offices and skybridge", "granite and glazing", "dark curtain wall", "western tower, bridge and garage", "stepped mechanical roof", 22),
    "569034": ("Former post office", "stone and columns", "pale stone", "arcaded entrances", "deep cornice", 3),
    "626371": ("West Sixth glass tower", "curtain wall", "blue glass", "sloped tower over podium", "angular crown", 36),
    "507924": ("UT System headquarters", "glazing and metal fins", "dark horizontal bands", "office above garage", "plant enclosure", 19),
    "570316": ("Brown Building and garage", "brick and granite", "buff with red base", "offices with courtyard", "garage and office decks", 10),
    "527540": ("Travis County Probate Court", "limestone and cast iron", "light stone", "projecting entrance", "raised central volume", 4),
    "654017": ("Travis Building and garage", "concrete and glazing", "grey", "offices and garage", "two roof planes", 8),
    "726444": ("203 West Tenth", "glazing and light frame", "silver and blue", "colonnaded corner", "terrace", 9),
    "732706": ("Former newspaper offices", "granite, limestone and brick", "rose and blonde", "rounded corner and stair", "upper office levels", 9),
    "734968": ("901 Lavaca", "concrete", "pale grey", "garage with portal", "open parking", 8),
    "527469": ("201 Lavaca", "masonry balconies", "warm tan", "courtyard apartments", "pool and towers", 7),
    "528250": ("West Second enclosure", "estimated metal", "grey", "small enclosure", "low cover", 1),
    "624210": ("200 West César Chávez", "stone and window bands", "pale grey and navy", "projecting street bays", "mechanical screens", 6),
    "550157": ("201 West Fifth", "glass over garage", "blue with dark bands", "angular east corner", "stepped plant", 18),
    "570947": ("415 Lavaca worksite", "fencing", "charcoal", "cleared site", "no roof", 0),
    "733321": ("Fourth Street north", "masonry", "warm brick", "split warehouse row", "courtyard and raised roofs", 2),
    "612472": ("Fourth Street south", "brick", "mixed reddish brown", "multiple storefronts", "stepped roofs", 2),
    "528939": ("301 Lavaca", "masonry and glazing", "dark red", "split restaurant row", "covered dining terrace", 2),
    "463431": ("300 Colorado", "curtain wall", "deep blue", "garage podium with terrace", "stepped crown", 32),
    "530183": ("Brazos Lofts", "brick and sash", "red with pale lintels", "five warehouse bays", "staggered parapets", 3),
    "699336": ("204–216 East Fourth", "masonry", "mixed brick", "hall and shop row", "raised venue shade", 3),
    "623539": ("201 East Fourth", "estimated stucco", "warm cream", "courtyard ranges", "three pitched ridges", 3),
    "675735": ("Rear carport", "metal", "light grey", "open on posts", "long canopy", 1),
    "593096": ("301 Brazos", "stone and glass", "sand and blue-grey", "garage and apartment tower", "pool and roof screen", 16),
    "osm-55932516": ("215 Brazos", "glass and balconies", "blue-grey", "residential tower", "screened plant", 45),
    "osm-231125471": ("211 East Third", "masonry and glazing", "brown and blue", "L-shaped hotel", "stepped podium and roof", 18),
    "osm-1032979883": ("201 Brazos B", "masonry", "brick", "public house", "terrace", 2),
    "718665": ("Second Street hotel and café", "masonry and iron gallery", "pale", "hotel and courtyard", "pool and plant", 16),
    "652515": ("East Second garage", "concrete", "grey", "garage with side drives", "open parking", 10),
    "612572": ("206 East César Chávez", "concrete", "grey", "garage and street bays", "parking deck", 9),
}
venues = {
    "1329477": ("Long Center", "glass, metal and stone", "grey and buff", "hall, fly tower and open ring", "terrace canopy and service roofs", 2),
    "27978": ("Palmer Events Center", "glazing and piers", "tan and silver", "concave hall", "rising metal with recessed membrane", 2),
    "1329594": ("Palmer garage", "open concrete decks", "grey and buff", "parking decks", "deck and stair towers", 4),
}
blocks = {
    **venues,
    **sides,
    "465443": ("Texas Governor’s Mansion", "painted masonry", "warm white", "Greek Revival portico and wings", "hipped with chimneys", 2),
    "466471": ("Carriage house", "estimated brick", "warm brick", "two levels", "sloped caps", 2),
    "464701": ("Garden gazebo", "painted trim", "white", "octagonal pavilion", "pitched", 1),
    "591121": ("North garden structure", "estimated masonry", "warm neutral", "low enclosure", "pitched", 1),
    "700443": ("West Tenth garden structure", "estimated masonry", "warm neutral", "low enclosure", "low central rise", 1),
    "733184": ("Lavaca garden structure", "estimated masonry", "warm neutral", "low enclosure", "sloped", 1),
    "698845": ("Ninth and Colorado", "brick and stone", "russet and beige", "tall north and low south", "stepped with service volumes", 11),
    "488208": ("West court structure", "estimated masonry", "taupe", "low enclosure", "flat", 1),
    "615189": ("West court low structure", "estimated masonry", "taupe", "low enclosure", "flat", 1),
    "622577": ("Millett Opera House and garage", "masonry and concrete", "cream and white", "gallery and ribbed screen", "gable and stepped decks", 4),
    "720433": ("Tenth Street studio", "brick and concrete", "brown and cream", "west wing and studio", "stepped plant", 5),
    "526399": ("Tenth Street annex", "estimated masonry", "sand", "low enclosure", "stepped roof", 2),
    "613025": ("Greer State Highway Building", "limestone and granite", "cream and rose", "ribbed tower on wide base", "stepped terraces", 9),
    "593895": ("East Eleventh outbuilding", "estimated masonry", "buff", "low enclosure", "flat", 1),
    "626468": ("East Tenth garage and Brazos corner", "concrete and masonry", "warm stone", "garage with elevated links", "separate roofs", 6),
    "190232": ("Spring and Fifth at Lamar", "glass, concrete and metal", "silver and blue", "point tower and low retail", "split penthouse", 42),
    "505907": ("Waller Creek Boathouse", "wood, steel and glazing", "cedar and slate", "two levels on a slope", "swept canopy", 2),
    "715185": ("Four Seasons Hotel Austin", "masonry and glazing", "warm ivory", "west block and low ballroom", "three hips", 10),
    "504145": ("Former Statesman printing plant", "concrete, glazing and metal", "sand and gray", "west offices and east press hall", "three rises", 2),
    "484112": ("Dobie Twenty21", "metal and glass", "smoke", "diagonal slab", "two plant levels", 27),
    "610792": ("408–422 Congress", "brick, stucco and rusticated stone", "red, pink and cream", "five fronts, one to three stories", "steel frame and stepped roofs", 3),
    "593735": ("Frost Bank Tower and Fifth Street", "limestone and curtain wall", "buff and blue", "arcade and stepped shoulders", "four illuminated tips", 33),
    "554736": ("405 Colorado", "terracotta and glass", "rust and blue", "faceted offices above open terrace", "penthouse", 25),
    "osm-328631279": ("415 Colorado", "glazing and pale ribs", "blue-green and ivory", "office podium and staggered balconies", "curved crown", 47),
    "505100": ("515 and 501 Congress", "vertical fins and pale piers", "charcoal and aqua", "tower and five-storey atrium", "plant and terrace", 26),
    "503010": ("Littlefield Lofts and garages", "brick and metal", "tan and silver", "projecting duplex bays", "sloped decks and two caps", 9),
    "569132": ("Scarbrough and 500–506 Congress", "brick and polished stone", "tan and black", "Art Deco base and low shops", "cornice and plant", 8),
    "699591": ("Former American National Bank and Colorado row", "brick and glass", "red and charcoal", "bank, deck and courtyard", "split deck and roof terrace", 7),
    "505265": ("901–919 Congress", "brick, stone and glazing", "sand and red", "folded facade and low center", "gable and stepped roofs", 15),
    "548575": ("900 Congress and Larmour Block", "stone, brick and glass", "ivory and russet", "office and nine historic fronts", "stepped roofs and plant", 5),
    "734453": ("1001 and 1005 Congress", "brick, precast and glass", "sand and bronze", "four-story corner and ten-story tower", "two service roofs", 10),
    "593966": ("Old Bakery and Emporium", "brick and timber", "buff and green", "recessed gallery and rear annex", "stepped roof", 2),
    "466764": ("One American Center", "stone and bronze-framed glazing", "ivory and brown", "three stepped crowns", "barrel vaults and plant", 32),
    "569077": ("Littlefield and hotel", "brick, limestone, metal and glass", "buff and silver", "rounded south corner, six stores and a north hotel", "balustrade and four service rooms", 33),
    "548286": ("303 Colorado and 117 W Fourth", "glass, masonry and wood", "blue and dark red", "bowed west wall and finned garage", "recessed plant and crown", 30),
    "624367": ("308–320 Congress", "brick and stone", "cream and tan", "turret, arches, small stores", "stepped party walls and crest", 2),
    "570352": ("301–327 Congress", "granite, brick and glass", "rose and blue", "stepped bays and glazed atrium", "ridge, clock and garage", 22),
    "588439": ("Hilton Austin", "concrete and glazing", "ivory and blue", "L-shaped tower", "recessed plant", 31),
    "610779": ("Hyatt Regency Austin", "concrete and glass", "sand", "river wing and garage", "stepped", 16),
    "622486": ("100 Congress", "granite and glass", "warm gray", "stepped", "crown", 22),
    "527480": ("111 Congress", "stone and glass", "red and bronze", "diagonal wings", "tiered", 30),
    "589044": ("Garden pavilion", "metal and glass", "bronze", "angled return", "canopy", 1),
    "462758": ("Lakefront hotel", "concrete and glazing", "ivory", "east return", "plant", 12),
    "507616": ("Lakefront annex", "concrete", "pale", "deck", "terrace", 3),
    "653992": ("Ashton", "stone, metal and glazing", "brass and blue", "north slab", "penthouse", 36),
    "549930": ("201 Colorado", "brick and stone", "red", "two warehouse bays", "split parapets", 2),
    "677863": ("Congress and Third", "masonry", "cream", "corner storefront", "flat", 2),
    "715379": ("217–221 Congress", "masonry", "tan", "stepped storefronts", "service hood", 2),
    "655110": ("JW Marriott Austin", "limestone and metal", "rust", "east slab and north wing", "stepped", 34),
    "655236": ("Four Seasons Residences", "masonry and glazing", "stone and blue", "north wing", "penthouse", 32),
    "655370": ("801 to 823 Congress", "brick, concrete and glass", "gold, red and ivory", "hooked office and five low fronts", "two offset caps and awnings", 15),
    "508060": ("Brazos Place and Ninth Street wing", "glass and metal", "blue gray and bronze", "balconies and angled corner", "stepped shoulders and parking", 14),
    "588848": ("Norwood Tower, Motoramp and 119 W Eighth", "cast stone and concrete", "cream", "arched clock tower and garage", "cross-shaped crown", 16),
    "528638": ("O. Henry Hall", "stone and wood", "warm limestone", "arcaded loggias", "pyramid and chimney", 3),
    "548940": ("Driskill Hotel and annex", "brick and carved stone", "red and cream", "arched bays and projecting balconies", "gables and stepped annex", 13),
    "594752": ("617 Colorado hotel", "metal and dark stone", "silver and charcoal", "paired bays with a recessed lounge", "terrace and pool", 17),
    "633923": ("Sampson Building", "stone and wood", "cream", "four arched front bays", "sloped rear", 3),
    "613259": ("Perry-Brooks and garage", "limestone and glass", "ivory and blue gray", "ribbon windows and open decks", "two parking heights", 12),
    "697547": ("700 to 722 Congress", "brick, stone and glass", "tan and red", "ten shopfronts", "terrace and split rear roofs", 4),
    "655736": ("Austin Convention Center redevelopment", "steel and concrete", "rust and yellow", "fenced worksite", "three tower cranes", 0),
    "718540": ("Fairmont Austin", "glass and concrete", "blue", "north slab", "illuminated crest and spire", 37),
    "718615": ("Mulva Hall construction", "concrete and glazing", "pale and blue", "estimated 2026 pour", "two tower cranes", 16),
    "610756": ("University Christian Church", "shell and cream limestone", "buff and gray-green", "west doors into courtyard", "intersecting gables and four-sided belfry", 2),
    "699919": ("University Catholic Center", "stone, plaster and metal", "buff and ivory", "recessed corner", "chapel ridge and cupola", 2),
    "733229": ("800 to 816 Congress and Municipal Building", "brick, sandstone and glazing", "red, sand and gray", "diagonal wings and covered terrace", "raised core", 20),
    "734506": ("300 West Sixth", "metal and glazing", "bronze", "south slab", "curved vault", 23),
}
blocks.update(jacinto)
blocks.update(guadalupe)
blocks.update(west)
twelfth = {
    "465780": ("1108 Lavaca and Granger Garage", "stone, concrete and glazing", "cream and ochre", "paired garage wings and angled office", "sloping deck and two office roofs", 9),
    "547879": ("Houghton Carriage House", "painted brick and slate", "white and charcoal", "mansard and west office", "dormers and square cupola", 2),
    "611501": ("Probable Carriage House Annex", "estimated masonry and glazing", "neutral", "two roof strips", "raised seam", 3),
    "732497": ("Ned Granger Building", "masonry and stone", "pale with red stone entrance", "stepped east wing", "plant enclosures and dish", 5),
}
earle = {
    "700362": ("Ronald Earle Building", "concrete fins and glass", "white and aqua", "two stepped volumes", "estimated flat deck and coping", 6),
    "732323": ("Central Christian Church", "patterned brick and tile", "pale brick and red", "nave, aisles, tower and hall", "tiled gables", 3),
    "567624": ("408 West Eleventh", "brick and glass", "pale brick and black", "office and diner balcony", "plant and southwest enclosure", 5),
    "590676": ("1100 Guadalupe", "estimated masonry", "warm neutral", "street corner", "hip roof", 2),
    "589406": ("West Eleventh low building", "estimated masonry", "neutral", "low bays", "shallow hip", 1),
    "657123": ("Outbuilding west of church", "estimated masonry", "neutral", "compact rectangle", "gable", 1),
}
eleventh_west = {
    "462804": ("1101 Nueces", "coursed limestone", "pale buff", "projecting entrance and two wings", "low hips", 1),
    "696837": ("1103 Nueces", "masonry and metal", "pale with dark doors", "ranch and porch", "entry gable", 1),
    "550196": ("East outbuilding at 1103", "estimated siding", "neutral", "three service bays", "shallow pitch", 1),
    "568565": ("Tucker Apartment House", "brick", "buff", "paired windows and rear stair", "hip and gables", 2),
    "508033": ("1107 Nueces pair", "siding", "blue and peach", "raised landing and rear balcony", "hip and dormer", 2),
    "507730": ("509 West Twelfth", "siding and painted trim", "light woodwork", "Craftsman entry", "cross gables and stack", 1),
    "529730": ("505 West Twelfth", "brick and glass", "red brown", "lower wing and curved entry", "plant and parapet", 3),
    "568182": ("Kleberg House", "painted siding", "light with dark shutters", "columned porch and wings", "hip", 2),
    "596897": ("Allan House", "painted siding and glazing", "white", "bay and two-level veranda", "hip and clear winter canopy", 2),
    "507295": ("Probable 1106 San Antonio B", "painted siding", "light", "entrance hood", "pitched", 1),
    "550488": ("San Antonio lane outbuilding", "estimated siding", "neutral", "small rectangular plan", "gable", 1),
    "699893": ("San Antonio auxiliary cover", "estimated metal", "neutral", "compact rectangle", "flat", 1),
}
rio_eleventh = {
    "486760": ("1104 Nueces duplex", "siding", "white", "two gabled wings", "gable and recessed link", 2),
    "502450": ("1100 Nueces", "masonry and glass", "pale", "clerestory and balcony", "flat", 2),
    "506281": ("Eleventh lane structure", "estimated masonry", "neutral", "inferred openings", "flat", 2),
    "507823": ("606 West Eleventh", "siding", "green", "columned porch and fanlight", "cross gables and hip", 2),
    "551856": ("Twelfth parking outbuilding", "estimated siding", "neutral", "service opening", "shallow pitch", 1),
    "552344": ("Capitol Quarters", "render and glazing", "white", "glazed stair and window shades", "terrace", 5),
    "588678": ("602 West Eleventh", "brick", "buff", "square piers and vent", "low hip", 2),
    "614706": ("1105 Rio Grande rear building", "siding", "light", "louver", "hip", 1),
    "624005": ("605 West Twelfth", "siding", "light", "recessed steps", "hip", 1),
    "654672": ("603 West Twelfth", "siding", "light", "Craftsman porch", "cross gable", 1),
    "656262": ("1111 Rio Grande", "brick", "pale yellow", "arched middle bay and metal shades", "parapet", 2),
    "699100": ("Hatzfeld House", "brick", "warm red", "arched door and upper addition", "pitched", 2),
    "700214": ("1105 Rio Grande bungalow", "siding", "light", "louver and porch", "hip", 1),
}
pease = {
    "506126": ("West Avenue utility shed", "siding", "taupe", "service door and grille", "low pitch", 1),
    "590374": ("South yard shed", "siding", "neutral", "utility door", "slight fall north", 1),
    "622559": ("Pease school", "stucco and masonry", "cream and russet", "recessed double doors and grouped sash", "parapet and paired raised roofs", 3),
    "677951": ("Former southwest shed", "removed", "none", "absent in 2025 aerial", "none", 0),
    "734780": ("Pease gymnasium", "masonry", "sand", "high central hall with low wings", "shallow ridge and diagonal canopy", 1),
}
west_tenth = {
    "507697": ("1007 West Avenue", "siding", "yellow", "two gallery levels", "intersecting hips", 2),
    "551727": ("1010 Rio Grande", "siding", "cream", "screened porch and dark trim", "hip and dormer", 2),
    "569734": ("708 West Tenth", "brick", "tan", "arched entry and upper gallery", "cross gables and hip", 2),
    "588672": ("702 West Tenth B", "siding", "blue", "red door and three sash windows", "hip and lean-to", 1),
    "592609": ("701 West Eleventh B", "siding", "pale", "offset service door", "long gable", 2),
    "593943": ("1012 Rio Grande", "siding", "blue", "projecting bays and light trim", "cross gables", 2),
    "653326": ("1005 West Avenue", "siding", "white", "recessed porch", "overlapping gables", 1),
    "655063": ("701 West Eleventh", "siding", "tan", "square piers under porch", "gabled porch", 1),
    "661156": ("Small outbuilding near 1012", "siding", "neutral", "service door", "light low roof", 1),
    "676753": ("702 West Tenth / 1000 Rio Grande", "clapboard", "pale", "four columns and balcony", "crossing hips", 2),
    "718140": ("1002 Rio Grande", "siding", "grey", "five white columns", "hip with low rear wing", 1),
    "732931": ("703 West Eleventh", "brick", "buff", "projecting entry and paired sash", "broad hip", 2),
}
nueces_tenth = {
    "502964": ("Regency Apartments at 601 West Eleventh", "brick", "buff", "open gallery and dark rails", "flat and raised core", 3),
    "674970": ("600 West Tenth", "brick", "pale", "wrap balconies and red stair panels", "setback and elevator tower", 7),
    "568435": ("North projection at 600 West Tenth", "masonry", "buff", "service wall", "flat", 1),
    "591686": ("Sampson-Nalle House", "limestone", "cream", "double gallery and carriage passage", "hip and chimney", 2),
    "528401": ("1003 Rio Grande B", "limestone", "pale", "three-bay porch", "hipped metal", 1),
    "485237": ("1003 Rio Grande C", "limestone", "cream", "carriage doors", "metal gable", 2),
}
nueces_ninth = {
    "484770": ('Celia’s Court at 908 Nueces', 'brick', 'brown and cream', 'glazed corner and metal balconies', 'six skylights on raised core', 4),
    "655319": ('605 West Tenth', 'brick', 'red', 'paired sash and double doors', 'low pitch behind stepped parapet', 2),
    "592634": ('609 West Tenth', 'stucco', 'pale', 'arched entrance with red hood', 'cross gable', 1),
    "485552": ('607 West Tenth', 'stucco', 'white', 'recessed entrance', 'cross gable with chimney', 1),
    "675400": ('Outbuilding southeast of 607 West Tenth', 'timber', 'buff', 'paired doors inferred', 'gable', 1),
    "623370": ('907 Rio Grande', 'timber', 'pale', 'projecting bay and gallery', 'intersecting ridges', 2),
    "548475": ('Moore–Flack House', 'timber', 'white', 'two storey gallery', 'hip', 2),
    "570153": ('Boardman–Webb House', 'timber', 'pale', 'bay and veranda', 'rear kitchen step', 2),
    "714028": ('604 West Ninth', 'timber', 'pale', 'twin porches', 'paired gables', 1),
    "653380": ('600 West Ninth', 'timber', 'pale', 'broad porch supports', 'gable with rear wings', 1),
    "653657": ('600 West Ninth B', 'timber', 'white', 'exterior stairs', 'gable', 2),
}
west_ninth_hill = {
    "569514": ('707 West Tenth', 'stucco', 'warm white', 'timbered gable and offset door', 'dark crossing ridges', 2),
    "503625": ('707 West Tenth B', 'masonry', 'pale', 'crossbuck panels on low patio', 'single pitch', 1),
    "624295": ('703 West Tenth', 'timber', 'white', 'pediment on paired columns', 'hipped', 1),
    "698772": ('906 Rio Grande', 'siding', 'white', 'oriel between triple windows', 'gable', 2),
    "714503": ('904 Rio Grande', 'siding', 'white', 'dark shutters and offset porch', 'hip', 2),
    "501857": ('Covered drive behind 703 West Tenth', 'steel', 'pale', 'open bays inferred', 'flat', 1),
    "533823": ('901 West Avenue', 'timber', 'light', 'veranda and added upper storey', 'setback terrace', 2),
    "512961": ('903 West Avenue', 'timber', 'pale', 'raised porch above retaining wall', 'dark cross gable', 1),
    "677493": ('704 West Ninth', 'timber', 'white', 'dormer and full porch', 'green metal hip', 1),
    "502986": ('902 Rio Grande', 'timber', 'muted', 'arched porch', 'gable', 1),
    "512859": ('Fannie Moss Miller House at 900 Rio Grande', 'timber', 'pale', 'porch and bay', 'intersecting gables', 2),
    "663096": ('Rear of 900 Rio Grande', 'timber', 'pale', 'enclosed store inferred', 'gable', 1),
}
blocks.update(west_ninth_hill)
west_eighth_hill = {
    "507397": ('809 West Avenue', 'timber', 'blue', 'dormer over pediment', 'intersecting ridges', 2),
    "696422": ('807 West Avenue', 'timber', 'yellow', 'front gable', 'rear hip', 1),
    "485447": ('805 West Avenue', 'timber', 'gray', 'paired porch supports', 'pale gables', 1),
    "733119": ('Rear of 805 West Avenue', 'timber', 'neutral', 'inferred doors', 'gable', 1),
    "696653": ('703 West Ninth', 'timber', 'salmon', 'column porch', 'hip and gable', 1),
    "548422": ('808 Rio Grande', 'concrete', 'tan', 'screen and grid', 'flat with three units', 1),
    "734783": ('804 Rio Grande', 'timber', 'blue gray', 'contrasting entry blocks', 'long ridge', 2),
    "654890": ('800 Rio Grande', 'stucco', 'yellow', 'arched entry and striped awnings', 'tile roof', 2),
    "549899": ('802 Rio Grande', 'brick', 'red', 'circular window and covered drive', 'gable', 1),
    "507407": ('803 West Avenue', 'timber', 'light', 'front porch', 'cross gable', 1),
    "613590": ('803½ West Avenue', 'timber', 'light', 'small entry', 'hip', 1),
    "697018": ('801 West Avenue', 'masonry', 'pale', 'covered apron', 'flat', 2),
    "549823": ('708 West Eighth', 'timber', 'muted', 'exterior staircase', 'pitched', 2),
    "622909": ('Outbuilding behind 803 West Avenue', 'timber', 'light', 'garage bay inferred', 'estimated ridge', 1),
    "548389": ('Outbuilding behind 708 West Eighth', 'timber', 'neutral', 'opening inferred', 'low roof', 1),
    "675644": ('Structure by patio 578874', 'timber', 'neutral', 'estimated doors', 'pitched', 1),
    "653305": ('Structure at end of drive 533506', 'masonry', 'light', 'estimated openings', 'flat', 1),
}
blocks.update(west_eighth_hill)
west_seventh_hill = {
    "466199": ('717 West Avenue', 'masonry', 'buff', 'center passage', 'intersecting ridges and low annex', 1),
    "656609": ('715 West Avenue', 'masonry', 'buff', 'porch on posts', 'gable with end chimney', 1),
    "614091": ('708 Rio Grande', 'stucco', 'cream', 'dark window band', 'gable and projecting dormer', 2),
    "677960": ('705 West Eighth', 'masonry', 'tan', 'side entries inferred', 'long shallow gable', 1),
    "733650": ('Rear structure east of 717', 'timber', 'light', 'openings estimated', 'pitch', 1),
    "554703": ('Outbuilding east of 705', 'masonry', 'light', 'opening estimated', 'flat estimate', 1),
    "675864": ('Shed behind 715', 'timber', 'neutral', 'opening estimated', 'low estimate', 1),
    "623983": ('Utility structure south of 705', 'masonry', 'tan', 'opening estimated', 'flat', 1),
    "486149": ('700 Rio Grande', 'masonry', 'cream', 'porch and wide eaves', 'cross hip', 2),
    "567170": ('Robinson-Macken house', 'timber', 'gray', 'bay and oculus', 'mansard', 2),
    "611644": ('704 Rio Grande', 'timber', 'pale', 'curved soffit', 'cross gable', 1),
    "623281": ('McNeal Home', 'timber', 'light', 'six porch posts', 'lower rear annex', 1),
}
blocks.update(west_seventh_hill)
civic = {
    "651650": ("Austin Police headquarters, former Municipal Court and garage", "brick and rounded concrete bands", "tan", "stepped glazed front between brick masses", "stair tower, plant and mast", 5),
    "490474": ("Police garage north of East Eighth", "concrete", "buff", "flat east half and two sloping aisles", "four deck heights", 3),
    "597128": ("Travis County Civil and Family Courts Facility", "precast panels and glazing", "pale grey and teal", "tower over an open porch with five columns", "raised core and screened plant", 12),
    "683590": ("Civil courts plaza and garage", "concrete", "buff", "raised plaza with stair, shelters and lawn", "planted deck", 1),
}
blocks.update(civic)
west_sixth_hill = {
    "718092": ('711 West Seventh', 'masonry', 'ivory', 'double door in three glass bays', 'low slope and rear bump', 2),
    "1328995": ('706 to 720 West Sixth', 'masonry and metal', 'mixed', 'multiple storefronts inferred', 'stepped terraces and shed', 2),
    "525784": ('701 and 703 West Seventh', 'masonry', 'pale', 'paired approaches', 'low with equipment', 1),
    "714215": ('700 West Sixth', 'masonry', 'warm', 'diagonal corner', 'clock gable and terrace', 2),
}
blocks.update(west_sixth_hill)
blocks.update(nueces_ninth)
blocks.update(nueces_tenth)
blocks.update(west_tenth)
blocks.update(pease)
blocks.update(rio_eleventh)
blocks.update(eleventh_west)
blocks.update(earle)
blocks.update(twelfth)
blocks.update(rio)
blocks.update(nueces)
middle_status = {**jacinto_status, **guadalupe_status, **west_status, **rio_status, **nueces_status}
middle_evidence = {**jacinto_evidence, **guadalupe_evidence, **west_evidence, **rio_evidence, **nueces_evidence}
middle_status.update({
    "506126": "matched / sparse returns, inferred shed",
    "590374": "matched / sparse returns, inferred shed",
    "622559": "matched / 2017 roof comparison, 2026 exterior photos",
    "677951": "retired / 2025 aerial, survey record only",
    "734780": "matched / 2017 roof comparison, inferred detailing",
})
middle_evidence.update({
    "506126": "Aerial and unclassified flight samples, exterior estimated",
    "590374": "Aerial and unclassified flight samples, exterior estimated",
    "622559": "City packet 478020 pages 2 and 3 and USGS roof returns",
    "677951": "Visible in 2017 and absent from 2025 City orthophotography",
    "734780": "USGS roof returns and City aerial, glazing and finish estimated",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in west_ninth_hill})
middle_status["533823"]="updated / post-flight renovation, attic height inferred"
middle_status["663096"]="modeled / sparse 2017 coverage, 7 of 28 core cells"
middle_evidence.update({
    "569514": "National Register district page 17, LV Collective renovation, 2025 City aerial",
    "503625": "District page 16, City patio 598684 and 2017 returns",
    "624295": "District page 16, 2017 returns and City approach 574485",
    "698772": "District page 33 and 2017 returns",
    "714503": "District page 33, City permit 1992-004677 BP and 2017 returns",
    "501857": "City driveway 683092, 2017 returns, expired carport permit only",
    "533823": "District page 39, permit 2016-110203 BP and City aerial 2025",
    "512961": "District page 39, City deck 516078 and aerial 2025",
    "677493": "District page 15, City walk 512193 and 2017 returns",
    "502986": "District page 33, 2017 returns and 2025 City aerial",
    "512859": "National Register 08000318, City aerial and 2017 returns",
    "663096": "National Register 08000318 and 2017 returns, attachment uncertain",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in west_eighth_hill})
for k in ["548389","622909"]:middle_status[k]="modeled / zero classified core cells"
middle_evidence.update({
    "507397": "District survey p39",
    "696422": "District survey p39 and 2025 aerial",
    "485447": "District survey p38 and 2025 aerial",
    "733119": "City aerial and 2017 returns, address uncertain",
    "696653": "District survey p15, permit 2009-113924 BP",
    "548422": "District survey p32, City 2017 and 2025 aerials",
    "734783": "District survey p32 and 2017 returns",
    "654890": "District survey p88",
    "549899": "District survey p124",
    "507407": "District survey p38",
    "613590": "District survey p38",
    "697018": "District survey p38",
    "549823": "District survey p14",
    "622909": "Property listing, no classified roof returns",
    "548389": "City aerial, no classified roof returns",
    "675644": "City survey and 2017 returns",
    "653305": "City survey and 2017 returns",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in west_seventh_hill})
for k in ["554703"]:middle_status[k]="modeled / zero classified core cells"
middle_status["675864"]="modeled / sparse classified core"
middle_status["611644"]="modeled / sparse roof returns under trees"
middle_evidence.update({
    "466199": "District survey p38 and 2017 returns",
    "656609": "District survey p37 and 2017 returns",
    "614091": "District survey p31 and 2017 returns",
    "677960": "District survey p14 and 2017 returns",
    "733650": "City survey and 2017 returns",
    "554703": "City survey, no classified core returns",
    "675864": "City survey, sparse classified core",
    "623983": "City survey and 2017 returns",
    "486149": "District survey and 2017 returns",
    "567170": "Individual nomination, district survey and 2017 returns",
    "611644": "District survey and 2017 returns under trees",
    "623281": "District survey and 2017 returns",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in ("651650", "490474")})
middle_status.update({key: "matched / City peak, layout from photographs" for key in ("597128", "683590")})
middle_evidence.update({
    "651650": "2005 public-domain photograph, OSM uses and 2017 roof returns",
    "490474": "OSM garage outline and 2017 roof returns, walls inferred",
    "597128": "City maximum, designer and builder photographs, 2022 completion",
    "683590": "Builder photographs, OSM entrances and City survey",
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in west_sixth_hill})
middle_evidence.update({
    "718092": "Endeavor office photographs, roof permit and 2017 returns",
    "1328995": "City patio permits, broker listing and 2017 returns",
    "525784": "City outlines and 2017 returns",
    "714215": "City awning record and 2017 returns",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in nueces_ninth})
middle_evidence.update({
    "484770": "Owners association photo, City drive and 2017 returns",
    "655319": "National Register district photo 17, page 16 and 2017 returns",
    "592634": "District page 16 and 2017 returns",
    "485552": "District page 16 and 2017 returns",
    "675400": "City survey and 2017 returns, use uncertain",
    "623370": "District page 33, City survey, deck and 2017 returns",
    "548475": "District page 32, marker and 2017 returns",
    "570153": "Nomination, 1978 photograph and 2017 returns",
    "714028": "District page 15 and 2017 returns",
    "653380": "District page 15 and 2017 returns",
    "653657": "District page 14 and 2017 returns, use uncertain",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in nueces_tenth})
middle_evidence.update({
    "502964": "City pool and drives, 2017 flight, Leaf Group and National Register district photo 25",
    "674970": "City drives, 2017 flight, Nueces Flats and National Register district photo 26",
    "568435": "City footprint and 2017 returns, service use inferred",
    "591686": "HABS TX-3546, district inventory p. 33, photo 15 and 2017 returns",
    "528401": "HABS and district inventory p. 33, 2017 returns and City aerial",
    "485237": "HABS and district inventory p. 33, 2017 returns and City aerial",
})
middle_status.update({key: "matched / 2017 roof comparison, exterior inferred in part" for key in west_tenth})
middle_status["661156"] = "matched / sparse unclassified samples, shed inferred"
middle_evidence.update({
    key: "USGS flight and West Downtown district nomination p. " + page
    for key, page in {
        "507697": "40", "551727": "33", "569734": "17 and photo 4", "588672": "16",
        "592609": "19", "593943": "34", "653326": "40", "655063": "19",
        "676753": "16", "718140": "33", "732931": "19",
    }.items()
})
middle_evidence["661156"] = "City aerial and outline, height and finish estimated"
middle_status.update({key: "matched / 2017 roof comparison, estimated finish" for key in rio_eleventh})
middle_status["552344"] = "matched / post-flight apartment, terrace estimated"
middle_status["699100"] = "matched / separate front wing and sparse rear sample"
for key in ("551856", "506281"):
    middle_status[key] = "matched / sparse roof sample, inferred exterior"
middle_evidence.update({
    "486760": "Historic district page 29 and 2017 flight, twin doors estimated",
    "502450": "District photo 51 and 2017 roof returns",
    "506281": "City footprint and partial 2017 returns, use unknown",
    "507823": "District inventory page 19 and 2017 roof returns",
    "551856": "Small City outline, shallow roof inferred",
    "552344": "Architect photos, engineer account and newer City height",
    "588678": "District photo 19 and 2017 roof returns",
    "614706": "2017 City review and district inventory, rear building assignment inferred",
    "624005": "District page 22 and 2017 roof returns",
    "654672": "District page 22 and 2017 roof returns",
    "656262": "City office study page 64 and district inventory page 34",
    "699100": "District photo 13, 2025 inspection and 2017 returns above survey feature 620707",
    "700214": "City review, district inventory and 2017 roof returns",
})
middle_status.update({key: "matched / 2017 roof comparison, estimated finish" for key in eleventh_west})
middle_status["550488"] = "matched / sparse roof sample"
middle_status["596897"] = "matched / partial roof sample, seasonal canopy inferred"
middle_evidence.update({
    "462804": "District photo 42 and 2017 roof returns",
    "696837": "District 1949 Ranch inventory and 2017 roof returns",
    "550196": "Mapped auxiliary outline and 2017 roof returns, exterior inferred",
    "568565": "National Register nomination photographs and 2017 roof returns",
    "508033": "District inventory, listing and 2017 roof returns for paired structures",
    "507730": "District inventory and 2017 roof returns, isolated high points uncertain",
    "529730": "District photo 29 and 2017 roof returns",
    "568182": "District inventory, venue photos and 2017 roof returns",
    "596897": "Venue winter tent specification, district inventory and partial 2017 returns",
    "507295": "Probable inventory match and 2017 roof returns",
    "550488": "District inventory and sparse roof returns, use uncertain",
    "699893": "City footprint and 2017 roof returns, exterior inferred",
})
middle_status.update({key: "matched / 2017 roof comparison, estimated finish" for key in earle})
middle_status["700362"] = "matched / City peak, roof layout inferred"
middle_evidence.update({
    "700362": "County FY2019 cover and City maximum, 2017 excavation without roof returns",
    "732323": "SAH historic photograph and 2017 roof returns",
    "567624": "Diner photograph, office listing and 2017 roof returns",
    "590676": "1935 Council minutes and 2017 roof returns, apartment continuity uncertain",
    "589406": "City outline and 2017 roof returns only",
    "657123": "City outline and 2017 roof returns only",
})
middle_status.update({key: "matched / 2017 roof comparison, estimated finish" if key == "611501"
                      else "matched / 2017 roof comparison" for key in twelfth})
middle_evidence.update({
    "465780": "Office photograph, parking operator frontage and 2017 roof returns",
    "547879": "HABS measured elevations and 2017 roof returns",
    "611501": "State finish-out record and 2017 roof returns, identity inferred",
    "732497": "County facility register, street photograph and 2017 roof returns",
})
studies = {
    "651841": ("Paramount and State theatres, 700 Congress", "brick, stucco and glazing", "oxide red and white", "five lots", "stepped and tiled"),
    "677681": ("Blackwell-Thurman Criminal Justice Center / Travis County Jail / Heman Marion Sweatt Courthouse", "concrete and limestone with divided glazing", "warm sand and pale stone with blue-green glass", "stepped justice tower and striped jail linked to historic courthouse", "twin curved metal vaults and a framed wire recreation enclosure"),
    "677392": ("Justice plaza canopy", "metal and translucent panels", "silver and pale blue", "open public walk on columns", "shallow gable"),
    "484073": ("Home Slice Pizza", "painted storefront", "red", "canopy and counter", "flat"),
    "507047": ("More Home Slice", "stucco", "cream", "corner awnings", "flat"),
    "714471": ("Batts, Mezes and Benedict Halls", "pale masonry", "buff", "three connected halls", "red tile"),
    "732528": ("Parlin, Calhoun and Rainey Halls", "pale masonry", "buff", "three connected halls", "red tile"),
}
road = [r for r in city["roads"] if not r.get("foot") and r.get("name")]
index = sh.STRtree([sh.LineString(r["p"]) for r in road])
play = sh.Polygon(city["boundary"])


def tint(key):
    h = 27
    for c in key:
        h = (h * 31 + ord(c)) & 0xFFFFFFFF
    return h


with doc.open("w") as f, (root / "docs/buildings.csv").open("w") as sheet:
    f.write(prefix + separator + "\n\n")
    f.write(f"Source map SHA-256 `{digest}`\n\n")
    f.write(
        "|Source ID|Landmark|Footprint|Height source|Metres|Plan / height|\n|---|---|---|---|---:|---|\n"
    )
    rows = csv.writer(sheet, lineterminator="\n")
    rows.writerow(
        [
            "building_id",
            "landmark",
            "scope",
            "height_m",
            "facade_target",
            "color_target",
            "estimated_wall_floors",
            "estimated_bays_per_edge",
            "massing_target",
            "roof_target",
            "nearest_street_candidate",
            "evidence",
        ]
    )
    for b in sorted(city["buildings"], key=lambda b: b["id"]):
        i, h, k = b["id"], b["h"], b.get("landmark", "")
        source = "OSM" if i.startswith("osm-") else "COA"
        origin = heights.get(
            k,
            "OSM tag"
            if source == "OSM"
            else "estimate"
            if int(i.split("-")[0]) in fallback
            else "MAX",
        )
        status = (
            "pending / pending"
            if not checked
            else "matched / target"
            if k in heights
            else "matched / pending"
        )
        glass = h > 38 and k not in ("jail", "garage", "capitol", "ut", "bullock")
        color = (
            ["7996a4", "788486", "94a8ab", "4e6774"]
            if glass
            else ["c4b39e", "c3937c", "d3ccc1", "986358", "9b8271", "d3c49e", "aaaba3"]
        )
        name, material, tone, form, roof = info.get(
            k,
            (
                "",
                "glass" if glass else "masonry",
                "#" + color[tint(i) % len(color)],
                "extrusion",
                "mechanical units" if h > 6 and tint(i) % 4 else "flat",
            ),
        )
        if i == "125542":
            name, material, tone, form, roof = ("Seaholm Residences", "glass and concrete",
                "blue-gray", "residential slab and podium", "stepped cap")
            origin = "CVU"
            if checked:
                status = "matched / target"
        if i == "681625":
            name, material, tone, form, roof = ("The Travis", "blue-gray glass", "blue-gray",
                                               "narrow upper slab", "terrace")
            origin = "CVU"
            if checked:
                status = "matched / target"
        if i in ("507192", "470235"):
            if i == "507192":
                name, material, tone, form, roof = ("Westgate Tower", "brick and concrete",
                    "light brown", "ten-bay shaft and corner recesses", "flat")
                origin = "CVU"
            else:
                name, material, tone, form, roof = ("Union on 24th", "metal and glazing",
                    "graphite", "H-shaped residential floors over base", "pool terrace")
                origin = "elevations"
            if checked:
                status = "matched / target"
        if i in ("271967", "463431", "490441"):
            name, material, tone, form, roof = {
                "271967": ("The Monarch", "glazing and concrete", "cream", "rounded residential slab", "recessed crown"),
                "463431": ("300 Colorado", "curtain wall", "deep blue", "garage podium with terrace", "flat"),
                "490441": ("Third + Shoal", "metal and glazing", "blue gray", "screened parking pedestal", "terrace"),
            }[i]
            origin = "CVU" if i == "490441" else "City table"
            if checked:
                status = "matched / target"
        if i in studies:
            name, material, tone, form, roof = studies[i]
        if i in blocks:
            name, material, tone, form, roof, _ = blocks[i]
            if i == "655736":
                origin = "MAX (former hall)"
                status = "former ring / construction"
            if i == "718615":
                origin = "MAX (former garage)"
                status = "former ring / estimated site"
            if i in ("622486", "653992", "527480", "462758", "507616", "504193", "549930", "677863", "715379", "655110", "548286", "624367", "570352", "610792", "593735", "503010", "505100", "569132", "699591", "528638", "548940", "594752", "633923", "733229", "655370", "508060", "588848", "613259", "697547", "465443", "466471", "591121", "700443", "466764", "569077", "610756", "699919", "190232", "504145", "505907", "715185", "698845", "622577", "720433", "526399", "613025", "593895", "626468", "505265", "548575", "734453", "593966"):
                status = "matched / 2017 roof fit"
            if i in venues and checked:
                status = "matched / 2017 roof comparison"
            if i in sides and checked:
                status = "matched / 2017 roof comparison"
                if i == "570947":
                    origin, status = "MAX (former building)", "former ring / construction"
                if i in ("527903", "626371", "726444"):
                    status = "matched / post-flight exterior study"
                if i == "654648":
                    status = "matched / sparse roof, estimated finish"
                if i in ("528250", "654878"):
                    status = "matched / small core"
                if i == "osm-55932516":
                    status = "matched / post-flight tower"
                if i == "463431":
                    status = "matched / published target"
                if i == "osm-1032979883":
                    origin, status = "estimate", "source overlap / estimated height"
                if i == "osm-231125471":
                    origin = "estimate"
            if i == "589044":
                status = "post-flight pavilion / estimated height"
            if i in ("554736", "osm-328631279"):
                status = "matched / post-flight exterior study"
            if i == "615189":
                status = "matched / 1.13 m modeled from City MAX"
        if i in middle_status and checked:
            status = middle_status[i]
        if i == "677392":
            origin = "MAX (record)"
            status = "matched / public canopy modeled from USGS return profile"
        if i == "677681":
            status = "matched / peak within 0.3 m of register, lower wings under review"
        if i == "596899":
            origin = "MAX (former restaurant)"
        if i == "osm-55932534":
            origin = "CVU"
        f.write(f"|{i}|{name}|{source}|{origin}|{h:.2f}|{status}|\n")
        geom = sh.Polygon(b["p"])
        nearest = road[index.nearest(geom)]
        floors = max(1, int(0.5 + h / (3.78 if glass else 3.5)))
        if i == "568150":
            floors = 6
        if i == "681625":
            floors = 50
        if i == "125542":
            floors = 30
        if i == "507192":
            floors = 26
        if i == "470235":
            floors = 29
        if i in ("271967", "463431", "490441"):
            floors = 32 if i == "463431" else 29
        if i in studies:
            floors = {"651841": 31, "677681": 15, "732528": 4, "714471": 4}.get(i, 1)
        if i in blocks:
            floors = blocks[i][-1]
        bays = " ".join(
            str(
                max(
                    1,
                    int(0.5 + sh.LineString([a, b]).length /
                        (3.18 if i == "271967" else 2.37 if i in ("463431", "490441") else 2.8 if i in ("507192", "470235") else 1.72 if glass else 3.1)),
                )
            )
            for a, b in zip(b["p"], b["p"][1:] + b["p"][:1])
        )
        if i == "502652":
            bays = "4 2 0 9 0 2 4 11"
        if i == "697943":
            bays = "22 9 22 9"
        rows.writerow(
            [
                i,
                name,
                "play" if play.intersects(geom) else "backdrop",
                h,
                material,
                tone,
                "" if i in ("596899", "677392") else floors,
                "0 5 0 5" if i == "677392" else "" if i == "677681" else "0 6 4 6" if i == "568150" else "" if i in ("655736", "718615", "570947", "596899") else "1 9 3 3" if i == "610756" else "7 7 8 6" if i == "699919" else bays,
                form,
                roof,
                nearest["name"]
                if sh.LineString(nearest["p"]).distance(geom) < 90
                else "",
                "USGS 2017 and historic exterior references, see docs/county.md" if i in ("677681", "677392") else
                middle_evidence[i] if i in middle_evidence else
                "2026 demolition with estimated worksite progress" if i=="570947" else
                "City height and exterior references, post-flight construction" if i in ("527903", "626371", "726444") else
                "City height with estimated finish" if i in ("654648", "654878") else
                "Survey outline with exterior references and estimated details" if i in sides else
                "October 2026 construction report" if i == "655736" else
                "UT construction references and estimated December progress" if i == "718615" else
                "USGS roof fit and owner photographs" if i in ("699919", "610756") else
                "City MAX and historic garden records" if i == "464701" else
                "City MAX and estimated finish" if i == "733184" else
                "City MAX with estimated material and function" if i in ("488208", "615189") else
                "City height and architect photographs, post-flight construction" if i in ("594752", "554736") else
                "OSM height and completed tower photographs, post-flight construction" if i == "osm-328631279" else
                "City height and exterior references, no historical roof returns" if i == "589044" else
                "USGS roof fit and dated exterior references" if i in ("622486", "653992", "527480", "462758", "507616", "504193", "549930", "677863", "715379", "655110", "548286", "624367", "570352", "610792", "593735", "503010", "505100", "569132", "699591", "528638", "548940", "633923", "733229", "655370", "508060", "588848", "613259", "697547", "465443", "698845", "622577", "720433", "613025", "626468", "505265", "548575", "734453", "593966") else
                "USGS roof fit and estimated facade" if i in blocks or i == "568150" else
                "landmark approximation" if k or i in studies or i in ("125542", "681625", "507192", "470235", "271967", "463431", "490441") else "procedural estimate",
            ]
        )

# Preserve the source discussion following the generated table.
if suffix:
    with doc.open("a") as f:
        f.write("\n## " + suffix)
