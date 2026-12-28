import { readFileSync, writeFileSync } from 'node:fs'
const paths = [
  'three',
  'postprocessing',
  'three-mesh-bvh',
  '@dimforge/rapier3d-compat',
  'uqr',
  '@fontsource/anton',
  '@fontsource/barlow-condensed',
  '@fontsource/ibm-plex-mono',
]
const credits = [
  'Hordes ATX · Third-party notices',
  'Map data © OpenStreetMap contributors, Open Database License 1.0. The geographic database is available beside this notice in data/world.json.',
  'https://www.openstreetmap.org/copyright',
  'https://opendatacommons.org/licenses/odbl/1-0/',
  'City of Austin Watershed Protection, Transportation and Public Works, Parks and Recreation and Austin Technology Services GIS. Elevation by USGS 3DEP.',
  'Roadway Sign Assets, City of Austin. https://data.austintexas.gov/d/ggnk-3ykn',
  'Traffic and pedestrian signal inventory, City of Austin. https://catalog.data.gov/dataset/traffic-signals-and-pedestrian-signals',
  'CC0 recordings from BigSoundBank (Joseph Sardin, Axeline T., Dorian Clair and charlesdu76), Freesound (kvgarlic, soundingoffagain, guitarguy1985, erkanozan, schots, Bidone, Halgrimm, soykevin, NoonerBear, AugustSandberg, JoeDinesSound, saturdaysoundguy, NinjaSharkStudios, shelbyshark, Garuda1982, unfa, sndadv, Lenguaverde, TRP, Therancher01, areniporgen, kyles, Filmscore, nomerodin1, tijaylfs, lovretta, VacekH, TheLittleCrow, craigsmith, YellowJacketStudios, nomadas, Rahmmovie, evsecrets, Rudmer_Rotteveel, melliug, IENBA, joeffl, chazznf, audible-edge, rabbydaw, KnapfordMaster98, haratman, lolamadeus, MrPokephile, LucasDuff, Wigglesworth, Karma-Ron, ThabzMalik, roisin, khenshom, Vrymaa, Nox_Sound, Ben_0815 and Jamsponge), 100 CC0 SFX #2 by rubberduck and The Free Firearm Sound Library by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney on OpenGameArt, and the USC School of Cinematic Arts and Sunset Editorial libraries on the Internet Archive. The source and credit register is at https://github.com/shooter-git/hordes_atx/blob/main/docs/effect-sources.md',
  'Music composed and mixed in HO[LO] Desk. https://github.com/shooter-git/holo-desk The piano in “Curfew” and “Hold the City” is the bitKlavier Grand Sample Library by Matthew Wang, Andrés Villalta, Jeffrey Gordon, Katie Chou, Christien Ayers and Daniel Trueman, Princeton University, with its notes trimmed. Creative Commons Attribution 4.0. https://doi.org/10.34770/csaa-6a71 https://doi.org/10.34770/r75s-9j74 https://creativecommons.org/licenses/by/4.0/',
  'Basis Universal transcoder, Binomial LLC. Apache License 2.0.',
  'Meshoptimizer decoder, bundled with Three.js', readFileSync('pipeline/meshopt-license.txt', 'utf8'),
  ...paths.map(
    (name) =>
      name +
      '\n' +
      readFileSync('node_modules/' + name + '/LICENSE' + (name === 'postprocessing' ? '.md' : ''), 'utf8')
  ),
]
writeFileSync('public/credits.txt', credits.join('\n\n'))
